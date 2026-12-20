// ---------- more in the 3D layer's background (Linn 2026-12-20 15:53: "让背景3d层再多点元素"; at 20:03 picked all nine sketched; 20:05:
// "第一个和第三个,我觉得可以出现的行星可以多点 / cute的那个丝带,可以有远有近,方向不止可以横向,也可以稍微斜着一点 / 星空的C也是这样,
// 不要只出现一个,多来点有远有近的") ----------
// Three things a look, each with its own switch (on unless set off), drawn behind the spectrum's rings or strings, in the look's colours:
// - star look: g3dome (the celestial pole up and to the left: its parallels and hour lines, the ecliptic in gold with marks, turning slowly; the
//   ecliptic brightens with the lows, the hour lines on the kick), g3planet (ringed planets near and far, lit from the upper left, their rims
//   brighter with the lows), g3galaxy (spiral galaxies near and far, turning slowly, their stars flickering with the highs)
// - default look: g3floor (a grid floor running into the distance under the rings; each kick sends a ring of light out over it), g3solids
//   (wireframe solids turning at depth, each growing with its share of the bands), g3streaks (streaks of light flying past towards the camera,
//   longer and brighter when the music is loud)
// - cute look: g3candy (puffy candy stars tumbling slowly, hopping on the kick), g3cplanet (striped candy planets and plain ones, some with a
//   ring of little lights, bobbing on the beat), g3ribbon (ribbons near and far, across and aslant, waving with the mids, little stars on them)
// Placed for the camera's own place (P > 3D's defaults), so they stand round the middle and never over it; the camera's turn shows them
// in depth. Read from the song time and the bands at that time, as the rest of the layer is; with reduced motion set, nothing moves.
// An export (meta.layer3d.more) says which are on and where they stand; Blender and After Effects do not build them yet.
const G3XT = {
  en: { l_g3more: 'in the background', c_g3dome: 'celestial grid', c_g3planet: 'planets', c_g3galaxy: 'galaxies', c_g3floor: 'grid floor', c_g3solids: 'wireframe solids',
    c_g3streaks: 'light streaks', c_g3candy: 'candy stars', c_g3cplanet: 'candy planets', c_g3ribbon: 'ribbons' },
  'zh-Hans': { l_g3more: '背景元素', c_g3dome: '天球网格', c_g3planet: '行星', c_g3galaxy: '星系', c_g3floor: '网格地面', c_g3solids: '线框几何体',
    c_g3streaks: '光速线', c_g3candy: '糖果星星', c_g3cplanet: '糖果行星', c_g3ribbon: '丝带' },
  'zh-Hant': { l_g3more: '背景元素', c_g3dome: '天球網格', c_g3planet: '行星', c_g3galaxy: '星系', c_g3floor: '網格地面', c_g3solids: '線框幾何體',
    c_g3streaks: '光速線', c_g3candy: '糖果星星', c_g3cplanet: '糖果行星', c_g3ribbon: '絲帶' } };
for (const l in G3XT) if (I18N[l]) Object.assign(I18N[l], G3XT[l]);
const G3X = { star: ['g3dome', 'g3planet', 'g3galaxy'], default: ['g3floor', 'g3solids', 'g3streaks'], cute: ['g3candy', 'g3cplanet', 'g3ribbon'] };
const g3XHere = () => G3X[opt.look] || G3X.default;
const g3XOn = k => g3XHere().includes(k) && !!+opt[k];

// ---- small helpers (y up, +z towards the front, degrees where named)
const g3Add = (a, b, s = 1) => [a[0] + s * b[0], a[1] + s * b[1], a[2] + s * b[2]];
const g3Norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const g3Cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const g3Dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function g3Turn(p, ax, az, ay = 0) { // p turned ax degrees about x, then az about z, then ay about y (as the rings are)
  const r = Math.PI / 180, [ca, sa, cz, sz, cy, sy] = [Math.cos(ax * r), Math.sin(ax * r), Math.cos(az * r), Math.sin(az * r), Math.cos(ay * r), Math.sin(ay * r)];
  let [x, y, z] = p; [y, z] = [y * ca - z * sa, y * sa + z * ca]; [x, y] = [x * cz - y * sz, x * sz + y * cz]; [x, z] = [x * cy + z * sy, -x * sy + z * cy];
  return [x, y, z];
}
const g3Mix = (a, b, u) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * u);
const g3Beat = tt => typeof song === 'object' && song && song.map && F ? beatPos(tt) : 2 * tt; // (beats; idle: 120 a minute)
function g3LastKicks(tt, n = 3) { // the times of the last n kicks up to tt (the song's onsets; idle: one every half second)
  const out = [];
  if (typeof song === 'object' && song && song.kicks && song.kicks.length && F) { let i = lowerBound(song.kicks, tt + 1e-6) - 1; while (i >= 0 && out.length < n) { out.push([song.kicks[i].t, i]); i--; } }
  else { const k = Math.floor(tt * 2); for (let j = 0; j < n; j++) out.push([(k - j) / 2, k - j]); }
  return out;
}
function g3Split(pts, c, eye) { // a closed line round c into the runs behind c (seen from eye) and the runs in front of it
  const v = g3Norm([eye[0] - c[0], eye[1] - c[1], eye[2] - c[2]]), back = [], front = []; let run = null, side = null;
  pts.forEach(p => { const s = g3Dot([p[0] - c[0], p[1] - c[1], p[2] - c[2]], v) >= 0; if (s !== side) { if (run) run.push(p); run = [p]; (s ? front : back).push(run); side = s; } else run.push(p); });
  return { back, front };
}

// ---- the things themselves: lines (as the rings' are drawn), sprites (balls, striped balls, candy stars), lights and dots
const G3PL = [ // ringed planets near and far (star look): centre, radius, rings (times the radius), tilt, colour (0 gold, 1 pale, 2 blue)
  { c: [-12, -1.4, -18], r: 1.9, rings: [2.0, 2.35], tilt: [14, -16], col: 0 }, { c: [13, 3.2, -30], r: 1.3, rings: [2.1], tilt: [22, 14], col: 1 },
  { c: [11, -5.2, -13], r: 0.75, rings: [], col: 2 }, { c: [-21, 7, -44], r: 1.7, rings: [1.9, 2.2], tilt: [-12, 8], col: 1 },
  { c: [-5, 6, -26], r: 0.6, rings: [], col: 0 }, { c: [24, -7, -40], r: 1.2, rings: [2.2], tilt: [30, -20], col: 0 }];
const G3GX = [ // spiral galaxies near and far (star look): centre, radius, tilt, how many stars, turn (degrees a second)
  { c: [15, 0.6, -28], r: 10, tilt: [62, -25], n: 2200, turn: 2 }, { c: [-17, 7, -45], r: 7, tilt: [40, 30], n: 1100, turn: -1.5 },
  { c: [-9, -8.5, -26], r: 4, tilt: [78, 10], n: 600, turn: 3 }, { c: [26, 12, -62], r: 6, tilt: [50, -40], n: 700, turn: 1.2 },
  { c: [3, 9, -52], r: 4, tilt: [30, 60], n: 500, turn: -2 }, { c: [-25, -6, -38], r: 5, tilt: [55, 20], n: 600, turn: 1.8 }];
const G3SO = [ // wireframe solids (default look): which, centre, size
  ['ico', [-8.8, 1.6, -6], 0.8], ['oct', [9.2, -3.2, -7], 1.4], ['oct', [-8.5, -6.7, -11], 1.2], ['ico', [10.5, 2.3, -13], 0.8], ['oct', [-2, 4.6, -18], 1.3]];
const G3CP = [ // candy planets (cute look): centre, radius, striped (and its first stripe) or a plain colour, a ring of lights (times the radius) and its tilt
  { c: [10, 0.1, -12], r: 1.5, stripe: 0, ring: 1.9, tilt: [25, -15] }, { c: [-11, 1.6, -16], r: 0.9, col: 2 }, { c: [-7, -5.6, -10], r: 0.8, stripe: 2 },
  { c: [14, 6, -26], r: 1.2, stripe: 3, ring: 2.0, tilt: [-20, 10] }, { c: [-15, -6, -24], r: 0.7, col: 4 }, { c: [3, 7.5, -30], r: 0.6, col: 0 }];
const G3RB = [ // ribbons (cute look): middle, slant (degrees), length, colour, phase: near and far, across and aslant
  { c: [0, 3.6, -10], ang: 8, len: 36, col: 4, ph: 0 }, { c: [0, -6, -7], ang: -12, len: 30, col: 0, ph: 1.7 },
  { c: [-2, 4.5, -24], ang: 22, len: 60, col: 2, ph: 3.1 }, { c: [-8, -0.5, -4], ang: -55, len: 20, col: 3, ph: 4.4 }];
const G3MD = {}; // data made once (rng): the galaxies' stars, the candy stars, the streaks
function g3MoreData() {
  if (G3MD.gal) return G3MD;
  const r = rng(2020); G3MD.gal = G3GX.map(G => { const pts = [];
    for (let i = 0; i < G.n; i++) { const rr = 0.4 + (G.r - 0.4) * r() ** 1.6, th = (i % 2) * Math.PI + 1.7 * Math.log(rr + 0.5) + 0.28 * Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(TAU * r()), y = (r() - 0.5) * 0.4 * (1.2 - rr / G.r);
      pts.push([rr, th, y, r(), r()]); }
    return pts; });
  G3MD.candy = []; const r2 = rng(2011);
  for (let i = 0; i < 11; i++) { const z = -16 + 12 * r2(), d = 8.73 - z, yc = 2.78 - 0.25 * d; let u = 1.7 * r2() - 0.85; const v = 1.6 * r2() - 0.8;
    if (Math.abs(u) < 0.45 && Math.abs(v) < 0.55) u = Math.sign(u || 1) * (0.45 + 0.4 * r2());
    G3MD.candy.push({ c: [u * 0.736 * d, yc + v * 0.414 * d, z], r: 0.4 + 0.4 * r2(), a0: TAU * r2(), spin: (r2() - 0.5) * 0.8, ph: TAU * r2(), col: i, hop: 0.6 + 0.4 * r2() }); }
  G3MD.streaks = []; const r3 = rng(2003);
  for (let i = 0; i < 140; i++) G3MD.streaks.push({ th: TAU * r3(), r: 6 + 7 * r3(), z0: 36 * r3(), col: i % 3, w: 0.7 + 0.6 * r3() });
  return G3MD;
}
function g3More(tt, kick, eye) {
  const P = g3Pal(), rgb = c => g3rgb(c).slice(0, 3), still = g3Still(), X = { back: [], backLights: [], sprites: [], front: [], lights: [], dots: [] };
  const G3g = g3Groups(NBAND, 3), lo = g3Level(G3g[0]), mid = g3Level(G3g[1]), hi = g3Level(G3g[2]), all = g3Level(Array.from({ length: NBAND }, (_, i) => i));
  const bars = P.bars.map(rgb), gold = rgb(P.frame), glint = rgb(P.glint), pale = rgb(P.strings[1] || P.glint), dark = rgb(T.bg), light = (dark[0] + dark[1] + dark[2]) / 3 > 0.5;
  const T0 = still ? 0 : tt, line = (pts, col, w, a, halo = 0.25, av) => X.back.push({ pts, col, w, a, halo, av });
  if (g3XOn('g3dome')) { // the celestial pole up and to the left, 30 units round the middle; the sky turns about it 1.2 degrees a second
    const C0 = [0, 0.6, 0], k = g3Norm([-6.5, 1.5, -20.7]), e1 = g3Norm(g3Cross(k, [0, 1, 0])), e2 = g3Cross(e1, k), D = 30, spin = T0 * 1.2 * Math.PI / 180, grid = bars[0];
    const sky = (dec, ra) => { const cd = Math.cos(dec), sd = Math.sin(dec), a = ra + spin; return [0, 1, 2].map(i => C0[i] + D * (sd * k[i] + cd * (Math.cos(a) * e1[i] + Math.sin(a) * e2[i]))); };
    for (let dec = 80; dec >= 10; dec -= 10) { const pts = []; for (let j = 0; j <= 160; j++) pts.push(sky(dec * Math.PI / 180, TAU * j / 160)); line(pts, grid, 0.07, dec % 30 ? 0.22 : 0.38, 0.2); }
    for (let hr = 0; hr < 24; hr++) { const pts = []; for (let j = 0; j <= 40; j++) pts.push(sky((87 - 82 * j / 40) * Math.PI / 180, TAU * hr / 24)); line(pts, grid, 0.05, (hr % 6 ? 0.14 : 0.3) + 0.25 * kick, 0.2); }
    const eps = 23.4 * Math.PI / 180, ecl = lam => sky(Math.asin(Math.sin(lam) * Math.sin(eps)), Math.atan2(Math.sin(lam) * Math.cos(eps), Math.cos(lam)));
    const pts = []; for (let j = 0; j <= 240; j++) pts.push(ecl(TAU * j / 240)); line(pts, gold, 0.12, 0.45 + 0.4 * Math.min(1, lo), 0.5);
    for (let j = 0; j < 24; j++) { const lam = TAU * j / 24, a = ecl(lam), b = g3Add(a, g3Norm([C0[0] - a[0], C0[1] - a[1], C0[2] - a[2]]), 0.7); line([a, b], gold, 0.08, 0.7, 0.3);
      if (j % 6 === 0) X.lights.push({ p: a, size: 0.9, col: g3Mix(gold, [1, 1, 1], 0.4), a: 0.9, star: false }); }
    X.lights.push({ p: sky(89.3 * Math.PI / 180, 0), size: 1.0, col: [1, 1, 1], a: 0.95, star: false }); // (the pole star)
  }
  if (g3XOn('g3planet')) G3PL.forEach((Q, i) => { // lit from the upper left; the rings behind the ball drawn before it, those in front after it
    const lit = [gold, pale, bars[0]][Q.col], body = light ? g3Mix(lit, [1, 1, 1], 0.3) : g3Mix(lit, dark, 0.3), shade = light ? g3Mix(lit, dark, 0.15).map(x => x * 0.55) : g3Mix(dark, bars[0], 0.12);
    const c = still ? Q.c : g3Add(Q.c, [0, 0.12 * Math.sin(0.3 * tt + i), 0]);
    X.sprites.push({ c, r: Q.r, kind: 0, col: body, col2: shade, a: 0.92, rim: 0.15 + 0.6 * Math.min(1, lo) });
    for (const m of Q.rings) { const pts = []; for (let j = 0; j <= 160; j++) { const th = TAU * j / 160; pts.push(g3Add(c, g3Turn([m * Q.r * Math.cos(th), 0, m * Q.r * Math.sin(th)], Q.tilt[0], Q.tilt[1]))); }
      const s = g3Split(pts, c, eye), col = m === Q.rings[0] ? gold : pale, w = 0.05 * Q.r, al = m === Q.rings[0] ? 0.8 : 0.5;
      for (const p of s.back) X.back.push({ pts: p, col, w, a: al * 0.7, halo: 0.3 }); for (const p of s.front) X.front.push({ pts: p, col, w, a: al, halo: 0.3 }); }
    if (i === 0) { const th = (still ? 0 : 0.15 * tt) + 1; X.sprites.push({ c: g3Add(c, [6.5 * Math.cos(th), 1.2 * Math.sin(th), 3.5 * Math.sin(th)]), r: 0.45, kind: 0, col: g3Mix(pale, [1, 1, 1], 0.3), col2: shade, a: 1, rim: 0.2 }); }
  });
  if (g3XOn('g3galaxy')) { const D = g3MoreData(); G3GX.forEach((G, gi) => { // each turns about its own axis; its stars flicker with the highs
    const sp = T0 * G.turn * Math.PI / 180, core = g3Mix(glint, [1, 1, 1], 0.3), arm = light ? bars[1] : pale;
    for (const [rr, th, y, s1, s2] of D.gal[gi]) { const a = th + sp, p = g3Add(G.c, g3Turn([rr * Math.cos(a), y, rr * Math.sin(a)], G.tilt[0], G.tilt[1])), u = rr / G.r;
      const tw = still ? 1 : 0.5 + 0.5 * Math.sin(tt * (2 + 5 * s1) + 40 * s2);
      X.dots.push(p, 0.05 + 0.05 * s2, g3Mix(core, arm, Math.min(1, u * 1.3)), (0.2 + 0.7 * (1 - u)) * (0.6 + 0.4 * Math.min(1, 0.4 + hi) * tw)); }
    X.lights.push({ p: G.c, size: 0.1 * G.r, col: core, a: 0.4 + 0.2 * Math.min(1, hi), star: false }); }); }
  if (g3XOn('g3floor')) { // the floor 3.8 below the middle, its grid fading with the distance; each of the last kicks a ring of light running out
    const y = -3.8, O = [0, y, -10], fade = p => Math.max(0, 1 - Math.hypot(p[0] - O[0], p[2] - O[2]) / 34), grid = g3Mix(glint, bars[0], 0.5);
    for (let x = -30; x <= 30; x += 2) { const pts = []; for (let z = 4; z >= -44; z -= 2) pts.push([x, y, z]); line(pts, grid, 0.05, x % 10 ? 0.3 : 0.55, 0.15, pts.map(fade)); }
    for (let z = 4; z >= -44; z -= 2) { const pts = []; for (let x = -30; x <= 30; x += 2) pts.push([x, y, z]); line(pts, grid, 0.05, z % 10 ? 0.3 : 0.55, 0.15, pts.map(fade)); }
    for (const [t0, n] of g3LastKicks(tt)) { const age = still ? 0.3 : tt - t0; if (age < 0 || age > 1.6) continue;
      const r = 3 + 24 * (age / 1.6) ** 0.6, pts = []; for (let j = 0; j <= 160; j++) pts.push([O[0] + r * Math.cos(TAU * j / 160), y, O[2] + r * Math.sin(TAU * j / 160)]);
      line(pts, n % 2 ? bars[1] : bars[2], 0.16, 0.95 * (1 - age / 1.6) ** 2, 0.8, pts.map(p => 0.4 + 0.6 * fade(p))); }
    const pts = []; for (let j = 0; j <= 200; j++) pts.push([14 * Math.cos(TAU * j / 200), y, -16 + 14 * Math.sin(TAU * j / 200)]); line(pts, bars[0], 0.12, 0.25 + 0.35 * Math.min(1, lo), 0.6, pts.map(fade));
  }
  if (g3XOn('g3solids')) { const G5 = g3Groups(NBAND, G3SO.length), phi = (1 + Math.sqrt(5)) / 2;
    const SH = { ico: [[-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0], [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi], [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]].map(v => v.map(x => x / 1.902)),
      oct: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] };
    const edges = V => { const e = [], d0 = Math.min(...V.slice(1).map(v => Math.hypot(v[0] - V[0][0], v[1] - V[0][1], v[2] - V[0][2]))); for (let a = 0; a < V.length; a++) for (let b = a + 1; b < V.length; b++) if (Math.abs(Math.hypot(V[a][0] - V[b][0], V[a][1] - V[b][1], V[a][2] - V[b][2]) - d0) < 1e-6) e.push([a, b]); return e; };
    G3SO.forEach(([kind, c, s0], i) => { const e = g3Level(G5[i]), s = s0 * (1 + 0.35 * Math.min(1, e)), an = 0.4 * i + T0 * (14 + 5 * i), V = SH[kind].map(v => g3Add(c, g3Turn(v.map(x => x * s), an, 0.7 * an, 1.3 * an)));
      const col = bars[i % bars.length]; for (const [a, b] of edges(SH[kind])) line([V[a], V[b]], col, 0.04, 0.55 + 0.4 * Math.min(1, e), 0.5);
      for (const v of V) X.lights.push({ p: v, size: 0.12, col: glint, a: 0.7, star: false }); }); }
  if (g3XOn('g3streaks')) { const D = g3MoreData(), L = 0.6 + 4.5 * Math.min(1, all); // flying towards the camera, 9 units a second, in a tunnel round the middle
    for (const S of D.streaks) { const z = -32 + ((S.z0 + 9 * T0) % 36), x = S.r * Math.cos(S.th), y = 0.6 + 0.62 * S.r * Math.sin(S.th), a = Math.min(1, (z + 32) / 6) * Math.max(0, Math.min(1, (4 - z) / 4));
      if (a > 0.01) line([[x, y, z - L], [x, y, z]], bars[S.col % bars.length], 0.05 * S.w, a * (0.35 + 0.5 * Math.min(1, all)), 0.4); } }
  if (g3XOn('g3candy')) { const D = g3MoreData(), pal = (P.beads || P.bars).map(rgb); // tumbling slowly, a hop on the kick
    for (const S of D.candy) X.sprites.push({ c: g3Add(S.c, [0, 0.35 * kick * S.hop, 0]), r: S.r, kind: 2, col: pal[S.col % pal.length], col2: [1, 1, 1], a: 0.92, ang: S.a0 + S.spin * T0, squash: still ? 1 : 0.72 + 0.28 * Math.cos(0.6 * tt + S.ph) }); }
  if (g3XOn('g3cplanet')) { const beat = still ? 0 : g3Beat(tt), pal = (P.beads || P.bars).map(rgb);
    G3CP.forEach((Q, i) => { const c = g3Add(Q.c, [0, 0.22 * Math.sin(Math.PI * beat + 1.3 * i), 0]);
      X.sprites.push(Q.col === undefined ? { c, r: Q.r, kind: 1, col: [1, 1, 1], col2: [1, 1, 1], a: 1, stripe: Q.stripe } : { c, r: Q.r, kind: 0, col: g3Mix(bars[Q.col], [1, 1, 1], 0.35), col2: bars[Q.col].map(x => x * 0.72), a: 1, rim: 0.3 });
      if (Q.ring) for (let j = 0; j < 26; j++) { const th = TAU * j / 26 + (still ? 0 : 0.25 * tt), p = g3Add(c, g3Turn([Q.ring * Q.r * Math.cos(th), 0, Q.ring * Q.r * Math.sin(th)], Q.tilt[0], Q.tilt[1]));
        const L = { p, size: 0.28 * Q.r / 1.5 + 0.1, col: pal[j % pal.length], a: 0.95, star: j % 3 === 0 }; (g3Dot([p[0] - c[0], p[1] - c[1], p[2] - c[2]], g3Norm([eye[0] - c[0], eye[1] - c[1], eye[2] - c[2]])) < 0 ? X.backLights : X.lights).push(L); }
    }); }
  if (g3XOn('g3ribbon')) G3RB.forEach((R, i) => { // waving with the mids, rolling slowly along; two strands, a few little stars on them
    const a = R.ang * Math.PI / 180, d = [Math.cos(a), Math.sin(a), 0], n = [-Math.sin(a), Math.cos(a), 0], A = 0.5 + 0.9 * Math.min(1, mid), col = bars[R.col % bars.length];
    for (const [off, al] of [[0, 0.7], [0.22, 0.35]]) { const pts = [];
      for (let j = 0; j <= 160; j++) { const s = (j / 160 - 0.5) * R.len, w = A * (Math.sin(s / 2.6 + R.ph + 0.8 * T0) + 0.4 * Math.sin(s / 1.1 + R.ph - 0.5 * T0));
        pts.push(g3Add(g3Add(g3Add(R.c, d, s), n, w - off), [0, 0, 1.8 * Math.cos(s / 4 + R.ph + 0.3 * T0)])); }
      line(pts, col, 0.08, al, 0.45);
      if (!off) for (let j = 12; j < 160; j += 32) X.lights.push({ p: g3Add(pts[j], n, 0.3), size: 0.28, col: glint, a: 0.9, star: true }); } });
  return X;
}

// ---- drawn through WebGL2: the lines and lights as the rings' (83-gl3d-forms.js), the sprites as squares turned to the camera
const G3VS_S = `#version 300 es
layout(location=0) in vec3 c; layout(location=1) in vec4 col; layout(location=2) in vec4 q; layout(location=3) in vec4 k; layout(location=4) in vec4 col2;
uniform mat4 vp; uniform vec3 cr; uniform vec3 cu; out vec4 vc; out vec4 vc2; out vec4 vk; out vec2 uv;
void main() { vec2 s = vec2(q.x, q.y * k.y); float ca = cos(q.w), sa = sin(q.w); vec2 r = vec2(ca * s.x - sa * s.y, sa * s.x + ca * s.y);
  gl_Position = vp * vec4(c + q.z * (r.x * cr + r.y * cu), 1.0); vc = col; vc2 = col2; vk = k; uv = q.xy; }`;
const G3FS_S = `#version 300 es
precision mediump float; in vec4 vc; in vec4 vc2; in vec4 vk; in vec2 uv; uniform vec3 pal[5]; out vec4 o;
void main() { float r = length(uv); vec3 L = normalize(vec3(-0.55, 0.5, 0.65)); vec3 rgb; float a;
  if (vk.x < 1.5) { if (r > 1.0) discard; vec3 n = vec3(uv, sqrt(max(0.0, 1.0 - r * r))); float l = max(0.0, dot(n, L));
    if (vk.x < 0.5) rgb = mix(vc2.rgb, vc.rgb, smoothstep(0.0, 0.85, l)) + vk.z * pow(r, 6.0) * vc.rgb;
    else { int i = int(mod(floor((uv.y * 0.5 + 0.5) * 6.0) + vk.w, 5.0)); rgb = pal[i] * (0.62 + 0.38 * l) + 0.5 * pow(max(0.0, dot(n, normalize(vec3(-0.4, 0.6, 0.7)))), 24.0); }
    a = vc.a * (1.0 - smoothstep(0.96, 1.0, r)); }
  else { float an = atan(uv.x, uv.y), m = 0.5 + 0.5 * cos(5.0 * an), d = r / mix(0.48, 1.0, pow(m, 1.5)); if (d > 1.0) discard;
    rgb = mix(vc.rgb, vc2.rgb, 0.6 * smoothstep(0.78, 0.95, d)); rgb = mix(rgb, vc2.rgb, 0.5 * (1.0 - smoothstep(0.0, 0.32, length(uv - vec2(-0.16, 0.2)))));
    a = vc.a * (1.0 - smoothstep(0.93, 1.0, d)); }
  o = vec4(rgb * a, a); }`;
function g3SpriteArrays(S) { // 6 corners a sprite: its middle, colours, corner and size and turn, kind and squash and rim and first stripe
  const n = S.length * 6, c = new Float32Array(3 * n), col = new Float32Array(4 * n), q = new Float32Array(4 * n), k = new Float32Array(4 * n), col2 = new Float32Array(4 * n);
  const cs = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; let v = 0;
  for (const s of S) for (const [x, y] of cs) { c.set(s.c, 3 * v); col.set([...s.col, s.a], 4 * v); q.set([x, y, s.r, s.ang || 0], 4 * v); k.set([s.kind, s.squash || 1, s.rim || 0, s.stripe || 0], 4 * v); col2.set([...s.col2, 1], 4 * v); v++; }
  return { arrs: [c, col, q, k, col2], n };
}
function g3MoreDraw(gl, vp, cam, tt, kick, h) { // (from g3Layer, before the spectrum: behind it)
  if (!g3XHere().some(k => +opt[k])) return null;
  const X = g3More(tt, kick, cam.eye);
  if (!G3.rib) { G3.rib = g3Prog(gl, G3VS_R, G3FS_R); G3.bead = g3Prog(gl, G3VS_B, G3FS_B); }
  if (!G3.spr) G3.spr = g3Prog(gl, G3VS_S, G3FS_S);
  gl.disable(gl.CULL_FACE); gl.depthMask(false);
  const send = (D, arrs) => { gl.bindVertexArray(D.vao); arrs.forEach((a, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, D.bufs[i]); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW); }); };
  const lines = (L, key) => { const R = g3Ribbons(L, cam.eye); if (!R.n) return; const D = g3Dyn(gl, key); gl.useProgram(G3.rib.p); gl.uniformMatrix4fv(G3.rib.u.vp, false, vp); send(D, [R.pos, R.col, R.acr]); gl.drawArrays(gl.TRIANGLES, 0, R.n); };
  const lights = (Ls, dots, key) => { const n = Ls.length + dots.length / 4; if (!n) return;
    const pos = new Float32Array(3 * n), col = new Float32Array(4 * n), sz = new Float32Array(2 * n);
    Ls.forEach((L, i) => { pos.set(L.p, 3 * i); col.set([...L.col, L.a], 4 * i); sz.set([2 * L.size, L.star ? 1 : 0], 2 * i); });
    for (let i = Ls.length, j = 0; j < dots.length; i++, j += 4) { pos.set(dots[j], 3 * i); col.set([...dots[j + 2], dots[j + 3]], 4 * i); sz.set([2 * dots[j + 1], 0], 2 * i); }
    const D = g3Dyn(gl, key); gl.useProgram(G3.bead.p); gl.uniformMatrix4fv(G3.bead.u.vp, false, vp); gl.uniform1f(G3.bead.u.px, h / Math.tan(cam.fovy / 2) / 2); send(D, [pos, col, sz]); gl.drawArrays(gl.POINTS, 0, n); };
  lines(X.back, 'xBack'); lights(X.backLights, [], 'xBackL');
  if (X.sprites.length) {
    if (!G3.sprV) { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const bufs = [];
      for (const [loc, n] of [[0, 3], [1, 4], [2, 4], [3, 4], [4, 4]]) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); bufs.push(b); }
      gl.bindVertexArray(null); G3.sprV = { vao, bufs }; }
    const sorted = X.sprites.slice().sort((a, b) => Math.hypot(...g3Add(b.c, cam.eye, -1)) - Math.hypot(...g3Add(a.c, cam.eye, -1))), S = g3SpriteArrays(sorted); // (far first)
    const f = g3Norm(g3Add(cam.at, cam.eye, -1)), cr = g3Norm(g3Cross(f, [0, 1, 0])), cu = g3Cross(cr, f), pal = (g3Pal().beads || g3Pal().bars).concat(g3Pal().bars).slice(0, 5).map(c => g3rgb(c).slice(0, 3));
    gl.useProgram(G3.spr.p); gl.uniformMatrix4fv(G3.spr.u.vp, false, vp); gl.uniform3fv(G3.spr.u.cr, cr); gl.uniform3fv(G3.spr.u.cu, cu); gl.uniform3fv(G3.spr.u['pal[0]'], pal.flat());
    send(G3.sprV, S.arrs); gl.drawArrays(gl.TRIANGLES, 0, S.n);
  }
  lines(X.front, 'xFront'); lights(X.lights, X.dots, 'xLights');
  gl.bindVertexArray(null); gl.depthMask(true); return X;
}

// ---- P > 3D: the look's three switches under the spectrum's shape
if (typeof g3Panel === 'function') g3Panel = (prev => function () {
  prev(); const at = typeof document !== 'undefined' && document.getElementById('o_g3form'); if (!at || document.getElementById('o_g3dome')) return;
  const row = at.closest ? at.closest('label') : at.parentNode, all = [].concat(...Object.values(G3X));
  row.insertAdjacentHTML('afterend', `<div class="chk" id="o_g3more"><span>${tr('l_g3more')}</span>` + all.map(k => `<label><input type="checkbox" id="o_${k}"><span>${tr('c_' + k)}</span></label>`).join('') + '</div>');
  for (const k of all) document.getElementById('o_' + k).addEventListener('change', e => { setOpt(k, e.target.checked ? 1 : 0); e.target.blur(); });
})(g3Panel);
if (typeof g3Sync === 'function') g3Sync = (prev => function () {
  prev(); if (typeof document === 'undefined' || !document.getElementById('o_g3dome')) return;
  const here = g3XHere(); for (const k of [].concat(...Object.values(G3X))) { const el = document.getElementById('o_' + k), lab = el && el.parentNode; if (!el) continue; el.checked = !!+opt[k]; if (lab) lab.hidden = !here.includes(k); }
})(g3Sync);

// ---- for an export (meta.layer3d.more): which are on and where they stand, so an AI or a script can build them (not built by the bridge's scripts yet)
function g3MoreExport() {
  const on = g3XHere().filter(k => +opt[k]); if (!on.length) return null;
  const P = g3Pal(), hex = c => '#' + g3rgb(c).slice(0, 3).map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase(), out = { look: opt.look, on, colors: { bars: P.bars.map(hex), frame: hex(P.frame), glint: hex(P.glint) } };
  if (on.includes('g3dome')) out.dome = { center: [0, 0.6, 0], radius: 30, pole: g3Norm([-6.5, 1.5, -20.7]).map(v => Math.round(v * 1e4) / 1e4), turn: 1.2, parallels: [80, 70, 60, 50, 40, 30, 20, 10], hours: 24, ecliptic_tilt: 23.4,
    rules: 'parallels and hour lines in bars[0]; the ecliptic in frame, alpha 0.45 + 0.4 * min(1, lows); the hour lines\' alpha + 0.25 * kick; the sky turns turn degrees a second about the pole' };
  if (on.includes('g3planet')) out.planets = { list: G3PL, rules: 'balls lit from (-0.55, 0.5, 0.65) in view space; rings (radius times the ball\'s) tilted tilt_x then tilt_z degrees; the rim brightens with the lows (0.25 + 0.9 * min(1, lows))' };
  if (on.includes('g3galaxy')) out.galaxies = { list: G3GX, rules: 'two log-spiral arms (th = arm * pi + 1.7 ln(r + 0.5)), turning turn degrees a second about the disc\'s axis; the stars flicker with the highs' };
  if (on.includes('g3floor')) out.floor = { height: -3.8, step: 2, half_width: 30, near: 4, far: -44, center: [0, -3.8, -10], fade: 'alpha times max(0, 1 - distance from center / 34)', kick: 'each kick a ring from radius 3 to 27 over 1.6 s, alpha (1 - age / 1.6)^2' };
  if (on.includes('g3solids')) out.solids = { list: G3SO.map(([kind, c, s]) => ({ kind: kind === 'ico' ? 'icosahedron' : 'octahedron', center: c, size: s })), rules: 'each turned 14 + 5 i degrees a second about x, 0.7 times that about z, 1.3 times about y; size times 1 + 0.35 * min(1, its fifth of the bands)' };
  if (on.includes('g3streaks')) out.streaks = { count: 140, tunnel: [6, 13], speed: 9, rules: 'from z = -32 to 4, 9 units a second towards the camera; length 0.6 + 4.5 * min(1, all bands)' };
  if (on.includes('g3candy')) out.candy = { count: 11, rules: 'five-pointed stars in the look\'s bead colours, turning slowly in their plane and squashed as they tumble; a hop of 0.35 * kick' };
  if (on.includes('g3cplanet')) out.candy_planets = { list: G3CP, rules: 'striped balls (bands from the look\'s beads) or plain ones; a ring of 26 small lights where ring is set; bobbing 0.22 on the beat' };
  if (on.includes('g3ribbon')) out.ribbons = { list: G3RB, rules: 'two strands each, waving 0.5 + 0.9 * min(1, mids) across their length, rolling in depth; small stars on the first strand' };
  return out;
}
