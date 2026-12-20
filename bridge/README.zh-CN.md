# bridge：把可视化接进 After Effects、Blender、DaVinci Resolve 和 OBS

English: [README.md](README.md) · MCP 入门（英文，更细）：[MCP.md](MCP.md) · 给 AI 助手看的：[FOR-AI.md](FOR-AI.md) ·
数据格式：[DATA-FORMAT.md](DATA-FORMAT.md)

播放器仍然是一个 HTML 文件，不用改成别的形式。它通过两条路接到其他软件：

1. **导出文件夹。** 播放器把歌逐帧渲染成带编号的 PNG（背景可以透明），同时写出每一帧歌曲在做什么
   （`lyra-data.json`：kick、hat、能量、频谱、拍、小节……）和对应的音频。每个软件配一个小脚本把这个文件夹导进去：
   画面成为一个图层，数据成为可以驱动任何属性的动画值，每个小节打一个标记。
2. **页面本身。** 在 OBS 里把页面当作透明背景的浏览器源，实时显示。

这些脚本的设计是**让 AI 助手通过各软件的 MCP 服务器来运行**：你说要什么，助手去导入，再接着做
（“让标题跟着 kick 跳”）。不用 MCP、不用 AI，每个脚本也都能手动运行。

Lyra 还有**自己的 MCP 服务器**（[`mcp/`](../mcp/README.zh-CN.md)）：接上后，助手能按你说的打开歌、做下面这种导出，
再把导入代码交给各软件的服务器。

## 一、导出

接了 Lyra 的 MCP 服务器，就直接让助手导出（它用 `lyra_export`）。手动导出：

1. 用电脑上的 Chrome 或 Edge 打开 `lyra.html`，把歌拖进去。
2. 按 **E**，选分辨率、帧率和范围（整首歌，或入点到出点）。
3. 在 **AE · BLENDER · RESOLVE** 这一块里选图层（全部 / 只要 logo / 除 logo 以外）、背景（透明 / 和画面一致）、
   频谱段数（8 到 64）。
4. 点 **PNG 序列 + 数据**，选一个文件夹，播放器会在里面建一个子文件夹并写入。
   **只导数据 (.json)** 只保存数据：只想要歌曲的律动、不要画面时用它。

播放器用 Canvas 直接绘制前景频谱，无需附带图片。`logo` 指这层频谱，`around` 指其余画面。

帧率请选成目标工程的帧率。`bridge/sample/` 里有一份 4 秒的示例数据，不导出也能先试脚本。

导出的文件夹里有：`lyra_000001.png…`（画面）、`lyra-data.json`（全部数据）、`lyra-info.json`（给 AI 读的小摘要）、
`lyra-audio.wav`（同一段音频）。1080p 一帧约 250 KB，三分钟的歌 30 帧约 5400 个文件、1.4 GB。

## 二、MCP 是什么，怎么装

MCP 是 AI 应用和其他软件之间的通用接口。**MCP 服务器**是一个小程序，懂得怎么和某一个软件说话，并给 AI 提供一组
**工具**（“在 Blender 里运行这段 Python”“在 OBS 里建一个浏览器源”）。你的 **AI 应用**（Claude Desktop、Claude Code、
Cursor 等）启动服务器，在你的要求需要时调用这些工具。

需要三样东西：支持 MCP 的 AI 应用、每个软件一个 MCP 服务器、以及正在运行的软件本身。

- **Claude Desktop：** 设置 > Developer > Edit Config，打开 `claude_desktop_config.json`，把服务器写进
  `"mcpServers"`，保存后完全退出再打开。
- **Claude Code：** 在终端里 `claude mcp add <名字> -- <命令> <参数...>`。
- 多数服务器用 `uvx`（随 uv 安装）或 `npx`（随 Node.js 安装）启动。

[`mcp-config.example.json`](mcp-config.example.json) 里是 Lyra、Blender、AE、OBS 四个服务器的现成配置，把要用的条目
抄进你的配置、改好 Lyra 的两个路径、填上 OBS 的密码、重启 AI 应用即可。Lyra 自己的服务器怎么接、有哪些工具：
[`mcp/README.zh-CN.md`](../mcp/README.zh-CN.md)。

下面这些服务器都是别人的项目，信息是 2026-12-13 从它们各自的页面读到的，本说明没有安装或运行过其中任何一个。
安装前请看一眼它们的页面。

| 软件 | 服务器 | 要点 |
| --- | --- | --- |
| Blender | **MCP for Blender**（社区版，`ahujasid/mcp-for-blender`） | Blender 3.0+。`uvx mcp-for-blender install-addon` 装插件，启用后在 3D 视图按 N，在 “MCP for Blender” 里点 “Start MCP Server”。工具 `execute_blender_code` |
| Blender | **Blender Lab MCP server**（Blender 官方） | Blender 5.1+。在 Claude 里可以直接加 “Blender” 连接器 |
| After Effects | **`@kumoproductions/mcp-aftereffects`** | AE 2024 到 2026，Node.js 24+。AE 首选项 > 脚本和表达式 > 打开“允许脚本写入文件和访问网络”。启动时要带 `AE_MCP_ENABLE_EVAL=1` 才能运行脚本文件 |
| After Effects | `Dakkshin/after-effects-mcp` | 只能跑它自带的脚本，跑不了 `lyra_ae.jsx`；导入之后可以用它加关键帧和表达式 |
| After Effects | Adobe 官方 MCP | 2026 年 MAX 上展示过，内测预告在 2027 年初，现在还用不了 |
| DaVinci Resolve | **`barckley75/resolve-claude-mcp`** | 工具 `execute_resolve_code` 能直接跑 `lyra_resolve.py`。需要 Resolve Studio |
| DaVinci Resolve | **`samuelgursky/davinci-resolve-mcp`** | 用的人最多，没有运行代码的工具；AI 按 [FOR-AI.md](FOR-AI.md) 里的步骤用它自带的工具完成 |
| OBS | **`royshil/obs-mcp`**、`xDarkzx/OBS_MCP`、`ironystock/agentic-obs` | 都走 OBS 自带的 WebSocket：工具 > WebSocket 服务器设置 > 开启，记下端口 4455 和密码 |

装好之后，先打开软件，再对 AI 说：

- “用 Lyra 打开我最新的那首歌，把副歌导出给 Blender，背景透明。”
- “先读 `D:\Lyra\bridge\FOR-AI.md`，然后把 `D:\exports\song_lyra_1080p30` 这个导出导入 Blender。”
- “让方块的缩放跟着 kick，让灯的强度跟着能量。”
- “在 AE 里导入这个导出，让标题图层跟着 kick 跳，最多放大 30%。”
- “在 Resolve 里把这个导出放到新时间线上，每个小节打一个标记。”
- “把 Lyra 可视化作为透明的浏览器源加进我的 OBS 场景。”

先让 AI 读 `FOR-AI.md` 是最省事的做法：里面写了每个软件该调哪个工具、数据是什么意思。

## 三、各软件

### Blender

AI 通过 MCP 运行：

```python
import runpy
lyra = runpy.run_path(r"D:\Lyra\bridge\blender\lyra_blender.py")
print(lyra["lyra_import"](r"D:\exports\song_lyra_1080p30"))
lyra["lyra_drive"]("Cube", "scale", "kick", "1 + var * 0.5")
```

手动：编辑 > 偏好设置 > 插件 > 从磁盘安装，选 `lyra_blender.py` 并启用，然后 文件 > 导入 >
**Lyra visualizer export (lyra-data.json)**。

得到：空物体 `LYRA_DATA`（每个通道一个逐帧打好关键帧的自定义属性）、平面 `LYRA_FRAMES`（PNG 序列，自发光带透明）、
序列编辑器里的音频 `LYRA_AUDIO`、每个小节一个时间线标记，场景的帧率和帧范围按导出设好。再运行一次会替换上次的结果。
`lyra_drive(目标, 属性, 通道, 表达式)` 加一个驱动器，表达式里的 `var` 就是通道的值。

导出里有 3D 层的镜头时（导出时 3D 层开着，或者要了 `camera: true`），还会得到相机 `LYRA_CAMERA`：逐帧关键帧，
对准空物体 `LYRA_AIM`，并设为场景相机。把 3D 层上用的模型也给它，模型会放进空物体 `LYRA_MODEL` 下面，位置和大小
跟播放器里一样：`lyra["lyra_import"](r"D:\exports\song_lyra_1080p30", model=r"D:\models\ship.glb")`（命令行用
`--model`；`camera=False` 或 `--no-camera` 不建相机）。渲染尺寸设成导出的比例，构图就和播放器一样。模型自带动画时，
动的部分会按播放器里播的样子逐帧打关键帧（`model_clip`、`model_t`），文件里原来的动画留作静音的 NLA 轨道。带骨骼的
模型，骨骼也一样逐帧打关键帧，网格跟着骨骼弯，和播放器里一样。

导出时选了"文字：单独给"（导出面板，或 `lyra_export` 的 `words: "apart"`），帧里就不画歌词和文字层，脚本会把它们做成
帧平面上的文字物体，放在空物体 `LYRA_WORDS` 下面：位置、大小和播放器一样，淡入、上浮也一样（关键帧在物体颜色的
透明度上），文字、字体（`font=r"D:\fonts\NotoSansJP-Regular.ttf"`，命令行 `--font`）和材质都能改。`words=True` 在帧里
已经有文字时也建，`words=False`（`--words no`）不建。

3D 层开着导出时，星星和频谱柱也会在 Blender 里建成真 3D：都在集合 `LYRA_3D` 里、同名空物体下面，另加一盏和网页光线同方向的
太阳灯。每根柱子（`LYRA_PILLAR L01` …）是一个方块，高度和发光是驱动器，跟着 `LYRA_DATA` 的频段、`kick`、`hat`，以及空物体上的
`sens`（在那里改，柱子就变高变矮）；星星（`LYRA_STARS`）是一组点，由几何节点变成发光小球，闪烁、随鼓点变大都和网页一样，
大小跟着镜头。导出 64 段频谱就和网页一样是 128 根柱子。两侧跟的是左右声道的平均（网页是左右分开的）。需要 Blender 4.0
以上；`layer3d=False`（`--no-layer3d`）不建。
背景里的其他元素（行星、星系、网格地面等，2026-12-20 起）写在 `meta.layer3d.more` 里，还没有建。
网页从 2026-12-20 起不再提供频谱柱（以前带柱子的导出仍能导入）：频谱是星环（`g3form`，三种外观默认都是）或星空外观的星弦，建的是它们而不是柱子：每根弦（`LYRA_STRING 1` …）是一条曲线，
带一个形态键 `ring`，它的值是驱动器，跟着这根弦的频段和 `song_time`（和网页一样的驻波），粗细和发光也是驱动器；弦从
织女星（`LYRA_VEGA`）落到金色琴桥（`LYRA_BRIDGE`）上，脚下有弦钮，不动点上有小光点。每道星环（`LYRA_RING 1` …）是一个圆，挂在两个空物体
`TURN`（跟着 `song_time` 绕竖直方向转）和 `TILT` 下面，频段响时变粗变亮，三个光点挂在第三个空物体 `RUN` 下面转。可爱外观里
光点是朝向 `LYRA_CAMERA` 的小星星。

### After Effects

AI 通过 MCP 运行（ExtendScript）：

```js
$.global.LYRA = { data: "D:/exports/song_lyra_1080p30", quiet: true };
$.evalFile("D:/Lyra/bridge/ae/lyra_ae.jsx");
$.global.LYRA_RESULT
```

手动：文件 > 脚本 > 运行脚本文件…，选 `lyra_ae.jsx`，再选导出文件夹里的 `lyra-data.json`。

得到：合成 `LYRA <歌名>`（尺寸、帧率、长度同导出）、PNG 序列图层和音频图层、空对象 `LYRA DATA`（每个通道一个滑块
控制，逐帧关键帧）、每个小节一个合成标记。0 到 1 的通道在滑块上乘了 100，可以直接用在百分比属性上：

```js
// 缩放：每个 kick 放大一下
s = thisComp.layer("LYRA DATA").effect("kick")("Slider"); [100 + s * 0.3, 100 + s * 0.3]
// 不透明度：跟着段落的能量
thisComp.layer("LYRA DATA").effect("energy")("Slider")
```

导出里有 3D 层的镜头时，还会得到一个双节点摄像机 `LYRA CAMERA`，逐帧关键帧，动作和播放器一样。播放器地面的中心
就是合成的中心，1 个单位 100 像素（`unit` 可改，`camera: false` 不建）。把图层的 3D 开关打开，它就在同一个空间里。
3D 层上的模型不会自动导入：脚本最后的提示会写它该站在哪、原来多大。

3D 层开着导出时，频谱柱和星星也会建成同一空间里的 3D 图层，挂在地面中心的 3D 空对象 `LYRA 3D` 下面（跟着它一起移动、
缩放；要转就转镜头，别转这个空对象）。它们都设成了“消隐”，时间轴上开消隐开关就藏起来。每根柱子（`LYRA PILLAR L01`
……）是立在圆环上的一张平面，始终（只绕高度方向）转向镜头；表达式按它的频段、`LYRA 3D` 上的 `sens`（在那里改）和
播放器的规则定高度，按播放器照亮朝镜头那面的方式上色，鼓点时发亮。每颗星星（`LYRA STAR 1` ……）是朝向镜头的柔光点，
屏幕上和播放器画得一样大，会闪、鼓点时变大。一颗星一个图层，所以默认只均匀挑 2400 颗里的 800 颗：`stars: 2400`
全建，`stars: 0` 不建；`layer3d: false` 两样都不建。导出时“图层”选“只要 logo”，帧里就不会再画一遍播放器自己的星星
和柱子。要播放器那样的 128 根柱子，导出 64 段频谱。
频谱造型是星弦或星环时：每根弦是一个 3D 形状图层（`LYRA STRING 1` …），放在织女星、转进弦所在的平面，路径由表达式按它的频段和
`song_time` 逐帧算出（和网页一样的驻波），宽度和不透明度也是；琴桥是同一平面里的形状图层（`LYRA BRIDGE`），弦钮、弦上的光点和织女星用小柔光点（平面的转向 X 方向 `-tilt` 只在替身 AE 里查过）。AE 的平面形状图层
没法像网页那样倾斜着转，所以每道星环是一圈 64 个小光点（`LYRA RING 1-01` …），位置由表达式算，外加三个跑动的光点；最外环
的刻度不建。

导出时选了"文字：单独给"，每行歌词、文字层的每段文字都会变成单独的文字图层（`LYRIC 3`，下面那行是 `LYRIC 3.1`，
`TEXT 1`），位置、大小和播放器一样，进出场也一样，全都挂在空对象 `LYRA WORDS` 下面（一起移动、缩放）。`font` 设成
字体的 PostScript 名称（`$.global.LYRA = { data: "...", font: "NotoSansJP-Regular" }`），不设就用 After Effects
自己的字体。`words: true` 在帧里已经有文字时也建，`words: false` 不建。

### DaVinci Resolve

AI 通过能运行 Python 的 MCP：

```python
import runpy
lyra = runpy.run_path(r"D:\Lyra\bridge\resolve\lyra_resolve.py")
print(lyra["lyra_resolve"](r"D:\exports\song_lyra_1080p30", resolve=resolve))
```

手动：把 `lyra_resolve.py` 放进 Resolve 的 `Fusion/Scripts/Utility` 文件夹，从 工作区 > 脚本 运行；或者完全不用脚本，
把导出文件夹拖进媒体池（Resolve 会把编号序列当成一个片段），再把片段和 WAV 拖到帧率一致的时间线上。

得到：媒体夹 `LYRA <歌名>`、一条放好序列和音频的时间线、每个小节一个标记。Resolve 没有通用的办法让属性跟着外部数值
走，所以逐帧数据不导入这里；标记用来按小节剪辑，数据驱动的动效放在 Fusion、AE 或 Blender 里做。
从外部用脚本控制 Resolve 需要 **Studio 版**；免费版仍然可以用拖放的方式拿到序列和音频。

### OBS

不用导出，OBS 直接显示页面。页面要从本地网页服务器打开，因为 OBS 打开本地文件时会丢掉 `?` 后面的选项。

1. 在仓库文件夹里运行 `python -m http.server 8000`，把歌放在 `lyra.html` 旁边（这里的音频文件不会进 git）。
2. OBS：工具 > WebSocket 服务器设置 > 开启（只有用 MCP 时需要）。
3. 让 AI 按 `bridge/obs/browser-source.json` 建浏览器源；或者手动：来源 > + > 浏览器，URL 填
   `http://localhost:8000/lyra.html?bg=clear&hud=0&src=night.mp3&play=1`，宽 1920 高 1080，勾选“通过 OBS 控制音频”。

`?bg=clear` 去掉背景，`?hud=0` 隐藏按键提示，`?only=logo` 或 `?only=around` 只显示一层。画面跟的是页面自己播放的
这首歌，不会去听 OBS 里的其他声音或麦克风。

## 四、测过什么，没测什么

以下检查于 2026-12-13 在 Linux 上完成，早于新版频谱绘制功能。新版画面仍待浏览器实测。

| 部分 | 测过 | 没测 |
| --- | --- | --- |
| 播放器导出 | 无界面环境里 43 项自动检查：数据与动画输入值一致、帧数、PNG 尺寸和透明度、WAV 内容、分层、zip 备用方式、网址选项、16 种语言。当时的绘图版本通过了 14 张静帧对比 | 真正的 Chrome / Edge：选文件夹的对话框、速度、很长的导出 |
| Blender | 在 Blender 4.0.2 和 5.3 的 Python 模块上各 29 项：时间线上的值等于文件、驱动器跟随、平面在 Cycles 里带透明渲染、音频、标记、重复导入、菜单项、命令行。2026-12-17 在 5.3 模块上测了 3D 相机和模型：`LYRA_CAMERA` 看到的模型角点和网页里落在同一处，重复导入会替换模型（`test/gl3d.test.mjs`，设 `LYRA_BPY`）。文字物体：内容、位置、大小、淡入淡出、重复导入（`test/words.test.mjs`，设 `LYRA_BPY`）。星星和频谱柱：位置、高度、发光、星星的大小闪烁和颜色在几帧上对照 `meta.layer3d` 的规则，改 `sens` 后柱子跟着变，重复导入，Cycles 小图渲染（`test/layer3d.test.mjs`，设 `LYRA_BPY`） | Blender 的窗口界面；4.0 到 5.3 之间的版本（星星在 4.x 上没测）；EEVEE；通过 MCP 服务器运行 |
| After Effects | 语法按 ES3（ExtendScript 的水平）通过；对着一个按 Adobe 脚本文档写的替身跑过 24 项。2026-12-17 用同一个替身测了相机，双节点相机的投影是手算的；文字图层的位置、大小、关键帧、父级、字体也测了 | **真正的 AE，一次都没跑过** |
| DaVinci Resolve | 对着一个按 Blackmagic 脚本文档写的替身跑过 18 项 | **真正的 Resolve**，免费版和 Studio 都没有 |
| OBS | `?bg=clear`、`?hud=0`、`?only=` 在无界面环境里测过 | **真正的 OBS**：浏览器源、自动播放、音频路由 |
| MCP 服务器 | 读过它们的页面和说明，核对了工具名和安装方式 | 一个都没有安装或调用过 |

## 五、安全

- MCP 服务器是别人的软件，不属于这个仓库，安装前请先看它们的页面。
- 能运行代码的服务器让 AI 在那个软件里能做你能做的任何事。工程先保存好，AI 要运行什么先看一眼。
- 这里的脚本只读导出文件夹、只改当前打开的场景 / 工程 / 时间线，不联网。
- 导出里有你的歌（WAV）。歌不是你有权公开的，就不要公开这个文件夹。

## 用自己的美术

选择**只导数据**，就能在 AE 或 Blender 里用歌曲的律动驱动自己的美术。导出数据由歌曲和设置决定，与前景图形无关。代码采用 [MIT 许可](../LICENSE)。
