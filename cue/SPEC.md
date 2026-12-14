# cue-midi 0.1 - cue scripts for audio-reactive visualizers

Status: draft 0.1, 2026-12-05. "cue-midi" is a working name.

A producer writes a show in the DAW, next to the music: markers name the song's sections, a MIDI track called `CUE`
holds trigger notes and controller curves. The producer exports a Standard MIDI File (SMF). A visualizer reads the
file and plays the show in sync with the audio. A hand-written JSON file can carry the same show (section 12).

This document says how to read such a file (sections 3 - 11), how to write one (sections 5 - 7, 15), and what the
reference reader `cue-midi.js` does (section 13). The keywords MUST, MUST NOT, SHOULD and MAY are used as in
RFC 2119 [R5].

Contents: 1 Model · 2 Design choices · 3 Container · 4 Time · 5 Sections · 6 Triggers · 7 Parameters ·
8 Edge cases · 9 Visualizer manifest · 10 Precedence · 11 Versioning · 12 JSON form · 13 Reader API ·
14 Warnings · 15 Authoring in Cubase · 16 Other DAWs · 17 References · Appendix A Note table

---

## 1. Model

A cue script is five lists on one timeline, in **song time**: seconds from the first sample of the audio file the
visualizer plays.

| list | from (SMF) | what it is |
|---|---|---|
| `tempo` | Set Tempo meta events (FF 51) | the tempo map: where the beats are |
| `meter` | Time Signature meta events (FF 58) | the meter map: where the bars are |
| `sections` | Marker (FF 06) and Cue Point (FF 07) text | named spans of the song (`INTRO`, `DROP`, ...) with optional parameter overrides |
| `events` | notes on the trigger track | momentary actions (a hit) and held actions (a freeze, as long as the note) |
| `lanes` | Control Change on the trigger track | continuous parameters (a value that holds until the next one) |

Two vocabularies fill these lists:

- **Core**: a small set every visualizer honours in its own way (a hit, a flash, a freeze, a blackout, reactivity,
  brightness). A script that uses only the core plays on any cue-midi visualizer.
- **Target**: slots the visualizer declares for its own elements (for example, "pulse the spectrum"). A
  visualizer publishes its targets in a manifest (section 9); a script that uses them is written for that
  visualizer (others ignore those slots).

## 2. Design choices (and why)

| choice | reason |
|---|---|
| Carrier: SMF 1.0 | Every DAW writes it; markers, tempo and meter already have standard events in it [R1]. |
| Trigger track named `CUE` | The SMF spec already names "Cue Point" for something happening on screen or stage at a point in the score [R1 p.8]; the word is short, not tied to one visualizer, and reads correctly in any DAW's track list. One keyword (plus visualizer aliases) keeps authoring simple. |
| Notes 36 - 47 core, 48 - 71 targets | One low octave for the core, the two octaves above it for up to 24 visualizer elements: all within a small keyboard's reach and one screen of a piano roll. Fixed numbers, so any visualizer reads any core script; a declared range, so visualizers can grow without new protocol versions. |
| CC 20 - 23 core, 24 - 31 and 102 - 119 targets | These controller numbers are "Undefined" in the MIDI 1.0 table [R3], so they collide with no instrument meaning (volume, pan, sustain, ...). |
| Controllers step, no interpolation | SMF has no interpolation semantics; a DAW plays a controller value until the next one, and draws lines and curves as dense discrete events (Cubase: the Line tool's density follows Length Quantize [C9]). Stepping reproduces exactly what the DAW plays. |
| Channels carry no meaning | A track's channel is a routing detail in most DAWs; producers should not have to care. Channels are kept in the model for diagnostics. |
| Sections from markers | Markers are the DAW's own section tool, and SMF has a standard Marker event for "a rehearsal letter or section name" [R1 p.8]. |
| Version on a comment line | Text and marker events are the only free-form events every DAW exports; a `#cue-midi=0.1` marker is easy to add in any DAW. |

## 3. Container

3.1 The file MUST be a Standard MIDI File as defined by RP-001 [R1]: an `MThd` header chunk followed by `MTrk`
track chunks. Readers MUST honour the header's chunk length even when it is longer than 6, and MUST skip chunks of
unknown type [R1 p.2, p.4].

3.2 Formats: readers MUST accept format 1 (several simultaneous tracks) and format 0 (one multi-channel track).
Format 2 (independent patterns) has no single timeline: readers MUST reject it with a clear message. An unknown
format number SHOULD be read as format 1 with a warning (RP-001 allows reading unknown formats' `MTrk` chunks)
[R1 p.4 - 5].

3.3 Track events follow RP-001 [R1 p.5 - 9]:

- delta-times are variable-length quantities of at most 4 bytes (largest value 0FFFFFFF) [R1 p.2];
- **running status** applies to channel messages and carries across delta-times; a data byte with no status in
  effect is an error (readers SHOULD stop reading that track and warn);
- sysex events (`F0 len ...`, `F7 len ...`) are skipped by their length;
- meta events (`FF type len data`) of unknown type are skipped by their length; a known meta event longer than
  expected is read as far as it is understood;
- sysex and meta events cancel running status;
- `FF 2F` End of Track ends the track; data after it is ignored. A track with no End of Track is read to the end of
  its chunk (with a warning). A chunk cut short by the end of the file is read up to the cut (with a warning).

3.4 Text in meta events: SMF asks for printable ASCII [R1 p.7]. Readers SHOULD decode text as UTF-8 and fall back
to Latin-1 when it is not valid UTF-8. Writers SHOULD use ASCII for cue keywords.

## 4. Time

4.1 **Division.** If bit 15 of the header's division is 0, bits 14 - 0 are ticks per quarter note (PPQ). If it is
1, the high byte is minus the frame rate (-24, -25, -29 = 30 drop-frame, -30) and the low byte the ticks per frame
[R1 p.4]. Readers MUST support PPQ division and SHOULD support time-code division:

- time-code division: `seconds = ticks / (fps x ticksPerFrame)`, with fps = 30000/1001 for -29 (drop-frame runs
  at 29.97 frames per second); tempo events then do not change seconds, they only place beats and bars;
- a division of 0 ticks per quarter note cannot be timed: reject the file.

4.2 **Tempo map.** Set Tempo events (`FF 51 03 tttttt`, microseconds per quarter note [R1 p.8]) are collected from
**every** track (RP-001 says they belong in the first track of a format 1 file [R1 p.4], but some writers put them
elsewhere) and sorted by tick. Two tempo events at the same tick: the later one in file order wins (track order,
then event order). Before the first tempo event the tempo is 120 BPM (500000 us), the SMF default [R1 p.4].

For PPQ files the file time of a tick is the sum over tempo segments:

```
seconds(tick) = segment.seconds + (tick - segment.tick) x segment.us / PPQ / 1e6
```

Mid-song tempo changes MUST be supported. Tempo ramps are written by DAWs as a series of tempo events; readers
treat each as a step.

4.3 **Meter map.** Time Signature events (`FF 58 04 nn dd cc bb`: numerator `nn`, denominator `2^dd` [R1 p.9])
are collected from every track like tempo events (default 4/4 [R1 p.4]). Bars are counted from bar 1 at tick 0. A
meter change SHOULD sit on a bar line of the previous meter; if it does not, readers start a new bar at the change
and warn. Beats inside a bar are counted in the meter's own note value (in 6/8 a bar has 6 eighth-note beats).
Positions are written `BAR:BEAT`, both 1-based, the beat may have a fraction (`17:2.5` = halfway through beat 2 of
bar 17).

4.4 **Song time and offset.** Tick 0 is file time 0. Song time is

```
t = fileSeconds(tick) + offset
```

`offset` (seconds, default 0) is the song time of tick 0. It is needed when the audio file does not start at the
DAW's bar 1: audio exported from bar 5 at 120 BPM 4/4 starts 8 s after tick 0, so `offset = -8`; audio with 1.5 s of
silence before bar 1 has `offset = 1.5`. The offset comes from, highest first: the reader's own setting (a user
control or option), the file's version line (`#cue-midi=0.1 offset=-8`, section 11), 0.

The SMPTE Offset meta event (`FF 54`) is ignored: DAWs write the project's start time code there, which says
nothing about where the audio file starts.

## 5. Sections (markers)

5.1 Sections come from **Marker** events (`FF 06`) on any track. **Cue Point** events (`FF 07`) are read the same
way, because some DAWs offer to export markers as cue points (section 16). A Marker and a Cue Point with the same
text at the same tick are one section.

5.2 Marker text grammar (tokens separated by white space):

```
marker   = [ "#" ] name [ index ] *( key "=" value )
name     = letter *( letter / "_" ) [ [ "-" / "_" ] digits ]      ; DROP, Drop2, drop_2
index    = digits                                                 ; "Drop 2"
key      = letter *( letter / digit / "_" / "." / "-" )
value    = number / word                                          ; no spaces
```

- The name is case-insensitive and is stored in upper case. Trailing digits are the section's **index**
  (`DROP2`, `Drop 2` and `drop_2` are all name `DROP`, index 2).
- A leading `#` is an optional tag and is dropped (`#DROP` = `DROP`), so producers can keep cue markers apart from
  their own (REAPER can export only markers that begin with `#`, section 16).
- Markers that begin with `//` are **comments**: not sections, not section boundaries.
- A marker that is the version line (section 11) is not a section.
- A token that is not `key=value` is ignored with a warning (`Drop 2 big` -> `big` ignored).

5.3 Section names: the core names are `INTRO`, `BUILD`, `DROP`, `BREAK`, `OUTRO`. `END` is reserved: it ends the
section before it and starts nothing. A visualizer MAY declare more names (section 9). A marker with an unknown name
still starts a section (and ends the previous one): the visualizer plays it with its defaults, the reader reports
the name (information, not an error). This keeps a project's ordinary markers ("Verse", "Chorus") harmless.

5.4 A section lasts from its marker to the next section marker (or `END`); the last one lasts to the end of the
song (to `duration` when known, else open-ended). Two section markers at the same tick: the later one in file
order wins (warning).

5.5 **Overrides.** `key=value` pairs set parameters for the section's duration only:

| key | meaning | unit / range |
|---|---|---|
| `reactivity` (alias `sens`) | core: how strongly the visuals react to the audio | a gain, 0.25 - 4, 1 = unchanged |
| `brightness` | core: master brightness | 0 - 1 |
| any parameter id the visualizer declares (section 9) | the visualizer's own parameter | the parameter's own unit and range |

Values are numbers in the parameter's own unit (not 0 - 127). Unknown keys are kept in the model and ignored by
visualizers that do not know them; readers given a manifest warn about them, and about values out of range
(visualizers clamp).

Example: `DROP sens=0.8 travel=0.5` - a drop, reactivity x0.8, the visualizer's `travel` parameter at 0.5.

## 6. Triggers (the trigger track)

6.1 **Finding the trigger track.** A track is a trigger track when its name (the first Sequence/Track Name event
`FF 03` in it [R1 p.8]) matches, case-insensitively, `CUE` or `CUES` followed by nothing or by a non-letter:
`CUE`, `cue`, `Cues`, `CUE 2`, `Cue-Drums` match, `Cuenca` does not. A visualizer MAY declare aliases
(`triggerNames` in its manifest, e.g. `LINN`), matched the same way. All trigger tracks are merged.

If no track matches and exactly one track holds notes or controllers (typical for a format 0 file), readers use
that track and say so. Otherwise there are no triggers (warning).

Only notes, Control Change and their timing are read from trigger tracks. Notes and controllers on other tracks
(the music) are ignored. Program change, pressure and pitch bend on a trigger track are ignored (information).

6.2 **Notes.** A note is a Note On with velocity 1 - 127 and the Note Off that ends it. A Note On with velocity 0
is a Note Off (MIDI 1.0 [R2 p.9]). Velocity is the action's **strength**: `v = velocity / 127` (1 -> 0.008,
127 -> 1). The note's length is the duration of held actions; momentary actions ignore it.

- Overlapping notes of the same number and channel pair first-in first-out: a Note Off ends the oldest sounding
  note of that number.
- A held action is active while any of its notes sounds; its strength is the strongest sounding note's.
- A note that never ends is ended at the end of its track (warning).
- A held note of zero length does nothing (warning).

6.3 **Note map.** By MIDI note number. Names are given in both octave conventions: note 60 is "C3" in Cubase's
display and "C4" in scientific pitch notation; MIDI itself only fixes that 60 is middle C [R2 p.9]. Appendix A
lists every number.

Core (36 - 47):

| note | name (60 = C3 / 60 = C4) | action | kind | what a visualizer does |
|---|---|---|---|---|
| 36 | C1 / C2 | `hit` | momentary | its main impact response (e.g. shatter the entire spectrum) |
| 37 | C#1 / C#2 | `burst` | momentary | a secondary burst: particles, debris, sparks |
| 38 | D1 / D2 | `flash` | momentary | a short whole-frame flash, strength = intensity |
| 39 | D#1 / D#2 | `invert` | momentary | a short colour inversion |
| 40 | E1 / E2 | `freeze` | held | motion stops (the picture holds) while the note sounds |
| 41 | F1 / F2 | `clean` | held | the rest state: no reaction, the clean picture (e.g. the resting spectrum) |
| 42 | F#1 / F#2 | `blackout` | held | fade to black, strength = depth (127 = black) |
| 43 - 47 | G1 - B1 / G2 - B2 | reserved | | ignored in 0.1 (warning) |

Targets (48 - 71, slot = note - 48): each note addresses one element the visualizer declares (section 9): a
momentary hit on that element, or a held state if the visualizer declares the target as held. Undeclared slots are
ignored (warning when a manifest is known).

Every other note number has no meaning (warning).

## 7. Parameters (controllers on the trigger track)

7.1 A Control Change on a trigger track sets a parameter. The value (0 - 127) **holds until the next change** of
the same controller; there is no interpolation (section 2). Readers MAY smooth the steps with a time constant of at
most 30 ms to hide 7-bit stair-steps; they MUST NOT lag further. Before a controller's first value, the visualizer's
own value is in force. In the JSON form a point may have the value `null`: from there the visualizer's own value is
in force again (an SMF cannot express this in 0.1).

7.2 Controller map (all "Undefined" in the MIDI 1.0 table [R3]):

| CC | parameter | kind | value mapping |
|---|---|---|---|
| 20 | `reactivity` | core | gain `2^((v - 64) / 32)`: 0 -> x0.25, 64 -> x1, 127 -> x3.9 |
| 21 | `brightness` | core | `v / 127`: 0 = black, 127 = full |
| 22, 23 | reserved | | ignored in 0.1 (warning) |
| 24 - 31, 102 - 119 | target parameters | target | declared by the visualizer: `min + (max - min) x v / 127` (`lin`) or `min x (max / min)^(v / 127)` (`log`) |

Other controllers on a trigger track are ignored (information). That includes volume (7) and pan (10), which some
DAWs add on export (Cubase: "Export Inspector Volume/Pan" [C2]). The LSB controllers 52 - 63 that pair with 20 - 31
are not read in 0.1 (7-bit values only).

7.3 Same controller twice at one tick: the later one wins.

## 8. Edge cases

| case | rule |
|---|---|
| events before song time 0 (negative offset) | notes that start before 0 and sections that end before 0 are dropped (warning, counted); a section that began before 0 is in force at 0; for controllers, the last value before 0 is in force at 0 |
| events after the song (when the reader knows `duration`) | dropped (warning, counted); a held note running past the end is cut at the end |
| a long empty lead-in | if the first cue (section, note or controller) is later than 8 s, readers warn: the audio may not start at bar 1 (set `offset`) |
| several trigger tracks | merged (section 6.1) |
| several marker tracks / markers on several tracks | merged by time (section 5) |
| channels | ignored on trigger tracks; a reader MAY offer a channel filter for format 0 files that mix the music and the cues |
| overlapping held notes | first-in first-out pairing; active while any sounds (section 6.2) |
| Note On velocity 0 | Note Off [R2 p.9] |
| running status | supported, also across delta-times; cancelled by sysex and meta events [R1 p.5 - 6] |
| sysex, unknown meta events, unknown chunks | skipped by their length [R1 p.2, p.5 - 6] |
| FF 54 SMPTE Offset | ignored (section 4.4) |
| no tempo / no meter | 120 BPM / 4/4 [R1 p.4] (information) |
| a script with nothing in it | warning |

## 9. Visualizer manifest

A visualizer that uses targets publishes a manifest: a JSON object that says what its target notes, target
controllers, extra section names and extra keys mean. Readers use it to name events and to check scripts; scripts
do not contain it.

```json
{
  "name": "linn-logo",
  "triggerNames": ["LINN"],
  "targets": [
    { "note": 48, "id": "pulse", "label": "pulse the spectrum" },
    { "note": 49, "id": "ring", "label": "expand the ring" },
    { "note": 50, "id": "spark", "label": "emit sparks" }
  ],
  "params": [
    { "cc": 24, "id": "shatter", "label": "shatter intensity", "min": 0, "max": 2, "curve": "lin", "default": 1 },
    { "cc": 25, "id": "travel", "label": "radial travel", "min": 0, "max": 1.2, "curve": "lin", "default": 0.5 },
    { "cc": 26, "id": "frame", "label": "frame kick threshold", "min": 0.3, "max": 1, "curve": "lin", "default": 0.68 },
    { "cc": 27, "id": "width", "label": "particle width", "min": 0, "max": 3, "curve": "lin", "default": 1 }
  ],
  "sections": [],
  "keys": []
}
```

| field | meaning |
|---|---|
| `name` | the visualizer's name |
| `triggerNames` | extra trigger-track names (section 6.1) |
| `targets[]` | `note` 48 - 71, `id` (the event's id), `label`, `hold` (true: active while the note sounds; default false) |
| `params[]` | `cc` 24 - 31 or 102 - 119, `id` (also the marker key), `label`, `min`, `max`, `curve` `lin` or `log`, `default` |
| `sections[]` | extra section names the visualizer has presets for |
| `keys[]` | extra marker keys that are not controller parameters (e.g. `preset`) |

The manifest above is the one for the spectrum visualizer (`logo-v6-live.html`); its parameter ranges are the
ranges of its settings panel. Its `sens` setting is the core `reactivity` (CC 20, key `sens`).

## 10. Precedence

What the visualizer shows, per parameter, highest first:

1. a controller lane, from its first value on (until a JSON `null` releases it);
2. the current section's `key=value` override;
3. the visualizer's own preset for the current section name;
4. the user's settings;
5. the visualizer's defaults.

Timing and structure:

- A file with tempo events replaces the visualizer's beat tracking and tempo setting; its meter replaces the meter
  setting. A file without tempo events (120 BPM by default) SHOULD NOT override a visualizer's detected tempo for
  beat-synced effects unless the script uses bar positions; readers report "no tempo".
- If the script has at least one section, its sections replace the visualizer's own section detection for the whole
  song; before the first section marker no section is in force.
- Triggers add to the visualizer's audio reactions; they do not mute them. `clean` and `freeze` override everything
  while held; `blackout` and `brightness` darken the final picture.
- A visualizer SHOULD offer a switch to ignore the script, and MAY offer a "script only" mode that mutes its own
  audio-detected hits.

## 11. Versioning

11.1 **Declaring.** An SMF declares its version with a version line: a Text event (`FF 01`) or a Marker (`FF 06`)
whose text is

```
[#]cue-midi=MAJOR.MINOR [offset=SECONDS]      e.g.  #cue-midi=0.1   or   #cue-midi=0.1 offset=-8
```

(`=`, `:`, `/` or a space may separate the name and the version). The line is not a section. A file without one is
read as the reader's own version. The JSON form declares `"protocol": "cue-midi"` and `"version": "0.1"`.

11.2 **Compatibility.**

- Minor versions only add: new core notes in the reserved range 43 - 47, new core controllers 22 - 23, new section
  names, new keys, new JSON fields. A reader MUST read a file of a newer minor version of its major version, ignore
  what it does not know (reserved notes and controllers, unknown keys and fields), and report the newer version as
  information.
- A different major version may change meanings. A reader SHOULD warn and MAY read it on a best-effort basis.
- Writers SHOULD declare the lowest version whose features they use.
- 0.x versions are drafts: the major version stays 0 until the protocol is published as 1.0.

## 12. JSON form

The JSON form is the same model, for hand-written scripts and for tools; the reference reader's output (section 13)
is valid JSON form and reloads unchanged.

12.1 **Time fields.** Every timed entry has one of:

- `t`: song time in seconds (the offset does **not** apply: it is already song time);
- `pos`: `"BAR:BEAT"` (section 4.3), placed through the meter and tempo maps, then shifted by `offset`;
- `beat`: quarter notes from tick 0, placed through the tempo map, then shifted by `offset`.

Tempo entries take `beat` or `pos`; meter entries take `bar` (they start at a bar line).

12.2 **Fields.**

| field | type | meaning |
|---|---|---|
| `protocol` | `"cue-midi"` | required |
| `version` | `"0.1"` | the protocol version |
| `offset` | number | song time of tick 0 / beat 0 (section 4.4), default 0 |
| `duration` | number | optional song length in seconds |
| `tempo[]` | `{beat or pos, bpm}` | default 120 BPM |
| `meter[]` | `{bar, num, den}` | default 4/4 |
| `sections[]` | `{t / pos / beat, name, index?, params?}` | `name` may carry the marker syntax (`"DROP sens=0.8"`); `end` is computed |
| `events[]` | `{t / pos / beat, note or action or slot, vel or v, dur or endPos}` | `action`: a core action or a target id from the manifest; `slot`: target slot 0 - 23; `vel` 1 - 127 or `v` 0 - 1 (default 127); `dur` seconds or `endPos` |
| `lanes[]` | `{cc or param, points: [{t / pos / beat, v}] or [[t, v]]}` | `v` 0 - 127, or `null` to release |

Readers ignore fields they do not know (forward compatibility). The reference reader's output adds computed fields
(`tick`, `bar`, `beat`, `kind`, `id`, `hold`, `end`, `known`, `warnings`, `source`); they are ignored on reload.

12.3 **JSON Schema** (draft 2020-12) for hand-written files:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "cue-midi-0.1.schema.json",
  "type": "object",
  "required": ["protocol"],
  "properties": {
    "protocol": { "const": "cue-midi" },
    "version": { "type": "string", "pattern": "^\\d+\\.\\d+$" },
    "offset": { "type": "number" },
    "duration": { "type": "number", "exclusiveMinimum": 0 },
    "tempo": { "type": "array", "items": { "type": "object", "required": ["bpm"],
      "properties": { "bpm": { "type": "number", "exclusiveMinimum": 0 }, "beat": { "type": "number" }, "pos": { "$ref": "#/$defs/pos" } } } },
    "meter": { "type": "array", "items": { "type": "object", "required": ["bar", "num", "den"],
      "properties": { "bar": { "type": "integer", "minimum": 1 }, "num": { "type": "integer", "minimum": 1 }, "den": { "enum": [1, 2, 4, 8, 16, 32, 64] } } } },
    "sections": { "type": "array", "items": { "allOf": [{ "$ref": "#/$defs/timed" }, { "type": "object", "required": ["name"],
      "properties": { "name": { "type": "string" }, "index": { "type": "integer" }, "params": { "type": "object" } } }] } },
    "events": { "type": "array", "items": { "allOf": [{ "$ref": "#/$defs/timed" }, { "type": "object",
      "properties": { "note": { "type": "integer", "minimum": 0, "maximum": 127 }, "action": { "type": "string" }, "slot": { "type": "integer", "minimum": 0, "maximum": 23 },
        "vel": { "type": "integer", "minimum": 1, "maximum": 127 }, "v": { "type": "number", "minimum": 0, "maximum": 1 },
        "dur": { "type": "number", "minimum": 0 }, "endPos": { "$ref": "#/$defs/pos" } },
      "anyOf": [{ "required": ["note"] }, { "required": ["action"] }, { "required": ["slot"] }] }] } },
    "lanes": { "type": "array", "items": { "type": "object", "required": ["points"],
      "properties": { "cc": { "type": "integer", "minimum": 0, "maximum": 127 }, "param": { "type": "string" },
        "points": { "type": "array", "items": { "oneOf": [
          { "type": "array", "prefixItems": [{ "type": "number" }, { "type": ["number", "null"], "minimum": 0, "maximum": 127 }], "minItems": 2, "maxItems": 2 },
          { "allOf": [{ "$ref": "#/$defs/timed" }, { "type": "object", "required": ["v"], "properties": { "v": { "type": ["number", "null"], "minimum": 0, "maximum": 127 } } }] }] } } },
      "anyOf": [{ "required": ["cc"] }, { "required": ["param"] }] } }
  },
  "$defs": {
    "pos": { "type": "string", "pattern": "^-?\\d+(:\\d+(\\.\\d+)?)?$" },
    "timed": { "type": "object", "anyOf": [{ "required": ["t"] }, { "required": ["pos"] }, { "required": ["beat"] }],
      "properties": { "t": { "type": "number" }, "pos": { "$ref": "#/$defs/pos" }, "beat": { "type": "number" } } }
  }
}
```

12.4 **Example** (a short show; `example/cue-example.json` is a complete one, the same show as
`example/cue-example.mid`):

```json
{
  "protocol": "cue-midi", "version": "0.1", "offset": 0,
  "tempo": [{ "pos": "1:1", "bpm": 120 }, { "pos": "9:1", "bpm": 140 }],
  "meter": [{ "bar": 1, "num": 4, "den": 4 }, { "bar": 17, "num": 3, "den": 4 }],
  "sections": [{ "pos": "1:1", "name": "INTRO" }, { "pos": "9:1", "name": "DROP sens=1.4" }, { "pos": "17:1", "name": "BREAK" }],
  "events": [
    { "pos": "9:1", "action": "hit", "vel": 127 },
    { "pos": "9:3", "action": "pulse", "vel": 110 },
    { "pos": "16:3", "action": "freeze", "endPos": "17:1" }
  ],
  "lanes": [{ "param": "shatter", "points": [{ "pos": "5:1", "v": 40 }, { "pos": "9:1", "v": 127 }, { "pos": "17:1", "v": null }] }]
}
```

## 13. Reader API (`cue-midi.js`)

One file, no dependencies. In a browser it defines `window.CueMidi` (load it with `<script src="cue-midi.js">`; it
works from `file://`). In node: `const CueMidi = require('./cue-midi.js')` (or `createRequire` from an ES module).

| call | returns |
|---|---|
| `CueMidi.parse(bytes, options)` | the model from SMF bytes (`ArrayBuffer` or `Uint8Array`). Never throws on bad data: problems are in `model.warnings`, `model.ok` is false when nothing usable came out. Throws `TypeError` only when `bytes` is not bytes. |
| `CueMidi.fromJSON(jsonOrString, options)` | the model from the JSON form (string, bytes or object) |
| `CueMidi.sectionAt(model, t)` | the section in force at song time `t`, or null |
| `CueMidi.hitsIn(model, t0, t1)` | the momentary events with `t0 < t <= t1` (call once per frame with the previous and current song time) |
| `CueMidi.heldAt(model, t)` | `{ id: strength }` of the held actions sounding at `t` |
| `CueMidi.laneValueAt(lane, t)` | a lane's raw value (0 - 127) at `t`, or null |
| `CueMidi.paramAt(model, id, t, manifest)` | a parameter's value at `t` by precedence 1 - 2 (section 10), in its own unit, or null (the visualizer decides) |
| `CueMidi.ccToValue(cc, v, manifest)` | a raw controller value in its parameter's unit (section 7.2) |
| `CueMidi.barBeat(model, t)` | `{ bar, beat, num, den }` at song time `t` |
| `CueMidi.noteName(n, middleC)` | `noteName(36, 3)` = `"C1"`, `noteName(36, 4)` = `"C2"` |
| constants | `PROTOCOL`, `VERSION`, `TRIGGER_NAME`, `SECTIONS`, `CORE_NOTES`, `CORE_CCS`, `NOTE_CORE`, `NOTE_TARGET`, `MESSAGES` |

`options`: `manifest` (section 9; enables target names and checks), `offset` (seconds; overrides the file's),
`duration` (seconds; enables the after-the-end check and closes the last section), `triggerNames` (extra names),
`channel` (1 - 16: read only that channel on trigger tracks).

The model:

```
{ protocol, version, declared, ok,
  source:   { type: "smf" | "json", format, division: { ppq } | { smpte: { fps, tpf } }, tracks: [{ index, name, events, cue }], length },
  offset, duration,
  tempo:    [{ t, tick, beat, bpm, us, implicit }],
  meter:    [{ t, tick, beat, bar, num, den, implicit }],
  sections: [{ t, end, tick, name, index, known, params, raw, bar, beat }],
  events:   [{ t, dur, tick, note, vel, v, kind: "core" | "target" | "reserved" | "unmapped", id, hold, slot, ch, track, bar, beat }],
  lanes:    [{ cc, kind: "core" | "target", param, points: [{ t, v, tick, bar, beat }] }],
  warnings: [{ level: "error" | "warn" | "info", code, data, msg, t, tick, track }] }
```

Times `t`, `end`, `dur` are seconds of song time. `id` is the core action, the manifest's target id, or null
(reserved, unmapped, or a target without a manifest). Players use only events with an `id`.

A minimal frame loop:

```js
const show = CueMidi.parse(await file.arrayBuffer(), { manifest, duration: audio.duration });
let last = 0;
function frame() {
  const t = audio.currentTime;
  for (const e of CueMidi.hitsIn(show, last, t)) trigger(e.id, e.v);       // hit, burst, flash, invert, pulse, ring, spark, ...
  const held = CueMidi.heldAt(show, t);                                     // { freeze: 1, clean: 0.8, ... }
  const shatter = CueMidi.paramAt(show, 'shatter', t, manifest) ?? settings.shatter;
  const section = CueMidi.sectionAt(show, t);                               // { name: 'DROP', params, ... } | null
  last = t; requestAnimationFrame(frame);
}
```

(After a seek, set `last = t` before the next frame so the skipped hits do not fire.)

Tests: `node --test test/parser.test.mjs` (from this folder). `node example/make-example.mjs` rewrites the examples.

## 14. Warnings

Each warning has a stable `code` (tools translate by code), a `level` and `data` for the message.

| code | level | meaning |
|---|---|---|
| `NOT_SMF`, `NOT_SMF_JSON`, `SMF_SHORT` | error | not an SMF / a JSON file given as MIDI / header cut short |
| `SMF_FORMAT2`, `DIVISION_ZERO` | error | format 2 / untimeable division |
| `SMF_FORMAT_UNKNOWN`, `TRACK_COUNT`, `TRACK_TRUNCATED`, `BAD_EVENT` | warn | structural problems; reading continues where possible |
| `TRACK_NO_END`, `CHUNK_UNKNOWN`, `SMPTE_DIVISION` | info | |
| `NO_TEMPO`, `NO_METER` | info | SMF defaults used |
| `METER_OFF_BAR` | warn | a time signature off a bar line |
| `VERSION_NEWER` (info), `VERSION_MAJOR`, `VERSION_BAD` (warn) | | section 11 |
| `NO_CUE_TRACK` (warn), `CUE_TRACK_FALLBACK` (info) | | section 6.1 |
| `NO_MARKERS`, `MARKER_UNKNOWN_NAME` | info | |
| `MARKER_TOKEN`, `MARKER_SAME_TICK`, `KEY_UNKNOWN`, `KEY_RANGE`, `KEY_BAD_VALUE` | warn | section 5 |
| `NOTE_UNMAPPED`, `NOTE_RESERVED`, `NOTE_TARGET_UNDECLARED`, `NOTE_UNTERMINATED`, `HELD_ZERO_LENGTH` | warn | section 6 |
| `CC_RESERVED`, `CC_UNDECLARED` (warn), `CC_IGNORED`, `MSG_IGNORED` (info) | | section 7 |
| `EVENT_BEFORE_START`, `EVENT_AFTER_END`, `LEAD_IN`, `EMPTY` | warn | section 8 |
| `JSON_PARSE` (error), `JSON_PROTOCOL`, `JSON_ENTRY` (warn) | | section 12 |

Repeated problems are reported once with a `count` and the first place they happened.

## 15. Authoring in Cubase

Facts from the Cubase Pro 16 Operation Manual on steinberg.help [C1 - C12]; the same pages exist for Cubase 14 and
15 and for Artist / Elements. `guide.html` walks through these steps with drawings.

1. **Markers.** Add a marker track: Add Track, pick Marker (open More Tracks if it is not shown) [C12, C3]. Alt-click on the marker track adds a position marker;
   Shift-Alt-click adds one and lets you name it at once [C4]. Name them `INTRO`, `BUILD`, `DROP`, `BREAK`,
   `OUTRO` (with overrides such as `DROP sens=0.8`), and `END` where the show ends. The Markers window (Project >
   Markers, Ctrl/Cmd-M) lists and edits them [C5].
2. **Trigger track.** Project > Add Track > MIDI; type the track name `CUE` in the Name field [C6] (or double-click
   a track name to rename it [C7]). The track needs no instrument.
3. **Notes.** Draw a MIDI part on the `CUE` track and open it in the Key Editor (double-click the part) [C8]. Draw
   notes with the Draw tool; a click gives a note of the Length Quantize value, a drag a longer one [C10]. Velocity
   is the strength. Use note numbers from section 6.3 (Cubase shows 36 as "C1").
4. **Controller curves.** In the Key Editor's controller display, Create Controller Lane and pick the controller
   (CC 20 / 21 / 24 ...); if it is not in the list, Set up Available Controllers [C11]. Draw values with the Draw
   tool or the Line tool; the Line tool writes discrete events whose density is set by Length Quantize [C9].
5. **Export.** File > Export > MIDI File, choose a name, Save; then the Export Options dialog [C1, C2]:
   - **Export Markers**: on (writes markers as SMF marker events) [C2];
   - **Export as Type 0**: off (type 1 keeps the tracks and their names apart) [C2];
   - **Export Locator Range**: off, so the file starts at the project start (if on, only the range between the
     locators is exported [C2]; then set `offset` to match);
   - **Export Automation**: on if you drew controller curves as automation rather than in the part [C2];
   - **Export Inspector Volume/Pan**: may add CC 7 / CC 10 to the `CUE` track; readers ignore them [C2];
   - **Export Resolution**: any value from 24 to 960 PPQ works; 480 or 960 keeps the timing fine [C2].
   The file includes the tempo and time-signature events of the Tempo Track Editor, or only the current tempo and
   signature if the tempo track is deactivated on the Transport panel [C1].
6. **Audio.** Export the mix from bar 1 (the project start). If it starts elsewhere, set `offset` (section 4.4).

Not found in the Steinberg documentation (so not claimed here): that Cubase writes the track name as an `FF 03`
event in the exported file, and the default "60 = C3" note display. Both are standard behaviour of Cubase as
observed by users; the checker in `guide.html` shows the track names and note numbers found in a file, which settles
it for any given export.

## 16. Other DAWs

- **REAPER**: File > Export Project MIDI writes the whole project (or a time selection, or selected tracks / items)
  as one type 1 (multitrack) or type 0 file, with options "Embed project tempo/time signature changes", "Embed SMPTE
  offset", "Export project markers as MIDI markers or cues", "Only export project markers that begin with #"
  [D2]. Cue-midi reads markers and cue points alike and accepts the `#` tag (section 5.2).
- **Ableton Live**: File > Export MIDI Clip exports one MIDI clip [D1]; the manual does not mention tempo changes or
  locators/markers in the file. Use one clip for the `CUE` track and the JSON form (or another DAW) for sections
  and tempo changes.
- **Other DAWs**: check what your DAW's MIDI export writes (tempo map, markers, track names); `guide.html`'s checker
  shows it. Otherwise write the JSON form.

## 17. References

- [R1] MIDI Manufacturers Association, *Standard MIDI Files 1.0* (RP-001, revised February 1996).
  https://midi.org/standard-midi-files-specification - chunks, variable-length quantities p.2; header and division
  p.3; formats, default tempo / meter, unknown formats p.4; track events, running status, sysex p.4 - 6; meta events (FF 03 track name, FF 06 marker, FF 07 cue
  point, FF 2F, FF 51 tempo, FF 54, FF 58 time signature) p.7 - 9.
- [R2] MIDI Manufacturers Association, *MIDI 1.0 Detailed Specification*, document version 4.2.1 (revised February
  1996). https://midi.org/midi-1-0-core-specifications - note number 60 = middle C p.9; Note On velocity 0 = Note
  Off p.9.
- [R3] MIDI Association, *MIDI 1.0 Control Change Messages (Data Bytes)*.
  https://midi.org/midi-1-0-control-change-messages - controllers 20 - 31 and 102 - 119 "Undefined".
- [R5] RFC 2119, *Key words for use in RFCs to Indicate Requirement Levels*. https://www.rfc-editor.org/rfc/rfc2119
- [C1] Steinberg, Cubase Pro 16, *Exporting MIDI Tracks as Standard MIDI Files*.
  https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/track_handling/track_handling_exporting_midi_tracks_as_standard_midi_file_t.html
- [C2] Steinberg, Cubase Pro 16, *Export Options Dialog for MIDI Files*.
  https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/track_handling/track_handling_export_options_for_midi_files_r.html
- [C3] Steinberg, Cubase Pro 16, *Marker Track*.
  https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/markers/markers_marker_track_r.html
- [C4] Steinberg, Cubase Pro 16, *Adding and Editing Markers on the Marker Track*.
  https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/markers/markers_editing_markers_on_the_marker_track_c.html
- [C5] Steinberg, Cubase Pro 16, *Markers Window*.
  https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/markers/markers_marker_window_r.html
- [C6] Steinberg, Cubase Pro 16, *Add Track Dialog - MIDI*.
  https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/tracks_and_channels/tracks_and_channels_add_track_midi_settings_r.html
- [C7] Steinberg, Cubase Pro 16, *Renaming Tracks*.
  https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/track_handling/track_handling_renaming_tracks_t.html
- [C8] Steinberg, Cubase Pro 16, *Key Editor*.
  https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/midi_editors/midi_editors_key_editor_r.html
- [C9] Steinberg, Cubase Pro 16, *Line Tool Modes for Controller Events*.
  https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/midi_editors/midi_editors_line_tool_modes_r.html
- [C10] Steinberg, Cubase Pro 16, *Inserting Note Events with the Draw Tool*.
  https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/midi_editors/midi_editors_note_events_with_draw_tool_drawing_c.html
- [C11] Steinberg, Cubase Pro 16, *Adding Controller Lanes*.
  https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/midi_editors/midi_editors_controller_lanes_adding_t.html
- [C12] Steinberg, Cubase Pro 16, *Adding Tracks via the Add Track Dialog*.
  https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/track_handling/track_handling_tracks_via_the_project_menu_adding_t.html
- [D1] Ableton, *Live 12 Reference Manual*, 5 Managing Files and Sets, "Exporting MIDI Files".
  https://www.ableton.com/en/manual/managing-files-and-sets/
- [D2] Cockos, *REAPER User Guide* v7.86, section 13.39 "Exporting Project MIDI" (p.272).
  https://www.reaper.fm/userguide.php

## Appendix A. Note table

| note | 60 = C3 (Cubase) | 60 = C4 (scientific) | meaning |
|---|---|---|---|
| 36 | C1 | C2 | core `hit` |
| 37 | C#1 | C#2 | core `burst` |
| 38 | D1 | D2 | core `flash` |
| 39 | D#1 | D#2 | core `invert` |
| 40 | E1 | E2 | core `freeze` (held) |
| 41 | F1 | F2 | core `clean` (held) |
| 42 | F#1 | F#2 | core `blackout` (held) |
| 43 - 47 | G1 - B1 | G2 - B2 | reserved |
| 48 - 59 | C2 - B2 | C3 - B3 | target slots 0 - 11 (spectrum: 48 `pulse`, 49 `ring`, 50 `spark`) |
| 60 - 71 | C3 - B3 | C4 - B4 | target slots 12 - 23 |
| other | | | no meaning |
