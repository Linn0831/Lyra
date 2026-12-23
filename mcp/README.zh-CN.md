# Lyra 的 MCP 服务器

English: [README.md](README.md)

有了它，AI 助手（Claude、Cursor、VS Code 等支持 MCP 的应用）就能替你使用 Lyra 可视化：打开歌曲、看歌曲的结构、
试设置并看到效果、做 MP4、给 After Effects、Blender、DaVinci Resolve 导出帧和数据、在 OBS 里搭实时来源。你用话说出
想要什么，助手去调用工具。

它运行的就是平时那个播放器页面（本仓库的 `lyra.html`），在你自己的 Chrome 或 Edge 里无窗口地运行，所以做出来的东西
和播放器里看到的完全一样。它不需要联网，也不安装任何东西。

## 需要什么

- **Node.js 20 或更新版本**（[nodejs.org](https://nodejs.org/)，下载 LTS 版）。用 `node --version` 检查。
- **Google Chrome 或 Microsoft Edge。** 服务器会在它们平常的安装位置找到。
- **电脑上有这个仓库**：在 GitHub 上 Code > Download ZIP 下载后解压（也可以下载某个 Release 的 zip），或用 `git clone`。不在 npm 上。服务器要用它旁边的文件，
  所以文件夹保持原样。
- **一个支持 MCP 的 AI 应用**：Claude Desktop、Claude Code、Cursor、VS Code、LM Studio 等。

## 怎么接上

服务器由 AI 应用启动。你告诉应用 `server.mjs` 在哪里、你的音乐在哪些文件夹。服务器只能在这些文件夹里读写；
一个都不写时，用你的“音乐”文件夹。

路径用正斜杠，Windows 上也一样（`C:/Users/you/Music`）：到处都能用，在 JSON 里也不用转义。

### Claude Desktop

设置 > Developer > Edit Config，打开 `claude_desktop_config.json`，在 `"mcpServers"` 下加上 Lyra：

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

把两个路径改成你解压 Lyra 的位置和你放音乐的位置。第一个音乐文件夹后面还可以再加别的文件夹。保存，完全退出
Claude Desktop（托盘或菜单栏里也要退出）再打开。之后在输入框的工具菜单里能看到“lyra”。

Mac 上的路径像 `/Users/you/Lyra/mcp/server.mjs` 和 `/Users/you/Music`。

### Claude Code

```
claude mcp add lyra -- node /path/to/Lyra/mcp/server.mjs /path/to/your/music
```

### 其他应用

在应用的设置里找“MCP”。几乎都要同样三样：名字（`lyra`）、命令（`node`）和参数（`server.mjs` 的路径，然后是音乐
文件夹）。上面的 JSON 就是常见的写法。

## 可以先这样说

- “我有哪些歌？”然后“打开最新的那首，告诉我副歌从哪里开始。”
- “给我看第一个 drop 那里的画面，用浅色主题，唱盘放在频谱后面。”
- “把副歌做成 1080p 的视频，带歌词。”
- “把副歌导出给 Blender，背景透明，再用 Blender 的 MCP 服务器导进去，让立方体跟着 kick 动。”
- “把这首歌加到我的 OBS 场景里，做成透明的实时浏览器源。”
- “这首歌有日文歌词，帮我加上罗马音和中文翻译，再看看和拍子对不对得上。”（见 `bridge/LYRICS.zh-CN.md`）

## 工具

| 工具 | 做什么 |
| --- | --- |
| `lyra_files` | 列出文件夹里的歌，最新的在前 |
| `lyra_open` | 打开一首歌（有同名的歌词文件就一起打开），分析速度、拍、小节和 kick |
| `lyra_song` | 讲歌曲的结构：速度、拍号、每个小节的能量和 kick 数、段落、能量猛升的地方 |
| `lyra_phrases` | 歌的乐句和段落（前奏、铺垫、drop……），每个分界给出秒数和节拍位置 |
| `lyra_phrase_edit` | 校准乐句：加、移、删、改名分界，挪第一拍，设乐句长度 |
| `lyra_phrase_import` | 导入 Lyra 的乐句文件或宿主软件的标记（cue-midi 的 `.mid`） |
| `lyra_subject` | 把一张图（logo）放在中间当主体 |
| `lyra_3d` | 设 3D 层的模型（.glb 或 .gltf，模型自带的动画，包括骨骼动画，会跟着歌播），读 3D 镜头在哪里 |
| `lyra_lyrics` | 歌词：主歌词、各语言轨、想要和缺少的语言、每一行 |
| `lyra_lyrics_import` | 加歌词或一种语言（文件，或助手写的文字：听写或翻译，不从网上抓）；`draft: true` 把没时间的歌词放进对时页，让用户边听边按 |
| `lyra_lyrics_edit` | 按秒、拍、小节对准时间，改某一行，记来源和核对，导出 `.lrc` / `.srt` / `.ass` |
| `lyra_project_save` | 保存这首歌的项目文件（`My Song.lyra.json`：设置、乐句、各语言歌词、主体图、时间线提示点） |
| `lyra_project_open` | 打开项目文件；歌曲在它旁边时一起打开 |
| `lyra_describe` | 列出每个设置的当前值、能填什么、管什么 |
| `lyra_set` | 按名字改设置：主题、反应强度、唱盘、歌词、特效…… |
| `lyra_look` | 切换外观（默认，或可爱：粉彩天空），并用一个图片文件设置可爱外观的主视觉（`docs/LOOKS.zh-CN.md`） |
| `lyra_still` | 画出某一刻给助手看；也能存成 PNG；横屏 16:9、竖屏 9:16 或方形 1:1 |
| `lyra_data` | 画面背后的数字，每帧一组（kick、能量、频谱……），格式见 `bridge/DATA-FORMAT.md` |
| `lyra_video` | 把整首或一段做成 MP4（H.264，带声音，30 或 60 帧，16:9、9:16 或 1:1），和播放器自己的视频导出一样 |
| `lyra_timeline` | 读取或设置时间线：在某个小节（`"17.1.1"`）或时间点改画面，比如到副歌关粒子、开瀑布流；数值可以在几小节里渐变过去，提示点也可以带转场（淡入淡出、闪白、擦除、光圈、推近、星散），设几小节，不用硬切。原来的设置不动，提示点在播放和每种导出时叠在上面 |
| `lyra_text` | 读取或设置文字层：在某个小节或时间点把文字放到画面上（标题、署名、段落名），停几小节或几秒，可选位置、大小、出现方式（淡入、上浮、打字、乱码）、样式和颜色。播放和每种导出都有；人在播放器的时间线窗口（K）里按行编辑同一份文字 |
| `lyra_scene` | 存或用一个场景：一套画面设置、时间线变化和文字，可以用在任何歌上。按段落角色放的（`"drop"`、`"build#1-1"`：第一个铺垫前一小节）换一首歌也对得上；这首歌放不下的会跳过并说明。人在时间线窗口（K）里存和用，或者把文件拖到播放器上 |
| `lyra_preset` | 存或用一个画面方案：这个外观自己的设置，不含各外观共用的（歌的速度、拍号、偏移、灵敏度、歌词行数、淡入淡出、语言），存成 `.lyra-preset.json`（默认在 `lyra-exports/presets`）；`to` 写成 `.toml` 结尾就存成外观的设置文件，一行一项，能看能改（样子见 `looks/`）。`list` 列出方案文件；`open` 或直接给 `preset` 就换上，并说明改了哪些设置。`open` 也读 `.toml`，写错的行会说是第几行；`reset`、`undo` 恢复。和人在设置窗口（P）里导出导入的是同一种文件，也能直接拖到播放器上 |
| `lyra_xfd` | 做 XFD（串烧试听）MP4：每首取一段（从某个时间或某个小节起，没给就取最响的几小节），一段按小节淡入下一段；人在导出面板（E）里也能做 |
| `lyra_export` | 给 After Effects、Blender、Resolve 导出 PNG 帧（16:9、9:16 或 1:1）、数据和声音 |
| `lyra_export_status` | 看正在做的视频或导出进行到哪了，或者取消 |
| `lyra_import_code` | 给出把导出导进 Blender、After Effects 或 Resolve 的代码，交给那个软件的 MCP 服务器运行 |
| `lyra_obs_source` | 给出 OBS 实时浏览器源的设置，交给 OBS 的 MCP 服务器，或手动填进 OBS |

服务器还附带两份给助手读的文档：`lyra://docs/for-ai`（`bridge/FOR-AI.md`）和 `lyra://docs/data-format`
（`bridge/DATA-FORMAT.md`）。

导出和视频默认放进第一个音乐文件夹里的 `lyra-exports`，除非你或助手在你的文件夹里指定别的位置。较长的导出会自己
在后台继续，助手可以随时查看进度。

### 和其他软件一起用

Lyra 的服务器负责做出文件，各软件自己的 MCP 服务器负责导进去。`lyra_import_code` 会写好导入代码，直接交给那个服务器
的“运行代码”工具。Blender、After Effects、DaVinci Resolve 和 OBS 各用哪个服务器、怎么装：
[`bridge/MCP.md`](../bridge/MCP.md)（英文），中文简介在 [`bridge/README.zh-CN.md`](../bridge/README.zh-CN.md)。

## 配置里的可选项

需要时写在 `"args"` 旁边的 `"env"` 里：

| 变量 | 作用 |
| --- | --- |
| `LYRA_FOLDERS` | 音乐文件夹，不想写在 `"args"` 里时用；Windows 上用 `;` 隔开，其他系统用 `:` |
| `LYRA_BROWSER` | 要用的浏览器程序的完整路径：Chrome 或 Edge 装在不常见的位置时，或想用 Chromium、Brave 时 |
| `LYRA_PORT` | 本地页面服务器的端口，默认 47731。OBS 来源会用到它，开始用 OBS 后就别改了 |

## 它在你电脑上做什么

- 只在你给它的文件夹里读写。它从不删除文件；除非助手明确要求，也不会覆盖已有的文件。
- 它无窗口地启动 Chrome 或 Edge，用自己的临时配置文件（不是你的），停下时把它删掉。
- 它只在 `127.0.0.1` 上、只读地把播放器页面和你的歌提供给这个浏览器和 OBS。别的电脑连不上，别的网页也用不了它。
- 它不连网，也没有要下载的依赖。
- AI 应用关掉它时它就停止。

## 不工作时

- **AI 应用里看不到 Lyra：** 配置不是合法的 JSON（少了逗号或引号），`server.mjs` 的路径不对，没装 Node.js，或者
  应用没有完全重启。在终端里运行 `node <路径>/mcp/server.mjs --version` 可以看出 Node.js 和路径是否正常。
- **“No Chrome or Edge was found”：** 装一个，或者把 `LYRA_BROWSER` 设成浏览器程序的路径。
- **“outside the folders this server may use”：** 把那个文件夹加进 `"args"`。
- **歌打不开：** 浏览器解不了这种格式。MP3、WAV、FLAC、M4A/AAC、OGG、Opus 一般都可以。
- **视频被拒绝或失败：** 很长的 4K 视频放不进内存，换短一点的范围或小一点的尺寸。视频导出需要浏览器的 H.264 编码器。
- **OBS 来源是空的：** 这个来源只在服务器运行时有效，也就是 AI 应用开着的时候。

## 测过什么

在 Linux 上用 Node.js 22 和 24 测过：协议（包括用官方 MCP SDK 客户端经 stdio 连接）、每个工具在真实播放器页面上的
运行（浏览器用替身代替）、文件夹和文件名的规则，以及播放器自己的 PNG 导出在服务器改动前后逐字节相同。

还没测：用真正的 Chrome 或 Edge 跑一遍（由浏览器解码的歌、真正的 MP4）、Windows 和 macOS、各个 AI 应用的接法。
发现问题请告诉我们。

## 给开发者

在这个文件夹里运行 `npm test` 跑测试（不用安装任何东西）。服务器是纯 Node.js，没有依赖：

- `server.mjs`：启动一切；`lib/mcp.mjs`：stdio 上的 MCP 协议（JSON-RPC，一行一条消息）。
- `lib/browser.mjs`：找到并启动浏览器，经管道说 Chrome DevTools Protocol。
- `lib/player.mjs`：本地页面服务器和播放器页面；`lib/tools.mjs`：各工具；`lib/folders.mjs`：文件夹规则；
  `lib/snippets.mjs`：来自 `bridge/` 的导入代码。
- 播放器页面通过 `window.lyraBridge` 把函数提供给服务器（`status`、`describe`、`set`、`still`、
  `begin`/`next`/`end`、`pack`、`audio`、`video`……），和原有的 `data`、`exportFrames` 放在一起。

MIT 许可，和仓库其他部分一样。
