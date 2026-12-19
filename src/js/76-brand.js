// ---------- Lyra's two logos in the player (Reverie, 2026-12-18): the same marks as brand/*.svg (made by brand/gen.mjs; test/brand.test.mjs
// checks that the stars sit in the same places). 星琴 (star-lyre, the standard logo) is the middle of the star look when there is no subject
// (75-look-star.js, skCentre); 星星糖 (star-candy, the cute logo) takes the crescent's place in the cute look's badge when there is no subject
// (lkBadge, wrapped here so 74-look.js stays as it is). The default look draws neither. Not in the wallpaper ----------
const BRAND = (() => {
  const SKY = { vega: [279.235, 38.784, 0.03], eps: [281.084, 39.670, 4.7], zeta: [281.193, 37.605, 4.3], delta: [283.626, 36.899, 4.3], gamma: [284.736, 32.690, 3.25], beta: [282.520, 33.363, 3.5] };
  function pts(cx, top, height, xsc, axis) { // the constellation drawn as on a sky map (east to the left), turned upright (as lyraPts in brand/gen.mjs)
    const P = {}; for (const k in SKY) P[k] = [-(SKY[k][0] - 281) * Math.cos(36 * Math.PI / 180), SKY[k][1]];
    const mid = [(P.beta[0] + P.gamma[0]) / 2, (P.beta[1] + P.gamma[1]) / 2];
    const up = axis === 'body' ? [(P.zeta[0] + P.delta[0]) / 2, (P.zeta[1] + P.delta[1]) / 2] : P.vega, v = [up[0] - mid[0], up[1] - mid[1]];
    const th = Math.atan2(v[0], v[1]), c = Math.cos(th), s = Math.sin(th), Q = {};
    for (const k in P) { const x = P[k][0] - mid[0], y = P[k][1] - mid[1]; Q[k] = [x * c - y * s, x * s + y * c]; }
    const ys = Object.values(Q).map(q => q[1]), xs = Object.values(Q).map(q => q[0]), k = height / (Math.max(...ys) - Math.min(...ys));
    const xm = (Math.max(...xs) + Math.min(...xs)) / 2, ymax = Math.max(...ys), R = {};
    for (const key in Q) R[key] = [cx + (Q[key][0] - xm) * k * xsc, top + (ymax - Q[key][1]) * k];
    return R;
  }
  return { SKY, LINES: [['vega', 'eps'], ['vega', 'zeta'], ['eps', 'zeta'], ['zeta', 'delta'], ['delta', 'gamma'], ['gamma', 'beta'], ['beta', 'zeta']],
    lyre: pts(128, 44, 174, 1.35, 'body'), candy: pts(128, 62, 142, 1.6, 'vega'),
    candyPal: { day: { a: '#7CC8F8', b: '#B4A3FF', c: '#FF9CCB', cream: '#FFF1C9', sp: '#FFD36E' },
      night: { a: '#8FDCFF', b: '#C2B4FF', c: '#FFA6D2', cream: '#FFF4DC', sp: '#FFE08A' } } };
})();
function brStar4(g, x, y, rL, rS, w) { g.beginPath(); g.moveTo(x, y - rL); g.lineTo(x + w, y - w); g.lineTo(x + rS, y); g.lineTo(x + w, y + w); g.lineTo(x, y + rL); g.lineTo(x - w, y + w); g.lineTo(x - rS, y); g.lineTo(x - w, y - w); g.closePath(); }
function brStar5(g, x, y, R, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); }
function brandLyre(g, p, o = {}) { // 星琴 in its 256 x 256 box. p: ink, soft, gold, glow ('rgba(r,g,b,'); o.kick 0..1 (Vega breathes), o.pull [a, b] -1..1 (the two strings bow),
  // o.lit [line, 0..1] (one of the lines in gold, as the star look lights the constellation's line on the beat)
  const R = BRAND.lyre, kick = o.kick || 0, pull = o.pull || [0, 0], sw = 4.5, mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = p.ink; g.lineWidth = sw; g.beginPath(); for (const [a, b] of BRAND.LINES) { g.moveTo(R[a][0], R[a][1]); g.lineTo(R[b][0], R[b][1]); } g.stroke();
  if (o.lit && o.lit[0] >= 0 && o.lit[1] > 0.01) { const [a, b] = BRAND.LINES[o.lit[0] % BRAND.LINES.length];
    g.globalAlpha = Math.min(1, o.lit[1]); g.strokeStyle = p.gold; g.lineWidth = sw * 1.3; g.beginPath(); g.moveTo(R[a][0], R[a][1]); g.lineTo(R[b][0], R[b][1]); g.stroke(); g.globalAlpha = 1; }
  g.strokeStyle = p.soft; g.lineWidth = sw * 0.55; // the strings: a third and two thirds across the body, ζ-δ to β-γ
  [1 / 3, 2 / 3].forEach((u, i) => { const a = mix(R.zeta, R.delta, u), b = mix(R.beta, R.gamma, u), dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, bow = 7 * (pull[i] || 0);
    g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2 - dy / d * bow, (a[1] + b[1]) / 2 + dx / d * bow, b[0], b[1]); g.stroke(); });
  g.fillStyle = p.ink; for (const k of ['eps', 'zeta', 'delta', 'gamma', 'beta']) { g.beginPath(); g.arc(R[k][0], R[k][1], 9 - BRAND.SKY[k][2], 0, TAU); g.fill(); }
  g.fillStyle = p.glow + (0.22 + 0.28 * kick).toFixed(3) + ')'; g.beginPath(); g.arc(R.vega[0], R.vega[1], 26 + 10 * kick, 0, TAU); g.fill();
  g.fillStyle = p.gold; brStar4(g, R.vega[0], R.vega[1], 40 + 14 * kick, 20 + 3 * kick, 5); g.fill();
  g.restore();
}
function brandCandy(g, p, o = {}) { // 星星糖 in its 256 x 256 box. p: a, b (the tile, top to foot), c, cream (the dots), sp (Vega); o.shadow: a colour under the tile
  const R = BRAND.candy, cols = [p.c, '#FFFFFF', p.cream, '#FFFFFF', p.c];
  g.save();
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = 26; g.shadowOffsetY = 6; }
  const gr = g.createLinearGradient(0, 12, 0, 244); gr.addColorStop(0, p.a); gr.addColorStop(1, p.b);
  g.fillStyle = gr; g.beginPath(); g.roundRect(12, 12, 232, 232, 72); g.fill();
  g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0;
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 6; g.lineCap = 'round'; g.setLineDash([0.1, 13]); // the lines as rows of little dots
  g.beginPath(); for (const [a, b] of BRAND.LINES) { g.moveTo(R[a][0], R[a][1]); g.lineTo(R[b][0], R[b][1]); } g.stroke(); g.setLineDash([]);
  g.lineWidth = 4; g.strokeStyle = '#FFFFFF';
  ['eps', 'zeta', 'delta', 'gamma', 'beta'].forEach((k, i) => { g.fillStyle = cols[i]; g.beginPath(); g.arc(R[k][0], R[k][1], 12, 0, TAU); g.fill(); g.stroke(); });
  g.fillStyle = g.strokeStyle = p.sp; g.lineWidth = 10; g.lineJoin = 'round'; brStar5(g, R.vega[0], R.vega[1], 27, 13); g.fill(); g.stroke();
  g.fillStyle = '#FFFFFF'; brStar4(g, 64, 196, 12, 12, 3); g.fill(); g.globalAlpha = 0.8; brStar4(g, 200, 72, 9, 9, 2.5); g.fill();
  g.restore();
}
// the cute look's badge with no subject: the plain disc with 星星糖 on it, in place of the crescent and its two stars
if (typeof lkBadge === 'function') lkBadge = (prev => function (P, plain = false) {
  if (plain) return prev(P, true);
  return lkCached('badge-candy-' + P.name, 520, 520, g => {
    g.drawImage(prev(P, true), 0, 0); const s = 316 / 256;
    g.save(); g.translate(260 - 128 * s, 260 - 128 * s); g.scale(s, s); brandCandy(g, BRAND.candyPal[P.name] || BRAND.candyPal.day, { shadow: P.blush + '0.55)' }); g.restore();
  });
})(lkBadge);
