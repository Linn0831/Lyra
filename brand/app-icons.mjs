// The installed player's icons (../lyra.webmanifest), as PNG files: 星琴 (star-lyre) on the night sky, read from the same SVG that gen.mjs makes,
// so the mark is in one place only. No drawing library: each shape's distance to the pixel's middle gives a smooth edge.
//   app/icon-N.png      the mark on a tile with round corners, nothing outside it; up to 48 px the small mark (thicker lines, no strings)
//   app/maskable-N.png  the whole square filled, the mark inside the circle that every system's own mask leaves (80% across)
//   node brand/app-icons.mjs           writes them
//   node brand/app-icons.mjs --check   only checks that they are what this script makes (exit 1 if not)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { files, HERE } from './gen.mjs';

const TILE = 56, SAFE = 0.74; // the tile's corner radius (of 256); the maskable mark's size (its farthest point then sits 0.4 of the side from the middle)
export const ICONS = [...[32, 48, 96, 192, 256, 512].map(n => ({ name: `icon-${n}.png`, n, small: n <= 48 })), ...[192, 512].map(n => ({ name: `maskable-${n}.png`, n, mask: true }))];

const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export function shapes(svg) { // the marks' SVG, only what gen.mjs writes in them: a background, stroked lines, circles, one filled star -> what to draw, in order
  const out = [], attr = (t, k) => (new RegExp(` ${k}="([^"]*)"`).exec(t) || [])[1]; let g = '';
  for (const [t, name] of svg.matchAll(/<(\/?\w+)[^>]*>/g)) {
    const at = k => attr(t, k) ?? attr(g, k);
    if (name === 'g') g = t; else if (name === '/g') g = '';
    else if (name === 'circle') { const c = { fill: rgb(at('fill')), a: +(at('opacity') ?? 1), circles: [['cx', 'cy', 'r'].map(k => +attr(t, k))] }, last = out[out.length - 1]; if (g && last && last.g === g) last.circles.push(c.circles[0]); else out.push({ ...c, g }); }
    else if (name === 'path') { const subs = attr(t, 'd').split('M').filter(Boolean).map(s => s.replace('Z', '').split('L').map(p => p.split(',').map(Number)));
      if (at('stroke')) out.push({ fill: rgb(at('stroke')), a: 1, w: +at('stroke-width') / 2, lines: subs.flatMap(s => s.slice(1).map((p, i) => [s[i], p])) }); else out.push({ fill: rgb(at('fill')), a: 1, poly: subs[0] }); }
    else if (!['svg', 'title', '/title', '/svg', 'rect'].includes(name)) throw new Error('app-icons: cannot draw <' + name + '>');
  }
  return out;
}
const toLine = (x, y, [a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), ex = x - a[0] - u * dx, ey = y - a[1] - u * dy; return Math.sqrt(ex * ex + ey * ey); };
function dist(s, x, y) { // how far (x, y) is outside a shape (negative: inside), in the mark's 256 units
  if (s.lines) return Math.min(...s.lines.map(l => toLine(x, y, l))) - s.w;
  if (s.circles) return Math.min(...s.circles.map(([cx, cy, r]) => Math.sqrt((x - cx) ** 2 + (y - cy) ** 2) - r));
  let d = Infinity, inside = false;
  s.poly.forEach((a, i) => { const b = s.poly[(i + 1) % s.poly.length]; d = Math.min(d, toLine(x, y, [a, b])); if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside; });
  return inside ? -d : d;
}
export function pixels({ n, small, mask }) { // an icon's RGBA, n x n
  const svg = files()[`star-lyre/icon-dark${small ? '-small' : ''}.svg`], list = shapes(svg), bg = rgb(/<rect[^>]* fill="(#\w+)"/.exec(svg)[1]), px = Buffer.alloc(n * n * 4), k = n / 256, z = mask ? SAFE : 1;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const X = (i + 0.5) / k, Y = (j + 0.5) / k, x = 128 + (X - 128) / z, y = 128 + (Y - 128) / z, c = [...bg], o = (j * n + i) * 4;
    for (const s of list) { const a = Math.max(0, Math.min(1, 0.5 - dist(s, x, y) * z * k)) * s.a; if (a) for (let q = 0; q < 3; q++) c[q] += (s.fill[q] - c[q]) * a; }
    const ex = Math.max(0, Math.abs(X - 128) - 128 + TILE), ey = Math.max(0, Math.abs(Y - 128) - 128 + TILE), corner = mask ? 1 : Math.max(0, Math.min(1, 0.5 - (Math.sqrt(ex * ex + ey * ey) - TILE) * k));
    for (let q = 0; q < 3; q++) px[o + q] = corner ? Math.round(c[q]) : 0; px[o + 3] = Math.round(corner * 255);
  }
  return px;
}

const CRC = Array.from({ length: 256 }, (_, i) => { for (let j = 0; j < 8; j++) i = i & 1 ? 0xEDB88320 ^ (i >>> 1) : i >>> 1; return i >>> 0; });
const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type, 'latin1'), data]), len = Buffer.alloc(4), crc = Buffer.alloc(4); len.writeUInt32BE(data.length); let c = 0xFFFFFFFF; for (const v of b) c = CRC[(c ^ v) & 255] ^ (c >>> 8); crc.writeUInt32BE((c ^ 0xFFFFFFFF) >>> 0); return Buffer.concat([len, b, crc]); };
export function png(n, px) { // RGBA -> a PNG file (every row stored as its difference from the row above)
  const head = Buffer.alloc(13), raw = Buffer.alloc((n * 4 + 1) * n), w = n * 4; head.writeUInt32BE(n, 0); head.writeUInt32BE(n, 4); head[8] = 8; head[9] = 6;
  for (let y = 0; y < n; y++) { raw[y * (w + 1)] = 2; for (let x = 0; x < w; x++) raw[y * (w + 1) + 1 + x] = px[y * w + x] - (y ? px[(y - 1) * w + x] : 0); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
export function unpng(b) { // a PNG that png() wrote -> { n, px } (to compare the pixels: the packed bytes may differ from one Node to the next)
  let at = 8, n = 0; const parts = [];
  while (at < b.length) { const len = b.readUInt32BE(at), type = b.toString('latin1', at + 4, at + 8), d = b.subarray(at + 8, at + 8 + len); at += 12 + len; if (type === 'IHDR') { n = d.readUInt32BE(0); if (d.readUInt32BE(4) !== n || d[8] !== 8 || d[9] !== 6) throw new Error('not a square RGBA picture'); } else if (type === 'IDAT') parts.push(d); }
  const raw = zlib.inflateSync(Buffer.concat(parts)), w = n * 4, px = Buffer.alloc(w * n);
  for (let y = 0; y < n; y++) { if (raw[y * (w + 1)] !== 2) throw new Error('not written by app-icons.mjs'); for (let x = 0; x < w; x++) px[y * w + x] = raw[y * (w + 1) + 1 + x] + (y ? px[(y - 1) * w + x] : 0); }
  return { n, px };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = path.join(HERE, 'app'), check = process.argv.includes('--check'), bad = []; if (!check) fs.mkdirSync(dir, { recursive: true });
  for (const i of ICONS) { const px = pixels(i), file = path.join(dir, i.name);
    if (!check) fs.writeFileSync(file, png(i.n, px)); else if (!fs.existsSync(file) || !same(unpng(fs.readFileSync(file)).px, px)) bad.push(i.name); }
  console.log(bad.length ? 'not up to date: ' + bad.join(', ') + ': run node brand/app-icons.mjs' : `brand/app: ${ICONS.length} icons ${check ? 'up to date' : 'written'}`); process.exit(bad.length ? 1 : 0);
}
export function same(a, b) { return a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= 1); } // (a rounding apart, no more)
