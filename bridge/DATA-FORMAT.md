# lyra-data: what the export folder holds

The player writes one folder per export (key E, "PNG SEQUENCE + DATA"), named `<song>_lyra_<height>p<fps>` with `_logo`
or `_around` added when only one layer was exported.

| File | What it is |
| --- | --- |
| `lyra_000001.png` ... | the picture, one PNG per frame, numbered from 1, RGBA, straight alpha |
| `lyra-data.json` | every channel's value on every frame, plus the beats, bars, kicks and hats as times |
| `lyra-info.json` | the small companion: the same `meta`, and the bar and beat grid. A few KB, safe for an AI assistant to read whole |
| `lyra-audio.wav` | the same stretch of the song, 24-bit stereo PCM at the song's own sample rate |

"DATA ONLY (.json)" downloads just `<song>_lyra-data_<fps>fps.json`: the same file without `meta.files`.

Frame `k` (counting from 0) is the picture `lyra_<k+1>.png`, the value `channels.<name>[k]`, and the moment `k / fps`
seconds into the audio file. Everything is computed from the song's time alone, so two exports of the same song with the
same settings are identical.

## lyra-data.json

```json
{
 "meta": {
  "format": "lyra-data", "version": 1,
  "fps": 30, "frames": 120, "duration": 4,
  "song_in": 10, "song_out": 14,
  "title": "...", "artist": "...",
  "bpm": 174.97, "meter": "4/4", "quarters_per_bar": 4,
  "sensitivity": 1,
  "bands": { "count": 16, "edges_hz": [40, 58.2, "...", 16000] },
  "events": { "beats": "seconds: quarter-note beats", "...": "..." },
  "channels": { "kick": "0 to about 1: jumps on a kick ...", "...": "..." },
  "files": { "frames": "lyra_######.png", "first": 1, "count": 120, "width": 1920, "height": 1080,
             "background": "transparent", "layers": "all", "theme": "dark", "audio": "lyra-audio.wav" }
 },
 "channels": { "kick": [0.02, 0.01, "one number per frame"], "...": [] },
 "events":   { "beats": [0.2835, 0.6264], "bars": [0.9693], "kicks": [[0.46, 1]], "hats": [[0.28, 1]] }
}
```

`meta.channels` and `meta.events` describe every entry in words, so the file explains itself. `song_in` and `song_out`
are the exported stretch in seconds of the song; all times in `events` count from the start of the export, not of the
song. `meta.files` is there only when frames were written with the data.

### Channels

One array per channel, `meta.frames` numbers long, rounded to four decimals.

| Channel | Range | Meaning |
| --- | --- | --- |
| `song_time` | seconds | time from the start of the song |
| `beat` | number | quarter-note beats since the first downbeat (fractional, negative before it) |
| `bar` | whole number | bar number, 1 = the bar of the first downbeat |
| `beat_phase`, `bar_phase` | 0 to 1 | position inside the beat / the bar (0 on the beat / the downbeat) |
| `kick` | 0 to about 1 | jumps on a kick and decays in about 0.13 s; smaller in quiet sections |
| `hat` | 0 to about 1 | jumps on a snare or hat and decays in about 0.16 s |
| `energy` | 0 to 1 | how full the section is (overall level, smoothed) |
| `low`, `mid` | 0 to 1 | bass level (under 110 Hz) and mid level (300 Hz to 2.5 kHz), smoothed |
| `break` | 0 to 1 | 1 while the section is full or a hit lands hard, 0 when calm |
| `level_l`, `level_r` | 0 to 1 | left / right RMS as linear amplitude (a full-scale sine reads 1) |
| `lufs` | LUFS | momentary loudness (400 ms, ITU-R BS.1770), floored at -70 |
| `section`, `phrase` | whole number | section and phrase number in the song, 1 = the first (since 2026-12-16) |
| `section_phase`, `phrase_phase` | 0 to 1 | position inside the section / the phrase |
| `bar_in_phrase` | whole number | bar inside the phrase, 1 = its first bar |
| `band_01` ... `band_NN` | 0 to about 1 | the spectrum from 40 Hz to 16 kHz in 8, 16, 32 or 64 logarithmic bands, left and right averaged |

All bands share one scale (1 = the song's 99th percentile over every band), so the high bands read much lower than the
low ones: multiply them up, or compare a band with itself, rather than expecting each to reach 1. `kick`, `hat`,
`energy`, `low`, `mid` and `break` are exactly what drives the spectrum on screen, and they follow the player's sensitivity
setting (`meta.sensitivity`).

### Events

`beats` and `bars` are lists of seconds. `kicks` and `hats` are lists of `[seconds, strength 0 to 1]`. They come from
the same analysis as the channels and are handy for markers, cuts and one-shot triggers.

Since 2026-12-16 there are also `sections` (`[seconds, label, role]`, role one of intro, build, drop, break, main, outro),
`phrases` (seconds) and `lyrics` (`[seconds, end seconds, text]`, the lines as the player shows them, with the song's
lyric timing). Sections and phrases are the player's phrase strip (key M): detected, then set by hand, by MCP
(`lyra_phrase_edit`) or from DAW markers (`lyra_phrase_import`). `meta.sections` lists every section of the song with its
start, end, bars, label, role, source (auto, manual, mcp, cue) and confidence, and `meta.phrase_bars` the phrase length.
Cut on `phrases`, change scenes on `sections`.

## lyra-info.json

`{ "about", "meta", "bars": { "seconds", "frames" }, "beats": { "seconds", "frames" } }`. `frames` count from 0 at the
first picture. It is small on purpose: an assistant can read it to learn the frame rate, length, picture size and where
the bars fall, without loading the big file.

## The player's side

- Size, frame rate (30 or 60) and range (whole song, or in to out) are the export panel's own controls.
- `layers` selects the full frame (`all`), the procedural Canvas spectrum (`logo`) or the remaining layers (`around`).
  The default spectrum requires no image files. Export the last two sequences separately to composite them.
- `background` selects a transparent or themed background. Effects applied to a composite can differ from those
  applied to individual layers.
- Chrome and Edge write straight into a folder you choose. Other browsers collect everything into one `.zip`
  (limited to about 1.5 GB).
- A 1080p frame is roughly 250 KB: a three-minute song at 30 fps is about 5400 files and 1.4 GB.

For scripts, the page exposes the same things as `window.lyraBridge`:

```js
lyraBridge.data({ fps: 30, from: 10, to: 14, bands: 16 })   // the object above, without meta.files
lyraBridge.json(obj)                                         // that object as the text the player saves
lyraBridge.saveData()                                        // download the data file
await lyraBridge.exportFrames({ zip: true })                 // run the export; zip: true skips the folder dialog
lyraBridge.options                                           // { only, bg, bands }: the panel's choices
```

and three URL options for showing the page inside another program (an OBS browser source, a web view):
`?bg=clear` (no background), `?hud=0` (no key help), `?only=logo` or `?only=around` (one layer). They combine with the
existing `?src=<file>&play=1`, `?theme=light` and `?lang=`.

## Versions

`meta.version` is 1. Later versions will only add fields; a reader should ignore what it does not know.
