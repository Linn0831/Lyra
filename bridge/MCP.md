# MCP in ten minutes: let your AI assistant work After Effects, Blender, Resolve and OBS

This project is built to be used together with an AI assistant. MCP is what lets the assistant reach into your programs
instead of only telling you what to click.

## What MCP is

MCP (Model Context Protocol) is a common plug between an AI app and other software. An **MCP server** is a small
program that knows how to talk to one piece of software (Blender, After Effects ...) and offers the assistant a list of
**tools** ("run this Python in Blender", "create a browser source in OBS"). Your **AI app** (the MCP client) starts the
server, reads the tool list, and calls the tools when your request needs them.

```
you ──"import my Lyra export and make the cube follow the kick"──> AI app (MCP client)
                                                                    │ calls a tool
                                                                    ▼
                                                             MCP server for Blender ──> Blender does it
```

You need three things: an AI app that speaks MCP, one MCP server per program, and the program itself running.

## Lyra's own server

Lyra has an MCP server of its own, in [`mcp/`](../mcp/README.md). With it the assistant uses the visualizer itself:
opens a song, reads its structure, tries settings and looks at the result, makes an MP4, and makes the export folder
that the servers below bring into each program (`lyra_export`, then `lyra_import_code` for the import code). It needs
Node.js 20+ and Chrome or Edge, and nothing else:

```json
"lyra": { "command": "node", "args": ["C:/path/to/Lyra/mcp/server.mjs", "C:/path/to/your/music"] }
```

Setup, the tools and what it does on your computer: [`mcp/README.md`](../mcp/README.md) (中文
[`mcp/README.zh-CN.md`](../mcp/README.zh-CN.md)). The rest of this page is about the programs' own servers.

## 1. An AI app that speaks MCP

Claude Desktop, Claude Code, Cursor, VS Code and others do. Where the list of servers lives:

- **Claude Desktop:** Settings > Developer > Edit Config opens `claude_desktop_config.json`. Paste the servers under
  `"mcpServers"`, save, quit the app fully and open it again.
- **Claude Code:** `claude mcp add <name> -- <command> <args...>` in a terminal.
- **Other apps:** look for "MCP" in their settings; the JSON below is the same shape almost everywhere.

Most servers are started with `uvx` (comes with [uv](https://docs.astral.sh/uv/), for Python servers) or `npx` (comes
with [Node.js](https://nodejs.org/), for JavaScript servers). Install whichever the servers you pick need.

## 2. The servers

All of these are other people's projects. The facts below were read from their own pages on 2026-12-13; none was
installed or run for this guide. Check each page for the current steps before you install.

### Blender

| Server | Notes |
| --- | --- |
| **MCP for Blender** (community, `ahujasid/mcp-for-blender`, formerly blender-mcp), GPL-3.0 | Blender 3.0+. Tool `execute_blender_code` runs Python: that is all the bridge needs |
| **Blender Lab MCP server** (Blender's own, blender.org/lab/mcp-server), GPL-3.0-or-later | Blender 5.1+. Also runs Python. In Claude it can be added as the "Blender" connector |

MCP for Blender, as its page describes it:

1. `uvx mcp-for-blender install-addon`, then in Blender: Edit > Preferences > Add-ons, enable "Interface: MCP for
   Blender".
2. In the 3D viewport press N, open the tab "MCP for Blender", press "Start MCP Server".
3. Add the server to your AI app (Claude Code: `claude mcp add blender uvx mcp-for-blender`):

```json
"blender": { "command": "uvx", "args": ["mcp-for-blender"] }
```

### After Effects

| Server | Notes |
| --- | --- |
| **`@kumoproductions/mcp-aftereffects`**, MIT | AE 2024 to 2026, Node.js 24+. Runs a script file only when started with `AE_MCP_ENABLE_EVAL=1`: needed for `lyra_ae.jsx` |
| **`Dakkshin/after-effects-mcp`**, MIT | Its `run-script` tool only runs its own built-in scripts, so it cannot run `lyra_ae.jsx`. Useful afterwards: it can set keyframes and expressions on layers |
| Adobe's own MCP server for After Effects | Shown at Adobe MAX 2026, private beta announced for early 2027: not available yet |

`@kumoproductions/mcp-aftereffects`, as its page describes it:

1. In After Effects: Preferences > Scripting & Expressions, switch on "Allow Scripts to Write Files and Access Network".
2. Add the server (Claude Code: `claude mcp add aftereffects -- npx -y @kumoproductions/mcp-aftereffects`, and set the
   variable below in its environment):

```json
"aftereffects": {
  "command": "npx",
  "args": ["-y", "@kumoproductions/mcp-aftereffects"],
  "env": { "AE_MCP_ENABLE_EVAL": "1" }
}
```

Its tools are `ae_context`, `ae_do` and `ae_save_project`; running a script is the `eval.run` operation of `ae_do`.
The assistant can ask `ae_context` for the exact shape of that call.

No MCP at all also works: File > Scripts > Run Script File... > `lyra_ae.jsx`.

### DaVinci Resolve

| Server | Notes |
| --- | --- |
| **`barckley75/resolve-claude-mcp`**, MIT | Tool `execute_resolve_code` runs Python with `resolve`, `project`, `mediaPool`, `timeline` ready: runs `lyra_resolve.py` directly. Its page says Resolve Studio is required for full scripting access |
| **`samuelgursky/davinci-resolve-mcp`**, MIT | The most used one. No code tool; the assistant uses its `media_pool`, `timeline_markers` and timeline tools with the numbers from `lyra-info.json` (recipe in [FOR-AI.md](FOR-AI.md)). Setup: `npx davinci-resolve-mcp setup` |
| Resolve's own assistant integration | Reported for Resolve 21.1 Studio; not looked at for this guide |

Both community servers reach Resolve through its scripting interface: Resolve must be open, with Preferences > System >
General > "External scripting using" set to Local. Scripting from outside the application is a Resolve Studio feature.
`resolve-claude-mcp` is installed from a clone (`git clone`, `uv sync`) and needs three paths to Resolve's scripting
files in its config; its page lists them per operating system.

### OBS

OBS 28 and later include the WebSocket server every OBS MCP server uses: Tools > WebSocket Server Settings > Enable
WebSocket server. Note the port (4455) and the password shown under "Show Connect Info".

| Server | Notes |
| --- | --- |
| **`royshil/obs-mcp`**, GPL-2.0 | `npx -y obs-mcp@latest`; tool `obs-create-input` makes the browser source |
| **`xDarkzx/OBS_MCP`**, Apache-2.0 | `uvx obs-mcp` (the same name as the npm package above, a different project); tool `create_input` |
| **`ironystock/agentic-obs`**, MIT | A Go program; has a ready-made `create_browser_source` tool |

```json
"obs": {
  "command": "npx",
  "args": ["-y", "obs-mcp@latest"],
  "env": { "OBS_WEBSOCKET_URL": "ws://localhost:4455", "OBS_WEBSOCKET_PASSWORD": "<the password OBS shows>" }
}
```

## 3. One config with everything

[`mcp-config.example.json`](mcp-config.example.json) holds the Lyra, Blender, After Effects and OBS entries above in
one file. Copy the entries you want into your AI app's config, change the Lyra paths, put your OBS password in, and
restart the app. Add Resolve
from its own page, since it needs paths that differ per machine.

## 4. First things to say

Start the program first (and, in Blender, press "Start MCP Server"). Then, in your AI app:

- "Open my newest song with Lyra and export the chorus for Blender with a transparent background."
- "Read `D:\Lyra\bridge\FOR-AI.md`, then import my export at `D:\exports\song_lyra_1080p30` into Blender."
- "Make the cube's scale follow the kick, and the light's strength follow the energy."
- "In After Effects, import the export and make the title layer pulse with the kick, 30% at most."
- "In Resolve, put the export on a new timeline with a marker on every bar."
- "Add the Lyra visualizer to my OBS scene as a transparent browser source."

Pointing the assistant at `FOR-AI.md` first is the short way: it tells the assistant which tool to call for each
program and what the data means.

## 5. When it does not work

- **The tools do not show up in the AI app:** the config has a typo (it must be valid JSON), or the app was not fully
  restarted, or `uvx` / `npx` is not installed.
- **"Could not connect" to Blender:** Blender is not open, or "Start MCP Server" was not pressed in the N panel.
- **After Effects does nothing:** the scripting preference in step 1 is off, or the server was started without
  `AE_MCP_ENABLE_EVAL=1`.
- **Resolve cannot be reached:** external scripting is not set to Local, or the edition is not Studio.
- **OBS refuses the connection:** the WebSocket server is not enabled, or the password is wrong.
- **The import ran but something looks wrong:** every script here returns one line that says what it made and what it
  skipped. Ask the assistant to show it.

## 6. Safety, in short

An MCP server that can run code gives the assistant the same reach inside that program as you have: it can change and
delete things in the open project and read and write files. Use servers whose pages you have read, keep the project
saved (or work on a copy), and read what the assistant is about to run when it asks. Nothing in this repository
installs or starts a server for you.
