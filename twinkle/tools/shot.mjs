// Pictures of the page's drawing without a browser: the same script on @napi-rs/canvas (Skia, what Chrome draws with), its 3D layer on Mesa (gl.mjs).
//   node shot.mjs TWINKLE.html SONG.wav OUT.png W H TIME|idle ...more OUT W H TIME     TOOLS=<node_modules with @napi-rs/canvas>; SONG: 16-bit stereo, or - with idle only; python3 with moderngl, xvfb-run
import fs from 'fs'; import { createRequire } from 'module'; import path from 'path'; import { fileURLToPath } from 'url'; import { recorder, WebGL2RenderingContext } from './gl.mjs';
const { createCanvas, Path2D, GlobalFonts, loadImage } = createRequire(import.meta.url)(path.join(process.env.TOOLS || '.', '@napi-rs/canvas'));
GlobalFonts.registerFromPath(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'rounded.woff2'), 'M PLUS Rounded 1c');
export function load(html) { // the page's picture without its page: { Sky, canvas, rec, cv3 }
  const page = fs.readFileSync(html, 'utf8'), js = page.slice(page.indexOf('<script>') + 8, page.indexOf('</script>')), canvas = createCanvas(16, 16), rec = recorder(), it = { canvas, rec, cv3: null, map: JSON.parse(/id="map">(.*?)<\/script>/s.exec(page)[1]) };
  const make = () => { const c = createCanvas(1, 1), two = c.getContext.bind(c); c.getContext = k => { if (k !== 'webgl2') return two('2d'); it.cv3 = c; return rec.gl; }; return c; };
  Object.assign(globalThis, { Path2D, WebGL2RenderingContext, matchMedia: () => ({ matches: false, addEventListener() {} }), document: { createElement: make, getElementById: () => canvas } });
  it.Sky = new Function(js + ';return Sky')(); return it;
}
export function wav(file) { const b = fs.readFileSync(file), d = new Int16Array(b.buffer.slice(b.byteOffset + 44)), n = d.length >> 1, ch = [new Float32Array(n), new Float32Array(n)]; for (let i = 0; i < n; i++) { ch[0][i] = d[2 * i] / 32768; ch[1][i] = d[2 * i + 1] / 32768; } return { getChannelData: c => ch[c], numberOfChannels: 2, sampleRate: 44100, duration: n / 44100, length: n }; }
export async function shoot(it, w, h, t, clock = t === null ? 26 : t + 20) { // drawn twice: once for the 3D layer's calls, once more with its picture in place
  it.Sky.view(w, h, w); it.Sky.draw(t, clock); if (it.cv3) { const im = await loadImage(it.rec.png()), g = it.cv3.getContext('2d'); g.clearRect(0, 0, it.cv3.width, it.cv3.height); g.drawImage(im, 0, 0); it.Sky.draw(t, clock); } return it.canvas.toBuffer('image/png');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const [html, file, ...a] = process.argv.slice(2), it = load(html), none = file === '-'; it.Sky.use(!none && a.some((x, i) => i % 4 === 3 && x !== 'idle') ? await it.Sky.hear(wav(file), it.map && it.map.bpm ? { bpm: it.map.bpm } : null) : null, it.map ? it.map.name : none ? '' : path.basename(file, '.wav'));
  for (let i = 0; i + 3 < a.length; i += 4) fs.writeFileSync(a[i], await shoot(it, +a[i + 1], +a[i + 2], a[i + 3] === 'idle' ? null : +a[i + 3])); process.exit(); }
