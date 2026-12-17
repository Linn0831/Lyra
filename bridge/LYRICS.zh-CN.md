# Lyra 的歌词（给 AI 助手看）

English: [LYRICS.md](LYRICS.md)

歌曲文件很少带歌词，做视频又常要几种语言一起显示：原文、注音（罗马音、假名、拼音）、翻译。这一页讲歌词放在哪里、
助手怎样经 Lyra 的 MCP 服务器补上缺的语言、怎样把时间对准。MCP 服务器也以 `lyra://docs/lyrics` 提供这一页（英文版）。

## 文件

都放在歌的旁边，用歌自己的名字：

| 文件 | 是什么 |
|---|---|
| `My Song.lrc`（或 `.srt`、`.ass`） | 主歌词，一般是歌本身的语言 |
| `My Song.ja-Latn.lrc` | 一条语言轨：语言标签写在扩展名前面 |
| `My Song.zh-Hans.srt`、`My Song.en.ass` | 更多语言轨；`.srt` 和 `.ass` 按每条字幕的开始时间读 |
| `My Song.lyrics.json` | MCP 服务器记的笔记：这首歌该有哪些语言、每条轨从哪来、有没有人核对过、各自的偏移 |

语言标签：`ja`、`zh-Hans`（简体中文）、`zh-Hant`、`en`、`ko`……注音用 `ja-Latn`（罗马音）、`ja-Hrkt`（假名）、
`zh-Latn`（拼音）、`ko-Latn`。语言轨的每一行挂到时间最近的主歌词行下面（0.35 秒以内）；附近没有主歌词行的，单独显示。

在播放器里，把这些文件和歌一起拖进去。P > 歌词 里可以设显示几行（`lshow`，1 到 4）、顺序（`lorder`，比如 `main,en`；
`reading` 指所有注音轨）、第一行下面几行的大小（`lscale`，默认 65%）。默认原文在上，注音在中，翻译在下，下一行变暗预告。

## 规矩

- **Lyra 从不上网抓歌词，你也不要为这个去网上找。** 歌词来自用户自己的文件，或者由你来写：听写、语音转文字（在播放器外面做）、翻译。
- 标明每条轨的来源：`source` 是 `user`（用户的文件）、`transcribed`（听写或转写）或 `translated`（AI 翻译）。没人看过之前，`checked` 保持 false。
- 别人歌曲的翻译只供用户自己看。要公开（视频、仓库）得有原作者同意；交给用户时说明这一点。

## 用 MCP 服务器的步骤

1. `lyra_files` 列出歌。每首有 `lyrics`（主歌词文件）、`lyric_languages`（语言轨），记过的还有 `wanted` 和 `missing`。
2. `lyra_open` 打开歌，连同全部歌词文件和笔记。
3. `lyra_lyrics` 看现有的；加 `lines: true` 会列出每一行的秒数和节拍位置（`小节.拍.十六分`）以及显示出来的几行。
4. 该有哪些语言？问用户（用户可以直接说，或指给你一首歌、一个文件夹），然后记下来：`lyra_lyrics_edit` 用
   `{op: "wanted", langs: ["ja-Latn", "zh-Hans"]}`，主歌词语言没设的话加 `{op: "main_lang", value: "ja"}`。之后 `missing` 就列出还缺的。
5. 用 `lyra_lyrics_import` 逐个补上：用户有文件就给 `file`；否则给 `.lrc` 格式的 `text`（每行一句 `[01:02.50]歌词`），带上 `lang` 和 `source`。
   翻译沿用主歌词的时间戳，每句译文就会落在原文下面。文本会存到歌旁边，名为 `My Song.<语言>.lrc`（已有同名文件时不覆盖，除非 `overwrite: true`）。
6. 检查：用 `lyra_still` 看几句歌词出现时的画面。

## 对准时间

Lyra 知道歌的速度和小节，所以可以用音乐的说法来调时间：

- 整条轨早了或晚了：`{op: "shift", lang: "ja-Latn", beats: 1}`（推后一拍；`bars: -0.5` 是提前半小节；`by: 0.25` 是秒）。
  `{op: "offset", ms: 120}` 直接设偏移。不写 `lang` 就是主歌词。
- 单独一行：`{op: "set", i: 12, t: "17.1.1"}` 把第 12 行放到第 17 小节的第一拍（也可以 `t: 63.5` 秒、`"1:03.5"`）；`text` 改字。
  `lyra_phrases` 能看小节和段落落在哪。
- 偏移、来源、核对和想要的语言都存在 `My Song.lyrics.json`。用 `set` 改的文字只在这次会话里，导出才保存：
  `{op: "export", lang: "zh-Hans", format: "lrc"}` 写到导出文件夹（`beside: true` 写到歌旁边）。

## 导出

`lyra_lyrics_edit` 能把任何一条轨导出成 `.lrc`、`.srt` 或 `.ass`（给剪辑软件或视频网站当字幕）。每帧数据（`lyra_data`、`lyra_export`）
里也带歌词：`events.lyrics` 是 `[开始, 结束, 第 1 行, 第 2 行……]`，和画面上显示的一样，After Effects、Blender、Resolve 可以拿来做文字层。
