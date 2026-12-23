// The player as an installed app: lyra.webmanifest, its icons (brand/app/), the service worker sw.js against a real local web server, and the
// page's side of it (src/js/90-app.js). No browser: the worker runs in Node with a stand-in for the browser's cache, the page part with
// stand-ins for the DOM. Installing, the window and a double-clicked file are the browser's and the system's own: not covered here.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from '../tools/build.mjs';
import { ICONS, pixels, png, same, unpng } from '../brand/app-icons.mjs';
import { loadPage } from '../mcp/test/page-harness.mjs';

const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), man = JSON.parse(read('lyra.webmanifest'));
const SITE = 'https://example.org/Lyra/', at = u => new URL(u, SITE + 'lyra.webmanifest').href;

test('the manifest: the player in its own window, and every address in it is a file here', () => {
  assert.equal(man.name, 'Lyra'); assert.equal(man.display, 'standalone');
  assert.equal(at(man.start_url), SITE + 'lyra.html'); assert.equal(at(man.scope), at(man.start_url)); // (the project page, the preview and the guides stay ordinary pages)
  assert.equal(man.id, undefined); // (then it is start_url's address; written out, it would be read from the site's root, not from this folder)
  for (const c of [man.theme_color, man.background_color]) assert.equal(c, /dark: \{ bg: '(#\w{6})'/.exec(read('src/js/02-core.js'))[1]);
  for (const i of man.icons) { const p = unpng(fs.readFileSync(path.join(ROOT, i.src))); assert.equal(i.sizes, `${p.n}x${p.n}`, i.src); assert.equal(i.type, 'image/png'); }
  assert.deepEqual(man.icons.map(i => path.basename(i.src)), ICONS.map(i => i.name));
  for (const n of [192, 512]) for (const purpose of ['any', 'maskable']) assert.ok(man.icons.some(i => i.sizes === `${n}x${n}` && i.purpose === purpose), `${n} ${purpose}`); // (what Chrome and Edge ask for)
  assert.ok(read('.gitignore').includes('!/brand/app/*.png')); // (pictures are kept out of the repository by default)
});

test('songs opened from the system: the manifest offers only songs the player takes, in one window', async () => {
  const [h, ...more] = man.file_handlers; assert.equal(more.length, 0); assert.equal(at(h.action), at(man.start_url)); assert.equal(man.launch_handler.client_mode[0], 'focus-existing');
  const p = await loadPage(), exts = Object.values(h.accept).flat(); assert.deepEqual(exts.slice().sort(), ['.flac', '.m4a', '.mp3', '.ogg', '.opus', '.wav']);
  for (const [type, list] of Object.entries(h.accept)) for (const e of list) { assert.match(type, /^audio\//); assert.equal(p.run(`isAudio({ type: '', name: 'song${e}' })`), true, e); }
});

test('brand/app: the icons are what brand/app-icons.mjs draws, and the maskable ones keep the mark inside the middle', () => {
  assert.deepEqual(fs.readdirSync(path.join(ROOT, 'brand/app')).sort(), ICONS.map(i => i.name).sort());
  for (const i of ICONS) {
    const px = pixels(i), f = unpng(fs.readFileSync(path.join(ROOT, 'brand/app', i.name))), a = (x, y) => px[(y * i.n + x) * 4 + 3];
    assert.equal(f.n, i.n); assert.ok(same(f.px, px), i.name + ': run node brand/app-icons.mjs'); assert.deepEqual(unpng(png(i.n, px)).px, px);
    assert.equal(a(0, 0), i.mask ? 255 : 0, i.name); assert.equal(a(i.n >> 1, i.n >> 1), 255, i.name);
    if (i.mask) for (let y = 0; y < i.n; y++) for (let x = 0; x < i.n; x++) if (Math.hypot(x + 0.5 - i.n / 2, y + 0.5 - i.n / 2) > i.n * 0.4) assert.deepEqual([...px.subarray((y * i.n + x) * 4, (y * i.n + x) * 4 + 3)], [10, 15, 36], `${i.name} ${x},${y}`);
  }
});

// ---------- sw.js ----------
async function site(t) { // a local web server whose lyra.html can be changed, broken or slowed, and a worker of it
  const S = { html: 'one', mode: 'ok', hits: [] };
  const srv = http.createServer((req, res) => { S.hits.push(req.url); const h = { 'Content-Type': 'text/html; charset=utf-8', Vary: 'Accept-Encoding' };
    if (S.mode === 'error') res.writeHead(503, h).end('error page'); else if (S.mode === 'gone') res.writeHead(404, h).end('not found'); else if (S.mode === 'moved') res.writeHead(302, { Location: '/elsewhere' }).end();
    else if (S.mode === 'slow') setTimeout(() => res.writeHead(200, h).end(S.html), 400); else if (S.mode === 'cut') { res.writeHead(200, { ...h, 'Content-Length': 100 }); res.write('half'); setTimeout(() => res.destroy(), 20); }
    else if (S.mode === 'json') res.writeHead(200, { 'Content-Type': 'application/json' }).end('{}'); else res.writeHead(200, h).end(S.html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); t.after(() => { srv.closeAllConnections(); srv.close(); });
  const base = `http://127.0.0.1:${srv.address().port}/Lyra/`, on = {}, box = new Map(); let net = true;
  const caches = { open: async name => { if (!box.has(name)) box.set(name, new Map()); const m = box.get(name); return {
    put: async (k, r) => { const body = await r.arrayBuffer(); m.set(k, () => new Response(body, { status: r.status, headers: r.headers })); }, match: async k => m.has(k) ? m.get(k)() : undefined }; } };
  const fetch_ = (r, o) => net ? fetch(typeof r === 'string' ? r : r.url, typeof r === 'string' ? o : { redirect: 'manual' }) : Promise.reject(new TypeError('Failed to fetch'));
  const world = { location: new URL('sw.js', base), addEventListener: (k, f) => { on[k] = f; }, skipWaiting() { S.skipped = true; } };
  vm.runInNewContext(read('sw.js'), { self: world, caches, fetch: fetch_, URL, Promise, setTimeout: (f, ms, ...a) => setTimeout(f, ms / 20, ...a) }); // (WAIT: 150 ms here)
  const fire = async (kind, extra = {}) => { const waits = []; let answer; on[kind]({ waitUntil: p => waits.push(p), respondWith: p => { answer = Promise.resolve(p); }, ...extra });
    const settled = Promise.allSettled(waits); if (kind !== 'fetch') { const [r] = await settled; if (r && r.status === 'rejected') throw r.reason; return null; } return { mine: !!answer, answer, settled }; };
  return { S, base, box, offline: v => { net = !v; }, install: () => fire('install'),
    ask: (u, o = {}) => fire('fetch', { request: { url: new URL(u, base).href, method: 'GET', mode: 'navigate', ...o } }),
    async open(u = 'lyra.html') { const r = await this.ask(u), a = await r.answer, body = await a.text().catch(() => null); await r.settled; return { body, status: a.status }; } };
}

test('sw.js: after one visit the player opens without a network, whatever the address asks for', async t => {
  const w = await site(t); await w.install(); assert.ok(w.S.skipped); w.offline(true);
  for (const u of ['lyra.html', 'lyra.html?look=star&sspec=horizon', 'lyra.html?src=a.mp3#x']) assert.deepEqual(await w.open(u), { body: 'one', status: 200 }, u);
  w.offline(false); for (const m of ['error', 'gone']) { w.S.mode = m; assert.deepEqual(await w.open(), { body: 'one', status: 200 }, m); }
  w.S.mode = 'moved'; assert.equal((await w.open()).status, 302); // (the browser follows it itself)
});

test('sw.js: a new version shows at the next opening, and is the one kept', async t => {
  const w = await site(t); await w.install(); w.S.html = 'two';
  assert.equal((await w.open()).body, 'two'); w.offline(true); assert.equal((await w.open()).body, 'two');
  w.offline(false); w.S.html = 'three'; assert.equal((await w.open('lyra.html?look=cute')).body, 'three'); w.offline(true); assert.equal((await w.open()).body, 'three');
  assert.deepEqual([...w.box.keys()], ['lyra-player']); assert.deepEqual([...w.box.get('lyra-player').keys()], [w.base + 'lyra.html']); // (one copy, not one for each address)
});

test('sw.js: a slow network does not hold the window up, and the new version is there the time after', async t => {
  const w = await site(t); await w.install(); w.S.html = 'two'; w.S.mode = 'slow';
  const t0 = performance.now(), r = await w.ask('lyra.html'); assert.equal(await (await r.answer).text(), 'one'); assert.ok(performance.now() - t0 < 390);
  await r.settled; w.offline(true); assert.equal((await w.open()).body, 'two');
});

test('sw.js: an answer cut off half-way or not a page never replaces the copy; a first visit with no copy gets the site\'s own answer', async t => {
  const w = await site(t); await w.install(); for (const m of ['cut', 'json']) { w.S.mode = m; await w.open(); } w.offline(true); assert.equal((await w.open()).body, 'one');
  const n = await site(t); n.S.mode = 'gone'; await assert.rejects(n.install()); assert.deepEqual(await n.open(), { body: 'not found', status: 404 });
  n.offline(true); const r = await n.ask('lyra.html'); await assert.rejects(r.answer);
});

test('sw.js: only the player page goes through it', async t => {
  const w = await site(t); await w.install(); const n = w.S.hits.length;
  for (const [u, o] of [['./'], ['index.html'], ['preview.html'], ['cue/guide.html'], ['lyra.htmlx'], ['song.mp3', { mode: 'cors' }], ['lyra.html', { mode: 'cors' }], ['lyra.html', { method: 'POST' }], ['https://elsewhere.org/Lyra/lyra.html']]) assert.equal((await w.ask(u, o)).mine, false, u);
  assert.equal(w.S.hits.length, n);
});

// ---------- the page's side ----------
function part({ href = SITE + 'lyra.html', we = false, framed = false, standalone = false, launch = true, sw = true } = {}) {
  const location = new URL(href), head = [], S = { head, reg: [], title: 'Lyra — music visualizer', consumer: null, watch: null, bg: '' }, themes = { dark: { bg: '#0B0C18' } };
  const w = { location, URLSearchParams, q: new URLSearchParams(location.search), WE: we, shot: new URLSearchParams(location.search).has('shot'), T: undefined, themes, Promise, Object,
    matchMedia: m => ({ matches: standalone && m === '(display-mode: standalone)' }), document: { createElement: tag => ({ tag }), head: { appendChild: e => head.push(e) }, documentElement: { style: { getPropertyValue: () => S.bg } }, set title(v) { S.title = v; }, get title() { return S.title; } },
    navigator: sw ? { serviceWorker: { register: async (u, o) => { S.reg.push([u, o.scope]); throw new Error('HTTP 404'); } } } : {}, MutationObserver: class { constructor(f) { S.watch = f; } observe() {} } };
  if (launch) w.launchQueue = { setConsumer: f => { S.consumer = f; } }; w.window = w; w.top = framed ? {} : w;
  const c = vm.createContext(w); vm.runInContext(read('src/js/90-app.js') + '\nappStart();', c); return S;
}

test('the page asks for the manifest and the worker on its site, and nowhere else', async () => {
  const on = part(); assert.deepEqual(on.head.filter(e => e.tag === 'link').map(e => [e.rel, e.href]), [['icon', 'brand/star-lyre/icon-dark-small.svg'], ['manifest', 'lyra.webmanifest']]);
  assert.deepEqual(on.reg, [['sw.js', 'lyra.html']]); assert.ok(on.consumer); assert.equal(on.title, 'Lyra — music visualizer');
  assert.ok(fs.existsSync(path.join(ROOT, on.head[0].href)));
  for (const [why, o] of Object.entries({ 'a downloaded file': { href: 'file:///C:/Users/x/Downloads/lyra.html' }, 'a file with ?app': { href: 'file:///C:/x/lyra.html?app' }, 'the wallpaper': { we: true }, 'a frame in the project page': { framed: true }, 'a render': { href: SITE + 'lyra.html?shot=1' },
    'the MCP server': { href: 'http://127.0.0.1:50123/lyra.html' }, 'OBS': { href: 'http://localhost:8000/lyra.html?bg=clear&hud=0' }, 'plain http elsewhere': { href: 'http://localhost.example.org/lyra.html?app' } })) {
    const off = part(o); assert.deepEqual([off.head.length, off.reg.length, off.consumer], [0, 0, null], why); }
  assert.equal(part({ href: 'http://localhost:8765/lyra.html?app' }).reg.length, 1); assert.equal(part({ href: 'http://localhost:8765/lyra.html', standalone: true }).reg.length, 1); // (tools/try-app.mjs, and the app installed from it)
  assert.equal(part({ launch: false, sw: false }).head.length, 3); // (Firefox, Safari: no error)
  assert.doesNotMatch(read('src/page.html'), /rel="manifest"/); // (written into the page, a downloaded file would ask for it too)
});

test('the app\'s window: its title is the name, its title bar follows the view\'s paper', () => {
  const S = part({ standalone: true }); assert.equal(S.title, 'Lyra'); const bar = S.head.find(e => e.name === 'theme-color'); assert.equal(bar.content, '#0B0C18');
  S.watch(); assert.equal(bar.content, '#0B0C18'); S.bg = '#F1F1EF'; S.watch(); assert.equal(bar.content, '#F1F1EF');
});

test('songs opened from the system join the end of the list and the first plays; one already there is played, not added twice', async () => {
  const p = await loadPage(); p.run(`played = []; plPlay = async id => { played.push(PL.items.find(i => i.id === id).name); return true; };
    fileH = (name, size = 9, bad) => ({ kind: 'file', getFile: async () => { if (bad) throw new Error('not allowed'); return { name, size, type: '', arrayBuffer: async () => new ArrayBuffer(size), slice: () => new Blob([]) }; } });`);
  const list = () => JSON.parse(p.run('JSON.stringify(PL.items.map(i => i.name + (i.file ? "" : "?")))')), played = () => JSON.parse(p.run('JSON.stringify(played)'));
  p.run(`plRestore({ format: 'lyra-playlist', items: [{ name: 'old.mp3', size: 5 }, { name: 'b.flac', size: 9 }] })`); assert.deepEqual(list(), ['old.mp3?', 'b.flac?']);
  await p.run(`appTake([fileH('a.wav'), fileH('c.opus')])`); assert.deepEqual(list(), ['old.mp3?', 'b.flac?', 'a.wav', 'c.opus']); assert.deepEqual(played(), ['a.wav']);
  await p.run(`appTake([fileH('b.flac')])`); assert.deepEqual(list(), ['old.mp3?', 'b.flac', 'a.wav', 'c.opus']); assert.deepEqual(played(), ['a.wav', 'b.flac']);
  await p.run(`appTake([fileH('x.mp3', 9, true), fileH('notes.txt')])`); assert.equal(list().length, 4); assert.equal(p.els.get('drop').hidden, false); assert.equal(played().length, 2); // (none could be read: said on the screen)
  p.run(`queueBack = new Promise(r => { back = r; }); late = appTake([fileH('late.mp3')])`); await new Promise(r => setTimeout(r, 10)); assert.equal(list().length, 4); p.run('back()'); await p.run('late'); assert.equal(list()[4], 'late.mp3'); // (after the list kept from last time)
  p.run('xRun = {}'); await p.run(`appTake([fileH('wait.mp3')])`); assert.equal(list()[5], 'wait.mp3'); assert.equal(played().length, 3); // (a video being made is left alone)
});
