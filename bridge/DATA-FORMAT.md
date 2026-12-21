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
| `cam_x`, `cam_y`, `cam_z` | units | where the 3D layer's camera is (only with the camera, see below; since 2026-12-17) |
| `cam_aim_x`, `cam_aim_y`, `cam_aim_z` | units | the point it looks at |
| `cam_fov` | degrees | its vertical field of view |
| `model_clip` | whole number | the model's own animation playing: its `number` in `meta.camera.model.animations`, 0 = none (the model stands as it is) (only with the camera and a model that has animations) |
| `model_t` | seconds | how far into that animation |

All bands share one scale (1 = the song's 99th percentile over every band), so the high bands read much lower than the
low ones: multiply them up, or compare a band with itself, rather than expecting each to reach 1. `kick`, `hat`,
`energy`, `low`, `mid` and `break` are exactly what drives the spectrum on screen, and they follow the player's sensitivity
setting (`meta.sensitivity`).

### The 3D camera

When the player's 3D layer is on (panel P > 3D, setting `g3`), or when the export asks for it (`camera: true` in
`lyraBridge.data`, `lyra_data` and `lyra_export`), the file also carries the 3D layer's camera on every frame, with the
timeline's cues laid over the settings as on screen. Its space: y up, the floor at y 0, a model fitted to the middle,
standing on the floor and 2.4 units from its middle to a corner (times its size setting); at turn 0 the camera looks from
+z towards -z. Into Blender's axes that is (x, -z, y); into After Effects' (x right, y down, z away) it is (x, -y, -z)
times the pixels for one unit, around the composition's middle. There is no roll: the camera's up is the space's up.

`meta.camera` then says this in words and adds `aspect` (the frames' width over their height) and `model`: null, or the
model's file `name`, the `scale` and `move` that fitted it (scale it, then move it, in the player's axes) and `across`
(its box from corner to corner, in units). `bridge/blender/lyra_blender.py` builds this camera (`LYRA_CAMERA`, looking at
`LYRA_AIM`) and, given the model's file, the model in its place; `bridge/ae/lyra_ae.jsx` builds a two-node camera
`LYRA CAMERA`. Both were checked against the page's own projection: the model's corners land in the same place, to 0.001
of the frame's half width. The model's swell on the kick is not in the camera: drive it from `kick`.

When the model has its own glTF animations (since 2026-12-17), `model.animations` lists them: `number` (what
`model_clip` holds), `name`, `gltf_index` (its place in the file's `animations`) and `seconds`; `model_clip` and `model_t`
say on each frame which one plays and how far in (the player's setting `g3anim`: at its own speed, one loop over
`g3abars` bars, or still; `g3clip`: which one; cues can change both). Given the model's file, the Blender script keys every
moving part on every frame from them, turns going along the arc as in the player, and puts each part's own place back
where none plays; the file's animations stay as muted NLA tracks. Checked against the page: the moving box's corners
land within 0.001 units, at keys and between them. Skinned models too (since 2026-12-18): the bones the glTF importer
makes are keyed the same way, each bone put back where the file has its joint when no clip plays, and they bend the mesh
as the player bent it (a column on two joints, its mesh node moved and its joints turned away from the bind pose: every
point within 0.001 units). Morph targets are not played.

### The stars and the spectrum (pillars, strings or rings)

Since 2026-12-17, when the 3D layer is on, `meta.layer3d` carries what is needed to build its stars and its spectrum
pillars in the same space as the camera: `place` (back or front), `amount`, `ink` (the theme's colour), `light` (where the
page's light comes from), `form` (the spectrum's shape: `rings` or `strings`, the setting `g3form`; `pillars` in exports from
before 2026-12-20; null with the spectrum off), then `stars` and the one of `pillars`, `strings` and `rings` that is shown, the others null.

- `stars`: `count` (2400), `palette` (five colours), `points` (`[x, y, z, palette index, seed]` each), `size` (at the lens of
  the range's start) and the rules, in words a script can follow: `s = 0.5 + 0.5 * sin(song_time * (0.7 + 2.3 * seed) + 40 * seed)`,
  shine `0.3 + 0.7 * s`, radius `size * (0.55 + 0.6 * s + 0.9 * kick)` with `size = 0.0374209 * tan(cam_fov / 2)`: a ball as
  bright as the page's soft dot.
- `pillars`: `per_side` (the export's band count: 64 gives the page's 128 pillars), `ring` (3.4), `width`, `sens`, `colors`
  (one a band, lowest first) and the rules: pillar `j` of a side stands at angle `a = side * (j + 0.5) / per_side * 180°` (left
  -1, right 1, 0 in front) at `(ring * sin a, 0, ring * cos a)`, turned `a` about y; height `0.04 + 2.2 * min(1.4, sens * band)`;
  lit in `colour * 0.55`; glowing `colour * (0.15 + 0.6 * min(1.4, sens * band) * (0.45 + 0.55 * min(1, kick + 0.3 * hat)))`.
  The page puts the left channel on the left and the right on the right; the bands here are the two averaged, so both
  sides follow `band_NN`.

- `strings` (since 2026-12-19; since 2026-12-20 offered in the star look only, and Vega's strings of light): seven strings
  falling from Vega (`vega`, above the middle) to a gold bridge, all in one plane through `vega` spanned by `plane.right` and
  `plane.down` (leaning back `plane.tilt` degrees). `sens`, `amp`, `frame` (the bridge's and pegs' colour), `glint`, `stars`,
  `lights`, `bridge` (its points), and `strings`: for each, from the left, `from`, `to` (its foot on the bridge), `side` (the
  way it quivers: in the plane, square to it), `harmonic`, `rate` (Hz), `phase`, `color` and `bands`. The rules: `e = min(1.4,
  sens * (the mean of its bands))`; at `s = 0 .. 1` along the string the point is `from + (to - from) * s + side * amp * e *
  sin(pi * harmonic * s) * cos(2 pi * rate * song_time + phase)`; width `0.035 + 0.03 * e`, alpha `0.65 + 0.35 * min(1, e)`; a
  light at each still point, a peg at `to`; Vega and its two neighbours as `vega_light` says. (Before 2026-12-20 the strings ran
  across between a lyre's two arms: `y`, `z`, `half`, `arm_right`.)
- `rings` (since 2026-12-19; every look's own since 2026-12-20): five tilted rings round `center`. `sens`, `glint`, `stars`, `lights`,
  `ticks` (the outer ring's degree marks), and `rings`: for each, outer first, `radius`, `tilt_x`, `tilt_z`, `turn` (degrees a
  second about the upright), `run` (how fast its three lights run round it, radians a second), `color` and `bands`. The point
  at angle `th` is `(r cos th, 0, r sin th)` turned `tilt_x` about x, then `tilt_z` about z, then `turn * song_time` about y
  (right-handed: about y, +z turns towards +x), then moved to `center`; width and alpha in `width` and `alpha`, the lights
  in `light`.

The strings and rings follow the bands of the two channels averaged, as the page's do.

`more` (since 2026-12-20): the other things in the 3D layer's background that are on, three a look (star: `dome`, `planets`,
`galaxies`; default: `floor`, `solids`, `streaks`; cute: `candy`, `candy_planets`, `ribbons`), with `on` (their settings),
`colors` and, for each, where it stands and how it moves, in words a script or an AI can build from. Since 2026-12-21 `placing`
says how they stand all round the middle, the planet, galaxy, solid, candy and candy-planet lists give each one's centre (and
`kind` for the planets), the floor is centred under the rings at `[0, -3.8, 0]`, and its horizon ring and kick rings are centred
on the far side from the camera. The bridge's Blender and After Effects scripts do not build them yet.
`bridge/blender/lyra_blender.py` builds them under `LYRA_3D`, and `bridge/ae/lyra_ae.jsx` (since 2026-12-18) as 3D layers under a
null `LYRA 3D`, moved by expressions on `LYRA DATA` (see the bridge README).

### Events

`beats` and `bars` are lists of seconds. `kicks` and `hats` are lists of `[seconds, strength 0 to 1]`. They come from
the same analysis as the channels and are handy for markers, cuts and one-shot triggers.

Since 2026-12-16 there are also `sections` (`[seconds, label, role]`, role one of intro, build, drop, break, main, outro),
`phrases` (seconds) and `lyrics` (`[seconds, end seconds, text]`, the lines as the player shows them, with the song's
lyric timing). Sections and phrases are the player's phrase strip (key M): detected, then set by hand, by MCP
(`lyra_phrase_edit`) or from DAW markers (`lyra_phrase_import`). `meta.sections` lists every section of the song with its
start, end, bars, label, role, source (auto, manual, mcp, cue) and confidence, and `meta.phrase_bars` the phrase length.
Cut on `phrases`, change scenes on `sections`.

Since 2026-12-17 there is also `texts`: the text layer's words (`lyra_text`), each `[seconds, end seconds, text, look]`.
Its times are its own, so less than 0 or past the end when it runs over the range; lines are split by `\n`; `look` is
`{ place, size, anim, style, color }` as the text was set.

### The words

An export folder (not `lyraBridge.data()`) says where the page draws the words, in the frames' own pixels, so another
program can set them as text of its own. `meta.words.lyrics` is the lyric block: `x` and `y` (the first row's baseline,
centred), `size` (pixels), `rows_y`, `rows_gap` and `rows_size` for the rows under it (reading, translation), the colours,
the dark edge round the letters (`edge`, `edge_width`) and `rise` (seconds a line takes to come in; it rises 0.3 of
the size, and leaves upwards 0.35 of it when the next line comes). Each `events.texts` entry's `look` gets `frame`:
`x`, `y` (the middle of each of its lines), `size`, `line_gap`, `align`, `color`, `style`, `anim` and, for the wide
style, `tracking` (in ems). A line too wide for the page is drawn smaller there; another program gets the full size.

`meta.files.words` is `in` when the frames have the words drawn in them, or `apart` when they were left out (the export
panel's "words" choice, `lyra_export` with `words: "apart"`). With `apart`, the Blender and After Effects scripts set them
as text objects and text layers of their own.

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
lyraBridge.data({ fps: 30, camera: true })                   // with the 3D camera even when the 3D layer is off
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
