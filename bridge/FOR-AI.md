# For AI assistants: bringing a Lyra visualizer export into a program

You are helping someone use an export of the Lyra visualizer (this repository's `lyra.html`) in Blender,
After Effects, DaVinci Resolve or OBS. This page is the whole procedure. `<repo>` is the folder this file's parent
folder is in; `<export>` is the export folder the person names.

## Rules

1. **Read `<export>/lyra-info.json`, never `lyra-data.json`.** The info file is a few KB: frame rate, frame count,
   picture size, channel names with their meaning, and where the bars and beats fall. The data file holds a number per
   channel per frame and can be many megabytes; the scripts read it, you do not need to.
2. **Use the scripts in `<repo>/bridge/`** rather than writing the import yourself. They are tested (see
   `bridge/README.md`, section 3) and safe to run twice.
3. **Show the one-line result** each script returns. It says what was made and, under `notes`, what was skipped.
4. **Ask before anything that cannot be undone** in the person's project (deleting, overwriting a saved file), and do
   not install software or MCP servers on their machine without their yes.
5. If no export exists yet and you have Lyra's own MCP server (tools named `lyra_*`), make it: `lyra_open`, then
   `lyra_export`, then `lyra_import_code` for the program's import code. Without it, the person makes the export:
   open `lyra.html` in Chrome or Edge, drop the song, press E, then "PNG SEQUENCE + DATA".
   `<repo>/bridge/sample/` has a small data-only file for trying things out.

## With Lyra's own MCP server

The `lyra_*` tools (setup: `mcp/README.md`) run the player for you. A good order: `lyra_files` to find the song,
`lyra_open`, `lyra_song` for its structure (bars, energy, where it rises), `lyra_describe` and `lyra_set` for the
look, `lyra_still` to see it before anything long, then `lyra_video` for an MP4 or `lyra_export` for a folder.
Videos and exports run on by themselves: check them with `lyra_export_status` rather than starting them again.
For phone videos pass `shape: "tall"` (9:16) or `"square"` (1:1) to `lyra_still`, `lyra_video` and `lyra_export`: they show
the middle of the picture, without the meters and readouts at the edges. For an album or set preview, `lyra_xfd` makes an
XFD: a part of each song, each fading into the next over `fade_bars` bars; a part starts at `from` (a time) or `at` (a bar: 17, or 17.1.1), and without either it is the song's loudest bars. The person can make the same XFD in the player's export panel (E): tick the songs, type where each starts, and copy the parts it got as lines (name, from, to, bar).
To change the look during the song, set cues with `lyra_timeline`: each says at which bar (`"33.1.1"`, from `lyra_phrases`'
sections) or time some settings change, and the numbers can glide over `ramp_bars`; the settings themselves stay as they are.
A cue can bring its change in with a `transition` instead of a cut (`fade`, `flash` for a drop, `wipe`, `iris`, `zoom`, `stars`)
over `transition_bars` bars; keep flashes for the biggest moments, since every one is a fade for people who ask for less motion.
Words on the picture (a title at the start, the artist's name, a section name at the drop) go in with `lyra_text`: each at a bar
or time, for `bars` or `seconds`, with `place`, `size`, `anim`, `style` and `color`. The person sees and edits the same cues and texts
as lines in the player's timeline window (key K), so keep labels and words short and readable.
A cue's or text's `at` can also name a section role from `lyra_phrases`: `"drop"` (every drop), `"drop#2"`, `"build#1-1"` (a bar before
the first build). Such a timeline fits any song, and `lyra_scene` saves it with the look as a scene file to use on the next song. A look alone
(no cues or texts) is a preset: `lyra_preset` saves it as a `.lyra-preset.json` file, lists such files and puts one on the player. Each look
keeps its own settings, so switch the look first, then set (`lyra_describe`: `kept` says which settings are shared by every look). For the person to read and
change by hand, write the look's settings file instead: copy `looks/cute.toml` (or `default`, `star`), keep only the lines that differ, and put it on with
`lyra_preset` `open`; wrong lines come back with their numbers. People export and import the same file in the settings window (`docs/SETTINGS.md`).
For a 3D look, `lyra_set` `g3=on` turns on the 3D layer (stars, the spectrum as tilted rings, every look's own, or in the star look strings of light falling from Vega: `g3form`; the pillars are no longer offered; three more things in the background a look, each on its own switch: `g3dome` `g3planet` `g3galaxy`, `g3floor` `g3solids` `g3streaks`, `g3candy` `g3cplanet` `g3ribbon`; and a model the person gives as a
`.glb` with `lyra_3d`); the camera is the settings `g3yaw`, `g3pitch`, `g3dist`, `g3fov`, `g3h`, `g3spin` (degrees a bar) and `g3push`, and
timeline cues can move it. `lyra_3d` says whether the person's browser draws it (it needs WebGL2) and where the camera is at a time. With the 3D layer on, `lyra_export` and `lyra_data` also write that camera
frame by frame (`cam_x` … `cam_fov`; `camera: true` asks for it with the layer off), and the Blender and After Effects scripts
build the same camera from it; in Blender, pass the model's file as `model=` to put it where the player had it (its own glTF animation, skeletons included, set with `g3anim`,
`g3abars` and `g3clip`, is keyed there frame by frame from `model_clip` / `model_t`). The Blender
script also builds the layer's stars and its spectrum (pillars, strings or rings) in 3D (`meta.layer3d`), driven by the data, and so does the After
Effects script (3D layers under a null `LYRA 3D`, moved by expressions; 800 of the 2400 stars unless `stars` says more);
export 64 bands for the page's look, and the logo only (`layers: "logo"`) so the frames do not draw them twice.
`lyra_export` with `words: "apart"` leaves the lyrics and the text layer out of the frames; the data says where the page
draws them (`meta.words`, `events.texts`), and the After Effects and Blender scripts set them as editable text there.
Lyrics are in `LYRICS.md`; words you wrote that have no times yet go in with `lyra_lyrics_import` `draft: true`, and the person
times them by ear in the player (K, the lyrics tab).
Save the person's work for one song with `lyra_project_save` (settings, phrases, lyrics, subject, timeline cues and texts); `lyra_project_open` brings it back.
Paths must be inside the folders the server was given; `lyra_files` lists them. For OBS, `lyra_obs_source` gives the
`CreateInput` settings for the OBS server. The person may not see a still in their app, so say in words what it shows.

## The channels (what to drive things with)

`kick` and `hat` jump on drum hits and fall back (0 to about 1). `energy` is how full the section is, `low` and `mid`
the bass and mid level (0 to 1, smooth). `break` goes to 1 when the music is full or a hit lands hard. `beat` counts
quarter notes, `bar` counts bars, `beat_phase` and `bar_phase` run 0 to 1 inside each. `band_01`... are the spectrum,
low to high, on one shared scale, so high bands are small: scale them up. `level_l`, `level_r`, `lufs`, `song_time`
are levels and time. Full table: `bridge/DATA-FORMAT.md`.

Good first mappings: scale or brightness from `kick`; glow, camera distance or opacity from `energy`; rotation from
`beat`; a row of bars from `band_*`; cuts and scene changes on the bar markers.

## Blender

Needs an MCP tool that runs Python in Blender (`execute_blender_code` on "MCP for Blender"; the equivalent on Blender's
own Lab server).

```python
import runpy
lyra = runpy.run_path(r"<repo>/bridge/blender/lyra_blender.py")
print(lyra["lyra_import"](r"<export>"))
```

`lyra_import(path, name="LYRA_DATA", frame_start=1, set_scene=True, plane=True, audio=True, markers=True, channels=None)`
makes the Empty `LYRA_DATA` (one animated custom property per channel), the plane `LYRA_FRAMES` (the PNG sequence,
emission with alpha, 2 units high, facing +Z), the sound strip `LYRA_AUDIO` and a marker per bar, and sets the scene's
frame rate and range. `channels=["kick", "energy", "band_*"]` keeps only some.

To make something follow a channel (`var` is the channel's value):

```python
lyra["lyra_drive"]("Cube", "scale", "kick", "1 + var * 0.5")
lyra["lyra_drive"]("Cube", "rotation_euler", "beat", "var * 1.5708", 2)          # index 2 = Z
lyra["lyra_drive"](bpy.data.lights["Light"], "energy", "energy", "200 + var * 3000")
```

Or read a value yourself: `bpy.data.objects["LYRA_DATA"]["kick"]` at the current frame.

## After Effects

Needs an MCP tool that runs ExtendScript. On `@kumoproductions/mcp-aftereffects` that is the `eval.run` operation of
`ae_do`, available only when the server was started with `AE_MCP_ENABLE_EVAL=1`; call `ae_context` first to see the
exact shape. `Dakkshin/after-effects-mcp` cannot run this file (its `run-script` only accepts its own scripts): ask
the person to run it once by hand (File > Scripts > Run Script File...), then continue with that server's tools.

```js
$.global.LYRA = { data: "<export, with forward slashes>", quiet: true };
$.evalFile("<repo>/bridge/ae/lyra_ae.jsx");
$.global.LYRA_RESULT
```

Always pass `quiet: true`, or a message box will block After Effects until the person closes it. Other options:
`scale` (default 100), `channels: ["kick", "band_*"]`, `frames: false`, `audio: false`, `markers: false`, `name`.

The result starts with `LYRA OK` or `LYRA ERROR`. It makes the composition `LYRA <title>` with the layers
`LYRA DATA` (a null: one Slider Control per channel, named after the channel), `LYRA FRAMES` and `LYRA AUDIO`.
Channels that run 0 to 1 are multiplied by 100 on the sliders. Expressions to put on other layers:

```js
s = thisComp.layer("LYRA DATA").effect("kick")("Slider"); [100 + s * 0.3, 100 + s * 0.3]   // Scale
thisComp.layer("LYRA DATA").effect("energy")("Slider")                                      // Opacity
```

## DaVinci Resolve

With a tool that runs Python (`execute_resolve_code` on `resolve-claude-mcp`, where `resolve` is already defined):

```python
import runpy
lyra = runpy.run_path(r"<repo>/bridge/resolve/lyra_resolve.py")
print(lyra["lyra_resolve"](r"<export>", resolve=resolve))
```

`lyra_resolve(path, resolve=None, timeline_name=None, markers=True, audio=True, set_project=True, marker_color="Blue",
markers_only=False)` makes a bin, a timeline with the sequence and the audio, and a marker per bar.
`markers_only=True` only marks the open timeline.

Without a code tool (`samuelgursky/davinci-resolve-mcp`), do the same with its tools, taking the numbers from
`lyra-info.json` (`meta.files.count`, `meta.fps`, `bars.frames`):

1. `media_pool`, action `import_media`, with
   `clip_infos: [{ "FilePath": "<export>/lyra_%06d.png", "StartIndex": 1, "EndIndex": <count> }]`; then
   `import_media` with `paths: ["<export>/lyra-audio.wav"]`.
2. Make a timeline from the two clips (`media_pool`, action `create_timeline_from_clips`), in a project whose timeline frame rate equals
   `meta.fps`. If the project has no timeline yet you can set it first: `project_settings`, `set_setting`,
   `timelineFrameRate`.
3. For each number in `bars.frames`: `timeline_markers`, action `add`, `frame: <number>`, `color: "Blue"`,
   `name: "bar"`.

Resolve cannot drive a property from the per-frame channels; say so if asked, and suggest Fusion, After Effects or
Blender for that.

## OBS

No export is needed: OBS shows the page live. Read `<repo>/bridge/obs/browser-source.json` and send it as a
`CreateInput` request through the OBS MCP server's create-input tool (`obs-create-input`, `create_input`, or
`create_browser_source`), after replacing the scene name and the song's file name. The page must come from a local web
server started in `<repo>` (for example `python -m http.server 8000`): ask the person to start it, or start it if you
have a shell on their machine and they agree. URL options: `bg=clear`, `hud=0`, `only=logo|around`, `theme=light`,
`src=<file next to the page>`, `play=1`. The `logo` layer is the procedural Canvas spectrum. The `around` layer
contains everything else. No image files are required for the default visual.

## What is not tested

Only the Blender script has run in its real program (4.0 and the 5.3 module). The After Effects and Resolve scripts
were checked against stand-ins, and the OBS route in a headless harness. If a call fails, report the exact message:
it is useful to the person and to this repository.
