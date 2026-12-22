// ---------- the middle of the star look, richer (Reverie, 2026-12-22; Linn: "除了中间这个天琴图标,或许能再丰富点?"): slyre picks how the
// constellation in the middle of the astrolabe is drawn when there is no subject. atlas: as on an old star atlas, the lyre's own figure in fine
// ink behind the stars (sound box, two horns, the yoke) with seven strings from the yoke, the lines broken at the stars, each star by its
// magnitude with fine rays and its Greek letter; light (the default, Linn's pick 2026-12-22): the lines as light (a soft glow under a fine core), a faint nebula in the body that
// breathes with the lows, five strings of light with a spark running down one of them on each beat, the stars with diffraction spikes; inlay:
// the lines as tapered engraved strokes with a gold inlay, a light running along the inlay over each beat, the stars as cut gems, the body
// finely hatched. plain: Lyra's logo, 星琴, as before (76-brand.js brandLyre). The logo itself (brand/, the demo page) is not changed. Drawn
// in the logo's 256 box (the same star places), from the song's time; still with reduced motion. Not in the wallpaper ----------
PCHO.slyre = ['atlas', 'light', 'inlay', 'plain']; Object.assign(PDEF, { slyre: 'light' }); // (Linn 2026-12-22 picked light)
{ let s = {}; if (!WE) try { s = JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (e) { /* none yet, or storage off */ }
  opt.slyre = pFix('slyre', q.has('slyre') ? q.get('slyre') : s.slyre); }
for (const [l, v] of [['en', ['middle emblem', 'star atlas', 'starlight', 'gold inlay', 'logo']], ['zh-Hans', ['中间图标', '古星图', '星光', '金镶', '标志']],
  ['zh-Hant', ['中間圖標', '古星圖', '星光', '金鑲', '標誌']]]) if (I18N[l]) Object.assign(I18N[l], { l_slyre: v[0], o_sl_atlas: v[1], o_sl_light: v[2], o_sl_inlay: v[3], o_sl_plain: v[4] });
const SE = { // the figure of the lyre in the logo's 256 box (atlas), round the stars of BRAND.lyre (Vega top right, the body ζ δ γ β upright)
  box: [[146, 86], [148, 196], [124, 232], [92, 240], [70, 222], [68, 112]], // the sound box, from the right horn's foot round the foot to the left horn's
  hornL: [[68, 112], [58, 84], [30, 66], [40, 32]], hornR: [[146, 86], [164, 66], [204, 64], [200, 24]], yoke: [[36, 38], [206, 26]], bridge: [[84, 214], [134, 190]],
  greek: { vega: 'α', beta: 'β', gamma: 'γ', delta: 'δ', eps: 'ε', zeta: 'ζ' } };
const seRad = k => 8.6 - 1.07 * BRAND.SKY[k][2]; // a star's radius by its magnitude (Vega the largest)
const seMix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
function seBands(bands, n) { // n levels 0..1 from the bands (low to high), left and right averaged
  const [Lb, Rb] = bands || [], out = []; if (!Lb) return Array(n).fill(0);
  const N = Lb.length; for (let i = 0; i < n; i++) { let v = 0; for (let b = Math.floor(i * N / n); b < Math.floor((i + 1) * N / n); b++) v = Math.max(v, (Lb[b] + Rb[b]) / 2); out.push(Math.min(1, v)); }
  return out;
}
function seString(g, a, b, amp) { // a string from a to b, bowed amp at its middle (sideways)
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2 - dy / d * amp * 2, (a[1] + b[1]) / 2 + dx / d * amp * 2, b[0], b[1]); g.stroke();
}
function seLines(g, gap) { // the constellation's lines, each cut back from its stars by gap(star) (0: to the star)
  const R = BRAND.lyre; g.beginPath();
  for (const [a, b] of BRAND.LINES) { const A = R[a], B = R[b], d = Math.hypot(B[0] - A[0], B[1] - A[1]), ua = gap(a) / d, ub = 1 - gap(b) / d;
    if (ub <= ua) continue; const p = seMix(A, B, ua), q2 = seMix(A, B, ub); g.moveTo(p[0], p[1]); g.lineTo(q2[0], q2[1]); }
  g.stroke();
}
function seRays(g, x, y, L, w, col, n = 4, rot = 0) { // n thin rays of length L, tapering from w
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col;
  for (let i = 0; i < n; i++) { g.rotate(TAU / n); g.beginPath(); g.moveTo(-w, 0); g.lineTo(0, -L); g.lineTo(w, 0); g.closePath(); g.fill(); }
  g.restore();
}
function seGreek(g, P) { // the Greek letters beside the stars, away from the body's middle
  const R = BRAND.lyre, chart = P.name === 'chart'; g.save(); g.font = `italic 500 13px ${SERIF}, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = (chart ? P.dim : P.dim) + (chart ? '0.7)' : '0.6)');
  for (const k in SE.greek) { const [x, y] = R[k], dx = x - 108, dy = y - 140, d = Math.hypot(dx, dy) || 1, r = seRad(k) + (k === 'vega' ? 22 : 11);
    g.fillText(SE.greek[k], x + dx / d * r, y + dy / d * r); }
  g.restore();
}
function seVega(g, P, kick, spikes) { // Vega: a gold star with a soft halo (spikes: 8 rays of light, else the logo's four-point star)
  const [x, y] = BRAND.lyre.vega, k = 1 + 0.35 * kick, h = g.createRadialGradient(x, y, 0, x, y, 34 * k);
  h.addColorStop(0, P.glow + (P.name === 'chart' ? '0.4)' : '0.5)')); h.addColorStop(1, P.glow + '0)'); g.fillStyle = h; g.fillRect(x - 40 * k, y - 40 * k, 80 * k, 80 * k);
  if (spikes) { seRays(g, x, y, 44 * k, 2.6, P.gold, 4); seRays(g, x, y, 20 * k, 1.8, P.gold, 4, D45); }
  else { g.fillStyle = P.gold; brStar4(g, x, y, 38 + 12 * kick, 16 + 3 * kick, 4.5); g.fill(); brStar4(g, x, y, 16, 16, 2); g.save(); g.translate(x, y); g.rotate(D45); g.translate(-x, -y); g.fill(); g.restore(); }
  g.fillStyle = P.name === 'chart' ? P.gold : '#FFFFFF'; g.beginPath(); g.arc(x, y, 3.2, 0, TAU); g.fill();
}
function seStars(g, P, rays, tw) { // the five other stars by magnitude (rays: fine four-point rays on the brighter ones; tw 0..1 twinkle)
  const R = BRAND.lyre, chart = P.name === 'chart';
  for (const k of ['eps', 'zeta', 'delta', 'gamma', 'beta']) { const [x, y] = R[k], r = seRad(k);
    if (!chart) { const h = g.createRadialGradient(x, y, 0, x, y, r * 3.2); h.addColorStop(0, P.glow + '0.3)'); h.addColorStop(1, P.glow + '0)'); g.fillStyle = h; g.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4); }
    if (rays && r > 3.8) seRays(g, x, y, r * (2.6 + 0.8 * tw), 1, chart ? P.ink : '#FFFFFF', 4);
    g.fillStyle = chart ? P.ink : '#FFFFFF'; g.beginPath(); g.arc(x, y, r * 0.8, 0, TAU); g.fill(); }
}
function seAtlas(g, P, o) { // an old star atlas's Lyra: the lyre's figure behind the stars
  const chart = P.name === 'chart', ink = P.gold, R = BRAND.lyre, lv = seBands(o.bands, 7), tt = o.tt; // (the figure in gold, the stars in their ink)
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  const curve = pts => { g.moveTo(pts[0][0], pts[0][1]); g.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]); };
  g.strokeStyle = ink; g.globalAlpha = chart ? 0.75 : 0.7; g.lineWidth = 2.2; // the figure: the horns, the sound box (a double line), the yoke
  g.beginPath(); curve(SE.hornL); curve(SE.hornR); g.stroke();
  g.beginPath(); const B = SE.box; g.moveTo(B[0][0], B[0][1]); g.lineTo(B[1][0], B[1][1]); g.quadraticCurveTo(B[2][0], B[2][1] + 8, B[3][0], B[3][1]);
  g.quadraticCurveTo(B[4][0] - 6, B[4][1] + 6, B[4][0], B[4][1]); g.lineTo(B[5][0], B[5][1]); g.stroke();
  g.globalAlpha *= 0.55; g.beginPath(); g.moveTo(B[0][0] - 6, B[0][1] + 8); g.lineTo(B[1][0] - 6, B[1][1] - 2); g.quadraticCurveTo(B[2][0] - 4, B[2][1] + 2, B[3][0], B[3][1] - 7);
  g.quadraticCurveTo(B[4][0], B[4][1] + 2, B[4][0] + 6, B[4][1] - 4); g.lineTo(B[5][0] + 6, B[5][1] + 6); g.stroke();
  g.globalAlpha = chart ? 0.8 : 0.75; g.lineWidth = 3; g.beginPath(); g.moveTo(...SE.yoke[0]); g.lineTo(...SE.yoke[1]); g.stroke();
  g.fillStyle = P.gold; for (const [x, y] of [SE.yoke[0], SE.yoke[1], SE.hornL[3], SE.hornR[3]]) { g.beginPath(); g.arc(x, y, 3.4, 0, TAU); g.fill(); } // (the knobs)
  g.lineWidth = 2.4; g.beginPath(); g.moveTo(...SE.bridge[0]); g.lineTo(...SE.bridge[1]); g.stroke(); // (the bridge)
  g.lineWidth = 0.9; g.strokeStyle = chart ? P.ink : '#DDE4F8'; // seven strings from the yoke to the bridge, each with its band (lows on the left)
  for (let i = 0; i < 7; i++) { const u = (i + 0.5) / 7, a = seMix(SE.yoke[0], SE.yoke[1], 0.16 + 0.68 * u), b = seMix(SE.bridge[0], SE.bridge[1], u);
    g.globalAlpha = (chart ? 0.35 : 0.3) + 0.45 * lv[i]; seString(g, a, b, o.still ? 0 : lv[i] * 3.2 * Math.sin(tt * (24 + 5 * i) + i)); }
  g.globalAlpha = 1; g.strokeStyle = P.ink; g.lineWidth = 3.4; seLines(g, k => seRad(k) + 4); // the constellation, broken at the stars
  if (o.lit && o.lit[0] >= 0 && o.lit[1] > 0.01) { const [a, b] = BRAND.LINES[o.lit[0] % BRAND.LINES.length]; g.globalAlpha = Math.min(1, o.lit[1]); g.strokeStyle = P.gold; g.lineWidth = 4;
    const A = R[a], Bp = R[b], d = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]); g.beginPath(); g.moveTo(...seMix(A, Bp, (seRad(a) + 4) / d)); g.lineTo(...seMix(A, Bp, 1 - (seRad(b) + 4) / d)); g.stroke(); g.globalAlpha = 1; }
  seStars(g, P, true, o.hi); seVega(g, P, o.kick, false); seGreek(g, P);
  g.restore();
}
function seLight(g, P, o) { // the lines as light, a nebula in the body, strings of light with a spark on each beat
  const chart = P.name === 'chart', R = BRAND.lyre, body = [R.zeta, R.delta, R.gamma, R.beta], lv = seBands(o.bands, 5), low = seBands(o.bands, 3)[0], tt = o.tt;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.save(); g.beginPath(); body.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.clip(); // the nebula, inside the body
  const neb = P.neb || [P.glow, P.glow, P.glow];
  [[100, 140, 70, 0], [118, 180, 60, 1], [92, 196, 50, 2]].forEach(([x, y, r, i]) => { const dx = o.still ? 0 : 8 * Math.sin(tt * 0.3 + i * 2), dy = o.still ? 0 : 6 * Math.cos(tt * 0.23 + i);
    const h = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r * (1 + 0.25 * low)); h.addColorStop(0, neb[i] + ((chart ? 0.045 : 0.22) + (chart ? 0.06 : 0.25) * low).toFixed(3) + ')'); h.addColorStop(1, neb[i] + '0)');
    g.fillStyle = h; g.fillRect(x - r * 1.5 + dx, y - r * 1.5 + dy, r * 3, r * 3); });
  g.restore();
  g.strokeStyle = (chart ? P.dim : P.glow) + (chart ? '0.05)' : '0.2)'); g.lineWidth = 12; seLines(g, () => 0); // the lines: a soft glow under a fine core (fainter on paper)
  g.strokeStyle = (chart ? P.dim : P.glow) + (chart ? '0.1)' : '0.3)'); g.lineWidth = 6; seLines(g, () => 0);
  g.strokeStyle = chart ? P.ink : '#FFFFFF'; g.lineWidth = 2; seLines(g, () => 0);
  if (o.lit && o.lit[0] >= 0 && o.lit[1] > 0.01) { const [a, b] = BRAND.LINES[o.lit[0] % BRAND.LINES.length]; g.globalAlpha = Math.min(1, o.lit[1]); g.strokeStyle = P.gold; g.lineWidth = 4;
    g.beginPath(); g.moveTo(...R[a]); g.lineTo(...R[b]); g.stroke(); g.globalAlpha = 1; }
  const [bt] = typeof skClock === 'function' ? skClock(tt) : [tt * 2], cur = Math.floor(bt), f = bt - cur; // five strings of light; a spark runs down one each beat
  for (let i = 0; i < 5; i++) { const u = (i + 1) / 6, a = seMix(R.zeta, R.delta, u), b = seMix(R.beta, R.gamma, u);
    g.strokeStyle = (chart ? P.dim : P.glow) + ((chart ? 0.3 : 0.3) + (chart ? 0.4 : 0.55) * lv[i]).toFixed(3) + ')'; g.lineWidth = 1 + 1.2 * lv[i];
    seString(g, a, b, o.still ? 0 : lv[i] * 3 * Math.sin(tt * (22 + 6 * i) + i));
    if (!o.still && ((cur % 5) + 5) % 5 === i) { const p = seMix(a, b, skEase(f)), al = 1 - f;
      const h = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], 20); h.addColorStop(0, P.glow + (0.95 * al).toFixed(3) + ')'); h.addColorStop(1, P.glow + '0)');
      g.fillStyle = h; g.fillRect(p[0] - 20, p[1] - 20, 40, 40); g.globalAlpha = al; g.fillStyle = chart ? P.gold : '#FFFFFF'; g.beginPath(); g.arc(p[0], p[1], 3.4, 0, TAU); g.fill();
      seRays(g, p[0], p[1], 9, 0.9, chart ? P.gold : '#FFFFFF', 4); g.globalAlpha = 1; } }
  for (const k of ['eps', 'zeta', 'delta', 'gamma', 'beta']) { const [x, y] = R[k], r = seRad(k), tw = o.still ? 0.5 : 0.5 + 0.5 * Math.sin(tt * (3 + r) + r * 7); // diffraction spikes
    seRays(g, x, y, r * (3.4 + 1.2 * tw + 1.5 * o.hi), 1.1, (chart ? P.dim : P.glow) + '0.9)', 4); seRays(g, x, y, r * 1.6, 0.8, (chart ? P.dim : P.glow) + '0.6)', 4, D45); }
  seStars(g, P, false, 0); seVega(g, P, o.kick, true);
  { const [x, y] = R.vega; g.strokeStyle = P.glow + (0.25 + 0.35 * o.kick).toFixed(3) + ')'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 18 + 10 * o.kick, 0, TAU); g.stroke(); } // (a ring round Vega on the kick)
  g.restore();
}
function seTaper(g, A, B, w0, w1) { // a stroke from A to B, w1 wide in the middle, w0 at the ends
  const dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, M = seMix(A, B, 0.5);
  g.beginPath(); g.moveTo(A[0] + nx * w0, A[1] + ny * w0); g.quadraticCurveTo(M[0] + nx * w1 * 1.6, M[1] + ny * w1 * 1.6, B[0] + nx * w0, B[1] + ny * w0);
  g.lineTo(B[0] - nx * w0, B[1] - ny * w0); g.quadraticCurveTo(M[0] - nx * w1 * 1.6, M[1] - ny * w1 * 1.6, A[0] - nx * w0, A[1] - ny * w0); g.closePath(); g.fill();
}
function seGem(g, x, y, r, col, line) { // a cut gem: a diamond with its facets
  g.fillStyle = col; g.beginPath(); g.moveTo(x, y - r * 1.5); g.lineTo(x + r, y); g.lineTo(x, y + r * 1.5); g.lineTo(x - r, y); g.closePath(); g.fill();
  g.strokeStyle = line; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y - r * 1.5); g.lineTo(x, y + r * 1.5); g.moveTo(x - r, y); g.lineTo(x + r, y);
  g.moveTo(x - r * 0.45, y - r * 0.7); g.lineTo(x + r * 0.45, y + r * 0.7); g.stroke();
}
function seInlay(g, P, o) { // engraved: tapered strokes with a gold inlay, a light along it over the beat, gems for stars, the body hatched
  const chart = P.name === 'chart', R = BRAND.lyre, body = [R.zeta, R.delta, R.gamma, R.beta], lv = seBands(o.bands, 3), tt = o.tt;
  g.save(); g.lineCap = 'round';
  g.save(); g.beginPath(); body.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.clip(); // the hatching
  g.strokeStyle = (chart ? P.dim : P.dim) + (chart ? '0.22)' : '0.16)'); g.lineWidth = 0.9; g.beginPath();
  for (let c = -260; c < 260; c += 6) { g.moveTo(c, 0); g.lineTo(c + 256, 256); } g.stroke(); g.restore();
  const [bt] = typeof skClock === 'function' ? skClock(tt) : [tt * 2], f = bt - Math.floor(bt), lit = o.lit && o.lit[0] >= 0 ? o.lit[0] % BRAND.LINES.length : -1;
  BRAND.LINES.forEach(([a, b], j) => { const A = R[a], B = R[b]; g.fillStyle = P.ink; seTaper(g, A, B, 1.2, 3.6); // the stroke
    g.strokeStyle = P.gold; g.globalAlpha = 0.85; g.lineWidth = 1.1; g.beginPath(); g.moveTo(...seMix(A, B, 0.14)); g.lineTo(...seMix(A, B, 0.86)); g.stroke(); // the inlay
    if (j === lit && !o.still) { const u = 0.14 + 0.72 * skEase(f), p = seMix(A, B, u), q2 = seMix(A, B, Math.max(0.14, u - 0.18)); // the light running along it
      g.globalAlpha = 1 - f; g.lineWidth = 2.6; g.strokeStyle = chart ? P.gold : '#FFF4DA'; g.beginPath(); g.moveTo(...q2); g.lineTo(...p); g.stroke(); }
    g.globalAlpha = 1; });
  for (let i = 0; i < 3; i++) { const u = (i + 1) / 4, a = seMix(R.zeta, R.delta, u), b = seMix(R.beta, R.gamma, u); // three gold strings
    g.strokeStyle = P.gold; g.globalAlpha = 0.55 + 0.4 * lv[i]; g.lineWidth = 1 + 0.8 * lv[i]; seString(g, a, b, o.still ? 0 : lv[i] * 3 * Math.sin(tt * (21 + 6 * i) + i)); }
  g.globalAlpha = 1;
  for (const k of ['eps', 'zeta', 'delta', 'gamma', 'beta']) { const [x, y] = R[k], r = seRad(k) * 0.95; seGem(g, x, y, r, chart ? P.ink : '#F4F6FD', P.gold); }
  const [vx, vy] = R.vega, k = 1 + 0.3 * o.kick, h = g.createRadialGradient(vx, vy, 0, vx, vy, 34 * k); h.addColorStop(0, P.glow + '0.45)'); h.addColorStop(1, P.glow + '0)');
  g.fillStyle = h; g.fillRect(vx - 40 * k, vy - 40 * k, 80 * k, 80 * k);
  g.fillStyle = P.gold; brStar4(g, vx, vy, 30 * k, 12 * k, 4); g.fill(); g.save(); g.translate(vx, vy); g.rotate(D45); g.translate(-vx, -vy); brStar4(g, vx, vy, 16 * k, 8 * k, 3); g.fill(); g.restore();
  g.strokeStyle = chart ? P.sky[0] : '#FFF4DA'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(vx, vy - 30 * k); g.lineTo(vx, vy + 30 * k); g.moveTo(vx - 12 * k, vy); g.lineTo(vx + 12 * k, vy); g.stroke(); // (its facets)
  seGreek(g, P);
  g.restore();
}
skCentre = (prev => function (P, sp, kick, bands, lit) { // (the subject, and slyre plain, as before)
  if (sp || !['atlas', 'light', 'inlay'].includes(opt.slyre)) return prev(P, sp, kick, bands, lit);
  const still = skStill(), k = 1 + (still ? 0 : 0.05 * kick), s = 1.6, tt = lkTime(), hi = F && !still ? Math.min(1, F.hi) : 0;
  ctx.save(); ctx.scale(k, k);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 220); g.addColorStop(0, P.glow + (P.name === 'chart' ? '0.18)' : '0.26)')); g.addColorStop(1, P.glow + '0)');
  ctx.fillStyle = g; ctx.fillRect(-220, -220, 440, 440);
  ctx.translate(-128 * s, -131 * s); ctx.scale(s, s);
  const o = { kick: still ? 0 : kick, bands: still ? null : bands, lit: still ? null : lit, tt, still, hi };
  ({ atlas: seAtlas, light: seLight, inlay: seInlay })[opt.slyre](ctx, P, o);
  ctx.restore();
})(skCentre);
lookPanel = (prev => function () { // P > LOOK: the middle emblem, after the star look's own settings
  prev();
  const set = document.getElementById('o_starset'); if (!set || document.getElementById('o_slyre')) return;
  set.insertAdjacentHTML('beforeend', `<label><span>${tr('l_slyre')}</span><select id="o_slyre">${PCHO.slyre.map(k => `<option value="${k}">${tr('o_sl_' + k)}</option>`).join('')}</select><output id="v_slyre"></output></label>`);
  document.getElementById('o_slyre').addEventListener('change', e => { setOpt('slyre', e.target.value); e.target.blur(); });
})(lookPanel);
lookSync = (prev => function () { prev(); const el = document.getElementById('o_slyre'); if (el) el.value = opt.slyre; })(lookSync);
if (!WE && window.lyraBridge && window.lyraBridge.look) { const prev = window.lyraBridge.look;
  window.lyraBridge.look = async function (a = {}) { const r = await prev.call(this, a); r.settings.slyre = opt.slyre; return r; }; }
