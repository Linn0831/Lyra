// The player page's own scripts, run in a Node vm with stand-ins for the DOM and the canvas (as test/player.test.mjs does),
// with a generated five-second song loaded. No browser. Pictures come out as small fake data: URLs that name their size.
import fs from 'node:fs';
import vm from 'node:vm';

const PAGE = new URL('../../lyra.html', import.meta.url), scripts = new Map();
const compile = file => { if (!scripts.has(String(file))) { const html = fs.readFileSync(file, 'utf8');
  scripts.set(String(file), new vm.Script(Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g), m => m[1]).join('\n'), { filename: 'lyra.html' })); } return scripts.get(String(file)); };

export const SR = 48000;
export const pulse = new Float32Array(SR * 5);
for (let i = 0; i < pulse.length; i++) { const sec = i / SR, u = sec % 0.5; pulse[i] = 0.77 * Math.exp(-u * 35) * Math.sin(u * 2 * Math.PI * 65) + 0.17 * Math.sin(sec * 2 * Math.PI * 340) * Math.exp(-(sec % 0.25) * 14); }

export async function loadPage(query = '', file = PAGE, store = {}) { // file: another copy of the page (a comparison); store: what the browser kept from before ({ key: text })
  const script = compile(file);
  const draws = { n: 0 };
  function tag(name) {
    const o = { name, hidden: true, style: { setProperty() {} }, dataset: {}, classList: { add() {}, toggle() {}, remove() {} }, textContent: '',
      addEventListener() {}, setAttribute() {}, removeAttribute() {}, getBoundingClientRect() { return { width: 1000, height: 56, left: 0 }; },
      appendChild() {}, replaceChildren() {}, querySelectorAll() { return []; }, click() {}, remove() {}, blur() {}, focus() {} };
    Object.defineProperty(o, 'innerHTML', { set(v) { this.html = v; }, get() { return this.html; } });
    return o;
  }
  function surface(name) {
    const cv = tag(name), target = { canvas: cv, filter: 'none', globalAlpha: 1, globalCompositeOperation: 'source-over' }, stack = [];
    const any = () => new Proxy(function () {}, { get: (o, k) => k === Symbol.toPrimitive ? () => 0 : any(), apply: () => any() });
    const g = new Proxy(target, {
      set(o, k, v) { o[k] = v; return true; },
      get(o, k) {
        if (k in o) return o[k];
        return (...a) => {
          draws.n++;
          if (k === 'save') stack.push({ ...o });
          else if (k === 'restore') { for (const p of Object.keys(o)) delete o[p]; Object.assign(o, stack.pop()); }
          else if (k === 'createImageData') return { width: a[0], height: a[1], data: new Uint8ClampedArray(a[0] * a[1] * 4) };
          else if (k === 'createPattern' || k.endsWith('Gradient')) return { addColorStop() {} };
          else if (k === 'measureText') return { width: String(a[0]).length * 10 };
          else if (k === 'getImageData') return { width: a[2], height: a[3], data: new Uint8ClampedArray(a[2] * a[3] * 4) };
        };
      },
    });
    cv.getContext = () => g; cv.width = 2560; cv.height = 1440;
    cv.toDataURL = (type = 'image/png') => `data:${type};base64,` + Buffer.from(`${type} ${cv.width}x${cv.height} #${draws.n}`).toString('base64');
    cv.toBlob = (cb, type = 'image/png') => cb(new Blob([`${type} ${cv.width}x${cv.height}`], { type }));
    return cv;
  }
  const els = new Map();
  const doc = { ...tag('document'), body: tag('body'), documentElement: tag('html'), createElement: n => n === 'canvas' ? surface(n) : tag(n),
    getElementById(n) { if (!els.has(n)) els.set(n, ['c', 'seek', 'cropC'].includes(n) ? surface(n) : tag(n)); return els.get(n); } };
  const world = { document: doc, innerWidth: 2560, innerHeight: 1440, devicePixelRatio: 1, console, URL, URLSearchParams, TextEncoder, TextDecoder, Blob, DOMException,
    FileReader: class { readAsDataURL(b) { b.arrayBuffer().then(x => { this.result = `data:${b.type || 'application/octet-stream'};base64,` + Buffer.from(x).toString('base64'); this.onload(); }, e => { this.error = e; this.onerror(); }); } },
    navigator: { language: 'en' }, location: { search: '?shot=1&hud=0&lang=en&' + query, protocol: 'http:' },
    matchMedia: () => ({ matches: false }), localStorage: (m => ({ getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } }))(new Map(Object.entries(store))), // (a fresh browser's store for each page)
    addEventListener() {}, setInterval() {}, clearInterval() {}, setTimeout: (f, ms) => setTimeout(f, Math.min(ms || 0, 5)), clearTimeout, performance: { now: () => performance.now() },
    requestAnimationFrame() { throw Error('unexpected animation'); },
    atob: s => Buffer.from(String(s), 'base64').toString('latin1'), btoa: s => Buffer.from(String(s), 'latin1').toString('base64'),
    Path2D: class { constructor() { return new Proxy({}, { get: () => () => {} }); } }, DOMMatrix: class { constructor() { return new Proxy({}, { get: () => () => {} }); } },
    Image: class { constructor() { throw Error('unexpected image'); } },
    sound: { getChannelData: () => pulse, sampleRate: SR, numberOfChannels: 1, duration: pulse.length / SR },
  };
  world.window = world;
  const realm = vm.createContext(world), run = src => vm.runInContext(src, realm);
  run('TextEncoder = (TE => class { encode(s) { return new Uint8Array(new TE().encode(s)); } })(TextEncoder);'); // (bytes of the page's own realm)
  await script.runInContext(realm);
  return { world, run, draws, els, doc,
    withSong(name = 'test-song.wav') { run(`song = analyse(sound); song.name = ${JSON.stringify(name)};`); return this; } };
}
