# Lyrics in Lyra, for AI assistants

中文：[LYRICS.zh-CN.md](LYRICS.zh-CN.md)

Songs rarely come with lyrics, and a video often wants them in more than one language: the original, its reading
(romaji, kana, pinyin) and a translation. This page says where lyrics live, how an assistant adds the missing ones
through the Lyra MCP server, and how to get their timing right. The MCP server also serves it as `lyra://docs/lyrics`.

## The files

Everything sits next to the song, with the song's own name:

| File | What it is |
|---|---|
| `My Song.lrc` (or `.srt`, `.ass`) | The main lyrics, usually in the song's own language |
| `My Song.ja-Latn.lrc` | A language track: the language tag goes before the extension |
| `My Song.zh-Hans.srt`, `My Song.en.ass` | More tracks; `.srt` and `.ass` are read by each cue's start time |
| `My Song.lyrics.json` | Notes the MCP server keeps: which languages the song should have, where each track came from, whether a person checked it, each track's shift |

Language tags: `ja`, `zh-Hans` (Simplified Chinese), `zh-Hant`, `en`, `ko` ... and for readings `ja-Latn` (romaji),
`ja-Hrkt` (kana), `zh-Latn` (pinyin), `ko-Latn`. A track's lines go under the main line nearest in time (within 0.35 s);
a line with no main line near it shows on its own.

In the player, drop the files in with the song. P > Lyrics sets how many rows show (`lshow`, 1 to 4), their order
(`lorder`, such as `main,en`; `reading` means every reading track) and the size of the rows under the first (`lscale`,
65 % by default). By default the original is on top, its reading in the middle, a translation under it, and the next
line shows dimmed below.

## Rules

- **Lyra never fetches lyrics from the web, and neither should you for this.** Lyrics come from the user's own files,
  or you write them: typed from the audio, transcribed (speech to text runs outside the player), or translated.
- Say where each track came from: `source` is `user` (the user's file), `transcribed` or `translated` (an AI translation).
  Leave `checked` false until a person has read it.
- A translation of someone else's song is for the user's own viewing. Publishing it (a video, a repository) needs the
  original author's consent; say so when you hand it over.

## Steps with the MCP server

1. `lyra_files` lists the songs. Each has `lyrics` (the main file), `lyric_languages` (its tracks) and, once noted,
   `wanted` and `missing`.
2. `lyra_open` opens a song with all its lyrics files and notes.
3. `lyra_lyrics` shows what there is; with `lines: true` every line with its time in seconds and on the beat clock
   (`bar.beat.sixteenth`), and the rows that show.
4. Which languages should it have? Ask the user (they may name them, or point you at a song or a folder), then note them:
   `lyra_lyrics_edit` with `{op: "wanted", langs: ["ja-Latn", "zh-Hans"]}` and, if not set, `{op: "main_lang", value: "ja"}`.
   `missing` then lists what is left.
5. Add each missing one with `lyra_lyrics_import`: `file` for a file the user has, or `text` in `.lrc` form
   (`[01:02.50]a line`, one per line), with `lang` and `source`. Keep the main file's timestamps for a translation, so
   each translated line sits under its original. Text is saved next to the song as `My Song.<lang>.lrc` (not over an
   existing file unless `overwrite: true`).
   Words with no times yet (a transcription, a translation of an untimed text): give them with `draft: true` instead.
   Nothing is saved; they open in the lyrics tab of the timeline window for the user to time by ear (below).
6. Check it: `lyra_still` at a few lines' times shows how they look.

## Timing by hand

The timeline window (K) has a **lyrics** tab. Pick the track, and its lines show one per row as `time<Tab>words<Tab>reading`;
type over them, or paste lines from anywhere (plain lines, `.lrc`, `.srt`, `.ass`, or `1:02.50<Tab>words`).
A time on a line of its own is a gap: the words above it end there.

To time lines by ear, press **tap the times**, play the song and press **Enter** as each line starts. Backspace takes the last tap
back, `,` and `.` move the line just tapped by 0.05 s (0.01 s with Shift), ↑/↓ choose the line, ←/→ skip 2 s, R plays
the line again from 2 s before, Esc stops tapping. "Snap" puts each tap on the nearest beat or sixteenth, and "press early"
takes a little off each tap for the time it takes to press. A tap is never earlier than the line above it.

**apply** writes the lines to the track, and the browser keeps them for next time; **download** saves them as a file,
`.lrc`, `.srt` or `.ass`, to put next to the song. Lines left without a time stay in the box until they get one.

## Getting the timing right

Lyra knows the song's tempo and bars, so a timing fix can be said in music:

- A whole track early or late: `{op: "shift", lang: "ja-Latn", beats: 1}` (later by one beat; `bars: -0.5` is half a bar
  earlier; `by: 0.25` is seconds). `{op: "offset", ms: 120}` sets the shift outright. Without `lang` it is the main file.
- One line: `{op: "set", i: 12, t: "17.1.1"}` puts line 12 on the downbeat of bar 17 (or `t: 63.5` seconds, `"1:03.5"`);
  `text` changes its words. `lyra_phrases` shows where bars and sections fall.
- Shifts, sources, checks and wanted languages are kept in `My Song.lyrics.json`. Text changed with `set` lives in the
  session until you export it: `{op: "export", lang: "zh-Hans", format: "lrc"}` writes it to the exports folder
  (`beside: true` writes it next to the song).

## Exports

`lyra_lyrics_edit` exports any track as `.lrc`, `.srt` or `.ass` (subtitles for an editor or a video site). The
per-frame data (`lyra_data`, `lyra_export`) carries the lines too: `events.lyrics` is `[start, end, row 1, row 2 ...]`,
the rows as they show, for After Effects, Blender or Resolve to set as text layers.
