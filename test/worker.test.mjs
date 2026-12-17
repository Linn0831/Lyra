// The whole-song analysis in a Web Worker (src/js/23-analysis-worker.js): the worker's script, built by the page from its own
// functions, runs on a real thread (Node's worker_threads with a `self` like a browser worker's) and gives the same numbers as the
// page's own analysis; the page's side (a worker per song, the answer's buffers moved, cancelling, falling back to the page when a
// worker can't start or fails) runs against stand-in workers. No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { Worker as Thread } from 'node:worker_threads';
import { resolveObjectURL } from 'node:buffer';
import { loadPage, pulse, SR } from '../mcp/test/page-harness.mjs';

const SKIP = new Set(['buf', 'chL', 'chR', 'via']);
const norm = x => ArrayBuffer.isView(x) ? Array.from(x) : Array.isArray(x) ? Array.from(x, norm)
  : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).filter(k => !SKIP.has(k)).sort().map(k => [k, norm(x[k])])) : x;
const right = Float32Array.from(pulse, (v, i) => 0.6 * (pulse[i - 240] || 0) + 0.3 * v); // a stereo song: R a delayed, quieter L
const stereo = { getChannelData: c => c ? right : pulse, sampleRate: SR, numberOfChannels: 2, duration: pulse.length / SR };

function onThread(src, msg) { // the worker's script on a real thread; its answer
  const shim = `const { parentPort } = require('node:worker_threads');
const self = { postMessage: (m, t) => parentPort.postMessage(m, t) };
${src}
parentPort.on('message', d => self.onmessage({ data: d }));`;
  const th = new Thread(shim, { eval: true });
  return new Promise((ok, no) => { th.on('message', m => { th.terminate(); ok(m); }); th.on('error', no); th.postMessage(msg); });
}

test('the worker\'s script, on its own thread, gives the numbers the page\'s analysis gives (mono and stereo)', async () => {
  const p = await loadPage(), src = p.run('anaWorkerSrc()');
  assert.match(src, /function\* analyseCoreG\(chL, chR, sr, dur\)/);
  for (const [name, snd] of [['mono', p.world.sound], ['stereo', stereo]]) {
    const L = snd.getChannelData(0).slice(), R = snd.numberOfChannels > 1 ? snd.getChannelData(1).slice() : null;
    const m = await onThread(src, { id: 7, chL: L, chR: R, sr: SR, dur: snd.duration });
    assert.equal(m.id, 7); assert.equal(m.err, undefined, name);
    p.world.__snd = snd; p.world.__r = m.r;
    const viaWorker = p.run('analyseFrom(__snd, __r)'), here = p.run('analyse(__snd)');
    assert.deepEqual(norm(viaWorker), norm(here), name);
    assert.ok(here.auto.beats.length > 5 && here.bands.length > 1000, name); // (a song with beats and bands, not two empty results)
  }
});

// stand-in workers: each runs the script it was made from in its own vm, answers after a tick; `mode` makes one fail
function fakeWorkers(p, mode = 'ok') {
  const log = { made: 0, ended: 0, moved: [], posted: [] };
  p.world.Worker = class {
    constructor(url) {
      log.made++;
      if (mode === 'throw') throw new Error('SecurityError: cannot run a worker from here');
      this.src = resolveObjectURL(url).text();
    }
    postMessage(d, moved) {
      log.posted.push(moved.length);
      if (mode === 'error') { setTimeout(() => this.onerror({ preventDefault() {} }), 1); return; }
      if (mode === 'silent') return;
      this.src.then(src => {
        const self = { postMessage: (m, mv) => { log.moved.push(mv); setTimeout(() => this.onmessage({ data: m }), 1); } };
        vm.runInContext(src, vm.createContext({ self }));
        self.onmessage({ data: d });
      });
    }
    terminate() { log.ended++; }
  };
  p.run("ANA.bad = ''; ANA.url = null;");
  return log;
}

test('a song through a worker: the same song, its buffers moved both ways, the worker ended', async () => {
  const p = await loadPage(), log = fakeWorkers(p);
  const s = await p.run('analyseOff(sound)');
  assert.equal(s.via, 'worker'); assert.equal(p.run('ANA.via'), 'worker');
  assert.deepEqual(norm(s), norm(p.run('analyse(sound)')));
  assert.equal(log.made, 1); assert.equal(log.ended, 1);
  assert.deepEqual(log.posted, [1]); // (mono: one channel sent)
  assert.ok(log.moved[0].length > 20 && log.moved[0].every(b => b instanceof ArrayBuffer || b.constructor.name === 'ArrayBuffer'));
  assert.equal(new Set(log.moved[0]).size, log.moved[0].length); // (each buffer once: a repeat would make the browser refuse)
  assert.equal(p.world.sound.getChannelData(0).length, pulse.length); // (the page's own samples stay: the worker got a copy)
  p.world.__snd = stereo; const s2 = await p.run('analyseOff(__snd)');
  assert.equal(s2.via, 'worker'); assert.deepEqual(log.posted, [1, 2]);
  assert.ok(s2.chR !== s2.chL);
});

test('no worker: the page analyses, and stops asking for one', async () => {
  for (const mode of ['throw', 'error']) {
    const p = await loadPage(), log = fakeWorkers(p, mode);
    const s = await p.run('analyseOff(sound)');
    assert.equal(s.via, 'page', mode); assert.ok(p.run('ANA.bad'), mode);
    await p.run('analyseOff(sound)');
    assert.equal(log.made, 1, mode); // (the second song doesn't try again)
    assert.deepEqual(norm(s), norm(p.run('analyse(sound)')), mode);
  }
  const p = await loadPage(); // (the test page has no Worker at all)
  assert.equal((await p.run('analyseOff(sound)')).via, 'page'); assert.match(p.run('ANA.bad'), /no Worker/);
  const n = await loadPage('noworker=1'), log = fakeWorkers(n);
  assert.equal((await n.run('analyseOff(sound)')).via, 'page'); assert.equal(log.made, 0);
});

test('a song no longer wanted: null, and its worker ended', async () => {
  const p = await loadPage(), log = fakeWorkers(p, 'silent');
  p.run('var __stop = false; setTimeout(() => { __stop = true; }, 1);');
  const s = await p.run('analyseOff(sound, () => __stop)');
  assert.equal(s, null); assert.equal(log.ended, 1);
});
