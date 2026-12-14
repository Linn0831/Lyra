# For AI assistants: bringing a Linn visualizer export into a program

You are helping someone use an export of the Linn visualizer (this repository's `logo-v6-live.html`) in Blender,
After Effects, DaVinci Resolve or OBS. This page is the whole procedure. `<repo>` is the folder this file's parent
folder is in; `<export>` is the export folder the person names.

## Rules

1. **Read `<export>/linn-info.json`, never `linn-data.json`.** The info file is a few KB: frame rate, frame count,
   picture size, channel names with their meaning, and where the bars and beats fall. The data file holds a number per
   channel per frame and can be many megabytes; the scripts read it, you do not need to.
2. **Use the scripts in `<repo>/bridge/`** rather than writing the import yourself. They are tested (see
   `bridge/README.md`, section 3) and safe to run twice.
3. **Show the one-line result** each script returns. It says what was made and, under `notes`, what was skipped.
4. **Ask before anything that cannot be undone** in the person's project (deleting, overwriting a saved file), and do
   not install software or MCP servers on their machine without their yes.
5. If no export exists yet, the person makes one: open `logo-v6-live.html` in Chrome or Edge, drop the song, press E,
   then "PNG SEQUENCE + DATA". You cannot do this step for them unless you control their browser.
   `<repo>/bridge/sample/` has a small data-only file for trying things out.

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
linn = runpy.run_path(r"<repo>/bridge/blender/linn_blender.py")
print(linn["linn_import"](r"<export>"))
```

`linn_import(path, name="LINN_DATA", frame_start=1, set_scene=True, plane=True, audio=True, markers=True, channels=None)`
makes the Empty `LINN_DATA` (one animated custom property per channel), the plane `LINN_FRAMES` (the PNG sequence,
emission with alpha, 2 units high, facing +Z), the sound strip `LINN_AUDIO` and a marker per bar, and sets the scene's
frame rate and range. `channels=["kick", "energy", "band_*"]` keeps only some.

To make something follow a channel (`var` is the channel's value):

```python
linn["linn_drive"]("Cube", "scale", "kick", "1 + var * 0.5")
linn["linn_drive"]("Cube", "rotation_euler", "beat", "var * 1.5708", 2)          # index 2 = Z
linn["linn_drive"](bpy.data.lights["Light"], "energy", "energy", "200 + var * 3000")
```

Or read a value yourself: `bpy.data.objects["LINN_DATA"]["kick"]` at the current frame.

## After Effects

Needs an MCP tool that runs ExtendScript. On `@kumoproductions/mcp-aftereffects` that is the `eval.run` operation of
`ae_do`, available only when the server was started with `AE_MCP_ENABLE_EVAL=1`; call `ae_context` first to see the
exact shape. `Dakkshin/after-effects-mcp` cannot run this file (its `run-script` only accepts its own scripts): ask
the person to run it once by hand (File > Scripts > Run Script File...), then continue with that server's tools.

```js
$.global.LINN = { data: "<export, with forward slashes>", quiet: true };
$.evalFile("<repo>/bridge/ae/linn_ae.jsx");
$.global.LINN_RESULT
```

Always pass `quiet: true`, or a message box will block After Effects until the person closes it. Other options:
`scale` (default 100), `channels: ["kick", "band_*"]`, `frames: false`, `audio: false`, `markers: false`, `name`.

The result starts with `LINN OK` or `LINN ERROR`. It makes the composition `LINN <title>` with the layers
`LINN DATA` (a null: one Slider Control per channel, named after the channel), `LINN FRAMES` and `LINN AUDIO`.
Channels that run 0 to 1 are multiplied by 100 on the sliders. Expressions to put on other layers:

```js
s = thisComp.layer("LINN DATA").effect("kick")("Slider"); [100 + s * 0.3, 100 + s * 0.3]   // Scale
thisComp.layer("LINN DATA").effect("energy")("Slider")                                      // Opacity
```

## DaVinci Resolve

With a tool that runs Python (`execute_resolve_code` on `resolve-claude-mcp`, where `resolve` is already defined):

```python
import runpy
linn = runpy.run_path(r"<repo>/bridge/resolve/linn_resolve.py")
print(linn["linn_resolve"](r"<export>", resolve=resolve))
```

`linn_resolve(path, resolve=None, timeline_name=None, markers=True, audio=True, set_project=True, marker_color="Blue",
markers_only=False)` makes a bin, a timeline with the sequence and the audio, and a marker per bar.
`markers_only=True` only marks the open timeline.

Without a code tool (`samuelgursky/davinci-resolve-mcp`), do the same with its tools, taking the numbers from
`linn-info.json` (`meta.files.count`, `meta.fps`, `bars.frames`):

1. `media_pool`, action `import_media`, with
   `clip_infos: [{ "FilePath": "<export>/linn_%06d.png", "StartIndex": 1, "EndIndex": <count> }]`; then
   `import_media` with `paths: ["<export>/linn-audio.wav"]`.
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
