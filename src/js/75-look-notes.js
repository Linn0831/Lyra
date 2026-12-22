// ---------- music in the cute look's clouds (Reverie, 2026-12-21; Linn: "可爱背后的云彩,可以显示一些乐器的形状,或者用其它什么元素,来显示乐器,音符",
// and of the sketches, "我感觉1,2比较好,3似乎这样有点奇怪,不太适合直接拿出真实乐器,最好只是用云彩,或者别的什么,摆成乐器的样子,这样才有童话感"): two parts, each
// with its own switch, both on by default, both 2D (74-look.js > lookBack). The third sketch, a band of toy instruments on the clouds, is not made:
// cinst = 0 | 1: clouds shaped as instruments (a quaver, a clef, a drum, a lyre for Lyra, a keyboard, a trumpet, a bell, headphones), drawn like the
//   drifting clouds and drifting with them in three layers, far (small, faint, slow) to near (big, solid, faster, their foot sunk in the sea of clouds), all behind
//   the 3D layer's 'back' and the sea; a few in view at a time; they move with the music only a little (2026-12-22: "它应该要能移动,有近有远,和其它云混在一起");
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
function lnL(rnd, x0, y0, cx, cy, x1, y1, r0, r1 = r0) { // puffs of mixed sizes along a curve, about one every 0.6 of a radius, a little off the line
  const len = Math.hypot(cx - x0, cy - y0) + Math.hypot(x1 - cx, y1 - cy), n = Math.max(2, Math.round(len / (0.6 * (r0 + r1) / 2)) + 1);
  return lnQ(x0, y0, cx, cy, x1, y1, n, r0, r1).map(([x, y, r]) => [x + (rnd() - 0.5) * 0.3 * r, y + (rnd() - 0.5) * 0.3 * r, r * (0.78 + 0.45 * rnd())]);
}
const lnS = (x0, y0, x1, y1) => [x0, y0, (x0 + x1) / 2, (y0 + y1) / 2, x1, y1]; // (a straight piece for lnL)
const LN_KINDS = { // the instruments as clouds: puffs of mixed sizes laid out in an instrument's shape ([x, y, r], in a 520 x 520 box), with only a
  // touch of shadow to tell what it is (marks): from far off they are clouds, and the shape shows as you look (Linn 2026-12-21: "最好只是用云彩,或者别的什么,
  // 摆成乐器的样子,这样才有童话感"; 2026-12-22: "它应该要能移动,有近有远,和其它云混在一起,然后可以再多做几种")
  quaver: r => [...lnRing(200, 390, 55, 38, 7, 38, -0.4), [200, 390, 54], ...lnL(r, ...lnS(262, 372, 262, 110), 26, 22), ...lnL(r, 262, 110, 365, 150, 340, 300, 30, 16)],
  clef: r => [...lnL(r, 262, 64, 335, 112, 250, 192, 24), ...lnL(r, 250, 192, 155, 255, 205, 335, 26), ...lnL(r, 205, 335, 265, 405, 325, 330, 26),
    ...lnL(r, 325, 330, 332, 262, 258, 268, 22), ...lnL(r, ...lnS(268, 62, 250, 455), 18), ...lnL(r, 250, 455, 244, 505, 205, 470, 20)],
  drum: r => [...lnL(r, ...lnS(150, 400, 370, 400), 42), ...lnL(r, ...lnS(146, 280, 146, 395), 36), ...lnL(r, ...lnS(374, 280, 374, 395), 36), [205, 335, 66], [260, 345, 72], [315, 335, 66],
    ...lnRing(260, 262, 116, 38, 13, 30), ...lnL(r, ...lnS(168, 160, 226, 236), 13, 10), ...lnL(r, ...lnS(352, 160, 294, 236), 13, 10)],
  lyre: r => [...lnL(r, 150, 400, 260, 470, 370, 400, 40), ...lnL(r, 150, 400, 85, 250, 150, 140, 36, 24), ...lnL(r, 150, 140, 180, 95, 128, 78, 24, 18),
    ...lnL(r, 370, 400, 435, 250, 370, 140, 36, 24), ...lnL(r, 370, 140, 340, 95, 392, 78, 24, 18), ...lnL(r, ...lnS(150, 165, 370, 165), 20)],
  piano: r => [...lnL(r, ...lnS(70, 238, 450, 238), 36), ...lnL(r, ...lnS(70, 330, 450, 330), 32), ...lnL(r, ...lnS(52, 250, 52, 320), 30), ...lnL(r, ...lnS(468, 250, 468, 320), 30),
    ...[110, 190, 260, 330, 410].map(x => [x, 285, 52])],
  trumpet: r => [...lnL(r, ...lnS(70, 262, 330, 262), 22), ...[185, 225, 265].map(x => [x, 218, 17]), ...lnL(r, 330, 252, 385, 245, 440, 188, 22, 34),
    ...lnL(r, 330, 272, 385, 280, 440, 336, 22, 34), [385, 262, 40], ...lnRing(452, 262, 24, 76, 8, 30), [60, 262, 24]],
  bell: r => [...lnL(r, 175, 385, 185, 195, 260, 172, 36, 30), ...lnL(r, 345, 385, 335, 195, 260, 172, 36, 30), ...lnL(r, ...lnS(150, 395, 370, 395), 38),
    [260, 300, 78], [260, 230, 56], ...lnL(r, ...lnS(260, 165, 260, 112), 20), [260, 96, 26], [260, 438, 24]],
  headphones: r => [...lnL(r, 140, 300, 260, 50, 380, 300, 24), ...lnRing(140, 340, 30, 50, 7, 32), [140, 340, 46], ...lnRing(380, 340, 30, 50, 7, 32), [380, 340, 46]]
};
function lnCloudPic(P, k) { return lkCached(`ln-${k}-${P.name}`, 520, 520, g => { // one instrument cloud, drawn the way the drifting clouds are: white puffs shaded below, no rim
  const rnd = rng([...k].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 100000), cs = LN_KINDS[k](rnd), puffs = dy => { g.beginPath(); for (const [x, y, r] of cs) { g.moveTo(x + r, y + dy * r); g.arc(x, y + dy * r, r, 0, TAU); } };
  const day = P.name === 'day'; // (by day the shade deeper than the drifting clouds', so the white shapes read against white clouds: Linn 2026-12-22, "白天加深放大一点")
  g.fillStyle = day ? lkMix(P.shade, '#6FA8DD', 0.55) : P.shade; puffs(day ? 0.26 : 0.2); g.fill(); g.fillStyle = P.cloud; puffs(0); g.fill();
  const soft = day ? lkMix(P.cloud, '#7FAEDB', 0.7) : lkMix(P.cloud, P.shade, 0.75); g.fillStyle = soft; g.strokeStyle = soft; g.lineCap = 'round'; g.lineWidth = 6; // (the touch of shadow that tells what it is)
  if (k === 'drum') { g.lineWidth = 5; g.beginPath(); g.ellipse(260, 262, 100, 26, 0, 0, TAU); g.stroke(); }
  if (k === 'piano') for (const x of [100, 140, 220, 260, 300, 380, 420]) { g.beginPath(); g.roundRect(x - 9, 236, 18, 46, 8); g.fill(); }
  if (k === 'trumpet') { g.beginPath(); g.ellipse(458, 262, 12, 50, 0, 0, TAU); g.fill(); }
  if (k === 'bell') { g.beginPath(); g.arc(260, 438, 14, 0, TAU); g.fill(); }
  if (k === 'headphones') { g.fillStyle = lkMix(P.cloud, P.candy[4], 0.22); for (const x of [140, 380]) { g.beginPath(); g.ellipse(x, 340, 22, 36, 0, 0, TAU); g.fill(); } }
}); }
const LN_LAYERS = [ // the instrument clouds in three layers among the drifting clouds (74-look.js > lkDrift): far ones small, faint and slow, near ones big, solid and faster
  { y: 330, s: 0.66, a: 0.62, ad: 0.88, v: 10, kinds: ['clef', 'piano', 'bell'], off: 0 }, // (far: drawn before the far clouds, which can pass in front of them; ad: by day)
  { y: 600, s: 0.85, a: 0.94, v: 16, kinds: ['lyre', 'trumpet', 'headphones'], off: 1500 },
  { y: 790, s: 1.05, a: 1, v: 24, kinds: ['quaver', 'drum'], off: 3100 } ]; // (near: low, their foot sunk in the sea of clouds drawn after them)
function lnInstruments(P, tt, layers) { // cinst: (lookBack) each drifts across the view and comes round again, from the song's time only (a scrub or a video export draws
  // the same); with the music only a little: the quaver and the clef hop on the beat, the bell swings beat by beat, the drum and the headphones swell on the kick, the lyre's strings shiver
  const still = lnStill(), kick = still ? 0 : lkKick(), hat = lnHat(), hi = still ? 0 : lnBands(3)[2], bt = still ? 0 : lkBeats(tt), fr = bt - Math.floor(bt), span = VX1 - VX0 + 3000;
  for (const li of layers) { const L = LN_LAYERS[li], n = L.kinds.length;
    L.kinds.forEach((k, i) => {
      const x = VX0 - 300 + (((i / n) * span + L.off + tt * L.v) % span + span) % span; if (x > VX1 + 300) return;
      let y = L.y + (i % 2 ? 26 : -18) + (still ? 0 : Math.sin(tt * 0.4 + i * 2.3 + li) * 7), sc = L.s, rot = 0;
      if ((k === 'quaver' || k === 'clef') && !still) y -= 9 * (1 - fr) ** 4;
      if (k === 'bell') rot = 0.09 * Math.sin(Math.PI * bt);
      if (k === 'drum' || k === 'headphones') sc *= 1 + 0.035 * kick;
      const pic = lnCloudPic(P, k); ctx.save(); ctx.globalAlpha = P.name === 'day' && L.ad ? L.ad : L.a; ctx.translate(x, y); if (rot) { ctx.translate(0, -90 * sc); ctx.rotate(rot); ctx.translate(0, 90 * sc); }
      ctx.scale(sc, sc); ctx.drawImage(pic, -260, -260);
      if (k === 'lyre') { const v = 0.5 * hi + 0.4 * hat; ctx.strokeStyle = lkMix(P.cloud, P.shade, 0.7); ctx.lineWidth = 5; ctx.lineCap = 'round'; // (its strings: a shadow that shivers with the highs)
        for (let j = 0; j < 5; j++) { const sx = 200 + j * 30 - 260, amp = 6 * v * Math.sin(tt * 47 + j * 2.1); ctx.beginPath(); ctx.moveTo(sx, 185 - 260); ctx.quadraticCurveTo(sx + amp, 287 - 260, sx, 390 - 260); ctx.stroke(); } }
      ctx.restore();
    }); }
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
function lnBack(P, tt, stage) { if (+opt.cinst && !(LOOK.kv && opt.kvfit !== 'card')) lnInstruments(P, tt, stage ? [1, 2] : [0]); } // (lookBack: stage 0 before the far clouds, 1 after them)
function lnNear(P) { if (+opt.cnotes && !(LOOK.kv && opt.kvfit !== 'card')) lnRise(P); } // (lookBack: before the near clouds)
