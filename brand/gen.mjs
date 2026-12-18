// Lyra's two logos, drawn from code (Reverie, 2026-12-18). Original SVG; the letters are strokes, so no font files.
//   星琴 star-lyre (Lyra's standard logo): the real constellation Lyra (天琴座) turned upright, its body a lyre with two
//     strings, Vega a four-point star on top; thin geometric capitals with a small star for the A's bar.
//   星星糖 star-candy (the cute logo): the constellation as candy dots on a soft round tile, Vega a big round star; a soft
//     rounded wordmark.
// The player draws the same marks in its own code (src/js/76-brand.js); test/brand.test.mjs checks that the stars sit in the
// same places in both. Run
//   node brand/gen.mjs           writes the SVG files in brand/star-lyre/ and brand/star-candy/
//   node brand/gen.mjs --check   only checks that the files are what this script makes (exit 1 if not)
// Licence: MIT, as the rest of this repository (see brand/README.md).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
const f = n => +n.toFixed(2);

// a four-point star: long vertical rays rL, short horizontal rS, waist w
function star4(cx, cy, rL, rS, w = rS * 0.22, rot = 0) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const pts = [[0, -rL], [w, -w], [rS, 0], [w, w], [0, rL], [-w, w], [-rS, 0], [-w, -w]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
  return 'M' + pts.map(p => p.map(f).join(',')).join('L') + 'Z';
}
// a five-point star (stroked round in the cute logo, to soften its tips)
function star5(cx, cy, R, r = R * 0.5, rot = -Math.PI / 2) {
  const p = []; for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5, rr = i % 2 ? r : R; p.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return 'M' + p.map(q => q.map(f).join(',')).join('L') + 'Z';
}

// the constellation's six stars (RA, Dec in degrees, J2000; then the magnitude), drawn as on a sky map (east to the left), turned
// so the lyre stands up: axis 'body' puts the middle of ζ-δ straight above the middle of β-γ (星琴), 'vega' puts Vega there (星星糖)
export const SKY = { vega: [279.235, 38.784, 0.03], eps: [281.084, 39.670, 4.7], zeta: [281.193, 37.605, 4.3], delta: [283.626, 36.899, 4.3], gamma: [284.736, 32.690, 3.25], beta: [282.520, 33.363, 3.5] };
export const LINES = [['vega', 'eps'], ['vega', 'zeta'], ['eps', 'zeta'], ['zeta', 'delta'], ['delta', 'gamma'], ['gamma', 'beta'], ['beta', 'zeta']];
export function lyraPts(cx, top, height, xsc = 1, axis = 'vega') {
  const P = {}; for (const k in SKY) { const [ra, de] = SKY[k]; P[k] = [-(ra - 281) * Math.cos(36 * Math.PI / 180), de]; }
  const mid = [(P.beta[0] + P.gamma[0]) / 2, (P.beta[1] + P.gamma[1]) / 2];
  const up = axis === 'body' ? [(P.zeta[0] + P.delta[0]) / 2, (P.zeta[1] + P.delta[1]) / 2] : P.vega, v = [up[0] - mid[0], up[1] - mid[1]];
  const th = Math.atan2(v[0], v[1]), c = Math.cos(th), s = Math.sin(th), Q = {};
  for (const k in P) { const x = P[k][0] - mid[0], y = P[k][1] - mid[1]; Q[k] = [x * c - y * s, x * s + y * c]; }
  const ys = Object.values(Q).map(q => q[1]), xs = Object.values(Q).map(q => q[0]), k = height / (Math.max(...ys) - Math.min(...ys));
  const xm = (Math.max(...xs) + Math.min(...xs)) / 2, ymax = Math.max(...ys), R = {};
  for (const key in Q) R[key] = [cx + (Q[key][0] - xm) * k * xsc, top + (ymax - Q[key][1]) * k];
  return R;
}
// where the stars sit in each mark's 256 x 256 box
export const STAR_LYRE_PTS = () => lyraPts(128, 44, 174, 1.35, 'body');
export const STAR_CANDY_PTS = () => lyraPts(128, 62, 142, 1.6, 'vega');
const lerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
const L = (a, b) => `M${f(a[0])},${f(a[1])}L${f(b[0])},${f(b[1])}`;

// the colours
export const PAL = {
  dark: { name: 'dark', bg: '#0A0F24', ink: '#E9EDF8', soft: '#8FA3D6', gold: '#F2D7A0', glow: '#F7E7C4' }, // 星琴 on the night sky
  light: { name: 'light', bg: '#F4F1EA', ink: '#151B36', soft: '#5E6E9E', gold: '#B5853A', glow: '#E8C98C' }, // 星琴 on paper (a star chart)
  day: { name: 'day', bg: '#FFF7FB', ink: '#3E4290', a: '#7CC8F8', b: '#B4A3FF', c: '#FF9CCB', cream: '#FFF1C9', sp: '#FFD36E' }, // 星星糖, day
  night: { name: 'night', bg: '#262A66', ink: '#FFF4FA', a: '#8FDCFF', b: '#C2B4FF', c: '#FFA6D2', cream: '#FFF4DC', sp: '#FFE08A' } }; // 星星糖, night

// ---------- the marks (in a 256 x 256 box); small: thicker lines and fewer details, for 16 to 48 px
export function starLyre(p, small = false) {
  const R = STAR_LYRE_PTS(), sw = small ? 9 : 4.5, top = [R.zeta, R.delta], bot = [R.beta, R.gamma];
  let s = `<g fill="none" stroke="${p.ink}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><path d="${LINES.map(([a, b]) => L(R[a], R[b])).join('')}"/></g>`;
  if (!small) s += `<g stroke="${p.soft}" stroke-width="${f(sw * 0.55)}" stroke-linecap="round"><path d="${[1 / 3, 2 / 3].map(u => L(lerp(top[0], top[1], u), lerp(bot[0], bot[1], u))).join('')}"/></g>`;
  s += `<g fill="${p.ink}">`;
  for (const k of ['eps', 'zeta', 'delta', 'gamma', 'beta']) s += `<circle cx="${f(R[k][0])}" cy="${f(R[k][1])}" r="${f(small ? 13 - SKY[k][2] * 1.4 : 9 - SKY[k][2])}"/>`;
  s += `</g><circle cx="${f(R.vega[0])}" cy="${f(R.vega[1])}" r="26" fill="${p.glow}" opacity="0.22"/>`;
  s += `<path d="${star4(R.vega[0], R.vega[1], small ? 34 : 40, small ? 18 : 20, small ? 7 : 5)}" fill="${p.gold}"/>`;
  return s;
}
export function starCandy(p, small = false) {
  const R = STAR_CANDY_PTS(), id = 'lyra-candy-' + p.name + (small ? '-s' : '');
  let s = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.a}"/><stop offset="1" stop-color="${p.b}"/></linearGradient></defs>`;
  s += `<rect x="12" y="12" width="232" height="232" rx="72" fill="url(#${id})"/>`;
  s += `<path d="${LINES.map(([a, b]) => L(R[a], R[b])).join('')}" fill="none" stroke="#FFFFFF" stroke-width="${small ? 9 : 6}" stroke-linecap="round"${small ? '' : ' stroke-dasharray="0.1 13"'} opacity="0.95"/>`;
  const cols = [p.c, '#FFFFFF', p.cream, '#FFFFFF', p.c];
  ['eps', 'zeta', 'delta', 'gamma', 'beta'].forEach((k, i) => { s += `<circle cx="${f(R[k][0])}" cy="${f(R[k][1])}" r="${small ? 15 : 12}" fill="${cols[i]}"${small ? '' : ' stroke="#FFFFFF" stroke-width="4"'}/>`; });
  s += `<path d="${star5(R.vega[0], R.vega[1], 27, 13)}" fill="${p.sp}" stroke="${p.sp}" stroke-width="10" stroke-linejoin="round"/>`;
  if (!small) s += `<path d="${star4(64, 196, 12, 12, 3)}" fill="#FFFFFF"/><path d="${star4(200, 72, 9, 9, 2.5)}" fill="#FFFFFF" opacity="0.8"/>`;
  return s;
}

// ---------- the wordmarks (cap height 100, from y 0 to 100; returns [svg inner, width, box])
export function wordLyre(p) { // thin geometric capitals, spaced wide; a small star (Vega) is the A's bar
  const sw = 6.5, gap = 40; let x = 0, s = `<g fill="none" stroke="${p.ink}" stroke-width="${sw}" stroke-linecap="square" stroke-linejoin="miter">`;
  s += `<path d="M${x},0 V100 H${x + 60}"/>`; x += 60 + gap;
  s += `<path d="M${x},0 L${x + 35},52 L${x + 70},0 M${x + 35},52 V100"/>`; x += 70 + gap;
  s += `<path d="M${x},100 V0 H${x + 36} A25,25 0 0 1 ${x + 36},50 H${x} M${x + 30},50 L${x + 64},100"/>`; x += 64 + gap;
  s += `<path d="M${x},100 L${x + 37},0 L${x + 74},100"/></g><path d="${star4(x + 37, 68, 15, 9, 2.4)}" fill="${p.gold}"/>`; x += 74;
  return [s, x, [-6, -6, x + 12, 112]];
}
export function wordCandy(p) { // one thick round stroke in the candy colours, a soft star after it
  const sw = 17, id = 'lyra-candy-word-' + p.name; let x = 8;
  let s = `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="300" y2="0"><stop offset="0" stop-color="${p.a}"/><stop offset="0.5" stop-color="${p.b}"/><stop offset="1" stop-color="${p.c}"/></linearGradient></defs>`;
  s += `<g fill="none" stroke="url(#${id})" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">`;
  s += `<path d="M${x},6 V98 H${x + 50}"/>`; x += 50 + 30;
  s += `<path d="M${x},40 L${x + 28},92 M${x + 58},40 L${x + 22},128"/>`; x += 58 + 26;
  s += `<path d="M${x},40 V98 M${x},66 C${x + 4},48 ${x + 20},40 ${x + 38},42"/>`; x += 38 + 24;
  s += `<path d="M${x + 58},44 V98 M${x + 58},70 C${x + 58},52 ${x + 46},40 ${x + 30},40 C${x + 12},40 ${x},54 ${x},70 C${x},86 ${x + 12},99 ${x + 30},99 C${x + 46},99 ${x + 58},88 ${x + 58},70"/>`; x += 58;
  s += `</g><path d="${star5(x + 22, 10, 16, 8)}" fill="${p.sp}" stroke="${p.sp}" stroke-width="7" stroke-linejoin="round"/>`;
  return [s, x + 40, [-4, -14, x + 48, 152]];
}

function svg(box, inner, bg, title) {
  const [x, y, w, h] = box.map(f);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${title}"><title>${title}</title>` +
    (bg ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${bg}"/>` : '') + inner + '</svg>\n';
}
function lockup(mark, word, p, bg) { // the mark left, the wordmark right
  const [inner, w] = word(p), sc = 0.62, H = 220, mx = 40, gap = 36, ms = 200;
  const ww = w * sc, Wd = mx + ms + gap + ww + mx, wy = (H - 100 * sc) / 2 - (word === wordCandy ? 4 : 0);
  return svg([0, 0, Wd, H], `<g transform="translate(${mx},${(H - ms) / 2}) scale(${f(ms / 256)})">${mark(p)}</g><g transform="translate(${f(mx + ms + gap)},${f(wy)}) scale(${sc})">${inner}</g>`, bg ? p.bg : null, 'Lyra');
}

// every file this script makes: { 'star-lyre/icon-dark.svg': '<svg …', … }
export function files() {
  const out = {}, put = (n, s) => { out[n] = s; };
  for (const p of [PAL.dark, PAL.light]) { // 星琴: dark = light lines on the night sky, light = dark lines on paper
    const on = 'on-' + p.name;
    put(`star-lyre/icon-${p.name}.svg`, svg([0, 0, 256, 256], starLyre(p), p.bg, 'Lyra'));
    put(`star-lyre/icon-${p.name}-small.svg`, svg([0, 0, 256, 256], starLyre(p, true), p.bg, 'Lyra'));
    put(`star-lyre/mark-${on}.svg`, svg([0, 0, 256, 256], starLyre(p), null, 'Lyra'));
    put(`star-lyre/mark-${on}-small.svg`, svg([0, 0, 256, 256], starLyre(p, true), null, 'Lyra'));
    const [w, , box] = wordLyre(p); put(`star-lyre/wordmark-${on}.svg`, svg(box, w, null, 'Lyra'));
    put(`star-lyre/lockup-${p.name}.svg`, lockup(starLyre, wordLyre, p, true));
    put(`star-lyre/lockup-${on}.svg`, lockup(starLyre, wordLyre, p, false));
  }
  for (const p of [PAL.day, PAL.night]) { // 星星糖: the tile is its own background
    const on = p.name === 'day' ? 'on-light' : 'on-dark';
    put(`star-candy/icon-${p.name}.svg`, svg([0, 0, 256, 256], starCandy(p), null, 'Lyra'));
    put(`star-candy/icon-${p.name}-small.svg`, svg([0, 0, 256, 256], starCandy(p, true), null, 'Lyra'));
    const [w, , box] = wordCandy(p); put(`star-candy/wordmark-${on}.svg`, svg(box, w, null, 'Lyra'));
    put(`star-candy/lockup-${p.name}.svg`, lockup(starCandy, wordCandy, p, true));
    put(`star-candy/lockup-${on}.svg`, lockup(starCandy, wordCandy, p, false));
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const all = files(), check = process.argv.includes('--check'), bad = [];
  for (const [n, s] of Object.entries(all)) {
    const file = path.join(HERE, n);
    if (check) { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== s) bad.push(n); }
    else { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, s); }
  }
  if (check) { console.log(bad.length ? 'brand/ differs from brand/gen.mjs: run node brand/gen.mjs (' + bad.join(', ') + ')' : 'brand/ is up to date'); process.exit(bad.length ? 1 : 0); }
  console.log(Object.keys(all).length + ' files in brand/');
}
