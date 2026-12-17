// The words in an export (2026-12-17): the lyrics and the text layer listed in lyra-data.json with where the page draws them, in the
// frames' own pixels (meta.words, events.texts[].frame); with words: 'apart' the frames are drawn without them; the After Effects script
// sets them as text layers of its own (a stand-in for After Effects' object model writes down what it is asked to do)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { loadPage } from '../mcp/test/page-harness.mjs';
import { structuredSong } from '../tools/synth.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), own = v => structuredClone(v), B = 'window.lyraBridge';
let P = null;
async function page() {
  if (P) return P;
  const S = structuredSong(); P = await loadPage();
  P.world.sound = { getChannelData: () => S.samples, sampleRate: S.sr, numberOfChannels: 1, duration: S.duration }; P.withSong('made-up.wav');
  await P.run(`${B}.lyricsImport({ name: 'made-up.lrc', text: '[00:01.00]星を見た\\n[00:04.00]夜の歌\\n[00:07.00]\\n' })`);
  await P.run(`${B}.lyricsImport({ name: 'made-up.en.lrc', lang: 'en', source: 'translated', text: '[00:01.00]The star I saw\\n[00:04.00]A song of night\\n' })`);
  P.run(`opt.lorder = 'main,en'; opt.lshow = 2; opt.lsize = 'm'; opt.lscale = 65; opt.lpos = 'low'`);
  P.run(`${B}.texts({ texts: [{ at: 2, seconds: 3, text: 'LYRA\\nfirst light', place: 'upper', size: 'L', anim: 'rise', style: 'wide', color: 'cyan' },
    { at: 5, seconds: 2, text: 'drop', place: 'left', size: 'S', anim: 'type', style: 'outline' }] })`);
  return P;
}

test('the export data lists the texts, and where the page draws the words in the frames\' pixels, for each shape', async () => {
  const p = await page();
  let pk = p.run(`brPack({ fps: 10, from: 0, to: 9, w: 1920, h: 1080, bands: 8, shape: 'wide', words: 'apart' })`), d = JSON.parse(pk.data);
  assert.equal(d.meta.files.words, 'apart');
  assert.deepEqual(d.events.lyrics.map(l => l.slice(2)), [['星を見た', 'The star I saw'], ['夜の歌', 'A song of night']]);
  assert.deepEqual(d.events.texts.map(e => [e[0], e[1], e[2]]), [[2, 5, 'LYRA\nfirst light'], [5, 7, 'drop']]);
  const L = d.meta.words.lyrics, k = 1920 / 2560;
  assert.equal(L.x, 960); assert.equal(L.y, Math.round((1120 + 23) * k * 10) / 10); assert.equal(L.size, Math.round(46 * k * 10) / 10);
  assert.equal(L.rows_size, Math.round(30 * k * 10) / 10, '65 % of 46, rounded as the page does');
  const t0 = d.events.texts[0][3].frame, t1 = d.events.texts[1][3].frame;
  assert.equal(t0.x, 960); assert.equal(t0.size, 90); assert.deepEqual(t0.y, [Math.round((0.3 * 1440 - 75) * k * 10) / 10, Math.round((0.3 * 1440 + 75) * k * 10) / 10]);
  assert.equal(t0.tracking, 0.32); assert.equal(t0.anim, 'rise'); assert.match(t0.color, /^#[0-9A-F]{6}$/);
  assert.equal(t1.align, 'left'); assert.equal(t1.x, Math.round(0.07 * 2560 * k * 10) / 10);
  pk = p.run(`brPack({ fps: 10, from: 0, to: 9, w: 1080, h: 1920, bands: 8, shape: 'tall' })`); d = JSON.parse(pk.data);
  assert.equal(d.meta.files.words, 'in'); assert.equal(d.meta.words.lyrics.x, 540, 'tall: the middle of the tall frame');
  const tl = d.events.texts[1][3].frame, vs = p.run(`Math.min(1080 / (2 * XHALF), 1920 / H)`), vx0 = -((1080 - 2560 * vs) / 2) / vs;
  assert.ok(Math.abs(tl.x - (1080 - 2560 * vs) / 2 - vs * (vx0 + 0.07 * 1080 / vs)) < 0.1, 'left: 7 % in from the tall frame\'s own edge');
  assert.equal(p.run('VS'), p.run('cv.width / W'), 'the view is put back as it was');
  const piece = p.run(`brPack({ fps: 10, from: 4.5, to: 9, w: 1920, h: 1080, bands: 8 })`);
  assert.deepEqual(JSON.parse(piece.data).events.texts.map(e => [e[0], e[1]]), [[-2.5, 0.5], [0.5, 2.5]], 'a range starting later: times from its start, a text already showing with its own start');
});

test('words apart: the frames are drawn without the lyrics and the texts, and with them otherwise', async () => {
  const p = await page();
  p.run(`globalThis.__words = []; ctx = new Proxy({ measureText: s => ({ width: String(s).length * 20 }) }, { get(t, k) { if (k in t) return t[k];
    if (k === 'fillText' || k === 'strokeText') return s => __words.push(s); return () => ({ addColorStop() {} }); }, set(t, k, v) { t[k] = v; return true; } })`);
  const drawn = apart => { p.run(`__words.length = 0; xp = { t: 3, apart: ${apart} }; F = features(3); txLayer(); if (!xp.apart && xo.lyr !== 'off') lyrLayer(); xp = null`); return own(p.run('__words')); };
  const on = drawn(false); assert.ok(on.includes('LYRA') && on.includes('星を見た'), on.join(' | '));
  assert.deepEqual(drawn(true), []);
  assert.match(fs.readFileSync(path.join(ROOT, 'src/js/53-effects-render-keys.js'), 'utf8'), /lyrLayer\(\); \/\/ \(apart/, 'render() leaves the lyrics out too');
});

function aeRun(dir, cfg) { // the AE script in a stand-in for After Effects' object model; returns what it built
  const log = { layers: [], nulls: [] }, prop = () => { const q = { val: undefined, keys: null, setValuesAtTimes(t, v) { q.keys = own(t.map((x, i) => [x, v[i]])); }, setValue(v) { q.val = own(v); }, setValueAtTime() {}, nearestKeyIndex: () => 1, setInterpolationTypeAtKey() {} }; return q; };
  const tgroup = () => { const g = { 'ADBE Anchor Point': prop(), 'ADBE Position': prop(), 'ADBE Opacity': prop() }; return { g, property: k => g[k] }; };
  const nullLayer = () => { const fx = {}, tg = tgroup(); const L = { tg, property(m) { if (m === 'ADBE Transform Group') return tg; return { property: n => fx[n],
    addProperty() { const sl = prop(), e = { property: () => sl }; return new Proxy(e, { set(t, k, v) { t[k] = v; if (k === 'name') fx[v] = e; return true; } }); } }; } }; log.nulls.push(L); return L; };
  const textLayer = str => { const doc = { text: str }, tg = tgroup(), effects = [], anim = { opacity: null, start: null };
    const src = { value: doc, setValue(v) { src.set = Object.assign({}, v); } };
    const L = { str, tg, src, effects, anim, setParentWithJump(p) { L.parent = p; },
      property(m) { if (m === 'ADBE Transform Group') return tg; if (m === 'ADBE Effect Parade') return { addProperty: n => effects.push(n) };
        if (m === 'ADBE Text Properties') return { property(n) { if (n === 'ADBE Text Document') return src;
          if (n === 'ADBE Text Animators') return { addProperty: () => ({ property(k) { if (k === 'ADBE Text Animator Properties') return { addProperty: () => ({ setValue: v => { anim.opacity = v; } }) };
            if (k === 'ADBE Text Selectors') return { addProperty: () => ({ property: () => ({ setValuesAtTimes: (t, v) => { anim.start = own(t.map((x, i) => [x, v[i]])); } }) }) }; } }) }; } };
        throw new Error('no ' + m); } };
    log.layers.push(L); return L; };
  const comp = { layers: { add: () => ({}), addNull: nullLayer, addCamera: () => { throw new Error('no camera here'); }, addText: textLayer }, markerProperty: { setValueAtTime() {} }, openInViewer() {} };
  class File { constructor(p) { this.fsName = p; this.name = path.basename(p); } get exists() { return fs.existsSync(this.fsName); } get parent() { return { fsName: path.dirname(this.fsName) }; } open() { return true; } read() { return fs.readFileSync(this.fsName, 'utf8'); } close() {} }
  class Folder { constructor(p) { this.fsName = p; } get exists() { return fs.existsSync(this.fsName) && fs.statSync(this.fsName).isDirectory(); } }
  const ctx = vm.createContext({ $: { global: { LYRA: { data: dir, quiet: true, ...cfg } } }, File, Folder, ImportOptions: class {}, MarkerValue: class {}, KeyframeInterpolationType: { HOLD: 1 }, AlphaMode: {}, alert() {},
    ParagraphJustification: { LEFT_JUSTIFY: 'L', CENTER_JUSTIFY: 'C', RIGHT_JUSTIFY: 'R' },
    app: { project: { items: { addFolder: () => ({}), addComp: (nm, w, h, pa, du, f) => Object.assign(comp, { name: nm, width: w, height: h, frameRate: f, duration: du }) }, importFile: () => ({ mainSource: {} }) }, beginUndoGroup() {}, endUndoGroup() {}, newProject() {} } });
  log.result = vm.runInContext(fs.readFileSync(path.join(ROOT, 'bridge/ae/lyra_ae.jsx'), 'utf8'), ctx);
  return log;
}

test('After Effects: each lyric row and each text becomes a text layer at the page\'s place and size, coming and going with it, under "LYRA WORDS"', async () => {
  const p = await page(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-words-'));
  const write = words => { const pk = p.run(`brPack({ fps: 10, from: 0, to: 9, w: 1920, h: 1080, bands: 8, words: '${words}' })`); fs.writeFileSync(path.join(dir, 'lyra-data.json'), pk.data); return JSON.parse(pk.data); };
  const d = write('apart'), L = d.meta.words.lyrics;
  let ae = aeRun(dir);
  assert.match(ae.result, /^LYRA OK: .*; 6 text layers under "LYRA WORDS"/, ae.result);
  assert.doesNotMatch(ae.result, /letter by letter/, 'typing: as on the page'); assert.match(ae.result, /set LYRA\.font/);
  const by = Object.fromEntries(ae.layers.map(l => [l.name, l])), W0 = ae.nulls.find(n => n.name === 'LYRA WORDS');
  assert.deepEqual(Object.keys(by), ['LYRIC 1', 'LYRIC 1.1', 'LYRIC 2', 'LYRIC 2.1', 'TEXT 1', 'TEXT 2']);
  assert.ok(ae.layers.every(l => l.parent === W0)); assert.deepEqual(W0.tg.g['ADBE Position'].val, [0, 0]); assert.deepEqual(W0.tg.g['ADBE Anchor Point'].val, [0, 0]);
  const l1 = by['LYRIC 1'];
  assert.equal(l1.str, '星を見た'); assert.equal(l1.src.set.fontSize, L.size); assert.equal(l1.src.set.justification, 'C'); assert.equal(l1.src.set.strokeOverFill, false);
  assert.equal(l1.inPoint, 1); assert.equal(l1.outPoint, 4.22, 'it leaves upwards for 0.22 s after the next line comes');
  assert.deepEqual(l1.tg.g['ADBE Opacity'].keys, [[1, 0], [1.22, 100], [4, 100], [4.22, 0]]);
  assert.deepEqual(l1.tg.g['ADBE Position'].keys.map(k => k[1]), [[960, L.y + 0.3 * L.size], [960, L.y], [960, L.y], [960, L.y - 0.35 * L.size]]);
  const r1 = by['LYRIC 1.1']; assert.equal(r1.str, 'The star I saw'); assert.equal(r1.src.set.fontSize, L.rows_size); assert.equal(r1.tg.g['ADBE Opacity'].keys[1][1], 85);
  assert.equal(r1.tg.g['ADBE Position'].keys[1][1][1], L.rows_y);
  const t1 = by['TEXT 1'], f1 = d.events.texts[0][3].frame;
  assert.equal(t1.str, 'LYRA\rfirst light'); assert.equal(t1.src.set.leading, f1.line_gap); assert.equal(t1.src.set.tracking, 320);
  assert.deepEqual(t1.tg.g['ADBE Position'].keys, [[2, [960, f1.y[0] + 0.35 * 90 + 54]], [2.6, [960, f1.y[0] + 0.35 * 90]]], 'rise: from 0.6 of its size below');
  assert.deepEqual(t1.tg.g['ADBE Opacity'].keys, [[2, 0], [2.6, 100], [4.4, 100], [5, 0]]);
  const t2 = by['TEXT 2']; assert.equal(t2.src.set.applyFill, false); assert.equal(t2.src.set.applyStroke, true); assert.equal(t2.src.set.justification, 'L');
  assert.equal(t2.anim.opacity, 0); assert.deepEqual(t2.anim.start, [[5, 0], [5.8, 100]], 'the letters come in over 0.8 s (40 % of 2 s)');
  ae = aeRun(dir, { font: 'NotoSansJP-Regular' }); assert.equal(ae.layers[0].src.set.font, 'NotoSansJP-Regular'); assert.doesNotMatch(ae.result, /LYRA\.font/);
  write('in'); ae = aeRun(dir); assert.equal(ae.layers.length, 0, 'words drawn into the frames: no text layers unless asked'); assert.doesNotMatch(ae.result, /text layers/);
  ae = aeRun(dir, { words: true }); assert.equal(ae.layers.length, 6); assert.match(ae.result, /the frames have the words drawn in them too/);
});

test('Blender: the same words as text objects on the frames plane, fading and rising as on the page (needs LYRA_BPY)', { skip: !process.env.LYRA_BPY && 'set LYRA_BPY to a Python with bpy' }, async () => {
  const { spawnSync } = await import('node:child_process');
  const p = await page(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-words-b-'));
  const pk = p.run(`brPack({ fps: 10, from: 0, to: 9, w: 1920, h: 1080, bands: 8, words: 'apart' })`), d = JSON.parse(pk.data), L = d.meta.words.lyrics;
  fs.writeFileSync(path.join(dir, 'lyra-data.json'), pk.data);
  const r = spawnSync(process.env.LYRA_BPY, [path.join(ROOT, 'tools/check-blender-words.py'), ROOT, dir], { encoding: 'utf8', cwd: os.tmpdir(), timeout: 120000 });
  const line = (r.stdout || '').split('\n').find(l => l.startsWith('WORDS ')); assert.ok(line, r.stdout + r.stderr);
  const rep = JSON.parse(line.slice(6)), T = rep.texts, u = 2 / 1080;
  assert.equal(rep.count, 6, 'a second import replaced the first'); assert.equal(rep.out.word_count, 6);
  const l1 = T['LYRA_WORD LYRIC 1'];
  assert.equal(l1.body, '星を見た'); assert.equal(l1.parent, 'LYRA_WORDS'); assert.equal(l1.mat, 'LYRA_WORDS'); assert.equal(l1.align, 'CENTER');
  assert.ok(Math.abs(l1.x - (960 * u - 1920 / 1080)) < 1e-4); assert.ok(Math.abs(l1.size - L.size * u) < 1e-4);
  assert.equal(l1.at[1][0], 0, 'before its line: hidden'); assert.equal(l1.at[15][0], 1, 'shown'); assert.ok(Math.abs(l1.at[15][1] - (1 - L.y * u)) < 1e-3, 'on the page\'s baseline');
  assert.equal(l1.at[44][0], 0, 'gone once the next line has come in'); assert.ok(l1.at[41][0] > 0.9);
  assert.equal(T['LYRA_WORD LYRIC 1.1'].body, 'The star I saw'); assert.ok(Math.abs(T['LYRA_WORD LYRIC 1.1'].at[15][0] - 0.85) < 0.01);
  const t1 = T['LYRA_WORD TEXT 1'], f1 = d.events.texts[0][3].frame;
  assert.equal(t1.body, 'LYRA\nfirst light'); assert.equal(t1.at[11][0], 0); assert.equal(t1.at[30][0], 1);
  assert.ok(Math.abs(t1.at[30][1] - (1 - (f1.y[0] + 0.35 * f1.size) * u)) < 1e-3);
  assert.equal(T['LYRA_WORD TEXT 2'].align, 'LEFT');
});
