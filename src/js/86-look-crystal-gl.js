// ---------- the crystal look's picture (Reverie, 2026-12-25; Linn: "你之前说一直前进那种的确不错 / 正好我们之前的3D都是一直环绕的,这次可以试试新的,然后为了避免
// 遮挡,也可以试试把之前的可视化元素放到别的地方"): a camera that only ever flies forward. The road is the song: a place on it is a moment (TKV units a second), so
// what lies ahead is what has not been heard yet, and the loud part can be seen coming. Quiet parts run through a valley of dark crystals at night, loud
// parts burst out of it into a dawn with an ice halo. Nothing on the road jumps: what moves with the sound is the light. 87-look-crystal.js puts it into the
// player (settings, words, hooks); here are the shaders and the drawing. WebGL2 on a canvas of its own (TK.cv), so the player's 3D layer (80-gl3d.js) and this
// one never touch each other's state.
//
// A frame: the mirror image (half size) > the world, 4 samples a pixel > blur along the flight, from the depth > what flies with the camera, over the blur > bloom > tone.
// Every place comes from two small tables written each frame by the page: TKP, the road's own frame every 2 units, and TKR, a row of band levels for each step of
// the beat grid. The crystals themselves are made in the vertex shader from their number, so the page sends no geometry ----------
const TKV = 24, TKLEAD = 17; // units a second; how far ahead of the eye the leading crystal flies: that place is "now"
const TKPN = 352, TKPD = 2, TKRN = 112, TKB = 15, TKFN = 32; // the road's table (entries, units between them), rows of crystals, bands a side, lines of the waterfall
const TK = { cv: null, gl: null, wait: null, bad: '', p: null, size: '', fb: null, day: -1 };

const TKHEAD = '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n';
const TKNOISE = `
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }`;
// the sky by direction: a night with a warm light low ahead; a dawn with the ice halo (22 degrees and 46 degrees round the sun, sun dogs beside it, a pillar above it)
const TKSKY = `
float sq(float x) { return x * x; }
uniform vec3 uSun; uniform float uDay, uGlow;
vec3 skyNight(vec3 d) {
  float e = d.y; vec2 az = normalize(d.xz + 1e-5); float f = max(0., dot(az, normalize(uSun.xz))), g = max(0., dot(d, uSun));
  vec3 n = mix(vec3(.030, .045, .095), vec3(.004, .006, .018), smoothstep(-.05, .75, e));
  n += uGlow * vec3(1.0, .56, .26) * (.95 * pow(g, 60.) + .10 * pow(g, 9.)) + vec3(.14, .26, .66) * .10 * pow(f, 3.) * exp(-abs(e) * 4.);
  return n + vec3(.05, .08, .16) * smoothstep(.45, .9, fbm(vec2(atan(d.x, d.z) * 3., e * 9.) + 3.)) * smoothstep(.0, .3, e) * .7; }
vec3 skyDay(vec3 d) {
  float e = d.y, a = atan(d.x, d.z);
  vec3 y = mix(vec3(1.0, .46, .30), vec3(.20, .27, .60), smoothstep(-.02, .20, e)); y = mix(y, vec3(.010, .032, .13), smoothstep(.10, .66, e));
  y = mix(y, vec3(.95, .56, .50), smoothstep(.52, .82, fbm(vec2(a * 2.2, e * 13. + a * .6))) * smoothstep(.02, .10, e) * smoothstep(.55, .12, e) * .5);
  float th = degrees(acos(clamp(dot(d, uSun), -1., 1.))), x = th - 22.;
  y += vec3(1.6, 1.0, .62) * (6. * smoothstep(1.7, 1.35, th) + .75 * exp(-th * .32) + .13 * exp(-th * .075));
  vec3 rb = vec3(exp(-sq(x / .55)), exp(-sq((x - .65) / .6)), exp(-sq((x - 1.35) / .75)));
  float tail = smoothstep(-.4, .5, x) * exp(-max(x, 0.) * .16), inn = smoothstep(1., -1., x) * .10;
  y = mix(y, y * .80, inn * 5. * smoothstep(3., 14., th));
  y += vec3(1.25, .62, .42) * rb.x * .42 + vec3(1.15, .95, .80) * rb.y * .42 + vec3(.72, .82, 1.1) * rb.z * .30 + vec3(.62, .58, .66) * tail * .30;
  float dh = degrees(asin(clamp(e, -1., 1.)) - asin(uSun.y)), da = degrees(a - atan(uSun.x, uSun.z));
  float dog = exp(-sq(dh / 1.1)) * (exp(-sq((abs(da) - 22.6) / .9)) * 3.4 + smoothstep(22., 23.5, abs(da)) * exp(-(abs(da) - 23.) * .16) * .9);
  y += dog * mix(vec3(1.5, .75, .42), vec3(.75, .85, 1.25), smoothstep(22.2, 24.5, abs(da)));
  return y + vec3(.9, .72, .70) * exp(-sq((th - 46.) / 1.3)) * .10 + vec3(1.4, .85, .6) * exp(-abs(da) * 1.1) * smoothstep(0., 2., dh) * exp(-dh * .10) * .55; }
// one sky, both at once: round the sun it is day, overhead and behind it is still night. uDay: how far the morning has come (0: a glow on the horizon, 1: nearly all of it)
float dayAt(vec3 d) { float th = degrees(acos(clamp(dot(d, uSun), -1., 1.))), m = th * (1. - .38 * exp(-abs(d.y) * 5.)), R = 9. * pow(14., uDay); return smoothstep(.12, .42, uDay) * (1. - smoothstep(R * .5, R * 1.35 + 6., m)); }
vec3 aurora(vec3 d, float t) { float a = atan(d.x, d.z), e = d.y, s = 0.; vec3 c = vec3(0.); if (e < .02) return c;
  for (int i = 0; i < 2; i++) { float k = float(i), q = a * (1.5 + .5 * k) + k * 2.7 + t * .012, h = .20 + .15 * k + .16 * (fbm(vec2(q * 1.3, k * 7. + t * .010)) - .5) + .05 * sin(q * 3.), x = e - h, fold = vn(vec2(q * 6.5 + 3. * vn(vec2(q * 4., t * .05)), k + t * .04)), ray = .5 + .5 * vn(vec2(q * 42., t * .22 + k * 5.));
    float v = smoothstep(-.05, .05, x) * exp(-max(x, 0.) * (7. - 2. * fold)) * smoothstep(.22, .85, fold) * ray; c += v * mix(vec3(.10, .95, .70), vec3(.50, .24, 1.05), smoothstep(.02, .34, x)); }
  return c; }
vec3 sky(vec3 d, float t) { float w = dayAt(d); vec3 n = w < 1. ? skyNight(d) + aurora(d, t) * .30 * (1. - w) : vec3(0.), y = w > 0. ? skyDay(d) : vec3(0.);
  return mix(n, y, w) + vec3(.34, .13, .42) * w * (1. - w) * .42; }`;
// what is only in the night part: the stars (two sizes, one to a cell of a cube's faces), the Lyre's own among them a little brighter, and a moon lit from where the sun is
const TKSTARS = `
uniform float uAng; uniform vec4 uLy[6]; uniform vec4 uMoon; // uAng: a pixel, in radians; uLy: the Lyre's stars and their light; uMoon: where, and its half size
vec3 cell(vec3 d, float N, float cut, float sz, float t) { vec3 a = abs(d); vec2 p = a.z >= a.x && a.z >= a.y ? d.xy / d.z : a.x >= a.y ? d.yz / d.x + 7. : d.zx / d.y + 13.; p *= N; vec2 i = floor(p), f = p - i; float r = h21(i + N); if (r < cut) return vec3(0.);
  float b = (r - cut) / (1. - cut), q = h21(i * 1.7 + 3.), x = length(f - .25 - .5 * vec2(h21(i + 11.), h21(i + 23.))) / N * .75, s = uAng * sz * (.8 + .5 * b * b); return mix(vec3(.72, .84, 1.25), vec3(1.25, .98, .78), step(.72, q)) * exp(-x * x / (s * s)) * (.10 + 1.5 * b * b * b * b) * (.78 + .22 * sin(t * (1. + 2. * q) + q * 40.)); }
vec3 stars(vec3 d, float t) { float band = exp(-sq(dot(d, normalize(vec3(.62, .45, -.30))) * 3.2)), dust = fbm(vec2(atan(d.x, d.z) * 3., d.y * 4.) + 9.); vec3 c = cell(d, 74., .72 - .40 * band, .80, t) * .9 + cell(d, 21., .80, 1.15, t) * 2.2 + band * smoothstep(.25, .8, dust) * vec3(.030, .040, .085);
  for (int i = 0; i < 6; i++) { float x = acos(clamp(dot(d, uLy[i].xyz), -1., 1.)) / uAng; c += uLy[i].w * vec3(.80, .92, 1.3) * (3.2 * exp(-x * x / 4.5) + .16 / (1. + x * x * .06) * smoothstep(60., 0., x)); }
  return c * smoothstep(-.02, .16, d.y); }
vec4 moon(vec3 d, float w) { vec3 m = uMoon.xyz, u = normalize(cross(vec3(0, 1, 0), m)), v = cross(m, u); vec2 q = vec2(dot(d, u), dot(d, v)) / uMoon.w; float r2 = dot(q, q), a = smoothstep(1., 1. - 2.5 * uAng / uMoon.w, sqrt(r2)) * step(0., dot(d, m)); if (r2 > 9.) return vec4(0.);
  vec3 n = u * q.x + v * q.y - m * sqrt(max(0., 1. - r2)); float l = smoothstep(-.03, .30, dot(n, uSun)), sea = .72 + .5 * fbm(q * 2.3 + 4.); return vec4(vec3(1.7, 1.6, 1.55) * l * sea * a + vec3(.012, .017, .034) * sea * a + vec3(.35, .45, .80) * .10 * exp(-max(0., sqrt(r2) - 1.) * 3.5) * (1. - a) * (1. - w), a); }`;
// the same sky as a square picture (an octahedron unfolded): what the crystals mirror and bend costs one look-up. With soft tall lights in it, so that facets differ
const TKOCT = `
vec2 oct(vec3 d) { d /= abs(d.x) + abs(d.y) + abs(d.z); vec2 p = d.y >= 0. ? d.xz : (1. - abs(d.zx)) * vec2(d.x >= 0. ? 1. : -1., d.z >= 0. ? 1. : -1.); return p * .5 + .5; }
vec3 unoct(vec2 p) { p = p * 2. - 1.; vec3 d = vec3(p.x, 1. - abs(p.x) - abs(p.y), p.y); if (d.y < 0.) d.xz = (1. - abs(d.zx)) * vec2(d.x >= 0. ? 1. : -1., d.z >= 0. ? 1. : -1.); return normalize(d); }`;
const TKENV = `in vec2 uv; uniform float uTime; out vec4 o; ${TKNOISE}${TKSKY}${TKOCT}
void main() { vec3 d = unoct(uv), c = sky(d, uTime); float a = atan(d.x, d.z);
  float s = smoothstep(.93, 1., sin(a * 3. + 1.3)) * smoothstep(.02, .35, d.y) * smoothstep(.95, .5, d.y), s2 = smoothstep(.985, 1., sin(a * 7. + d.y * 5.)) * smoothstep(-.6, .2, d.y);
  c += mix(vec3(.16, .30, .80), vec3(.55, .36, .36), uDay) * s * mix(.55, .6, uDay) + mix(vec3(.12, .24, .60), vec3(.2, .26, .6), uDay) * s2 * .5;
  c = mix(c, c * vec3(.42, .52, .80), uDay * smoothstep(.35, -.05, d.y) * (1. - smoothstep(.85, 1., dot(d, uSun))));
  if (d.y < 0.) c = mix(c, mix(vec3(.004, .007, .016), vec3(.03, .06, .16), uDay), smoothstep(0., -.25, d.y));
  o = vec4(min(c, vec3(24.)), 1.); }`;
const TKFOG = `
uniform sampler2D uEnv; uniform vec4 uFog; uniform vec3 uEye; // uFog: density, how it thins with height, its foot, at most
vec3 env(vec3 d) { return textureLod(uEnv, oct(d), 0.).rgb; }
vec3 fog(vec3 c, vec3 p, float day) { vec3 d = p - uEye; float L = length(d); vec3 r = d / L; float b = uFog.y, a = uFog.x * exp(-b * (uEye.y - uFog.z)), k = abs(r.y * b) > 1e-4 ? a * (1. - exp(-r.y * b * L)) / (r.y * b) : a * L;
  return mix(c, textureLod(uEnv, oct(normalize(vec3(r.x, max(r.y, 0.) * .5 + .02, r.z))), 2.5).rgb * mix(.75, .92, day), min(1. - exp(-max(k, 0.)), uFog.w)); }`;
// the road's frame s units ahead of the eye: the middle of the road, its right (which is the view's left), its up, and how open the land is there (0 valley, 1 open)
const TKROAD = `
uniform sampler2D uPath; uniform float uP0;
void road(float s, out vec3 p, out vec3 r, out vec3 u, out vec3 t, out float open) { float x = clamp((s - uP0) / ${TKPD}.0, 0., ${TKPN - 2}.0); int i = int(x); float f = x - float(i);
  vec4 a = mix(texelFetch(uPath, ivec2(i, 0), 0), texelFetch(uPath, ivec2(i + 1, 0), 0), f), b = mix(texelFetch(uPath, ivec2(i, 1), 0), texelFetch(uPath, ivec2(i + 1, 1), 0), f), c = mix(texelFetch(uPath, ivec2(i, 2), 0), texelFetch(uPath, ivec2(i + 1, 2), 0), f);
  p = a.xyz; open = a.w; r = normalize(b.xyz); u = normalize(c.xyz); t = cross(r, u); }`;
const TKHASH = `
uint hs(uint x) { x ^= x >> 16; x *= 0x7feb352dU; x ^= x >> 15; x *= 0x846ca68bU; return x ^ (x >> 16); }
uint sd; float rn() { sd = hs(sd + 0x9e3779b9U); return float(sd >> 8) / 16777216.; } float rn(float a, float b) { return a + (b - a) * rn(); } float rg() { return (rn() + rn() + rn() - 1.5) * 1.15; }`;
// a crystal: six sides in three parallel pairs, each pair at its own distance from the axis (as real ones grow), a point on top, and a point below or a flat foot.
// gem() makes corner gl_VertexID (54 of them, 72 with a point below) and gives the fragment shader the solid to look into
const TKGEMV = `
flat out vec3 vE, vN, vX, vY, vZ, vA, vP; flat out vec4 vH, vT, vM; out vec3 vO, vW;
uniform mat4 uVP; uniform vec3 uEye;
vec2 crn(int k, vec3 A) { int a = k % 3, b = (k + 1) % 3; float x = A[a], y = A[b], w = float(k) * 1.04719755; vec2 n = vec2(cos(w), sin(w)), m = vec2(cos(w + 1.04719755), sin(w + 1.04719755)); return n * (x - .5 * y) / .75 + m * (y - .5 * x) / .75; }
void gem(vec3 P, vec3 ax, float spin, vec3 A, float h, float hs, float lo, vec3 tint, float glow, vec4 misc) { // hs, lo: where the points begin, in units up from the foot; misc: the light's foot and top (0..1), absorption, edge light
  vec3 q = abs(ax.z) < .9 ? vec3(0, 0, 1) : vec3(1, 0, 0), x0 = normalize(cross(ax, q)), z0 = cross(x0, ax); vX = x0 * cos(spin) + z0 * sin(spin); vZ = cross(vX, ax); vY = ax;
  int low = gl_VertexID >= 54 ? 1 : 0, f = low == 1 ? (gl_VertexID - 54) / 3 : gl_VertexID / 9, v = low == 1 ? 9 + gl_VertexID % 3 : gl_VertexID % 9; // (side f lies between corners f - 1 and f: two triangles of the side, one of the point above; from 54 on the points below)
  vec2 a = crn(f + 5, A), b = crn(f, A); float w = float(f) * 1.04719755, d = A[f % 3]; vec2 n2 = vec2(cos(w), sin(w)); vec3 o;
  if (v < 6) { o = v == 0 || v == 3 ? vec3(a.x, lo, a.y) : v == 2 ? vec3(b.x, lo, b.y) : v == 4 ? vec3(a.x, hs, a.y) : vec3(b.x, hs, b.y); vN = vec3(n2.x, 0., n2.y); }
  else if (v < 9) { o = v == 6 ? vec3(a.x, hs, a.y) : v == 7 ? vec3(0., h, 0.) : vec3(b.x, hs, b.y); vN = normalize(vec3(n2.x * (h - hs), d, n2.y * (h - hs))); }
  else { o = v == 9 ? vec3(b.x, lo, b.y) : v == 10 ? vec3(0.) : vec3(a.x, lo, a.y); vN = normalize(vec3(n2.x * lo, -d, n2.y * lo)); }
  vO = o; vP = P; vW = P + vX * o.x + vY * o.y + vZ * o.z; vec3 e = uEye - P; vE = vec3(dot(e, vX), dot(e, vY), dot(e, vZ)); vA = A; vH = vec4(h, hs, lo, 0.); vT = vec4(tint, glow); vM = misc;
  gl_Position = uVP * vec4(vW, 1.); }
void gemx(vec3 P, vec3 ax, vec3 to, vec3 A, float h, float hs, float lo, vec3 tint, float glow, vec4 misc) { vec3 q = abs(ax.z) < .9 ? vec3(0, 0, 1) : vec3(1, 0, 0), x0 = normalize(cross(ax, q)), z0 = cross(x0, ax); gem(P, ax, atan(dot(to, z0), dot(to, x0)), A, h, hs, lo, tint, glow, misc); } // (turned so that the first pair of its sides faces the way "to")
void none() { gl_Position = vec4(0, 0, -2, 1); }
float tick(float b, float n) { float q = clamp(b + n, 0., n), f = floor(q); return (f + smoothstep(.55, 1., q - f)) / n; } // a movement made in n steps, each landing on a beat, the last one at b = 0`;
// the crystals by the road: row by row from the eye outwards, the two channels, 15 bands each (low by the road). A row lights up as the leading crystal passes it
const TKTOOTHV = `${TKROAD}${TKHASH}${TKGEMV}
uniform sampler2D uRows; uniform int uK0; uniform vec4 uTeeth; // uTeeth: how tall, how much light, the step's length, rows
void main() { int row = gl_InstanceID / ${2 * TKB}, n = gl_InstanceID - row * ${2 * TKB}, ch = n / ${TKB}, b = n - ch * ${TKB}; float sg = ch == 0 ? 1. : -1., f = float(b) / ${TKB - 1}.;
  sd = uint(uK0 + row) * 97u + uint(n); vec4 inf = texelFetch(uRows, ivec2(7, row), 0), v4 = texelFetch(uRows, ivec2(n >> 2, row), 0); float e = v4[n & 3] * (1.35 - .5 * abs(f - .35)), s = inf.z, loud = inf.w; // (in exact ranks: made, not grown)
  vec3 P, R, U, T; float o; road(s, P, R, U, T, o); e *= mix(.42 + .3 * loud, 1., o); float near = smoothstep(1., ${TKLEAD + 4}., inf.z);
  float hv = (.30 + 6. * e) * (1. + .09 * float(b)) * mix(.38, 1., near), ho = (.25 + 11.5 * pow(e, 1.3)) * (.62 + .05 * float(b)) * mix(.55, 1., near), h = mix(hv, ho, o) * uTeeth.x * smoothstep(${TKRN}., ${TKRN - 14}., float(row));
  if (inf.z < -8. || .62 > mix(smoothstep(.25, 2.1, hv / mix(.38, 1., near)), step(.9, h), o) || (o > .5 && ((uK0 + row + b) & 1) == 1 && b > 0)) { gl_Position = vec4(0, 0, -2, 1); return; }
  float xv = 3. + .95 + float(b) * 1.02, xo = 3. + 2.2 + float(b) * 1.9, q = 1., age = (${TKLEAD}. - inf.z) / ${TKV}., hit = smoothstep(-.03, .02, age) * exp(-max(age, 0.) / .20);
  P += R * sg * mix(xv, xo, o) + U * mix(-.05, -2.6 + 13.5 * pow(f, 1.8), o);
  vec3 ax = normalize(mix(normalize(R * sg * (.10 + .02 * float(b)) + U - T * .24), normalize(U + R * sg * .10 * f), o));
  float r = mix(.34 * q * (.5 + .5 * smoothstep(.3, 2.4, hv)) * (1. + .2 * e), (.17 + .040 * h) * q, o), tip = mix(min(.45, .66 / h + .10), .50, o), w = clamp(o * 1.2, 0., 1.);
  vec3 tint = mix(vec3(.42, .66, 1.), mix(vec3(.62, .74, 1.), vec3(.96, .88, .98), min(1., 1.3 * e)), w); tint = mix(tint, vec3(1., .74, .46), hit * .55 * (1. - w));
  float glow = mix(.02 + .30 * e, .30 * e * e, w) + hit * e * mix(1.5, 1.1, w) * uTeeth.y;
  gemx(P, ax, T, r * .866 * mix(vec3(.98), vec3(.62, 1.02, 1.02), o), h, h * (1. - tip), h * .20 * o, tint, glow, vec4(-.2, 1.05, mix(1.3, .75, o), mix(.34, .50, o))); }`;
// the walls: big dark crystals leaning over the road. They never move with the sound; a few hold a light that breathes with the low notes. In the open: islands far out on the water
const TKWALLV = `${TKROAD}${TKHASH}${TKGEMV}
uniform int uC0; uniform float uCs, uLow, uTime; uniform vec2 uWall; uniform vec4 uGt[5]; // uCs: how far ahead cell uC0 begins; uWall: 0 valley 1 islands 2 islands in the air 3 gates, how many cells; uGt: a gate's place, how far round it is lit, its flash, its own number
// a shrine in the air, always in pairs, one on each side of the road and facing it: a tall spire, four round it, eight round those, eight roots under it, and a ring of twelve that turns
void isle() { int c = gl_InstanceID / 70, k = gl_InstanceID - c * 70; float sg = k < 35 ? 1. : -1.; k = k % 35; bool big = ((uC0 + c) & 1) == 0; float s = uCs + (float(c) + .5) * 190., x = sg * (big ? 150. : 98.), y = big ? 66. : 44., r = big ? 25. : 13., o, far = uWall.y * 190.; vec3 P, R, U, T; road(s, P, R, U, T, o);
  float g = smoothstep(far - 40., far - 150., s); if (g <= 0.) { none(); return; } T = vec3(0, 0, 1); R = vec3(1, 0, 0); vec3 C = vec3(P.x + x, y, P.z), up = vec3(0, 1, 0), cool = vec3(.62, .72, 1.), gold = vec3(1., .80, .56);
  if (k < 9) { float w = float(k - 1) * .7853982, q = k == 0 ? 0. : .66 * r, h = r * (k == 0 ? 2.7 : (k & 1) == 1 ? 1.35 : .85) * g, a = r * (k == 0 ? .40 : .235); vec3 e = R * sin(w) - T * cos(w); gemx(C + e * q, -up, k == 0 ? T : e, a * vec3(.95), h, h * (k == 0 ? .10 : .16), 0., cool, .04, vec4(-.2, .4, .8, .6)); }
  else if (k < 22) { bool in1 = k > 9 && k < 14; float w = in1 ? float(k - 10) * 1.5707963 + .7853982 : float(k - 14) * .7853982, q = k == 9 ? 0. : in1 ? .27 * r : .60 * r, h = r * (k == 9 ? 2.6 : in1 ? 1.5 : .72) * g, a = r * (k == 9 ? .105 : in1 ? .070 : .055); vec3 e = R * sin(w) - T * cos(w);
    gemx(C + e * q - up * .02 * r, up, T, a * vec3(.95), h, h * (k == 9 ? .74 : .70), 0., mix(cool, gold, k == 9 ? 1. : in1 ? .45 : 0.), k == 9 ? .22 + .8 * uLow : in1 ? .10 + .3 * uLow : 0., vec4(-.2, 1., .7, .6)); }
  else if (k < 34) { float w = float(k - 22) * .5235988 + uTime * .06, h = r * .42 * g; vec3 e = R * sin(w) - T * cos(w); gemx(C + e * r * 1.38 + up * (.10 * r - .5 * h), up, e, r * vec3(.022, .05, .05), h, h * .8, 0., gold, .25, vec4(-.2, 1.1, .5, .8)); }
  else none(); }
// a gate: a ring in three layers, cut to one measure. While it waits the layers stand apart, turned out of line. On the four beats before the phrase begins they turn a notch at a time and
// slide together, its two halves shut, and it locks as the leading crystal goes through. uGt: its place, beats until then (below 0), its flash
void gate() { int c = gl_InstanceID / 64, k = gl_InstanceID - c * 64; vec4 G = uGt[c]; vec3 P, R, U, T; float o; road(G.x, P, R, U, T, o); float cl = tick(G.y, 4.), off = 1. - cl; vec3 u0 = normalize(mix(vec3(0, 1, 0), U, o)), C = mix(vec3(P.x, 0., P.z), P + U * 3.6, o), cool = mix(vec3(.50, .70, 1.), vec3(.80, .82, 1.), o), gold = vec3(1., .80, .52); // (in the valley the lower half is the water's mirror image)
  #define RING(w, e, t) vec3 e = R * sin(w) - u0 * cos(w), t = R * cos(w) + u0 * sin(w)
  if (k < 24) { float w = (float(k) + .5) * .2617994 + off * 1.0471976, h = 3.42; RING(w, e, t); float up = .5 - .5 * cos(w), lit = smoothstep(up - .10, up, cl * 1.1); gemx(C + e * 13.2 - t * h * .5 - T * 5. * off + R * (k < 12 ? 5.5 : -5.5) * off, t, T, vec3(.34, .62, .62), h, h * .985, h * .015, mix(cool, gold, .8 * lit), .05 + .75 * lit + 1.2 * G.z, vec4(0., 1., .5, .7)); }
  else if (k < 48) { float w = float(k - 24) * .2617994 - off * 2.0943951, h = 2.98 * (1. - .29 * off); RING(w, e, t); gemx(C + e * (11.75 - 3.4 * off) - t * h * .5 + T * 5. * off, t, T, vec3(.09, .12, .12), h, h * .985, h * .015, mix(cool, gold, cl), .3 + .5 * cl + 1.2 * G.z, vec4(0., 1., .3, .9)); }
  else if (k < 60) { int i = k - 48; if (o < .5 && (i == 3 || i == 9)) { none(); return; } float w = float(i) * .5235988, a = off * 1.3089969, h = i % 3 == 0 ? 6.2 : 3.6; RING(w, e, t); vec3 d = e * cos(a) + t * sin(a); gemx(C + e * (14.1 + h * .5) - d * h * .5, d, T, vec3(.17, .34, .34) * (i % 3 == 0 ? 1.25 : 1.), h, h * .30, h * .12, mix(cool, gold, .6 * cl), .04 + .5 * cl + 1.1 * G.z, vec4(0., 1., .5, .7)); }
  else { float w = float(k - 60) * 1.5707963, h = 3.4; RING(w, e, t); gemx(C + e * (13.2 - h * .5), e, T, vec3(.62), h, h * .5 + .01, h * .5 - .01, mix(cool, gold, cl), .10 + .8 * cl + 1.4 * G.z, vec4(0., 1., .3, .9)); } }
void main() { if (uWall.x > 2.5) { gate(); return; } if (uWall.x > 1.5) { isle(); return; } bool isl = uWall.x > .5; int per = isl ? 6 : 24, c = gl_InstanceID / per, j = gl_InstanceID - c * per; float len = isl ? 16. : 8., o, far = uWall.y * len; vec3 P, R, U, T; vec3 A; float h, s, x; vec3 ax;
  if (!isl) { sd = uint(uC0 + c) * 131u + uint(j >> 1); float sg = (j & 1) == 0 ? 1. : -1., d = rn(); bool pil = j < 2 && (uC0 + c) % 3 == 0; s = uCs + (float(c) + (pil ? .5 : rn())) * len; x = sg * (pil ? 20.5 : 24. + 32. * pow(d, 1.2)); float r = pil ? 2.5 : rn(1.8, 5.2) * (1. + .3 * d); h = pil ? 46. : rn(16., 34.) * (1. + 1.3 * d);
    float o2; road(s + 16., P, R, U, T, o2); road(s - 16., P, R, U, T, o); o2 = max(o, o2); road(s, P, R, U, T, o); if (o > .4) { gl_Position = vec4(0, 0, -2, 1); return; } h *= (1. - .5 * o2) * smoothstep(far, far - 70., s - uCs);
    P = vec3(P.x + R.x * x, -2., P.z + R.z * x); ax = normalize(vec3(-sg * (pil ? .24 : rn(.10, .44)), 1., pil ? 0. : rn(-.14, .02))); A = r * .866 * (pil ? vec3(1.) : vec3(1., rn(.8, 1.), rn(.8, 1.))); float tip = pil ? .20 : rn(.16, .32), lit = pil ? .8 : rn() < .06 ? 1. : 0.;
    gemx(P, ax, T, A, h, h * (1. - tip), 0., pil ? vec3(.52, .60, .86) : vec3(.34, .46, .78), .02 + lit * (.10 + .8 * uLow), vec4(-.2, .8, 1.1, pil ? .6 : .36)); }
  else { int g = j / 3, k = j - g * 3; sd = uint(uC0 + c) * 211u + uint(g); float sg = rn() < .5 ? -1. : 1.; s = uCs + (float(c) + rn()) * len; x = sg * rn(85., 380.); int cnt = 1 + int(rn() * 3.); road(s, P, R, U, T, o);
    if (o < .6 || k >= cnt) { gl_Position = vec4(0, 0, -2, 1); return; } for (int i = 0; i < k * 11; i++) rn(); float r = rn(3., 9.) * (1. - .25 * float(k)); h = r * rn(3.5, 8.) * smoothstep(far, far - 140., s - uCs) * smoothstep(.6, 1., o);
    P = vec3(P.x + x + float(k) * r * 1.9 * sg, -3., P.z); ax = vec3(0, 1, 0); A = r * .866 * vec3(rn(.8, 1.1), rn(.7, 1.05), rn(.8, 1.1));
    gemx(P, ax, T, A, h, h * (1. - rn(.14, .3)), 0., vec3(.62, .68, .95), 0., vec4(0., 1., 1.1, .5)); } }`;
const TKHEROV = `${TKGEMV}
uniform vec4 uHp[3], uHa[3], uHs[3]; uniform vec4 uHt; // place and spin; axis and length; half widths and light
void main() { int i = gl_InstanceID; float h = uHa[i].w; gem(uHp[i].xyz, uHa[i].xyz, uHp[i].w, uHs[i].xyz, h, h * .60, h * .34, uHt.rgb, uHs[i].w, vec4(.10, .92, .30, .9)); }`;
// into the crystal: the eye's ray is bent by the face it meets and bounced inside the solid, so the facets, the far edges seen through the near ones and the light in the
// core are all where they would be. All planes come in threes (one per pair of sides), so a bounce is a few vector sums and there is no list to walk. nb: bounces; mir: for the mirror image, cut off at the water (only there: a shader that can drop a pixel keeps the card from skipping hidden ones)
const TKGEMF = (nb, mir = false) => `
flat in vec3 vE, vN, vX, vY, vZ, vA, vP; flat in vec4 vH, vT, vM; in vec3 vO, vW; uniform float uDay, uPx, uIor${mir ? ', uClip' : ''}; uniform vec3 uKeyDir, uKeyCol; ${nb > 4 ? 'uniform sampler2D uScene; uniform vec2 uReach; uniform mat4 uVPs;' : ''} out vec4 o;
${TKOCT}${TKFOG}
const float S6 = .8660254; vec3 Cu, Su, Du, Cl, Sl;
vec3 prj(vec2 v) { float a = .5 * v.x, b = S6 * v.y; return vec3(v.x, a + b, b - a); } // along the three pairs' normals: 0, 60, 120 degrees
vec3 wld(vec3 v) { return vX * v.x + vY * v.y + vZ * v.z; }
void cand(vec3 t, vec3 cx, vec3 sy, inout float best, inout vec3 n) { float k = min(t.x, min(t.y, t.z)); if (k < best) { best = k; vec3 m = t.x <= k ? vec3(1, 0, 0) : t.y <= k ? vec3(0, 1, 0) : vec3(0, 0, 1); vec3 q = m * cx; n = vec3(q.x + .5 * (q.y - q.z), dot(m, sy), S6 * (q.y + q.z)); } }
vec3 tt(vec3 d, vec3 dn) { return mix(vec3(1e9), max(d, 0.) / max(dn, 1e-6), step(1e-5, dn)); }
float leave(vec3 p, vec3 r, out vec3 n) { vec3 P = prj(p.xz), R = prj(r.xz), s = mix(vec3(-1), vec3(1), step(0., R)); float b = 1e8; n = vec3(0, -1, 0);
  cand(tt(vA - P * s, R * s), s, vec3(0), b, n); vec3 y = Du - p.y * Su, z = r.y * Su; cand(tt(y - P * Cu, z + R * Cu), Cu, Su, b, n); cand(tt(y + P * Cu, z - R * Cu), -Cu, Su, b, n);
  if (vH.z > 0.) { y = p.y * Sl; z = -r.y * Sl; cand(tt(y - P * Cl, z + R * Cl), Cl, -Sl, b, n); cand(tt(y + P * Cl, z - R * Cl), -Cl, -Sl, b, n); } else if (r.y < 0.) { float k = -p.y / r.y; if (k < b) { b = k; n = vec3(0, -1, 0); } } return b; }
vec3 ed(vec3 d, vec3 c) { vec3 x = 1. - c * c; return mix(max(d, 0.) * inversesqrt(max(x, 1e-4)), vec3(1e9), step(x, vec3(.004))); }
float edge(vec3 p, vec3 n) { vec3 P = prj(p.xz), s = mix(vec3(-1), vec3(1), step(0., P)), a = abs(P), q = prj(n.xz) * s, e = ed(vA - a, q); e = min(e, ed(Du - a * Cu - p.y * Su, q * Cu + n.y * Su)); if (vH.z > 0.) e = min(e, ed(p.y * Sl - a * Cl, q * Cl - n.y * Sl)); return min(e.x, min(e.y, e.z)); }
vec3 envO(vec3 p, vec3 r) { vec3 d = wld(r); ${nb > 4 ? 'vec4 c = uVPs * vec4(vP + wld(p) + d * uReach.y, 1.); vec2 u = c.xy / c.w * .5 + .5, e = smoothstep(vec2(0.), vec2(.06), u) * smoothstep(vec2(0.), vec2(.06), 1. - u); return mix(env(d), textureLod(uScene, u, 1.).rgb, c.w > 0. ? e.x * e.y * uReach.x : 0.);' : 'return env(d);'} }
void main() { ${mir ? 'if (vW.y < uClip) discard; ' : ''}vec3 H = vec3(vH.x - vH.y), L = vec3(vH.z), il = inversesqrt(H * H + vA * vA); Cu = H * il; Su = vA * il; Du = Su * vH.x; il = inversesqrt(L * L + vA * vA); Cl = L * il; Sl = vA * il;
  vec3 rd = vO - vE; float dist = length(rd), px = dist * uPx, wd = max(vA.x, max(vA.y, vA.z)) * 1.155; rd /= dist; vec3 n = vN; float e1 = edge(vO, n), eg = 1. - smoothstep(px * .6, px * 1.8, e1), soft = exp(-e1 / (px * 7. + .02 * wd)); eg *= min(1., wd / (px * 5.));
  float c = max(0., -dot(rd, n)), fr = .04 + .96 * pow(1. - c, 5.); vec3 R = reflect(rd, n), col = envO(vO, R) * fr, wn = wld(n); float sp = pow(max(0., dot(wld(R), uKeyDir)), 90.); col += uKeyCol * sp * (.2 + fr) * 3.;
  vec3 r = refract(rd, n, 1. / uIor), p = vO, thr = vec3(1. - fr), inner = vec3(0.), ab = (1. - vT.rgb) * vM.z / max(wd, .05); int nb = dist > 150. ? 1 : dist > 70. ? min(2, ${nb}) : ${nb};
  for (int b = 0; b < ${nb}; b++) { if (b >= nb) break; vec3 ne; float t = leave(p, r, ne);
    { vec2 a = p.xz / wd, d = r.xz / wd; float q = clamp(-dot(a, d) / max(dot(d, d), 1e-6), 0., t); vec2 m = a + d * q; float y = (p.y + r.y * q) / vH.x; inner += thr * vT.rgb * vT.a * smoothstep(vM.x, vM.x + .12, y) * smoothstep(vM.y, vM.y - .2, y) * (.02 / (dot(m, m) + .05)); } // (the light held in the core: how near the ray passes the axis)
    p += r * t; thr *= exp(-ab * t); inner += thr * vT.rgb * vM.w * (1. - smoothstep(px * .5, px * 2.2, edge(p, ne))) * .35;
    vec3 ex = refract(r, -ne, uIor); float cc = abs(dot(r, ne)), fe = dot(ex, ex) < .01 ? 1. : .04 + .96 * pow(1. - cc, 5.); if (fe < 1.) col += thr * (1. - fe) * envO(p, ex); thr *= fe; r = reflect(r, ne); if (max(thr.x, max(thr.y, thr.z)) < .02) break; }
  col += thr * env(wld(r)) * .6 + inner + vT.rgb * vM.w * (eg + .10 * soft) * (.35 + .65 * c) * (1. + vT.a * 2.); o = vec4(fog(col, vW, uDay), 1.); }`;
// the road (a strip along TKP) and the still water under everything; both mirror the picture seen from below
const TKFLOORV = `${TKROAD}
uniform mat4 uVP; uniform vec3 uEye; uniform float uKind; out vec3 vW; out vec3 vU; // vU: across, ahead, open
void main() { float o; vec3 P, R, U, T; if (uKind > .5) { int i = gl_VertexID / 6, v = gl_VertexID % 6; float x = v == 1 || v > 3 ? 1. : -1., s = -14. + 2. * float(i + (v == 2 || v == 3 || v == 5 ? 1 : 0));
    road(s, P, R, U, T, o); vW = P + R * x * 3. + U * .02; vU = vec3(x * 3., s, o); }
  else { vec2 q = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vW = vec3(uEye.x + q.x * 1500., 0., uEye.z + q.y * 1500.); vU = vec3(9., 0., 0.); }
  gl_Position = uVP * vec4(vW, 1.); }`;
const TKFLOORF = `in vec3 vW, vU; uniform sampler2D uRef; uniform vec2 uRes, uLev; uniform float uKind, uTime, uDay, uMet; out vec4 o; ${TKNOISE}${TKOCT}${TKFOG}
float line(float x, float w) { float a = fwidth(x); return clamp((w - abs(x)) / a + .5, 0., 1.) * min(1., w * 2. / a + .15); }
void main() { vec3 v = vW - uEye; float L = length(v), on = uKind; v /= L; vec2 u = gl_FragCoord.xy / uRes; float w1 = vn(vW.xz * vec2(.55, .22) + uTime * .2) - .5, w2 = vn(vW.xz * vec2(2.1, .8) + 7.) - .5; vec2 nn = vec2(w1 * .8 + w2 * .35, w1 * .5) * mix(.030, .004, on);
  vec3 R = textureLod(uRef, u + nn, mix(1.4, .4, on) + min(2., L * .004) + on * min(3., vW.y * .3)).rgb; float c = max(0., -v.y), fr = .05 + .95 * pow(1. - c, 4.); fr = mix(fr, max(fr, .30), on); vec3 col = mix(vec3(.004, .006, .014), vec3(.03, .055, .12), uDay) * (1. - on * .6) + R * fr * mix(.85, .95, on);
  if (on > .5) { float x = vU.x, s = vU.y, e = line(abs(x) - 2.92, .035), e2 = line(abs(x) - 2.58, .012), lev = x > 0. ? uLev.x : uLev.y, run = uMet * smoothstep(3. + 62. * lev, 62. * lev - 6., s) * smoothstep(-2., 5., s); // (each channel's level: how far ahead its edge of the road is lit)
    vec3 lc = mix(vec3(.62, .80, 1.25), vec3(1.5, 1.12, .80), vU.z); col += lc * (e * mix(1.9, .8 + 3.4 * run, uMet) + e2 * mix(.6, .3 + 1.2 * run, uMet)); }
  o = vec4(fog(col, vW, uDay), 1.); }`;
// the beats: a line across the road at each, a wider one at each bar; it flares as the leading crystal crosses it
const TKBARV = `${TKROAD}
uniform mat4 uVP; uniform vec3 uEye; uniform sampler2D uRows; uniform float uPx; out vec3 vC; out float vA, vD; out vec3 vW;
void main() { vec4 inf = texelFetch(uRows, ivec2(7, gl_InstanceID), 0); float kind = texelFetch(uRows, ivec2(8, gl_InstanceID), 0).x, s = inf.z, o; vec3 P, R, U, T; if (kind < .5 || s < -8.) { gl_Position = vec4(0, 0, -2, 1); return; }
  road(s, P, R, U, T, o); vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float w = kind > 1.5 ? .15 : .05, m = length(P - uEye) * uPx * 1.1, age = (${TKLEAD}. - s) / ${TKV}., hit = smoothstep(-.03, .02, age) * exp(-max(age, 0.) / .22), spent = mix(1., .22, smoothstep(.05, .35, age)); m *= max(1., length(P - uEye) / 6.);
  vA = min(1., w / m) * spent; w = max(w, m) * (1. + hit); vW = P + R * q.x * 2.5 + U * .03 + T * q.y * w; vD = q.y; vC = mix(vec3(.62, .80, 1.25), vec3(1.5, 1.12, .80), max(o, hit)) * (kind > 1.5 ? 2.4 : .8) * (.5 + 2.4 * hit); gl_Position = uVP * vec4(vW, 1.); }`;
const TKLINEF = `in vec3 vC, vW; in float vA, vD; uniform float uClip; ${TKOCT}${TKFOG} out vec4 o; void main() { if (vW.y < uClip) discard; float L = length(vW - uEye); o = vec4(vC * vA * smoothstep(1., .5, abs(vD)) * exp(-L * uFog.x * .8), 0.); }`;
// light streaks in the air that show the speed, and the two thin wakes of the leading crystal: the left and the right channel's own wave, left behind in the air
const TKDUSTV = `${TKROAD}${TKHASH}
uniform mat4 uVP; uniform vec3 uEye; uniform int uC0; uniform float uCs, uPx, uClip, uDay; out vec3 vC, vW; out float vA, vD;
void main() { int c = gl_InstanceID / 12, j = gl_InstanceID - c * 12; sd = uint(uC0 + c) * 173u + uint(j); float s = uCs + (float(c) + rn()) * 8., x = rg() * mix(13., 24., uDay), y = rn(.6, mix(15., 24., uDay)), ln = rn(.5, 1.8), b = rn(.3, 1.6), o; if (abs(x) < 3.4 && y < 6.) x += sign(x) * 5.; vec3 P, R, U, T; road(s, P, R, U, T, o);
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec3 a = P + R * x + U * y, d = a - uEye; float L = length(d), w = max(.012 + .00035 * L, L * uPx * .7); vec3 sdv = normalize(cross(T, d)); vA = .7 * smoothstep(150., 110., s) * smoothstep(3., 9., s) * min(1., (.012 + .00035 * L) / w); vD = q.x * 2. - 1.;
  vW = a + T * ln * q.y + sdv * vD * w; vC = mix(vec3(.8, 1., 1.6), vec3(1.8, 1.25, .9), uDay) * b; gl_Position = uVP * vec4(vW, 1.); }`;
const TKWAKEV = `uniform sampler2D uWk; uniform mat4 uVP; uniform vec3 uEye; uniform float uPx, uDay; out vec3 vC, vW; out float vA, vD;
void main() { int i = gl_VertexID >> 1, ch = gl_InstanceID; vec4 a = texelFetch(uWk, ivec2(i, ch), 0), b = texelFetch(uWk, ivec2(min(i + 1, 127), ch), 0), z = texelFetch(uWk, ivec2(max(i - 1, 0), ch), 0); vec3 d = a.xyz - uEye, t = normalize(b.xyz - z.xyz + 1e-5); float L = length(d), m = L * uPx, w = max(abs(a.w) * .09 + .006, m); 
  vD = float(gl_VertexID & 1) * 2. - 1.; vA = a.w * min(1., (a.w * .09 + .006) / w); vW = a.xyz + normalize(cross(t, d)) * vD * w; vC = mix(vec3(.7, .95, 1.7), vec3(1.9, 1.35, .95), uDay); gl_Position = uVP * vec4(vW, 1.); }`;

// the birds of the loud parts are made things: a body, a head and a tail of cut crystal, and five blades a side that open like a fan, held by a thread of light and never beating. Five fly in one
// order over the road, a leader and two pairs, the same on both sides. They come from behind the eye folded shut, a pair a beat, open in their places, and at the end fold and go ahead into the light.
// uFl: seconds since the loud part began, until it ends, a beat, the clock; uFo: the way the road goes, and how high it is there
const TKFLOCK = `
uniform vec4 uFl, uFo;
float out3(float x) { x = 1. - clamp(x, 0., 1.); return 1. - x * x * x; }
bool bird(int n, out vec3 C, out vec3 f, out vec3 r, out vec3 u, out float S, out float open, out float glow) { int m = (n + 1) / 2; float sg = (n & 1) == 0 ? 1. : -1., M = float(m), age = uFl.x - (.5 + M) * uFl.z, up = out3(age / 2.1), go = smoothstep(1.9, 0., uFl.y - .10 * M);
  f = vec3(uFo.x, 0., uFo.y); r = vec3(f.z, 0., -f.x); u = vec3(0, 1, 0); if (age < 0. || go >= 1.) { C = vec3(0.); S = open = glow = 0.; return false; } float still = sin(uFl.w * .6 - M * .5);
  C = vec3(uEye.x, uFo.z, uEye.z) + f * (mix(-16., 46. + 15. * M, up) + go * go * 300.) + r * sg * 21. * M * (1. - .85 * go) + u * (mix(13., 18.5 + 2.2 * M + .35 * still, up) - 6. * go); S = (n == 0 ? 1.75 : 1.30) * (1. - .5 * go);
  open = clamp((age - .9) / .9, 0., 1.) * (1. - smoothstep(0., .30, go)); float tilt = mix(.10, 1.12, smoothstep(.1, 1., open)) + .03 * still; f = normalize(f * cos(tilt) + u * sin(tilt)); u = cross(f, r); glow = .34 + .10 * still + 1.3 * exp(-abs(age - 1.75) / .25) + 1.4 * go; return true; }
void blade(int i, float sg, float open, vec3 f, vec3 r, vec3 u, out vec3 at, out vec3 d) { float I = float(i), q = clamp(open * 1.9 - I * .22, 0., 1.), e = 1. - (1. - q) * (1. - q) * (1. - q), a = mix(1.50, mix(1.28, -.34, I / 4.), e); // (one after the other, each quick and then exact)
  at = r * sg * mix(.34 + .05 * I, .52 + .40 * I, e) + f * mix(.5 - .1 * I, .20 + .34 * I, e) - u * .10 * I * e; d = normalize(r * sg * cos(a) - f * sin(a) - u * .10 * e); }`;
const TKBIRDV = `${TKGEMV}${TKFLOCK}
void main() { int n = gl_InstanceID / 15, k = gl_InstanceID - n * 15; vec3 C, f, r, u; float S, open, gl; if (!bird(n, C, f, r, u, S, open, gl)) { none(); return; } vec3 ice = vec3(.74, .86, 1.), gold = vec3(1., .84, .62); vec4 m = vec4(0., 1., .9, .52);
  if (k == 0) { float h = 3.6 * S; gemx(C - f * h * .5, f, u, S * vec3(.34, .50, .50), h, h * .60, h * .34, ice, gl * 1.6, m); } else if (k == 1) { float h = 1.65 * S; gemx(C + f * 1.50 * S, f, u, S * vec3(.20, .29, .29), h, h * .42, h * .30, gold, gl * 1.3, m); }
  else if (k < 5) { float w = float(k - 3), h = (k == 3 ? 3.1 : 2.3) * S; vec3 d = normalize(-f + r * w * .26 * open); gemx(C - f * 1.42 * S + r * w * .20 * S, d, u, S * vec3(.08, .23, .23), h, h * .68, h * .12, ice, gl * .8, m); }
  else { int j = k - 5, i = j % 5; float sg = j < 5 ? 1. : -1., h = (2.1 + .62 * float(i)) * S; vec3 at, d; blade(i, sg, open, f, r, u, at, d); vec3 t = normalize(u - d * dot(u, d)); gemx(C + at * S, d, t, S * vec3(.10, .34, .34), h, h * .60, h * .14, mix(ice, gold, .16 * float(i)), gl * .7, m); } }`;
// the threads that hold them: from the body out through the root of each blade
const TKTHREADV = `uniform mat4 uVP; uniform vec3 uEye; uniform float uPx;${TKFLOCK} out vec3 vC, vW; out float vA, vD;
void main() { int n = gl_InstanceID / 2, v = gl_VertexID >> 1; float sg = (gl_InstanceID & 1) == 0 ? 1. : -1., S, open, gl; vec3 C, f, r, u, at, d; if (!bird(n, C, f, r, u, S, open, gl)) { gl_Position = vec4(0, 0, -2, 1); return; } vec3 a = vec3(0.); if (v > 0) { blade(min(v, 5) - 1, sg, open, f, r, u, at, d); a = at; } if (v == 6) a = at + d * 1.2;
  vec3 p = C + a * S; float L = length(p - uEye), m = L * uPx * 1.1, w = max(.035 * S, m); vD = float(gl_VertexID & 1) * 2. - 1.; vA = min(1., .035 * S / m) * smoothstep(.02, .3, open) * (v == 6 ? 0. : 1.); vW = p + f * w * vD; vC = vec3(1.7, 1.35, .95) * (.7 + gl); gl_Position = uVP * vec4(vW, 1.); }`;
// the waterfall: the spectrum just heard, cut into the road's own surface as rows of light. A row is struck at the foot of the picture on each step of the beat grid and runs ahead along the road, over
// its bends and rises, faster than the camera, until it fades far off. (Struck at the leading crystal it could hardly be seen: the road beyond is a sliver.) The low notes are in the middle, the same on both sides; the louder, the further a bar
// reaches forwards. It has no height, so it covers nothing
const TKFALLV = `${TKROAD}
uniform mat4 uVP; uniform vec3 uEye; uniform sampler2D uRows; uniform float uPx; uniform vec4 uFa; out vec3 vC, vW; out float vA, vD; // uFa: where it sets out, where it ends, how strong
void main() { int row = gl_InstanceID / ${2 * TKB}, n = gl_InstanceID - row * ${2 * TKB}, b = n % ${TKB}, m = b + ${TKB}; vec4 inf = texelFetch(uRows, ivec2(7, row), 0); float kind = texelFetch(uRows, ivec2(8, row), 0).x, s = inf.z, far = clamp((s - uFa.x) / (uFa.y - uFa.x), 0., 1.), e = .5 * (texelFetch(uRows, ivec2(b >> 2, row), 0)[b & 3] + texelFetch(uRows, ivec2(m >> 2, row), 0)[m & 3]);
  if (inf.w <= 0. || far >= 1.) { gl_Position = vec4(0, 0, -2, 1); return; } e = pow(e, .7); vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec3 P, R, U, T; float oo; road(s + (.10 + 3.3 * e) * q.y, P, R, U, T, oo); float L = length(P - uEye), w0 = .062, w = max(w0, L * uPx * .9);
  vD = (q.x * 2. - 1.) * .8; vW = P + R * (n < ${TKB} ? 1. : -1.) * (.13 + (float(b) + .5) * .157 + (q.x - .5) * 2. * w) + U * .10; vA = .82 * min(1., w0 / w) * smoothstep(0., .03, far) * pow(1. - far, 1.5) * mix(.10, 1., q.y * q.y);
  vC = mix(vec3(.50, .78, 1.40), vec3(1.8, 1.25, .75), clamp(e * 1.1 + (kind > .5 ? .30 : 0.), 0., 1.)) * (.18 + 1.6 * e) * (kind > .5 ? 1.5 : 1.) * uFa.z; gl_Position = uVP * vec4(vW, 1.); }`;
const TKQUADV = 'out vec2 uv; void main() { uv = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.); gl_Position = vec4(uv * 2. - 1., .99999, 1.); }';
// the halo, cut like an instrument: fine circles, a scale that turns a notch each bar, and eight long rays, the cross of them longer
const TKDIAL = `
uniform float uTurn;
float hair(float x, float w, float p) { float s = max(w, p); return exp(-x * x / (s * s)) * min(1., w / s); }
vec3 dial(vec3 d, float w) { float c = dot(d, uSun); if (c < .80 || uDay < .2) return vec3(0.); float th = degrees(acos(min(c, 1.))), p = degrees(uAng) * .62; vec3 u = normalize(cross(vec3(0, 1, 0), uSun)), v = cross(uSun, u); float a = degrees(atan(dot(d, u), dot(d, v))), q = th * .0174533;
  float n = a / 3. + uTurn, k = floor(n + .5), t = abs(n - k) * 3. * q, big = mod(k, 10.) == 0. ? 1. : 0., l = .55 * hair(th - 20.4, .035, p) + .75 * hair(th - 25.2, .045, p) + .30 * hair(th - 25.75, .025, p);
  l += .8 * hair(t, .045 + .03 * big, p) * smoothstep(25.75, 25.8, th) * smoothstep(26.5 + 1.1 * big, 26.4 + 1.1 * big, th);
  float r8 = floor(a / 45. + .5), o = abs(a - r8 * 45.) * q, lng = mod(r8, 2.) == 0. ? 1. : 0., e = clamp((th - 28.) / mix(4.2, 8.5, lng), 0., 1.), wd = mix(.16, .24, lng) * smoothstep(0., .18, e) * (1. - e); l += e > 0. && e < 1. ? .75 * smoothstep(wd + p, wd - p, o) * min(1., wd / p) * (.55 + .45 * step(0., a - r8 * 45.)) : 0.;
  return vec3(1.35, 1.12, .98) * l * smoothstep(.2, .5, uDay) * mix(.40, .85, w) * smoothstep(-.01, .03, d.y); }`;
const TKSKYF = `in vec2 uv; uniform mat4 uInv; uniform vec3 uEye; uniform float uTime; out vec4 o; ${TKNOISE}${TKSKY}${TKSTARS}${TKDIAL}
void main() { vec4 a = uInv * vec4(uv * 2. - 1., 1., 1.); vec3 d = normalize(a.xyz / a.w - uEye), c = sky(d, uTime); float w = dayAt(d); vec4 m = moon(d, w); c += stars(d, uTime) * (1. - m.a) * sq(1. - w); c = mix(c, c * .88, m.a * (1. - w)) + m.rgb * mix(1., .35, w) + dial(d, w); o = vec4(c, 1.); }`;
const TKBLURF = `in vec2 uv; uniform sampler2D tC, tD; uniform mat4 uInv, uPrev; uniform float uMB; out vec4 o; float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() { float d = textureLod(tD, uv, 0.).r; vec4 a = uInv * vec4(uv * 2. - 1., d * 2. - 1., 1.), q = uPrev * vec4(a.xyz / a.w, 1.); vec2 v = (uv - (q.xy / q.w * .5 + .5)) * uMB; float L = length(v); if (L > .024) v *= .024 / L; if (q.w <= 0.) v = vec2(0.);
  vec3 c = vec3(0.); float j = h21(gl_FragCoord.xy) - .5; const int K = 12; for (int i = 0; i < K; i++) c += min(textureLod(tC, uv - v * ((float(i) + .5 + j) / float(K) - .5), 0.).rgb, vec3(24.)); o = vec4(c / float(K), 1.); }`;
const TKCOPYF = 'in vec2 uv; uniform sampler2D t; out vec4 o; void main() { o = vec4(textureLod(t, uv, 0.).rgb, 1.); }';
const TKDOWNF = `in vec2 uv; uniform sampler2D t; uniform vec2 px; uniform float thr; out vec4 o; vec3 s(vec2 d) { vec3 c = textureLod(t, uv + d * px, 0.).rgb; if (thr > 0.) { float m = max(c.r, max(c.g, c.b)); c *= max(0., m - thr) / max(m, 1e-4); c = min(c, vec3(12.)); } return c; }
void main() { vec3 c = s(vec2(0.)) * 4.; c += s(vec2(-1., -1.)) + s(vec2(1., -1.)) + s(vec2(-1., 1.)) + s(vec2(1., 1.)); c += 2. * (s(vec2(0., 1.)) + s(vec2(0., -1.)) + s(vec2(1., 0.)) + s(vec2(-1., 0.))); o = vec4(c / 16., 1.); }`;
const TKUPF = `in vec2 uv; uniform sampler2D t; uniform vec2 px; uniform float k; out vec4 o; void main() { vec3 c = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { float w = (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); c += w * textureLod(t, uv + vec2(x, y) * px, 0.).rgb; } o = vec4(k * c / 16., 1.); }`;
const TKPOSTF = `in vec2 uv; uniform sampler2D tC, tB; uniform vec4 uP; out vec4 o; float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } // uP: exposure, bloom, vignette, grain
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() { vec2 q = uv - .5, ca = q * dot(q, q) * .006; vec3 c = vec3(textureLod(tC, uv + ca, 0.).r, textureLod(tC, uv, 0.).g, textureLod(tC, uv - ca, 0.).b) + textureLod(tB, uv, 0.).rgb * uP.y; c *= uP.x * (1. - uP.z * smoothstep(.35, .85, length(q * vec2(1.15, 1.))));
  c = aces(c); c += vec3(.004, .006, .014) * (1. - c); c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1.06); c = pow(max(c, 0.), vec3(1. / 2.2)) + (h21(gl_FragCoord.xy + 7.) - .5) * uP.w; o = vec4(c, 1.); }`;

// ---------- the drawing
function tkProgs(gl) { // every program: all compiled and linked first and asked about later (tkInit), so that the browser can work on them side by side
  const V = { gem: TKTOOTHV, wall: TKWALLV, hero: TKHEROV, floor: TKFLOORV, bar: TKBARV, dust: TKDUSTV, wake: TKWAKEV, bird: TKBIRDV, thread: TKTHREADV, fall: TKFALLV, quad: TKQUADV };
  const L = { tooth: ['gem', TKGEMF(2)], wall: ['wall', TKGEMF(3)], hero: ['hero', TKGEMF(5)], toothR: ['gem', TKGEMF(1, true)], wallR: ['wall', TKGEMF(1, true)], heroR: ['hero', TKGEMF(1, true)], floor: ['floor', TKFLOORF], bar: ['bar', TKLINEF], dust: ['dust', TKLINEF], wake: ['wake', TKLINEF], bird: ['bird', TKGEMF(3)], thread: ['thread', TKLINEF], fall: ['fall', TKLINEF],
    env: ['quad', TKENV], sky: ['quad', TKSKYF], blur: ['quad', TKBLURF], copy: ['quad', TKCOPYF], down: ['quad', TKDOWNF], up: ['quad', TKUPF], post: ['quad', TKPOSTF] };
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, TKHEAD + src); gl.compileShader(s); return s; }, vs = {}, out = {};
  for (const k in V) vs[k] = sh(gl.VERTEX_SHADER, V[k]);
  for (const k in L) { const p = gl.createProgram(), f = sh(gl.FRAGMENT_SHADER, L[k][1]); gl.attachShader(p, vs[L[k][0]]); gl.attachShader(p, f); gl.linkProgram(p); out[k] = { p, u: {}, v: vs[L[k][0]], f }; }
  return out;
}
function tkNames(gl, P) { // the programs, once made: what went wrong, or where their settings are
  for (const k in P) { const o = P[k]; if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) throw new Error(`${k}: ` + [gl.getShaderInfoLog(o.v), gl.getShaderInfoLog(o.f), gl.getProgramInfoLog(o.p)].filter(Boolean).join(' / '));
    for (let i = 0, n = gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(o.p, i), nm = a.name.replace('[0]', ''); o.u[nm] = [gl.getUniformLocation(o.p, a.name), a.type]; } }
}
function tkInit(now = false) { // true: ready to draw. The shaders are made on the side where the browser can say when they are done (false until then; now: wait for them)
  if (TK.gl) return true; if (TK.bad) return false;
  try {
    if (!TK.wait) { const cv = mk(16, 16), gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
      if (!gl) throw new Error('no WebGL2'); if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no half-float pictures');
      const side = gl.getExtension('KHR_parallel_shader_compile'); TK.wait = { cv, gl, side, p: tkProgs(gl) }; }
    const { cv, gl, side, p } = TK.wait; if (!now && side && side.COMPLETION_STATUS_KHR && !gl.isContextLost() && Object.values(p).some(o => !gl.getProgramParameter(o.p, side.COMPLETION_STATUS_KHR))) return false;
    TK.wait = null; tkNames(gl, p); TK.p = p; TK.vao = gl.createVertexArray(); gl.bindVertexArray(TK.vao); // (no arrays: every corner is worked out from its number)
    const data = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, null); tkFilter(gl, gl.NEAREST, gl.NEAREST); return t; };
    TK.path = data(TKPN, 3); TK.rows = data(9, TKRN); TK.wk = data(128, 2); TK.fl = data(9, TKFN); TK.env = tkTex(gl, 512, 512, true); TK.msaa = Math.min(4, (gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) || [])[0] || 0);
    if (cv.addEventListener) cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (TK.cv === cv) Object.assign(TK, { cv: null, gl: null, size: '', fb: null, day: -1 }); }); // (the next frame starts again on a new canvas)
    TK.cv = cv; TK.gl = gl; TK.size = ''; TK.day = -1; return true;
  } catch (e) { TK.wait = null; TK.bad = String(e && e.message || e); return false; }
}
function tkFilter(gl, min, mag) { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
function tkTex(gl, w, h, mips = false, depth = 0) { // a picture to draw into: { t, f, w, h }; depth 1: with a depth buffer of its own, 2: with one that can be read
  const o = { t: gl.createTexture(), f: gl.createFramebuffer(), w, h, all: [] }; gl.bindTexture(gl.TEXTURE_2D, o.t);
  gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, gl.RGBA16F, w, h); tkFilter(gl, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, gl.LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0);
  if (depth === 1) { o.rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, o.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, o.rb); }
  if (depth === 2) { o.d = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o.d); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h); tkFilter(gl, gl.NEAREST, gl.NEAREST); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, o.d, 0); }
  return o;
}
function tkFree(gl, o) { if (!o) return; if (o.t) gl.deleteTexture(o.t); if (o.d) gl.deleteTexture(o.d); if (o.f) gl.deleteFramebuffer(o.f); for (const r of [o.rb, o.c]) if (r) gl.deleteRenderbuffer(r); }
function tkSize(gl, w, h) { // the pictures a frame goes through, made again when the size changes
  if (TK.size === w + 'x' + h) return; TK.cv.width = w; TK.cv.height = h; if (TK.fb) { const F0 = TK.fb; for (const o of [F0.ref, F0.ms, F0.a, F0.b, ...F0.bl]) tkFree(gl, o); }
  const ms = { f: gl.createFramebuffer(), c: gl.createRenderbuffer(), rb: gl.createRenderbuffer() }; gl.bindFramebuffer(gl.FRAMEBUFFER, ms.f);
  for (const [r, fmt, at] of [[ms.c, gl.RGBA16F, gl.COLOR_ATTACHMENT0], [ms.rb, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, TK.msaa, fmt, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); }
  const bl = []; for (let i = 0, a = w, b = h; i < 7; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); bl.push(tkTex(gl, a, b)); }
  TK.fb = { ms, a: tkTex(gl, w, h, false, 2), b: tkTex(gl, w, h, true), ref: tkTex(gl, Math.max(2, w >> 1), Math.max(2, h >> 1), true, 1), bl }; TK.size = w + 'x' + h;
}
function tkUse(gl, name, U) { // a program and its settings by name: numbers, lists, matrices, and pictures as [unit, texture]
  const o = TK.p[name]; gl.useProgram(o.p);
  for (const k in U) { const at = o.u[k]; if (!at) continue; const v = U[k], [l, ty] = at;
    if (ty === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + v[0]); gl.bindTexture(gl.TEXTURE_2D, v[1]); gl.uniform1i(l, v[0]); } else if (ty === gl.INT) gl.uniform1i(l, v); else if (typeof v === 'number') gl.uniform1f(l, v);
    else if (ty === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l, false, v); else gl[`uniform${ty === gl.FLOAT_VEC2 ? 2 : ty === gl.FLOAT_VEC3 ? 3 : 4}fv`](l, v); }
}
// S: what tkScene (87-look-crystal.js) worked out for the moment: the camera, the tables, the light
function tkDraw(S, w, h) {
  const gl = TK.gl; tkSize(gl, w, h); gl.bindVertexArray(TK.vao); const FB = TK.fb, tri = (n, k = 0) => k ? gl.drawArraysInstanced(gl.TRIANGLES, 0, n, k) : gl.drawArrays(gl.TRIANGLES, 0, n);
  const to = (f, a, b) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, a, b); }, table = (t, a, b, d) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, a, b, gl.RGBA, gl.FLOAT, d); };
  table(TK.path, TKPN, 3, S.path); table(TK.rows, 9, TKRN, S.rows); if (S.wake) table(TK.wk, 128, 2, S.wake); if (S.fall) table(TK.fl, 9, TKFN, S.fall);
  gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
  const lit = { uSun: S.sun, uDay: S.day, uGlow: S.glow, uTime: S.time, uLy: S.lyre, uMoon: S.moon, uTurn: S.turn }, now = S.day * 4 + S.glow + S.sun[1] * 9 + Math.floor(S.time * 2) * 0.02; if (Math.abs(now - TK.day) > 0.01) { TK.day = now; to(TK.env.f, 512, 512); tkUse(gl, 'env', lit); tri(3); gl.bindTexture(gl.TEXTURE_2D, TK.env.t); gl.generateMipmap(gl.TEXTURE_2D); }
  const all = v => ({ ...lit, uEye: v.eye, uVP: v.vp, uInv: v.inv, uClip: v.clip, uEnv: [1, TK.env.t], uPath: [2, TK.path], uP0: S.p0, uRows: [3, TK.rows], uK0: S.k0, uFog: S.fog, uKeyDir: S.sun, uKeyCol: S.key, uPx: S.px / h * 0.8 * (v.up || 1), uTeeth: S.teeth, uLow: S.low, uTime: S.time, uIor: 1.45 });
  const world = (v, mir) => { const A0 = all(v); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(mir ? gl.CW : gl.CCW);
    if (S.show.teeth) { tkUse(gl, mir ? 'toothR' : 'tooth', A0); tri(S.day < 1 && !S.anyOpen ? 54 : 72, 2 * TKB * (mir ? S.rowsR : TKRN)); }
    const wl = mir ? 'wallR' : 'wall'; tkUse(gl, wl, { ...A0, uIor: 1.5, uC0: S.c0[0], uCs: S.c0[1], uWall: [0, S.walls] }); if (S.walls) tri(54, 24 * S.walls); if (S.isles) { tkUse(gl, wl, { uC0: S.c1[0], uCs: S.c1[1], uWall: [1, S.isles] }); tri(54, 6 * S.isles); }
    if (S.isles) { tkUse(gl, wl, { uC0: S.c3[0], uCs: S.c3[1], uWall: [2, 3] }); tri(54, 70 * 3); } if (S.gates) { tkUse(gl, wl, { uGt: S.gt, uWall: [3, 0] }); tri(72, 64 * S.gates); }
    if (mir && S.hero) { tkUse(gl, 'heroR', { ...A0, uIor: 1.52, ...S.hero }); tri(72, 3); } gl.disable(gl.CULL_FACE); };
  const sky = v => { gl.depthFunc(gl.LEQUAL); gl.depthMask(false); tkUse(gl, 'sky', { ...lit, uEye: v.eye, uInv: v.inv, uAng: S.px / h * (v.up || 1) }); tri(3); gl.depthMask(true); };
  // the mirror image
  const M = S.mir, V = S.view; to(FB.ref.f, FB.ref.w, FB.ref.h); gl.clear(gl.DEPTH_BUFFER_BIT); world(M, true); sky(M); gl.disable(gl.DEPTH_TEST); gl.bindTexture(gl.TEXTURE_2D, FB.ref.t); gl.generateMipmap(gl.TEXTURE_2D);
  // the world
  to(FB.ms.f, w, h); gl.clear(gl.DEPTH_BUFFER_BIT); world(V, false); const fl = { ...all(V), uRef: [4, FB.ref.t], uRes: [w, h], uLev: S.lev, uMet: S.show.meters ? 1 : 0 };
  tkUse(gl, 'floor', { ...fl, uKind: 1 }); tri(6 * 170); tkUse(gl, 'floor', { uKind: 0 }); tri(3); sky(V);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); const strip = (n, k) => gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, n, k);
  if (S.show.bars) { tkUse(gl, 'bar', all(V)); strip(4, TKRN); }  tkUse(gl, 'dust', { ...all(V), uC0: S.c2[0], uCs: S.c2[1] }); strip(4, 12 * 20); gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
  const settle = bits => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, FB.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, FB.a.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, bits, gl.NEAREST); };
  settle(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  to(FB.b.f, w, h); tkUse(gl, 'blur', { tC: [0, FB.a.t], tD: [5, FB.a.d], uInv: V.inv, uPrev: S.prev, uMB: S.blur }); tri(3); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, FB.b.t); gl.generateMipmap(gl.TEXTURE_2D);
  // over the blur: what flies with the camera
  to(FB.ms.f, w, h); tkUse(gl, 'copy', { t: [0, FB.b.t] }); tri(3); gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND); gl.depthMask(false); if (S.fall) { tkUse(gl, 'fall', { ...all(V), uRows: [3, TK.fl], uFa: S.fa }); strip(4, 2 * TKB * TKFN); } if (S.wake) { tkUse(gl, 'wake', { ...all(V), uWk: [6, TK.wk] }); strip(256, 2); } gl.disable(gl.BLEND); gl.depthMask(true);
  if (S.flock) { gl.enable(gl.CULL_FACE); gl.frontFace(gl.CCW); tkUse(gl, 'bird', { ...all(V), uIor: 1.5, uFl: S.flock, uFo: S.fo }); tri(72, 15 * 5); gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND); gl.depthMask(false); tkUse(gl, 'thread', { ...all(V), uFl: S.flock, uFo: S.fo }); strip(14, 10); gl.disable(gl.BLEND); gl.depthMask(true); }
  if (S.hero) { gl.enable(gl.CULL_FACE); gl.frontFace(gl.CCW); tkUse(gl, 'hero', { ...all(V), uIor: 1.52, ...S.hero, uScene: [0, FB.b.t], uReach: [.75, 26], uVPs: V.vp }); tri(72, 3); gl.disable(gl.CULL_FACE); }
  gl.disable(gl.DEPTH_TEST); settle(gl.COLOR_BUFFER_BIT);
  // the glow round what is bright, then the picture's tone
  let a = FB.a; FB.bl.forEach((b, i) => { to(b.f, b.w, b.h); tkUse(gl, 'down', { t: [0, a.t], px: [1 / a.w, 1 / a.h], thr: i ? 0 : S.thr }); tri(3); a = b; });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = FB.bl.length - 1; i > 0; i--) { const f = FB.bl[i], b = FB.bl[i - 1]; to(b.f, b.w, b.h); tkUse(gl, 'up', { t: [0, f.t], px: [1 / f.w, 1 / f.h], k: .82 }); tri(3); } gl.disable(gl.BLEND);
  to(null, w, h); tkUse(gl, 'post', { tC: [0, FB.a.t], tB: [5, FB.bl[0].t], uP: S.post }); tri(3);
}
