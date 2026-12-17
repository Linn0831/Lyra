// Lyrics files beside a song, for the MCP server (2026-12-16). "My Song.lrc" (or .srt, .ass, .ssa) is the song's main lyrics file;
// "My Song.ja-Latn.lrc", "My Song.zh-Hans.srt", "My Song.en.ass" ... are language tracks (the language tag before the extension);
// "My Song.lyrics.json" (format lyra-lyrics) keeps what the player keeps in its own browser: which languages the song should have,
// where each track came from (user, transcribed, translated), whether someone checked it, and each track's shift. With it the next
// session, another assistant or the player on another day sees the same. Lyra never fetches lyrics from the web: they come from
// these files, or from an assistant through lyra_lyrics_import. docs/LYRICS.md says how an assistant works with them.
import fs from 'node:fs';
import path from 'node:path';

export const LYR_EXT = ['.lrc', '.srt', '.ass', '.ssa'];
export const SOURCES = ['user', 'transcribed', 'translated'];
// the same language tags the page reads (src/js/73-lyrics-lang.js)
const TAG = /^(ja|zh|en|ko|de|es|fr|it|pt|ru|th|vi|id|pl|tr|yue|ms|tl|ar|he|uk|nl|sv|fi|no|nb|da|cs|hu|ro|el)([-_][a-z0-9]{2,8})*$/i;
export const isTag = t => TAG.test(String(t || ''));
export function langTag(t) { // "zh_hans" -> "zh-Hans", "ja-latn" -> "ja-Latn", "pt-br" -> "pt-BR"
  return String(t).split(/[-_]/).map((p, i) => i === 0 ? p.toLowerCase() : p.length === 4 ? p[0].toUpperCase() + p.slice(1).toLowerCase() : p.length === 2 ? p.toUpperCase() : p.toLowerCase()).join('-');
}
const stemOf = song => path.basename(song).replace(/\.[^.]+$/, '');

// the lyrics files next to a song: { main: path|null, langs: { tag: path }, status: path of name.lyrics.json }; .lrc wins over the others
export function lyricFiles(song) {
  const dir = path.dirname(song), stem = stemOf(song), langs = {}; let main = null, names = [];
  try { names = fs.readdirSync(dir); } catch (e) { /* none */ }
  const better = (old, p) => !old || (path.extname(p).toLowerCase() === '.lrc' && path.extname(old).toLowerCase() !== '.lrc');
  for (const n of names.sort()) {
    const ext = path.extname(n).toLowerCase(); if (!LYR_EXT.includes(ext)) continue;
    const base = n.slice(0, -ext.length), p = path.join(dir, n);
    if (base === stem) { if (better(main, p)) main = p; continue; }
    if (!base.startsWith(stem + '.')) continue;
    const tag = base.slice(stem.length + 1); if (!isTag(tag)) continue;
    const t = langTag(tag); if (better(langs[t], p)) langs[t] = p;
  }
  return { main, langs, status: path.join(dir, stem + '.lyrics.json') };
}
// the name a track's file gets beside the song: "My Song.zh-Hans.lrc" ("My Song.lrc" for the main file)
export const besideName = (song, lang, ext = '.lrc') => path.join(path.dirname(song), stemOf(song) + (lang ? '.' + lang : '') + ext);

export function readStatus(file) {
  try { const j = JSON.parse(fs.readFileSync(file, 'utf8')); if (j && j.format === 'lyra-lyrics') return j; } catch (e) { /* none or not ours */ }
  return null;
}
// from the page's lyrics() to the file
export function statusOf(ly) {
  return { format: 'lyra-lyrics', version: 1,
    about: 'Written by the Lyra MCP server beside the song: which languages it should have, and where each lyrics file came from. Lyra never fetches lyrics from the web.',
    wanted: ly.wanted || [],
    main: ly.main ? { lang: ly.main.lang || null, source: ly.main.source, checked: !!ly.main.checked, offset_ms: ly.main.offset_ms || 0 } : null,
    tracks: Object.fromEntries((ly.tracks || []).map(t => [t.lang, { source: t.source, checked: !!t.checked, shift_ms: t.shift_ms || 0 }])) };
}
export function writeStatus(file, ly) { fs.writeFileSync(file, JSON.stringify(statusOf(ly), null, 2) + '\n'); return file; }
// the page's edit operations that bring a status file back (only for the tracks the page has now)
export function opsFromStatus(st, ly) {
  const ops = [], have = new Set((ly.tracks || []).map(t => t.lang));
  if (Array.isArray(st.wanted) && st.wanted.length) ops.push({ op: 'wanted', langs: st.wanted.filter(isTag) });
  if (st.main && st.main.lang && isTag(st.main.lang)) ops.push({ op: 'main_lang', value: st.main.lang });
  const one = (lang, v) => {
    if (SOURCES.includes(v.source)) ops.push({ op: 'source', lang, value: v.source });
    if (v.checked) ops.push({ op: 'checked', lang, value: true });
    const ms = Math.round(+(lang ? v.shift_ms : v.offset_ms) || 0); if (ms) ops.push({ op: 'offset', lang, ms });
  };
  if (st.main && ly.main) one(undefined, st.main);
  for (const [lang, v] of Object.entries(st.tracks || {})) if (have.has(lang) && v) one(lang, v);
  return ops;
}
