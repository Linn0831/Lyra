// The 3D layer's stars and spectrum pillars in an export (meta.layer3d, src/js/80-gl3d.js g3Export); the ones that bridge/ae/lyra_ae.jsx
// builds from it (in a stand-in for After Effects); and, with LYRA_BPY set to a Python that has bpy, the stars and pillars that
// bridge/blender/lyra_blender.py builds from it (tools/check-blender-3d.py).
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPage } from '../mcp/test/page-harness.mjs';
import { structuredSong } from '../tools/synth.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
async function page() {
  const S = structuredSong(), p = await loadPage();
  p.world.sound = { getChannelData: () => S.samples, sampleRate: S.sr, numberOfChannels: 1, duration: S.duration }; p.withSong('made-up.wav');
  return p;
}
const own = v => structuredClone(v); // (the page's values come from another realm)
const normFix = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const rgbOf = h => { const n = parseInt(h.slice(1, 7), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const hex = c => '#' + c.slice(0, 3).map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase();

test('the stars are where they were: the shared star data matches the layer\'s own loop (seed 1693), colour by colour', async () => {
  const p = await page();
  const old = p.run(`(() => { const r = rng(1693), N = 2400, pos = [], col = [], pal = [g3rgb(T.fg), g3rgb(T.fg), g3rgb(A.cyan), g3rgb(A.violet), g3rgb(A.magenta)];
    for (let i = 0; i < N; i++) { let x, y, z; if (i % 3 === 0) { const a = r() * TAU, d = 14 + 26 * r(); x = d * Math.cos(a); z = d * Math.sin(a); y = (r() - 0.5) * 3 + 0.35 * x; }
      else { const u = 2 * r() - 1, a = r() * TAU, d = 14 + 26 * Math.sqrt(r()); x = d * Math.sqrt(1 - u * u) * Math.cos(a); y = d * u; z = d * Math.sqrt(1 - u * u) * Math.sin(a); }
      pos.push(Math.fround(x), Math.fround(y), Math.fround(z)); const c = pal[Math.floor(r() * pal.length)]; col.push(...c.slice(0, 3), Math.fround(r())); }
    return { pos, col }; })()`); // (the loop as it stood before the export shared it)
  const now = p.run(`(() => { const S = g3StarData(), pal = g3StarPal().map(c => g3rgb(c)), col = [];
    for (let i = 0; i < S.n; i++) col.push(...pal[S.pal[i]].slice(0, 3), S.seed[i]); return { pos: Array.from(S.pos), col }; })()`);
  assert.deepEqual(own(now.pos), own(old.pos)); assert.deepEqual(own(now.col), own(old.col));
});

test('an export carries the stars and the pillars with the 3D layer on, and leaves out what is switched off', async () => {
  const p = await page();
  let d = p.run(`brData({ fps: 10, from: 0, to: 2, bands: 8, camera: true })`);
  assert.equal(d.meta.layer3d, undefined, 'the camera alone, the layer off: no stars or pillars');
  p.run(`opt.g3 = 'on'; g3Form = () => 'bars'; opt.sens = 1.3`);
  d = p.run(`brData({ fps: 10, from: 0, to: 2, bands: 64 })`);
  const L = d.meta.layer3d, S = p.run('(() => { const S = g3StarData(); return { pos: Array.from(S.pos), pal: Array.from(S.pal), seed: Array.from(S.seed) }; })()');
  assert.equal(L.stars.count, 2400); assert.equal(L.stars.points.length, 2400);
  for (const i of [0, 1, 777, 2399]) { const q = L.stars.points[i];
    for (let c = 0; c < 3; c++) assert.ok(Math.abs(q[c] - S.pos[3 * i + c]) < 6e-4, `star ${i} ${c}`);
    assert.equal(q[3], S.pal[i]); assert.ok(Math.abs(q[4] - S.seed[i]) < 6e-5); }
  assert.deepEqual(own(L.stars.palette), own(p.run('g3StarPal().map(c => c.toUpperCase())')));
  assert.ok(Math.abs(L.stars.size - 70 / 1080 / Math.sqrt(3) * Math.tan(45 * Math.PI / 360)) < 1e-4); // (the lens at the range's start)
  // 64 bands: one pillar a band, as the page draws them, in the page's colours, with its width and sensitivity
  const P = L.pillars; assert.equal(P.per_side, 64); assert.equal(P.width, 0.16); assert.equal(P.sens, 1.3); assert.equal(P.ring, 3.4);
  const page64 = p.run(`(() => { const accs = [g3rgb(A.violet), g3rgb(A.magenta), g3rgb(A.cyan)], out = [];
    for (let b = 0; b < NBAND; b++) { const u = b / (NBAND - 1), c0 = accs[Math.min(1, Math.floor(u * 2))], c1 = accs[Math.min(2, Math.floor(u * 2) + 1)], f = u * 2 % 1; out.push([0, 1, 2].map(x => c0[x] + (c1[x] - c0[x]) * f)); }
    return out; })()`);
  assert.deepEqual(own(P.colors), own(page64).map(c => hex(c)));
  // 8 bands: eight a side, eight times as wide, each in the colour of its middle
  d = p.run(`brData({ fps: 10, from: 0, to: 2, bands: 8 })`); assert.equal(d.meta.layer3d.pillars.per_side, 8); assert.equal(d.meta.layer3d.pillars.width, 1.28);
  assert.equal(d.meta.layer3d.pillars.colors[0], hex([...p.run('g3BarCol(3.5 / 63)')]));
  p.run(`opt.g3stars = 0`); d = p.run(`brData({ fps: 10, from: 0, to: 2, bands: 8 })`); assert.equal(d.meta.layer3d.stars, null); assert.ok(d.meta.layer3d.pillars);
  p.run(`opt.g3stars = 1; opt.g3bars = 0`); d = p.run(`brData({ fps: 10, from: 0, to: 2, bands: 8 })`); assert.equal(d.meta.layer3d.pillars, null); assert.ok(d.meta.layer3d.stars);
});

test('Blender: the stars and pillars, built in 3D, follow the data frame by frame (needs LYRA_BPY)', { skip: !process.env.LYRA_BPY && 'set LYRA_BPY to a Python with bpy' }, async () => {
  const p = await page(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-3d-'));
  p.run(`opt.g3 = 'on'; g3Form = () => 'bars'; opt.g3spin = 7; opt.g3pitch = 20; opt.sens = 1.6`);
  p.run(`window.lyraBridge.timeline({ cues: [{ at: 3, set: { g3fov: 70 }, ramp_bars: 1 }] })`); // (the stars' size follows the lens)
  fs.writeFileSync(path.join(dir, 'lyra-data.json'), p.run(`brPack({ fps: 10, from: 0, to: 6, w: 1920, h: 1080, bands: 8 })`).data);
  const r = spawnSync(process.env.LYRA_BPY, [path.join(ROOT, 'tools/check-blender-3d.py'), ROOT, dir], { encoding: 'utf8', cwd: os.tmpdir(), timeout: 300000 });
  assert.match(r.stdout, /CHECK OK/, r.stdout + r.stderr);
});

test('Blender: the strings and the rings, built in 3D, follow the data frame by frame (needs LYRA_BPY)', { skip: !process.env.LYRA_BPY && 'set LYRA_BPY to a Python with bpy' }, async () => {
  for (const pre of ["setOpt('look', 'star'); render(); opt.g3form = 'strings';", "setOpt('look', 'cute'); render(); opt.g3form = 'auto';", "opt.g3form = 'rings';"]) {
    const p = await page(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-3d-'));
    p.run(`${pre} opt.g3 = 'on'; opt.g3spin = 7; opt.g3pitch = 20; opt.sens = 1.6;`); // (the look first: each keeps its own settings)
    const d = JSON.parse(p.run(`brPack({ fps: 10, from: 0, to: 6, w: 1920, h: 1080, bands: 8 })`).data); assert.ok(d.meta.layer3d.strings || d.meta.layer3d.rings, pre);
    fs.writeFileSync(path.join(dir, 'lyra-data.json'), JSON.stringify(d));
    const r = spawnSync(process.env.LYRA_BPY, [path.join(ROOT, 'tools/check-blender-3d.py'), ROOT, dir], { encoding: 'utf8', cwd: os.tmpdir(), timeout: 300000 });
    assert.match(r.stdout, /CHECK OK/, pre + '\n' + r.stdout + r.stderr);
  }
});

// ---- After Effects: the stars and pillars that bridge/ae/lyra_ae.jsx builds, in a stand-in for After Effects' object model that writes down
// what it is asked to do; their expressions are run here frame by frame (with the camera the script keyed) and set against the export's rules
// and, for the stars' size and shine, against the page's own sums: each star as wide on screen as the page draws its dot ----
function aeRun(dir, cfg) {
  const tree = mn => { const kids = [], ps = {}; return { matchName: mn, kids, ps, addProperty(m) { const k = tree(m); kids.push(k); return k; }, property: k => ps[k] || (ps[k] = Object.assign(prop(), tree(k))) }; }; // (a shape layer's groups)
  const comps = [], prop = () => { const q = { val: undefined, expression: '', keys: null, setValuesAtTimes(t, v) { assert.equal(t.length, v.length); q.keys = v; }, setValue(v) { q.val = own(v); },
    setValueAtTime() {}, nearestKeyIndex: () => 1, setInterpolationTypeAtKey() {} }; return q; };
  const layer = (comp, kind, extra = {}) => {
    const tg = {}, fx = {}, effects = [], masks = [], group = { property: k => tg[k] || (tg[k] = prop()) };
    const L = Object.assign({ kind, tg, fx, effects, masks, setParentWithJump(p) { L.parent = p; },
      property(m) {
        if (m === 'ADBE Transform Group' || m === 'ADBE Camera Options Group') return group;
        if (m === 'ADBE Effect Parade') return { property: n => fx[n], addProperty(mn) { const ps = {}, e = { matchName: mn, ps, property: k => ps[k] || (ps[k] = prop()) }; effects.push(e);
          return new Proxy(e, { set(t, k, v) { t[k] = v; if (k === 'name') fx[v] = e; return true; } }); } };
        if (m === 'ADBE Mask Parade') return { addProperty() { const ps = {}, mk = { ps, property: k => ps[k] || (ps[k] = prop()) }; masks.push(mk); return mk; } };
        if (m === 'ADBE Root Vectors Group' && kind === 'shape') return L.vec || (L.vec = tree('root'));
        throw new Error('no ' + m); } }, extra);
    comp.list.push(L); return L; };
  const newComp = (name, w, h, pa, du, f) => { const c = { name, width: w, height: h, frameRate: f, duration: du, list: [], markerProperty: { setValueAtTime() {} }, openInViewer() {} };
    c.layers = { add: (item) => layer(c, 'item', { source: item }), addNull: () => layer(c, 'null'), addCamera: name => layer(c, 'camera', { name }),
      addSolid: (color, name, w2, h2) => layer(c, 'solid', { name, source: { kind: 'solid', color: own(color), w: w2, h: h2 } }), addText() { throw new Error('no text here'); }, addShape: () => layer(c, 'shape') };
    comps.push(c); return c; };
  class File { constructor(p) { this.fsName = p; this.name = path.basename(p); } get exists() { return fs.existsSync(this.fsName); } get parent() { return { fsName: path.dirname(this.fsName) }; } open() { return true; } read() { return fs.readFileSync(this.fsName, 'utf8'); } close() {} }
  class Folder { constructor(p) { this.fsName = p; } get exists() { return fs.existsSync(this.fsName) && fs.statSync(this.fsName).isDirectory(); } }
  const ctx = vm.createContext({ $: { global: { LYRA: { data: dir, quiet: true, ...cfg } } }, File, Folder, ImportOptions: class {}, MarkerValue: class {}, Shape: class {}, KeyframeInterpolationType: { HOLD: 1 },
    AlphaMode: {}, AutoOrientType: { CAMERA_OR_POINT_OF_INTEREST: 'camera' }, alert() {},
    app: { project: { items: { addFolder: () => ({}), addComp: newComp }, importFile: () => ({ mainSource: {} }) }, beginUndoGroup() {}, endUndoGroup() {}, newProject() {} } });
  const result = vm.runInContext(fs.readFileSync(path.join(ROOT, 'bridge/ae/lyra_ae.jsx'), 'utf8'), ctx), main = comps[0], by = n => main.list.find(l => l.name === n);
  const run = (L, which, k) => { // an expression of L at frame k: the sliders' keys, the camera's keyed place, the null's place
    const slide = (lay, n) => { const pr = lay.fx[n].property('ADBE Slider Control-0001'); return pr.keys ? pr.keys[k] : pr.val; };
    const thisComp = { layer: n => { const lay = by(n); return { effect: e => () => slide(lay, e), toWorld: () => lay.tg['ADBE Position'].keys[k] }; } };
    const par = L.parent, parent = { toWorld: p => p.map((v, i) => v + par.tg['ADBE Position'].val[i] - par.tg['ADBE Anchor Point'].val[i]) };
    const vg = () => L.vec.kids[0].property('ADBE Vectors Group').kids, sub = (mn, k2) => vg().find(g => g.matchName === mn).property(k2);
    const src = which === 'fill' ? L.effects.find(e => e.matchName === 'ADBE Fill').ps['ADBE Fill-0002'].expression : which === 'path' ? sub('ADBE Vector Shape - Group', 'ADBE Vector Shape').expression
      : /^ADBE Vector Stroke/.test(which) ? sub('ADBE Vector Graphic - Stroke', which).expression : L.tg[which].expression;
    return own(vm.runInNewContext(src, { thisComp, parent, position: L.tg['ADBE Position'].val, lookAt: (a, b) => ({ from: a, at: b }), createPath: (pts, i, o, closed) => ({ pts, closed }), Math }));
  };
  return { result, comps, main, by, run };
}

test('After Effects: the strings are 3D shape layers in their plane whose paths ring as the page\'s; the rings rows of small lights', async () => {
  for (const [pre, form] of [["setOpt('look', 'star'); render(); opt.g3form = 'strings';", 'strings'], ["setOpt('look', 'cute'); render(); opt.g3form = 'auto';", 'rings']]) {
    const p = await page(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-ae3d-')), u = 100;
    p.run(`${pre} opt.g3 = 'on'; opt.g3spin = 7; opt.sens = 1.6;`);
    const d = JSON.parse(p.run(`brPack({ fps: 10, from: 0, to: 6, w: 1920, h: 1080, bands: 8 })`).data), L3 = d.meta.layer3d, C = d.channels;
    assert.equal(L3.form, form); assert.equal(L3.pillars, null);
    fs.writeFileSync(path.join(dir, 'lyra-data.json'), JSON.stringify(d));
    const ae = aeRun(dir), N3 = ae.by('LYRA 3D'); assert.match(ae.result, /^LYRA OK: /, ae.result);
    const lev = (bands, k) => Math.min(1.4, 1.6 * bands.reduce((s, b) => s + C['band_' + String(b).padStart(2, '0')][k], 0) / bands.length);
    let worst = 0;
    if (form === 'strings') {
      const Q = L3.strings, strs = ae.main.list.filter(l => /^LYRA STRING /.test(l.name)), th = -Q.plane.tilt * Math.PI / 180;
      assert.equal(strs.length, 7); assert.match(ae.result, /the spectrum as 7 strings/);
      assert.equal(ae.main.list.filter(l => /^LYRA LIGHT S/.test(l.name)).length, Q.strings.reduce((s, g) => s + g.harmonic - 1, 0));
      assert.equal(ae.main.list.filter(l => /^LYRA PEG /.test(l.name)).length, 7); assert.ok(ae.by('LYRA BRIDGE') && ae.by('LYRA VEGA') && ae.by('LYRA VEGA 2'));
      const world = (l, pt) => { const P0 = l.tg['ADBE Position'].val; return [P0[0] + pt[0], P0[1] + pt[1] * Math.cos(th), P0[2] + pt[1] * Math.sin(th)]; }; // (the layer turned th about x: its y towards z)
      const ae3 = q => [u * q[0], -u * q[1], -u * q[2]];
      strs.forEach((l, k) => { const G = Q.strings[k];
        assert.equal(l.parent, N3); assert.ok(l.threeDLayer && l.shy); assert.deepEqual(l.tg['ADBE Position'].val, ae3(Q.vega)); assert.deepEqual(l.tg['ADBE Orientation'].val, [-Q.plane.tilt, 0, 0]);
        for (const f of [0, 17, 33, 59]) {
          const e = lev(G.bands, f), q = Q.amp * e * Math.cos(2 * Math.PI * G.rate * C.song_time[f] + G.phase), P = ae.run(l, 'path', f);
          assert.equal(P.pts.length, 49); assert.equal(P.closed, false);
          for (const i of [0, 12, 30, 48]) { const w = q * Math.sin(Math.PI * G.harmonic * i / 48), want = ae3([0, 1, 2].map(j => G.from[j] + (G.to[j] - G.from[j]) * i / 48 + w * G.side[j])), got = world(l, P.pts[i]);
            worst = Math.max(worst, ...got.map((v, j) => Math.abs(v - want[j]))); }
          // the page's own string at that time, with the export's bands: the same line
          const pg = p.run(`(() => { const S = g3String(${k}), w = ${Q.amp} * ${e} * Math.cos(2 * Math.PI * S.rate * ${C.song_time[f]} + S.phase) * Math.sin(Math.PI * S.h * 12 / 48); return [0, 1, 2].map(j => S.from[j] + (S.to[j] - S.from[j]) * 0.25 + w * S.side[j]); })()`);
          worst = Math.max(worst, ...world(l, P.pts[12]).map((v, j) => Math.abs(v - ae3(pg)[j])), Math.abs(ae.run(l, 'ADBE Vector Stroke Width', f) - u * (0.035 + 0.03 * e)), Math.abs(ae.run(l, 'ADBE Vector Stroke Opacity', f) - 100 * (0.65 + 0.35 * Math.min(1, e))));
        } });
      const br = ae.by('LYRA BRIDGE'), bp = ae.run(br, 'path', 0); assert.equal(bp.pts.length, Q.bridge.length);
      for (const m of [0, 24, 48]) worst = Math.max(worst, ...world(br, bp.pts[m]).map((v, j) => Math.abs(v - ae3(Q.bridge[m])[j])));
    } else {
      const R = L3.rings, dots = ae.main.list.filter(l => /^LYRA RING /.test(l.name)), lights = ae.main.list.filter(l => /^LYRA LIGHT R/.test(l.name));
      assert.equal(dots.length, 5 * 64); assert.equal(lights.length, 15); assert.equal(R.stars, true); assert.ok(ae.comps.some(c => / STAR$/.test(c.name)), 'the cute look\'s lights are little stars');
      for (const f of [0, 33, 59]) {
        const tt = C.song_time[f];
        for (const [i, j] of [[0, 0], [1, 17], [4, 40]]) { const got = ae.run(dots[64 * i + j], 'ADBE Position', f), pg = p.run(`(() => { RMQ.matches = false; return g3RingPt(G3R[${i}], ${2 * Math.PI * j / 64}, ${tt}); })()`);
          worst = Math.max(worst, Math.abs(got[0] - u * pg[0]), Math.abs(got[1] + u * pg[1]), Math.abs(got[2] + u * pg[2])); }
        for (const [i, b] of [[0, 0], [3, 2]]) { const got = ae.run(lights[3 * i + b], 'ADBE Position', f), pg = p.run(`g3RingPt(G3R[${i}], g3BeadAt(${i}, ${b}, ${tt}), ${tt})`);
          worst = Math.max(worst, Math.abs(got[0] - u * pg[0]), Math.abs(got[1] + u * pg[1]), Math.abs(got[2] + u * pg[2])); }
      }
    }
    assert.ok(worst < 1e-3, `${form} off by ${worst}`);
  }
});

test('After Effects: the pillars and stars are 3D layers under "LYRA 3D" whose expressions follow the data as the page does, each star as wide as the page draws it', async () => {
  const p = await page(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-ae3d-')), H = 1080, u = 100;
  p.run(`opt.g3 = 'on'; g3Form = () => 'bars'; opt.g3spin = 7; opt.g3pitch = 20; opt.sens = 1.6`);
  p.run(`window.lyraBridge.timeline({ cues: [{ at: 3, set: { g3fov: 70 }, ramp_bars: 1 }] })`); // (the stars' size follows the lens)
  const d = JSON.parse(p.run(`brPack({ fps: 10, from: 0, to: 6, w: 1920, h: ${H}, bands: 8 })`).data), L3 = d.meta.layer3d, C = d.channels;
  fs.writeFileSync(path.join(dir, 'lyra-data.json'), JSON.stringify(d));
  const ae = aeRun(dir);
  assert.match(ae.result, /^LYRA OK: .*the camera "LYRA CAMERA"; 16 pillars and 800 stars under "LYRA 3D" \(shy\)/, ae.result);
  assert.match(ae.result, /800 of the 2400 stars, spread evenly/); assert.match(ae.result, /drawn in them too: export the logo only/);
  const N3 = ae.by('LYRA 3D'), cam = ae.by('LYRA CAMERA');
  assert.equal(N3.threeDLayer, true); assert.deepEqual(N3.tg['ADBE Position'].val, [960, 540, 0]); assert.deepEqual(N3.tg['ADBE Anchor Point'].val, [0, 0, 0]);
  assert.equal(N3.fx.sens.property('ADBE Slider Control-0001').val, 1.6); assert.equal(ae.main.hideShyLayers, true);
  // the pillars: on the ring, one solid shared, as wide as the export says, as high as its rule on each frame, lit as the page lights the face towards the camera
  const P = L3.pillars, pil = ae.main.list.filter(l => /^LYRA PILLAR /.test(l.name)), Ln = normFix([0.4, 0.9, 0.5]);
  assert.equal(pil.length, 16); assert.deepEqual(pil.map(l => l.name.slice(12)), ['L01', 'L02', 'L03', 'L04', 'L05', 'L06', 'L07', 'L08', 'R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07', 'R08']);
  assert.ok(pil.every(l => l.source === pil[0].source && l.parent === N3 && l.threeDLayer && l.shy)); const sw = pil[0].source.w, sh = pil[0].source.h;
  let worst = 0;
  pil.forEach((l, i) => {
    const j = i % 8, side = i < 8 ? -1 : 1, a = side * (j + 0.5) / 8 * Math.PI, col = rgbOf(P.colors[j]);
    assert.deepEqual(l.tg['ADBE Position'].val.map(v => +v.toFixed(6)), [u * P.ring * Math.sin(a), 0, -u * P.ring * Math.cos(a)].map(v => +v.toFixed(6)));
    assert.deepEqual(l.tg['ADBE Anchor Point'].val, [sw / 2, sh, 0], 'it stands on its foot');
    for (const k of [0, 17, 33, 59]) {
      const sc = ae.run(l, 'ADBE Scale', k), band = C['band_0' + (j + 1)][k], v = Math.min(1.4, P.sens * band);
      worst = Math.max(worst, Math.abs(sc[0] / 100 * sw - u * P.width), Math.abs(sc[1] / 100 * sh / u - (0.04 + 2.2 * v)));
      const o = ae.run(l, 'ADBE Orientation', k), base = [960 + l.tg['ADBE Position'].val[0], 540, l.tg['ADBE Position'].val[2]], at = cam.tg['ADBE Position'].keys[k];
      assert.deepEqual(o.from.map(x => +x.toFixed(6)), base.map(x => +x.toFixed(6))); assert.deepEqual(o.at, [at[0], 540, at[2]], 'turned about y only, towards the camera');
      // the page's shader for a face whose normal points (level) at the camera: base * (0.3 + 0.7 * max(0, N . light)) + glow
      const pos = [P.ring * Math.sin(a), 0, P.ring * Math.cos(a)], eye = [C.cam_x[k], C.cam_y[k], C.cam_z[k]], Nv = normFix([eye[0] - pos[0], 0, eye[2] - pos[2]]);
      const lit = 0.3 + 0.7 * Math.max(0, Nv[0] * Ln[0] + Nv[2] * Ln[2]), g = 0.15 + 0.6 * v * (0.45 + 0.55 * Math.min(1, C.kick[k] + 0.3 * C.hat[k])), want = col.map(c => c * 0.55 * lit + c * g);
      const got = ae.run(l, 'fill', k); assert.equal(got[3], 1); worst = Math.max(worst, ...want.map((c, x) => Math.abs(c - got[x])));
    }
  });
  assert.ok(worst < 1e-3, 'the pillars are off by ' + worst);
  // the stars: every third of the page's 2400, at its place, facing the camera; on screen as wide as the page's dot and as bright, on frames before and after the lens change
  const stars = ae.main.list.filter(l => /^LYRA STAR /.test(l.name)), dots = ae.comps.filter(c => /^LYRA STAR /.test(c.name)), S = p.run('(() => { const S = g3StarData(); return { pos: Array.from(S.pos), pal: Array.from(S.pal), seed: Array.from(S.seed) }; })()');
  assert.equal(stars.length, 800); assert.ok(dots.length >= 1 && dots.length <= 5);
  for (const dc of dots) { const s = dc.list[0], i = +dc.name.slice(10) - 1; assert.deepEqual(s.source.color, rgbOf(L3.stars.palette[i])); assert.deepEqual(s.masks[0].ps['ADBE Mask Feather'].val, [32, 32]); }
  const DS = dots[0].width; worst = 0;
  for (const i of [0, 1, 400, 799]) {
    const l = stars[i], si = 3 * i, x = S.pos.slice(3 * si, 3 * si + 3);
    assert.equal(l.source, dots.find(c => c.name === 'LYRA STAR ' + (S.pal[si] + 1))); assert.equal(l.autoOrient, 'camera'); assert.equal(l.parent, N3);
    l.tg['ADBE Position'].val.forEach((v, c) => assert.ok(Math.abs(v - [u, -u, -u][c] * x[c]) < 0.1, `star ${i} axis ${c}`));
    for (const k of [0, 17, 33, 59]) {
      const tt = C.song_time[k], pg = p.run(`(() => { const o3 = Object.assign({}, opt, tlAt(song, ${tt}) || {}), F0 = features(${tt}), c = g3Cam(${tt}, o3, F0.kick), v = m4.look(c.eye, c.at), q = m4.pt(v, [${x}]);
        const sd = ${S.seed[si]}, s = 0.5 + 0.5 * Math.sin(${tt} * (0.7 + 2.3 * sd) + 40 * sd); return { size: 70 * ${H} / 1080 * (0.55 + 0.6 * s + 0.9 * F0.kick) / -q[2], shine: 0.3 + 0.7 * s }; })()`);
      const P0 = cam.tg['ADBE Position'].keys[k], Q0 = cam.tg['ADBE Anchor Point'].keys[k], zoom = cam.tg['ADBE Camera Zoom'].keys[k], f = normFix(Q0.map((q, c) => q - P0[c]));
      const X = [960 + l.tg['ADBE Position'].val[0], 540 + l.tg['ADBE Position'].val[1], l.tg['ADBE Position'].val[2]], depth = X.reduce((s, q, c) => s + (q - P0[c]) * f[c], 0);
      const sc = ae.run(l, 'ADBE Scale', k), onScreen = sc[0] / 100 * DS * zoom / depth;
      worst = Math.max(worst, Math.abs(onScreen / pg.size - 1), Math.abs(ae.run(l, 'ADBE Opacity', k) / 100 - pg.shine));
    }
  }
  assert.ok(worst < 2e-3, 'the stars are off by ' + worst);
  // the choices: no stars, a few, none of either; a filtered import without the bands
  let r = aeRun(dir, { stars: 0 }); assert.match(r.result, /16 pillars and 0 stars/); assert.equal(r.comps.filter(c => /^LYRA STAR/.test(c.name)).length, 0);
  r = aeRun(dir, { stars: 30 }); assert.equal(r.main.list.filter(l => /^LYRA STAR /.test(l.name)).length, 30);
  r = aeRun(dir, { layer3d: false }); assert.doesNotMatch(r.result, /LYRA 3D/); assert.equal(r.by('LYRA 3D'), undefined);
  r = aeRun(dir, { channels: ['song_time', 'kick', 'cam_*'] }); assert.match(r.result, /no pillars: LYRA DATA lacks band_01, band_02, band_03, band_04/); assert.match(r.result, /0 pillars and 800 stars/);
});
