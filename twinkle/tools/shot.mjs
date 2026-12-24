// Pictures of the page's drawing without a browser: the same script on @napi-rs/canvas (Skia, what Chrome draws with).
//   node shot.mjs TWINKLE.html OUT.png W H TIME [start|end|still|card]     TIME in seconds of the song; TOOLS=<node_modules with @napi-rs/canvas>; needs twinkle.wav in the current folder
import fs from 'fs'; import { createRequire } from 'module'; import path from 'path'; import { fileURLToPath } from 'url';
const { createCanvas, Path2D, GlobalFonts } = createRequire(import.meta.url)(path.join(process.env.TOOLS || '.', '@napi-rs/canvas'));
export function load(html, w, h) { // the page's script without its page: { Sky, Show, ..., canvas }
  const page = fs.readFileSync(html, 'utf8'), js = page.slice(page.indexOf('<script>') + 8, page.indexOf('</script>')), canvas = createCanvas(w, h);
  Object.assign(globalThis, { Path2D, matchMedia: () => ({ matches: false, addEventListener() {} }), document: { createElement: () => createCanvas(1, 1), getElementById: () => canvas } });
  const api = new Function(js + ';return { Sky, Show, finish, listen, card, smooth, clamp }')(), map = JSON.parse(/id="map">(.*?)<\/script>/s.exec(page)[1]); return { ...api, map, canvas };
}
GlobalFonts.registerFromPath(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'rounded.woff2'), 'M PLUS Rounded 1c');
export function wav(file) { const b = fs.readFileSync(file), d = new Int16Array(b.buffer.slice(b.byteOffset + 44)), n = d.length >> 1, ch = [new Float32Array(n), new Float32Array(n)]; for (let i = 0; i < n; i++) { ch[0][i] = d[2 * i] / 32768; ch[1][i] = d[2 * i + 1] / 32768; } return { getChannelData: c => ch[c], numberOfChannels: 2, sampleRate: 44100, duration: n / 44100, length: n }; }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [html, out, w, h, t, mode = ''] = process.argv.slice(2), { Sky, Show, finish, card, map, canvas } = load(html, +w, +h), T = +t;
  if (mode === 'card') { const c = createCanvas(860, 860), g = c.getContext('2d'); g.scale(2.15, 2.15); card(g, 400, 400, T, false); fs.writeFileSync(out, c.toBuffer('image/png')); process.exit(); }
  const show = new Show(finish(map)), poster = mode === 'start' || mode === 'end' ? 1 : 0; Sky.use(null, 'Twinkle, Twinkle → Jingle Bells'); let t0 = Date.now(); const s = await Sky.hear(wav('twinkle.wav'), { bpm: map.bpm, first: 0 }); console.log('heard in', Date.now() - t0, 'ms'); Sky.use(s, 'Twinkle, Twinkle → Jingle Bells');
  Sky.view(+w, +h, +w / (process.env.DPR || 1)); const go = () => Sky.draw(poster ? null : T, show.state(T, { poster, clock: T + 20, still: mode === 'still' }), { clock: T + 20, still: mode === 'still', sign: poster, merry: mode === 'end' });
  t0 = Date.now(); go(); const a = Date.now() - t0; t0 = Date.now(); for (let i = 0; i < 5; i++) go(); console.log('first', a, 'ms, then', (Date.now() - t0) / 5, 'ms'); fs.writeFileSync(out, canvas.toBuffer('image/png')); process.exit();
}
