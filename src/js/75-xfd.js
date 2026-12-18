// ---------- XFD (a cross-fade demo: the preview of an album or a set, as the doujin scene makes them): parts of several of the
// playlist's songs, each fading into the next over a few bars with the playlist crossfade's equal-power curves, made into one MP4 by
// the video export (its size, shape, frame rate and quality). The picture follows each song (its analysis, cover, title, lyrics) and
// switches halfway through each fade, as the player's own crossfade does. A part without its times is the song's loudest stretch of
// `bars` bars (its hook, most often), from a downbeat. For now through the bridge (B.xfd; MCP lyra_xfd); the panel may follow ----------
const XFD_MAX = 16; // parts at most (each song is decoded and analysed in memory for the export)
function xfdHook(s, bars = 8) { // the song's loudest `bars` bars, from a downbeat -> [from, to] in seconds
  const m = s.map, en = s.f.en, nb = Math.floor(barOfT(s.dur, m)), n = Math.max(1, Math.min(bars, nb));
  let best = -1, bk = 0;
  for (let k = 0; k + n <= nb; k++) {
    const a = Math.max(0, Math.floor(barStart(k, m) / HOP)), b = Math.min(en.length, Math.floor(barStart(k + n, m) / HOP));
    let acc = 0; for (let i = a; i < b; i++) acc += en[i];
    const v = acc / Math.max(1, b - a); if (v > best) { best = v; bk = k; }
  }
  return nb < 1 ? [0, s.dur] : [Math.max(0, barStart(bk, m)), Math.min(s.dur, barStart(bk + n, m))];
}
const xfdBar = (s, tt) => { const m = s.map, k = Math.round(barOfT(tt, m)); return Math.max(0.1, barStart(k, m) - barStart(k - 1, m)); }; // a bar's length near tt
// parts [{ s, from, to }] -> the medley: each part's place in it (at), its fade into the next (fade, seconds: fadeBars of its song's bars
// at its end, never more than a third of either part), the fade-in at the start and the fade-out at the end, and the length (dur)
function xfdPlan(parts, fadeBars = 2) {
  const P = parts.map(p => ({ ...p, len: Math.max(0.5, p.to - p.from) }));
  P.forEach((p, i) => { p.fade = i < P.length - 1 ? Math.min(fadeBars * xfdBar(p.s, p.to), p.len / 3, P[i + 1].len / 3) : 0; });
  let T = 0; for (const p of P) { p.at = T; T += p.len - p.fade; }
  const last = P[P.length - 1], dur = last.at + last.len;
  return { parts: P, dur, fadeIn: Math.min(0.3, P[0].len / 3), fadeOut: Math.min(fadeBars * xfdBar(last.s, last.to), last.len / 3) };
}
function xfdMix(plan, sr) { // the medley's sound: each part's samples under its gains, summed -> [left, right]
  const N = Math.round(plan.dur * sr), L = new Float32Array(N), R = new Float32Array(N), Q = Math.PI / 2, P = plan.parts;
  P.forEach((p, i) => {
    const fin = i ? P[i - 1].fade : plan.fadeIn, fout = i < P.length - 1 ? p.fade : plan.fadeOut, i0 = Math.round(p.at * sr), s0 = Math.round(p.from * sr), n = Math.round(p.len * sr);
    const cL = p.s.chL, cR = p.s.chR;
    for (let j = 0; j < n && i0 + j < N; j++) {
      const u = j / sr; let g = 1;
      if (fin > 0 && u < fin) g *= Math.sin(Q * u / fin);
      if (fout > 0 && u > p.len - fout) g *= Math.cos(Q * Math.min(1, (u - p.len + fout) / fout));
      L[i0 + j] += g * (cL[s0 + j] || 0); R[i0 + j] += g * (cR[s0 + j] || 0);
    }
  });
  return [L, R];
}
function xfdUse(s) { // the song the picture shows (without the playlist, the history or the panels knowing)
  if (song === s) return;
  song = s; const tg = s.tg;
  NOW = { title: tg && tg.title || stripExt(s.name), artist: tg && tg.artist || '', album: tg && tg.album || '', cover: s.cover };
  lyrFor(s); if (LY.key === lyrKey(s)) lyrMerge(s); // (warmed before: so the lyrics and their languages are there at once)
}
// the plan as the video export takes it: at(T) shows the part playing at medley time T (the next one from the middle of their fade) and
// gives its song time; done() puts the player's own song back
function xfdTimeline(plan, name) {
  const keep = { s: song, NOW }, P = plan.parts;
  return { ...plan, name, L: null, R: null,
    at(T) { let i = 0; while (i < P.length - 1 && T >= P[i + 1].at + P[i].fade / 2) i++;
      const p = P[i]; xfdUse(p.s); return Math.min(p.s.dur, Math.max(0, p.from + T - p.at)); },
    done() { song = keep.s; NOW = keep.NOW; lyrFor(song); } };
}
// where a part starts: a bar of the song's beat clock (17: bar 17's downbeat; 17.1.1: bar.beat.sixteenth) or a time (1:23.4, or 83.4
// seconds), as the timeline writes places -> seconds
function xfdPlace(x, s) {
  const v = String(x).trim();
  return songTime(/^\d+$/.test(v) ? `${v}.1.1` : /^\d+(\.\d+)?$/.test(v) ? +v : v, s);
}
// the bridge: o.parts [{ index (the playlist's, from 1) | name, from, to (seconds; or none: the loudest `bars` bars, default 8), or at
// (a place as xfdPlace reads it: the part is `bars` bars from there) }], o.fade_bars (default 2); the video's o.size, o.shape, o.fps,
// o.quality, o.audio and o.lyrics as B.video takes them. The bridge's XFD is made in memory (B.videoPart reads it); the panel's (mem
// false) is saved as the video export saves (a file dialog, or a download)
const brXfd = o => xfdMake(o, true);
async function xfdMake(o = {}, mem = true) {
  if (!song) throw new Error('no song is open');
  if (xRun || XD.busy) throw new Error('the page is busy with an export');
  XD.busy = true; XD.stop = false; panelXSync();
  try { return await xfdRun(o, mem); } finally { XD.busy = false; XD.stop = false; panelXSync(); }
}
async function xfdRun(o, mem) {
  const want = Array.isArray(o.parts) ? o.parts : [];
  if (want.length < 2) throw new Error('an XFD needs two parts or more');
  if (want.length > XFD_MAX) throw new Error(`an XFD takes ${XFD_MAX} parts at most`);
  const find = w => Number.isInteger(w.index) ? PL.items[w.index - 1] : PL.items.find(x => x.name === w.name) || PL.items.find(x => stripExt(x.name).toLowerCase() === stripExt(String(w.name || '')).toLowerCase());
  const items = want.map((w, k) => { // (null: the song open now, when it is not in the playlist)
    const it = find(w); if (it) return it;
    if (w.name && stripExt(w.name).toLowerCase() === stripExt(song.name).toLowerCase()) return null;
    throw new Error(`part ${k + 1}: no song ${w.name ? `"${w.name}"` : `#${w.index}`} in the playlist`);
  });
  if (playing) pause();
  const got = new Map(), parts = [];
  for (let k = 0; k < want.length; k++) { // each song once, decoded and analysed (the one open already is)
    if (XD.stop) throw new DOMException('cancelled', 'AbortError');
    const it = items[k], key = it ? it.id : '';
    let s = got.get(key);
    if (!s) {
      if (!it || song.it === it) s = song;
      else {
        xMsg(tr('xfd_prep').replace('{i}', k + 1).replace('{n}', want.length).replace('{name}', it.name));
        if (!plHas(it) && !(await plReopen(it, false))) throw new Error(`part ${k + 1}: the file of ${it.name} is not open in this page`);
        const p = await prepSong(() => it.file.arrayBuffer(), it.name, it, null); if (!p) throw new Error(`part ${k + 1}: ${it.name} could not be read`); s = p.s;
      }
      got.set(key, s);
      const lk = lyrKey(s); if (!LYM.has(lk)) LYM.set(lk, await DB.get(lk).catch(() => null) || null); await lyrxLoad(s); // (its lyrics, ready for the switch)
    }
    const w = want[k], bars = Math.max(1, Math.min(64, Math.round(+w.bars || 8)));
    let from = Number.isFinite(+w.from) && w.from !== null && w.from !== undefined ? +w.from : null, to = Number.isFinite(+w.to) && w.to !== null && w.to !== undefined ? +w.to : null;
    if (from === null && w.at !== undefined && w.at !== null && String(w.at).trim() !== '') {
      try { from = xfdPlace(w.at, s); } catch (e) { throw new Error(`part ${k + 1}: ${e.message}`); }
      if (!(from >= 0 && from < s.dur)) throw new Error(`part ${k + 1}: ${w.at} is outside ${it ? it.name : s.name} (${fmt2(s.dur)})`);
      if (to === null) { const b0 = Math.round(barOfT(from, s.map)); to = Math.min(s.dur, from + barStart(b0 + bars, s.map) - barStart(b0, s.map)); }
    }
    if (from === null && to === null) [from, to] = xfdHook(s, bars);
    else if (to === null) to = Math.min(s.dur, barStart(Math.round(barOfT(from, s.map)) + bars, s.map));
    else if (from === null) from = Math.max(0, barStart(Math.round(barOfT(to, s.map)) - bars, s.map));
    from = Math.min(s.dur, Math.max(0, from)); to = Math.min(s.dur, Math.max(from + 0.5, to));
    parts.push({ s, from, to });
  }
  const plan = xfdPlan(parts, Math.max(0, Math.min(16, +o.fade_bars >= 0 && o.fade_bars !== null && o.fade_bars !== undefined ? +o.fade_bars : 2)));
  const sr = song.sr; [plan.L, plan.R] = xfdMix(plan, sr);
  const keep = { ...xo }, pick = Object.getOwnPropertyDescriptor(window, 'showSaveFilePicker');
  if (XRES[o.size]) xo.res = String(o.size); xo.shape = XSHAPES.includes(o.shape) ? o.shape : 'wide'; if (['30', '60'].includes(String(o.fps))) xo.fps = String(o.fps);
  if (['0', '1', '2', '3'].includes(String(o.quality))) xo.q = String(o.quality); if (['auto', 'aac', 'opus'].includes(o.audio)) xo.audio = o.audio; if (['on', 'off'].includes(o.lyrics)) xo.lyr = o.lyrics;
  const mb = xBitrate(xo) * plan.dur / 8 / 1048576, tl = xfdTimeline(plan, `${stripExt(parts[0].s.name).replace(/[\\/:*?"<>|]+/g, '_')}_XFD_${xo.res}p${xo.fps}${XSHAPE_TAG[xo.shape] || ''}.mp4`);
  const summary = plan.parts.map(p => ({ song: p.s.name, from: r4b(p.from), to: r4b(p.to), at: r4b(p.at), fade: r4b(p.fade), bar: barBeatOf(p.from, p.s) }));
  if (!mem) { summary.forEach((p, k) => { if (items[k]) XD.got.set(items[k].id, p); }); xdSync(); }
  if (XD.stop) throw new DOMException('cancelled', 'AbortError');
  try {
    if (mem && mb > 1500) throw new Error(`about ${Math.round(mb)} MB would not fit in memory: choose fewer or shorter parts, a smaller size or a lower quality`);
    xLast = null; window.__export = null;
    if (mem && pick) Object.defineProperty(window, 'showSaveFilePicker', { value: undefined, configurable: true, writable: true }); // (in memory, never a dialog)
    await exportVideo(tl); // (its CANCEL stops the frames; its messages say how far it is)
  } finally { if (mem && pick) Object.defineProperty(window, 'showSaveFilePicker', pick); Object.assign(xo, keep); }
  if (!mem) return { duration: r4b(plan.dur), parts: summary, ...(window.__export || {}) };
  if (!xLast || !window.__export) { const m = document.getElementById('x_msg'); throw new Error(m && m.textContent || 'the XFD was not made'); }
  return { ...window.__export, name: xLast.name, bytes: xLast.blob.size, duration: r4b(plan.dur), parts: summary };
}
if (!WE) Object.assign(window.lyraBridge, { xfd: brXfd, xfdPlan: (o = {}) => { // (the parts' times for the open song alone: tests and a first look)
  const s = song; if (!s) throw new Error('no song is open');
  const parts = (o.parts || []).map(w => { const [a, b] = w.from === undefined ? xfdHook(s, w.bars || 8) : [+w.from, +w.to]; return { s, from: a, to: b }; });
  const pl = xfdPlan(parts, o.fade_bars ?? 2); return { dur: r4b(pl.dur), fadeIn: r4b(pl.fadeIn), fadeOut: r4b(pl.fadeOut), parts: pl.parts.map(p => ({ from: r4b(p.from), to: r4b(p.to), at: r4b(p.at), fade: r4b(p.fade) })) };
} });
// ---------- the XFD in the export panel (E), for people (2026-12-18; until then only the bridge and MCP made one): the playlist's songs
// with a tick each, in the list's order; where each part starts (empty: its loudest bars; a bar, 17 or 17.1.1; or a time, 1:23.4);
// the bars each part lasts and fades over; MAKE XFD with the size, shape, frame rate, quality, sound and lyrics chosen above. Once made,
// each song shows the part it got (times and bar, ▸ plays it) and COPY puts them on the clipboard as lines (name, from, to, bar,
// tab between) to paste into a spreadsheet or back into the start boxes ----------
const XDT = {
  en: { xd_title: 'XFD · CROSS-FADE DEMO', xd_bars: 'bars a part', xd_fade: 'fade bars', xd_go: 'MAKE XFD', xd_copy: 'copy the parts', xd_all: 'all / none',
    xd_at: 'loudest', xd_play: 'play this part', xd_two: 'tick two songs or more', xd_max: 'the first {n} ticked are used', xd_info: '{n} parts · about {bars} bars',
    xd_copied: 'copied: {n} lines', xd_closed: 'not open: drop the file again or find it in the list (L)', xd_none: 'no songs in the list: drop some (L)', xd_made: 'parts: {list}',
    xd_note: 'A part of each ticked song, in the list\'s order, each fading into the next: one video, with the settings above. Start: empty for the song\'s loudest bars, a bar (17, or 17.1.1 for bar.beat.sixteenth) or a time (1:23.4).' },
  'zh-Hans': { xd_title: 'XFD · 串烧试听', xd_bars: '每段小节', xd_fade: '淡入淡出小节', xd_go: '做 XFD', xd_copy: '复制各段时间', xd_all: '全选 / 全不选',
    xd_at: '最响', xd_play: '试听这一段', xd_two: '至少勾两首', xd_max: '只用勾选的前 {n} 首', xd_info: '{n} 段 · 约 {bars} 小节',
    xd_copied: '已复制 {n} 行', xd_closed: '没打开：把文件再拖进来，或在歌单（L）里找回', xd_none: '歌单是空的：先拖几首歌进来（L）', xd_made: '各段：{list}',
    xd_note: '勾选的歌按歌单顺序各取一段，一段淡进下一段，做成一个视频，用上面的尺寸、画幅、帧率、画质、声音和歌词。起点：空着取这首最响的几小节；写小节（17，或 17.1.1 表示小节.拍.十六分）或时间（1:23.4）。' },
  'zh-Hant': { xd_title: 'XFD · 串燒試聽', xd_bars: '每段小節', xd_fade: '淡入淡出小節', xd_go: '做 XFD', xd_copy: '複製各段時間', xd_all: '全選 / 全不選',
    xd_at: '最響', xd_play: '試聽這一段', xd_two: '至少勾兩首', xd_max: '只用勾選的前 {n} 首', xd_info: '{n} 段 · 約 {bars} 小節',
    xd_copied: '已複製 {n} 行', xd_closed: '沒打開：把檔案再拖進來，或在歌單（L）裡找回', xd_none: '歌單是空的：先拖幾首歌進來（L）', xd_made: '各段：{list}',
    xd_note: '勾選的歌按歌單順序各取一段，一段淡進下一段，做成一支影片，用上面的尺寸、畫面比例、影格率、畫質、聲音和歌詞。起點：空著取這首最響的幾小節；寫小節（17，或 17.1.1 表示小節.拍.十六分）或時間（1:23.4）。' },
  ja: { xd_title: 'XFD · クロスフェードデモ', xd_bars: '1 パートの小節', xd_fade: 'フェード小節', xd_go: 'XFD を作る', xd_copy: '各パートの時間をコピー', xd_all: '全選択 / 解除',
    xd_at: '最大音量', xd_play: 'このパートを試聴', xd_two: '2 曲以上チェックしてください', xd_max: 'チェックした最初の {n} 曲を使います', xd_info: '{n} パート · 約 {bars} 小節',
    xd_copied: '{n} 行コピーしました', xd_closed: '開いていません：ファイルをもう一度ドロップするか、リスト（L）で見つけてください', xd_none: 'リストが空です：曲をドロップしてください（L）', xd_made: 'パート：{list}',
    xd_note: 'チェックした曲からリストの順に 1 パートずつ取り、次へクロスフェードして 1 本の動画にします（上の設定で）。開始：空欄なら一番盛り上がる小節、小節（17、または 小節.拍.16分 の 17.1.1）か時間（1:23.4）。' },
};
for (const l in XDT) Object.assign(I18N[l], XDT[l]);
if (!xo.xdbars) xo.xdbars = '8'; if (!xo.xdfade) xo.xdfade = '2';
const xdTicked = () => PL.items.filter(it => XD.on.get(it.id) !== false); // (a song new to the list starts ticked)
function xdBuild() { // the XFD's part of the export panel, between the video's and the bridge's
  const box = document.createElement('div'); box.id = 'xd';
  const sel = (id, items) => `<select id="xd_${id}">${items.map(v => `<option value="${v}">${v}</option>`).join('')}</select>`;
  box.innerHTML = `<h4>${tr('xd_title')}</h4><div id="xd_list"></div><button id="xd_all" class="xdsmall">${tr('xd_all')}</button>`
    + `<label><span>${tr('xd_bars')}</span>${sel('bars', [2, 4, 8, 12, 16, 24, 32])}<output></output></label>`
    + `<label><span>${tr('xd_fade')}</span>${sel('fade', [0, 1, 2, 4, 8])}<output></output></label>`
    + `<small id="xd_info"></small><button id="xd_go" class="go"></button><button id="xd_copy">${tr('xd_copy')}</button><small>${tr('xd_note')}</small>`;
  xpanelEl.appendChild(box);
  const $ = id => document.getElementById('xd_' + id), keep = () => { try { localStorage.setItem(PKEY + '-export', JSON.stringify(xo)); } catch (e) { /* off */ } };
  $('bars').addEventListener('change', e => { xo.xdbars = e.target.value; keep(); e.target.blur(); xdSync(); });
  $('fade').addEventListener('change', e => { xo.xdfade = e.target.value; keep(); e.target.blur(); xdSync(); });
  $('all').addEventListener('click', e => { e.target.blur(); const on = !PL.items.every(it => XD.on.get(it.id) !== false); for (const it of PL.items) XD.on.set(it.id, on); XD.sig = ''; xdSync(); });
  $('go').addEventListener('click', e => { e.target.blur(); if (XD.busy) { XD.stop = true; if (xRun) xRun.stop = true; } else xdGo(); });
  $('copy').addEventListener('click', e => { e.target.blur(); xdCopy(); });
  XD.sig = '';
}
function xdRows() { // the list's rows, made again when the list changes (the ticks and the starts typed stay, by song)
  const el = document.getElementById('xd_list'), esc = x => String(x).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  el.innerHTML = PL.items.length ? PL.items.map(it => `<div class="xdrow" data-id="${it.id}"><input type="checkbox"${XD.on.get(it.id) !== false ? ' checked' : ''}>`
    + `<span title="${esc(it.name)}">${esc(it.title || stripExt(it.name))}</span><input type="text" spellcheck="false" placeholder="${tr('xd_at')}" value="${esc(XD.at.get(it.id) || '')}">`
    + `<button title="${tr('xd_play')}">▸</button><small></small></div>`).join('') : `<small>${tr('xd_none')}</small>`;
  for (const row of el.querySelectorAll('.xdrow')) {
    const id = +row.dataset.id, [tick, at] = row.querySelectorAll('input');
    tick.addEventListener('change', () => { XD.on.set(id, tick.checked); xdSync(); });
    at.addEventListener('change', () => { const v = at.value.trim(); if (v) XD.at.set(id, v); else XD.at.delete(id); XD.got.delete(id); xdSync(); });
    row.querySelector('button').addEventListener('click', e => { e.target.blur(); xdPlay(id); });
  }
}
function xdSync() { // (from panelXSync; the rows only when the list changed)
  const $ = id => document.getElementById('xd_' + id); if (!$('go')) return;
  const sig = PL.items.map(it => `${it.id}:${plHas(it) ? 1 : 0}`).join(',');
  if (sig !== XD.sig) { XD.sig = sig; xdRows(); }
  $('bars').value = xo.xdbars; $('fade').value = xo.xdfade;
  const busy = XD.busy || !!xRun;
  for (const row of document.querySelectorAll('#xd_list .xdrow')) {
    const id = +row.dataset.id, it = PL.items[plIdx(id)], g = XD.got.get(id), out = row.querySelector('small');
    for (const c of row.querySelectorAll('input')) c.disabled = busy;
    row.querySelector('button').disabled = busy || !g;
    out.textContent = !it ? '' : !plHas(it) ? tr('xd_closed') : g ? `${fmt2(g.from)} → ${fmt2(g.to)} · ${g.bar}` : '';
  }
  for (const k of ['bars', 'fade', 'all']) $(k).disabled = busy;
  const n = xdTicked().length;
  $('go').textContent = XD.busy ? tr('x_cancel') : tr('xd_go'); $('go').disabled = XD.busy ? false : !!xRun || n < 2;
  $('copy').disabled = !XD.got.size;
  $('info').textContent = n < 2 ? tr('xd_two') : tr('xd_info').replace('{n}', Math.min(n, XFD_MAX)).replace('{bars}', Math.min(n, XFD_MAX) * (+xo.xdbars) - (Math.min(n, XFD_MAX) - 1) * (+xo.xdfade))
    + (n > XFD_MAX ? ' · ' + tr('xd_max').replace('{n}', XFD_MAX) : '');
}
async function xdGo() { // MAKE XFD: the ticked songs in the list's order, as the bridge takes them
  const its = xdTicked().slice(0, XFD_MAX);
  if (its.length < 2) { xMsg(tr('xd_two'), 'warn'); return; }
  for (const it of its) XD.got.delete(it.id);
  const parts = its.map(it => ({ index: plIdx(it.id) + 1, bars: +xo.xdbars, ...(XD.at.get(it.id) ? { at: XD.at.get(it.id) } : {}) }));
  try {
    await xfdMake({ parts, fade_bars: +xo.xdfade, size: xo.res, shape: xo.shape, fps: xo.fps, quality: xo.q, audio: xo.audio, lyrics: xo.lyr }, false);
  } catch (e) { xMsg(e && e.name === 'AbortError' ? tr('x_cancelled') : tr('x_fail').replace('{e}', String(e && e.message || e)), e && e.name === 'AbortError' ? 'msg' : 'warn'); }
  xdSync();
}
function xdLines() { // the parts made, as lines: name, from, to, bar (tab between)
  const ms = x => `${Math.floor(x / 60)}:${(x % 60).toFixed(3).padStart(6, '0')}`; // (to the millisecond, as the timeline window writes times)
  return PL.items.filter(it => XD.got.has(it.id)).map(it => { const g = XD.got.get(it.id); return [it.name, ms(g.from), ms(g.to), g.bar].join('\t'); });
}
function xdCopy() {
  const lines = xdLines(); if (!lines.length) return;
  const done = () => xMsg(tr('xd_copied').replace('{n}', lines.length));
  try { navigator.clipboard.writeText(lines.join('\n')).then(done, () => xMsg(tr('xd_made').replace('{list}', lines.join(' / ')))); } catch (e) { xMsg(tr('xd_made').replace('{list}', lines.join(' / '))); }
}
async function xdPlay(id) { // ▸: the part, in the player (that song opened if it is not the one playing)
  const g = XD.got.get(id), it = PL.items[plIdx(id)]; if (!g || !it || XD.busy || xRun) return;
  if (!(song && song.it === it)) { if (!(await plPlay(id))) return; }
  if (song && song.it === it) { seekTo(g.from); if (!playing) play(); }
}
