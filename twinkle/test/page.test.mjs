// The page's own logic, in jsdom with a stand-in for the sound and the canvas (no browser):  node --test   (TWINKLE=<built twinkle.html>, JSDOM=<path of jsdom>)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'fs'; import { createRequire } from 'module';
const { JSDOM } = createRequire(import.meta.url)(process.env.JSDOM || 'jsdom'), html = fs.readFileSync(process.env.TWINKLE, 'utf8').replace(/<link[^>]*>/g, '');
const wait = ms => new Promise(r => setTimeout(r, ms));
async function open({ langs = ['en-US'], store = {}, reduce = false, w = 1280, h = 720, pcm = null } = {}) {
  const errors = [], calls = { play: 0, pause: 0, full: 0 };
  const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://twinkle.test/', beforeParse(win) {
    win.addEventListener('error', e => errors.push(e.error || e.message)); Object.defineProperty(win.navigator, 'languages', { value: langs }); for (const k in store) win.localStorage.setItem('twinkle.' + k, store[k]);
    win.innerWidth = w; win.innerHeight = h; win.matchMedia = q => ({ matches: q.includes('reduced-motion') ? reduce : false });
    const ctx = () => new Proxy({ globalAlpha: 1 }, { get: (o, k) => k in o ? o[k] : /^create/.test(String(k)) ? () => ({ addColorStop(p, c) { if (!(p >= 0 && p <= 1) || /NaN|undefined/.test(c)) throw new Error('bad colour stop ' + p + ' ' + c); } }) : (...a) => { for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${String(k)} got ${v}`); }, set: (o, k, v) => { if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${String(k)} = ${v}`); if (typeof v === 'string' && /NaN|undefined/.test(v)) throw new Error(`${String(k)} = ${v}`); o[k] = v; return true; } });
    win.HTMLCanvasElement.prototype.getContext = function () { return this.c2 || (this.c2 = ctx()); }; win.Element.prototype.matches = (m => function (s) { try { return m.call(this, s); } catch (e) { return false; } })(win.Element.prototype.matches);
    win.Audio = class extends win.EventTarget { constructor() { super(); this.paused = true; this.ended = false; this.t = 0; this.src = ''; } get currentTime() { return this.paused ? this.t : this.t + (win.performance.now() - this.at) / 1000 * (win.speed || 1); } set currentTime(v) { this.t = v; this.at = win.performance.now(); }
      play() { calls.play++; this.at = win.performance.now(); this.paused = false; this.ended = false; this.dispatchEvent(new win.Event('play')); return Promise.resolve(); } pause() { calls.pause++; this.t = this.currentTime; this.paused = true; this.dispatchEvent(new win.Event('pause')); } finish() { this.t = 139.5; this.paused = true; this.ended = true; this.dispatchEvent(new win.Event('ended')); } };
    const A0 = win.Audio; win.Audio = function () { return (win.theAudio = new A0()); };
    win.AudioContext = class { constructor() { this.state = 'running'; this.sampleRate = 44100; } createAnalyser() { return { frequencyBinCount: 1024, connect() {}, getFloatFrequencyData(a) { a.fill(-50); } }; } createGain() { return (win.gain = { gain: { value: 1 }, connect() {} }); } createMediaElementSource() { return { connect() {} }; } async decodeAudioData() { if (!pcm) throw new Error('no'); return { duration: pcm.length / 44100, numberOfChannels: 1, sampleRate: 44100, getChannelData: () => pcm }; } };
    win.URL.createObjectURL = () => 'blob:x' + Math.random(); win.URL.revokeObjectURL = () => {}; win.Element.prototype.requestFullscreen = () => { calls.full++; return Promise.reject(new Error('no')); };
  } });
  const win = dom.window, d = win.document, $ = id => d.getElementById(id), act = id => d.querySelector(`[data-act=${id}]`), key = (k, el = d.body, o = {}) => el.dispatchEvent(new win.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o }));
  await wait(60); return { win, d, $, act, key, errors, calls, close: () => { win.close(); } };
}
test('the first visit: the greeting pops up, opening it starts the song, and it does not come back', async () => {
  const p = await open(); assert.equal(p.$('greet').hidden, true); await wait(1700); assert.equal(p.$('greet').hidden, false); assert.equal(p.$('front').inert, true);
  p.$('greet').querySelector('.big').click(); assert.equal(p.calls.play, 1); await wait(600); assert.equal(p.$('greet').hidden, true); assert.equal(p.win.localStorage.getItem('twinkle.greeted'), '1'); assert.equal(p.$('front').hidden, true); assert.equal(p.$('dock').hidden, false); assert.deepEqual(p.errors, []); p.close();
  const q = await open({ store: { greeted: '1' } }); await wait(1700); assert.equal(q.$('greet').hidden, true); assert.equal(q.calls.play, 0); assert.deepEqual(q.errors, []); q.close();
});
test('closing the greeting plays nothing; Escape too', async () => {
  for (const how of ['shut', 'esc']) { const p = await open(); await wait(1700); if (how === 'shut') p.$('greet').querySelector('.shut').click(); else p.key('Escape', p.$('greet').querySelector('.big')); assert.equal(p.calls.play, 0); await wait(600); assert.equal(p.$('greet').hidden, true); assert.equal(p.$('front').hidden, false); assert.deepEqual(p.errors, []); p.close(); }
});
test('every key has a button that does the same', async () => {
  const p = await open({ store: { greeted: '1' } }); p.$('start').click(); assert.equal(p.calls.play, 1); const a = p.win.theAudio;
  p.act('play').click(); assert.equal(a.paused, true); p.key(' '); assert.equal(a.paused, false); a.currentTime = 40; p.act('fwd').click(); assert.ok(Math.abs(a.currentTime - 45) < 0.2); p.key('ArrowLeft'); assert.ok(Math.abs(a.currentTime - 40) < 0.4); p.act('back').click(); assert.ok(Math.abs(a.currentTime - 35) < 0.6);
  p.act('mute').click(); assert.equal(p.win.gain.gain.value, 0); assert.equal(p.act('mute').getAttribute('aria-pressed'), 'true'); p.key('m'); assert.equal(p.win.gain.gain.value, 1); p.act('full').click(); p.key('f'); assert.equal(p.calls.full, 2); await wait(20); assert.equal(p.$('note').hidden, false);
  let picked = 0; p.$('file').click = () => { picked++; }; p.act('pick').click(); p.key('o'); assert.equal(picked, 2); for (const b of p.d.querySelectorAll('.act')) assert.ok(b.getAttribute('aria-label'), b.dataset.act); assert.deepEqual(p.errors, []); p.close();
});
test('the language follows the browser, and the button goes round the three', async () => {
  for (const [l, want] of [['zh-TW', 'zh-Hant'], ['zh-CN', 'zh-Hans'], ['ja-JP', 'en'], ['en-GB', 'en']]) { const p = await open({ langs: [l], store: { greeted: '1' } }); assert.equal(p.d.documentElement.lang, want); assert.ok(p.$('line1').textContent.length > 5); p.close(); }
  const p = await open({ langs: ['zh-CN'], store: { greeted: '1' } }), seen = []; for (let i = 0; i < 3; i++) { p.act('lang').click(); seen.push(p.d.documentElement.lang); } assert.deepEqual(seen, ['zh-Hant', 'en', 'zh-Hans']); assert.equal(p.d.title, 'Twinkle'); p.close();
});
test('the whole song draws without a bad number, wide and tall, moving and still', async () => {
  await Promise.all([[1280, 720, false], [390, 844, false], [844, 390, true], [700, 900, false]].map(async ([w, h, reduce]) => { const p = await open({ store: { greeted: '1' }, w, h, reduce }); p.$('start').click(); const a = p.win.theAudio; for (let t = 0; t < 139; t += 3.1) { a.currentTime = t; await wait(20); } a.finish(); await wait(200); assert.equal(p.$('front').hidden, false); assert.deepEqual(p.errors.map(String), []); p.$('start').click(); assert.ok(a.currentTime < 1); p.close(); }));
});
test('a song of one’s own is heard through and played; a file that is no song says so', async () => {
  const n = 44100 * 60, pcm = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / 44100, loud = t > 20 && t < 42 ? 0.6 : 0.12, k = t % 0.5; pcm[i] = loud * (Math.sin(2 * Math.PI * 55 * t) * Math.exp(-k * 20) + 0.4 * Math.sin(2 * Math.PI * 660 * t) * Math.exp(-((t + 0.25) % 0.5) * 8)); }
  const p = await open({ store: { greeted: '1' }, pcm }), file = new p.win.File(['x'], 'My song.mp3', { type: 'audio/mpeg' }); file.arrayBuffer = async () => new ArrayBuffer(8); Object.defineProperty(p.$('file'), 'files', { value: [file], configurable: true }); p.$('file').onchange({ target: p.$('file') }); for (let i = 0; i < 80 && p.calls.play < 1; i++) await wait(50);
  assert.equal(p.calls.play, 1); assert.equal(p.$('name').textContent, 'My song'); assert.equal(p.act('tune').hidden, false); const a = p.win.theAudio; for (let t = 0; t < 60; t += 4) { a.currentTime = t; await wait(20); } p.act('tune').click(); assert.equal(p.act('tune').hidden, true); assert.deepEqual(p.errors.map(String), []); p.close();
  const q = await open({ store: { greeted: '1' } }), f = new q.win.File(['x'], 'no.txt'); f.arrayBuffer = async () => new ArrayBuffer(8); Object.defineProperty(q.$('file'), 'files', { value: [f], configurable: true }); q.$('file').onchange({ target: q.$('file') }); await wait(100); assert.equal(q.$('note').hidden, false); assert.equal(q.calls.play, 0); assert.deepEqual(q.errors, []); q.close();
});
