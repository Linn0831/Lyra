// What this page changes in the player's cute look, as edits to its text: [file, what stands there, what goes in its place]. Each must be found exactly
// once, so a change in the player that touches one of these places stops the build instead of passing unseen.
// FIT changes nothing in a 16:9 window: there every number below is the player's own.
export const FIT = [ // the sound's parts keep to the window's edges in a window that is not 16:9, the horizon to where the drawn sky has it
  ['74-look.js', 'const ym = H / 2, len = 560, step = 8;', 'const ym = H / 2, len = FIT.wave, step = 8; if (len < 130) return;'],
  ['74-look.js', '[[260, 1, 0], [W - 260, -1, 1]]', '[[VX0 + 260, 1, 0], [VX1 - 260, -1, 1]]'],
  ['74-look.js', "[[150, 0, 'L'], [W - 178, 1, 'R']]", "[[VX0 + FIT.side, 0, 'L'], [VX1 - FIT.side - 28, 1, 'R']]"],
  ['74-look.js', 'function lookType() {', 'function lookType() { if (FIT.tall) return tallType();'],
  ['74-look.js', 'x = 110, y = 92, h = 72;', 'x = VX0 + FIT.pill, y = VY0 + 92, h = 72;'],
  ['74-look.js', 'let ly = 128;', 'let ly = VY0 + 128;'], ['74-look.js', '{ ly = 216;', '{ ly = VY0 + 216;'],
  ['74-look.js', 'const x1 = W - 150, y = 128,', 'const x1 = VX1 - FIT.pill - 40, y = VY0 + 128,'],
  ['74-look.js', 'x = W - 110 - w;', 'x = VX1 - FIT.pill - w;'],
  ['74-look.js', 'wfFar(1010,', 'wfFar(1010 + FIT.low,'], ['74-look.js', 'const yh = 1010, yb', 'const yh = 1010 + FIT.low, yb'],
  ['74-look.js', '[1, 1250, 1.1, 11, 3]]', '[1, 1250 + FIT.low, 1.1, 11, 3]]'],
  ['75-look-notes.js', 'let y = L.y +', 'let y = L.y + (li === 2 ? FIT.low : 0) +'], ['75-look-notes.js', 'y0 = 1130 + 60 * r()', 'y0 = 1130 + FIT.low + 60 * r()'],
];
export const SWAPS = [ // Christmas: four things in the place of four (the other half, the snow and the shape of the fir, is in swaps.js)
  // 1. each little planet is a bauble: the same ball, size, place, pattern, face and bobbing; the candy ring gone, a cap and its loop on top
  ['84-gl3d-more.js', 'r: Q.ring ? Q.ring * Q.r : Q.r, kind: Q.kind', 'r: 1.5 * Q.r, kind: Q.kind'],
  ['84-gl3d-more.js', 'rim: Q.ring ? 2 + Math.max(-0.45, Math.min(0.45, Q.tilt[1] * Math.PI / 180)) : 0,', 'rim: 0,'],
  ['84-gl3d-more.js', 'bool ring = vk.z > 1.0; vec2 b = uv * (ring ? 1.9 : 1.0);', 'vec2 b = uv * 1.5;'],
  ['84-gl3d-more.js', /float ra = 0\.0; vec3 rc = vec3\(0\.0\); bool front = false;\n\s*if \(ring\) \{[\s\S]*?front = e\.y < 0\.0; \}[^\n]*\n/, `float ra, w2 = max(fwidth(b.x), 1e-4); vec3 rc; { vec2 d = abs(b - vec2(0.0, 1.02)) - vec2(0.17, 0.09);
      float cap = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.045, loop = abs(length(b - vec2(0.0, 1.235)) - 0.082) - 0.027, s = min(cap, loop);
      ra = 1.0 - smoothstep(-w2, w2, s); rc = mix(vec3(1.0, 0.95, 0.82), vec3(1.0, 0.82, 0.56), smoothstep(-0.16, 0.2, b.x)); rc = mix(rc, ol, 0.6 * smoothstep(-0.03, -0.008, s)); }
    const bool front = false;
`],
  // 2. a light of a Christmas string for each little star that lies on the ribbons and on the rings, each shining with its fifth of the spectrum
  ['84-gl3d-more.js', 'X.lights.push({ p: g3Add(pts[j], [0, 0.3, 0]), size: 0.28 * R.R / 18, col: glint, a: 0.9, star: true });', 'X.lights.push(...lamp(g3Add(pts[j], [0, -0.1, 0]), 0.28 * R.R / 18, i * 2 + (j - 6) / 24));'],
  ['83-gl3d-forms.js', 'lights.push({ p: g3RingPt(R, g3BeadAt(i, b, tt), tt), size: (cute ? 0.3 : 0.14) + 0.1 * Math.min(1, e), col: cute ? beads[(i + b) % beads.length] : glint, a: 0.6 + 0.4 * Math.min(1, e), star: cute });', 'lights.push(...lamp(g3RingPt(R, g3BeadAt(i, b, tt), tt), 0.3 + 0.1 * Math.min(1, e), i + b));'],
  ...['83-gl3d-forms.js', '84-gl3d-more.js'].map(f => [f, 'sz.set([2 * L.size, L.star ? 1 : 0], 2 * i);', 'sz.set([2 * L.size, L.lamp ? -1 : L.star ? 1 : 0], 2 * i);']),
  ['83-gl3d-forms.js', '1.0, 64.0); col = c; shp = s.y; }`;', '1.0, s.y < -0.5 ? 160.0 : 64.0); col = c; shp = s.y; }`;'],
  ['83-gl3d-forms.js', 'if (shp > 0.5) {', `if (shp < -0.5) { float f = max(0.0, 1.0 - r), hot = smoothstep(0.78, 0.90, f), lit = col.a * min(1.0, 1.1 * pow(f, 1.9) + 0.6 * smoothstep(0.62, 0.80, f)); // (white in the middle, its colour round it, fading out softly)
    o = vec4(mix(col.rgb, vec3(1.0), 0.95 * hot) * lit, lit); return; }
  if (shp > 0.5) {`],
  // 3. one of the clouds shaped as instruments is shaped as a fir
  ['75-look-notes.js', "kinds: ['lyre', 'trumpet', 'headphones']", "kinds: ['fir', 'trumpet', 'headphones']"],
];
