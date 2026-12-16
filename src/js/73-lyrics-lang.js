// ---------- lyrics in several languages (the groundwork, 2026-12-16). A song keeps its main lyrics file as before (name.lrc, 32-lyrics.js)
// and any number of language tracks beside it: name.ja.lrc, name.zh-Hans.srt, name.en.ass ... (the language tag before the extension;
// .srt and .ass/.ssa are read as their cues' start times). Each track's lines go under the main file's line nearest in time (within
// 0.35 s; a line with none becomes a line of its own). P > LYRICS: how many rows show (lshow, 1 to 4), in what order (lorder: language
// tags, "main" for the main file, "sub" for its own lines that share a time, "reading" for every reading track; whatever it leaves out
// follows in the default order: the original, its reading (ja-Latn, ja-Hrkt, zh-Latn...), the file's own extra lines, the translations,
// as Linn chose on 2026-12-16), and the size of the rows under the first (lscale, % of it; 65 by default). Per track: where it came from (user, transcribed, translated: AI-translated), checked or not, and its own shift in ms. Which
// languages the song should have (wanted) is kept too, so an assistant can see what is missing. Kept in this browser (IndexedDB,
// "lrcx:" + the song's name and size). Lyra never fetches lyrics from the web: they come from files or from the bridge / MCP ----------
const LYX = new Map(); // song key -> { tracks: { tag: { text, name, source, checked, off } }, wanted: [tags] } (null: none)
const LYSRC = ['user', 'transcribed', 'translated'];
const LANGTAG = /^(ja|zh|en|ko|de|es|fr|it|pt|ru|th|vi|id|pl|tr|yue|ms|tl|ar|he|uk|nl|sv|fi|no|nb|da|cs|hu|ro|el)([-_][a-z0-9]{2,8})*$/i;
function langTag(t) { // "zh_hans" -> "zh-Hans", "ja-latn" -> "ja-Latn", "pt-br" -> "pt-BR"
  return String(t).split(/[-_]/).map((p, i) => i === 0 ? p.toLowerCase() : p.length === 4 ? p[0].toUpperCase() + p.slice(1).toLowerCase() : p.length === 2 ? p.toUpperCase() : p.toLowerCase()).join('-');
}
function lyrNameLang(name) { // "Song.zh-Hans.lrc" -> { stem: "Song", lang: "zh-Hans" }; no tag: lang ''
  const st = stripExt(name), m = /\.([A-Za-z0-9_-]+)$/.exec(st);
  return m && LANGTAG.test(m[1]) ? { stem: st.slice(0, -m[0].length), lang: langTag(m[1]) } : { stem: st, lang: '' };
}
const isLyricFile = n => /\.(lrc|srt|ass|ssa)$/i.test(n);
const lrcStamp = t => { t = Math.max(0, t); const m = Math.floor(t / 60), s = t - 60 * m; return `[${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}]`; };
function subsToLrc(text, name) { // .srt / .ass / .ssa -> .lrc text (each cue at its start; an empty line where a gap follows its end); .lrc as it is
  if (!/\.(srt|ass|ssa)$/i.test(name)) return text;
  const cues = [], clean = s => s.replace(/\{[^}]*\}/g, '').replace(/\\[Nn]/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  if (/\.(ass|ssa)$/i.test(name)) {
    for (const ln of String(text).split(/\r\n|\n|\r/)) { const m = /^Dialogue:\s*[^,]*,(\d+):(\d\d):(\d\d)[.:](\d\d),(\d+):(\d\d):(\d\d)[.:](\d\d),(?:[^,]*,){6}(.*)$/.exec(ln.trim());
      if (m) cues.push({ t: +m[1] * 3600 + +m[2] * 60 + +m[3] + m[4] / 100, e: +m[5] * 3600 + +m[6] * 60 + +m[7] + m[8] / 100, text: clean(m[9]) }); }
  } else {
    for (const blk of String(text).replace(/^﻿/, '').split(/\r?\n\s*\r?\n/)) { const ls = blk.split(/\r?\n/), j = ls.findIndex(l => /-->/.test(l)); if (j < 0) continue;
      const m = /(\d+):(\d\d):(\d\d)[,.](\d{1,3})\s*-->\s*(\d+):(\d\d):(\d\d)[,.](\d{1,3})/.exec(ls[j]); if (!m) continue;
      const sec = (h, mi, s, ms) => +h * 3600 + +mi * 60 + +s + +ms.padEnd(3, '0') / 1000;
      cues.push({ t: sec(m[1], m[2], m[3], m[4]), e: sec(m[5], m[6], m[7], m[8]), text: clean(ls.slice(j + 1).join(' ')) }); }
  }
  cues.sort((a, b) => a.t - b.t); const out = [];
  cues.forEach((c, i) => { out.push(lrcStamp(c.t) + c.text); const nx = cues[i + 1]; if (!nx || nx.t > c.e + 0.05) out.push(lrcStamp(c.e)); });
  return out.join('\n');
}
function lyrCues(lines, dur) { // lines -> [{ t, e, text }] (each to the next line's start)
  const c = []; lines.forEach((l, i) => { if (l.text) c.push({ t: l.t, e: i + 1 < lines.length ? lines[i + 1].t : Math.max(l.t + 4, dur || 0), text: l.text }); }); return c;
}
function lyrExport(lines, format, dur) { // lines -> the text of an .lrc, .srt or .ass file
  const cs = lyrCues(lines, dur);
  if (format === 'srt') { const st = t => { const ms = Math.round(Math.max(0, t) * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
    return cs.map((c, i) => `${i + 1}\n${st(c.t)} --> ${st(c.e)}\n${c.text}\n`).join('\n'); }
  if (format === 'ass') { const at = t => { const cs2 = Math.round(Math.max(0, t) * 100), h = Math.floor(cs2 / 360000), m = Math.floor(cs2 / 6000) % 60, s = Math.floor(cs2 / 100) % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs2 % 100).padStart(2, '0')}`; };
    return '[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n'
      + 'Style: Default,Arial,56,&H00FFFFFF,&H000000FF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,3,0,2,40,40,60,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n'
      + cs.map(c => `Dialogue: 0,${at(c.t)},${at(c.e)},Default,,0,0,0,,${c.text.replace(/[{}]/g, '')}`).join('\n') + '\n'; }
  const out = []; lines.forEach(l => { out.push(lrcStamp(l.t) + (l.text || '')); if (l.sub) for (const s2 of l.sub.split(' / ')) out.push(lrcStamp(l.t) + s2); }); return out.join('\n');
}
const lyrxKey = s => `lrcx:${s.name}|${s.size}`;
function lyrxGet(s) { const k = lyrxKey(s); return LYX.has(k) ? LYX.get(k) : undefined; }
function lyrxSave(s, x) { const k = lyrxKey(s); LYX.set(k, x); if (!WE) DB.set(k, x).catch(() => {}); }
function lyrMerge(s) { // the song's language tracks put onto LY.cur's lines (LY.cur made from the first track when there is no main file)
  const x = lyrxGet(s); if (!x || !LY.cur && !Object.keys(x.tracks || {}).length) { if (LY.cur) LY.cur.langs = []; return; }
  const tags = Object.keys(x.tracks);
  if (!LY.cur) { const t0 = x.tracks[tags[0]]; LY.cur = lyrMake({ text: t0.text, name: t0.name, off: 0 }); if (!LY.cur) return; LY.cur.base = tags[0]; }
  const L = LY.cur, lines = L.lines.map(l => ({ ...l, tr: {} }));
  for (const tag of tags) { if (tag === L.base) continue;
    const P = lrcParse(x.tracks[tag].text); if (!P) continue; const sh = (+x.tracks[tag].off || 0) / 1000;
    for (const l of P.lines) { if (!l.text) continue; const t = l.t + sh;
      let best = -1, bd = 0.35; for (let i = 0; i < lines.length; i++) { const d = Math.abs(lines[i].t - t); if (d < bd) { bd = d; best = i; } }
      if (best < 0) { lines.push({ t, text: '', sub: '', tr: {} }); lines.sort((a, b) => a.t - b.t); best = lines.findIndex(q2 => q2.t === t && !q2.text); }
      const tl = lines[best].tr, k = tag.toLowerCase(); tl[k] = tl[k] ? tl[k] + ' / ' + l.text : l.text; } }
  L.lines = lines; L.langs = tags.filter(t => t !== L.base).map(t => t.toLowerCase());
}
function lyrPhon(tag) { // a reading track (romaji, kana, pinyin, bopomofo...): a script the language isn't usually written in
  return /^(ja|zh|yue|ko|th|ru|uk|el|ar|he)-latn\b/i.test(tag) || /-(hrkt|hira|kana|bopo)\b/i.test(tag);
}
function lyrRows(l) { // a line's rows to show, at most opt.lshow. By default (Linn 2026-12-16): the original, then its reading, then the translations
  if (!l || !LY.cur) return [];
  const langs = LY.cur.langs || [], base = LY.cur.base ? LY.cur.base.toLowerCase() : 'main';
  const order = (opt.lorder ? opt.lorder.toLowerCase().split(',') : []).concat(['main'], langs.filter(lyrPhon), ['sub'], langs);
  const seen = new Set(), rows = [];
  for (let c of order) { c = c.trim(); if (c === base) c = 'main'; if (!c || seen.has(c)) continue; seen.add(c);
    const ss = c === 'main' ? [l.text] : c === 'sub' ? (l.sub ? l.sub.split(' / ') : []) : c === 'reading' ? langs.filter(lyrPhon).map(g => l.tr && l.tr[g]) : [l.tr && l.tr[c]]; // (sub: the file's own lines at the same time, each a row)
    if (c === 'reading') langs.filter(lyrPhon).forEach(g => seen.add(g));
    for (const x of ss) { if (x && rows.length < +opt.lshow) rows.push(x); }
    if (rows.length >= +opt.lshow) break; }
  return rows;
}
async function lyrxLoad(s) { // the song's tracks from this browser (once per song and session)
  const k = lyrxKey(s); if (LYX.has(k) || WE) return;
  let v = null; try { v = await DB.get(k); } catch (e) { /* none */ } LYX.set(k, v && v.tracks ? v : null);
}
function lyrRebuild() { if (!song) return; const k = lyrKey(song), v = LRCQ && !song.it ? { text: LRCQ, name: 'lrc', off: LY.cur ? LY.cur.off : 0 } : LYM.get(k);
  LY.cur = lyrMake(v); lyrMerge(song); lyrUi(); }
async function lyrTrackSet(s, tag, rec) { // a language track set (rec null: removed)
  await lyrxLoad(s); const x = lyrxGet(s) || { tracks: {}, wanted: [] };
  if (rec) x.tracks[tag] = rec; else delete x.tracks[tag];
  lyrxSave(s, x); if (s === song) lyrRebuild();
}
async function lyrTakeLang(e, lang, au) { // a language file (name.<tag>.lrc / .srt / .ass) -> its song's track
  let text = ''; try { text = subsToLrc(lrcText(new Uint8Array(await e.file.arrayBuffer())), e.file.name); } catch (err) { /* unreadable */ }
  if (!lrcParse(text)) return tr('ly_bad').replace('{name}', e.file.name);
  const b = lyrNameLang(e.file.name).stem.toLowerCase().trim(), a = au.find(x => stripExt(x.file.name).toLowerCase().trim() === b);
  const it = !a && PL.items.find(x => stripExt(x.name).toLowerCase().trim() === b);
  const s = a ? { name: a.file.name, size: a.file.size } : it ? { name: it.name, size: it.size } : song;
  if (!s) return tr('ly_nosong');
  await lyrTrackSet(s.name === (song && song.name) && s.size === (song && song.size) ? song : s, lang, { text, name: e.file.name, source: 'user', checked: false, off: 0 });
  return '';
}
function lyrPanel() { // P > LYRICS: how many rows, their order and size (after the timing slider)
  const at = document.getElementById('o_loff'); if (!at || document.getElementById('o_lshow')) return;
  const lab = at.closest('label'), opts = [1, 2, 3, 4].map(n => `<option value="${n}">${n}</option>`).join('');
  lab.insertAdjacentHTML('afterend', `<label><span>${tr('l_lshow')}</span><select id="o_lshow">${opts}</select><output id="v_lshow"></output></label>`
    + `<label><span>${tr('l_lscale')}</span><input type="range" id="o_lscale" min="30" max="100" step="5"><output id="v_lscale"></output></label>`
    + `<label><span>${tr('l_lorder')}</span><input type="text" id="o_lorder" spellcheck="false" placeholder="main,ja-Latn,zh-Hans"><output id="v_lorder"></output></label><small id="o_llangs"></small>`);
  const $ = id => document.getElementById('o_' + id);
  $('lshow').addEventListener('change', e => { setOpt('lshow', e.target.value); e.target.blur(); });
  $('lscale').addEventListener('input', e => setOpt('lscale', e.target.value));
  $('lorder').addEventListener('change', e => setOpt('lorder', e.target.value));
}
function lyrPanelSync() {
  const $ = id => document.getElementById('o_' + id); if (!$('lshow')) return;
  $('lshow').value = opt.lshow; if (document.activeElement !== $('lscale')) $('lscale').value = opt.lscale; if (document.activeElement !== $('lorder')) $('lorder').value = opt.lorder;
  const o = document.getElementById('v_lscale'); if (o) o.textContent = opt.lscale + '%';
  const L = LY.cur; $('llangs').textContent = L && (L.langs || []).length ? tr('ly_langs').replace('{list}', ['main', ...L.langs].join(', ')) : '';
}
const LYLT = {
  en: { l_lshow: 'rows shown', l_lscale: 'size of the rows below', l_lorder: 'order', ly_langs: 'languages of this song: {list}' },
  'zh-Hans': { l_lshow: '显示几行', l_lscale: '下面几行的大小', l_lorder: '顺序', ly_langs: '这首歌的语言：{list}' },
  'zh-Hant': { l_lshow: '顯示幾行', l_lscale: '下面幾行的大小', l_lorder: '順序', ly_langs: '這首歌的語言：{list}' },
  ja: { l_lshow: '表示する行数', l_lscale: '下の行のサイズ', l_lorder: '順番', ly_langs: 'この曲の言語：{list}' } };
for (const l in LYLT) if (I18N[l]) Object.assign(I18N[l], LYLT[l]);

if (!WE) Object.assign(window.lyraBridge, {
  // the song's lyrics: the main file, the language tracks, what is wanted and missing, and (lines: true) every line with its rows
  async lyrics(a = {}) {
    if (!song) throw new Error('No song is open.');
    await lyrxLoad(song); const x = lyrxGet(song) || { tracks: {}, wanted: [] }, L = LY.cur, mainV = LYM.get(lyrKey(song));
    const tracks = Object.entries(x.tracks).map(([lang, t]) => ({ lang, name: t.name, source: t.source, checked: !!t.checked, shift_ms: +t.off || 0, lines: (lrcParse(t.text) || { lines: [] }).lines.filter(l => l.text).length }));
    const have = new Set(tracks.map(t => t.lang.toLowerCase())); if (x.main_lang) have.add(x.main_lang.toLowerCase());
    const r = { song: song.name, main: L && !L.base ? { name: L.name, lang: x.main_lang || null, offset_ms: L.off, lines: L.lines.filter(l => l.text).length, source: x.main_source || 'user', checked: !!x.main_checked } : null,
      tracks, wanted: x.wanted || [], missing: (x.wanted || []).filter(w => !have.has(w.toLowerCase())), show: { lshow: opt.lshow, lorder: opt.lorder, lscale: opt.lscale, lsize: opt.lsize } };
    if (!mainV && !(LRCQ && !song.it)) r.main = null;
    if (a.lines && L) r.lines = L.lines.map((l, i) => ({ i, t: Math.round(l.t * 1000) / 1000, pos: barBeatOf(l.t), text: l.text, sub: l.sub || undefined, tr: Object.keys(l.tr || {}).length ? l.tr : undefined, shown: lyrRows(l) }));
    return r;
  },
  // a lyrics file (text, name .lrc / .srt / .ass) as the main file (lang '' or 'main') or as a language track; source user | transcribed | translated
  async lyricsImport(a = {}) {
    if (!song) throw new Error('No song is open.');
    const name = a.name || 'lyrics.lrc', raw = a.base64 ? lrcText(Uint8Array.from(atob(a.base64), c => c.charCodeAt(0))) : String(a.text || ''), text = subsToLrc(raw, name); // (base64: the file's bytes, any of the encodings lrcText reads)
    if (!lrcParse(text)) throw new Error(`${name} has no timed line (.lrc [mm:ss.xx], .srt or .ass cues).`);
    const lang = a.lang === undefined ? lyrNameLang(name).lang : a.lang && a.lang !== 'main' ? langTag(a.lang) : '', source = LYSRC.includes(a.source) ? a.source : 'user';
    if (lang && !LANGTAG.test(lang)) throw new Error(`Not a language tag: ${a.lang} (like ja, zh-Hans, en, ja-Latn).`);
    await lyrxLoad(song); const x = lyrxGet(song) || { tracks: {}, wanted: [] };
    if (!lang) { x.main_source = source; x.main_checked = !!a.checked; if (a.main_lang) x.main_lang = langTag(a.main_lang); lyrxSave(song, x);
      if (LRCQ && !song.it) LRCQ = text; else LYM.set(lyrKey(song), { text, name, off: 0 }), DB.set(lyrKey(song), { text, name, off: 0 }).catch(() => {}); lyrRebuild(); }
    else await lyrTrackSet(song, lang, { text, name, source, checked: !!a.checked, off: 0 });
    return this.lyrics({});
  },
  // edits: { op: shift, lang?, by (seconds) | beats | bars } · { op: offset, lang?, ms } · { op: source, lang?, value } · { op: main_lang, value } · { op: set, lang?, i, text?, t? } · { op: remove, lang } · { op: wanted, langs } · { op: checked, lang?, value } · { op: export, lang?, format: lrc|srt|ass }
  async lyricsEdit(a = {}) {
    if (!song) throw new Error('No song is open.');
    await lyrxLoad(song); const x = lyrxGet(song) || { tracks: {}, wanted: [] }, out = {};
    for (const o of [].concat(a.ops || [])) {
      const lang = o.lang && o.lang !== 'main' ? langTag(o.lang) : '', t = lang ? x.tracks[lang] : null;
      if (lang && !t && !['wanted', 'main_lang'].includes(o.op)) throw new Error(`This song has no ${lang} lyrics (it has: ${Object.keys(x.tracks).join(', ') || 'none'}).`);
      if (!lang && !LY.cur && ['shift', 'offset', 'set', 'export', 'checked', 'source'].includes(o.op)) throw new Error('This song has no main lyrics file.');
      if (o.op === 'shift') { const by = o.bars !== undefined ? +o.bars * (barStart(1) - barStart(0)) : o.beats !== undefined ? +o.beats * 60 / song.map.bpm : +o.by; if (!Number.isFinite(by)) throw new Error('shift takes by (seconds), beats or bars.');
        if (t) t.off = Math.round((+t.off || 0) + by * 1000); else lyrOffset(Math.round(LY.cur.off + by * 1000)); } // (+: later, for both)
      else if (o.op === 'set') { const P = lrcParse(t ? t.text : (LRCQ && !song.it ? LRCQ : (LYM.get(lyrKey(song)) || {}).text || '')); // (the main file's own lines, not the merged ones)
        const ls = P ? P.lines : []; if (!(o.i >= 0 && o.i < ls.length)) throw new Error(`No line ${o.i} (0 to ${ls.length - 1}).`);
        if (o.text !== undefined) ls[o.i].text = String(o.text); if (o.t !== undefined) { const tt = songTime(o.t); ls[o.i].t = tt; ls.sort((p, q2) => p.t - q2.t); }
        const txt = lyrExport(ls, 'lrc'); if (t) { t.text = txt; } else { const k = lyrKey(song), v = { ...(LYM.get(k) || { name: 'lyrics.lrc', off: LY.cur.off }), text: txt }; LYM.set(k, v); DB.set(k, v).catch(() => {}); } }
      else if (o.op === 'remove') delete x.tracks[lang];
      else if (o.op === 'wanted') x.wanted = [].concat(o.langs || []).map(langTag);
      else if (o.op === 'offset') { const ms = Math.round(+o.ms); if (!Number.isFinite(ms)) throw new Error('offset takes ms (+: later).'); if (t) t.off = ms; else lyrOffset(ms); } // (absolute, where shift adds)
      else if (o.op === 'main_lang') { x.main_lang = o.value ? langTag(o.value) : undefined; if (x.main_lang && !LANGTAG.test(x.main_lang)) throw new Error(`Not a language tag: ${o.value}.`); }
      else if (o.op === 'source') { if (!LYSRC.includes(o.value)) throw new Error(`source is one of ${LYSRC.join(', ')}.`); if (t) t.source = o.value; else x.main_source = o.value; }
      else if (o.op === 'checked') { if (t) t.checked = o.value !== false; else x.main_checked = o.value !== false; }
      else if (o.op === 'export') { const P = t ? lrcParse(t.text) : { lines: LY.cur.lines }; out[(lang || 'main') + '.' + (o.format || 'lrc')] = lyrExport(P ? P.lines : [], ['srt', 'ass'].includes(o.format) ? o.format : 'lrc', song.dur); }
      else throw new Error(`Unknown op: ${o.op} (shift, offset, set, remove, wanted, source, checked, main_lang, export).`);
    }
    lyrxSave(song, x); lyrRebuild();
    return { ...(await this.lyrics({})), ...(Object.keys(out).length ? { files: out } : {}) };
  } });
