// Christmas, the half of it that is drawn here (the other half: swaps.mjs). Both names take the place of the player's.
// 4. the bubbles are snow: as many, as big, swaying as they did, falling slowly
function lkBubbles(P, tt, kick) {
  const n = Math.round(30 * +opt.cbubble), r = rng(808), span = VY1 - VY0 + 260; ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const rr = 10 + 30 * r() * r(), speed = 16 + 26 * r(), x0 = VX0 + r() * (VX1 - VX0), off = r() * span, sw = 20 + 40 * r(), ph = TAU * r(), s = rr * 0.9 + 4, still = lnStill();
    const y = VY0 - 130 + (((still ? 0 : tt) * speed + off) % span), x = x0 + Math.sin(tt * 0.5 + ph) * sw; ctx.globalAlpha = 0.9 * Math.min(1, Math.max(0, (VY1 - y) / 200)); ctx.save(); ctx.translate(x, y); ctx.rotate(ph + (still ? 0 : tt * 0.12 * (i % 2 ? 1 : -1)));
    ctx.strokeStyle = P.glow + '0.95)'; ctx.lineWidth = Math.max(2.6, s * 0.13); ctx.beginPath(); // (a crystal of six arms, drawn with the bubbles' line)
    for (let k = 0; k < 6; k++) { const c = Math.cos(k * TAU / 6), q = Math.sin(k * TAU / 6), at = (u, v) => [c * u * s - q * v * s, q * u * s + c * v * s]; ctx.moveTo(0, 0); ctx.lineTo(...at(1, 0)); ctx.moveTo(...at(0.86, 0.26)); ctx.lineTo(...at(0.6, 0)); ctx.lineTo(...at(0.86, -0.26)); }
    ctx.stroke(); ctx.restore(); }
  ctx.restore();
}
Object.assign(LN_KINDS, { // a fir, of the same puffs as the instruments
  fir: r => [...lnL(r, ...lnS(260, 78, 260, 130), 24, 40), ...lnL(r, ...lnS(205, 190, 315, 190), 40), ...lnL(r, ...lnS(168, 282, 352, 282), 44), ...lnL(r, ...lnS(128, 378, 392, 378), 48), ...lnL(r, ...lnS(260, 425, 260, 478), 26)] });
const LAMPS = ['#FFC45E', '#FF6F9F', '#5FE0AC', '#62C4FF', '#FF9F5E']; // warm white, berry, mint, ice, amber
function lamp(p, size, i) { // a small light, a little brighter and wider as its fifth of the spectrum sounds
  const n = i % 5, e = lnStill() ? 0.6 : Math.min(1, g3Level(g3Groups(NBAND, 5)[n])); return [{ p, size: size * (3.0 + 0.9 * e), col: g3rgb(LAMPS[n]).slice(0, 3), a: 0.86 + 0.14 * e, lamp: true }];
}
