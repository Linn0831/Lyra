// Transitions (src/js/81-transition.js): a timeline cue that brings its change in with a fade, a flash, a wipe, an iris, a zoom or stars
// instead of a cut. The checks: what a cue accepts, when a transition runs and how far it is, the frame drawn twice (the look before the
// cue into a canvas of its own, then the look now) and laid together by each transition's shape, the same frame for the same time
// (exports), "reduce motion", the timeline window's fifth column and the bridge's answer. The page's render() and the canvases are
// stand-ins that write down what they are asked to do; no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPage } from '../mcp/test/page-harness.mjs';
import { structuredSong } from '../tools/synth.mjs';

const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const own = v => structuredClone(v); // the page's arrays belong to another realm; copy them before deepEqual
let P = null;
async function page() { // one page with the made-up song, render() and the canvases replaced by recorders
  if (P) { P.run(`__log.length = 0; __seen.length = 0; xp = null; RMQ && (RMQ.matches = false)`); return P; }
  const S = structuredSong(); P = await loadPage();
  P.world.sound = { getChannelData: () => S.samples, sampleRate: S.sr, numberOfChannels: 1, duration: S.duration }; P.withSong('made-up.wav');
  P.run(`globalThis.__log = []; globalThis.__seen = [];
    globalThis.__rec = name => { const o = { width: 1920, height: 1080 }, st = [];
      return new Proxy(o, { get(t, k) { if (k in t) return t[k];
        if (k === 'save') return () => st.push([t.globalCompositeOperation, t.globalAlpha]);
        if (k === 'restore') return () => { const s = st.pop(); if (s) [t.globalCompositeOperation, t.globalAlpha] = s; };
        return (...a) => { __log.push([name, k, ...a.map(v => v === TR.cv ? 'OLD' : typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : typeof v === 'object' ? '{}' : v), 'op=' + (t.globalCompositeOperation || 'source-over'), 'alpha=' + Math.round((t.globalAlpha ?? 1) * 1e4) / 1e4]); return { addColorStop() {} }; }; },
        set(t, k, v) { t[k] = v; return true; } }); };
    cv = { width: 1920, height: 1080 }; ctx = __rec('main');
    mk = (w, h) => ({ width: w, height: h, getContext: () => __rec('old') }); TR.cv = null;
    render = () => { __seen.push([opt.particles, opt.waterfall, ctx === TR.ctx ? 'old' : 'new']); };`);
  return P;
}
const at = (p, tt) => { p.run(`__log.length = 0; __seen.length = 0; xp = { t: ${tt} }; tlRender(); xp = null`); return { seen: own(p.run('__seen')), log: own(p.run('__log')) }; };

test('a cue takes a transition by name or by a word people type, with its length in bars; the wrong ones are turned away', async () => {
  const p = await page(), B = 'window.lyraBridge';
  let v = own(p.run(`${B}.timeline({ cues: [{ at: '3.1.1', set: { particles: 0 }, transition: 'fade' }, { at: '5.1.1', set: { waterfall: 1 }, transition: '星散' },
    { at: '7.1.1', set: { ring: 1 }, transition: 'flash', transition_bars: 0.25 }, { at: '9.1.1', set: { ring: 0 }, transition: 'cut' }] })`));
  assert.deepEqual(v.cues.map(c => [c.transition, c.transition_bars]), [['fade', 1], ['stars', 2], ['flash', 0.25], [undefined, undefined]]);
  assert.deepEqual([...v.transitions], ['cut', 'fade', 'flash', 'wipe', 'iris', 'zoom', 'stars']);
  const bar = p.run('barStart(3) - barStart(2)');
  assert.ok(near(v.cues[0].transition_end - v.cues[0].t, bar, 0.002), 'fade: one bar');
  assert.ok(near(v.cues[1].transition_end - v.cues[1].t, 2 * bar, 0.002), 'stars: two bars by default');
  for (const [c, why] of [[{ transition: 'sparkle' }, /transition is one of cut, fade/], [{ transition: 'fade', transition_bars: 32 }, /1\/16 to 16 bars/],
    [{ transition_bars: 2 }, /goes with a transition/]]) assert.throws(() => p.run(`${B}.timeline({ add: [${JSON.stringify({ at: '4.1.1', set: { particles: 1 }, ...c })}] })`), why);
});

test('a transition runs from its cue for its bars: the look before it and the look now, each drawn once, the old one laid over and faded', async () => {
  const p = await page(); p.run(`window.lyraBridge.timeline({ cues: [{ at: '3.1.1', set: { particles: 0 }, transition: 'fade', transition_bars: 1 }] })`);
  const t0 = p.run('barStart(2)'), t1 = p.run('barStart(3)'), base = p.run('opt.particles');
  let f = at(p, t0 - 0.01); assert.deepEqual(f.seen, [[base, p.run('opt.waterfall'), 'new']], 'before the cue: one picture, as set');
  f = at(p, (t0 + t1) / 2);
  assert.deepEqual(f.seen.map(x => [x[0], x[2]]), [[base, 'old'], [0, 'new']], 'halfway: the old look into its own canvas, then the new one');
  const put = f.log.filter(l => l[0] === 'main' && l[1] === 'drawImage');
  assert.equal(put.length, 1); assert.equal(put[0][2], 'OLD'); assert.equal(put[0].at(-1), 'alpha=0.5', 'halfway through a fade: half of the old picture');
  assert.ok(near(p.run(`tlTrans(song, ${(t0 + t1) / 2}).u`), 0.5, 1e-9));
  f = at(p, t0 + 0.75 * (t1 - t0)); assert.ok(near(+f.log.find(l => l[1] === 'drawImage').at(-1).slice(6), 1 - 0.84375, 2e-4), 'smoothstep: 0.84375 gone at 3/4');
  f = at(p, t1 + 0.01); assert.deepEqual(f.seen.map(x => [x[0], x[2]]), [[0, 'new']], 'after it: one picture, the new look');
  assert.equal(p.run(`JSON.stringify(tlAt(song, ${t1}, ${t0}))`), 'null', 'the look before the first cue: the settings as they are');
});

test('each transition\'s shape: the wipe\'s edge, the iris\'s circle, the zoom, the stars, the flash; the same time gives the same frame', async () => {
  const p = await page(), t0 = p.run('barStart(2)'), t1 = p.run('barStart(3)'), mid = t0 + 0.4 * (t1 - t0);
  const run = (type, extra = {}) => { p.run(`window.lyraBridge.timeline({ cues: [${JSON.stringify({ at: '3.1.1', set: { particles: 0 }, transition: type, transition_bars: 1, ...extra })}] })`); return at(p, mid); };
  let f = run('wipe'); assert.ok(f.log.some(l => l[0] === 'old' && l[1] === 'createLinearGradient'), 'a gradient edge');
  assert.ok(f.log.some(l => l[0] === 'old' && l[1] === 'fillRect' && l.includes('op=destination-out')), 'that takes the old picture away');
  assert.equal(f.log.find(l => l[0] === 'main' && l[1] === 'drawImage').at(-1), 'alpha=1');
  f = run('iris'); const rg = f.log.find(l => l[1] === 'createRadialGradient'); assert.ok(rg, 'a circle');
  assert.equal(rg[2], 1280); assert.equal(rg[3], 720, 'from the middle of the picture');
  f = run('zoom'); const tf = f.log.filter(l => l[0] === 'main' && l[1] === 'scale'); assert.equal(tf.length, 1); assert.ok(tf[0][2] > 1, 'the old picture grows');
  f = run('stars'); const cut = f.log.filter(l => l[0] === 'old' && l[1] === 'fill' && l.includes('op=destination-out')).length;
  assert.ok(cut > 5, `stars open (${cut})`);
  const again = at(p, mid); assert.deepEqual(again.log, f.log, 'the same time draws the same frame (the video and the PNG export)');
  f = run('flash'); assert.deepEqual(f.seen.map(x => x[2]), ['new'], 'a flash draws the new look only');
  const fl = f.log.find(l => l[0] === 'main' && l[1] === 'fillRect'); assert.ok(fl && fl.includes('op=source-atop'), 'and lights it, only where there is picture');
  p.run('RMQ.matches = true'); f = run('stars'); assert.equal(f.log.filter(l => l[1] === 'fill').length, 0, 'reduce motion: no stars');
  assert.ok(near(+f.log.find(l => l[0] === 'main' && l[1] === 'drawImage').at(-1).slice(6), 1 - (0.16 * 3 - 2 * 0.064), 2e-4), 'a fade instead');
  p.run('RMQ.matches = false');
});

test('the timeline window: a fifth column for the transition, in English, Chinese or Japanese words, and back out as written', async () => {
  const p = await page();
  p.run(`window.lyraBridge.timeline({ cues: [{ at: '3.1.1', set: { particles: 0 }, transition: 'stars', transition_bars: 2 }] })`);
  assert.match(p.run(`tlpText('cues', song)`), /^3\.1\.1\tparticles=0\t\t\tstars 2$/m);
  let v = own(p.run(`tlpParse('cues', song, '3.1.1 | particles=0 | | | 星散 2\\n5.1.1\\twaterfall=1\\t2\\tdrop\\tflash 1/2\\n7.1.1 | ring=1 | | | フェード\\n9.1.1 | ring=0')`));
  assert.deepEqual(v.map(c => [c.transition, c.transition_bars, c.label]), [['stars', 2, undefined], ['flash', 0.5, 'drop'], ['fade', 1, undefined], [undefined, undefined, undefined]]);
  assert.throws(() => p.run(`tlpParse('cues', song, '3.1.1 | particles=0 | | | sparkle 2')`), /line 1: transition is one of/);
  p.run(`LANG = 'zh-Hans'`); assert.match(p.run(`tr('tl_hint_c').replace('{trans}', TRTYPES.filter(k => k !== 'cut').map(trShow).join(' '))`), /淡入淡出 闪白 擦除 光圈 推近 星散/); p.run(`LANG = 'en'`);
});
