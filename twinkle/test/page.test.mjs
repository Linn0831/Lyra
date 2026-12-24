// The page's own logic, in jsdom with a stand-in for the sound and the canvas (no browser):  node --test   (TWINKLE=<built twinkle.html>, JSDOM=<path of jsdom>)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'fs'; import { createRequire } from 'module';
const { JSDOM } = createRequire(import.meta.url)(process.env.JSDOM || 'jsdom'), html = fs.readFileSync(process.env.TWINKLE, 'utf8').replace(/<link[^>]*>/g, '');
const TUNE = Array.from({ length: 2 }, (_, c) => { const a = new Float32Array(Math.round(139.5 * 22050)); for (let i = 0; i < a.length; i++) a[i] = 0.4 * Math.sin(i * (0.03 + 0.004 * c)) * Math.exp(-(i / 22050 % 0.375) * 9); return a; }); // (a stand-in for the song)
const wait = ms => new Promise(r => setTimeout(r, ms));
async function open({ store = {}, reduce = false, w = 1280, h = 720, pcm = null } = {}) {
  const errors = [], calls = { play: 0, stop: 0, full: 0 };
  const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://twinkle.test/', beforeParse(win) {
    win.addEventListener('error', e => errors.push(e.error || e.message)); for (const k in store) win.localStorage.setItem('twinkle.' + k, store[k]);
    win.innerWidth = w; win.innerHeight = h; win.matchMedia = q => ({ matches: q.includes('reduced-motion') ? reduce : false });
    const ctx = () => new Proxy({ globalAlpha: 1 }, { get: (o, k) => k in o ? o[k] : /^create/.test(String(k)) ? () => ({ addColorStop(p, c) { if (!(p >= 0 && p <= 1) || /NaN|undefined/.test(c)) throw new Error('bad colour stop ' + p + ' ' + c); } }) : (...a) => { for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${String(k)} got ${v}`); }, set: (o, k, v) => { if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${String(k)} = ${v}`); if (typeof v === 'string' && /NaN|undefined/.test(v)) throw new Error(`${String(k)} = ${v}`); o[k] = v; return true; } });
    win.HTMLCanvasElement.prototype.getContext = function () { if (!this.c2) { this.c2 = ctx(); this.c2.canvas = this; this.c2.measureText = q => ({ width: String(q).length * 16 }); } return this.c2; }; win.Path2D = class { constructor() { return new Proxy({}, { get: (o, k) => (...a) => { for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`Path2D ${String(k)} got ${v}`); } }); } }; win.Element.prototype.matches = (m => function (s) { try { return m.call(this, s); } catch (e) { return false; } })(win.Element.prototype.matches);
    const now = () => win.performance.now() / 1000, sound = (win.sound = { at: null }), song = { duration: 139.5, numberOfChannels: 2, sampleRate: 22050, getChannelData: c => TUNE[c] };
    win.AudioContext = class { constructor() { this.state = 'running'; this.sampleRate = 44100; } get currentTime() { return now(); } createGain() { return (win.gain = { gain: { value: 1 }, connect() {} }); }
      createBufferSource() { return { connect() {}, disconnect() {}, start(t, off) { calls.play++; sound.at = off; sound.t = now(); sound.src = this; }, stop() { calls.stop++; sound.at = null; } }; } };
    win.OfflineAudioContext = class { async decodeAudioData(ab) { if (ab.byteLength > 1e6) return song; if (!pcm) throw new Error('no'); return { duration: pcm.length / 44100, numberOfChannels: 1, sampleRate: 44100, getChannelData: () => pcm }; } };
    win.Element.prototype.requestFullscreen = () => { calls.full++; return Promise.reject(new Error('no')); };
  } });
  const win = dom.window, d = win.document, $ = id => d.getElementById(id), act = id => d.querySelector(`[data-act=${id}]`), key = (k, el = d.body, o = {}) => el.dispatchEvent(new win.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o }));
  for (let i = 0; i < 100 && act('play').disabled; i++) await wait(20); return { win, d, $, act, key, errors, calls, close: () => { win.close(); } };
}
test('the first visit: the greeting pops up, opening it starts the song, and it does not come back', async () => {
  const p = await open(); assert.equal(p.$('greet').hidden, true); await wait(1700); assert.equal(p.$('greet').hidden, false); assert.equal(p.$('hud').inert, true);
  assert.match(p.$('greet').querySelector('small').textContent, /^Music: Twinkle, Twinkle, Little Star \(trad\.\) \/ Jingle Bells \(James Lord Pierpont\)Arrangement: made with Claude$/);
  p.$('greet').querySelector('.big').click(); assert.equal(p.calls.play, 1); await wait(600); assert.equal(p.$('greet').hidden, true); assert.equal(p.win.localStorage.getItem('twinkle.greeted'), '1'); assert.equal(p.$('hud').classList.contains('fresh'), false); assert.deepEqual(p.errors, []); p.close();
  const q = await open({ store: { greeted: '1' } }); await wait(1700); assert.equal(q.$('greet').hidden, true); assert.equal(q.calls.play, 0); assert.deepEqual(q.errors, []); q.close();
});
test('closing the greeting plays nothing; Escape too', async () => {
  for (const how of ['shut', 'esc']) { const p = await open(); await wait(1700); if (how === 'shut') p.$('greet').querySelector('.shut').click(); else p.key('Escape', p.$('greet').querySelector('.big')); assert.equal(p.calls.play, 0); await wait(600); assert.equal(p.$('greet').hidden, true); assert.equal(p.$('hud').inert, false); assert.deepEqual(p.errors, []); p.close(); }
});
test('every key has a button that does the same', async () => {
  const p = await open({ store: { greeted: '1' } }); p.act('play').click(); assert.equal(p.calls.play, 1); const s = p.win.sound, near = v => assert.ok(Math.abs(s.at - v) < 0.5, `${s.at} is not near ${v}`);
  p.act('play').click(); assert.equal(s.at, null); p.key(' '); near(0); p.$('seek').value = 287; p.$('seek').dispatchEvent(new p.win.Event('change')); near(40); p.act('fwd').click(); near(45); p.key('ArrowLeft'); near(40); p.act('back').click(); near(35); p.act('play').click(); p.act('fwd').click(); assert.equal(s.at, null); p.key('k'); near(40);
  p.act('mute').click(); assert.equal(p.win.gain.gain.value, 0); assert.equal(p.act('mute').getAttribute('aria-label'), 'Sound on'); p.key('m'); assert.equal(p.win.gain.gain.value, 1); p.act('full').click(); p.key('f'); assert.equal(p.calls.full, 2); await wait(20); assert.equal(p.$('note').hidden, false);
  let picked = 0; p.$('file').click = () => { picked++; }; p.act('pick').click(); p.key('o'); assert.equal(picked, 2); for (const b of p.d.querySelectorAll('.act')) assert.ok(b.getAttribute('aria-label'), b.dataset.act); assert.deepEqual(p.errors, []); p.close();
});
test('all that can be read is English, and nothing names the player', async () => {
  const p = await open({ store: { greeted: '1' } }), read = () => [p.d.body.innerText || '', ...[...p.d.querySelectorAll('body *:not(script)')].flatMap(e => [e.title, e.getAttribute('aria-label'), e.tagName === 'SCRIPT' ? '' : [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data).join(' ')])].join(' '); let all = read();
  for (const id of ['play', 'mute', 'full']) { p.act(id).click(); await wait(20); all += read(); } assert.doesNotMatch(all, /[\u3000-\u9fff]|lyra/i); assert.match(all, /Play the song/); assert.equal(p.d.documentElement.lang, 'en'); assert.equal(p.d.title, 'Twinkle'); p.close();
});
test('the whole song draws without a bad number, wide and tall, moving and still', async () => {
  await Promise.all([[1280, 720, false], [390, 844, false], [844, 390, true], [700, 900, false]].map(async ([w, h, reduce]) => { const p = await open({ store: { greeted: '1' }, w, h, reduce }); p.act('play').click(); const go = t => { p.$('seek').value = t / 139.5 * 1000; p.$('seek').dispatchEvent(new p.win.Event('change')); }; for (let t = 0; t < 139; t += 3.1) { go(t); await wait(20); } p.win.sound.src.onended(); await wait(200); assert.equal(p.$('hud').classList.contains('fresh'), true); assert.equal(p.act('play').textContent, 'Play again'); assert.deepEqual(p.errors.map(String), []); p.act('play').click(); assert.equal(p.win.sound.at, 0); p.close(); }));
});
test('a song of one’s own is heard through and played; a file that is no song says so', async () => {
  const n = 44100 * 60, pcm = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / 44100, loud = t > 20 && t < 42 ? 0.6 : 0.12, k = t % 0.5; pcm[i] = loud * (Math.sin(2 * Math.PI * 55 * t) * Math.exp(-k * 20) + 0.4 * Math.sin(2 * Math.PI * 660 * t) * Math.exp(-((t + 0.25) % 0.5) * 8)); }
  const p = await open({ store: { greeted: '1' }, pcm }), file = new p.win.File(['x'], 'My song.mp3', { type: 'audio/mpeg' }); file.arrayBuffer = async () => new ArrayBuffer(8); Object.defineProperty(p.$('file'), 'files', { value: [file], configurable: true }); p.$('file').onchange({ target: p.$('file') }); for (let i = 0; i < 80 && p.calls.play < 1; i++) await wait(50);
  assert.equal(p.calls.play, 1); assert.equal(p.$('name').textContent, 'My song'); assert.equal(p.act('tune').hidden, false); for (let i = 0; i < 1000; i += 70) { p.$('seek').value = i; p.$('seek').dispatchEvent(new p.win.Event('change')); await wait(20); } p.act('tune').click(); assert.equal(p.act('tune').hidden, true); assert.deepEqual(p.errors.map(String), []); p.close();
  const q = await open({ store: { greeted: '1' } }), f = new q.win.File(['x'], 'no.txt'); f.arrayBuffer = async () => new ArrayBuffer(8); Object.defineProperty(q.$('file'), 'files', { value: [f], configurable: true }); q.$('file').onchange({ target: q.$('file') }); await wait(100); assert.equal(q.$('note').hidden, false); assert.equal(q.calls.play, 0); assert.deepEqual(q.errors, []); q.close();
});
