# bridge: the visualizer in After Effects, Blender, DaVinci Resolve and OBS

中文说明：[README.zh-CN.md](README.zh-CN.md) · New to MCP: [MCP.md](MCP.md) · For AI assistants: [FOR-AI.md](FOR-AI.md)
· The file format: [DATA-FORMAT.md](DATA-FORMAT.md)

The player stays one HTML file. It connects to other programs in two ways:

1. **An export folder.** The player renders the song frame by frame into numbered PNGs (with a transparent background
   if you want one), and writes next to them what the song does on every frame (`linn-data.json`: kick, hat, energy,
   spectrum bands, beat, bar ...) and the audio. A small script per program brings that folder in: the picture as a
   layer, the data as animated values that can drive anything, a marker on every bar.
2. **The page itself**, shown live inside OBS as a browser source with a transparent background.

The scripts are meant to be run **by an AI assistant through an MCP server** for each program: you say what you want,
the assistant runs the import and then builds on it ("make the title pulse with the kick"). Every script also runs by
hand, without MCP and without AI.

```
song ──> logo-v6-live.html ──(E, PNG SEQUENCE + DATA)──> <song>_linn_1080p30/
                                                          ├ linn_000001.png ...   picture, alpha
                                                          ├ linn-data.json        every channel, every frame
                                                          ├ linn-info.json        small summary for assistants
                                                          └ linn-audio.wav        the same stretch of audio
        blender/linn_blender.py   -> Empty "LINN_DATA" (animated properties), plane "LINN_FRAMES", audio, bar markers
        ae/linn_ae.jsx            -> comp, PNG sequence, audio, null "LINN DATA" with a slider per channel, bar markers
        resolve/linn_resolve.py   -> bin, timeline with the sequence and the audio, bar markers
        obs/browser-source.json   -> the page as a transparent browser source (no export needed)
```

## 1. Make an export

1. Open `logo-v6-live.html` in desktop Chrome or Edge and drop a song on it.
2. Press **E**. Choose the resolution, the frame rate and the range (whole song, or in to out).
3. In the block **AE · BLENDER · RESOLVE** choose the layers (everything / logo only / all but the logo), the
   background (transparent / as shown) and how many spectrum bands the data should carry (8 to 64).
4. Press **PNG SEQUENCE + DATA** and pick a folder. The player makes a subfolder in it and fills it.
   **DATA ONLY (.json)** saves just the data, for when you only want the song's motion and not the picture.

The player draws its foreground spectrum in Canvas without image files. The layer named `logo` is this spectrum.
The `around` layer contains everything else.

Use the frame rate of the project the frames are going into. `bridge/sample/` holds a four-second data file from a
synthetic test loop, to try the scripts without exporting anything.

## 2. Bring it in

Each section gives the MCP route first (what to tell your assistant, and the call it should make), then the route by
hand. Setting up the MCP servers is in [MCP.md](MCP.md). Paths below are examples: use your own.

### Blender

With an assistant (any Blender MCP server with a "run Python" tool: the community *MCP for Blender*, or Blender's own
*Blender Lab MCP server*):

> Import my Linn export at `D:\exports\song_linn_1080p30` with `D:\linn-logo\bridge\blender\linn_blender.py`, then
> make the cube's scale follow the kick.

The assistant runs, through the server's code tool (`execute_blender_code` on MCP for Blender):

```python
import runpy
linn = runpy.run_path(r"D:\linn-logo\bridge\blender\linn_blender.py")
print(linn["linn_import"](r"D:\exports\song_linn_1080p30"))
linn["linn_drive"]("Cube", "scale", "kick", "1 + var * 0.5")
```

By hand: Edit > Preferences > Add-ons > Install from Disk, pick `linn_blender.py`, enable it, then File > Import >
**Linn visualizer export (linn-data.json)**. Or without the window:
`blender -b --python linn_blender.py -- <export folder> --save scene.blend`.

What you get: an Empty `LINN_DATA` whose custom properties (`kick`, `energy`, `band_01` ...) are keyframed on every
frame; a plane `LINN_FRAMES` showing the PNG sequence as emission with alpha; the audio as a strip `LINN_AUDIO` in the
sequencer; a timeline marker on every bar; the scene's frame rate and range set to the export's. Running it again
replaces what it made. `linn_drive(target, data_path, channel, expression)` adds a driver in which `var` is the
channel's value; drivers this simple do not need "Auto Run Python Scripts".

### After Effects

With an assistant, through an After Effects MCP server that can run a script (see [MCP.md](MCP.md): today that is
`@kumoproductions/mcp-aftereffects` with `AE_MCP_ENABLE_EVAL=1`; Adobe's own server is not out yet):

> Import my Linn export at `D:/exports/song_linn_1080p30` with `D:/linn-logo/bridge/ae/linn_ae.jsx`, then make the
> title layer's scale follow the kick.

The assistant runs this ExtendScript through the server's script operation:

```js
$.global.LINN = { data: "D:/exports/song_linn_1080p30", quiet: true };
$.evalFile("D:/linn-logo/bridge/ae/linn_ae.jsx");
$.global.LINN_RESULT
```

By hand: File > Scripts > Run Script File..., pick `linn_ae.jsx`, then pick `linn-data.json` in the export folder. On
Windows, with After Effects open: `afterfx -r D:\linn-logo\bridge\ae\linn_ae.jsx`.

What you get: a composition `LINN <song>` at the export's size, rate and length; the PNG sequence (straight alpha) and
the audio as layers; a null `LINN DATA` with one Slider Control per channel, a keyframe on every frame; a composition
marker on every bar. Channels that run 0 to 1 are multiplied by 100 on the sliders (`scale` changes that), so they fit
percent properties directly:

```js
// Scale: swell on every kick
s = thisComp.layer("LINN DATA").effect("kick")("Slider"); [100 + s * 0.3, 100 + s * 0.3]
// Opacity: follow how full the section is
thisComp.layer("LINN DATA").effect("energy")("Slider")
// Rotation: a quarter turn per beat
thisComp.layer("LINN DATA").effect("beat")("Slider") * 90
```

To use the data in another composition, copy the `LINN DATA` layer into it, or point the expression at
`comp("LINN <song>").layer("LINN DATA")`. A long song at 60 fps with 64 bands is over a million keyframes: pick fewer
bands at export, or pass `channels: ["kick", "hat", "energy", "band_*"]` to keep only what you use.

### DaVinci Resolve

With an assistant, through a Resolve MCP server that can run Python (`execute_resolve_code` on
`barckley75/resolve-claude-mcp`):

```python
import runpy
linn = runpy.run_path(r"D:\linn-logo\bridge\resolve\linn_resolve.py")
print(linn["linn_resolve"](r"D:\exports\song_linn_1080p30", resolve=resolve))
```

On a server without a code tool (`samuelgursky/davinci-resolve-mcp`) the assistant does the same with the server's own
tools, reading the numbers from `linn-info.json`: import the sequence (`media_pool` > `import_media` with
`clip_infos: [{ "FilePath": ".../linn_%06d.png", "StartIndex": 1, "EndIndex": <count> }]`), import `linn-audio.wav`,
make a timeline from the two, then add one marker per entry of `bars.frames` (`timeline_markers` > `add`).

By hand: copy `linn_resolve.py` into Resolve's `Fusion/Scripts/Utility` folder and run it from Workspace > Scripts (it
asks for the export folder), or from a terminal `python linn_resolve.py <export folder>`. Or with no script at all:
drag the export folder into the Media Pool (Resolve shows a numbered sequence as one clip), drag the clip and the WAV to
a timeline whose frame rate matches the export.

What you get: a bin `LINN <song>` with the sequence and the audio, a timeline with both at its first frame, a marker on
every bar. In a project that has no timeline yet, the timeline frame rate and size are set to the export's.
`markers_only=True` puts just the bar markers on the timeline that is open. Resolve has no general way to drive a
property from an outside value, so the per-frame channels are not brought in here; use the markers to cut on the bars,
and do data-driven motion in Fusion, After Effects or Blender.

Scripting Resolve from outside the application needs **Resolve Studio**. The free edition can still take the sequence
and the audio by drag and drop.

### OBS

No export: OBS shows the page itself. The page needs to come from a local web server, because OBS drops everything
after `?` when it opens a local file.

1. In the repository folder: `python -m http.server 8000` (or `npx http-server -p 8000`). Put the song next to
   `logo-v6-live.html` (audio files are ignored by git here).
2. In OBS: Tools > WebSocket Server Settings > Enable WebSocket server (needed for MCP only).
3. With an assistant, through an OBS MCP server:

   > Add a browser source called "Linn visualizer" to my current scene, using the settings in
   > `D:\linn-logo\bridge\obs\browser-source.json`, with my song `night.mp3`.

   The assistant sends the `CreateInput` request in that file (`obs-create-input` on `royshil/obs-mcp`, `create_input`
   on `xDarkzx/OBS_MCP`, `create_browser_source` on `ironystock/agentic-obs`).

   By hand: Sources > + > Browser, URL
   `http://localhost:8000/logo-v6-live.html?bg=clear&hud=0&src=night.mp3&play=1`, width 1920, height 1080, tick
   "Control audio via OBS" to get the song in the mixer.

`?bg=clear` removes the background so the scene shows through, `?hud=0` hides the key help, `?only=logo` or
`?only=around` shows one layer, `?theme=light` the light theme. The visual follows the song the page plays itself: it
does not listen to OBS's other sources or the microphone.

## 3. What has been tested, and what has not

These checks ran on Linux on 2026-12-13, before the new spectrum renderer. Its output still needs a browser check.

| Part | Tested | Not tested |
| --- | --- | --- |
| Player export | 43 automated checks in a headless harness (the page's own code run with a canvas library): data values match the animation inputs, frame count, PNG size and alpha, WAV content, layer folders, zip fallback, URL options, all 16 languages. The earlier renderer passed 14 still comparisons | A real Chrome or Edge: the folder dialog, speed, very long exports |
| Blender | 29 checks on Blender 4.0.2 and again on the 5.3 Python module: values on the timeline equal the file, drivers follow, the plane renders with alpha in Cycles, audio strip, markers, second import, the add-on's menu entry, the command line | The Blender window; versions between 4.0 and 5.3 (the animation API changed in 4.4); running through an MCP server |
| After Effects | Parses as ES3 (the ExtendScript level); 24 checks against a stand-in for the object model, written from Adobe's scripting guide | **After Effects itself.** Nothing here has run in it |
| DaVinci Resolve | 18 checks against a stand-in for the API, written from Blackmagic's scripting README | **Resolve itself**, free or Studio |
| OBS | `?bg=clear`, `?hud=0`, `?only=` in the harness | **OBS itself**: the browser source, autoplay, audio routing |
| MCP servers | Their pages and READMEs were read for tool names and setup | None was installed or called |

If something fails in the real program, the script's last line of output says what; please open an issue with it.

## 4. Safety

- The MCP servers are other people's software, not part of this repository. Read their pages before installing.
- A server that can run code (Blender's, the After Effects one with eval switched on, the Resolve one with
  `execute_resolve_code`) lets the assistant do anything that program can do on your machine. Keep your work saved,
  and look at what the assistant is about to run.
- The scripts here only read the export folder and change the open scene / project / timeline. They do not go online.
- The export contains your song as a WAV. Do not publish the folder unless the song is yours to publish.

## Licence

The code is available under the [MIT licence](../LICENSE). Use **DATA ONLY** to animate your own artwork in
After Effects or Blender. The exported motion data depends on the song and settings, independently of the foreground.
