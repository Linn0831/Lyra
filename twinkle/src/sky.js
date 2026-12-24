// The picture. This part is joined to the player's own cute look (build.mjs puts both in one scope, and a name declared here takes the place of the
// player's), so the layout is the player's: the moon's disc in the middle with the spectrum round it, the song at the top left, the tempo and its
// beats at the top right, a level tube at each side, the two waveforms, the vectorscope, the waterfall on the sea of clouds. What is new here is
// Christmas: lights on the player's ribbons, glass baubles, a garland, snow, a few pale firs in the clouds. What moves with the
// music: the lights (the drums, the notes), the spectrum, the levels. The ribbons, the baubles, the firs never jump.
const NIGHT = CUTE.night;
const RING = NIGHT.candy; NIGHT.candy = ['#86DCC6', '#BDE6B4', '#FFE6A3', '#FFB99C', '#FF8FA6']; NIGHT.acc = { violet: '#B8A8FF', violetL: '#D7CCFF', magenta: '#FF7F9C', cyan: '#8FE8CF' };
const LAY = { tall: false, x: W / 2, y: H / 2, hy: 1010, u: 1, t: 0, S: null, moon: null }; // the moon's middle, the horizon, the scale of the small text, the clock

function view(w, h, css) { // the canvas in pixels, its width on the page
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const tall = LAY.tall = w / h < 1.15;
  VS = tall ? Math.min(w / 1180, h / 1900) : Math.min(w / 1900, h / 1440); VOX = (w - W * VS) / 2; VOY = tall ? h * 0.43 - 720 * VS : (h - H * VS) / 2;
  VX0 = -VOX / VS; VY0 = -VOY / VS; VX1 = VX0 + w / VS; VY1 = VY0 + h / VS; LAY.hy = tall ? 1190 : 1010 + Math.max(0, VY1 - H) * 0.3;
  LAY.u = Math.min(tall ? 1.75 : 1.5, Math.max(1, 14 / (32 * VS * css / w)));
}
const top = v => VY0 + v, side = () => LAY.tall ? 34 : Math.min(110, 40 + (VX1 - VX0 - 1900) * 0.11);

// ---------- the player's rising notes, kept to the two sides, so that nothing passes over the spectrum
function lnRise(P) {
  if (!F || lnStill() || !song.hits) return; const LIFE = 3.6, ev = song.hits, room = (VX1 - VX0) / 2 - (LAY.tall ? 330 : 520) - 130;
  for (let j = Math.max(0, lowerBound(ev, F.tt - LIFE)); j < ev.length && ev[j].t <= F.tt; j++) { const e = ev[j], age = F.tt - e.t, r = rng(9100 + j * 7); if (r() > 0.14 + 0.3 * e.s * e.g) continue;
    const u = age / LIFE, v = r(), sd = r() < 0.5 ? -1 : 1, x0 = LAY.x + sd * ((LAY.tall ? 330 : 520) + v * room), y0 = LAY.hy + 110 + 60 * r(), ph = TAU * r(), x = x0 + Math.sin(age * 1.8 + ph) * 26, y = y0 - (380 + 330 * r()) * (1 - (1 - u) ** 1.6), s = (20 + 22 * e.s * e.g) * (0.5 + 0.5 * Math.min(1, age * 5));
    lnNote(P, x, y, j % 3, s, (r() - 0.5) * 0.4 + Math.sin(age * 2.3 + ph) * 0.12, P.candy[(j * 3) % 5], 0.85 * Math.min(1, age * 6) * (1 - Math.max(0, (u - 0.62) / 0.38))); }
}

// ---------- far away: the sky, its lights, what crosses it
function sky(P, tt) { // the player's drawn sky and its sea of clouds, each laid with its horizon on ours
  const pic = lkScene(P), hy = LAY.hy, vw = VX1 - VX0, sw = Math.sin(tt * 0.21) * 9, sh = Math.cos(tt * 0.17) * 5, s = LAY.tall ? 1.28 : Math.max((vw + 60) / W, (hy - VY0 + 30) / 1010) * 1.02;
  const x = LAY.tall ? Math.min(VX0 - 20, VX1 - 170 - 1946 * s) : W / 2 - W * s / 2, y = hy - 1010 * s + sh; if (y > VY0) { ctx.fillStyle = P.sky[0]; ctx.fillRect(VX0, VY0, vw, y - VY0 + 2); } ctx.drawImage(pic, x + sw, y, W * s, H * s); LAY.moon = [x + sw + 0.76 * W * s, y + 0.24 * H * s, 132 * s];
  if (y > VY0) { const g = ctx.createLinearGradient(0, y - 2, 0, y + 330); g.addColorStop(0, P.sky[0]); g.addColorStop(1, P.sky[0] + '00'); ctx.fillStyle = g; ctx.fillRect(VX0, y - 2, vw, 332); } // (above its top edge, more of its blue)
}
function sea(P, tt) { const s = Math.max(1, (VX1 - VX0 + 60) / W) * 1.02, y = LAY.hy - 1010 * s + Math.cos(tt * 0.17) * 5; ctx.drawImage(lkScene(P, 'sea'), W / 2 - W * s / 2 + Math.sin(tt * 0.21) * 12, y, W * s, H * s); ctx.fillStyle = P.cloud; ctx.fillRect(VX0, y + H * s - 4, VX1 - VX0, Math.max(0, VY1 - y - H * s + 8)); }
let curtains = 0;
function aurora(a, t) { // curtains of light over the horizon, drawn small and stretched, so they are soft (and only every third frame: they are slow)
  if (a < 0.01) return; const fresh = curtains++ % 3 === 0, aw = 220, ah = 130, c = cache.get('aurora') || cache.set('aurora', KIT.mk(aw, ah)).get('aurora'), g = c.getContext('2d'); if (fresh) { g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, aw, ah); g.globalCompositeOperation = 'lighter'; }
  if (fresh) for (const [col, y0, h, sp, al, ph] of [['#5CF0C0', 0.50, 0.55, 0.11, 0.62, 0], ['#FF8CCB', 0.38, 0.42, -0.08, 0.34, 2.2], ['#7E9BFF', 0.60, 0.5, 0.06, 0.30, 4.1]]) {
    const p = pic('aur' + col, 4, 128, 1, e => { const f = e.createLinearGradient(0, -64, 0, 64); f.addColorStop(0, rgba(col, 0)); f.addColorStop(0.55, rgba(col, 0.40)); f.addColorStop(0.86, rgba(col, 1)); f.addColorStop(1, rgba(col, 0)); e.fillStyle = f; e.fillRect(-2, -64, 4, 128); });
    for (let i = 0; i < aw; i++) { const u = i / aw, k = Math.sin(u * 7 + t * sp * 4 + ph) * 0.5 + Math.sin(u * 17 - t * sp * 6 + ph * 2) * 0.22, fold = 0.5 + 0.34 * Math.sin(u * 30 + k * 5 + t * sp * 9) + 0.16 * Math.sin(u * 83 + k * 9 - t * sp * 14), hh = h * ah * (0.8 + 0.3 * k);
      g.globalAlpha = al * Math.max(0, fold) * Math.min(1, Math.min(u, 1 - u) * 8 + 0.35); g.drawImage(p, i, (y0 + 0.07 * k) * ah - hh * 0.75, 1, hh); } }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(c, VX0, VY0, VX1 - VX0, LAY.hy + 90 - VY0); ctx.restore();
}
function sleigh(s, t) { // it crosses the sky on a long curve, small lights behind it
  const hw = (VX1 - VX0) / 2, y0 = LAY.tall ? top(420) : 330, pos = u => [LAY.x + lerp(-hw * 1.25, hw * 1.25, u) * s.dir, y0 + s.y * 0.6 - 120 * Math.sin(Math.PI * u) + 16 * Math.sin(u * 9)], [x, y] = pos(s.u), [x1, y1] = pos(s.u + 0.004), k = s.k * 1.15, a = Math.atan2(y1 - y, Math.abs(x1 - x)), r = KIT.rng(66);
  ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 80; i++) { const e = (i + r()) / 80, u = s.u - 0.02 - e * 0.36, w = r() - 0.5, tw = 0.5 + 0.5 * Math.sin(t * 5 + i * 2); if (u < 0) continue; const [px, py] = pos(u); put(ctx, glow(i % 3 ? C.gold : C.pink), px, py + (34 + w * 90 * e + 30 * e * e) * k, k * (0.95 - 0.7 * e) * (0.6 + 0.7 * tw), (1 - e) ** 1.3 * 0.9); }
  ctx.globalCompositeOperation = 'source-over'; ctx.save(); ctx.translate(x, y); ctx.scale(s.dir, 1); ctx.rotate(a); put(ctx, sleighPic(), 0, 0, k); ctx.restore();
}
// clouds in the shape of things, in with the player's clouds that look like instruments
Object.assign(LN_KINDS, {
  fir: r => [...lnL(r, ...lnS(260, 80, 260, 130), 26, 40), ...lnL(r, ...lnS(205, 190, 315, 190), 40), ...lnL(r, ...lnS(170, 280, 350, 280), 44), ...lnL(r, ...lnS(130, 375, 390, 375), 48), ...lnL(r, ...lnS(260, 420, 260, 470), 26)],
  cane: r => [...lnL(r, ...lnS(300, 470, 300, 200), 34), ...lnL(r, 300, 200, 300, 70, 215, 80, 34), ...lnL(r, 215, 80, 140, 90, 150, 190, 34, 28)],
  star: r => Array.from({ length: 5 }, (_, i) => { const a = -Math.PI / 2 + i * TAU / 5; return lnL(r, 260, 270, 260 + Math.cos(a) * 90, 270 + Math.sin(a) * 90, 260 + Math.cos(a) * 185, 270 + Math.sin(a) * 185, 62, 22); }).flat(),
  gift: r => [...lnL(r, ...lnS(160, 250, 360, 250), 44), ...lnL(r, ...lnS(170, 330, 350, 330), 50), ...lnL(r, ...lnS(170, 410, 350, 410), 46), ...lnRing(205, 165, 46, 28, 9, 22, 0.5), ...lnRing(315, 165, 46, 28, 9, 22, -0.5), [260, 195, 28]],
});
const LN_LAYERS = [{ y: 330, s: 0.66, a: 0.62, v: 10, kinds: ['clef', 'fir', 'bell'], off: 0 }, { y: 590, s: 0.85, a: 0.94, v: 15, kinds: ['cane', 'star', 'gift'], off: 1500 }, { y: 790, s: 1.05, a: 1, v: 22, kinds: ['quaver', 'bell'], off: 3100 }];

// ---------- far off: a few firs and one house, flat and as pale as the clouds, their feet lost in the second bank; clear of the moon and of the level tubes
const farFir = pic.bind(null, 'farfir', 200, 300, 2, g => { // three tiers, a little snow on the top one
  const b = g.createLinearGradient(0, -140, 0, 150), tier = (y0, y1, hw, col, cut) => { const e = y0 + (y1 - y0) * cut, x = hw * cut, s = 2 * x / 3; g.fillStyle = col; g.beginPath(); g.moveTo(0, y0); g.bezierCurveTo(hw * 0.10, y0 + 6, hw * 0.5, y0 + (y1 - y0) * 0.62, x, e); if (cut < 1) for (let i = 0; i < 3; i++) g.quadraticCurveTo(x - s * (i + 0.5), e + s * 0.6, x - s * (i + 1), e); else g.quadraticCurveTo(0, y1 + hw * 0.16, -hw, y1); g.bezierCurveTo(-hw * 0.5, y0 + (y1 - y0) * 0.62, -hw * 0.10, y0 + 6, 0, y0); g.fill(); };
  b.addColorStop(0, '#ADA4E4'); b.addColorStop(0.55, '#B7AEE8'); b.addColorStop(1, '#C8C0F0'); for (const [y0, y1, hw] of [[-20, 140, 92], [-82, 42, 70], [-138, -38, 47]]) tier(y0, y1, hw, b, 1); tier(-138, -38, 47, '#EFEBFF', 0.46); });
const farHouse = pic.bind(null, 'farhouse', 190, 200, 2, g => { const b = g.createLinearGradient(0, -20, 0, 96); b.addColorStop(0, '#B4ABE7'); b.addColorStop(1, '#C8C0F0'); g.fillStyle = b; g.beginPath(); g.roundRect(-52, -14, 104, 110, 5); g.fill(); g.fillRect(28, -62, 18, 40); g.fillStyle = '#EFEBFF'; g.beginPath(); g.moveTo(-72, -8); g.quadraticCurveTo(-30, -34, 0, -70); g.quadraticCurveTo(30, -34, 72, -8); g.quadraticCurveTo(0, 8, -72, -8); g.fill(); g.fillStyle = '#FFE2A0'; g.beginPath(); g.roundRect(-13, 16, 26, 28, 7); g.fill(); });
const FAR = [['fir', -1, 350, 0.62], ['fir', -1, 455, 0.92], ['house', -1, 704, 0.74], ['fir', 1, 610, 0.66], ['fir', 1, 372, 0.98], ['fir', 1, 482, 0.76]]; // what, at which side, how far in, how big
function village(S, lights) { // the shapes, or the light in the window (over the dusk)
  for (const [what, sd, x0, k] of FAR) { const x = (sd < 0 ? VX0 : VX1) - sd * (LAY.tall ? 96 + (x0 - 350) * 0.45 : side() + (x0 - 110) * Math.min(1, (VX1 - VX0) / 2560)), y = LAY.hy + (LAY.tall ? -40 : 4);
    if (what === 'fir') { if (!lights) put(ctx, farFir(), x, y - 138 * k, k); continue; } if (!lights) { put(ctx, farHouse(), x, y - 90 * k, k); continue; }
    ctx.globalCompositeOperation = 'lighter'; put(ctx, haze('#FFC46B'), x, y - 60 * k, 0.36 * k, 0.4 + 0.5 * S.dusk); ctx.globalCompositeOperation = 'source-over'; }
}

// ---------- the waterfall: the player's rows of the last 2.4 s, here as hills of snow, small lights lying on their ridges
function lkWaterfall(P) { wfFar(LAY.hy, () => hills(P)); }
const RIDGE = [], LINES = []; // the lights on the ridges and the ridges themselves, for ridgeLamps
function ridgeLamps() { // over the dusk, so that they shine in the quiet parts too; one that goes behind a nearer hill fades
  for (const [c, x, y, r, a, on, k] of RIDGE) { let v = 1; for (const [k2, x0, hw, ys] of LINES) { if (k2 >= k) continue; const p = (x - x0) / (2 * hw) * (ys.length - 1), i = Math.floor(p); if (i >= 0 && i < ys.length - 1) v = Math.min(v, smooth((lerp(ys[i], ys[i + 1], p - i) - y + 12) / 30)); } if (v > 0) lamp(c, x, y, r, a * v, on); }
}
function hills(P) {
  const ROWS = 16, SPAN = 2.4, dt = SPAN / ROWS, now = specNow(), K0 = Math.floor(now / dt), fr = now / dt - K0, N = NBAND, M = 2 * N + 2, yh = LAY.hy, yb = VY1 + 40, lv = lkWf, c0 = P.candy[4], c2 = P.candy[2], c4 = P.candy[0], S = LAY.S;
  ctx.save(); ctx.lineJoin = 'round'; const wide = LAY.tall ? 0.6 : 1; RIDGE.length = LINES.length = 0;
  for (let k = ROWS; k >= -1; k--) { const u = k < 0 ? 0 : (k + fr) / ROWS; if (u > 1 || !specAt(k < 0 ? now : (K0 - k) * dt)) continue;
    const z = (1 - u) ** 1.6, y = yh + (yb - yh) * z, hw = wfHW((640 + 1000 * z) * wide, z), fade = Math.min(1, (1 - u) / 0.15), amp = (20 + 200 * z) * fade, x0 = W / 2 - hw;
    for (let c = 0; c < 2; c++) { const sp = c ? spR : spL; let a = F ? wfLvl(sp[0], 0) : sp[0], qq = a; for (let b = 0; b < N; b++) { const nx = b + 1 < N ? (F ? wfLvl(sp[b + 1], b + 1) : sp[b + 1]) : qq; lv[c ? N + 2 + b : N - b] = (0.25 * a + 0.5 * qq + 0.25 * nx) * Math.min(1, (N - b) / 5); a = qq; qq = nx; } }
    lv[0] = lv[M] = 0; lv[N + 1] = (lv[N] + lv[N + 2]) / 2; const p = new Path2D(); p.moveTo(x0, y); let px = x0, py = y;
    for (let i = 1; i <= M; i++) { const x = x0 + i / M * 2 * hw, yy = y - lv[i] * amp; p.quadraticCurveTo(px, py, (px + x) / 2, (py + yy) / 2); px = x; py = yy; } p.lineTo(px, py);
    const fog = 0.20 + 0.60 * (1 - z), g = ctx.createLinearGradient(x0, 0, x0 + 2 * hw, 0); for (const [o, c] of [[0, c4], [0.25, c2], [0.5, c0], [0.75, c2], [1, c4]]) g.addColorStop(o, lkMix(lkMix(c, '#FFFFFF', 0.5), P.cloud, fog));
    const z2 = k <= 0 ? 0 : (1 - (k - 1 + fr) / ROWS) ** 1.6, body = new Path2D(p), foot = k <= 0 ? VY1 + 80 : yh + (yb - yh) * z2 + 6, hf = wfHW((640 + 1000 * (foot - yh) / (yb - yh)) * wide, (foot - yh) / (yb - yh)); // (down to the next hill, which is solid)
    body.lineTo(W / 2 + hf, foot); body.lineTo(W / 2 - hf, foot); body.closePath(); ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fill(body);
    const sh = ctx.createLinearGradient(0, y - amp, 0, y + 26 + 40 * z); sh.addColorStop(0, P.shade + '00'); sh.addColorStop(1, P.shade + '90'); ctx.fillStyle = sh; ctx.fill(body);
    ctx.globalAlpha = fade; ctx.strokeStyle = `rgba(255,255,255,${(0.55 + 0.45 * z).toFixed(3)})`; ctx.lineWidth = 2.5 + 6 * z; ctx.stroke(p); // (snow on the ridge)
    if (k >= 0 && (((K0 - k) % 3) + 3) % 3 === 0) { const n = 16, odd = (K0 - k) / 3; ctx.globalCompositeOperation = 'source-over'; for (let j = 0; j < n; j++) { const i = Math.round((j + 0.25 + 0.5 * (odd & 1)) / n * M), v = lv[i], x = x0 + i / M * 2 * hw, yy = y - v * amp, cc = (((j * 2 + odd) % 5) + 5) % 5, on = clamp(0.10 + 1.2 * v + (0.20 + 0.40 * S.group[cc]) * S.lit), r = (2.2 + 7.5 * z);
      RIDGE.push([cc, x, yy, r / 5.6 * (0.62 + 0.6 * on), fade * Math.min(1, 0.3 + on) * smooth((yy - yh + 10) / 90), on, k]); } }
    LINES.push([k, x0, hw, Array.from(lv, v => y - v * amp)]);
  }
  ctx.restore();
}

// ---------- the ribbons of the player's 3D layer (84-gl3d-more.js: soft loops round the whole scene, seen from inside through the player's camera), with
// Christmas lights lying on them in the place of its little stars. They wave slowly and never answer the drums; the lights do.
const RIBBONS = [ // radius, height, tilt about x and z (degrees), colour (of the spectrum's five), how the wave starts (the first, the farthest, is bare)
  [34, 4.6, 9, -30, 1, 2.6], [22, -7.0, -10, 8, 0, 1.3], [18, -2.0, -5, -10, 3, 3.9], [15, 0.9, 8, 7, 4, 0.6]];
const CAM = { d: 9, h: 0.6, p: 14 * Math.PI / 180, k: 1 / Math.tan(Math.PI / 8) }; // the player's camera
function ribbonAt(q, th, off, t) { // a point of ribbon q on the page (th: how far round, 0 straight ahead; off: how far below its upper strand)
  const [R, y0, ax, az, , ph] = q, a = th - Math.PI / 2, w = 0.9 * (Math.sin(5 * a + ph + 0.5 * t) + 0.4 * Math.sin(11 * a + ph - 0.3 * t)) - off, rr = R + 1.6 * Math.cos(3 * a + ph + 0.2 * t), x0 = rr * Math.cos(a), z0 = rr * Math.sin(a);
  const tx = (ax + 1.5 * Math.sin(t * 0.07 + ph)) * Math.PI / 180, tz = (az + 1.5 * Math.sin(t * 0.05 + 2 * ph)) * Math.PI / 180, y1 = w * Math.cos(tx) - z0 * Math.sin(tx), z = w * Math.sin(tx) + z0 * Math.cos(tx), x = x0 * Math.cos(tz) - y1 * Math.sin(tz), y = x0 * Math.sin(tz) + y1 * Math.cos(tz) + y0; // (tilted about x, then about z)
  const sp = Math.sin(CAM.p), cp = Math.cos(CAM.p), dy = y - CAM.h - CAM.d * sp, dz = z - CAM.d * cp, k = (VY1 - VY0) / 2 * CAM.k / (-dy * sp - dz * cp); return [LAY.x + x * k, LAY.y - (dy * cp - dz * sp) * k, k];
}
function ribbons(P, t) { // two strands each, a soft light round them
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  for (const q of RIBBONS) { const col = RING[q[4]], dim = q[0] > 25 ? 0.6 : 1, far = reach(q), n = 48, k = ribbonAt(q, 0, 0, t)[2], w = 0.09 * q[0] / 18 * k, S = [0, 0.32].map(off => Array.from({ length: n + 1 }, (_, i) => ribbonAt(q, far * (2 * i / n - 1), off * q[0] / 18, t)));
    const line = (g, p, back) => { for (let i = 0; i <= n; i++) { const [x, y] = p[back ? n - i : i]; i || back ? g.lineTo(x, y) : g.moveTo(x, y); } }, band = new Path2D(); line(band, S[0]); line(band, S[1], true); band.closePath(); ctx.fillStyle = rgba(col, 0.26 * dim); ctx.fill(band);
    for (const [j, al] of [[0, 0.9], [1, 0.55]]) { const p = new Path2D(); line(p, S[j]); for (const [m, a] of [[7, 0.05], [4.4, 0.09], [2.6, 0.14], [1, 1]]) { ctx.strokeStyle = rgba(col, a * al * dim); ctx.lineWidth = w * m; ctx.stroke(p); } } }
  ctx.restore();
}
const reach = q => { const half = ((VX1 - VX0) / 2 + 140) / Math.cos(q[3] * Math.PI / 180) + 500 * Math.abs(Math.sin(q[3] * Math.PI / 180)), k = (VY1 - VY0) / 2 * CAM.k; let a = 0.2; while (a < 1.5 && q[0] * Math.sin(a) / (q[0] * Math.cos(a) + CAM.d) * k < half) a += 0.02; return a; }; // how far round it leaves the page
const lampPic = c => pic('lamp' + c, 128, 128, 1.5, g => { const f = g.createRadialGradient(0, 0, 0, 0, 0, 64); for (const [o, col, a] of [[0, '#FFFFFF', 1], [0.075, '#FFFFFF', 1], [0.13, mix(C.glows[c], '#FFFFFF', 0.55), 0.95], [0.22, C.glows[c], 0.62], [0.42, C.glows[c], 0.24], [0.7, C.glows[c], 0.06], [1, C.glows[c], 0]]) f.addColorStop(o, rgba(col, a)); g.fillStyle = f; g.fillRect(-64, -64, 128, 128); }); // a light: white in the middle, its colour all round
function lamps(S, t) { // the lights on the ribbons, one after another along each
  const gap = LAY.tall ? 120 : 150, half = (VX1 - VX0) / 2, L = []; for (const q of RIBBONS.slice(1).reverse()) { const far = reach(q), n = Math.round(2 * half / gap); for (let i = 0; i < n; i++) L.push([q, far * (2 * (i + 0.5) / n - 1)]); }
  for (const [i, [q, th]] of L.entries()) { const c = i % 5, [x, y] = ribbonAt(q, th, 0, t), near = smooth((Math.hypot(x - LAY.x, y - LAY.y) - 400) / 90), on = S.bulb({ i: i / L.length * 168, c }); if (near <= 0) continue; // (none on the spectrum)
    ctx.globalAlpha = 0.55 * near; ctx.fillStyle = mix(C.bulbs[c], '#FFFFFF', 0.4); ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; if (on > 0.02) lamp(c, x, y, 0.9 + 0.75 * on, near * Math.min(1, 0.3 + on), on); }
}
function lamp(c, x, y, k, a, on) { // (over the snow its colour lies on the white; against the sky it also adds to the dark)
  if (y < LAY.hy - 40) { ctx.globalCompositeOperation = 'lighter'; put(ctx, haze(C.glows[c]), x, y, k * 0.75, a * 0.30 * on); ctx.globalCompositeOperation = 'source-over'; } put(ctx, lampPic(c), x, y, k, a);
}
const bulbPic = c => pic('bulb' + c, 30, 44, 3, g => { // a small glass bulb, hanging from its cap
  g.fillStyle = '#4E8F86'; g.beginPath(); g.roundRect(-4.5, -19, 9, 9, 2.5); g.fill(); const f = g.createLinearGradient(-8, -10, 8, 14); f.addColorStop(0, mix(C.bulbs[c], '#FFFFFF', 0.55)); f.addColorStop(0.5, C.bulbs[c]); f.addColorStop(1, mix(C.bulbs[c], '#6A4FB8', 0.3));
  g.fillStyle = f; g.beginPath(); g.moveTo(-4, -10); g.bezierCurveTo(-13, -2, -10, 13, 0, 17); g.bezierCurveTo(10, 13, 13, -2, 4, -10); g.fill(); g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(-4, -2, 1.8, 4, 0.3, 0, TAU); g.fill(); });
// ---------- the middle, as the player has it: the moon's disc in its white rim, the spectrum close round it
function middle(P, S, t) {
  const kick = lkKick(), N = NBAND / 2, still = lnStill(), bt = still ? 0 : lkBeats(lkTime()), sw = still ? 0 : Math.sin(Math.PI * bt), lvl = (b, i) => Math.sqrt(Math.min(1, Math.max(0, Math.max(b[2 * i], b[2 * i + 1])) * (1 + i / N)));
  if (!specAt(specNow(), spectrumLeft, spectrumRight)) { spectrumLeft.fill(0); spectrumRight.fill(0); } const band = [0, 0, 0]; for (const b of [spectrumLeft, spectrumRight]) for (let i = 0; i < N; i++) band[Math.min(2, Math.floor(i * 3 / N))] += lvl(b, i) / (2 * N / 3);
  ctx.save(); ctx.translate(LAY.x, LAY.y); ctx.lineCap = 'round'; { const g = ctx.createRadialGradient(0, 0, 200, 0, 0, 400); g.addColorStop(0, P.blush + (0.30 + 0.3 * kick).toFixed(3) + ')'); g.addColorStop(1, P.blush + '0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 400, 0, TAU); ctx.fill(); }
  const R0 = 236, LIM = 150; for (const sd of [-1, 1]) { const b = sd < 0 ? spectrumLeft : spectrumRight; for (let i = 0; i < N; i++) { const a = Math.PI / 2 - sd * (i + 0.5) * Math.PI / N, v = lvl(b, i), len = 10 + v * LIM + kick * 8, c = Math.cos(a), s = Math.sin(a);
    ctx.strokeStyle = lkCandy({ candy: RING }, i / (N - 1)); ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(c * R0, s * R0); ctx.lineTo(c * (R0 + len), s * (R0 + len)); ctx.stroke(); } }
  const bd = lkBadge(P); ctx.drawImage(bd, -bd.width / 2, -bd.height / 2); ctx.save(); const e = 1 - (1 - (bt - Math.floor(bt))) ** 3; ctx.rotate((Math.floor(bt) + e) * TAU / 32); ctx.setLineDash([2, 16]); ctx.lineWidth = 6; ctx.strokeStyle = '#8F8AD9'; ctx.beginPath(); ctx.arc(0, 0, 188, 0, TAU); ctx.stroke(); ctx.restore(); ctx.setLineDash([]);
  ctx.save(); ctx.translate(0, -7 * kick); ctx.rotate(0.13 * sw); const a = lkBadgeArt(P, 'moon'); ctx.drawImage(a, -a.width / 2, -a.height / 2); ctx.restore();
  [[0.6, 118, 30, RING[4]], [-0.05, 146, 16, RING[0]], [-1.62, 128, 12, P.star]].forEach(([a0, d, z, col], i) => { const w = a0 + t * 0.18; lkStar(ctx, Math.cos(w) * d, Math.sin(w) * d, z * (0.75 + 0.9 * band[i]), col, t * 0.12 + i); }); ctx.restore(); // (the player's three little stars, each with its part of the spectrum)
}

// ---------- the sound's own parts, as the player has them, dressed for the night
function lkWaves(P) { // the two waveforms as ribbons flowing in towards the moon, a light here and there
  if (LAY.tall) return; const a0 = side() + 130, len = Math.min(560, (VX1 - VX0) / 2 - 480 - a0), step = 8, ym = LAY.y; if (len < 130) return;
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; for (const [a, dir, c] of [[VX0 + a0, 1, 0], [VX1 - a0, -1, 1]]) { const ch = F ? (c ? song.chR : song.chL) : null, p = new Path2D(), dots = []; let px = a, py = ym; p.moveTo(px, py);
    for (let s = step; s <= len; s += step) { const u = s / len, x = a + dir * s, env = Math.sin(Math.PI * u) ** 0.7, v = ch ? scope(ch, F.tt - u * SCOPE, step * SCOPE / len) * 150 : 34 * Math.sin(s / 26 - TAU * 0.5 * idleSec) * (0.7 + 0.3 * Math.sin(s / 71)), yy = ym + Math.max(-90, Math.min(90, v)) * env; p.quadraticCurveTo(px, py, (px + x) / 2, (py + yy) / 2); px = x; py = yy; if (s % 80 === 40) dots.push([x, yy]); }
    p.lineTo(px, py); const g = ctx.createLinearGradient(a, 0, a + dir * len, 0); g.addColorStop(0, RING[4]); g.addColorStop(0.5, RING[2]); g.addColorStop(1, RING[0]); ctx.strokeStyle = P.glow + '0.45)'; ctx.lineWidth = 16; ctx.stroke(p); ctx.strokeStyle = g; ctx.lineWidth = 6; ctx.stroke(p);
    dots.forEach(([x, y], i) => { const k = LAY.S.group[i % 5]; put(ctx, glow(C.glows[i % 5]), x, y, 1.1, 0.35 + 0.6 * k); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(x, y, 6.5, 0, TAU); ctx.fill(); }); } ctx.restore();
}
function lkMeters(P) { // the two levels as candy canes: the stripes fill from the foot, a star holds the peak of the last 1.5 s, the light at the crook goes red when the channel clips
  const tall = LAY.tall, h = tall ? 400 : 500, w = 28, y1 = LAY.y + h / 2 + 30, y0 = y1 - h, R = tall ? 0 : 30; ctx.save(); ctx.textAlign = 'center'; ctx.lineCap = 'round';
  for (const [sd, c, lab] of [[-1, 0, 'L'], [1, 1, 'R']]) { const x = (sd < 0 ? VX0 : VX1) - sd * (side() + (tall ? 12 : 54)), lvl = Math.min(1, F ? dbF(at(c ? song.f.mR : song.f.mL, F.tt)) : 0.45 + 0.2 * Math.sin(idleSec * 2.1 + c)), hold = Math.min(1, F ? dbF(holdDb(c ? song.f.pR : song.f.pL, F.tt)) : lvl + 0.08), clip = F && F.tt >= song.clip0[c];
    const cane = new Path2D(); cane.moveTo(x, y1 - w / 2); cane.lineTo(x, y0); if (!tall) { cane.arc(x - sd * R, y0, R, sd < 0 ? Math.PI : 0, sd < 0 ? 0 : Math.PI, sd > 0); cane.lineTo(x - sd * 2 * R, y0 + 22); }
    ctx.strokeStyle = P.glow + '0.95)'; ctx.lineWidth = w + 18; ctx.stroke(cane); ctx.strokeStyle = 'rgba(64,60,138,0.96)'; ctx.lineWidth = w + 10; ctx.stroke(cane); ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = w; ctx.stroke(cane);
    ctx.save(); const fh = Math.max(w, h * lvl); ctx.beginPath(); ctx.roundRect(x - w / 2, y1 - fh, w, fh, w / 2); ctx.clip(); ctx.fillStyle = '#FFF8F4'; ctx.fillRect(x - w, y1 - h - 40, 2 * w, h + 60); const g = ctx.createLinearGradient(0, y1, 0, y0); g.addColorStop(0, '#E8557A'); g.addColorStop(0.75, '#FF7F9C'); g.addColorStop(1, '#FFC27A'); ctx.fillStyle = g;
    for (let i = -1; i < h / 32 + 1; i++) { const yy = y1 - i * 32; ctx.beginPath(); ctx.moveTo(x - w / 2 - 1, yy); ctx.lineTo(x + w / 2 + 1, yy - 20); ctx.lineTo(x + w / 2 + 1, yy - 37); ctx.lineTo(x - w / 2 - 1, yy - 17); ctx.fill(); } ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(x - w / 2 + 5, y0, 4, h); ctx.restore();
    lkStar(ctx, x, y1 - Math.max(w / 2, h * hold), 17, P.star); if (!tall) { const bx = x - sd * 2 * R, by = y0 + 60; put(ctx, glow(clip ? '#FF5F92' : '#FFC45E'), bx, by, 1.8, 0.7); put(ctx, bulbPic(clip ? 1 : 0), bx, by, 1.1); }
    ctx.font = cuteFont(30 * Math.min(1.3, LAY.u)); ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = '#403C8A'; ctx.strokeText(lab, x, y1 + 58); ctx.fillStyle = T.fg; ctx.fillText(lab, x, y1 + 58); } ctx.restore();
}
function lookScope() { // the vectorscope inside a glass bauble, on a ribbon from the garland
  const P = LOOK.on, tall = LAY.tall, R = tall ? 92 : 112, cx = tall ? VX0 + 150 : VX0 + side() + 262, cy = tall ? top(330) : top(404), N = 480, gn = R * 0.6, a = lnStill() ? 0 : 0.018 * Math.sin(LAY.t * 0.7);
  ctx.save(); ctx.translate(cx, top(0)); ctx.rotate(a); ctx.translate(0, cy - top(0)); ctx.strokeStyle = '#FFE3B0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, top(20) - cy); ctx.lineTo(0, -R * 1.28); ctx.stroke();
  const f = ctx.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R * 1.05); f.addColorStop(0, 'rgba(120,122,206,0.92)'); f.addColorStop(0.55, 'rgba(66,68,150,0.94)'); f.addColorStop(1, 'rgba(48,46,122,0.96)'); ctx.fillStyle = f; ctx.strokeStyle = P.glow + '0.95)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill(); ctx.stroke();
  const cap = ctx.createLinearGradient(-R * 0.2, 0, R * 0.2, 0); cap.addColorStop(0, '#FFE9B8'); cap.addColorStop(0.5, C.gold); cap.addColorStop(1, '#D99A55'); ctx.fillStyle = cap; ctx.beginPath(); ctx.roundRect(-R * 0.2, -R * 1.17, R * 0.4, R * 0.2, 5); ctx.fill(); ctx.strokeStyle = C.gold; ctx.beginPath(); ctx.arc(0, -R * 1.24, R * 0.09, 0, TAU); ctx.stroke();
  ctx.setLineDash([1, 12]); ctx.lineCap = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = P.ink2; ctx.globalAlpha = 0.6; ctx.beginPath(); for (const e of [0, Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4]) { const c = Math.cos(e) * (R - 16), s = Math.sin(e) * (R - 16); ctx.moveTo(-c, -s); ctx.lineTo(c, s); } ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R - 8, 0, TAU); ctx.clip(); const dots = [new Path2D(), new Path2D()]; for (let i = 0; i < N; i++) { let l, r; if (F) { const j = Math.floor((F.tt - 0.04 * (1 - i / N)) * song.sr); l = song.chL[j] || 0; r = song.chR[j] || 0; } else { const u = idleSec - 0.6 * (1 - i / N); l = 0.6 * Math.sin(TAU * 1.3 * u) * Math.cos(0.4 * u); r = 0.6 * Math.sin(TAU * 1.3 * u + 1.1 + 0.6 * Math.sin(0.23 * u)) * Math.cos(0.4 * u); }
    const x = (r - l) * gn * 1.6, y = -(l + r) * gn, d = dots[i < N * 0.7 ? 0 : 1]; d.moveTo(x + 3, y); d.arc(x, y, 3, 0, TAU); } ctx.globalAlpha = 0.65; ctx.fillStyle = P.candy[0]; ctx.fill(dots[0]); ctx.globalAlpha = 0.95; ctx.fillStyle = P.candy[4]; ctx.fill(dots[1]); ctx.globalAlpha = 1; ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.ellipse(-R * 0.52, -R * 0.56, R * 0.17, R * 0.09, -0.75, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, R * 0.88, 0.4, 1.2); ctx.stroke(); ctx.restore();
}
function pill(P, x, y, w, h, seed) { // the player's label, with snow lying on it
  ctx.fillStyle = P.card + '0.86)'; ctx.strokeStyle = P.glow + '0.95)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill(); ctx.stroke();
  const r = KIT.rng(seed), n = Math.max(3, Math.round(w / 62)), a = x + h * 0.36, b = x + w - h * 0.36, s = (b - a) / n; for (const [dy, c] of [[3.5, '#C9C1F2'], [0, '#FFFFFF']]) { ctx.fillStyle = c; ctx.beginPath(); const q2 = KIT.rng(seed); for (let i = 0; i < n; i++) { const e = Math.sin(Math.PI * (i + 0.5) / n) ** 0.5; ctx.ellipse(a + s * (i + 0.5), y - 1 + dy, s * 0.68, (7 + 6 * q2()) * (0.55 + 0.45 * e), 0, 0, TAU); ctx.closePath(); } ctx.fill(); } void r;
}
function lookType() { // the song's name (top left), the tempo and the beats, the loudness (top right); on a phone one above the other, in the middle
  const P = LOOK.on, u = LAY.u, tall = LAY.tall, m = side(); ctx.save(); ctx.textBaseline = 'middle';
  { const h = 72 * u, most = tall ? VX1 - VX0 - 2 * m - 130 * u : Math.min(900, (VX1 - VX0) / 2 - 420), ar = NOW.artist || ''; ctx.font = cuteFont(32 * u); const ti = lkClip(NOW.title, most), tw = ctx.measureText(ti).width; ctx.font = cuteFont(24 * u, 500); const aw = ar && !tall ? ctx.measureText(ar).width + 28 * u : 0, w = 96 * u + tw + aw + 14 * u, x = tall ? LAY.x - w / 2 : VX0 + m, y = tall ? top(150) : top(96);
    pill(P, x, y, w, h, 5); ctx.fillStyle = A.magenta; ctx.beginPath(); ctx.arc(x + h / 2, y + h / 2, 23 * u, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.font = cuteFont(26 * u); ctx.textAlign = 'center'; ctx.fillText('♪', x + h / 2, y + h / 2 + 1); ctx.textAlign = 'left'; ctx.fillStyle = T.fg; ctx.font = cuteFont(32 * u); ctx.fillText(ti, x + 78 * u, y + h / 2 + 2); if (aw) { ctx.fillStyle = P.ink2; ctx.font = cuteFont(24 * u, 500); ctx.fillText(ar, x + 78 * u + tw + 24 * u, y + h / 2 + 3); } }
  if (song && song.map) { // one small bauble a beat; the one that sounds is lit
    const n = meter().n; let beat = -1; if (F) try { beat = barOf(F.tt)[1] - 1; } catch (e) { /* before the first beat */ } const v = tall ? u * 0.86 : u, gap = 44 * v, bpm = `${Math.round(song.map.bpm)} BPM`, h = 72 * v; ctx.font = cuteFont(26 * v); const tw = ctx.measureText(bpm).width, w = tw + 74 * v + n * gap, x = tall ? LAY.x - w / 2 : VX1 - m - w, y = tall ? top(150 + 72 * u + 34) : top(96);
    pill(P, x, y, w, h, 9); ctx.fillStyle = T.fg; ctx.textAlign = 'left'; ctx.fillText(bpm, x + 30 * v, y + h / 2 + 2);
    for (let i = 0; i < n; i++) { const bx = x + tw + 74 * v + i * gap, on = i === beat, c = [1, 2, 4, 2][i % 4], by = y + h / 2; if (on) { put(ctx, glow(C.glows[c]), bx, by, 1.9 * v, 1); } ctx.fillStyle = on ? mix(C.bulbs[c], '#FFFFFF', 0.35) : mix(C.bulbs[c], '#3A3C86', 0.45); ctx.beginPath(); ctx.arc(bx, by + 2 * v, 12 * v, 0, TAU); ctx.fill(); ctx.fillStyle = C.gold; ctx.fillRect(bx - 4 * v, by - 14 * v, 8 * v, 5 * v); }
    if (F && !tall) { const o = loudAt(F.tt), lu = q2 => q2 === undefined || isNaN(q2) ? '--' : q2 < -70 ? '-∞' : q2.toFixed(1), txt = `S ${lu(o && o.s)}  ·  I ${lu(o && o.i)} LUFS`; ctx.font = cuteFont(22 * u); const w2 = ctx.measureText(txt).width + 44 * u, x2 = VX1 - m - w2, y2 = top(96) + 72 * u + 26; ctx.fillStyle = P.card + '0.86)'; ctx.strokeStyle = P.glow + '0.95)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(x2, y2, w2, 54 * u, 27 * u); ctx.fill(); ctx.stroke(); ctx.fillStyle = P.ink2; ctx.fillText(txt, x2 + 22 * u, y2 + 28 * u); } }
  ctx.restore();
}

// ---------- near: the garland along the top, the baubles that hang from it (in the place of the player's planets), the snow
const swagPic = pic.bind(null, 'swag', 620, 190, 1.6, g => { // one loop of fir between two bows
  g.translate(0, -70); const r = KIT.rng(77), Y = x => 62 * (1 - (x / 300) ** 2), tufts = []; for (let x = -312; x <= 312; x += 15) for (const o of [-1, 1]) tufts.push([x + 8 * r(), Y(x) + 6 * (r() - 0.5), o * (0.75 + 0.5 * r()) + (x > 0 ? 0.2 : -0.2), 34 + 18 * r(), 1 + Math.floor(3 * r())]);
  for (const layer of [0, 1]) for (const [x, y, a, l, c] of tufts) if ((c > 1 ? 1 : 0) === layer) { g.save(); g.translate(x, y); g.rotate(a > 0 ? a : Math.PI + a); g.strokeStyle = C.leaf[c]; g.lineCap = 'round'; g.lineWidth = 7; g.beginPath(); g.moveTo(-6, 0); g.lineTo(l, 0); g.stroke(); g.lineWidth = 4.5; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(i * l / 5, 0); g.lineTo(i * l / 5 + 13, s * (17 - i * 2)); g.stroke(); } g.restore(); }
  for (let i = 0; i < 30; i++) { const x = -300 + i * 20.5; g.fillStyle = i % 4 ? '#FFFFFF' : '#E3DDFB'; g.beginPath(); g.ellipse(x, Y(x) - 13 - 3 * r(), 15 + 8 * r(), 7 + 4 * r(), 0, 0, TAU); g.fill(); } });
const bowPic = pic.bind(null, 'bow', 110, 110, 2, g => { g.translate(0, -8); bow(g, 34, C.berry); });
const HANGS = [[-655, 300, 86, 0], [-470, 176, 50, 4, 1], [470, 214, 70, 3, 1], [604, 128, 40, 6]], HANGT = [[330, 340, 78, 0], [470, 470, 52, 3]]; // from the moon's middle, from the top; how big, which one; 1: it makes room for the last words
function garland(S, t, room) {
  const wide = LAY.tall ? 0.72 : 1, L = 600 * wide, n = Math.ceil((VX1 - VX0) / 2 / L + 0.5); ctx.globalAlpha = 1; const still = lnStill();
  for (const [dx, y, r, b, up] of LAY.tall ? HANGT : HANGS) { const x = LAY.x + dx; if (x > VX1 + r || (!LAY.tall && x - r < VX0 + side() + 390)) continue; // (not on the vectorscope's place)
     const a = still ? 0 : 0.022 * Math.sin(t * 0.6 + dx), len = y - (up ? 360 * smooth(room) : 0); ctx.save(); ctx.translate(x, top(0)); ctx.rotate(a); ctx.strokeStyle = '#FFE3B0'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(0, Math.max(20, len - r * 1.2)); ctx.stroke(); ctx.globalCompositeOperation = 'lighter'; put(ctx, haze(BALLS[b][0]), 0, len, r / 52, 0.20 + 0.18 * S.group[b % 5]); ctx.globalCompositeOperation = 'source-over'; put(ctx, ballPic(b), 0, len - r * 0.12, r); ctx.restore(); }
  for (let i = -n; i <= n; i++) { const x = LAY.x + i * L; if (x + L < VX0 || x - L > VX1) continue; put(ctx, swagPic(), x, top(56 * wide), wide); }
  ctx.globalCompositeOperation = 'lighter'; let id = 0; for (let i = -n; i <= n; i++) for (let j = 0; j < 9; j++, id++) { const u = (j + 0.5) / 9 * 2 - 1, x = LAY.x + (i + u / 2) * L, y = top((14 + 62 * (1 - u * u)) * wide); if (x < VX0 - 40 || x > VX1 + 40) continue; const c = id % 5, v = S.stringOn(id, 0); put(ctx, glow(C.glows[c]), x, y, 1.7, 0.95 * v); put(ctx, glow('#FFFFFF'), x, y, 0.62, 0.3 + 0.6 * v); } ctx.globalCompositeOperation = 'source-over';
  for (let i = -n; i <= n; i++) { const x = LAY.x + (i + 0.5) * L; if (x > VX0 - 60 && x < VX1 + 60) put(ctx, bowPic(), x, top(20 * wide), wide * 1.1); }
}
function snow(S, near) { // sheets of it, the near one big and soft
  const r = KIT.rng(near ? 4040 : 80808), vw = VX1 - VX0 + 200, vh = VY1 - VY0 + 200, area = vw * vh / 4.4e6, n = Math.round((near ? 26 : 230) * area * S.snow), T2 = S.snowT;
  for (let i = 0; i < n; i++) { const d = near ? 1.5 + 1.1 * r() : 0.4 + 0.95 * r() * r(), x0 = r(), y0 = r(), sw = r(), ph = r() * TAU, sz = 3 + 5 * d * d; let x = x0 * vw + T2 * (22 + 16 * sw) * d + Math.sin(T2 * 0.6 + ph) * 34 * d, y = y0 * vh + T2 * (64 + 40 * sw) * d; x = ((x % vw) + vw) % vw + VX0 - 100; y = ((y % vh) + vh) % vh + VY0 - 100;
    if (near) put(ctx, haze('#FFFFFF'), x, y, sz * 1.5 / 128, 0.5); else if (i % 6 === 0 && d > 0.6) put(ctx, flakePic(i % 4 ? 0 : 1), x, y, sz / 8, 0.9, T2 * 0.3 + ph); else { ctx.fillStyle = `rgba(255,255,255,${(0.45 + 0.4 * Math.min(1, d)).toFixed(2)})`; ctx.beginPath(); ctx.arc(x, y, sz * 0.62, 0, TAU); ctx.fill(); } }
}
function sign(on, t, still) { // the words over the moon at the end of the song
  if (on <= 0) return; const one = (s, x, y, k, o) => word(ctx, s, x, y, k, o, t, still), w = s => lettered(s).w;
  if (LAY.tall) { const k = Math.min(1.0, (VX1 - VX0) * 0.80 / w('Christmas')); one('Merry', LAY.x - w('Merry') * k / 2, top(560), k, on); one('Christmas', LAY.x - w('Christmas') * k / 2, top(560) + 205 * k, k, on * 1.2 - 0.2); return; }
  const k = 0.68, gap = 46, a = w('Merry') * k, b = w('Christmas') * k, x = LAY.x - (a + gap + b) / 2; one('Merry', x, top(262), k, on); one('Christmas', x + a + gap, top(262), k, on * 1.2 - 0.2);
}

// ---------- a frame, back to front
function draw(tt, S, o) { // tt: the song's time, or null with no song on; S: the show's state (show.js); o: { clock, sign, still }
  const P = lookOn(), t = o.still ? 6 : o.clock; idleSec = o.still ? 6 : o.clock; LAY.S = S; LAY.t = t; F = tt === null || !song ? null : features(Math.min(tt, song.dur)); const lt = F ? F.tt : idleSec, kick = lkKick();
  ctx.setTransform(VS, 0, 0, VS, VOX, VOY); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; sky(P, t); aurora(S.aurora * 0.55, t);
  for (const b of S.bursts) KIT.burst(ctx, b, LAY.x + b.x * (VX1 - VX0) / 2, (LAY.tall ? 250 : 520) + b.y, 1.45); lnBack(P, t, 0); lkDrift(P, t, 'far'); lnBack(P, t, 1); sea(P, t); village(S, false);
  { const g = ctx.createRadialGradient(LAY.x, LAY.y, 60, LAY.x, LAY.y, 900); g.addColorStop(0, P.glow + (0.20 + 0.12 * kick).toFixed(3) + ')'); g.addColorStop(1, P.glow + '0)'); ctx.fillStyle = g; ctx.fillRect(VX0, VY0, VX1 - VX0, VY1 - VY0); }
  ribbons(P, t); lnNear(P); lkDrift(P, t, 'near'); lkWaterfall(P); if (S.dusk > 0.01) { ctx.fillStyle = `rgba(24,22,88,${S.dusk.toFixed(3)})`; ctx.fillRect(VX0, VY0, VX1 - VX0, VY1 - VY0); const [mx, my, mr] = LAY.moon; ctx.globalCompositeOperation = 'lighter'; put(ctx, haze('#FFE9C4'), mx, my, mr / 58, S.dusk * 0.9); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(0.8, S.dusk * 2.2); ctx.fillStyle = P.moon; ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; } village(S, true); ridgeLamps(); lamps(S, t); if (S.sleigh) sleigh(S.sleigh, t); // (the dusk; the moon shines on through it)
  lkTwinkles(P, lt); snow(S, false); lkWaves(P); lkMeters(P); middle(P, S, t); lookBursts(); sign(o.sign || 0, t, o.still); garland(S, t, o.sign || 0); lookScope(); lookType(); snow(S, true); ctx.setTransform(1, 0, 0, 1, 0, 0);
}
async function hear(buf, map, cancelled) { // the player's analysis of a decoded song; map: { bpm, first } when the tempo is known
  const s = await analyseSliced(buf, cancelled); if (s && map) s.map = { beats: null, bpm: map.bpm, first: map.first || 0 }; return s;
}
const use = (s, title, artist) => { song = s; NOW.title = title; NOW.artist = artist || ''; };
function outline(n) { // the song's loudness in n columns, for the position strip
  if (!song) return null; const d = song.f.db, o = new Float32Array(n); for (let i = 0; i < n; i++) { let m = -90; for (let j = Math.floor(i / n * d.length), e = Math.max(j + 1, Math.floor((i + 1) / n * d.length)); j < e; j++) if (d[j] > m) m = d[j]; o[i] = Math.min(1, Math.max(0.03, (m + 42) / 38)); } return o;
}
const WARM = [() => lkScene(NIGHT), sleighPic, farFir, farHouse, swagPic, bowPic, () => flakePic(0), () => flakePic(1), ...[0, 1, 2, 3, 4, 5, 6].map(k => () => ballPic(k)), ...['clef', 'fir', 'bell', 'cane', 'star', 'gift', 'quaver'].map(k => () => lnCloudPic(NIGHT, k))]; // (what is drawn once: the page has it done before the first song)
