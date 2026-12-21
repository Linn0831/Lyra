# bridge: the visualizer in After Effects, Blender, DaVinci Resolve and OBS

中文说明：[README.zh-CN.md](README.zh-CN.md) · New to MCP: [MCP.md](MCP.md) · For AI assistants: [FOR-AI.md](FOR-AI.md)
· The file format: [DATA-FORMAT.md](DATA-FORMAT.md)

The player stays one HTML file. It connects to other programs in two ways:

1. **An export folder.** The player renders the song frame by frame into numbered PNGs (with a transparent background
   if you want one), and writes next to them what the song does on every frame (`lyra-data.json`: kick, hat, energy,
   spectrum bands, beat, bar ...) and the audio. A small script per program brings that folder in: the picture as a
   layer, the data as animated values that can drive anything, a marker on every bar.
2. **The page itself**, shown live inside OBS as a browser source with a transparent background.

The scripts are meant to be run **by an AI assistant through an MCP server** for each program: you say what you want,
the assistant runs the import and then builds on it ("make the title pulse with the kick"). Every script also runs by
hand, without MCP and without AI.

Lyra also has **its own MCP server** ([`mcp/`](../mcp/README.md)): with it the assistant can open the song, make the
export below, and hand the import code to the program's server, all from what you say.

```
song ──> lyra.html ──(E, PNG SEQUENCE + DATA)──> <song>_lyra_1080p30/
                                                          ├ lyra_000001.png ...   picture, alpha
                                                          ├ lyra-data.json        every channel, every frame
                                                          ├ lyra-info.json        small summary for assistants
                                                          └ lyra-audio.wav        the same stretch of audio
        blender/lyra_blender.py   -> Empty "LYRA_DATA" (animated properties), plane "LYRA_FRAMES", audio, bar markers
        ae/lyra_ae.jsx            -> comp, PNG sequence, audio, null "LYRA DATA" with a slider per channel, bar markers
        resolve/lyra_resolve.py   -> bin, timeline with the sequence and the audio, bar markers
        obs/browser-source.json   -> the page as a transparent browser source (no export needed)
```

## 1. Make an export

With Lyra's MCP server, ask the assistant (it uses `lyra_export`). By hand:

1. Open `lyra.html` in desktop Chrome or Edge and drop a song on it.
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

> Import my Lyra export at `D:\exports\song_lyra_1080p30` with `D:\Lyra\bridge\blender\lyra_blender.py`, then
> make the cube's scale follow the kick.

The assistant runs, through the server's code tool (`execute_blender_code` on MCP for Blender):

```python
import runpy
lyra = runpy.run_path(r"D:\Lyra\bridge\blender\lyra_blender.py")
print(lyra["lyra_import"](r"D:\exports\song_lyra_1080p30"))
lyra["lyra_drive"]("Cube", "scale", "kick", "1 + var * 0.5")
```

By hand: Edit > Preferences > Add-ons > Install from Disk, pick `lyra_blender.py`, enable it, then File > Import >
**Lyra visualizer export (lyra-data.json)**. Or without the window:
`blender -b --python lyra_blender.py -- <export folder> --save scene.blend`.

What you get: an Empty `LYRA_DATA` whose custom properties (`kick`, `energy`, `band_01` ...) are keyframed on every
frame; a plane `LYRA_FRAMES` showing the PNG sequence as emission with alpha; the audio as a strip `LYRA_AUDIO` in the
sequencer; a timeline marker on every bar; the scene's frame rate and range set to the export's. Running it again
replaces what it made. `lyra_drive(target, data_path, channel, expression)` adds a driver in which `var` is the
channel's value; drivers this simple do not need "Auto Run Python Scripts".

When the export has the 3D layer's camera (the 3D layer was on, or `camera: true`), you also get a camera `LYRA_CAMERA`,
keyed on every frame and looking at an Empty `LYRA_AIM`, set as the scene's camera. Give the model that was on the 3D layer
and it comes in under an Empty `LYRA_MODEL`, where the player had it:
`lyra["lyra_import"](r"D:\exports\song_lyra_1080p30", model=r"D:\models\ship.glb")` (on the command line `--model`;
`camera=False` or `--no-camera` leaves the camera out). Set the render size to the export's shape to frame what the
player framed. When the model has its own animation, the parts it moves are keyed on every frame as the player played
it (`model_clip`, `model_t`); the file's animations stay as muted NLA tracks. A skinned model's bones are keyed the same
way and bend the mesh as the player did.

With the 3D layer on, the stars and the spectrum pillars are built in 3D too, in a collection `LYRA_3D` under an Empty of
the same name, with a sun from where the page's light comes. Each pillar (`LYRA_PILLAR L01` …) is a box whose height and
glow are drivers on `LYRA_DATA`'s bands, `kick` and `hat` and on the Empty's `sens` (change it there to make them taller);
the stars (`LYRA_STARS`) are points that geometry nodes turn into glowing balls, twinkling and swelling on the kick as on
the page, their size following the lens. Export 64 bands for the page's 128 pillars. Both sides follow the two channels
averaged (the page splits left and right). Blender 4.0 or newer; `layer3d=False` (`--no-layer3d`) leaves them out.
The other things in the background (planets, galaxies, the grid floor and the rest, since 2026-12-20) are described in
`meta.layer3d.more` but not built yet.
The page no longer offers the pillars (since 2026-12-20; older exports with them still import): the spectrum is the rings
(`g3form`, every look's own) or, in the star look, the strings, and those are built instead of the pillars: each string (`LYRA_STRING 1` …) is a curve with a shape key `ring` whose value is a driver on its bands and
`song_time` (the page's standing wave), its thickness and glow drivers too, falling from Vega (`LYRA_VEGA`) to a gold bridge
(`LYRA_BRIDGE`), with a peg at its foot and lights on its still points; each ring (`LYRA_RING 1` …) is a circle under two Empties, `TURN` (turning about
the upright with `song_time`) and `TILT`, thicker and brighter with its bands, its three lights under a third Empty `RUN`.
In the cute look the lights are little stars turned to `LYRA_CAMERA`.

When the frames were exported with the words apart (the export panel's "words" choice, or `lyra_export` with
`words: "apart"`), the lyrics and the text layer come in as text objects on the frames plane, under an Empty
`LYRA_WORDS`: each where the page draws it, fading and rising as on the page (keys on the object's colour alpha), so you
can change the words, the font (`font=r"D:\fonts\NotoSansJP-Regular.ttf"`, `--font`) or their material. `words=True`
makes them even when the frames have the words too, `words=False` (`--words no`) never.

### After Effects

With an assistant, through an After Effects MCP server that can run a script (see [MCP.md](MCP.md): today that is
`@kumoproductions/mcp-aftereffects` with `AE_MCP_ENABLE_EVAL=1`; Adobe's own server is not out yet):

> Import my Lyra export at `D:/exports/song_lyra_1080p30` with `D:/Lyra/bridge/ae/lyra_ae.jsx`, then make the
> title layer's scale follow the kick.

The assistant runs this ExtendScript through the server's script operation:

```js
$.global.LYRA = { data: "D:/exports/song_lyra_1080p30", quiet: true };
$.evalFile("D:/Lyra/bridge/ae/lyra_ae.jsx");
$.global.LYRA_RESULT
```

By hand: File > Scripts > Run Script File..., pick `lyra_ae.jsx`, then pick `lyra-data.json` in the export folder. On
Windows, with After Effects open: `afterfx -r D:\Lyra\bridge\ae\lyra_ae.jsx`.

What you get: a composition `LYRA <song>` at the export's size, rate and length; the PNG sequence (straight alpha) and
the audio as layers; a null `LYRA DATA` with one Slider Control per channel, a keyframe on every frame; a composition
marker on every bar. Channels that run 0 to 1 are multiplied by 100 on the sliders (`scale` changes that), so they fit
percent properties directly:

```js
// Scale: swell on every kick
s = thisComp.layer("LYRA DATA").effect("kick")("Slider"); [100 + s * 0.3, 100 + s * 0.3]
// Opacity: follow how full the section is
thisComp.layer("LYRA DATA").effect("energy")("Slider")
// Rotation: a quarter turn per beat
thisComp.layer("LYRA DATA").effect("beat")("Slider") * 90
```

To use the data in another composition, copy the `LYRA DATA` layer into it, or point the expression at
`comp("LYRA <song>").layer("LYRA DATA")`. A long song at 60 fps with 64 bands is over a million keyframes: pick fewer
bands at export, or pass `channels: ["kick", "hat", "energy", "band_*"]` to keep only what you use.

When the export has the 3D layer's camera, you also get a two-node camera `LYRA CAMERA` that makes the same moves, a key on
every frame; the player's floor middle is the composition's middle, 100 pixels a unit (`unit` changes that, `camera: false`
leaves it out). Turn a layer's 3D switch on to put it in that space. A model that was on the 3D layer is not imported:
the script's message says where to stand it and how big it was.

With the 3D layer on, its spectrum pillars and stars come in too, as 3D layers in the camera's space under a 3D null
`LYRA 3D` at the floor's middle (move or scale them together with it; turn them with the camera, not by rotating the null).
They are shy: the timeline's Shy switch hides them. Each pillar (`LYRA PILLAR L01` …) is a flat card standing on the
ring that keeps facing the camera (turned about its height only); expressions make it as high as its band, `sens` on
`LYRA 3D` (change it there) and the page's rule say, and colour it as the page lights the face towards the camera, glowing
on the kick. Each star (`LYRA STAR 1` …) is a soft dot facing the camera, as wide on screen as the page draws it,
twinkling and swelling on the kick. Each star is a layer, so 800 of the 2400 are built, spread evenly: `stars: 2400`
builds all, `stars: 0` none; `layer3d: false` leaves both out. Export the logo only (export panel "layers") so the frames
do not have the page's own stars and pillars in them too. Export 64 bands for the page's 128 pillars.
When the spectrum is the strings or the rings, each string is a 3D shape layer (`LYRA STRING 1` …) at Vega, turned into the
strings' plane, whose path an expression works out from its bands and `song_time` on each frame (the page's standing wave),
its width and opacity too; the bridge is a shape layer in the same plane (`LYRA BRIDGE`), its pegs and lights and Vega small
soft lights. (The plane's turn, X orientation `-tilt`, is checked in a stand-in for After Effects only.) A flat shape layer cannot tilt and turn as
the page's rings do, so each ring is a row of 64 small lights (`LYRA RING 1-01` …) whose places expressions work out, with
its three running lights; the outer ring's degree marks are left out.

When the frames were exported with the words apart, each lyric row and each text of the text layer becomes a text layer of
its own (`LYRIC 3`, `LYRIC 3.1` for the row under it, `TEXT 1`), at the page's place and size, coming in and going out as
on the page, all under a null `LYRA WORDS` (move or scale them together). Set `font` to a PostScript name
(`$.global.LYRA = { data: "...", font: "NotoSansJP-Regular" }`); without it they use After Effects' own font. `words: true`
makes them even when the frames have the words too, `words: false` never.

### DaVinci Resolve

With an assistant, through a Resolve MCP server that can run Python (`execute_resolve_code` on
`barckley75/resolve-claude-mcp`):

```python
import runpy
lyra = runpy.run_path(r"D:\Lyra\bridge\resolve\lyra_resolve.py")
print(lyra["lyra_resolve"](r"D:\exports\song_lyra_1080p30", resolve=resolve))
```

On a server without a code tool (`samuelgursky/davinci-resolve-mcp`) the assistant does the same with the server's own
tools, reading the numbers from `lyra-info.json`: import the sequence (`media_pool` > `import_media` with
`clip_infos: [{ "FilePath": ".../lyra_%06d.png", "StartIndex": 1, "EndIndex": <count> }]`), import `lyra-audio.wav`,
make a timeline from the two, then add one marker per entry of `bars.frames` (`timeline_markers` > `add`).

By hand: copy `lyra_resolve.py` into Resolve's `Fusion/Scripts/Utility` folder and run it from Workspace > Scripts (it
asks for the export folder), or from a terminal `python lyra_resolve.py <export folder>`. Or with no script at all:
drag the export folder into the Media Pool (Resolve shows a numbered sequence as one clip), drag the clip and the WAV to
a timeline whose frame rate matches the export.

What you get: a bin `LYRA <song>` with the sequence and the audio, a timeline with both at its first frame, a marker on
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
   `lyra.html` (audio files are ignored by git here).
2. In OBS: Tools > WebSocket Server Settings > Enable WebSocket server (needed for MCP only).
3. With an assistant, through an OBS MCP server:

   > Add a browser source called "Lyra visualizer" to my current scene, using the settings in
   > `D:\Lyra\bridge\obs\browser-source.json`, with my song `night.mp3`.

   The assistant sends the `CreateInput` request in that file (`obs-create-input` on `royshil/obs-mcp`, `create_input`
   on `xDarkzx/OBS_MCP`, `create_browser_source` on `ironystock/agentic-obs`).

   By hand: Sources > + > Browser, URL
   `http://localhost:8000/lyra.html?bg=clear&hud=0&src=night.mp3&play=1`, width 1920, height 1080, tick
   "Control audio via OBS" to get the song in the mixer.

`?bg=clear` removes the background so the scene shows through, `?hud=0` hides the key help, `?only=logo` or
`?only=around` shows one layer, `?theme=light` the light theme. The visual follows the song the page plays itself: it
does not listen to OBS's other sources or the microphone.

## 3. What has been tested, and what has not

These checks ran on Linux on 2026-12-13, before the new spectrum renderer. Its output still needs a browser check.

| Part | Tested | Not tested |
| --- | --- | --- |
| Player export | 43 automated checks in a headless harness (the page's own code run with a canvas library): data values match the animation inputs, frame count, PNG size and alpha, WAV content, layer folders, zip fallback, URL options, all 16 languages. The earlier renderer passed 14 still comparisons | A real Chrome or Edge: the folder dialog, speed, very long exports |
| Blender | 29 checks on Blender 4.0.2 and again on the 5.3 Python module: values on the timeline equal the file, drivers follow, the plane renders with alpha in Cycles, audio strip, markers, second import, the add-on's menu entry, the command line. On 2026-12-17, the 3D camera and model on the 5.3 module: the model's corners seen by `LYRA_CAMERA` land where the page saw them, a second import replaces the model (`test/gl3d.test.mjs` with `LYRA_BPY`). The words as text objects: text, place, size, fading in and out, a second import (`test/words.test.mjs` with `LYRA_BPY`). The stars and pillars: place, height, glow, the stars' size, twinkle and colour against `meta.layer3d`'s rules on several frames, the pillars following a new `sens`, a second import, a small Cycles render (`test/layer3d.test.mjs` with `LYRA_BPY`) | The Blender window; versions between 4.0 and 5.3 (the animation API changed in 4.4, the node modifier's inputs in 5.0: the stars are untested on 4.x); EEVEE; running through an MCP server |
| After Effects | Parses as ES3 (the ExtendScript level); 24 checks against a stand-in for the object model, written from Adobe's scripting guide. On 2026-12-17, the camera against that stand-in, with a two-node camera's projection worked out by hand; the words as text layers (place, size, keys, parent, font) | **After Effects itself.** Nothing here has run in it |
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
