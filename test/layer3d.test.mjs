// The 3D layer's stars and spectrum pillars in an export (meta.layer3d, src/js/80-gl3d.js g3Export) and, with LYRA_BPY set to a
// Python that has bpy, the stars and pillars that bridge/blender/lyra_blender.py builds from it (tools/check-blender-3d.py).
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPage } from '../mcp/test/page-harness.mjs';
import { structuredSong } from '../tools/synth.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
async function page() {
  const S = structuredSong(), p = await loadPage();
  p.world.sound = { getChannelData: () => S.samples, sampleRate: S.sr, numberOfChannels: 1, duration: S.duration }; p.withSong('made-up.wav');
  return p;
}
const own = v => structuredClone(v); // (the page's values come from another realm)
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
  p.run(`opt.g3 = 'on'; opt.sens = 1.3`);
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
  p.run(`opt.g3 = 'on'; opt.g3spin = 7; opt.g3pitch = 20; opt.sens = 1.6`);
  p.run(`window.lyraBridge.timeline({ cues: [{ at: 3, set: { g3fov: 70 }, ramp_bars: 1 }] })`); // (the stars' size follows the lens)
  fs.writeFileSync(path.join(dir, 'lyra-data.json'), p.run(`brPack({ fps: 10, from: 0, to: 6, w: 1920, h: 1080, bands: 8 })`).data);
  const r = spawnSync(process.env.LYRA_BPY, [path.join(ROOT, 'tools/check-blender-3d.py'), ROOT, dir], { encoding: 'utf8', cwd: os.tmpdir(), timeout: 300000 });
  assert.match(r.stdout, /CHECK OK/, r.stdout + r.stderr);
});
