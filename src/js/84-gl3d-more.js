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
// Since 2026-12-21 they stand all round the middle (Linn: "但为什么似乎只有一个角度能看到3d,比如前面有,但是背后没有"), so the camera finds them
// from any side as it turns; the floor's grid is centred under the rings, and its horizon ring and kick rings stay right behind the rings as
// the camera sees them, whichever way it has turned ("中心不会移动,导致角度一变就有点不太和谐"); the planets come in more kinds ("可以再多一些
// 种类,然后优化一下建模"), lit from one place in the world. Read from the song time and the bands at that time, as the rest of the layer is; with reduced motion set, nothing moves.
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

// ---- where things stand: round the middle, so the camera finds them from any side (Linn 2026-12-21: "但为什么似乎只有一个角度能看到3d,
// 比如前面有,但是背后没有"; until then they all stood on the far side of the camera's first place). n places at even turns (a little jitter),
// dMin..dMax out from the upright through the middle, above or below the line the camera looks along from across the middle (so most of
// them stand clear of the logo; one that passes right behind it as the camera turns is hidden for a moment)
function g3Round(seed, n, dMin, dMax, vMin = 0.12, vMax = 0.36, up = false) { // (up: all above the line, clear of the cute look's sea of clouds)
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) { const th = TAU * (i + 0.15 + 0.7 * r()) / n, d = dMin + (dMax - dMin) * r(), s = up || (i * 7 + 3) % 4 < 2 ? 1 : -1, v = vMin + (vMax - vMin) * r();
    out.push({ p: [d * Math.sin(th), 0.6 - 0.25 * d + s * v * (d + 9), d * Math.cos(th)], th, d, s, a: r(), b: r(), c: r() }); }
  return out;
}
const G3MD = {}; // made once (rng): planets, galaxies and their stars, solids, candy stars, candy planets, ribbons, streaks
function g3MoreData() {
  if (G3MD.pl) return G3MD;
  // planets (star look): 16 round the middle, 16-46 out; kinds: 3 banded gas giant, 4 rocky with craters, 5 icy with caps, 0 plain with a glowing air
  G3MD.pl = g3Round(2101, 16, 16, 46, 0.16, 0.36).map((q, i) => ({ c: q.p, r: 0.6 + (0.7 + 1.3 * q.a) * q.d / 30, kind: [3, 4, 5, 0, 3, 4][i % 6], col: (i * 5 + 1) % 3, seed: Math.floor(97 * q.b),
    rings: q.c < 0.4 ? [1.8 + 0.3 * q.b, 2.15 + 0.3 * q.b] : q.c < 0.55 ? [2.0] : [], tilt: [-25 + 50 * q.a, -30 + 60 * q.c], moon: i % 5 === 0 }));
  const r = rng(2020); // galaxies (star look): 10 round the middle, 30-70 out
  G3MD.gx = g3Round(2102, 10, 30, 70, 0.12, 0.32).map(q => ({ c: q.p, r: 3 + 6 * q.a, tilt: [30 + 50 * q.b, -60 + 120 * q.c], n: Math.round(400 + 800 * q.a), turn: (q.b < 0.5 ? -1 : 1) * (1 + 2 * q.c) }));
  G3MD.gal = G3MD.gx.map(G => { const pts = [];
    for (let i = 0; i < G.n; i++) { const rr = 0.4 + (G.r - 0.4) * r() ** 1.6, th = (i % 2) * Math.PI + 1.7 * Math.log(rr + 0.5) + 0.28 * Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(TAU * r()), y = (r() - 0.5) * 0.4 * (1.2 - rr / G.r);
      pts.push([rr, th, y, r(), r()]); }
    return pts; });
  G3MD.so = g3Round(2103, 9, 10, 22, 0.15, 0.4).map((q, i) => ({ kind: i % 2 ? 'oct' : 'ico', c: q.p, s: 0.8 + 0.6 * q.a })); // solids (default look)
  G3MD.candy = g3Round(2104, 24, 9, 24, 0.22, 0.42).map((q, i) => ({ c: q.p, r: 0.4 + 0.4 * q.a, a0: TAU * q.b, spin: (q.c - 0.5) * 0.8, ph: TAU * q.a, col: i, hop: 0.6 + 0.4 * q.c })); // candy stars (cute look)
  // candy planets (cute look): 14 round the middle, all above the sea of clouds (two in three high, clear of the badge as they pass it; the rest low, beside it),
  // turned 132 degrees so that from the first camera place four faces show, none behind the badge, under the BPM box or a candy star (and a few degrees either way too); soft pastel jelly with a little face (Linn 2026-12-22 picked C
  // of three sketches: "B / C"); kinds: 1 wavy stripes, 6 big dots, 7 swirl, 8 plain with a cream belt; some with a fat candy ring
  G3MD.cp = g3Round(2105, 14, 12, 34, 0.2, 0.28, true).map((q, i) => ({ c: g3Turn(i % 3 ? q.p : [q.p[0], 0.6 - 0.25 * q.d + (0.03 + 0.07 * q.b) * (q.d + 9), q.p[2]], 0, 0, 132), r: 0.6 + (0.6 + 1.0 * q.a) * q.d / 22, kind: [1, 6, 7, 8, 1, 7, 6][i % 7], col: i % 5, seed: (i * 3) % 5, ring: q.c < 0.35 ? 1.9 : 0, tilt: [-25 + 50 * q.b, -20 + 40 * q.a] }));
  // ribbons (cute look): five soft loops round the whole scene, near and far, high and low, each tilted a little (so they cross the view aslant)
  G3MD.rb = [[15, 5.5, 8, -6, 4], [22, -6.5, -10, 9, 0], [30, 9, 14, 4, 2], [18, -2.5, -5, -14, 3], [38, 2, 6, 12, 1]].map(([R, y, ax, az, col], i) => ({ R, y, tilt: [ax, az], col, ph: 1.3 * i }));
  G3MD.streaks = []; const r3 = rng(2003);
  for (let i = 0; i < 140; i++) G3MD.streaks.push({ th: TAU * r3(), r: 6 + 7 * r3(), z0: 36 * r3(), col: i % 3, w: 0.7 + 0.6 * r3() });
  return G3MD;
}
function g3More(tt, kick, eye) {
  const P = g3Pal(), rgb = c => g3rgb(c).slice(0, 3), still = g3Still(), X = { back: [], backLights: [], sprites: [], front: [], lights: [], dots: [] }, D = g3MoreData();
  const G3g = g3Groups(NBAND, 3), lo = g3Level(G3g[0]), mid = g3Level(G3g[1]), hi = g3Level(G3g[2]), all = g3Level(Array.from({ length: NBAND }, (_, i) => i));
  const bars = P.bars.map(rgb), gold = rgb(P.frame), glint = rgb(P.glint), pale = rgb(P.strings[1] || P.glint), dark = rgb(T.bg), light = (dark[0] + dark[1] + dark[2]) / 3 > 0.5;
  const T0 = still ? 0 : tt, line = (pts, col, w, a, halo = 0.25, av) => X.back.push({ pts, col, w, a, halo, av });
  const toEye = c => g3Norm([eye[0] - c[0], eye[1] - c[1], eye[2] - c[2]]);
  if (g3XOn('g3dome')) { // the celestial sphere 30 units round the middle, its pole up and to the left of the first view; the sky turns about it 1.2 degrees a second
    const C0 = [0, 0.6, 0], k = g3Norm([-6.5, 1.5, -20.7]), e1 = g3Norm(g3Cross(k, [0, 1, 0])), e2 = g3Cross(e1, k), Dd = 30, spin = T0 * 1.2 * Math.PI / 180, grid = bars[0];
    const sky = (dec, ra) => { const cd = Math.cos(dec), sd = Math.sin(dec), a = ra + spin; return [0, 1, 2].map(i => C0[i] + Dd * (sd * k[i] + cd * (Math.cos(a) * e1[i] + Math.sin(a) * e2[i]))); };
    for (let dec = 80; dec >= -80; dec -= 10) { const pts = []; for (let j = 0; j <= 160; j++) pts.push(sky(dec * Math.PI / 180, TAU * j / 160)); line(pts, grid, 0.07, (dec % 30 ? 0.22 : 0.38) * (dec < 0 ? 0.7 : 1), 0.2); } // (both halves: the far side too)
    for (let hr = 0; hr < 24; hr++) { const pts = []; for (let j = 0; j <= 80; j++) pts.push(sky((87 - 174 * j / 80) * Math.PI / 180, TAU * hr / 24)); line(pts, grid, 0.05, (hr % 6 ? 0.14 : 0.3) + 0.25 * kick, 0.2); }
    const eps = 23.4 * Math.PI / 180, ecl = lam => sky(Math.asin(Math.sin(lam) * Math.sin(eps)), Math.atan2(Math.sin(lam) * Math.cos(eps), Math.cos(lam)));
    const pts = []; for (let j = 0; j <= 240; j++) pts.push(ecl(TAU * j / 240)); line(pts, gold, 0.12, 0.45 + 0.4 * Math.min(1, lo), 0.5);
    for (let j = 0; j < 24; j++) { const lam = TAU * j / 24, a = ecl(lam), b = g3Add(a, g3Norm([C0[0] - a[0], C0[1] - a[1], C0[2] - a[2]]), 0.7); line([a, b], gold, 0.08, 0.7, 0.3);
      if (j % 6 === 0) X.lights.push({ p: a, size: 0.9, col: g3Mix(gold, [1, 1, 1], 0.4), a: 0.9, star: false }); }
    X.lights.push({ p: sky(89.3 * Math.PI / 180, 0), size: 1.0, col: [1, 1, 1], a: 0.95, star: false }); // (the pole star)
  }
  if (g3XOn('g3planet')) D.pl.forEach((Q, i) => { // the rings behind the ball drawn before it, those in front after it
    const lit = [gold, pale, bars[0]][Q.col], body = light ? g3Mix(lit, [1, 1, 1], 0.3) : g3Mix(lit, dark, 0.2), shade = light ? g3Mix(lit, dark, 0.15).map(x => x * 0.5) : g3Mix(dark, bars[0], 0.12);
    const c = still ? Q.c : g3Add(Q.c, [0, 0.12 * Math.sin(0.3 * tt + i), 0]);
    X.sprites.push({ c, r: Q.r, kind: Q.kind, col: body, col2: shade, a: 0.95, rim: (Q.kind === 0 ? 0.5 : 0.15) + 0.6 * Math.min(1, lo), stripe: Q.seed });
    for (const m of Q.rings) { const pts = []; for (let j = 0; j <= 160; j++) { const th = TAU * j / 160; pts.push(g3Add(c, g3Turn([m * Q.r * Math.cos(th), 0, m * Q.r * Math.sin(th)], Q.tilt[0], Q.tilt[1]))); }
      const s = g3Split(pts, c, eye), col = m === Q.rings[0] ? gold : pale, w = 0.05 * Q.r, al = m === Q.rings[0] ? 0.8 : 0.5;
      for (const p of s.back) X.back.push({ pts: p, col, w, a: al * 0.7, halo: 0.3 }); for (const p of s.front) X.front.push({ pts: p, col, w, a: al, halo: 0.3 }); }
    if (Q.moon) { const th = (still ? 0 : 0.15 * tt) + i; X.sprites.push({ c: g3Add(c, [3.2 * Q.r * Math.cos(th), 0.6 * Q.r * Math.sin(th), 1.8 * Q.r * Math.sin(th)]), r: 0.22 * Q.r, kind: 4, col: g3Mix(pale, [1, 1, 1], 0.3), col2: shade, a: 1, rim: 0.1, stripe: i + 7 }); }
  });
  if (g3XOn('g3galaxy')) D.gx.forEach((G, gi) => { // each turns about its own axis; its stars flicker with the highs
    const sp = T0 * G.turn * Math.PI / 180, core = g3Mix(glint, [1, 1, 1], 0.3), arm = light ? bars[1] : pale;
    for (const [rr, th, y, s1, s2] of D.gal[gi]) { const a = th + sp, p = g3Add(G.c, g3Turn([rr * Math.cos(a), y, rr * Math.sin(a)], G.tilt[0], G.tilt[1])), u = rr / G.r;
      const tw = still ? 1 : 0.5 + 0.5 * Math.sin(tt * (2 + 5 * s1) + 40 * s2);
      X.dots.push(p, 0.05 + 0.05 * s2, g3Mix(core, arm, Math.min(1, u * 1.3)), (0.2 + 0.7 * (1 - u)) * (0.6 + 0.4 * Math.min(1, 0.4 + hi) * tw)); }
    X.lights.push({ p: G.c, size: 0.1 * G.r, col: core, a: 0.4 + 0.2 * Math.min(1, hi), star: false }); });
  if (g3XOn('g3floor')) { // the floor 3.8 below the middle, its grid round the upright under the rings and fading out; each of the last kicks a ring of light running out from behind the rings, as seen from the camera
    const y = -3.8, fade = p => Math.max(0, 1 - Math.hypot(p[0], p[2]) / 40), grid = g3Mix(glint, bars[0], 0.5);
    for (let x = -40; x <= 40; x += 2) { const pts = []; for (let z = -40; z <= 40; z += 2) pts.push([x, y, z]); line(pts, grid, 0.05, x % 10 ? 0.3 : 0.55, 0.15, pts.map(fade)); }
    for (let z = -40; z <= 40; z += 2) { const pts = []; for (let x = -40; x <= 40; x += 2) pts.push([x, y, z]); line(pts, grid, 0.05, z % 10 ? 0.3 : 0.55, 0.15, pts.map(fade)); }
    const e = eye || [0, 0, 1], eh = Math.hypot(e[0], e[2]) || 1, O = [-10 * e[0] / eh, y, -10 * e[2] / eh], near = p => Math.max(0, 1 - Math.hypot(p[0] - O[0], p[2] - O[2]) / 34);
    for (const [t0, n] of g3LastKicks(tt)) { const age = still ? 0.3 : tt - t0; if (age < 0 || age > 1.6) continue; // the kick rings go out from 10 past the upright, on the far side from the camera: right behind the rings from any side
      const r = 3 + 24 * (age / 1.6) ** 0.6, pts = []; for (let j = 0; j <= 160; j++) pts.push([O[0] + r * Math.cos(TAU * j / 160), y, O[2] + r * Math.sin(TAU * j / 160)]);
      line(pts, n % 2 ? bars[1] : bars[2], 0.16, 0.95 * (1 - age / 1.6) ** 2, 0.8, pts.map(p => 0.4 + 0.6 * near(p))); }
    const H = [-16 * e[0] / eh, y, -16 * e[2] / eh], pts = []; for (let j = 0; j <= 200; j++) pts.push([H[0] + 14 * Math.cos(TAU * j / 200), y, H[2] + 14 * Math.sin(TAU * j / 200)]); // the horizon ring, behind the rings from any side too
    line(pts, bars[0], 0.12, 0.25 + 0.35 * Math.min(1, lo), 0.6, pts.map(p => Math.max(0, 1 - Math.hypot(p[0] - O[0], p[2] - O[2]) / 34)));
  }
  if (g3XOn('g3solids')) { const G5 = g3Groups(NBAND, D.so.length), phi = (1 + Math.sqrt(5)) / 2;
    const SH = { ico: [[-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0], [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi], [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]].map(v => v.map(x => x / 1.902)),
      oct: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] };
    const edges = V => { const e = [], d0 = Math.min(...V.slice(1).map(v => Math.hypot(v[0] - V[0][0], v[1] - V[0][1], v[2] - V[0][2]))); for (let a = 0; a < V.length; a++) for (let b = a + 1; b < V.length; b++) if (Math.abs(Math.hypot(V[a][0] - V[b][0], V[a][1] - V[b][1], V[a][2] - V[b][2]) - d0) < 1e-6) e.push([a, b]); return e; };
    D.so.forEach((S, i) => { const e = g3Level(G5[i]), s = S.s * (1 + 0.35 * Math.min(1, e)), an = 0.4 * i + T0 * (14 + 5 * (i % 5)), V = SH[S.kind].map(v => g3Add(S.c, g3Turn(v.map(x => x * s), an, 0.7 * an, 1.3 * an)));
      const col = bars[i % bars.length]; for (const [a, b] of edges(SH[S.kind])) line([V[a], V[b]], col, 0.04, 0.55 + 0.4 * Math.min(1, e), 0.5);
      for (const v of V) X.lights.push({ p: v, size: 0.12, col: glint, a: 0.7, star: false }); }); }
  if (g3XOn('g3streaks')) { const L = 0.6 + 4.5 * Math.min(1, all), C0 = [0, 0.6, 0], ax = g3Norm([eye[0] - C0[0], 0, eye[2] - C0[2]]), side = [ax[2], 0, -ax[0]]; // flying towards the camera
    // from wherever it is (in a tunnel round the line from the far side through the middle to the camera), 9 units a second
    for (const S of D.streaks) { const z = -32 + ((S.z0 + 9 * T0) % 36), u = S.r * Math.cos(S.th), v = 0.62 * S.r * Math.sin(S.th), a = Math.min(1, (z + 32) / 6) * Math.max(0, Math.min(1, (4 - z) / 4));
      const at = zz => [C0[0] + u * side[0] + zz * ax[0], C0[1] + v, C0[2] + u * side[2] + zz * ax[2]];
      if (a > 0.01) line([at(z - L), at(z)], bars[S.col % bars.length], 0.05 * S.w, a * (0.35 + 0.5 * Math.min(1, all)), 0.4); } }
  if (g3XOn('g3candy')) { const pal = (P.beads || P.bars).map(rgb); // tumbling slowly, a hop on the kick
    for (const S of D.candy) X.sprites.push({ c: g3Add(S.c, [0, 0.35 * kick * S.hop, 0]), r: S.r, kind: 2, col: pal[S.col % pal.length], col2: [1, 1, 1], a: 0.92, ang: S.a0 + S.spin * T0, squash: still ? 1 : 0.72 + 0.28 * Math.cos(0.6 * tt + S.ph) }); }
  if (g3XOn('g3cplanet')) { const beat = still ? 0 : g3Beat(tt), pal = g3CandyPal(), night = typeof LOOK === 'object' && LOOK.on && LOOK.on.name === 'night';
    const shade = night ? [0.78, 0.7, 0.95] : [1, 0.8, 0.88]; X.ol = night ? [0.62, 0.86, 1] : [0.45, 0.78, 1]; // (the shadow side a warm pastel, pink by day and lavender by night, never grey; the outline the clouds' blue)
    D.cp.forEach((Q, i) => { const c = g3Add(Q.c, [0, 0.22 * Math.sin(Math.PI * beat + 1.3 * i), 0]); // (a ringed one's square is 1.9 times as big, the ring drawn in it round the ball)
      X.sprites.push({ c, r: Q.ring ? Q.ring * Q.r : Q.r, kind: Q.kind, col: shade, col2: g3Mix(pal[(Q.seed + 1) % 5], [1, 1, 1], 0.3), a: 1, rim: Q.ring ? 2 + Math.max(-0.45, Math.min(0.45, Q.tilt[1] * Math.PI / 180)) : 0, stripe: Q.seed });
    }); }
  if (g3XOn('g3ribbon')) D.rb.forEach((R, i) => { // loops round the whole scene, waving with the mids and rolling slowly along; two strands, a few little stars on them
    const A = 0.5 + 0.9 * Math.min(1, mid), col = bars[R.col % bars.length], n = 240;
    for (const [off, al] of [[0, 0.7], [0.22, 0.35]]) { const pts = [];
      for (let j = 0; j <= n; j++) { const th = TAU * j / n, w = A * (Math.sin(5 * th + R.ph + 0.8 * T0) + 0.4 * Math.sin(11 * th + R.ph - 0.5 * T0)), rr = R.R + 1.6 * Math.cos(3 * th + R.ph + 0.3 * T0);
        pts.push(g3Add([0, R.y, 0], g3Turn([rr * Math.cos(th), w - off, rr * Math.sin(th)], R.tilt[0], R.tilt[1]))); }
      line(pts, col, 0.08 * R.R / 18, al, 0.45);
      if (!off) for (let j = 6; j < n; j += 24) X.lights.push({ p: g3Add(pts[j], [0, 0.3, 0]), size: 0.28 * R.R / 18, col: glint, a: 0.9, star: true }); } });
  return X;
}

// ---- drawn through WebGL2: the lines and lights as the rings' (83-gl3d-forms.js), the sprites as squares turned to the camera. A sprite's kind and
// seed come flat (not blended between its corners) and are rounded before they pick a colour: blended, a seed of 3 could come as 2.9999 on one
// pixel and 3.0001 on the next, and the candy planets flickered between two colours (Linn 2026-12-22: "它一直会切换颜色,在那闪"). A ball's light
// comes from one place in the world (ld, in the camera's space), so seen from the far side a planet is a crescent; up (upv) is the world's
// up in the camera's space (bands and caps run round it).
const G3VS_S = `#version 300 es
layout(location=0) in vec3 c; layout(location=1) in vec4 col; layout(location=2) in vec4 q; layout(location=3) in vec4 k; layout(location=4) in vec4 col2;
uniform mat4 vp; uniform vec3 cr; uniform vec3 cu; out vec4 vc; out vec4 vc2; flat out vec4 vk; out vec2 uv;
void main() { vec2 s = vec2(q.x, q.y * k.y); float ca = cos(q.w), sa = sin(q.w); vec2 r = vec2(ca * s.x - sa * s.y, sa * s.x + ca * s.y);
  gl_Position = vp * vec4(c + q.z * (r.x * cr + r.y * cu), 1.0); vc = col; vc2 = col2; vk = k; uv = q.xy; }`;
const G3FS_S = `#version 300 es
precision highp float; in vec4 vc; in vec4 vc2; flat in vec4 vk; in vec2 uv; uniform vec3 pal[5]; uniform vec3 ld; uniform vec3 upv; uniform vec3 ol; out vec4 o;
vec3 pc(float x) { int i = int(mod(floor(x + 0.5), 5.0) + 0.5); return pal[i > 4 ? 0 : i]; } // (a colour of the palette by a whole number: rounded first, so a seed that comes as 2.9999 is still 3)
vec3 pp(float x) { return mix(pc(x), vec3(1.0), 0.18); } // (and paler)
const vec3 CREAM = vec3(1.0, 0.97, 0.93), INK = vec3(0.36, 0.3, 0.52);
float odd(float x) { float f = fract(x), e = min(abs(f - 0.5), min(f, 1.0 - f)), w = clamp(fwidth(x), 1e-4, 0.25); return mix(0.5, step(0.5, f), clamp(e / w, 0.0, 1.0)); } // (1 on the odd half of each whole x, 0 on the even, blended over a pixel at the edges: no jagged stripes)
float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 0.0)), h3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(h3(i + vec3(0.0, 0.0, 1.0)), h3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 1.0)), h3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }
void main() { float r = length(uv), k = floor(vk.x + 0.5), sd = floor(vk.w + 0.5); vec3 rgb; float a;
  if (k == 1.0 || k > 5.5) { // candy planets (cute look): pastel jelly (1 wavy stripes, 6 big dots, 7 swirl, 8 a cream belt) with a little face upright to the camera, maybe a fat candy ring
    bool ring = vk.z > 1.0; vec2 b = uv * (ring ? 1.9 : 1.0); float rb = length(b), px = max(fwidth(rb), 1e-4), ba = 1.0 - smoothstep(1.0 - 1.5 * px, 1.0, rb); vec3 bc = vec3(0.0);
    if (ba > 0.0) { vec3 n = vec3(b, sqrt(max(0.0, 1.0 - rb * rb))), base = pp(sd), col; float lat = dot(n, upv), l = dot(n, ld), lon = atan(n.x, n.z);
      if (k < 1.5) { float t = (lat + 0.1 * sin(3.0 * lon + sd)) * 1.9 + 4.0 + sd; col = mix(base, fract(t * 0.25) > 0.5 ? pp(sd + 2.0) : CREAM, odd(t * 0.5)); }
      else if (k < 6.5) { vec3 p = n * 1.55 + sd * 0.37, f = fract(p) - 0.5, cl = floor(p); float w = max(fwidth(length(f)), 0.01); col = mix(base, mod(cl.x + cl.y + cl.z, 2.0) < 0.5 ? CREAM : pp(sd + 2.0), 1.0 - smoothstep(0.26 - w, 0.26 + w, length(f))); }
      else if (k < 7.5) { vec3 s = normalize(cross(upv, vec3(0.0, 0.0, 1.0)) + vec3(1e-4)); col = mix(base, CREAM, odd((atan(dot(n, cross(upv, s)), dot(n, s)) * 0.9549 + lat * 2.2 + sd) * 0.5)); }
      else { float w = max(fwidth(lat), 1e-4); col = mix(base, CREAM, 1.0 - smoothstep(0.16 - w, 0.16 + w, abs(lat))); }
      col = mix((col * 0.7 + vc.rgb * 0.3) * 0.93, col, smoothstep(-0.22, 0.02, l)) + 0.18 * smoothstep(0.72, 1.0, rb) * smoothstep(0.0, 0.5, l); // (cel light: the shadow side a warm pastel)
      col = mix(col, ol, 0.85 * smoothstep(0.9, 0.97, rb)); // (a soft outline in the clouds' blue)
      vec2 u2 = normalize(ld.xy + vec2(1e-4)), v2 = vec2(-u2.y, u2.x), q = b - 0.48 * u2; // (the candy shine, towards the light)
      float sh = max(1.0 - smoothstep(0.82, 1.0, length(vec2(dot(q, v2) / 0.27, dot(q, u2) / 0.12))), 1.0 - smoothstep(0.75, 1.0, length(b - 0.66 * u2 - 0.2 * v2) / 0.055));
      col = mix(col, vec3(1.0), 0.9 * sh * step(rb, 0.9));
      float fv = smoothstep(20.0, 34.0, 1.0 / px); // (the face: gone on a planet under about 20 pixels across its radius, whole from 34; three looks by the seed)
      if (fv > 0.0) { float e = mod(sd, 3.0), fy = -0.12;
        for (int j = 0; j < 2; j++) { float ex = j == 0 ? -0.24 : 0.24;
          if (e < 0.5) { col = mix(col, INK, fv * (1.0 - smoothstep(0.075, 0.085, length(b - vec2(ex, fy))))); col = mix(col, vec3(1.0), fv * (1.0 - smoothstep(0.02, 0.03, length(b - vec2(ex - 0.025, fy + 0.03))))); }
          else { float dy = (b.y - fy) * (e < 1.5 ? 1.0 : -1.0); col = mix(col, INK, fv * (1.0 - smoothstep(0.016, 0.026, abs(length(vec2(b.x - ex, dy + 0.06)) - 0.09))) * step(0.02, dy + 0.06)); }
          col = mix(col, vec3(1.0, 0.55, 0.7), fv * 0.55 * (1.0 - smoothstep(0.6, 1.0, length(vec2((b.x - 1.55 * ex) / 0.13, (b.y - fy + 0.13) / 0.075))))); }
        if (e < 1.5) col = mix(col, INK, fv * (1.0 - smoothstep(0.014, 0.024, abs(length(vec2(b.x, b.y - fy + 0.04)) - 0.08))) * step(b.y - fy + 0.04, -0.03)); }
      bc = col; }
    float ra = 0.0; vec3 rc = vec3(0.0); bool front = false;
    if (ring) { float t = vk.z - 2.0; vec2 e = vec2(cos(t) * uv.x + sin(t) * uv.y, -sin(t) * uv.x + cos(t) * uv.y); float d = length(vec2(e.x / 0.95, e.y / 0.34)), w = fwidth(d);
      ra = smoothstep(0.78 - w, 0.78, d) * (1.0 - smoothstep(1.0 - w, 1.0, d)); rc = mix(vc2.rgb, ol, clamp(smoothstep(0.92, 0.95, d) + 1.0 - smoothstep(0.81, 0.84, d), 0.0, 1.0));
      rc = mix(rc, vec3(1.0), 0.55 * (1.0 - smoothstep(0.0, 0.025, abs(d - 0.875)))); front = e.y < 0.0; } // (the lower half in front of the ball, the upper half behind)
    vec4 B = vec4(bc * ba, ba), R = vec4(rc * ra, ra), O = front ? R + B * (1.0 - R.a) : B + R * (1.0 - B.a);
    if (O.a < 0.002) discard; o = O * vc.a; return; }
  if (k < 1.5 || k > 2.5) { if (r > 1.0) discard; vec3 n = vec3(uv, sqrt(max(0.0, 1.0 - r * r))); float lat = dot(n, upv), l = dot(n, ld);
    if (k < 0.5 || (k > 2.5 && k < 5.5)) { vec3 base = vc.rgb; // planets: plain (0), banded (3), rocky (4), icy (5)
      if (k > 2.5 && k < 3.5) base *= 0.78 + 0.22 * sin((lat + 0.12 * n3(n * 3.0 + sd)) * 16.0 + sd);
      else if (k > 3.5 && k < 4.5) base *= 0.85 + 0.15 * n3(n * 11.0 + sd) - 0.35 * smoothstep(0.62, 0.7, n3(n * 5.0 + sd));
      else if (k > 4.5) base = mix(base, vec3(1.0), 0.85 * smoothstep(0.62, 0.75, abs(lat)) + 0.15 * n3(n * 3.0 + sd));
      rgb = mix(vc2.rgb, base, smoothstep(-0.2, 0.55, l)) + vk.z * pow(r, 5.0) * mix(vc.rgb, vec3(1.0), 0.4) * (0.35 + 0.65 * smoothstep(-0.3, 0.4, l)); }
    a = vc.a * (1.0 - smoothstep(0.96, 1.0, r)); }
  else { float an = atan(uv.x, uv.y), m = 0.5 + 0.5 * cos(5.0 * an), d = r / mix(0.48, 1.0, pow(m, 1.5)); if (d > 1.0) discard; // candy star
    rgb = mix(vc.rgb, vc2.rgb, 0.6 * smoothstep(0.78, 0.95, d)); rgb = mix(rgb, vc2.rgb, 0.5 * (1.0 - smoothstep(0.0, 0.32, length(uv - vec2(-0.16, 0.2)))));
    a = vc.a * (1.0 - smoothstep(0.93, 1.0, d)); }
  o = vec4(rgb * a, a); }`;
const G3SUN = g3Norm([-0.55, 0.5, 0.65]); // where the balls' light comes from (the world's; from the upper left of the first view)
function g3CandyPal() { // the candy planets' five colours: the look's bead and bar colours without the near-white ones (the night's cream would hide a pattern)
  const P = g3Pal(), all = (P.beads || P.bars).concat(P.bars).map(c => g3rgb(c).slice(0, 3)), keep = all.filter(c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2] < 0.86), L = keep.length ? keep : all;
  return [0, 1, 2, 3, 4].map(i => L[i % L.length]);
}
function g3SpriteArrays(S) { // 6 corners a sprite: its middle, colours, corner and size and turn, kind and squash and rim and seed
  const n = S.length * 6, c = new Float32Array(3 * n), col = new Float32Array(4 * n), q = new Float32Array(4 * n), k = new Float32Array(4 * n), col2 = new Float32Array(4 * n);
  const cs = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; let v = 0;
  for (const s of S) for (const [x, y] of cs) { c.set(s.c, 3 * v); col.set([...s.col, s.a], 4 * v); q.set([x, y, s.r, s.ang || 0], 4 * v); k.set([s.kind, s.squash || 1, s.rim || 0, s.stripe || 0], 4 * v); col2.set([...s.col2, 1], 4 * v); v++; }
  return { arrs: [c, col, q, k, col2], n };
}
function g3CamAxes(cam) { const f = g3Norm(g3Add(cam.at, cam.eye, -1)), cr = g3Norm(g3Cross(f, [0, 1, 0])), cu = g3Cross(cr, f); // (and the world's light and up in its space)
  const inCam = v => [g3Dot(v, cr), g3Dot(v, cu), -g3Dot(v, f)]; return { f, cr, cu, ld: inCam(G3SUN), upv: inCam([0, 1, 0]) }; }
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
    const ax = g3CamAxes(cam), pal = g3CandyPal();
    gl.useProgram(G3.spr.p); gl.uniformMatrix4fv(G3.spr.u.vp, false, vp); gl.uniform3fv(G3.spr.u.cr, ax.cr); gl.uniform3fv(G3.spr.u.cu, ax.cu); gl.uniform3fv(G3.spr.u['pal[0]'] || G3.spr.u.pal, pal.flat());
    gl.uniform3fv(G3.spr.u.ld, ax.ld); gl.uniform3fv(G3.spr.u.upv, ax.upv); if (G3.spr.u.ol) gl.uniform3fv(G3.spr.u.ol, X.ol || [0.45, 0.78, 1]);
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
  const P = g3Pal(), hex = c => '#' + g3rgb(c).slice(0, 3).map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase(), out = { look: opt.look, on, colors: { bars: P.bars.map(hex), frame: hex(P.frame), glint: hex(P.glint), beads: (P.beads || P.bars).map(hex) } };
  const D = g3MoreData(), r3 = v => Math.round(v * 1e3) / 1e3, at = p => p.map(r3);
  out.placing = 'round the middle (the upright through it), so the camera finds them from any side';
  if (on.includes('g3dome')) out.dome = { center: [0, 0.6, 0], radius: 30, pole: g3Norm([-6.5, 1.5, -20.7]).map(v => Math.round(v * 1e4) / 1e4), turn: 1.2, parallels: [-80, 80, 10], hours: 24, ecliptic_tilt: 23.4,
    rules: 'parallels (both halves, the southern fainter) and hour lines in bars[0]; the ecliptic in frame, alpha 0.45 + 0.4 * min(1, lows); the hour lines\' alpha + 0.25 * kick; the sky turns turn degrees a second about the pole' };
  if (on.includes('g3planet')) out.planets = { light_from: G3SUN.map(r3), kinds: '0 plain with a glowing air, 3 banded gas giant, 4 rocky with craters, 5 icy with caps', list: D.pl.map(Q => ({ center: at(Q.c), radius: r3(Q.r), kind: Q.kind, color: ['frame', 'strings[1]', 'bars[0]'][Q.col], rings: Q.rings.map(r3), tilt: Q.tilt.map(r3), moon: Q.moon })),
    rules: 'balls lit from light_from; rings (radius times the ball\'s) tilted tilt_x then tilt_z degrees; the rim brightens with the lows (0.15 + 0.6 * min(1, lows), more for kind 0)' };
  if (on.includes('g3galaxy')) out.galaxies = { list: D.gx.map(G => ({ center: at(G.c), radius: r3(G.r), tilt: G.tilt.map(r3), stars: G.n, turn: r3(G.turn) })), rules: 'two log-spiral arms (th = arm * pi + 1.7 ln(r + 0.5)), turning turn degrees a second about the disc\'s axis; the stars flicker with the highs' };
  if (on.includes('g3floor')) out.floor = { height: -3.8, step: 2, half_width: 40, center: [0, -3.8, 0], fade: 'alpha times max(0, 1 - distance from the upright / 40)', kick: 'each kick a ring on the floor centred 10 out from the upright on the far side from the camera (so it stays right behind the rings as the camera turns), radius 3 to 27 over 1.6 s, alpha (1 - age / 1.6)^2', horizon: 'a ring of radius 14 centred 16 out from the upright on the far side from the camera, alpha 0.25 + 0.35 * min(1, lows)' };
  if (on.includes('g3solids')) out.solids = { list: D.so.map(S => ({ kind: S.kind === 'ico' ? 'icosahedron' : 'octahedron', center: at(S.c), size: r3(S.s) })), rules: 'each turned 14 + 5 (i mod 5) degrees a second about x, 0.7 times that about z, 1.3 times about y; size times 1 + 0.35 * min(1, its share of the bands)' };
  if (on.includes('g3streaks')) out.streaks = { count: 140, tunnel: [6, 13], speed: 9, rules: 'always towards the camera: along the line from the far side through the middle to it, 9 units a second; length 0.6 + 4.5 * min(1, all bands)' };
  if (on.includes('g3candy')) out.candy = { count: D.candy.length, list: D.candy.map(S => ({ center: at(S.c), size: r3(S.r) })), rules: 'five-pointed stars in the look\'s bead colours, turning slowly in their plane and squashed as they tumble; a hop of 0.35 * kick' };
  if (on.includes('g3cplanet')) out.candy_planets = { kinds: '1 wavy stripes, 6 big dots, 7 swirl, 8 plain with a cream belt', list: D.cp.map(Q => ({ center: at(Q.c), radius: r3(Q.r), kind: Q.kind, ring: Q.ring, tilt: Q.tilt.map(r3), face: ['round eyes', 'smiling eyes', 'asleep'][Q.seed % 3] })),
    rules: 'all above the sea of clouds; pastel jelly in the look\'s bead and bar colours (near-white ones left out), the shadow side a warm pastel (pink by day, lavender by night), a soft outline in the clouds\' blue, a candy shine towards the light; a little face (eyes, pink cheeks, a smile unless asleep) upright to the camera, fading out where the planet is under 34 pixels across its radius and gone under 20; where ring is set, a fat candy ring ring times the radius across, tilted tilt[1] degrees in the view, its lower half in front of the ball; bobbing 0.22 on the beat' };
  if (on.includes('g3ribbon')) out.ribbons = { list: D.rb.map(R => ({ radius: R.R, height: R.y, tilt: R.tilt })), rules: 'loops round the upright, tilted tilt_x then tilt_z degrees; two strands each, waving 0.5 + 0.9 * min(1, mids), the radius breathing 1.6 three times round; small stars on the first strand' };
  return out;
}
