// ---------- music in the cute look's clouds (Reverie, 2026-12-21; Linn: "可爱背后的云彩,可以显示一些乐器的形状,或者用其它什么元素,来显示乐器,音符",
// and of the sketches, "我感觉1,2比较好,3似乎这样有点奇怪,不太适合直接拿出真实乐器,最好只是用云彩,或者别的什么,摆成乐器的样子,这样才有童话感"): two parts, each
// with its own switch, both on by default, both 2D (74-look.js > lookBack). The third sketch, a band of toy instruments on the clouds, is not made:
// cinst = 0 | 1: clouds shaped as instruments, high up at the sides (a quaver, a drum, a lyre for Lyra), between the far clouds and the 3D
//   layer's 'back': the quaver hops on each beat, the drum swells and its two candy sticks come down on the kick, the lyre's strings shiver
//   with the highs and the hi-hats;
// cnotes = 0 | 1: candy notes (♩ ♪ ♫) rising out of the sea of clouds, one for some of the song's hits (the snares and hats; seeded per hit, so
//   scrubbing and a video export draw the same), bigger for a bigger hit, all bobbing on the kick; few in a quiet part, many in a busy one.
// Neither with His picture filling the view (they would sit over it). With reduced motion they hold still (and no notes rise). ----------
// (their defaults and checks: 03-settings.js, PLOOKB)
const LNT = {
  en: { c_cinst: 'cloud instruments', c_cnotes: 'rising notes' },
  'zh-Hans': { c_cinst: '云朵乐器', c_cnotes: '云间飘音符' },
  'zh-Hant': { c_cinst: '雲朵樂器', c_cnotes: '雲間飄音符' } };
for (const l in LNT) if (I18N[l]) Object.assign(I18N[l], LNT[l]);
const LN = { lv: null, at: -1 };
function lnBands(k) { // the spectrum in k parts, low to high, 0..1 (both channels; read once a frame)
  const N = NBAND / 2, now = lkTime();
  if (LN.at !== now || !LN.lv) { LN.at = now; LN.lv = new Float32Array(N);
    if (specAt(specNow(), spectrumLeft, spectrumRight)) for (const b of [spectrumLeft, spectrumRight]) for (let i = 0; i < N; i++)
      LN.lv[i] += Math.sqrt(Math.min(1, Math.max(0, Math.max(b[2 * i], b[2 * i + 1])) * (1 + i / N))) / 2; }
  const out = new Array(k).fill(0); for (let i = 0; i < N; i++) out[Math.min(k - 1, Math.floor(i * k / N))] += LN.lv[i] / (N / k);
  return out;
}
const lnStill = () => !!(RMQ && RMQ.matches);
const lnHat = () => lnStill() ? 0 : Math.min(1, (F && F.hi) || 0);
function lnQ(x0, y0, cx, cy, x1, y1, n, r0, r1) { const o = []; for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0, v = 1 - u; // puffs along a curve
  o.push([v * v * x0 + 2 * v * u * cx + u * u * x1, v * v * y0 + 2 * v * u * cy + u * u * y1, r0 + (r1 - r0) * u]); } return o; }
function lnRing(cx, cy, rx, ry, n, r, rot = 0) { const o = []; for (let i = 0; i < n; i++) { const a = TAU * i / n, x = Math.cos(a) * rx, y = Math.sin(a) * ry; // puffs round an ellipse
  o.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot), r]); } return o; }
const LN_SHAPES = { // the instruments as clouds of round puffs ([x, y, r]), in a 520 x 520 box
  note: () => [...lnRing(200, 385, 60, 40, 8, 40, -0.4), [200, 385, 58], ...lnQ(262, 372, 262, 240, 262, 105, 7, 26, 24), ...lnQ(262, 105, 365, 150, 345, 300, 7, 30, 17)],
  drum: () => [...lnQ(140, 400, 260, 440, 380, 400, 8, 38, 38), ...lnQ(140, 260, 130, 330, 140, 400, 4, 34, 36), ...lnQ(380, 260, 390, 330, 380, 400, 4, 34, 36),
    [200, 330, 70], [260, 340, 74], [320, 330, 70], ...lnRing(260, 250, 118, 40, 14, 30)],
  lyre: () => [...lnQ(150, 400, 260, 470, 370, 400, 8, 40, 40), ...lnQ(150, 400, 85, 250, 150, 140, 7, 36, 26), ...lnQ(150, 140, 180, 95, 128, 78, 3, 24, 19),
    ...lnQ(370, 400, 435, 250, 370, 140, 7, 36, 26), ...lnQ(370, 140, 340, 95, 392, 78, 3, 24, 19), ...lnQ(150, 165, 260, 150, 370, 165, 8, 20, 20)] };
function lnCloudPic(P, k) { return lkCached(`ln-${k}-${P.name}`, 520, 520, g => { // one instrument cloud: a candy rim with a soft glow (so it reads against the white clouds), the puffs shaded below
  const cs = LN_SHAPES[k](), puffs = (dx, dy, grow) => { g.beginPath(); for (const [x, y, r] of cs) { g.moveTo(x + dx + r + grow, y + dy); g.arc(x + dx, y + dy, r + grow, 0, TAU); } };
  g.save(); g.shadowColor = P.blush + '0.75)'; g.shadowBlur = 26; g.fillStyle = lkMix(P.candy[k === 'drum' ? 4 : k === 'lyre' ? 2 : 0], P.cloud, 0.25); puffs(0, 4, 8); g.fill(); g.restore();
  g.fillStyle = P.shade; g.beginPath(); for (const [x, y, r] of cs) { const dy = 8 + r * 0.12; g.moveTo(x + r, y + dy); g.arc(x, y + dy, r, 0, TAU); } g.fill();
  g.fillStyle = P.cloud; puffs(0, 0, 0); g.fill();
  if (k === 'drum') { g.fillStyle = P.name === 'day' ? '#F4FAFF' : '#F6F2FF'; g.beginPath(); g.ellipse(260, 250, 112, 34, 0, 0, TAU); g.fill(); // the skin, and a zigzag of lacing
    g.strokeStyle = P.shade; g.lineWidth = 5; g.stroke(); g.strokeStyle = lkMix(P.shade, P.candy[4], 0.5); g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i <= 8; i++) g.lineTo(160 + i * 25, i % 2 ? 380 : 300); g.stroke(); }
}); }
function lnInstruments(P, tt) { // cinst: (lookBack, after the far clouds)
  const still = lnStill(), b = lnBands(3), kick = still ? 0 : lkKick(), hat = lnHat(), bt = still ? 0 : lkBeats(tt), fr = bt - Math.floor(bt);
  [['note', 400, 470, 0.86], ['drum', 670, 690, 0.68], ['lyre', 2230, 600, 0.86]].forEach(([k, x, y, s], i) => {
    const pic = lnCloudPic(P, k), bob = still ? 0 : Math.sin(tt * 0.55 + i * 1.9) * 10, rot = still ? 0 : Math.sin(tt * 0.32 + i * 1.3) * 0.05;
    let sc = s, dy = bob;
    if (k === 'note' && !still) dy -= 26 * (1 - fr) ** 4; // a hop on each beat
    if (k === 'drum') sc *= 1 + 0.09 * kick; // it swells on the kick
    if (k === 'lyre') sc *= 1 + 0.04 * b[2];
    ctx.save(); ctx.translate(x, y + dy); ctx.rotate(rot); ctx.scale(sc, sc); ctx.drawImage(pic, -260, -260); ctx.lineCap = 'round';
    if (k === 'lyre') { const v = still ? 0 : b[2] * 0.8 + hat * 0.6; // its strings shiver with the highs
      for (let j = 0; j < 5; j++) { const sx = 200 + j * 30 - 260, amp = 9 * v * Math.sin(tt * 47 + j * 2.1); ctx.strokeStyle = P.candy[j]; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(sx, 182 - 260); ctx.quadraticCurveTo(sx + amp, 287 - 260, sx, 392 - 260); ctx.stroke(); }
      lkStar(ctx, 0, -320, 22 + 26 * hat, P.candy[4], still ? 0 : tt * 0.4); }
    if (k === 'drum') for (const d of [-1, 1]) { // two candy sticks that come down on the kick
      const tx = d * 52, ty = -18 - 90 * (1 - kick), hx = d * 190, hy = -200 - 40 * (1 - kick);
      ctx.strokeStyle = P.candy[d < 0 ? 0 : 4]; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.fillStyle = P.cloud; ctx.beginPath(); ctx.arc(tx, ty, 17, 0, TAU); ctx.fill(); }
    ctx.restore();
  });
}
function lnGlyph(kind, s) { // ♩ (0), ♪ (1), ♫ (2) as one path, the (first) head at the origin
  const p = new Path2D(), head = (x, y) => p.ellipse(x, y, s * 0.62, s * 0.44, -0.42, 0, TAU);
  head(0, 0); p.rect(s * 0.44, -s * 2.6, s * 0.2, s * 2.5);
  if (kind === 1) { p.moveTo(s * 0.64, -s * 2.6); p.bezierCurveTo(s * 0.9, -s * 2.0, s * 1.55, -s * 1.8, s * 1.2, -s * 0.85); p.bezierCurveTo(s * 1.3, -s * 1.55, s * 0.95, -s * 1.8, s * 0.64, -s * 2.0); p.closePath(); }
  if (kind === 2) { head(s * 1.6, -s * 0.3); p.rect(s * 2.04, -s * 2.9, s * 0.2, s * 2.5); p.moveTo(s * 0.44, -s * 2.6); p.lineTo(s * 2.24, -s * 2.9); p.lineTo(s * 2.24, -s * 2.4); p.lineTo(s * 0.44, -s * 2.1); p.closePath(); }
  return p;
}
function lnNote(P, x, y, kind, s, rot, col, a) { // a note like a sticker: a white edge with a soft glow, then the candy colour over it
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(rot); const g = lnGlyph(kind, s);
  ctx.lineJoin = 'round'; ctx.shadowColor = P.blush + '0.6)'; ctx.shadowBlur = 18; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = s * 0.3; ctx.stroke(g);
  ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.shadowBlur = 0; ctx.fillStyle = col; ctx.fill(g); ctx.restore();
}
function lnRise(P) { // cnotes: (lookBack, before the near clouds) notes rising out of the sea of clouds
  if (!F || WE || lnStill() || !song || !song.hits) return;
  const LIFE = 3.6, ev = song.hits, kick = lkKick();
  for (let j = Math.max(0, lowerBound(ev, F.tt - LIFE)); j < ev.length && ev[j].t <= F.tt; j++) {
    const e = ev[j], age = F.tt - e.t, r = rng(9100 + j * 7); if (r() > 0.18 + 0.42 * e.s * e.g) continue; // (some of the hits: more of the loud ones)
    const u = age / LIFE, x0 = VX0 + 140 + r() * (VX1 - VX0 - 280), y0 = 1130 + 60 * r(), rise = 430 + 380 * r(), ph = TAU * r();
    const x = x0 + Math.sin(age * 1.8 + ph) * 34, y = y0 - rise * (1 - (1 - u) ** 1.6), pop = Math.min(1, age * 5), s = (24 + 30 * e.s * e.g) * (0.5 + 0.5 * pop) * (1 + 0.1 * kick);
    const a = Math.min(1, age * 6) * (1 - Math.max(0, (u - 0.62) / 0.38));
    lnNote(P, x, y, j % 3, s, (r() - 0.5) * 0.5 + Math.sin(age * 2.3 + ph) * 0.14, P.candy[(j * 3) % 5], a);
    if (age < 0.35) lkStar(ctx, x + s * 1.6, y - s * 2.4, 14 * (1 - age / 0.35), '#FFFFFF', 0); // (a glint as it comes out)
  }
}
function lnBack(P, tt) { if (+opt.cinst && !(LOOK.kv && opt.kvfit !== 'card')) lnInstruments(P, tt); } // (lookBack: after the far clouds)
function lnNear(P) { if (+opt.cnotes && !(LOOK.kv && opt.kvfit !== 'card')) lnRise(P); } // (lookBack: before the near clouds)
