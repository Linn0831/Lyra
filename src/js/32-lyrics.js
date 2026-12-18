// ---------- synced lyrics (round 8): an .lrc file ([mm:ss.xx] text, one or more times per line) shown in time with the song,
// under the logo or at the top, in the view and (as chosen) in a video export. A file goes to the song of the same name (dropped
// with it, or in the playlist), else, when it is the only one, to the song playing; CHOOSE .LRC in P sets it for the song
// playing whatever its name. Kept in this browser (IndexedDB) under the song's name and size, with its timing; nothing is
// uploaded, nothing goes in the repo. Lines sharing a time: the first shows large, the rest (a translation) small under it.
// Enhanced word times <mm:ss.xx> are dropped (lines only). Encodings: UTF-8 / UTF-16 (with or without BOM), else the likeliest of
// GB18030, Big5, Shift_JIS, EUC-KR and Windows-1252 by the characters they make. The wallpaper shows no lyrics ----------
const LY = { cur: null, key: '', msg: '' }; // cur: { lines: [{ t, text, sub }], meta, name, off (ms; +: later) }
const LYM = new Map(); // key -> the stored record, this session (no wait on the database when a song comes up)
let LRCQ = null; // ?lrc=: the lyrics for the ?src= song (renders)
function lrcParse(text) { // -> { lines, meta } or null (no timed line)
  const meta = {}, raw = [];
  for (const ln of String(text).replace(/^﻿/, '').split(/\r\n|\n|\r/)) {
    let rest = ln.trim(), times = [], m;
    while ((m = /^\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/.exec(rest))) { times.push(+m[1] * 60 + parseFloat(m[2].replace(':', '.'))); rest = rest.slice(m[0].length).trim(); }
    if (!times.length) { if ((m = /^\[(ti|ar|al|offset):(.*)\]$/i.exec(rest))) meta[m[1].toLowerCase()] = m[2].trim(); continue; }
    rest = rest.replace(/<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g, '').replace(/\s+/g, ' ').trim();
    for (const t of times) raw.push({ t, text: rest, i: raw.length });
  }
  if (!raw.length) return null;
  raw.sort((a, b) => a.t - b.t || a.i - b.i);
  const sh = (parseFloat(meta.offset) || 0) / 1000, lines = []; // [offset:+ms]: the lyrics come earlier
  for (const r of raw) {
    const L = lines[lines.length - 1];
    if (L && Math.abs(L.t - (r.t - sh)) < 0.002 && r.text) { if (!L.text) L.text = r.text; else L.sub = L.sub ? `${L.sub} / ${r.text}` : r.text; continue; }
    lines.push({ t: Math.max(0, r.t - sh), text: r.text, sub: '' });
  }
  return lines.some(l => l.text) ? { lines, meta } : null;
}
function lrcText(b) { // the file's bytes -> its text
  if (b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF) return new TextDecoder('utf-8').decode(b.subarray(3));
  if (b[0] === 0xFF && b[1] === 0xFE) return new TextDecoder('utf-16le').decode(b.subarray(2));
  if (b[0] === 0xFE && b[1] === 0xFF) return new TextDecoder('utf-16be').decode(b.subarray(2));
  let z0 = 0, z1 = 0; for (let i = 0; i < Math.min(b.length, 400); i++) if (!b[i]) { if (i & 1) z1++; else z0++; }
  if (z1 > 20 && z1 > 4 * z0) return new TextDecoder('utf-16le').decode(b);
  if (z0 > 20 && z0 > 4 * z1) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { /* not UTF-8 */ }
  // the likeliest legacy encoding: common characters made, minus undecodable ones (ties: the interface's language first)
  const HAN = '的一是不了人我在有他这中大来上国个到说们为子和你地出道也时年得就那要下以生会自着去之过家学对可她里后小么心多天而能好都然没日于起还发成事只作当想看文无开手十用主行方又如前所本见经头面公同三已老从动两长知民样现分将外但身些与高意进把法此实回二理美点月明其种声全工己话儿者向情部正名定女问力机给等几很最间新什打便位因重被走电四第门相次东海口使西再平真听世气信少关并内加化由却代山五太水万眼体别处总才场书比住笑通目报立马命活难神数安原车白应路期叫死常提感金更反合放做或光王果亲及今京务各至清物台象记边共风干接它许八特觉望直林远题南度色字请交爱让认算百吃义怎元术结六功思非流每青管连跟带花快条变言往展该传近留红决周保达办运半候七必城父强步完深即求轻告江语英满式息写呢识极令黄德收脸钱倒未持取设始双越史千片容像找友孩站广改形早房音火际则首单影失拿网香似专石若兵弟谁校读飞观争包落视喜离虽坐集宝谈拉黑且随格尽讲布微怕母调根曾准团终乐切级精哪冷這個們來說為時會國過對後麼與還發開學當進現經動長種點從見樣實體間問聽話覺讓氣電愛夢淚風雨雲淚愛戀聲誰歲離遠夜燈歌唱飛綠願望隨';
  const HANS = new Set(HAN), score = (d, enc) => {
    let s = 0, bad = 0;
    for (let i = 0; i < d.length; i++) { const c = d.charCodeAt(i), ch = d[i];
      if (c === 0xFFFD) bad++;
      else if (enc === 'windows-1252') { if (c >= 0xC0 && c <= 0xFF && (/[A-Za-z]/.test(d[i - 1] || '') || /[A-Za-z]/.test(d[i + 1] || ''))) s += 2; }
      else if (c >= 0x3040 && c <= 0x30FF) s += enc === 'shift_jis' ? 2 : 0; // kana (full width)
      else if (c >= 0xAC00 && c <= 0xD7A3) s += enc === 'euc-kr' && '이의는을를에가고다하서지로한기도요나사리내어게아그해우수있없말대일보자것너난날사랑내게우리모든시간'.includes(ch) ? 3 : 0;
      else if (HANS.has(ch)) s += 1; }
    return s - 5 * bad;
  };
  const pref = { 'zh-Hant': 'big5', ja: 'shift_jis', ko: 'euc-kr' }[LANG] || 'gb18030';
  let best = null, bs = -Infinity;
  for (const enc of [pref, 'gb18030', 'big5', 'shift_jis', 'euc-kr', 'windows-1252']) {
    let d; try { d = new TextDecoder(enc).decode(b); } catch (e) { continue; }
    const s = score(d, enc); if (s > bs) { bs = s; best = d; }
  }
  return best === null ? new TextDecoder('utf-8').decode(b) : best;
}
const lyrKey = s => `lrc:${s.name}|${s.size}`;
function lyrMake(v) { const P = v && v.text ? lrcParse(v.text) : null; return P ? { lines: P.lines, meta: P.meta, name: v.name || '', off: +v.off || 0 } : null; }
function lyrFor(s) { // the song's lyrics (kept under its name and size)
  LY.cur = null; LY.key = s ? lyrKey(s) : ''; if (!s || WE) { lyrUi(); return; }
  const key = LY.key, take = v => { if (LY.key !== key || song !== s) return; LY.cur = lyrMake(v); lyrUi();
    lyrxLoad(s).then(() => { if (LY.key === key && song === s) { lyrMerge(s); lyrUi(); } }); }; // (and its language tracks: 73-lyrics-lang.js)
  if (LRCQ && !s.it) { take({ text: LRCQ, name: 'lrc', off: parseFloat(q.get('loff')) * 1000 || 0 }); return; } // (?lrc= with ?src=; loff: seconds)
  if (LYM.has(key)) { take(LYM.get(key)); return; }
  DB.get(key).then(v => { LYM.set(key, v || null); take(v); }).catch(() => {});
}
function lyrUi() { if (!panelEl.hidden && panelEl.firstChild) panelSync(); if (!lpanelEl.hidden) plSync(); }
async function lyrTake(lrcs, au = []) { // .lrc files -> their songs
  const base = n => stripExt(n).toLowerCase().trim(), msgs = [];
  for (const e of lrcs) {
    if (lyrNameLang(e.file.name).lang) { const m = await lyrTakeLang(e, lyrNameLang(e.file.name).lang, au); if (m) msgs.push(m); continue; } // (name.ja.lrc: a language track)
    let text = ''; try { text = subsToLrc(lrcText(new Uint8Array(await e.file.arrayBuffer())), e.file.name); } catch (err) { /* unreadable */ }
    const P = lrcParse(text); if (!P) { msgs.push(tr('ly_bad').replace('{name}', e.file.name)); continue; }
    const b = base(e.file.name), a = au.find(x => base(x.file.name) === b), it = !a && PL.items.find(x => base(x.name) === b);
    let key = a ? `lrc:${a.file.name}|${a.file.size}` : it ? `lrc:${it.name}|${it.size}` : '';
    if (!key && song && (lrcs.length === 1 || (P.meta.ti && NOW && P.meta.ti.toLowerCase() === NOW.title.toLowerCase()))) key = lyrKey(song);
    if (!key) { msgs.push(song ? tr('ly_nomatch').replace('{name}', e.file.name) : tr('ly_nosong')); continue; }
    lyrStore(key, { text, name: e.file.name, off: 0 });
  }
  LY.msg = msgs.join(' · '); if (msgs.length) note(() => [tr('s_lyr'), LY.msg]);
  lyrUi();
}
function lyrStore(key, v) { // keep a song's lyrics (v null: remove them)
  LYM.set(key, v); if (v) DB.set(key, v).catch(() => {}); else DB.del(key).catch(() => {});
  if (song && key === lyrKey(song)) lyrFor(song);
}
let lyrSaveT = 0;
function lyrOffset(ms) { // the timing of the song playing's lyrics (kept with them)
  if (!LY.cur || !song) return; LY.cur.off = ms; const key = lyrKey(song), v = LYM.get(key);
  if (v) { v.off = ms; clearTimeout(lyrSaveT); lyrSaveT = setTimeout(() => DB.set(key, v).catch(() => {}), 300); }
}
const LYSZ = { s: 36, m: 46, l: 58 };
function lyrFont(px, str) { // the face for the line's script (as the interface's, by what the line holds)
  const sc = /[가-힣ᄀ-ᇿ]/.test(str) ? 'ko' : /[぀-ヿ]/.test(str) ? 'ja' : /[฀-๿]/.test(str) ? 'th'
    : /[㐀-鿿]/.test(str) ? (LANG === 'zh-Hant' || LANG === 'ja' || LANG === 'ko' ? LANG : 'zh-Hans') : '';
  return lookFont(px, sc) || `${px}px ${UIFONT[sc] || UIFONT[LANG] || MONO}`; // (a look's own face: 74-look.js)
}
function lyrFit(str, px, maxW) { // the line's font size and text so it fits maxW (shrunk to 0.7, then cut with …)
  ctx.font = lyrFont(px, str); let w = ctx.measureText(str).width;
  if (w <= maxW) return [px, str, w];
  const p2 = Math.max(Math.round(px * 0.7), Math.floor(px * maxW / w)); ctx.font = lyrFont(p2, str); w = ctx.measureText(str).width;
  let s = str; while (w > maxW && s.length > 1) { s = s.slice(0, -1).replace(/[\s,.;:!?，。、；：！？]+$/, ''); w = ctx.measureText(s + '…').width; }
  return [p2, s === str ? s : s + '…', w];
}
function lyrBlock() { // where the lyrics end at the bottom (lpos low), and whether the next line's preview fits: the beat bar moves down to clear them (one row: it stays at 1206, as before)
  const L = LY.cur, px = LYSZ[opt.lsize] || 46, ps = Math.round(px * opt.lscale / 100), on = !!(L && L.lines && L.lines.length && opt.lyr && opt.lpos !== 'top' && !WE);
  const k = on ? `${opt.lshow}|${opt.lorder}|${opt.lsize}|${opt.lscale}|${L.lines.length}|${(L.langs || []).join()}` : '';
  if (on && L.blk && L.blk.k === k) return L.blk;
  let n = 0; if (on) for (const l of L.lines) { n = Math.max(n, lyrRows(l).length); if (n >= +opt.lshow) break; }
  const y0 = 1120 + px * 0.5, yS = y0 + px * 0.72, last = n > 1 ? yS + 6 + (n - 2) * ps * 1.25 : y0, prev = n > 1 ? last + ps * 1.25 : yS + 6;
  let preview = true, bottom = prev + ps * 0.3; if (bottom + 40 > 1340) { preview = n < 2; bottom = (preview ? prev : last) + (n > 1 || preview ? ps : px) * 0.3; }
  const b = { k, n, preview, barY: on && n > 1 ? Math.min(1340, Math.max(1206, Math.round(bottom + 40))) : 1206 }; if (on) L.blk = b; return b;
}
function lyrLayer() { // the lyrics, from the song's time (so a video export draws them frame-exact)
  const L = LY.cur, tt = songT() - L.off / 1000, ls = L.lines;
  let i = -1, lo = 0, hi = ls.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (ls[m].t <= tt) { i = m; lo = m + 1; } else hi = m - 1; }
  const px = LYSZ[opt.lsize] || 46, top = opt.lpos === 'top', maxW = narrow() ? 2 * XHALF - 120 : top ? 1120 : 1600, cx = W / 2; // (at the top: clear of the loudness readout)
  const y0 = top ? 214 + px * 0.5 : 1120 + px * 0.5, yS = y0 + px * 0.72, RISE = 0.22;
  const age = i >= 0 ? tt - ls[i].t : 0, e = Math.min(1, age / RISE), ease = 1 - (1 - e) * (1 - e);
  const kick = F ? Math.min(1, F.kick) : 0;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  const shade = i >= 0 ? 1 : ls.length ? Math.min(1, Math.max(0, 1 - (ls[0].t - tt) / 2)) : 0;
  if (!top && shade > 0.01) { // a soft shade of the background behind the block, so the lines read over the ring's lowest bars
    const B = lyrBlock(), ps0 = Math.round(px * opt.lscale / 100), yT = y0 - px * 0.9;
    const yB = (B.n > 1 ? yS + 6 + (B.n - 2) * ps0 * 1.25 : y0) + (B.preview ? ps0 * 1.25 : 0) + ps0 * 0.4, ry = (yB - yT) / 2 + 36;
    ctx.save(); ctx.translate(cx, (yT + yB) / 2); ctx.scale(760 / ry, 1); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, ry);
    g.addColorStop(0, T.bg + 'B8'); g.addColorStop(0.6, T.bg + '80'); g.addColorStop(1, T.bg + '00');
    ctx.globalAlpha = shade; ctx.fillStyle = g; ctx.fillRect(-ry, -ry, 2 * ry, 2 * ry); ctx.restore();
  }
  const line = (str, size, y, alpha, col, split) => { // a line: the background's colour round it (it reads over the particles), the RGB split on kicks
    if (!str || alpha <= 0.01) return 0;
    const [p, s, w] = lyrFit(str, size, maxW); ctx.font = lyrFont(p, s); ctx.globalAlpha = alpha;
    ctx.strokeStyle = T.bg; ctx.lineWidth = Math.max(4, p * 0.16); ctx.strokeText(s, cx, y);
    if (split > 0.5) { ctx.globalAlpha = alpha * 0.8; ctx.fillStyle = A.cyan; ctx.fillText(s, cx - split, y); ctx.fillStyle = A.magenta; ctx.fillText(s, cx + split, y); ctx.globalAlpha = alpha; }
    ctx.fillStyle = col; ctx.fillText(s, cx, y); return w;
  };
  const pr0 = i >= 1 ? lyrRows(ls[i - 1]) : [];
  if (pr0.length && e < 1) { // the line before, leaving upwards
    line(pr0[0], px, y0 - ease * px * 0.35, 1 - ease, T.fg, 0); line(pr0[1], Math.round(px * opt.lscale / 100), yS - ease * px * 0.35, (1 - ease) * 0.8, T.faint + '0.85)', 0);
  }
  const cur = i >= 0 ? ls[i] : null, rise = (1 - ease) * px * 0.3, rows = lyrRows(cur), ps = Math.round(px * opt.lscale / 100);
  if (rows.length) {
    const w = line(rows[0], px, y0 + rise, ease, T.fg, 4 * kick);
    const end = i + 1 < ls.length ? ls[i + 1].t : song.dur, pr = Math.min(1, Math.max(0, age / Math.max(0.1, end - cur.t)));
    const xl = cx - w / 2, yl = y0 + rise + px * 0.2; // the line's progress: a magenta hairline, a cyan lozenge at its head
    ctx.globalAlpha = ease * 0.9; ctx.fillStyle = A.magenta; ctx.fillRect(xl, yl, w * pr, 2);
    ctx.fillStyle = A.cyan; ctx.translate(xl + w * pr, yl + 1); ctx.rotate(D45); ctx.fillRect(-3.5, -3.5, 7, 7); ctx.setTransform(VS, 0, 0, VS, VOX, VOY);
    for (let j = 1; j < rows.length; j++) line(rows[j], ps, yS + rise + 6 + (j - 1) * ps * 1.25, ease * 0.85, top || light ? T.fg : '#C9C9DA', 0); // (the other rows: the file's own lines at the same time, the language tracks)
  }
  const nx = ls.slice(i + 1).find(l => lyrRows(l).length); // what comes next: its first row, dimmed, under the current line's rows
  const yN = rows.length > 1 ? yS + rise + 6 + (rows.length - 1) * ps * 1.25 : yS + 6;
  if (nx && nx.t - tt < 12 && (top || lyrBlock().preview)) line(lyrRows(nx)[0], ps, yN, (rows.length > 1 ? 0.32 : 0.45) * Math.min(1, (12 - (nx.t - tt)) / 2), T.faint + '1)', 0);
  ctx.restore();
}

