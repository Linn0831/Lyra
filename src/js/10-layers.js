// ---------- drawing helpers ----------
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed);
  x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
function mk(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

// ---------- layers ----------
// ?bg=clear: no background, the page transparent too (a browser source in OBS, or a page that embeds this one); ?only=logo | around: the logo alone, or
// everything but the logo; ?hud=0: no key help and no seek bar. The bridge's frame export makes the same two choices per export (xp.clear, xp.only)
const QCLEAR = !WE && q.get('bg') === 'clear', QONLY = WE ? '' : ({ logo: 'logo', around: 'around' })[q.get('only')] || '';
if (QCLEAR) document.documentElement.classList.add('clear');
if (!WE && q.get('hud') === '0') document.documentElement.classList.add('nohud');
function paper() { // the background: the theme's colour, or nothing
  if (xp ? xp.clear : QCLEAR) ctx.clearRect(VX0, VY0, VX1 - VX0, VY1 - VY0); else { ctx.fillStyle = T.bg; ctx.fillRect(VX0, VY0, VX1 - VX0, VY1 - VY0); }
}
const g3Shows = () => !WE && opt.g3 === 'on' && +opt.g3amt > 0; // (the 3D layer is on: 80-gl3d.js)
function backdrop() {
  paper(); g3Layer('back'); // (the 3D layer: 80-gl3d.js)
  ctx.strokeStyle = T.faint + (guides ? '0.09)' : '0.045)'); ctx.lineWidth = 1;
  for (let x = W / 2 - Math.floor((W / 2 - VX0) / 96) * 96; x <= VX1; x += 96) { ctx.beginPath(); ctx.moveTo(x, VY0); ctx.lineTo(x, VY1); ctx.stroke(); }
  for (let y = 24 - Math.floor((24 - VY0) / 48) * 48; y < VY1; y += 48) { ctx.beginPath(); ctx.moveTo(VX0, y); ctx.lineTo(VX1, y); ctx.stroke(); }
  const y0 = H / 2 - 240, y1 = H / 2 + 240;
  ctx.strokeStyle = T.faint + '0.12)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) { const y = y1 - i * (y1 - y0) / 4; ctx.beginPath(); ctx.moveTo(VX0, y); ctx.lineTo(VX1, y); ctx.stroke(); }
  // axis lozenge
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(D45);
  ctx.fillStyle = T.axis; ctx.fillRect(-250, -250, 500, 500);
  ctx.strokeStyle = T.faint + '0.22)'; ctx.lineWidth = 2; ctx.strokeRect(-470, -470, 940, 940);
  ctx.setLineDash([4, 10]); ctx.strokeRect(-510, -510, 1020, 1020); ctx.setLineDash([]);
  ctx.restore();
  g3Layer('front'); // (the 3D layer's 'front': over the grid and the axis lozenge, behind every part that shows the sound, the waveforms included)
  // The waveforms fold into the left and right sides of the spectrum.
  const xl = W / 2 - 470, xr = W / 2 + 470, ym = YM();
  if (opt.waves) for (const [a, e, dir] of [[240, xl - 30, 1], [W - 240, xr + 30, -1]]) { // dir: towards the spectrum
    // (the wallpaper has no samples: its curve is drawn from the live bands, live.wave)
    const len = Math.abs(e - a), ch = F && !WE && (dir > 0 ? song.chL : song.chR), lc = F && WE ? (dir > 0 ? 0 : 1) : -1;
    if (opt.dbline) { // the 0 dB dashes and their label (off unless set: Linn 2026-12-20, "0db这块其实不太好看,暂时可以选择去掉")
      ctx.strokeStyle = A.magenta; ctx.lineWidth = 1.5; ctx.setLineDash([6, 7]);
      for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(a + dir * len * 0.36, ym + sg * CLIP); ctx.lineTo(e, ym + sg * CLIP); ctx.stroke(); }
      ctx.setLineDash([]); ctx.font = `14px ${MONO}`; ctx.fillStyle = A.magenta; ctx.textAlign = dir > 0 ? 'left' : 'right';
      ctx.fillText('0 dB', a + dir * len * 0.36, ym - CLIP - 8); ctx.textAlign = 'left';
    }
    ctx.strokeStyle = A.cyan; ctx.lineWidth = 3; ctx.lineJoin = 'miter'; ctx.beginPath();
    let held = 0, until = -1;
    for (let s2 = 0; s2 <= len; s2 += 2) {
      const u = s2 / len, x = a + dir * s2, d = Math.abs(x - W / 2);
      let y = ch ? scope(ch, F.tt - u * SCOPE, 2 * SCOPE / len) * (50 + 110 * u) // the real channel: newest sample at the outer edge, flowing in
        : lc >= 0 ? live.wave(lc, u, F.tt) * (50 + 110 * u)
        : (22 + 46 * u) * Math.sin(d / 15 - TAU * 3 * t) * (0.65 + 0.35 * Math.sin(d / 63));
      if (u > 0.36) y = Math.max(-CLIP, Math.min(CLIP, y));
      if (u > 0.7) { if (s2 >= until) { held = Math.round(y / 10) * 10; until = s2 + 6 + 34 * (u - 0.7) / 0.3; } y = held; }
      ctx.lineTo(x, ym + y);
    }
    ctx.stroke();
  }
}
const CLIP = 30;
const YM = () => H / 2;
const SCOPE = 0.05; // seconds of signal across each side waveform
function scope(ch, tt, span) { // mean of the samples in [tt, tt + span) (a box filter: the step is ~20 samples wide)
  const sr = song.sr, a = Math.max(0, Math.floor(tt * sr)), b = Math.min(ch.length, Math.max(a + 1, Math.floor((tt + span) * sr)));
  let s = 0; for (let i = a; i < b; i++) s += ch[i];
  return b > a ? -s / (b - a) : 0;
}

// ---------- the studio around the spectrum: stereo meters, the beat clock, print marks ----------
function hardware() {
  const beat = (ph) => Math.exp(-3 * ((t * LOOP * 2 + ph) % 1)); // 120 BPM, two beats a second
  // stereo meters at the edges; the clip lamp is latched: the signal reached the clipping threshold
  const n = 24, sh = 14, gp = 8, ym = YM(), top = ym - (n * (sh + gp) - gp) / 2;
  if (opt.meters && !narrow()) for (const [x, ph, lab, dir] of [[130, 0, 'L', 1], [W - 150, 0.08, 'R', -1]]) {
    // with a song: the bar is the channel's RMS, the lit top segment holds the true peak of the last 1.5 s,
    // the lamp latches at the first sample within 0.3 dB of full scale and flashes on each one after
    // the wallpaper has only the bands: the bar is the channel's band level against the running reference (live.st.lvl, not an RMS),
    // the held segment its peak, and the lamp (PEAK) flashes when the level runs 3 dB over the reference
    const c = dir > 0 ? 0 : 1, lv = F && WE ? live.st : null, gs = 20 * Math.log10(opt.sens);
    const lvl = lv ? dbF(lv.lvl[c] + gs) : F ? dbF(at(c ? song.f.mR : song.f.mL, F.tt)) : 0.58 + 0.42 * beat(ph);
    const hold = lv ? Math.ceil(dbF(lv.pk[c] + gs) * n) - 1 : F ? Math.ceil(dbF(holdDb(c ? song.f.pR : song.f.pL, F.tt)) * n) - 1 : n - 1;
    for (let i = 0; i < n; i++) {
      const y = top + (n - 1 - i) * (sh + gp), lit = i / n < lvl || i === hold;
      ctx.fillStyle = !lit ? T.faint + '0.08)' : i >= n - 3 ? A.magenta : i >= n - 9 ? A.cyan : T.faint + '0.6)';
      ctx.fillRect(x, y, 20, sh);
    }
    const latched = lv ? lv.t - lv.pkF[c] < 0.4 : !F || F.tt >= song.clip0[c], flash = lv ? lv.t - lv.pkF[c] < 0.12 : F && F.tt - atI(c ? song.f.lcR : song.f.lcL, F.tt) < 0.12;
    ctx.fillStyle = flash ? T.fg : latched ? A.magenta : T.faint + '0.1)'; ctx.fillRect(x, top - 40, 20, 12);
    ctx.fillStyle = latched ? A.magenta : T.faint + '0.3)';
    ctx.font = `14px ${MONO}`; ctx.textAlign = dir > 0 ? 'left' : 'right';
    const tx = dir > 0 ? x + 34 : x - 14;
    ctx.fillText(WE ? 'PEAK' : 'CLIP', tx, top - 29);
    ctx.fillStyle = T.faint + '0.45)';
    for (const [db, f] of [['0', 1], ['-6', 0.8], ['-12', 0.62], ['-24', 0.4], ['-48', 0.12]]) ctx.fillText(db, tx, top + (1 - f) * n * (sh + gp) + 11);
    ctx.fillStyle = T.fg; ctx.font = `20px ${MONO}`; ctx.textAlign = 'center'; ctx.fillText(lab, x + 10, top + n * (sh + gp) + 26);
    if (WE) { ctx.font = `12px ${MONO}`; ctx.fillStyle = T.faint + '0.4)'; ctx.fillText('BANDS · REL', x + 10, top + n * (sh + gp) + 48); }
    ctx.textAlign = 'left';
  }
  if (opt.bar) beatBar();
  if (!opt.marks || narrow()) return;
  // print marks in the bottom corners, answering the code strips at the top
  for (const [x, dir] of [[120, 1], [W - 120, -1]]) {
    ctx.save(); ctx.translate(x, 0); ctx.scale(dir, 1);
    ctx.strokeStyle = T.fg; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 1240); ctx.lineTo(0, 1350); ctx.stroke();
    ctx.beginPath(); ctx.arc(46, 1310, 14, 0, TAU); ctx.moveTo(24, 1310); ctx.lineTo(68, 1310); ctx.moveTo(46, 1288); ctx.lineTo(46, 1332); ctx.stroke();
    ctx.restore();
  }
  ctx.font = `20px ${MONO}`; ctx.fillStyle = A.cyan;
  ctx.fillText('STEREO // 64', 200, 1317);
  ctx.textAlign = 'right'; ctx.fillText('SINE → CLIP → HOLD', W - 200, 1317); ctx.textAlign = 'left';
}

// the beat clock under the spectrum: one bar of the meter in steps (beats x subdivision), the downbeat and each beat's first step
// marked, the playhead on the beat grid. A step lights as the playhead passes it, as bright as the sound there and coloured by
// the band that leads (cyan: the lows, magenta: the highs, violet: both); the steps ahead still show the bar before, dimmer. With no song the clock
// runs at the idle tempo: the beats in cyan, the broken bars in magenta. It has no panel of its own and sits at the foot of the view (Linn 2026-12-20,
// "4 透明挪到底下"): 100 above the foot, clear of the lyrics; while the HUD shows (the status line and the seek bar: paused, or the mouse moved) it
// rises above it, easing up and back down as the HUD comes and goes. An export has no HUD: always at the foot
let bbY = null, bbT = 0;
function beatBarY() {
  const foot = Math.max(VY1 - 100, lyrBlock().barY); // (lyrBlock: the lyrics' rows end above this, 32-lyrics.js)
  if (xp || WE || !hudEl || hudEl.hidden || q.get('hud') === '0') return bbY = foot; // (?hud=0: no HUD)
  let aim = foot; const calm = hudEl.classList && hudEl.classList.contains ? hudEl.classList.contains('calm') : false;
  if (!calm) { const r = hudEl.getBoundingClientRect(); if (r.height > 0 && isFinite(r.top)) aim = Math.max(lyrBlock().barY, Math.min(foot, VY0 + r.top * (devicePixelRatio || 1) / VS - 80)); }
  const now = performance.now(), k = bbY === null ? 1 : Math.min(1, (now - bbT) / 1000 * 8); bbT = now;
  return bbY = bbY === null || Math.abs(aim - bbY) < 0.5 ? aim : bbY + (aim - bbY) * k;
}
function beatBar() {
  const map = clockMap(), ck = clockAt(F ? F.ct : idleSec, map), m = ck.m, ns = m.steps; // F.ct: the clock's time (the wallpaper's runs on its own)
  const pitch = Math.min(46, 1104 / ns), cw = Math.round(pitch * 34 / 46), sg = pitch - cw, tot = ns * pitch - sg;
  const x0 = W / 2 - tot / 2, y = Math.round(beatBarY()), cur = ck.step; // (no panel: what is behind it shows between the steps)
  ctx.font = `14px ${MONO}`; ctx.textAlign = 'center';
  for (let i = 0, beatNo = 0; i < ns; i++) {
    const x = x0 + i * pitch, ac = m.acc[i];
    if (ac) beatNo++;
    if (i === cur) { ctx.fillStyle = T.fg; ctx.fillRect(x, y, cw, cw); ctx.fillStyle = A.magenta; ctx.fillRect(x, y - 16, cw, 5); }
    else {
      const bar = i < cur ? ck.bar : ck.bar - 1, [lo, hi] = stepEnergy(map, bar, i), v = Math.max(lo, hi);
      if (v > 0.02) {
        const u = Math.min(1, Math.max(0, 0.5 + 1.5 * (hi - lo))), mix = (c0, c1) => Math.round(c0 + (c1 - c0) * u);
        ctx.globalAlpha = (0.12 + 0.88 * v ** 1.5) * (i < cur ? 1 : 0.45);
        ctx.fillStyle = `rgb(${mix(0x12, 0xF2)},${mix(0xB6, 0x47)},${mix(0xF0, 0x9F)})`; ctx.fillRect(x, y, cw, cw); ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = ac === 3 ? T.fg : T.faint + [0.3, 0.45, 0.7][ac] + ')'; ctx.lineWidth = ac === 3 ? 3 : 2; ctx.strokeRect(x + 1, y + 1, cw - 2, cw - 2);
    }
    if (ac >= 2) { ctx.fillStyle = ac === 3 ? T.fg : T.faint + '0.6)'; const w = ac === 3 ? cw : cw / 2; ctx.fillRect(x + (cw - w) / 2, y + cw + 5, w, 3); }
    if (ac) { ctx.fillStyle = T.faint + (ac >= 2 ? '0.75)' : '0.4)'); ctx.fillText(String(beatNo), x + cw / 2, y + cw + 26); }
  }
  // the meter and the tempo at the bar ends
  const ly = y + cw / 2 + 5;
  ctx.fillStyle = T.faint + '0.55)'; ctx.textAlign = 'right'; ctx.fillText(m.label, x0 - 30, ly);
  ctx.textAlign = 'left'; ctx.fillText(`${map.bpm.toFixed(1)} BPM`, x0 + tot + 30, ly);
}

function dial() { // dial at the centre of the spectrum
  const [fx, fy] = [W / 2, H / 2];
  ctx.save(); ctx.translate(fx, fy);
  ctx.strokeStyle = T.faint + '0.45)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 200, 0, TAU); ctx.stroke();
  const turn = F ? F.dial : t; // with a song: turns accumulated from the energy
  ctx.rotate(turn * TAU);
  for (let a = 0; a < 360; a += 6) { const r = a % 30 ? 8 : 18, ra = a * Math.PI / 180;
    ctx.beginPath(); ctx.moveTo(Math.cos(ra) * 200, Math.sin(ra) * 200); ctx.lineTo(Math.cos(ra) * (200 + r), Math.sin(ra) * (200 + r)); ctx.stroke(); }
  ctx.rotate(-turn * TAU * 2.5);
  ctx.strokeStyle = A.cyan; ctx.lineWidth = 6; ctx.setLineDash([26, 16]); ctx.beginPath(); ctx.arc(0, 0, 240, -2.6, -1.2); ctx.stroke();
  ctx.strokeStyle = A.magenta; ctx.lineWidth = 3; ctx.setLineDash([8, 10]); ctx.beginPath(); ctx.arc(0, 0, 256, -0.9, 0.1); ctx.stroke();
  ctx.restore();
}

// ---------- the extras (round 6, off by default; P > EXTRAS, URL waterfall / ring / scope = 1). All read the song at a time, so a
// still, the live view and a video export draw the same frame; the wallpaper feeds the waterfall and the ring from WE's live bands ----------
const spL = new Float32Array(64), spR = new Float32Array(64); // (NBAND: set further down)
function specAt(tt, bL = spL, bR = spR) { // the 64 x 2 bands at time tt (the song's, the wallpaper's live history, or the idle cloud); false: none there
  if (F && WE) return live.past(tt, bL, bR);
  if (F) {
    const B = song.bands, nf = B.length / (2 * NBAND), x = tt * BRATE;
    if (x < 0 || x > nf - 1) { bL.fill(0); bR.fill(0); return false; }
    const i = Math.min(nf - 2, Math.floor(x)), u = x - i;
    for (let b = 0; b < NBAND; b++) { const a = i * 2 * NBAND + b, z = a + 2 * NBAND; bL[b] = B[a] * (1 - u) + B[z] * u; bR[b] = B[a + NBAND] * (1 - u) + B[z + NBAND] * u; }
    return true;
  }
  idleSpec(tt, bL, bR); for (let b = 0; b < NBAND; b++) { bL[b] *= 0.45; bR[b] *= 0.45; } return true;
}
const specNow = () => F ? F.tt : idleSec;
const bandCol = b => b < 16 ? A.cyan : b < 40 ? (light ? A.violet : A.violetL) : A.magenta; // lows cyan, mids violet, highs magenta (the field's colours)
// the waterfall (redrawn in round 9): a waterfall plot. The spectrum of the last 2.4 s as ridgelines on a floor under the logo: the live
// spectrum at the front (the bottom edge), older ones receding to a horizon at the logo's foot, each ridge hiding the ones behind it. One
// line spans both channels: the left channel left of the axis, the right channel right of it, lows at the axis, highs at the far ends
// (cyan - violet - magenta, the field's colours). The rows sit on a fixed time grid (so the ridges travel away instead of changing in
// place) behind one live row; a new row is born where the live row is, so nothing pops. With music the levels are tilted towards the highs
// and compressed (wfLvl), or a linear spectrum would show the bass alone.
const wfLvl = (v, b) => Math.max(0, Math.min(1, (v * (1 + 12 * (b / NBAND) ** 1.5)) ** 0.55 * 1.08 - 0.08));
const wfLv = new Float32Array(2 * 64 + 3);
const wfHW = (hw, z) => Math.max(hw, ((VX1 - VX0) / 2 + 40) * (1 + 0.18 * z)); // a waterfall row's half width (z: 0 far, 1 near): its perspective's, but never short of the view,
// fanning out a little as the rows come near (Linn 2026-12-21: rows across the whole width, no empty sides at the back)
function wfFar(yh, rows) { // the waterfall's rows drawn on a layer of their own, then faded towards the horizon: the far rows melt into what is behind them
  // (no line across the view where the farthest row cuts the 3D layer, a cloud or a planet off), the near rows stay solid and hide it
  // (Linn 2026-12-22: "瀑布,应该做一个向远方就淡出,不然的话,这个分界现在好奇怪"; "标准预设的瀑布,也该优化一下在远方淡出之类的")
  const main = ctx, w = cv.width, h = cv.height, g = fxBuffer('wf', w, h);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(VS, 0, 0, VS, VOX, VOY);
  try { ctx = g; rows(); } finally { ctx = main; }
  const m = g.createLinearGradient(0, yh - 30, 0, yh + 200); // (0 above the horizon, all there 200 below it: the far half of the rows, bunched up there)
  for (const [o, a] of [[0, 0], [0.3, 0.1], [0.6, 0.45], [0.85, 0.85], [1, 1]]) m.addColorStop(o, `rgba(0,0,0,${a})`);
  g.save(); g.globalCompositeOperation = 'destination-in'; g.fillStyle = m; g.fillRect(VX0 - 10, VY0 - 10, VX1 - VX0 + 20, VY1 - VY0 + 220); g.restore();
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(g.canvas, 0, 0); ctx.restore();
}
function wfFloor() { // the 3D layer's floor as seen from its camera (80-gl3d.js > g3Cam; the grid floor lies 3.8 below the middle, 84-gl3d-more.js): where a row at a
  // given distance on the floor sits on screen and how big things are there, so the waterfall lies on that floor with the grid, horizon to horizon,
  // as the camera turns and is pushed in on the kicks (with the 3D layer off, the same floor from the same settings)
  const vh = VY1 - VY0, cy = (VY0 + VY1) / 2, def = { eye: [0, 0.6 + 9 * Math.sin(0.244), 0], pitch: 14, fovy: 45 * Math.PI / 180 };
  let c = typeof g3Cam === 'function' ? g3Cam(F ? F.tt : idleSec) : def; if (c.eye[1] + 3.8 < 0.5 || c.pitch < 2) c = def; // (looking up or from under the floor: the default view)
  const p = c.pitch * Math.PI / 180, f = (vh / 2) / Math.tan(c.fovy / 2), eh = c.eye[1] + 3.8, sp = Math.sin(p), cp = Math.cos(p);
  const near = eh / Math.tan(Math.min(1.45, p + c.fovy / 2)) * 1.05; // (the nearest distance still in view, at the foot)
  return { y: D => cy + f * Math.tan(Math.atan(eh / D) - p), s: D => f / (D * cp + eh * sp), near, far: Math.max(near * 2, 44) };
}
function waterfall() { // the spectrum of the last 2.4 s as ridges lying on the 3D layer's floor (Linn 2026-12-22 chose this of three sketches: "1好点"), the live one
  // nearest; lines only, over the floor and its grid, the far rows fading into the distance (wfFar); nothing over the dial and the ring of light round it (or a large cover behind it),
  // the nearest rows thin and faint, under the lyrics and the beat clock
  const fl = wfFloor(); wfFar(fl.y(fl.far), () => waterfallRows(fl));
}
function waterfallRows(fl) {
  const ROWS = 22, SPAN = 2.4, dt = SPAN / ROWS, now = specNow(), K0 = Math.floor(now / dt), fr = now / dt - K0, N = NBAND, M = 2 * N + 2, lv = wfLv, mid = light ? A.violet : A.violetL;
  ctx.save(); const cut = new Path2D(); cut.rect(VX0 - 50, VY0 - 50, VX1 - VX0 + 100, VY1 - VY0 + 200); cut.arc(W / 2, H / 2, opt.disc === 'behind' && discPic() ? DISC.behind.r + 12 : 430, 0, TAU); ctx.clip(cut, 'evenodd'); // (not over the dial, nor over a large cover behind it)
  ctx.lineJoin = 'round';
  for (let k = ROWS; k >= -1; k--) { // far (old) -> near (new); k = -1: the live row
    const u = k < 0 ? 0 : (k + fr) / ROWS; if (u > 1 || !specAt(k < 0 ? now : (K0 - k) * dt)) continue;
    const D = fl.near * (fl.far / fl.near) ** u, y = fl.y(D), s = fl.s(D), hw = Math.min(s * 40, (VX1 - VX0) / 2 + 200), amp = Math.min(150, s * 1.2), x0 = W / 2 - hw; // (the floor runs 40 each way)
    if (y - amp > VY1 + 20) continue;
    // lv: the levels from the far left (the left channel's highs) through the axis (the lows) to the far right, each eased with its neighbours
    for (let c = 0; c < 2; c++) { const sp = c ? spR : spL; let a = F ? wfLvl(sp[0], 0) : sp[0], q = a;
      for (let b = 0; b < N; b++) { const nx = b + 1 < N ? (F ? wfLvl(sp[b + 1], b + 1) : sp[b + 1]) : q; lv[c ? N + 2 + b : N - b] = (0.25 * a + 0.5 * q + 0.25 * nx) * Math.min(1, (N - b) / 5); a = q; q = nx; } }
    lv[0] = lv[M] = 0; lv[N + 1] = (lv[N] + lv[N + 2]) / 2;
    const path = new Path2D(); path.moveTo(x0, y); let px = x0, py = y;
    for (let i = 1; i <= M; i++) { const x = x0 + i / M * 2 * hw, yy = y - lv[i] * amp; path.quadraticCurveTo(px, py, (px + x) / 2, (py + yy) / 2); px = x; py = yy; }
    path.lineTo(px, py);
    const g = ctx.createLinearGradient(x0, 0, x0 + 2 * hw, 0);
    g.addColorStop(0, A.magenta); g.addColorStop(0.3, mid); g.addColorStop(0.5, A.cyan); g.addColorStop(0.7, mid); g.addColorStop(1, A.magenta);
    ctx.globalAlpha = (light ? 0.9 : 0.8) * Math.min(1, (1 - u) / 0.2) * (u < 0.15 ? 0.45 + 0.55 * u / 0.15 : 1); // (the nearest rows fainter: they pass under the lyrics and the beat clock)
    ctx.strokeStyle = g; ctx.lineWidth = 1 + 1.2 * (1 - u) ** 2; ctx.stroke(path);
  }
  ctx.globalAlpha = 1; ctx.restore();
}
// the spectrum ring: the bands as radial bars round the dial (left channel on the left half, right on the right; lows at the bottom,
// highs at the top), each with a held peak (the most of the last 0.4 s); outside the dial's own arcs, inside the spectrum
function ring() {
  const [fx, fy] = [W / 2, H / 2], now = specNow(), R0 = 276, LEN = 74, pk = new Float32Array(2 * NBAND);
  for (let k = 1; k <= 4; k++) if (specAt(now - k * 0.1)) for (let b = 0; b < NBAND; b++) { pk[b] = Math.max(pk[b], spL[b]); pk[NBAND + b] = Math.max(pk[NBAND + b], spR[b]); }
  if (!specAt(now)) return;
  ctx.save(); ctx.translate(fx, fy); ctx.lineCap = 'butt';
  if (g3Shows() && !(opt.disc === 'behind' && discPic())) { ctx.fillStyle = T.bg; ctx.beginPath(); ctx.arc(0, 0, R0 + LEN + 22, 0, TAU); ctx.arc(0, 0, R0 - 6, 0, TAU, true); ctx.fill(); } // (with the 3D layer
  // on: the ring's own ground, so the 3D layer passes behind the bars and never shows between them; a large disc is that ground already)
  for (let c = 0; c < 2; c++) for (let b = 0; b < NBAND; b++) {
    const v = Math.min(1, (c ? spR : spL)[b]), p = Math.min(1, Math.max(v, pk[c * NBAND + b])), a = Math.PI / 2 + (c ? -1 : 1) * (b + 0.5) / NBAND * Math.PI;
    const ca = Math.cos(a), sa = Math.sin(a), r1 = R0 + 4 + LEN * v ** 0.8;
    ctx.strokeStyle = bandCol(b); ctx.globalAlpha = 0.35 + 0.6 * v; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(ca * R0, sa * R0); ctx.lineTo(ca * r1, sa * r1); ctx.stroke();
    const rp = R0 + 8 + LEN * p ** 0.8; ctx.globalAlpha = 0.8; ctx.lineWidth = 7; ctx.strokeStyle = T.fg;
    ctx.beginPath(); ctx.moveTo(ca * rp, sa * rp); ctx.lineTo(ca * (rp + 2.5), sa * (rp + 2.5)); ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.restore();
}
// the vectorscope (goniometer), top left, answering the loudness readout on the right: the last 40 ms of the song as dots, mid up, side
// across (so a mono sound stands upright, a left-only one leans 45° left), inside a lozenge; the player only (WE gives no samples).
// With no song: a slow Lissajous figure
function scopeView() {
  if (narrow()) return; // (a tall or square export: it stands outside the middle)
  if (LOOK.on) return lookScope();
  const cx = 420, cy = 280, hd = 92;
  ctx.save(); ctx.translate(cx, cy);
  ctx.strokeStyle = T.faint + '0.35)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, -hd); ctx.lineTo(hd, 0); ctx.lineTo(0, hd); ctx.lineTo(-hd, 0); ctx.closePath(); ctx.stroke();
  ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.moveTo(0, -hd); ctx.lineTo(0, hd); ctx.moveTo(-hd, 0); ctx.lineTo(hd, 0);
  ctx.moveTo(-hd / 2, -hd / 2); ctx.lineTo(hd / 2, hd / 2); ctx.moveTo(hd / 2, -hd / 2); ctx.lineTo(-hd / 2, hd / 2); ctx.stroke(); ctx.setLineDash([]);
  ctx.font = `13px ${MONO}`; ctx.fillStyle = T.faint + '0.45)'; ctx.textAlign = 'center';
  ctx.fillText('M', 0, -hd - 8); ctx.fillText('L', -hd / 2 - 12, -hd / 2 - 6); ctx.fillText('R', hd / 2 + 12, -hd / 2 - 6);
  ctx.textAlign = 'left'; ctx.fillStyle = A.cyan; ctx.font = `14px ${MONO}`; ctx.fillText('VECTOR // M-S', -hd, hd + 32);
  ctx.beginPath(); ctx.moveTo(0, -hd); ctx.lineTo(hd, 0); ctx.lineTo(0, hd); ctx.lineTo(-hd, 0); ctx.closePath(); ctx.clip();
  const N = 640, g = hd * 0.62, dots = [new Path2D(), new Path2D()];
  for (let i = 0; i < N; i++) {
    let l, r;
    if (F && !WE) { const j = Math.floor((F.tt - 0.04 * (1 - i / N)) * song.sr); l = song.chL[j] || 0; r = song.chR[j] || 0; }
    else { const u = idleSec - 0.6 * (1 - i / N); l = 0.6 * Math.sin(TAU * 1.3 * u) * Math.cos(0.4 * u); r = 0.6 * Math.sin(TAU * 1.3 * u + 1.1 + 0.6 * Math.sin(0.23 * u)) * Math.cos(0.4 * u); }
    const x = (r - l) * g, y = -(l + r) * g;
    dots[i < N * 0.7 ? 0 : 1].rect(x - 1.5, y - 1.5, 3, 3);
  }
  ctx.globalAlpha = light ? 0.55 : 0.4; ctx.fillStyle = A.cyan; ctx.fill(dots[0]);
  ctx.globalAlpha = 0.95; ctx.fillStyle = light ? A.violet : T.fg; ctx.fill(dots[1]);
  ctx.globalAlpha = 1; ctx.restore();
}

function star4(x, y, r, c, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = c; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.22 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}

// Strength of transients (0..1) for the spectrum and onset sparks.
let BRK = 1;
const IDLE = [[0.05, 0.6], [0.3, 0.9], [0.55, 0.8], [0.78, 0.5]]; // idle=0, round 3: loop phase, seconds: ~3 s apart; 0.3 holds the poster still
function idleBreak(ph) {
  let b = 0;
  for (const [c, dur] of IDLE) { const d = Math.abs((((ph - c) % 1) + 1.5) % 1 - 0.5) * LOOP, u = Math.min(1, Math.max(0, (dur / 2 - d) / 0.1)); b = Math.max(b, u * u * (3 - 2 * u)); }
  return b;
}
// no song: broken for opt.idle bars from the downbeat, then whole for as many, on the beat clock at the idle tempo, switching in
// 0.1 s (~6 frames) across each bar line; the motion keeps running inside the broken half. idle=0: round 3's bursts
function idleBRK(sec) {
  if (!opt.idle) return idleBreak(sec === undefined ? t : ((sec / LOOP) % 1 + 1) % 1);
  if (sec === undefined) sec = idleSec;
  const map = idleMap(), half = opt.idle * meter().qBar, qp = beatPos(sec - opt.offset / 1000, map) - map.first;
  const x = ((qp % (2 * half)) + 2 * half) % (2 * half), d = (x < half ? Math.min(x, half - x) : -Math.min(x - half, 2 * half - x)) * 60 / map.bpm;
  const u = Math.min(1, Math.max(0, 0.5 + d / 0.1)); return u * u * (3 - 2 * u);
}
// A 64-band stereo instrument. The middle stays open for the optional record.
// Use the same spectrum as the ring, sampled at the render clock, including during export.
function logo() {
  if (LOOK.on) return lookFront(); // (the look's spectrum: 74-look.js)
  const still = RMQ && RMQ.matches, hit = F ? F.kick : 0, motion = still ? 0 : BRK * opt.shatter;
  if (!specAt(specNow(), spectrumLeft, spectrumRight)) { spectrumLeft.fill(0); spectrumRight.fill(0); }
  const turn = still ? 0 : TAU * (F ? F.dial : t), gap = motion * opt.travel * (F ? F.push : 0.8);
  ctx.save(); ctx.translate(W / 2, H / 2);
  const arc = (radius, start, length, width, color) => {
    ctx.beginPath(); ctx.arc(0, 0, radius, start, start + length);
    ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke();
  };
  ctx.lineCap = 'butt';
  // Split arcs are phase pointers. Leave room for the dial and spectrum ring.
  const inner = opt.ring ? 366 : 267, limit = 439 - inner;
  for (const side of [-1, 1]) {
    const bands = side < 0 ? spectrumLeft : spectrumRight, ink = side < 0 ? A.cyan : A.magenta;
    const a0 = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    arc(inner - 7, a0 + 0.04, Math.PI - 0.08, 2, ink);
    for (let i = 0; i < NBAND; i++) {
      const a = Math.PI / 2 - side * (i + 0.5) * Math.PI / NBAND;
      const peak = Math.sqrt(Math.min(1, Math.max(0, bands[i]) * (1 + i / NBAND)));
      const radius = inner + Math.min(0.32 * limit, gap * (9 + 8 * Math.cos(6 * a + turn)));
      const len = Math.min(440 - radius, (0.13 + peak * 0.65 + hit * 0.15) * limit);
      const w = Math.PI / NBAND * (i % 8 === 0 ? 0.52 : 0.33);
      arc(radius + len / 2, a - w, w * 2, len, i % 8 === 0 ? ink : T.fg);
      if (len > 16) arc(radius + len + 6, a - w, 2 * w, 3, ink);
    }
    // Alternating outer ticks and an outlined peak marker.
    const phase = turn + a0;
    arc(152, phase, 2.62, 7, ink);
    arc(138, phase + 0.2, 0.65, 2, T.fg);
    if (F && F.fr > 0 && !still) {
      ctx.globalAlpha = F.fr * 0.85; arc(457, a0 + 0.05, Math.PI - 0.1, 3, ink); ctx.globalAlpha = 1;
    }
  }
  // A small left/right amplitude trace through the centre.
  ctx.fillStyle = light ? A.violet : A.violetL;
  for (let i = -15; i <= 15; i++) {
    const level = (i < 0 ? spectrumLeft : spectrumRight)[Math.abs(i) * 3];
    const h = 4 + (9 + 78 * Math.sqrt(Math.max(0, Math.min(1, level)))) * Math.cos(i * Math.PI / 32);
    ctx.fillRect(7 * i - 2, -h, 4, 2 * h);
  }
  ctx.restore();
}

// Onset sparks use song time and a stable event seed for scrubbing and offline renders.
const LIFE = 0.75;
function bursts() {
  if (LOOK.on) return lookBursts();
  if (!F || BRK < 0.02 || !opt.shatter || (RMQ && RMQ.matches)) return;
  ctx.save(); ctx.translate(W / 2, H / 2);
  if (WE) { for (const e of live.hits) if (e.t <= F.tt && F.tt - e.t < LIFE) burst(e, e.id); }
  else { const ev = song.hits; for (let j = Math.max(0, lowerBound(ev, F.tt - LIFE)); j < ev.length && ev[j].t <= F.tt; j++) burst(ev[j], j); }
  ctx.restore();
}
function burst(e, j) {
  const age = F.tt - e.t, r = rng(9001 + j * 7), n = Math.round(2 + 28 * e.s * e.g);
  ctx.globalAlpha = (1 - age / LIFE) ** 2 * BRK;
  for (let k = 0; k < n; k++) {
    const a = TAU * r(), radius = 435 + (1 - Math.exp(-3.2 * age)) * (80 + 180 * r()) * opt.shatter;
    const z = 3 + 7 * r();
    ctx.fillStyle = Math.cos(a) < 0 ? A.cyan : A.magenta;
    ctx.fillRect(Math.cos(a) * radius, Math.sin(a) * radius, z, z);
  }
}


// ---------- the stereo field behind the spectrum: particles on 64 frequency lanes (lows at the bottom). Each band's particles
// gather where its energy sits between L and R, spread as wide as its balance is unsteady (a wide, decorrelated sound
// flickers between the sides; a centred mono one holds still), and glide as it moves. Its only input is a spectrum:
// field.feed(left, right) with 64 band magnitudes per channel, the shape Wallpaper Engine's audio listener delivers
// (~30 Hz, any scale: each band keeps its own gain). Here the song's bands (bandsOf) or a slow idle swirl feed it.
const NBAND = 64, BRATE = 30;
const spectrumLeft = new Float32Array(NBAND), spectrumRight = new Float32Array(NBAND);
const field = (() => {
  const NB = NBAND, PER = 14, N = NB * PER, XS = 1000, Y0 = 320, Y1 = 1150;
  // the balance on a soft scale (0.1 -> 43 % of the way out, 0.2 -> 63 %, 0.4 -> 86 %): a mix rarely leans past +-0.3, and
  // the spectrum covers the middle, so a centred mono sound (the bass) hides behind it and only width reaches the sides
  const soft = q => Math.sign(q) * (1 - Math.exp(-Math.abs(q) / 0.2));
  const inL = new Float32Array(NB), inR = new Float32Array(NB), gain = new Float32Array(NB).fill(0.05);
  const e = new Float32Array(NB), pr = new Float32Array(NB), pan = new Float32Array(NB), dev = new Float32Array(NB);
  const r = rng(77), u = new Float32Array(N), rate = new Float32Array(N), ph = new Float32Array(N), sz = new Float32Array(N);
  for (let i = 0; i < N; i++) { u[i] = ((i % PER) + r()) / PER * 2 - 1; rate[i] = 1.5 + 12 * r() ** 2; ph[i] = r() * TAU; sz[i] = r(); }
  const px = new Float32Array(N).fill(W / 2), pv = new Float32Array(N), pp = new Float32Array(N), bucket = new Int8Array(N);
  let clock = null, src = '';
  const api = {
    amount: 1, // overall strength (the idle swirl runs at less than a song)
    width: 1, // the spread's gain (the panel's particle width)
    feed(L, R) { inL.set(L); inR.set(R); },
    reset() { clock = null; }, // the next advance warms up from scratch, as a ?at= still does (a video export starts so, and the view after it)
    step(dt, now) {
      let top = 0; for (let b = 0; b < NB; b++) top = Math.max(top, gain[b]);
      const k = tc => 1 - Math.exp(-dt / tc);
      for (let b = 0; b < NB; b++) {
        const l = Math.max(0, inL[b]), rr = Math.max(0, inR[b]), m = 0.5 * (l + rr);
        gain[b] = Math.max(m, gain[b] * Math.exp(-dt / 8)); // the band's loudest of the last ~8 s; far below the loudest band, or silent, it stays dark
        const v = Math.min(1, m / Math.max(gain[b], 0.2 * top, 0.01)) ** 1.5;
        e[b] += (v - e[b]) * k(v > e[b] ? 0.03 : 0.35);
        pr[b] = l + rr > 1e-6 ? (rr - l) / (rr + l) : 0; // the balance: -1 all left, +1 all right
        // the balance only counts while the band sounds (a quiet band's balance is noise): weighted by its level v
        pan[b] += (pr[b] - pan[b]) * k(0.25) * v; dev[b] += ((pr[b] - pan[b]) ** 2 - dev[b]) * k(0.6) * v;
      }
      for (let i = 0; i < N; i++) { // each particle follows the balance at its own pace and sits off it by its share of the width
        const b = (i / PER) | 0, w = 0.04 + 1.6 * api.width * Math.sqrt(dev[b]);
        pp[i] += (pr[b] - pp[i]) * (1 - Math.exp(-dt * rate[i] * e[b]));
        const tx = W / 2 + XS * soft(pp[i] + u[i] * w) + 12 * Math.sin(0.4 * now + ph[i]);
        pv[i] += ((tx - px[i]) * 30 - pv[i] * 9) * dt; px[i] += pv[i] * dt;
      }
    },
    advance(target, key, input) { // stepped up to the time asked for: the first call warms up over 4 s, a seek re-settles over 0.75 s,
      // a switch between song and idle carries the particles on; input(time) feeds the step
      if (clock === null) clock = target - 4; else if (key !== src) clock = target - 1 / 60; else if (target < clock - 0.05 || target > clock + 1) clock = target - 0.75;
      src = key;
      while (clock < target - 1e-6) { const dt = Math.min(1 / 60, target - clock); clock += dt; input(clock); api.step(dt, clock); }
    },
    draw() { // dashes on the lanes, coloured by side (cyan left, violet centre, magenta right), batched by colour and alpha
      const cols = light ? [A.cyan, A.violet, A.magenta] : [A.cyan, A.violetL, A.magenta], amt = api.amount * (light ? 0.75 : 1);
      for (let i = 0; i < N; i++) {
        const b = (i / PER) | 0, x = (px[i] - W / 2) / XS, al = amt * (0.08 + 0.72 * e[b]);
        bucket[i] = (x < -0.1 ? 0 : x > 0.1 ? 16 : 8) + Math.min(7, Math.floor(al / 0.1));
      }
      for (let c = 0; c < 24; c++) {
        ctx.beginPath(); let any = false;
        for (let i = 0; i < N; i++) {
          if (bucket[i] !== c) continue; any = true;
          const b = (i / PER) | 0, y = Y1 - (Y1 - Y0) * b / (NB - 1), len = 2 + 22 * e[b] * (0.3 + 0.7 * sz[i]) + Math.min(36, Math.abs(pv[i]) * 0.04);
          ctx.rect(px[i] - len / 2, y - 1.5, len, b < 8 ? 4 : 3);
        }
        if (any) { ctx.globalAlpha = (c % 8 + 0.5) * 0.1; ctx.fillStyle = cols[c >> 3]; ctx.fill(); }
      }
      ctx.globalAlpha = 1;
    },
  };
  return api;
})();
const bandL = new Float32Array(NBAND), bandR = new Float32Array(NBAND);
function songBands(tt) { // the song's precomputed bands at tt (linear between the 30 Hz frames) -> the field
  const B = song.bands, nf = B.length / (2 * NBAND), x = Math.min(nf - 1, Math.max(0, tt * BRATE)), i = Math.max(0, Math.min(nf - 2, Math.floor(x))), u = x - i;
  for (let b = 0; b < NBAND; b++) { const a = i * 2 * NBAND + b, z = a + 2 * NBAND;
    bandL[b] = B[a] * (1 - u) + B[z] * u; bandR[b] = B[a + NBAND] * (1 - u) + B[z + NBAND] * u; }
  field.feed(bandL, bandR);
}
function idleBands(sec) { idleSpec(sec, bandL, bandR); field.feed(bandL, bandR); }
function idleSpec(sec, bL, bR) { // no song: a gentle cloud, breathing, leaning slowly side to side
  for (let b = 0; b < NBAND; b++) {
    const m = (1 - b / 90) * (0.55 + 0.45 * Math.sin(0.7 * sec + 0.21 * b)), p = 0.1 * Math.sin(0.23 * sec + 0.04 * b) * Math.sin(0.07 * sec + 1.3)
      + 0.12 * Math.sin(2.3 * sec + 1.7 * b); // a slow lean, and a flicker that gives it width
    bL[b] = m * (1 - p); bR[b] = m * (1 + p);
  }
}

// ---------- the loudness meter under AXIS 0 // MIRROR (EBU R128 / BS.1770-4, from the decoded song, read at the song time) ----------
// The wallpaper gets no samples, so no LUFS or true peak: its readout (off by default) says what it can measure from the bands, under
// other names: the band level against the running reference over 400 ms and 3 s, the auto level's gain, the held peak, the L/R balance, the tempo
function loudPanel() {
  const sg = (x, d) => x === undefined || isNaN(x) ? '--' : (x >= 0 ? '+' : '') + x.toFixed(d);
  let v, cells, hot;
  if (WE) { const s = F ? live.st : null; v = s;
    cells = [['M', 'dB REL', s && sg(s.m, 1)], ['S', 'dB REL', s && sg(s.s, 1)], ['AUTO', 'dB', s && (live.st.agc ? sg(s.gain, 1) : 'OFF')],
      ['PEAK', 'dB REL', s && sg(Math.max(s.pk[0], s.pk[1]) + 3, 1)], ['BAL', 'dB', s && sg(s.bal, 1)], ['BPM', '', s && clockMap().bpm.toFixed(1)]];
    hot = s && Math.max(s.pk[0], s.pk[1]) + 3 > 3 ? 3 : -1;
  } else {
    v = F ? loudAt(F.tt) : null; const lu = x => x === undefined || isNaN(x) ? '--' : x < -70 ? '-INF' : x.toFixed(1);
    cells = [['M', 'LUFS', v && lu(v.m)], ['S', 'LUFS', v && lu(v.s)], ['I', 'LUFS', v && lu(v.i)],
      ['LRA', 'LU', v && (isNaN(v.lra) ? '--' : v.lra.toFixed(1))], ['TP MAX', 'dBTP', v && sg(v.tp, 1)], ['CORR', '', v && sg(v.corr, 2)]];
    hot = v && v.tp > 0 ? 4 : -1;
  }
  ctx.textAlign = 'right';
  cells.forEach(([lab, unit, val], k) => {
    const x = W - 270 - (2 - k % 3) * 150, y = 222 + Math.floor(k / 3) * 62;
    ctx.font = `13px ${MONO}`; ctx.fillStyle = T.faint + '0.45)'; ctx.fillText(unit ? `${lab} ${unit}` : lab, x, y);
    ctx.font = `22px ${MONO}`; ctx.fillStyle = k === hot ? A.magenta : v ? T.fg : T.faint + '0.35)'; ctx.fillText(val || '--', x, y + 26);
  });
  ctx.textAlign = 'left';
}

function typeLayer() {
  if (LOOK.on) return lookType();
  const strip = (x, dir) => { // mirrored code strips, top corners
    ctx.save(); ctx.translate(x, 0); ctx.scale(dir, 1);
    ctx.strokeStyle = T.fg; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 90); ctx.lineTo(0, 200); ctx.stroke();
    [8, 4, 12, 4, 6, 10, 4, 8].reduce((bx, w, i) => { if (i % 2 === 0) { ctx.fillStyle = T.fg; ctx.fillRect(bx, 100, w, 36); } return bx + w + 6; }, 22);
    [T.fg, A.violet, A.cyan, A.magenta].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(22 + i * 30, 156, 20, 20); });
    ctx.restore();
  };
  if (opt.marks && !narrow()) {
    strip(120, 1); strip(W - 120, -1);
    ctx.font = `20px ${MONO}`; ctx.fillStyle = A.cyan;
    ctx.fillText(`PHASE ${t.toFixed(2)} // 45°`, 270, 174);
    ctx.textAlign = 'right'; ctx.fillText('AXIS 0 // MIRROR', W - 270, 174); ctx.textAlign = 'left';
  }
  if (opt.loud && !narrow()) loudPanel();
  const ax = W / 2, ay = 314;
  star4(ax - 360, ay, 26, A.cyan, t * TAU); star4(ax + 360, ay, 26, A.magenta, -t * TAU);
  star4(ax - 450, ay + 80, 12, T.fg); star4(ax + 450, ay + 80, 12, T.fg);
  if (narrow() && xp.shape === 'tall') tallHead();
  txLayer(); // (the person's texts: 77-text-layer.js)
}
// a tall (9:16) export: the song's title and artist in the band above the composition (VY0 < 0), as the corner disc's caption is
// in the wide picture (it moves under the composition there, without its caption)
function tallHead() {
  if (!song || !NOW || VY0 > -240) return;
  const cx = W / 2, y = VY0 / 2 + 20, n = PL.items.length, i = song.it ? PL.items.indexOf(song.it) : -1; // (the song shown: in an XFD, each part's)
  ctx.save(); ctx.textAlign = 'center';
  ctx.font = `20px ${MONO}`; ctx.fillStyle = A.cyan;
  ctx.fillText(`NOW // ${n > 1 && i >= 0 ? `${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}` : '01'}`, cx, y - 96);
  let [p, str] = lyrFit(NOW.title || stripExt(song.name), 76, 2 * XHALF - 160); ctx.font = lyrFont(p, str); ctx.fillStyle = T.fg; ctx.fillText(str, cx, y);
  if (NOW.artist) { [p, str] = lyrFit(NOW.artist, 36, 2 * XHALF - 240); ctx.font = lyrFont(p, str); ctx.fillStyle = T.faint + '0.7)'; ctx.fillText(str, cx, y + 62); }
  ctx.fillStyle = T.faint + '0.35)'; ctx.fillRect(cx - 180, y + 104, 360, 2);
  star4(cx - 200, y + 105, 8, A.cyan); star4(cx + 200, y + 105, 8, A.magenta);
  ctx.restore();
}

function drawGuides() {
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.setLineDash([10, 8]); ctx.lineWidth = 1.5;
  ctx.strokeStyle = A.cyan; ctx.fillStyle = T.fg; ctx.font = "18px " + MONO;
  ctx.beginPath(); ctx.moveTo(-920, 0); ctx.lineTo(920, 0); ctx.moveTo(0, -540); ctx.lineTo(0, 540); ctx.stroke();
  for (const r of [200, opt.ring ? 366 : 267, 440]) {
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); ctx.fillText("R " + r, 12, -r - 6);
  }
  ctx.restore();
}

