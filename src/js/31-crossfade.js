// ---------- crossfade (round 8): the playlist's next song is prepared while one plays (decoded, its analysis in slices between
// frames) and, opt.xfade seconds before the end, starts under it: equal-power curves on the two sources' gains, scheduled on
// the audio clock (so they hold while the tab is in the background). The view and the clock switch to the new song halfway
// through. xfade 0: the next song starts exactly as the last one ends (gapless). Only the playlist's own advance fades:
// a pause, a seek, N or a click on a song switches at once. A video export is one song and never fades.
// Round 9: any length from 0 to 60 s (L's slider; never more than a third of either song), 8 s unless set; the next song is prepared
// 40 s before the fade is due, or earlier where the last one took long to prepare (three times as long as that took) ----------
// The groundwork (2026-12-16): the length can be set in bars (xfunit = bar: the last xfbars bars of the ending song, from the downbeat
// nearest to that many bars before its end), and the dip limited (xfdip dB: each song's gain stays within that of full level)
function xfLen(s) {
  if (opt.xfunit !== 'bar' || !s.map) return +opt.xfade;
  const ke = Math.floor(barOfT(s.dur, s.map)), bs = Math.max(0.1, barStart(ke, s.map) - barStart(ke - 1, s.map)), k = Math.round(barOfT(s.dur - opt.xfbars * bs, s.map));
  return Math.max(0, s.dur - barStart(k, s.map));
}
const xfFloor = () => +opt.xfdip >= 60 ? 0 : 10 ** (-opt.xfdip / 20);
const XF = { pre: null, arm: null, tail: null, took: 0 }; // pre: { id, sig, p (when ready) }; arm: { s, g, st, F, p, id }; tail: the outgoing source fading out; took: the last preparation, in seconds
const plSig = () => PL.order + PL.repeat + PL.items.map(it => it.id).join(','); // (the list's order and repeat: the next song stays the one prepared)
function xfDisarm() { // the next song's scheduled start, undone (kept prepared)
  const a = XF.arm; if (!a) return; XF.arm = null;
  try { a.s.stop(); } catch (e) { /* not started */ } a.s.disconnect(); a.g.disconnect();
  if (src && src.g) { src.g.gain.cancelScheduledValues(0); src.g.gain.value = 1; }
  XF.pre = { id: a.id, sig: a.sig, p: a.p };
}
function xfTail() { const t = XF.tail; if (!t) return; XF.tail = null; try { t.stop(); } catch (e) { /* ended */ } t.disconnect(); t.g.disconnect(); }
function xfDrop() { xfDisarm(); if (XF.pre) { XF.pre.cancel = true; XF.pre = null; } }
function xfPrep() { // start preparing the song after this one
  const id = plNextId(1, true), it = id && PL.items[plIdx(id)];
  const pre = XF.pre = { id, sig: plSig(), p: null, cancel: false };
  if (!it) return; // none (the end of the list)
  if (song.it === it) { pre.p = { s: song, item: it }; return; } // repeat one (or a list of one song): the same song again
  pre.promise = (async () => {
    try {
      if (!plHas(it) && !(await plReopen(it, false))) throw new Error('not open');
      const t0 = performance.now(), p = await prepSong(() => it.file.arrayBuffer(), it.name, it, null, () => pre.cancel);
      if (p && !pre.cancel) { pre.p = p; XF.took = (performance.now() - t0) / 1000; } return p;
    } catch (e) { pre.fail = true; return null; }
  })();
}
function xfPump() { // (each frame and four times a second): prepare, schedule and switch to the next song
  if (WE || xp || shot || !song || !playing || !ac || !PL.items.length) return;
  const F0 = xfLen(song), pos = audioPos(), left = song.dur - pos;
  let pre = XF.pre;
  const sig = plSig();
  if (XF.arm && XF.arm.sig !== sig && ac.currentTime < XF.arm.st) { xfDrop(); pre = null; } // the list changed before the fade began: planned again
  if (pre && (pre.sig !== sig || (pre.id && plIdx(pre.id) < 0))) { xfDrop(); pre = null; } // the list changed: prepared again
  if (!pre && !XF.arm && !busy && pos > 3 && left <= F0 + Math.max(40, 3 * XF.took)) { xfPrep(); pre = XF.pre; }
  if (pre && pre.p && !XF.arm) {
    const endAt = startedAt + (song.dur - offset), F = Math.min(F0, song.dur / 3, pre.p.s.dur / 3); // endAt: the playing source's end, on the audio clock
    if (endAt - F - ac.currentTime <= 1.5) xfArm(pre, F, endAt);
  }
  if (XF.arm && ac.currentTime >= XF.arm.st + XF.arm.F / 2) xfCommit();
}
function xfArm(pre, F, endAt) {
  const now = ac.currentTime, st = Math.max(now + 0.05, endAt - F); F = Math.max(0, Math.min(F, endAt - st));
  const s = newSrc(pre.p.s.buf), g = s.g;
  if (F > 0.05) { // equal power: cos out, sin in
    const n = 64, cin = new Float32Array(n), cout = new Float32Array(n);
    const fl = xfFloor(); for (let i = 0; i < n; i++) { const x = i / (n - 1) * Math.PI / 2; cin[i] = fl + (1 - fl) * Math.sin(x); cout[i] = fl + (1 - fl) * Math.cos(x); }
    g.gain.setValueAtTime(cin[0], now); g.gain.setValueCurveAtTime(cin, st, F);
    try { src.g.gain.setValueCurveAtTime(cout, st, F); } catch (e) { /* (a curve already there: the old song ends at full level) */ }
  }
  s.start(st, 0);
  XF.arm = { s, g, st, F, p: pre.p, id: pre.id, sig: pre.sig }; XF.pre = null;
}
function xfCommit() { // halfway (or at once): the new song is the song; the old one fades out as the tail
  const a = XF.arm; if (!a) return; XF.arm = null;
  xfTail(); XF.tail = src; src = a.s;
  hiLeave(true); setSong(a.p); offset = 0; startedAt = a.st; playing = true; msSync(true);
}
if (!WE) setInterval(() => { xfPump(); msSync(); hiTick(); }, 250);

