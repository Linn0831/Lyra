// Pictures of the page's drawing without a browser: the same scene.js and show.js on @napi-rs/canvas (Skia, what Chrome draws with).
//   node shot.mjs OUT.png W H TIME [poster] [still]     TIME in seconds of the song; needs song.json and twinkle.wav beside the current folder, CANVAS=<path of @napi-rs/canvas>
import fs from 'fs'; import { createRequire } from 'module'; import path from 'path'; import { fileURLToPath } from 'url';
const { createCanvas } = createRequire(import.meta.url)(process.env.CANVAS || '@napi-rs/canvas'), dir = path.dirname(fileURLToPath(import.meta.url)) + '/../src/';
globalThis.document = { createElement: () => createCanvas(1, 1) };
const api = new Function(fs.readFileSync(dir + 'scene.js', 'utf8') + fs.readFileSync(dir + 'show.js', 'utf8') + ';return { drawScene, Show, finish, bandsOf, listen, title, card, clamp, smooth }')();
export const { drawScene, Show, finish, bandsOf, listen, title, card, clamp, smooth } = api;
const wav = fs.existsSync('twinkle.wav') ? fs.readFileSync('twinkle.wav') : null, pcm = wav && new Int16Array(wav.buffer, wav.byteOffset + 44, (wav.length - 44) >> 1);
export function dbAt(t, N = 2048) { // what an AnalyserNode would give (a Blackman window, decibels a bin)
  const re = new Float64Array(N), im = new Float64Array(N), s0 = Math.floor(t * 44100) - N; for (let i = 0; i < N; i++) { const j = (s0 + i) * 2; if (j < 0 || j + 1 >= pcm.length) continue; const w = 0.42 - 0.5 * Math.cos(2 * Math.PI * i / N) + 0.08 * Math.cos(4 * Math.PI * i / N); re[i] = (pcm[j] + pcm[j + 1]) / 65536 * w; }
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; } }
  for (let l = 2; l <= N; l <<= 1) { const a = -2 * Math.PI / l; for (let i = 0; i < N; i += l) for (let k = 0; k < l / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), p = i + k, q = p + l / 2, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } }
  return Float32Array.from({ length: N / 2 }, (_, i) => 20 * Math.log10(Math.hypot(re[i], im[i]) / N + 1e-9));
}
export const specAt = t => { const out = new Float32Array(32); for (let i = 24; i >= 0; i--) bandsOf(dbAt(t - i / 60), 44100, out); return out; };
export const theSong = () => new Show(finish(JSON.parse(fs.readFileSync('song.json', 'utf8'))));
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [out, W, H, t, poster = 0, still = 0] = process.argv.slice(2), show = theSong(), c = createCanvas(+W, +H), g = c.getContext('2d'), wide = W / H > 1.15, t0 = Date.now();
  const S = show.state(+t, { spec: +poster === 1 ? Float32Array.from({ length: 32 }, (_, i) => 0.18 + 0.12 * Math.sin(i * 0.9)) : specAt(+t), poster: +poster, clock: +t + 20, still: !!+still, wide, aspect: W / H });
  if (out.includes('card')) { g.scale(+W / 400, +W / 400); card(g, 400, 400 * H / W, +t, false); } else { drawScene(g, +W, +H, S); if (+poster > 0.5) title(g, +W, +H, 1, +t, false, out.includes('greet') ? 1 : 0); }
  fs.writeFileSync(out, c.toBuffer('image/png')); console.log(out, Date.now() - t0, 'ms');
}
