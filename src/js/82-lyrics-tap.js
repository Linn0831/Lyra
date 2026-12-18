// ---------- lyrics timing by hand (the timeline window's "lyrics" tab, K): the song's lyrics as lines, one per lyric line, for people to
// paste, type, read and time. A line is "time<Tab>words" (a time: m:ss.mmm, bar.beat.sixteenth or seconds; a third column: the lines sung at
// the same time, " / " between them); a line with no Tab is words not timed yet; a time alone is a gap (the screen clears). .lrc lines
// ("[01:02.50]words") and .srt / .ass pasted in are read as well. Tapping: press Enter as each line starts while the song plays, and the line
// gets the time heard (minus the lyrics' own offset, so the file's times stay the file's); Backspace takes the last press back. Applying
// writes the timed lines into the song's main lyrics or one language track (as lyra_lyrics_edit would); lines not timed yet stay here.
// An AI's untimed lyrics come in through lyra_lyrics_import { text, draft: true } (B.lyricsDraft) and wait here for a person to tap ----------
const LYTT = {
  en: { tl_lyrics: 'lyrics', lt_track: 'lyrics', lt_main: 'main', lt_tap: 'tap the times', lt_tapoff: 'stop tapping (Esc)', lt_press: 'this line starts (Enter)',
    lt_undo: 'undo (⌫)', lt_early: '−0.05 s', lt_late: '+0.05 s', lt_snap: 'snap', lt_snap_none: 'off', lt_snap_step: '1/16', lt_snap_beat: 'beat',
    lt_lead: 'press early', lt_save: 'download', lt_next: 'next: {line}', lt_last: 'last: {line} at {time}', lt_done: 'every line has a time',
    lt_applied: 'applied: {n} lines', lt_left: '{n} lines have no time yet (they stay here)', lt_none: 'no line has a time yet', lt_order: 'starts before the line above',
    lt_cols: 'time\twords\tsung with it ( / between)', lt_empty: 'Paste the lyrics here, one line each (an AI can put them here too), then press "tap the times" and press Enter as each line starts.',
    lt_hint: 'A line without a Tab has no time yet. Tapping: Enter, this line starts · Backspace, undo · Space, play / pause · ← →, 2 s back / on · ↑ ↓, choose the line · , and . move the last line 0.05 s (Shift: 0.01 s) · R, hear it again · Esc, stop.',
    lt_draft: 'lyrics from an AI, waiting to be timed: {n} lines' },
  'zh-Hans': { tl_lyrics: '歌词对时', lt_track: '歌词', lt_main: '主歌词', lt_tap: '开始对时', lt_tapoff: '停止对时（Esc）', lt_press: '这一句开始（Enter）',
    lt_undo: '撤销（⌫）', lt_early: '早 0.05 秒', lt_late: '晚 0.05 秒', lt_snap: '吸附', lt_snap_none: '关', lt_snap_step: '1/16', lt_snap_beat: '拍',
    lt_lead: '提前', lt_save: '下载', lt_next: '下一句：{line}', lt_last: '刚按：{line}，{time}', lt_done: '每一句都有时间了',
    lt_applied: '已应用：{n} 句', lt_left: '还有 {n} 句没有时间（留在这里）', lt_none: '还没有一句有时间', lt_order: '比上一句还早',
    lt_cols: '时间\t歌词\t同时唱的（用 / 分开）', lt_empty: '把歌词贴在这里，一行一句（也可以让 AI 放进来），然后点"开始对时"，听到每一句开始时按 Enter。',
    lt_hint: '没有 Tab 的行还没有时间。对时的时候：Enter 这一句开始 · Backspace 撤销 · 空格 播放/暂停 · ← → 退后/前进 2 秒 · ↑ ↓ 选哪一句 · , 和 . 把刚按的那句挪早/晚 0.05 秒（按住 Shift 0.01 秒）· R 再听一遍 · Esc 停止。',
    lt_draft: 'AI 放进来的歌词，等着对时：{n} 句' },
  'zh-Hant': { tl_lyrics: '歌詞對時', lt_track: '歌詞', lt_main: '主歌詞', lt_tap: '開始對時', lt_tapoff: '停止對時（Esc）', lt_press: '這一句開始（Enter）',
    lt_undo: '復原（⌫）', lt_early: '早 0.05 秒', lt_late: '晚 0.05 秒', lt_snap: '吸附', lt_snap_none: '關', lt_snap_step: '1/16', lt_snap_beat: '拍',
    lt_lead: '提前', lt_save: '下載', lt_next: '下一句：{line}', lt_last: '剛按：{line}，{time}', lt_done: '每一句都有時間了',
    lt_applied: '已套用：{n} 句', lt_left: '還有 {n} 句沒有時間（留在這裡）', lt_none: '還沒有一句有時間', lt_order: '比上一句還早',
    lt_cols: '時間\t歌詞\t同時唱的（用 / 分開）', lt_empty: '把歌詞貼在這裡，一行一句（也可以讓 AI 放進來），然後點「開始對時」，聽到每一句開始時按 Enter。',
    lt_hint: '沒有 Tab 的行還沒有時間。對時的時候：Enter 這一句開始 · Backspace 復原 · 空白鍵 播放/暫停 · ← → 退後/前進 2 秒 · ↑ ↓ 選哪一句 · , 和 . 把剛按的那句挪早/晚 0.05 秒（按住 Shift 0.01 秒）· R 再聽一遍 · Esc 停止。',
    lt_draft: 'AI 放進來的歌詞，等著對時：{n} 句' },
  ja: { tl_lyrics: '歌詞タイミング', lt_track: '歌詞', lt_main: 'メイン', lt_tap: 'タイミングを打つ', lt_tapoff: 'やめる（Esc）', lt_press: 'この行が始まる（Enter）',
    lt_undo: '取り消し（⌫）', lt_early: '0.05 秒早く', lt_late: '0.05 秒遅く', lt_snap: 'スナップ', lt_snap_none: 'なし', lt_snap_step: '1/16', lt_snap_beat: '拍',
    lt_lead: '早めに', lt_save: 'ダウンロード', lt_next: '次：{line}', lt_last: '直前：{line}、{time}', lt_done: '全部の行に時間が付きました',
    lt_applied: '適用：{n} 行', lt_left: 'まだ時間のない行が {n} 行（ここに残ります）', lt_none: '時間の付いた行がまだありません', lt_order: '前の行より早い',
    lt_cols: '時間\t歌詞\t同時に歌う行（/ で区切る）', lt_empty: 'ここに歌詞を 1 行ずつ貼ってください（AI に入れてもらうこともできます）。「タイミングを打つ」を押して、各行が始まるときに Enter。',
    lt_hint: 'タブのない行はまだ時間がありません。打つとき：Enter この行が始まる · Backspace 取り消し · スペース 再生/一時停止 · ← → 2 秒戻る/進む · ↑ ↓ 行を選ぶ · , と . 直前の行を 0.05 秒早く/遅く（Shift で 0.01 秒）· R もう一度聴く · Esc やめる。',
    lt_draft: 'AI が入れた歌詞（タイミング待ち）：{n} 行' },
};
for (const l in LYTT) Object.assign(I18N[l], LYTT[l]);

const LYT = { on: false, cur: 0, last: -1, undo: [], snap: 'none', lead: 0, lang: '', msg: '' }; // the tapping state (snap: none | step | beat; lead: ms)
const LYD = new Map(); // drafts: "song key|lang" -> { text, fresh (true: made from the lyrics, not changed here), ai (put here by an AI) }; kept in this browser
try { const v = !WE && JSON.parse(localStorage.getItem('lyra.lyt')); if (v) { if (['none', 'step', 'beat'].includes(v.snap)) LYT.snap = v.snap; if ([0, 50, 100, 150].includes(v.lead)) LYT.lead = v.lead; } } catch (_) {}
try { const v = !WE && JSON.parse(localStorage.getItem('lyra.lyd')); if (Array.isArray(v)) for (const [k, d] of v) if (typeof k === 'string' && d && typeof d.text === 'string') LYD.set(k, { text: d.text, fresh: false, ai: !!d.ai }); } catch (_) {}
function lytKeep() { if (WE) return; try { localStorage.setItem('lyra.lyt', JSON.stringify({ snap: LYT.snap, lead: LYT.lead }));
  localStorage.setItem('lyra.lyd', JSON.stringify([...LYD].filter(([, d]) => !d.fresh).slice(-8))); } catch (_) {} } // (the last 8 drafts changed here)

const LYT_CLOCK = /^(\d{1,3}:)?\d{1,2}:\d{1,2}(\.\d{1,3})?$|^-?\d+\.\d+\.\d+(\.\d+)?$/; // a time written alone on a line: m:ss(.mmm), h:mm:ss or bar.beat.sixteenth (not a bare number: a line may be "1999")
const LRC_LINE = /^\s*\[\d{1,3}:\d{1,2}([.:]\d{1,3})?\]/, LRC_TAG = /^\s*\[[a-z]+:[^\]]*\]\s*$/i;
function lytParse(text, s = song) { // the window's lines -> rows [{ t (seconds, null: not timed yet), text, sub, n (its line, 1-based) }]; a wrong time throws with the line's number
  let src = String(text).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (/-->/.test(src) || /^\s*\[Script Info\]/im.test(src)) src = subsToLrc(src, /-->/.test(src) ? 'x.srt' : 'x.ass'); // (.srt / .ass pasted in)
  const used = src.split('\n').filter(l => l.trim() && !/^\s*#/.test(l));
  if (used.length && used.every(l => LRC_LINE.test(l) || LRC_TAG.test(l))) { const P = lrcParse(src + '\n[59:59.99]x'); // (a whole .lrc: its own order, lines sung together, [offset:]; the end mark lets a file of gaps parse)
    return P ? P.lines.slice(0, -1).map(l => ({ t: l.t, text: l.text, sub: l.sub || '', n: 0 })) : []; }
  const rows = [];
  src.split('\n').forEach((line, i) => {
    if (!line.trim() || /^\s*#/.test(line) || LRC_TAG.test(line) && !LRC_LINE.test(line)) return;
    try {
      const m = /^\s*((?:\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\])+)(.*)$/.exec(line);
      if (m) { const w = m[2].replace(/<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g, '').replace(/\s+/g, ' ').trim();
        for (const x of m[1].matchAll(/\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)) rows.push({ t: +x[1] * 60 + parseFloat(x[2].replace(':', '.')), text: w, sub: '', n: i + 1 }); return; }
      if (!line.includes('\t')) { const w = line.trim(); rows.push(LYT_CLOCK.test(w) ? { t: songTime(w, s), text: '', sub: '', n: i + 1 } : { t: null, text: w, sub: '', n: i + 1 }); return; }
      const c = line.split('\t'), at = c[0].trim(), words = (c[1] || '').trim(), sub = c.slice(2).map(x => x.trim()).filter(Boolean).join(' / ');
      rows.push({ t: at === '' ? null : songTime(/^-?\d+(\.\d+)?$/.test(at) ? +at : at, s), text: words, sub, n: i + 1 });
    } catch (e) { throw new TlError(`${tr('tl_line').replace('{n}', i + 1)}: ${e.message}`); }
  });
  for (const r of rows) if (r.t !== null && !(r.t >= 0)) r.t = 0;
  return rows;
}
const lytShowT = t => fmtClock(t);
function lytText(rows) { // rows -> the window's lines (a heading first)
  return [`# ${tr('lt_cols')}`].concat(rows.map(r => r.t === null ? r.text : [lytShowT(r.t), r.text, r.sub].join('\t').replace(/\t+$/, r.text ? '' : '\t'))).join('\n');
}
function lytFile(s, lang) { // the lyrics file's own lines (main or a track), as the file has them (no offset, no merged languages)
  if (lang) { const x = lyrxGet(s), t = x && x.tracks[lang]; const P = t ? lrcParse(t.text) : null; return P ? P.lines : []; }
  const P = lrcParse(LRCQ && !s.it ? LRCQ : (LYM.get(lyrKey(s)) || {}).text || ''); return P ? P.lines : [];
}
function lytOff(s, lang) { // the offset the lines are heard with (ms; +: later)
  if (lang) { const x = lyrxGet(s), t = x && x.tracks[lang]; return t ? +t.off || 0 : 0; }
  return LY.cur && !LY.cur.base && LY.key === lyrKey(s) ? +LY.cur.off || 0 : +(LYM.get(lyrKey(s)) || {}).off || 0;
}
const lytId = (s = song, lang = LYT.lang) => `${lyrKey(s)}|${lang}`;
function lytDraft(s = song, lang = LYT.lang) { // the draft for the song and the chosen lyrics (made afresh from the lyrics while it isn't changed here)
  const id = lytId(s, lang), d = LYD.get(id);
  if (d && !d.fresh) return d;
  const ls = lytFile(s, lang), nd = { text: ls.length ? lytText(ls.map(l => ({ t: l.t, text: l.text, sub: l.sub || '' }))) : '', fresh: true, ai: false };
  LYD.set(id, nd); return nd;
}
function lytSetText(text) { const d = lytDraft(); d.text = text; d.fresh = false; lytKeep(); }
function lytForget(s = song, lang = LYT.lang) { LYD.delete(lytId(s, lang)); lytKeep(); }
function lytCheck(rows) { // the timed rows must not go back in time (a line earlier than the one above it)
  let prev = -1;
  for (const r of rows) { if (r.t === null) continue; if (r.t < prev - 0.0005) throw new TlError(`${r.n ? tr('tl_line').replace('{n}', r.n) + ': ' : ''}${(r.text || lytShowT(r.t)).slice(0, 40)}: ${tr('lt_order')}`); prev = r.t; }
}
function lytApply(s = song, lang = LYT.lang, text = lytDraft(s).text) { // the timed lines into the song's lyrics; answers { applied, left }
  const rows = lytParse(text, s); lytCheck(rows);
  const timed = rows.filter(r => r.t !== null);
  if (!timed.some(r => r.text)) throw new TlError(tr('lt_none'));
  const txt = lyrExport(timed.map(r => ({ t: r.t, text: r.text, sub: r.sub })), 'lrc');
  if (lang) { const x = lyrxGet(s) || { tracks: {}, wanted: [] }; if (!x.tracks[lang]) throw new TlError(`no ${lang} lyrics`); x.tracks[lang].text = txt; lyrxSave(s, x); }
  else if (LRCQ && !s.it) LRCQ = txt;
  else { const k = lyrKey(s), v = { ...(LYM.get(k) || { name: s.name.replace(/\.[^.]+$/, '') + '.lrc', off: 0 }), text: txt }; LYM.set(k, v); if (!WE) DB.set(k, v).catch(() => {}); }
  if (s === song) lyrRebuild();
  return { applied: timed.length, left: rows.length - timed.length };
}
// tapping: works on rows parsed from the draft, and writes them back after every key
function lytRows() { return lytParse(lytDraft().text); }
function lytNow() { // the time a press stands for: the time heard, a little earlier (LYT.lead), on the grid, as the file's time
  let t = songT() - LYT.lead / 1000; if (LYT.snap !== 'none') t = phrSnapT(song, t, LYT.snap);
  return Math.max(0, t - lytOff(song, LYT.lang) / 1000);
}
function lytNext(rows, from) { const i = rows.findIndex((r, k) => k >= from && r.t === null); return i < 0 ? Math.min(from, rows.length) : i; } // (the first untimed line from there)
function lytStart() { if (!song) return; const rows = lytRows(); LYT.on = true; LYT.undo = []; LYT.last = -1; LYT.cur = lytNext(rows, 0); if (LYT.cur >= rows.length) LYT.cur = 0; LYT.msg = ''; }
function lytPress(t = lytNow()) { // the line at LYT.cur starts at t: the lines after it that now sit before t lose their times (to be tapped again)
  const rows = lytRows(); if (!rows.length || LYT.cur >= rows.length) return false;
  const i = LYT.cur, before = rows.map(r => r.t);
  for (let k = i - 1; k >= 0; k--) if (rows[k].t !== null) { if (t < rows[k].t) t = rows[k].t; break; } // (never before the line above)
  rows[i].t = t; for (let k = i + 1; k < rows.length; k++) if (rows[k].t !== null && rows[k].t < t) rows[k].t = null;
  LYT.undo.push({ cur: i, last: LYT.last, before }); if (LYT.undo.length > 500) LYT.undo.shift();
  LYT.last = i; LYT.cur = i + 1 < rows.length && rows[i + 1].t === null ? i + 1 : lytNext(rows, i + 1);
  lytSetText(lytText(rows)); return true;
}
function lytUndo() { const u = LYT.undo.pop(); if (!u) return false; const rows = lytRows(); if (rows.length !== u.before.length) return false;
  rows.forEach((r, k) => { r.t = u.before[k]; }); LYT.cur = u.cur; LYT.last = u.last; lytSetText(lytText(rows)); return true; }
function lytNudge(by) { // the last line pressed (or chosen) moved by seconds, kept between its neighbours
  const rows = lytRows(), i = LYT.last; if (!(i >= 0 && i < rows.length) || rows[i].t === null) return false;
  let lo = 0, hi = Infinity; for (let k = i - 1; k >= 0; k--) if (rows[k].t !== null) { lo = rows[k].t; break; } for (let k = i + 1; k < rows.length; k++) if (rows[k].t !== null) { hi = rows[k].t; break; }
  rows[i].t = Math.round(Math.min(hi, Math.max(lo, rows[i].t + by)) * 1000) / 1000; lytSetText(lytText(rows)); return true;
}
function lytMove(dir) { const n = lytRows().length; if (!n) return; LYT.cur = Math.max(0, Math.min(n - 1, LYT.cur + dir)); LYT.last = LYT.cur; }
function lytHear() { const rows = lytRows(), i = LYT.last >= 0 ? LYT.last : LYT.cur, r = rows[i]; const t = r && r.t !== null ? r.t + lytOff(song, LYT.lang) / 1000 : songT(); seekTo(Math.max(0, t - 2)); if (!playing) play(); }
function lytSay() { // the two lines under the buttons: what comes next and what was pressed last
  const rows = lytRows(), r = rows[LYT.cur], l = rows[LYT.last], cut = x => x.length > 48 ? x.slice(0, 47) + '…' : x;
  return [r && LYT.cur >= 0 ? tr('lt_next').replace('{line}', cut(r.text || '—')) : rows.every(x => x.t !== null) ? tr('lt_done') : '',
    l && l.t !== null ? tr('lt_last').replace('{line}', cut(l.text || '—')).replace('{time}', lytShowT(l.t)) : ''].filter(Boolean);
}
function lytKey(e) { // a key while tapping (the text box is read-only then); true: used
  const k = e.key;
  if (k === 'Enter') { if (!e.repeat) lytPress(); }
  else if (k === 'Backspace') lytUndo();
  else if (k === ' ') { if (!e.repeat) togglePlay(); }
  else if (k === 'ArrowLeft' || k === 'ArrowRight') seek(k === 'ArrowLeft' ? -2 : 2);
  else if (k === 'ArrowUp' || k === 'ArrowDown') lytMove(k === 'ArrowUp' ? -1 : 1);
  else if (k === ',' || k === '.' || k === '<' || k === '>') lytNudge((k === ',' || k === '<' ? -1 : 1) * (e.shiftKey ? 0.01 : 0.05));
  else if (k === 'r' || k === 'R') lytHear();
  else if (k === 'Escape') LYT.on = false;
  else return false;
  return true;
}
// the tab in the timeline window (78-timeline-panel.js calls lytBuild when the tab is "lyrics")
function lytBuild() {
  const esc = x => String(x).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  if (!song) return `<small>${tr('tl_nosong')}</small>`;
  if (lyrxGet(song) === undefined) { const s0 = song; lyrxLoad(s0).then(() => { if (song === s0 && TLP.tab === 'lyrics' && tlPanelEl && !tlPanelEl.hidden) tlpBuild(); }); } // (the language tracks, once)
  const x = lyrxGet(song), langs = Object.keys((x && x.tracks) || {}); if (LYT.lang && !langs.includes(LYT.lang)) LYT.lang = '';
  const D = lytDraft(), rows = (() => { try { return lytParse(D.text); } catch (_) { return null; } })();
  const opts = (id, list, val) => `<select id="${id}">${list.map(([v, l]) => `<option value="${v}"${String(v) === String(val) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  return `<div class="bar"><span>${tr('lt_track')}</span>${opts('lytL', [['', tr('lt_main')], ...langs.map(l => [l, l])], LYT.lang)}`
    + `<span>${tr('lt_snap')}</span>${opts('lytS', ['none', 'step', 'beat'].map(v => [v, tr('lt_snap_' + v)]), LYT.snap)}`
    + `<span>${tr('lt_lead')}</span>${opts('lytE', [0, 50, 100, 150].map(v => [v, v + ' ms']), LYT.lead)}`
    + `<span class="sp"></span><button id="lytO"${LYT.on ? ' class="on"' : ''}>${tr(LYT.on ? 'lt_tapoff' : 'lt_tap')}</button></div>`
    + `<textarea id="tlpT" rows="12" spellcheck="false" wrap="off"${LYT.on ? ' readonly class="tap"' : ''} placeholder="${esc(tr('lt_empty'))}">${esc(D.text)}</textarea>`
    + (LYT.on ? `<div class="bar"><button id="lytP">${tr('lt_press')}</button><button id="lytU">${tr('lt_undo')}</button><button id="lytB">${tr('lt_early')}</button><button id="lytF">${tr('lt_late')}</button><small id="tlpH"></small></div>`
      + `<div class="lyt">${lytSay().map(l => `<div>${esc(l)}</div>`).join('')}</div>`
      : `<div class="bar"><button id="tlpA">${tr('tl_apply')}</button><button id="tlpC">${tr('tl_copy')}</button><button id="tlpR">${tr('tl_reload')}</button>${opts('lytX', ['lrc', 'srt', 'ass'].map(v => [v, '.' + v]), 'lrc')}<button id="lytD">${tr('lt_save')}</button><small id="tlpH"></small>`
      + `${D.fresh ? '' : `<small class="stale">${tr('tl_stale')}</small>`}</div>`)
    + `<small>${esc(LYT.msg || (D.ai && !D.fresh && rows && rows.some(r => r.t === null) ? tr('lt_draft').replace('{n}', rows.filter(r => r.t === null).length) : tr('lt_hint')))}</small>`;
}
function lytWire(q, rebuild) { // the tab's buttons and keys (q: the window's querySelector; rebuild: draw the window again)
  const $ = id => q('#' + id), on = (id, ev, f) => { const el = $(id); if (el) el.addEventListener(ev, f); }, esc = x => String(x).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const ta = $('tlpT'), sel = () => { if (!ta || !LYT.on || typeof ta.value !== 'string') return; const ls = ta.value.split('\n'); let a = 0; // (the line to press, selected and scrolled to)
    for (let k = 0; k < LYT.cur + 1 && k < ls.length; k++) a += ls[k].length + 1; const b = a + (ls[LYT.cur + 1] || '').length; ta.focus(); ta.setSelectionRange(a, b);
    const lh = ta.scrollHeight / Math.max(1, ls.length); ta.scrollTop = Math.max(0, (LYT.cur + 1 - 3) * lh); };
  on('lytL', 'change', e => { Object.assign(LYT, { lang: e.target.value, on: false, msg: '', cur: 0, last: -1, undo: [] }); rebuild(); });
  on('lytS', 'change', e => { LYT.snap = e.target.value; lytKeep(); });
  on('lytE', 'change', e => { LYT.lead = +e.target.value; lytKeep(); });
  on('lytO', 'click', () => { if (LYT.on) LYT.on = false; else { try { lytParse(lytDraft().text); lytStart(); } catch (err) { LYT.msg = String(err.message || err); } } rebuild(); });
  if (LYT.on) { // (each press redraws the text and the two lines in place, so the text keeps its scroll)
    const upd = () => { if (!LYT.on) { rebuild(); return; } if (ta) ta.value = lytDraft().text; sel(); const box = q('.lyt'); if (box) box.innerHTML = lytSay().map(l => `<div>${esc(l)}</div>`).join(''); };
    const act = f => () => { f(); upd(); };
    on('lytP', 'click', act(() => lytPress())); on('lytU', 'click', act(lytUndo)); on('lytB', 'click', act(() => lytNudge(-0.05))); on('lytF', 'click', act(() => lytNudge(0.05)));
    on('tlpT', 'keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (lytKey(e)) { e.preventDefault(); e.stopPropagation(); upd(); } });
    sel(); return;
  }
  on('tlpT', 'input', e => { const was = lytDraft().fresh; lytSetText(e.target.value); if (was) { const n = $('tlpH'); if (n) n.insertAdjacentHTML('afterend', `<small class="stale">${tr('tl_stale')}</small>`); } });
  on('tlpA', 'click', () => { try { const r = lytApply(); LYT.msg = [tr('lt_applied').replace('{n}', r.applied), r.left ? tr('lt_left').replace('{n}', r.left) : ''].filter(Boolean).join(' · ');
    if (!r.left) lytForget(); } catch (err) { LYT.msg = String(err.message || err); } rebuild(); });
  on('tlpR', 'click', () => { lytForget(); LYT.msg = ''; rebuild(); });
  on('tlpC', 'click', () => { const txt = ta.value, done = () => { LYT.msg = tr('tl_copied'); rebuild(); };
    const old = () => { ta.focus(); ta.select(); try { document.execCommand('copy'); done(); } catch (_) {} };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, old); else old(); });
  on('lytD', 'click', () => { try { const fmt = $('lytX').value, rows = lytParse(lytDraft().text).filter(r => r.t !== null); if (!rows.some(r => r.text)) throw new TlError(tr('lt_none'));
    saveBlob(new Blob([lyrExport(rows, fmt, song.dur)], { type: 'text/plain' }), `${song.name.replace(/\.[^.]+$/, '')}${LYT.lang ? '.' + LYT.lang : ''}.${fmt}`); } catch (err) { LYT.msg = String(err.message || err); rebuild(); } });
}

if (!WE) Object.assign(window.lyraBridge, {
  // lyrics waiting to be timed by a person: text (one line per lyric line; times may be there already, as .lrc or "m:ss<Tab>words"), lang
  // ('' / main: the main lyrics, or a language track the song has); the timeline window opens on its lyrics tab (open: false: it doesn't)
  async lyricsDraft(a = {}) {
    if (!song) throw new Error('No song is open.');
    await lyrxLoad(song); const lang = a.lang && a.lang !== 'main' ? langTag(a.lang) : '', x = lyrxGet(song);
    if (lang && !(x && x.tracks[lang])) throw new Error(`This song has no ${lang} lyrics yet: add the track with lyra_lyrics_import first (a .lrc with the times), or give the draft as the main lyrics.`);
    const raw = String(a.text || '').replace(/\r\n?/g, '\n'), body = raw.split('\n').map(l => l.replace(/\s+$/, '')).filter(l => l.trim()).join('\n');
    if (!body) throw new Error('The draft has no line.');
    const rows = lytParse(body); Object.assign(LYT, { lang, on: false, msg: '', cur: 0, last: -1, undo: [] });
    LYD.set(lytId(song, lang), { text: lytText(rows), fresh: false, ai: true }); lytKeep();
    if (a.open !== false && tlPanelEl) { TLP.tab = 'lyrics'; try { localStorage.setItem('lyra.tlp', JSON.stringify(TLP)); } catch (_) {} tlPanelEl.hidden = false; tlpBuild(); }
    return { draft: { lang: lang || 'main', lines: rows.length, timed: rows.filter(r => r.t !== null).length }, how: 'The player\'s timeline window (K) is open on its lyrics tab: the person presses "tap the times" and Enter as each line starts, then "apply".' };
  } });
