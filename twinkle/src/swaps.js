// Christmas, the half of it that is drawn here (the other half: swaps.mjs). A name of the player's declared here takes its place.
function farSnow(P, tt) { // small and pale, falling slowly behind the clouds and the moon's disc
  const n = Math.round(220 * +opt.csnow * (VX1 - VX0) / W), r = rng(1224), h = VY1 - VY0 + 60, t = lnStill() ? 0 : tt; ctx.fillStyle = '#FFFFFF';
  for (let d = 0; d < 5; d++) { ctx.globalAlpha = 0.30 + 0.42 * (d + 0.5) / 5; ctx.beginPath(); // (five depths, each drawn at one go)
    for (let i = d; i < n; i += 5) { const z = (d + r()) / 5, x0 = VX0 + r() * (VX1 - VX0), off = r() * h, ph = TAU * r(), x = x0 + Math.sin(t * 0.4 + ph) * (10 + 16 * z), y = VY0 - 30 + (t * (16 + 26 * z) + off) % h, q = 2.4 + 3.4 * z; ctx.moveTo(x + q, y); ctx.arc(x, y, q, 0, TAU); } ctx.fill(); }
  ctx.globalAlpha = 1;
}
// the bubbles are flakes of snow, near: as many, as big, swaying as they did, falling slowly
const flakePic = (P, s, m) => lkCached(`flake-${s.toFixed(1)}-${P.name}`, 4 * m, 4 * m, g => { // a crystal of six arms, drawn with the bubbles' line
  g.scale(2, 2); g.translate(m, m); g.lineCap = 'round'; g.strokeStyle = P.glow + '0.95)'; g.lineWidth = Math.max(2.6, s * 0.13); g.beginPath();
  for (let k = 0; k < 6; k++) { const c = Math.cos(k * TAU / 6), q = Math.sin(k * TAU / 6), at = (u, v) => [c * u * s - q * v * s, q * u * s + c * v * s]; g.moveTo(0, 0); g.lineTo(...at(1, 0)); g.moveTo(...at(0.86, 0.26)); g.lineTo(...at(0.6, 0)); g.lineTo(...at(0.86, -0.26)); }
  g.stroke(); });
function lkBubbles(P, tt, kick) {
  const n = Math.round(30 * +opt.cbubble), r = rng(808), span = VY1 - VY0 + 260; ctx.save();
  for (let i = 0; i < n; i++) { const rr = 10 + 30 * r() * r(), speed = 16 + 26 * r(), x0 = VX0 + r() * (VX1 - VX0), off = r() * span, sw = 20 + 40 * r(), ph = TAU * r(), s = rr * 0.9 + 4, still = lnStill();
    const y = VY0 - 130 + (((still ? 0 : tt) * speed + off) % span), x = x0 + Math.sin(tt * 0.5 + ph) * sw; ctx.globalAlpha = 0.9 * Math.min(1, Math.max(0, (VY1 - y) / 200)); ctx.save(); ctx.translate(x, y); ctx.rotate(ph + (still ? 0 : tt * 0.12 * (i % 2 ? 1 : -1))); const m = Math.ceil(s) + 6; ctx.drawImage(flakePic(P, s, m), -m, -m, 2 * m, 2 * m); ctx.restore(); }
  ctx.restore();
}
Object.assign(LN_KINDS, { // the clouds' new shapes, of the same puffs as the instruments
  fir: r => [...lnL(r, ...lnS(260, 96, 260, 140), 24, 40), ...lnL(r, ...lnS(204, 196, 316, 196), 36), ...lnL(r, ...lnS(164, 292, 356, 292), 40), ...lnL(r, ...lnS(118, 394, 402, 394), 44), ...lnL(r, ...lnS(260, 200, 260, 390), 52), ...lnL(r, ...lnS(190, 345, 330, 345), 32), ...lnL(r, ...lnS(260, 440, 260, 480), 26)],
  snowman: r => [...lnRing(260, 372, 66, 54, 11, 50), [260, 372, 84], ...lnRing(260, 212, 32, 28, 9, 40), [260, 212, 52], ...lnL(r, ...lnS(196, 142, 324, 142), 15), ...lnL(r, ...lnS(234, 104, 286, 104), 26), ...lnL(r, ...lnS(168, 322, 92, 262), 15, 11), ...lnL(r, ...lnS(352, 322, 428, 262), 15, 11)],
  gift: r => [...lnL(r, ...lnS(150, 226, 370, 226), 38), ...lnL(r, ...lnS(166, 318, 354, 318), 50), ...lnL(r, ...lnS(166, 408, 354, 408), 48), ...lnL(r, ...lnS(176, 268, 344, 268), 30), ...lnRing(202, 142, 42, 26, 9, 21, 0.5), ...lnRing(318, 142, 42, 26, 9, 21, -0.5), [260, 172, 27]] });
function cloudMarks(P, g, k, soft) { // the touch of shadow that tells what it is, and a little of the candy colours, as the headphones have it
  const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }, line = (w, ...p) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(...p.slice(2)); g.stroke(); }, tint = (i, u) => { g.fillStyle = g.strokeStyle = lkMix(P.cloud, i < 0 ? P.star : P.candy[i], u); };
  if (k === 'snowman') { dot(240, 204, 8); dot(280, 204, 8); dot(260, 330, 9); dot(260, 372, 9); dot(260, 414, 9); tint(0, 0.4); line(20, 200, 254, 260, 296, 320, 254); line(18, 300, 272, 316, 300, 312, 330); dot(260, 226, 7); }
  if (k === 'gift') { tint(0, 0.34); line(26, 260, 206, 260, 320, 260, 446); tint(4, 0.3); g.strokeStyle = soft; line(6, 128, 268, 260, 282, 392, 268); }
  if (k === 'fir') { line(7, 196, 232, 260, 256, 324, 232); line(7, 152, 332, 260, 358, 368, 332); [[226, 210], [292, 286], [196, 312], [330, 384], [244, 396], [166, 412]].forEach(([x, y], i) => { tint([0, 2, 4][i % 3], 0.42); dot(x, y, 12); }); tint(-1, 0.9); lkStar(g, 260, 62, 40, g.fillStyle, 0); }
  g.fillStyle = g.strokeStyle = soft;
}
function moonAt() { const a = (VX1 - VX0) / (VY1 - VY0); return a < 1.2 ? [1095, 350, 84] : a > 2.45 ? [W * 0.77, 520, 104] : [W * 0.76, H * 0.285, 132]; } // (a strip, as over the open settings: lower and smaller, for the hat's sake) [x, y, radius] in the sky's picture: in an upright window it would be out of sight at the right, so there it is a smaller one at the left
function moonHat(P, g, mx, my, r) { // a soft hat, a little askew, its tip fallen over to the right (a cloud of the sky's own is at its left); the red a rose one, of the palette
  const puff = (y, cs) => { g.beginPath(); for (const [x, y0, q] of cs) { g.moveTo((x + q) * r, (y0 + y * q) * r); g.arc(x * r, (y0 + y * q) * r, q * r, 0, TAU); } g.fill(); }, c = (...p) => g.bezierCurveTo(...p.map(v => v * r));
  g.save(); g.translate(mx, my); g.rotate(0.14); g.lineCap = g.lineJoin = 'round';
  const red = g.createLinearGradient(0.7 * r, -1.7 * r, -0.7 * r, -0.7 * r); red.addColorStop(0, '#FFB0C6'); red.addColorStop(1, '#F2809F'); g.fillStyle = red;
  g.beginPath(); g.moveTo(-0.74 * r, -0.68 * r); c(-0.66, -1.36, -0.22, -1.84, 0.26, -1.74); c(0.66, -1.66, 0.90, -1.36, 0.91, -1.02); c(0.80, -1.17, 0.70, -1.24, 0.57, -1.21); c(0.70, -1.04, 0.75, -0.86, 0.74, -0.68); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(206,88,128,0.38)'; g.lineWidth = 0.045 * r; g.beginPath(); g.moveTo(0.57 * r, -1.21 * r); c(0.40, -1.18, 0.24, -1.24, 0.12, -1.36); g.stroke(); g.beginPath(); g.moveTo(-0.44 * r, -0.98 * r); c(-0.43, -1.18, -0.35, -1.34, -0.23, -1.46); g.stroke(); // two folds
  const brim = Array.from({ length: 11 }, (_, i) => { const u = i / 5 - 1; return [u * 0.80, -0.80 + 0.20 * u * u, 0.150 + 0.018 * (i % 2)]; }), tip = [[0.90, -0.95, 0.145], [0.80, -1.01, 0.09], [0.99, -1.00, 0.09], [0.81, -0.86, 0.09], [0.98, -0.87, 0.09]];
  g.fillStyle = P.shade; puff(0.24, brim); puff(0.2, tip); g.fillStyle = '#FFFAFC'; puff(0, brim); puff(0, tip); g.restore();
}
// the notes are a bell, a candy cane, a small present: stickers as the notes are, a white edge with a soft glow and the candy colour over it, as many, as big, coming and going as they did
function toyPic(P, kind, col) { return lkCached(`toy-${kind}-${col}-${P.name}`, 400, 400, ctx => {
  const s = 72, p = new Path2D(), q = new Path2D(), pale = lkMix(col, '#FFFFFF', 0.72); ctx.translate(200, 205); ctx.lineJoin = ctx.lineCap = 'round';
  const edge = w => { ctx.shadowColor = P.blush + '0.6)'; ctx.shadowBlur = 26; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = w; ctx.stroke(p); ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.shadowBlur = 0; };
  if (kind === 1) { p.moveTo(s * 0.42, s * 1.35); p.lineTo(s * 0.42, -s * 0.6); p.bezierCurveTo(s * 0.42, -s * 1.62, -s * 0.86, -s * 1.62, -s * 0.86, -s * 0.52); edge(s * 0.86); ctx.strokeStyle = col; ctx.lineWidth = s * 0.54; ctx.stroke(p); // the cane, its stripes across the stroke
    ctx.lineCap = 'butt'; ctx.setLineDash([s * 0.2, s * 0.36]); ctx.lineDashOffset = -s * 0.18; ctx.strokeStyle = pale; ctx.stroke(p); return; }
  if (kind === 0) { p.moveTo(-s * 1.12, s * 0.82); p.bezierCurveTo(-s * 0.66, s * 0.5, -s * 0.92, -s * 1.08, 0, -s * 1.12); p.bezierCurveTo(s * 0.92, -s * 1.08, s * 0.66, s * 0.5, s * 1.12, s * 0.82); p.closePath(); p.moveTo(s * 0.28, s * 1.02); p.arc(0, s * 1.02, s * 0.28, 0, TAU); p.moveTo(s * 0.2, -s * 1.24); p.arc(0, -s * 1.24, s * 0.2, 0, TAU);
    q.moveTo(-s * 0.74, s * 0.46); q.quadraticCurveTo(0, s * 0.66, s * 0.74, s * 0.46); }
  else { p.roundRect(-s * 0.98, -s * 0.18, s * 1.96, s * 1.4, s * 0.2); p.roundRect(-s * 1.14, -s * 0.56, s * 2.28, s * 0.56, s * 0.2); for (const k of [-1, 1]) { p.moveTo(0, -s * 0.52); p.bezierCurveTo(k * s * 0.2, -s * 1.5, k * s * 1.3, -s * 1.3, 0, -s * 0.52); }
    q.moveTo(0, -s * 0.44); q.lineTo(0, s * 1.1); q.moveTo(-s, s * 0.02); q.lineTo(s, s * 0.02); }
  edge(s * 0.32); ctx.fillStyle = col; ctx.fill(p); ctx.strokeStyle = pale; ctx.lineWidth = s * (kind ? 0.2 : 0.17); ctx.stroke(q);
}); }
function lnNote(P, x, y, kind, s, rot, col, a) { // (one picture each, so that it fades as a whole)
  const k = s / 72; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(rot); ctx.translate(s * 0.4, -s * 1.15); ctx.drawImage(toyPic(P, kind, col), -200 * k, -205 * k, 400 * k, 400 * k); ctx.restore();
}
const LAMPS = ['#FFC45E', '#FF6F9F', '#5FE0AC', '#62C4FF', '#FF9F5E']; // warm white, berry, mint, ice, amber
function lamp(p, size, i) { // a small light, a little brighter and wider as its fifth of the spectrum sounds
  const n = i % 5, e = lnStill() ? 0.6 : Math.min(1, g3Level(g3Groups(NBAND, 5)[n])); return [{ p, size: size * (3.0 + 0.9 * e), col: g3rgb(LAMPS[n]).slice(0, 3), a: 0.86 + 0.14 * e, lamp: true }];
}
