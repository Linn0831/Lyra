// ---------- the 3D layer's spectrum shapes (Linn 2026-12-19: "我感觉放在背景的频谱柱并不好看,有点奇怪,3D的内容或许换成别的好些"; to the
// sketches: "可以试试"; 2026-12-20: "lyra的星空版效果似乎非常不错,尤其是搭配上星环 / 我现在感觉星弦都还是比较奇怪的,频谱柱也是", then
// "频谱柱暂时不做了,星弦,先给星空做就好,星环现在的表现很不错") ----------
// g3bars shows the spectrum in the 3D layer, g3form says as what: auto or rings (the rings, every look's own), or strings (the star look
// only; in another look it is the rings). The ring of pillars (80-gl3d.js) is no longer offered: a setting or a project that has bars reads
// it as rings (pFix), and its code stays unused there.
// strings (星弦, the star look's; since 2026-12-20 Vega's strings of light, the sketch Linn picked: "A"): seven strings fall from Vega, a
//   bright star above the middle, and fan out to a gold bridge below, all in one plane leaning back 12 degrees (so the bridge's middle comes
//   towards the camera). String k (0 on the left) follows its share of the bands (g3Groups) and rings as a string does: a standing wave of
//   harmonic h_k across it, in the plane, whose height follows the band, quivering at rate_k; the still points between its waves carry a small
//   light, its foot a peg on the bridge. (Before: seven strings across the view between a lyre's two arms; Linn: "比较奇怪".)
// rings (星环): an armillary sphere round the middle: five tilted rings, each turning slowly about the upright, the outer one (the lowest
//   bands) marked in degrees like an astrolabe (not in the cute look, whose rings are thicker, in candy colours, their lights small stars).
//   A ring grows brighter and thicker with its bands; three lights run round each.
// Everything is read from the song time (and the bands at that time), so a still, a frame export or a video shows what playing shows; with
// reduced motion set, nothing quivers or turns. The same numbers go into an export (meta.layer3d: g3Export), and bridge/blender/lyra_blender.py
// and bridge/ae/lyra_ae.jsx build the shape from them.
const G3FT = {
  en: { l_g3form: 'spectrum as', o_g3f_auto: 'the look’s own (rings)', o_g3f_strings: 'strings (the lyre; the star look)', o_g3f_rings: 'rings', c_g3bars: 'spectrum' },
  'zh-Hans': { l_g3form: '频谱造型', o_g3f_auto: '跟外观走（星环）', o_g3f_strings: '星弦（天琴，星空外观）', o_g3f_rings: '星环', c_g3bars: '频谱' },
  'zh-Hant': { l_g3form: '頻譜造型', o_g3f_auto: '跟外觀走（星環）', o_g3f_strings: '星弦（天琴，星空外觀）', o_g3f_rings: '星環', c_g3bars: '頻譜' } };
for (const l in G3FT) if (I18N[l]) Object.assign(I18N[l], G3FT[l]);
const G3FORMS = ['auto', 'rings', 'strings'];
const g3FormHere = () => opt.look === 'star' ? G3FORMS : G3FORMS.filter(f => f !== 'strings'); // (the strings are the star look's)
function g3Form() { // the shape the spectrum takes now: the strings where the star look has them chosen, else the rings
  return opt.g3form === 'strings' && opt.look === 'star' ? 'strings' : 'rings';
}
if (typeof g3Sync === 'function') g3Sync = (prev => function () { // (P > 3D: the strings offered in the star look only)
  prev(); const el = typeof document !== 'undefined' && document.getElementById('o_g3form'); if (!el || !el.options) return;
  const here = g3FormHere(); for (const o of Array.from(el.options)) o.hidden = o.disabled = !here.includes(o.value);
  el.value = here.includes(opt.g3form) ? opt.g3form : 'rings';
})(g3Sync);
function g3Groups(nb, n) { // n groups of nb bands, lowest first, each at least one band (0-based band numbers)
  const out = []; for (let k = 0; k < n; k++) { const a = Math.min(nb - 1, Math.floor(k * nb / n)), b = Math.max(a + 1, Math.floor((k + 1) * nb / n)); out.push(Array.from({ length: b - a }, (_, i) => a + i)); }
  return out;
}
const g3Level = g => Math.min(1.4, +opt.sens * g.reduce((s, b) => s + ((bandL[b] || 0) + (bandR[b] || 0)) / 2, 0) / g.length); // (the two channels averaged, as an export's bands are)
const g3Still = () => !!(RMQ && RMQ.matches);

// ---- the strings' shape (in the camera's space; y up, +z towards the front)
const G3S = { n: 7, harm: [2, 3, 2, 4, 2, 3, 2], amp: 0.32, segs: 96, vega: [0, 3.95, -1.8], len: 6.2, tilt: 12, fan: 50, bridge: 60, bridgeSegs: 48 };
const G3VEGA = [[0, 0, 0, 0.55], [-0.9, 0.45, -0.2, 0.25], [0.85, 0.5, 0.1, 0.25]]; // Vega and its two small neighbours (epsilon, zeta): offsets from vega, size
function g3Fan() { const t = G3S.tilt * Math.PI / 180; return { right: [1, 0, 0], down: [0, -Math.cos(t), Math.sin(t)] }; } // (the strings' plane)
const g3FanPt = f => { const d = g3Fan(), a = f * Math.PI / 180; return [0, 1, 2].map(i => G3S.vega[i] + G3S.len * (Math.sin(a) * d.right[i] + Math.cos(a) * d.down[i])); }; // f degrees from straight down
function g3String(k) { // string k (0: on the left): its ends (from Vega to its foot on the bridge), which way it quivers (in the plane, square to it), harmonic, rate (Hz), phase
  const u = k / (G3S.n - 1), f = -G3S.fan + 2 * G3S.fan * u, a = f * Math.PI / 180, d = g3Fan();
  return { u, f, from: G3S.vega.slice(), to: g3FanPt(f), side: [0, 1, 2].map(i => Math.cos(a) * d.right[i] - Math.sin(a) * d.down[i]), h: G3S.harm[k], rate: 2.2 + 0.9 * k, phase: k };
}
const g3Quiver = (S, tt) => g3Still() ? 1 : Math.cos(2 * Math.PI * S.rate * tt + S.phase);

// ---- the rings' shape
const G3R = [{ r: 4.5, ax: 70, az: 0, turn: 4, run: 0.35 }, { r: 4.0, ax: 20, az: 35, turn: -6, run: -0.5 }, { r: 3.6, ax: -25, az: -40, turn: 5, run: 0.45 },
  { r: 3.25, ax: 60, az: 75, turn: -3, run: -0.6 }, { r: 2.9, ax: -60, az: 20, turn: 7, run: 0.55 }], G3RC = [0, 0.6, -0.6];
function g3RingPt(R, th, tt, rr = R.r) { // the point at angle th (radians) round ring R at song time tt: a circle in the floor's plane, tilted ax about x, then az about z,
  // then turned turn * tt degrees about the upright, round G3RC
  const a1 = R.ax * Math.PI / 180, a2 = R.az * Math.PI / 180, p = g3Still() ? 0 : R.turn * tt * Math.PI / 180;
  let x = rr * Math.cos(th), y = 0, z = rr * Math.sin(th);
  [y, z] = [y * Math.cos(a1) - z * Math.sin(a1), y * Math.sin(a1) + z * Math.cos(a1)];
  [x, y] = [x * Math.cos(a2) - y * Math.sin(a2), x * Math.sin(a2) + y * Math.cos(a2)];
  [x, z] = [x * Math.cos(p) + z * Math.sin(p), -x * Math.sin(p) + z * Math.cos(p)];
  return [x + G3RC[0], y + G3RC[1], z + G3RC[2]];
}
const g3BeadAt = (i, b, tt) => 2 * Math.PI * (b / 3 + 0.13 * i) + (g3Still() ? 0 : G3R[i].run * tt); // light b's angle round ring i

// ---- what a frame draws: lines (points along each, a width, a colour and how strongly) and lights
function g3Shapes(tt, kick = 0) {
  const P = g3Pal(), form = g3Form(), lines = [], lights = [], rgb = c => g3rgb(c).slice(0, 3), cute = !!P.cute;
  if (form === 'strings') {
    const groups = g3Groups(NBAND, G3S.n), frame = rgb(P.frame), glint = rgb(P.glint), ink = P.strings.map(rgb), beads = (P.beads || [P.glint]).map(rgb);
    const along = (S, s) => [0, 1, 2].map(i => S.from[i] + (S.to[i] - S.from[i]) * s);
    for (let k = 0; k < G3S.n; k++) {
      const S = g3String(k), e = g3Level(groups[k]), q = G3S.amp * e * g3Quiver(S, tt), pts = [], c = g3Grad(ink, S.u);
      for (let i = 0; i <= G3S.segs; i++) { const s = i / G3S.segs, w = q * Math.sin(Math.PI * S.h * s), p = along(S, s); pts.push([p[0] + w * S.side[0], p[1] + w * S.side[1], p[2] + w * S.side[2]]); }
      lines.push({ pts, w: 0.035 + 0.03 * e, col: c, a: 0.65 + 0.35 * Math.min(1, e), halo: 0.2 + 0.2 * kick });
      for (let j = 1; j < S.h; j++) lights.push({ p: along(S, j / S.h), size: (cute ? 0.22 : 0.12) + 0.08 * Math.min(1, e), col: cute ? beads[(k + j) % beads.length] : glint, a: 0.45 + 0.55 * Math.min(1, e), star: cute });
      lights.push({ p: S.to, size: 0.14, col: frame, a: 0.95, star: false });
    }
    const br = []; for (let i = 0; i <= G3S.bridgeSegs; i++) br.push(g3FanPt(-G3S.bridge + 2 * G3S.bridge * i / G3S.bridgeSegs));
    lines.push({ pts: br, w: 0.06, col: frame, a: 0.9, halo: 0.2 + 0.2 * kick });
    const white = glint.map(x => (x + 1) / 2);
    G3VEGA.forEach(([dx, dy, dz, sz], i) => lights.push({ p: [G3S.vega[0] + dx, G3S.vega[1] + dy, G3S.vega[2] + dz], size: i ? sz : sz + 0.2 * kick, col: i ? glint : white, a: i ? 0.9 : 1, star: false }));
  } else if (form === 'rings') {
    const groups = g3Groups(NBAND, G3R.length), bars = P.bars.map(rgb), glint = rgb(P.glint), beads = (P.beads || [P.glint]).map(rgb), [w0, w1] = cute ? [0.07, 0.06] : [0.03, 0.035];
    G3R.forEach((R, i) => {
      const e = g3Level(groups[i]), c = g3Grad(bars, i / (G3R.length - 1)), pts = [];
      for (let j = 0; j <= 160; j++) pts.push(g3RingPt(R, 2 * Math.PI * j / 160, tt));
      lines.push({ pts, w: w0 + w1 * e, col: c, a: 0.55 + 0.45 * Math.min(1, e), halo: 0.2 + 0.2 * kick });
      if (i === 0 && !cute) for (let j = 0; j < 72; j++) { const th = 2 * Math.PI * j / 72; lines.push({ pts: [g3RingPt(R, th, tt), g3RingPt(R, th, tt, R.r + (j % 6 ? 0.1 : 0.22))], w: 0.012, col: c, a: 0.7, halo: 0 }); }
      for (let b = 0; b < 3; b++) lights.push({ p: g3RingPt(R, g3BeadAt(i, b, tt), tt), size: (cute ? 0.3 : 0.14) + 0.1 * Math.min(1, e), col: cute ? beads[(i + b) % beads.length] : glint, a: 0.6 + 0.4 * Math.min(1, e), star: cute });
    });
  }
  return { form, lines, lights };
}
const g3Grad = (cols, u) => { const n = cols.length - 1, i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i; return [0, 1, 2].map(x => cols[i][x] + (cols[i + 1][x] - cols[i][x]) * f); };

// ---- drawn through WebGL2: each line as a band turned to the camera, soft at its edges, with a wider faint glow under it; each light a soft dot or
//      a little star turned to the camera
const G3VS_R = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec4 c; layout(location=2) in vec2 w;
uniform mat4 vp; out vec4 col; out float acr;
void main() { gl_Position = vp * vec4(p, 1.0); col = c; acr = w.x; }`;
const G3FS_R = `#version 300 es
precision mediump float; in vec4 col; in float acr; out vec4 o;
void main() { float f = max(0.0, 1.0 - acr * acr); float a = col.a * f * sqrt(f); o = vec4(col.rgb * a, a); }`;
const G3VS_B = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec4 c; layout(location=2) in vec2 s;
uniform mat4 vp; uniform float px; out vec4 col; out float shp;
void main() { vec4 q = vp * vec4(p, 1.0); gl_Position = q; gl_PointSize = clamp(px * s.x / max(q.w, 0.2), 1.0, 64.0); col = c; shp = s.y; }`;
const G3FS_B = `#version 300 es
precision mediump float; in vec4 col; in float shp; out vec4 o;
void main() { vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0, edge = 1.0;
  if (shp > 0.5) { float an = atan(d.x, -d.y); edge = mix(0.48, 1.0, pow(abs(cos(2.5 * an)), 4.0)); }
  float core = 1.0 - smoothstep(edge * 0.42, edge * 0.5, r), g = 1.0 - min(r, 1.0), a = col.a * max(core, 0.45 * g * g);
  if (a <= 0.003) discard; o = vec4(col.rgb * a, a); }`;
function g3Ribbons(lines, eye) { // the lines as bands turned to the camera: 6 corners a piece, the glow's first (4 times as wide, faint), then the lines'
  let n = 0; for (const L of lines) n += (L.pts.length - 1) * (L.halo > 0 ? 12 : 6);
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 4), acr = new Float32Array(n * 2); let v = 0;
  const side = (pts, i, w) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], p = pts[i];
    const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e = [eye[0] - p[0], eye[1] - p[1], eye[2] - p[2]];
    const s = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]], l = Math.hypot(...s) || 1; return s.map(x => x / l * w); };
  const put = (p, s, k, c, a) => { pos[3 * v] = p[0] + k * s[0]; pos[3 * v + 1] = p[1] + k * s[1]; pos[3 * v + 2] = p[2] + k * s[2]; col.set([c[0], c[1], c[2], a], 4 * v); acr[2 * v] = k; v++; };
  for (const pass of [1, 0]) for (const L of lines) {
    if (pass && !(L.halo > 0)) continue;
    const w = pass ? 4 * L.w : L.w, a = pass ? L.a * L.halo : L.a, sd = L.pts.map((p, i) => side(L.pts, i, w / 2)), av = L.av; // (av: an alpha for each point, times a)
    for (let i = 0; i + 1 < L.pts.length; i++) { const p0 = L.pts[i], p1 = L.pts[i + 1], s0 = sd[i], s1 = sd[i + 1], a0 = av ? a * av[i] : a, a1 = av ? a * av[i + 1] : a;
      put(p0, s0, -1, L.col, a0); put(p0, s0, 1, L.col, a0); put(p1, s1, 1, L.col, a1); put(p0, s0, -1, L.col, a0); put(p1, s1, 1, L.col, a1); put(p1, s1, -1, L.col, a1); }
  }
  return { pos, col, acr, n: v };
}
function g3Dyn(gl, key) { // a vertex array of three buffers whose data is sent again each frame
  if (G3[key]) return G3[key];
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const bufs = [];
  for (const [loc, n] of [[0, 3], [1, 4], [2, 2]]) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); bufs.push(b); }
  gl.bindVertexArray(null); return G3[key] = { vao, bufs };
}
function g3FormDraw(gl, vp, cam, tt, kick, h) { // (from g3Layer, when g3bars is on and the form is not the pillars)
  const sh = g3Shapes(tt, kick); if (sh.form === 'bars') return sh;
  if (!G3.rib) { G3.rib = g3Prog(gl, G3VS_R, G3FS_R); G3.bead = g3Prog(gl, G3VS_B, G3FS_B); }
  gl.disable(gl.CULL_FACE); gl.depthMask(false);
  const send = (D, arrs) => { gl.bindVertexArray(D.vao); arrs.forEach((a, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, D.bufs[i]); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW); }); };
  const R = g3Ribbons(sh.lines, cam.eye);
  if (R.n) { const D = g3Dyn(gl, 'ribV'); gl.useProgram(G3.rib.p); gl.uniformMatrix4fv(G3.rib.u.vp, false, vp); send(D, [R.pos, R.col, R.acr]); gl.drawArrays(gl.TRIANGLES, 0, R.n); }
  if (sh.lights.length) {
    const n = sh.lights.length, pos = new Float32Array(3 * n), col = new Float32Array(4 * n), sz = new Float32Array(2 * n);
    sh.lights.forEach((L, i) => { pos.set(L.p, 3 * i); col.set([...L.col, L.a], 4 * i); sz.set([2 * L.size, L.star ? 1 : 0], 2 * i); });
    const D = g3Dyn(gl, 'beadV'); gl.useProgram(G3.bead.p); gl.uniformMatrix4fv(G3.bead.u.vp, false, vp); gl.uniform1f(G3.bead.u.px, h / Math.tan(cam.fovy / 2) / 2);
    send(D, [pos, col, sz]); gl.drawArrays(gl.POINTS, 0, n);
  }
  gl.bindVertexArray(null); gl.depthMask(true); return sh;
}

// ---- for an export (meta.layer3d): the shape's numbers and rules, so Blender and After Effects build the same
function g3FormExport(nb) {
  const P = g3Pal(), form = g3Form(), hx = c3 => '#' + c3.slice(0, 3).map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase(), hex = c => hx(g3rgb(c)), r4 = v => Math.round(v * 1e4) / 1e4, r6 = v => Math.round(v * 1e6) / 1e6;
  const level = 'e = min(1.4, sens * (the mean of band_NN over its group))';
  if (form === 'strings') {
    const groups = g3Groups(nb, G3S.n), d = g3Fan(), bridge = [];
    for (let i = 0; i <= G3S.bridgeSegs; i++) bridge.push(g3FanPt(-G3S.bridge + 2 * G3S.bridge * i / G3S.bridgeSegs).map(r6));
    return { strings: { sens: +opt.sens, amp: G3S.amp, frame: hex(P.frame), glint: hex(P.glint), stars: !!P.cute, lights: (P.beads || [P.glint]).map(hex),
      level, vega: G3S.vega, plane: { right: d.right, down: d.down.map(r6), tilt: G3S.tilt },
      shape: 'string k runs from `from` (Vega) to `to` (its foot on the bridge); at s = 0 .. 1 along it the point is from + (to - from) * s + side * amp * e * sin(pi * harmonic * s) * cos(2 pi * rate * song_time + phase) (side: in the strings\' plane, square to the string); all of it in the plane through vega spanned by plane.right and plane.down',
      width: '0.035 + 0.03 * e, its alpha 0.65 + 0.35 * min(1, e); a glow 4 times as wide under it, alpha (0.65 + 0.35 * min(1, e)) * (0.2 + 0.2 * kick)',
      light: 'a light at each still point from + (to - from) * j / harmonic (j = 1 .. harmonic - 1), size (stars ? 0.22 : 0.12) + 0.08 * min(1, e), shine 0.45 + 0.55 * min(1, e), colour lights[(k + j) % count] when stars else glint; a peg (size 0.14, the frame colour) at to; a light of size r is a soft dot (or a little star) about 0.46 r round with a faint glow out to r',
      vega_light: 'Vega: a light at vega, size 0.55 + 0.2 * kick, glint mixed half with white, shine 1; its two neighbours: lights of size 0.25 in glint, shine 0.9, at vega + (-0.9, 0.45, -0.2) and vega + (0.85, 0.5, 0.1)',
      bridge_line: 'the bridge: a line through the points of bridge, in the frame colour, 0.06 wide, alpha 0.9 (a glow as the strings\')',
      strings: G3S.harm.map((_, k) => { const S = g3String(k); return { from: S.from, to: S.to.map(r6), side: S.side.map(r6), harmonic: S.h, rate: r4(S.rate), phase: S.phase,
        color: hx(g3Grad(P.strings.map(c => g3rgb(c)), S.u)), bands: groups[k].map(b => b + 1) }; }),
      bridge } };
  }
  if (form === 'rings') {
    const groups = g3Groups(nb, G3R.length), cute = !!P.cute, bars = P.bars.map(c => g3rgb(c));
    return { rings: { sens: +opt.sens, center: G3RC, glint: hex(P.glint), stars: cute, lights: (P.beads || [P.glint]).map(hex), ticks: !cute, level,
      shape: 'ring i: the point at angle th is (r cos th, 0, r sin th), turned tilt_x degrees about x, then tilt_z degrees about z, then turn * song_time degrees about y (the upright; positive turns +z towards +x), then moved to center; every turn right-handed (about x: +y towards +z; about z: +x towards +y)',
      width: cute ? '0.07 + 0.06 * e' : '0.03 + 0.035 * e', alpha: '0.55 + 0.45 * min(1, e); a glow 4 times as wide under it, alpha that times (0.2 + 0.2 * kick)',
      light: 'three lights a ring at th = 2 pi (b / 3 + 0.13 i) + run * song_time (b = 0, 1, 2), size (stars ? 0.3 : 0.14) + 0.1 * min(1, e), shine 0.6 + 0.4 * min(1, e), colour lights[(i + b) % count] when stars else glint',
      tick: 'ticks: 72 marks on ring 0, every 5 degrees, from r out to r + 0.1 (r + 0.22 every 30 degrees), 0.012 wide',
      rings: G3R.map((R, i) => ({ radius: R.r, tilt_x: R.ax, tilt_z: R.az, turn: R.turn, run: R.run, color: hx(g3Grad(bars, i / (G3R.length - 1))), bands: groups[i].map(b => b + 1) })) } };
  }
  return {};
}
