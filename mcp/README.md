# Lyra MCP server

中文：[README.zh-CN.md](README.zh-CN.md)

This lets an AI assistant (Claude, Cursor, VS Code and other apps that speak MCP) use the Lyra visualizer for you:
open a song, look at how it is built, try settings and see the result, make an MP4, export frames and data for
After Effects, Blender or DaVinci Resolve, and set up a live OBS source. You describe what you want in words; the
assistant calls the tools.

It runs the same player page as always (`lyra.html` in this repository), in your own Chrome or Edge without a window, so
everything it makes looks exactly like the player. It needs nothing from the internet and installs nothing.

## What you need

- **Node.js 20 or newer** ([nodejs.org](https://nodejs.org/), the LTS download). Check with `node --version`.
- **Google Chrome or Microsoft Edge.** The server finds them in their usual places.
- **This repository on your computer**: on GitHub, Code > Download ZIP and unpack it (or the zip of a Release), or `git clone`. It is not on npm. The server uses
  the files next to it, so keep the folder as it is.
- **An AI app that speaks MCP**: Claude Desktop, Claude Code, Cursor, VS Code, LM Studio and others.

## Set it up

The server is started by your AI app. You tell the app where `server.mjs` is and which folders hold your music. The
server may only read and write inside those folders. Without any folder it uses your Music folder.

Use forward slashes in paths, also on Windows (`C:/Users/you/Music`): they work everywhere and need no escaping in JSON.

### Claude Desktop

Settings > Developer > Edit Config opens `claude_desktop_config.json`. Add Lyra under `"mcpServers"`:

```json
{
  "mcpServers": {
    "lyra": {
      "command": "node",
      "args": ["C:/Users/you/Downloads/Lyra/mcp/server.mjs", "C:/Users/you/Music"]
    }
  }
}
```

Change the two paths to where you unpacked Lyra and where your music is. You can add more music folders after the
first. Save, quit Claude Desktop fully (also from the tray or menu bar) and open it again. "lyra" then shows in the
tools menu of the message box.

On a Mac the paths look like `/Users/you/Lyra/mcp/server.mjs` and `/Users/you/Music`.

### Claude Code

```
claude mcp add lyra -- node /path/to/Lyra/mcp/server.mjs /path/to/your/music
```

### Other apps

Look for "MCP" in the app's settings. Nearly all of them take the same three things: a name (`lyra`), the command
(`node`) and the arguments (the path of `server.mjs`, then your music folders). The JSON above is the usual shape.

## First things to say

- "What songs do I have?" then "Open the newest one and tell me where the chorus starts."
- "Show me the visualizer at the first drop with the light theme and the record behind the spectrum."
- "Make a 1080p video of the chorus with lyrics."
- "Export the chorus for Blender with a transparent background, then import it with the Blender MCP server and make
  the cube follow the kick."
- "Add this song to my OBS scene as a live, transparent browser source."
- "This song has Japanese lyrics. Add romaji and a Chinese translation, and check they line up with the beat." (see `bridge/LYRICS.md`)

## The tools

| Tool | What it does |
| --- | --- |
| `lyra_files` | Lists the songs in your folders, newest first |
| `lyra_open` | Opens a song (with its lyrics files, if there are any) and analyses tempo, beats, bars and kicks |
| `lyra_song` | Describes the song's structure: tempo, meter, every bar's energy and kicks, sections, where it rises sharply |
| `lyra_phrases` | The song's phrases and sections (intro, build, drop ...), each boundary in seconds and on the beat clock |
| `lyra_phrase_edit` | Calibrates them: add, move, delete or rename a boundary, move the downbeat, set the phrase length |
| `lyra_phrase_import` | Brings in a Lyra phrase file or DAW markers (a cue-midi `.mid`) |
| `lyra_subject` | Puts a picture (a logo) in the middle as the subject |
| `lyra_3d` | Sets the 3D layer's model (a .glb or .gltf; its own animation, a skeleton's included, plays with the song) and reads where the 3D camera is |
| `lyra_lyrics` | The song's lyrics: the main file, its language tracks, which languages are wanted and missing, every line |
| `lyra_lyrics_import` | Adds lyrics or a language (a file, or text from the assistant: transcribed or translated, never from the web); `draft: true` opens untimed words for the user to time by ear |
| `lyra_lyrics_edit` | Calibrates them by seconds, beats or bars, fixes a line, notes sources and checks, exports `.lrc` / `.srt` / `.ass` |
| `lyra_project_save` | Saves the song's project file (`My Song.lyra.json`: settings, phrases, lyrics with their languages, the subject, the timeline cues) |
| `lyra_project_open` | Opens a project file, and its song when it is beside it |
| `lyra_describe` | Lists every setting with its current value, what it takes and what it does |
| `lyra_set` | Changes settings by name: theme, reactions, record disc, lyrics, effects ... |
| `lyra_look` | Switches the look (default, or cute: a pastel sky) and sets the cute look's key visual from a picture file (`docs/LOOKS.md`) |
| `lyra_still` | Draws one moment and shows it to the assistant; can save it as a PNG; wide 16:9, tall 9:16 or square 1:1 |
| `lyra_data` | The numbers behind the picture, per frame (kick, energy, spectrum ...), as in `bridge/DATA-FORMAT.md` |
| `lyra_video` | Makes an MP4 (H.264 with sound, 30 or 60 fps, 16:9, 9:16 or 1:1) of the song or a part of it, like the player's own export |
| `lyra_timeline` | Reads or sets the timeline: cues that change the look at a bar (`"17.1.1"`) or a time, such as particles off and the waterfall on at the drop; numbers can glide over a few bars, and a cue can come in with a transition (fade, flash, wipe, iris, zoom, stars) for so many bars instead of a cut. The settings stay as they are; the cues are laid over them in playing and in every export |
| `lyra_text` | Reads or sets the text layer: words on the picture at a bar or a time (a title, a credit, a section name), for so many bars or seconds, with a place, size, entrance (fade, rise, type, scramble), style and colour. In playing and in every export; people edit the same texts as lines in the player's timeline window (K) |
| `lyra_scene` | Saves or uses a scene: a look, timeline cues and texts to use on any song. Cues and texts placed by section role (`"drop"`, `"build#1-1"`: a bar before the first build) fit other songs; what does not fit the song is left out and named. People save and use scenes in the timeline window (K) or by dropping the file on the player |
| `lyra_preset` | Saves or uses a look preset: a copy of the look's own settings, without what every look shares (the song's tempo, meter and offset, the sensitivity, the lyrics' rows, the crossfade, the language), as a `.lyra-preset.json` file (default: `lyra-exports/presets`), or with a `to` ending in `.toml` as the look's settings file, lines to read and edit (`looks/`). `list` shows the preset files; `open` or an inline `preset` puts one on the player and names the settings it set. `open` reads a `.toml` too, naming any wrong line; `reset` and `undo` put the look back. People export and import the same files in the settings window (P), or drop them on the player |
| `lyra_xfd` | Makes an XFD (cross-fade demo) MP4: a part of each song (from a time or a bar, or its loudest bars), each fading into the next over a few bars; people make the same in the export panel (E) |
| `lyra_export` | Exports PNG frames (16:9, 9:16 or 1:1), the data and the sound for After Effects, Blender or Resolve |
| `lyra_export_status` | Shows how far a running video or export is, or cancels it |
| `lyra_import_code` | Gives the code that brings an export into Blender, After Effects or Resolve, for that program's MCP server |
| `lyra_obs_source` | Gives the settings for a live OBS browser source, for an OBS MCP server or to type in by hand |

Two documents come with the server for the assistant to read: `lyra://docs/for-ai` (`bridge/FOR-AI.md`) and
`lyra://docs/data-format` (`bridge/DATA-FORMAT.md`).

Exports and videos go to a `lyra-exports` folder inside your first music folder unless you or the assistant name
another place inside your folders. Long exports run on by themselves; the assistant can check on them.

### Together with other programs

Lyra's server makes the files; each program's own MCP server brings them in. `lyra_import_code` writes the import
code for the program, ready for its server's "run code" tool. Which servers to use for Blender, After Effects,
DaVinci Resolve and OBS, and how to set them up: [`bridge/MCP.md`](../bridge/MCP.md).

## Settings in the config

Put these under `"env"` next to `"args"` if you need them:

| Variable | What it does |
| --- | --- |
| `LYRA_FOLDERS` | The music folders, when you would rather not list them in `"args"`; separated by `;` on Windows and `:` elsewhere |
| `LYRA_BROWSER` | The full path of the browser to use, when Chrome or Edge is somewhere unusual (or to use Chromium or Brave) |
| `LYRA_PORT` | The port of the local page server, default 47731. OBS sources use it, so keep it the same once you use OBS |

## What it does on your computer

- It reads and writes only inside the folders you gave it. It never deletes a file, and it does not overwrite one
  unless the assistant asks for that explicitly.
- It starts Chrome or Edge without a window, with a temporary profile of its own (not yours), and removes that
  profile when it stops.
- It serves the player page and your songs to that browser and to OBS from `127.0.0.1` only, read-only. Other
  computers cannot reach it, and other web pages cannot use it.
- It makes no internet connections and has no dependencies to download.
- It stops when the AI app closes it.

## When it does not work

- **Lyra does not show up in the AI app:** the config is not valid JSON (a missing comma or quote), the path to
  `server.mjs` is wrong, Node.js is not installed, or the app was not fully restarted. Running
  `node <path>/mcp/server.mjs --version` in a terminal shows whether Node.js and the path work.
- **"No Chrome or Edge was found":** install one, or set `LYRA_BROWSER` to the browser's program file.
- **"outside the folders this server may use":** add that folder to `"args"`.
- **A song does not open:** the browser cannot decode that format. MP3, WAV, FLAC, M4A/AAC, OGG and Opus usually work.
- **The video is refused or fails:** very long 4K videos do not fit in memory; make a shorter range or a smaller size.
  The video export needs the browser's H.264 encoder.
- **The OBS source stays empty:** the source works only while the server runs, that is while the AI app is open.

## What has been tested

Tested on Linux with Node.js 22 and 24: the protocol (including with the official MCP SDK client over stdio), every
tool against the real player page with a stand-in for the browser, the folder and file-name rules, and that the
player's own PNG export gives byte-for-byte the same files as before the server's changes.

Not tested yet: a run with a real Chrome or Edge (a song decoded by the browser, a real MP4), Windows and macOS,
and each AI app's setup. Please report what you find.

## For developers

`npm test` in this folder runs the tests (no install needed). The server is plain Node.js with no dependencies:

- `server.mjs`: starts everything; `lib/mcp.mjs`: the MCP protocol over stdio (JSON-RPC, one message per line).
- `lib/browser.mjs`: finds and starts the browser and speaks the Chrome DevTools Protocol over a pipe.
- `lib/player.mjs`: the local page server and the player page; `lib/tools.mjs`: the tools; `lib/folders.mjs`: the
  folder rules; `lib/snippets.mjs`: the import code from `bridge/`.
- The player page offers the server its functions as `window.lyraBridge` (`status`, `describe`, `set`, `still`,
  `begin`/`next`/`end`, `pack`, `audio`, `video` ...), next to the older `data` and `exportFrames`.

MIT licence, like the rest of the repository.
