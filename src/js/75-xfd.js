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
// the bridge: o.parts [{ index (the playlist's, from 1) | name, from, to (seconds; or none: the loudest `bars` bars, default 8) }],
// o.fade_bars (default 2); the video's o.size, o.shape, o.fps, o.quality, o.audio and o.lyrics as B.video takes them
async function brXfd(o = {}) {
  if (!song) throw new Error('no song is open');
  if (xRun) throw new Error('the page is busy with an export');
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
  const summary = plan.parts.map(p => ({ song: p.s.name, from: r4b(p.from), to: r4b(p.to), at: r4b(p.at), fade: r4b(p.fade) }));
  try {
    if (mb > 1500) throw new Error(`about ${Math.round(mb)} MB would not fit in memory: choose fewer or shorter parts, a smaller size or a lower quality`);
    xLast = null; window.__export = null;
    if (pick) Object.defineProperty(window, 'showSaveFilePicker', { value: undefined, configurable: true, writable: true }); // (in memory, never a dialog)
    await exportVideo(tl);
  } finally { if (pick) Object.defineProperty(window, 'showSaveFilePicker', pick); Object.assign(xo, keep); }
  if (!xLast || !window.__export) { const m = document.getElementById('x_msg'); throw new Error(m && m.textContent || 'the XFD was not made'); }
  return { ...window.__export, name: xLast.name, bytes: xLast.blob.size, duration: r4b(plan.dur), parts: summary };
}
if (!WE) Object.assign(window.lyraBridge, { xfd: brXfd, xfdPlan: (o = {}) => { // (the parts' times for the open song alone: tests and a first look)
  const s = song; if (!s) throw new Error('no song is open');
  const parts = (o.parts || []).map(w => { const [a, b] = w.from === undefined ? xfdHook(s, w.bars || 8) : [+w.from, +w.to]; return { s, from: a, to: b }; });
  const pl = xfdPlan(parts, o.fade_bars ?? 2); return { dur: r4b(pl.dur), fadeIn: r4b(pl.fadeIn), fadeOut: r4b(pl.fadeOut), parts: pl.parts.map(p => ({ from: r4b(p.from), to: r4b(p.to), at: r4b(p.at), fade: r4b(p.fade) })) };
} });
