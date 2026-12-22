// The 3D layer (src/js/80-gl3d.js): the camera's maths, the glTF 2.0 reader (a .glb and a .gltf made here, and the files it turns
// away with a reason), the settings and timeline cues, and a whole frame drawn through a stand-in WebGL2 that checks each call's
// arguments (the shaders themselves were checked with glslangValidator, see the note at the end). No browser, no GPU.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPage } from '../mcp/test/page-harness.mjs';
import { structuredSong } from '../tools/synth.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { boxGltf, skinGltf, skinCorners, RIG } from './box-gltf.mjs';

const near = (a, b, e = 1e-4) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);

test('the camera looks at its point from g3dist away, turns g3spin degrees a bar and is pushed in on the kick', async () => {
  const p = (await loadPage('g3=on&g3yaw=30&g3pitch=20&g3dist=8&g3h=1&g3spin=10&g3push=1')).withSong();
  p.run('F = null;');
  const c = p.run('g3Cam(0)'), vp = p.run(`(c => m4.mul(m4.persp(c.fovy, 16 / 9, 0.05, 200), m4.look(c.eye, c.at)))(g3Cam(0))`);
  near(Math.hypot(c.eye[0] - c.at[0], c.eye[1] - c.at[1], c.eye[2] - c.at[2]), 8); assert.deepEqual(Array.from(c.at), [0, 1, 0]);
  near(Math.asin((c.eye[1] - 1) / 8) * 180 / Math.PI, 20); near(Math.atan2(c.eye[0], c.eye[2]) * 180 / Math.PI, 30 + 10 * p.run('barOfT(0, song.map)'), 1e-3);
  p.world.__vp = vp; const mid = p.run('m4.pt(__vp, [0, 1, 0])'); near(mid[0], 0); near(mid[1], 0); assert.ok(mid[2] > -1 && mid[2] < 1);
  const bar = p.run('60 / song.map.bpm * meter().qBar'), c1 = p.run(`g3Cam(${3 * bar})`), c0 = p.run(`g3Cam(${2 * bar})`);
  near(c1.yaw - c0.yaw, 10, 1e-2); // one bar later: 10 degrees on
  p.run('F = { kick: 1, hi: 0, tt: 0 };'); assert.ok(p.run('g3Cam(0.01).dist') < 8 - 0.5); // a kick pushes it in
  p.run("setOpt('g3push', 0);"); near(p.run('g3Cam(0.01).dist'), 8);
  p.run("RMQ.matches = true; setOpt('g3push', 1);"); const still = p.run('g3Cam(5)'); near(still.dist, 8); near(still.yaw, 30); // reduced motion: no turn, no push
});

test('the matrices: a node\'s turn and scale, the normals\' matrix, and the box\'s faces turning anticlockwise from outside', async () => {
  const p = await loadPage();
  const q = p.run('m4.pt(m4.trs([1, 2, 3], [0, Math.SQRT1_2, 0, Math.SQRT1_2], [2, 2, 2]), [1, 0, 0])'); // 90 degrees round y: +x goes to -z
  near(q[0], 1); near(q[1], 2); near(q[2], 1);
  const n = p.run('Array.from(m4.nrm(m4.trs([0, 0, 0], [0, 0, 0, 1], [2, 4, 8])))'); near(n[0], 0.5); near(n[4], 0.25); near(n[8], 0.125);
  const b = p.run('g3Box()'), P = k => [0, 1, 2].map(c => b.pos[3 * k + c]);
  assert.equal(b.idx.length, 36);
  for (let t = 0; t < 36; t += 3) {
    const [a, c, d] = [b.idx[t], b.idx[t + 1], b.idx[t + 2]].map(P), u = a.map((x, i) => c[i] - x), v = a.map((x, i) => d[i] - x);
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], nn = [0, 1, 2].map(i => b.nrm[3 * b.idx[t] + i]);
    assert.ok(f[0] * nn[0] + f[1] * nn[1] + f[2] * nn[2] > 0, `triangle ${t / 3} turns the wrong way`);
  }
  assert.deepEqual([Math.min(...b.pos.filter((_, i) => i % 3 === 1)), Math.max(...b.pos.filter((_, i) => i % 3 === 1))], [0, 1]); // standing on the floor
});

test('glTF: a .glb and a .gltf with its data inside read the same; interleaved data, the node tree and the material', async () => {
  const p = await loadPage(); p.world.__glb = boxGltf(); p.world.__gltf = boxGltf({ glb: false });
  const a = p.run('g3Parse(__glb, "box.glb")'), b = p.run('g3Parse(__gltf, "box.gltf")');
  for (const m of [a, b]) {
    assert.equal(m.tris, 12); assert.equal(m.prims.length, 1);
    const pr = m.prims[0]; assert.deepEqual(Array.from(pr.base), [0.2, 0.4, 0.6, 1]); assert.deepEqual(Array.from(pr.emis), [0.5, 0, 0]);
    assert.equal(pr.pos.length, 72); assert.equal(pr.idx.length, 36); assert.deepEqual([pr.pos[0], pr.pos[1], pr.pos[2]], [1, -1, 1]);
    assert.deepEqual([pr.nrm[0], pr.nrm[1], pr.nrm[2]], [1, 0, 0]); // (the normals, read from the same interleaved view)
    for (let c = 0; c < 3; c++) { near(m.bounds.min[c], [8, -2, -2][c]); near(m.bounds.max[c], [12, 2, 2][c]); } // the parent's move and scale
    near(m.bounds.radius, Math.sqrt(12));
  }
  // a .gltf's text read from its bytes (a file dropped as bytes)
  p.world.__bytes = new TextEncoder().encode(boxGltf({ glb: false })); assert.equal(p.run('g3Parse(__bytes).tris'), 12);
  // no normals: worked out, one unit long
  const j = JSON.parse(boxGltf({ glb: false })); delete j.meshes[0].primitives[0].attributes.NORMAL; p.world.__nn = JSON.stringify(j);
  const nn = p.run('Array.from(g3Parse(__nn).prims[0].nrm)'); for (let k = 0; k < nn.length; k += 3) near(Math.hypot(nn[k], nn[k + 1], nn[k + 2]), 1);
  // fitted: 2.4 units round, centred, standing on the floor
  p.world.__m = a; const lo = p.run('m4.pt(m4.mul(g3Fit(__m, 1), __m.prims[0].m), [-1, -1, -1])'), hi = p.run('m4.pt(m4.mul(g3Fit(__m, 1), __m.prims[0].m), [1, 1, 1])');
  near(lo[1], 0); near((lo[0] + hi[0]) / 2, 0); near(Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2, 2.4);
});

test('glTF animation: its clips read, the three ways between keys, the node tree posed, and the clip played with the song', async () => {
  const p = (await loadPage('g3=on')).withSong(); p.world.__glb = boxGltf({ anim: true });
  const m = p.run('G3M.mod = g3Parse(__glb, "dance.glb")');
  assert.deepEqual([...m.clips].map(c => [c.name, c.index, c.len, c.ch.length]), [['Dance', 0, 2, 3], ['Spin', 1, 2, 1]]); assert.equal(m.animLeft, 1); // (the weights channel)
  assert.equal(m.prims[0].node, 1);
  const smp = (c, t) => [...p.run(`g3Sample(G3M.mod.clips[0].ch[${c}], ${t})`)];
  const q = smp(0, 0.5), h = Math.PI / 8; near(q[0], 0); near(q[1], Math.sin(h)); near(q[2], 0); near(q[3], Math.cos(h)); // LINEAR on a turn: the short way, 45 degrees
  near(smp(0, 1.5)[1], Math.sin(3 * h)); near(smp(0, 1.5)[3], Math.cos(3 * h));
  assert.deepEqual(smp(1, 0.99), [10, 0, 0]); assert.deepEqual(smp(1, 1), [10, 3, 0]); // STEP: the key until the next
  near(smp(2, 0.5)[0], 3); near(smp(2, 1)[0], 4); near(smp(2, 0.25)[0], 2 + 2 * (3 * 0.0625 - 2 * 0.015625)); // CUBICSPLINE with flat tangents: 2 + 2 (3u^2 - 2u^3)
  assert.deepEqual(smp(1, -1), [10, 0, 0]); assert.deepEqual(smp(0, 9).map(Math.round), [0, 1, 0, 0]); // (before the first key and after the last)
  // the tree posed at 1 s: the parent at y 3 and 4 times as large, the box turned 90 degrees round y
  const w = [...p.run('g3Pose(G3M.mod, G3M.mod.clips[0], 1)[1]')], wp = [...p.run('m4.mul(m4.trs([10, 3, 0], [0, 0, 0, 1], [4, 4, 4]), m4.trs([0, 0, 0], [0, Math.SQRT1_2, 0, Math.SQRT1_2], [1, 1, 1]))')];
  wp.forEach((v, i) => near(w[i], v));
  const rest = [...p.run('g3Pose(G3M.mod, G3M.mod.clips[1], 0)[0]')], rm = [...p.run('m4.trs([10, 0, 0], [0, 0, 0, 1], [2, 2, 2])')]; rest.forEach((v, i) => near(v, rm[i])); // (Spin leaves the parent alone)
  // with the song: loop at its own speed, or one loop over g3abars bars; off, reduced motion or no model: it stands
  const ca = t => p.run(`(c => c && [c.ci, c.t])(g3ClipAt(${t}))`);
  near(ca(5.3)[1], 1.3); assert.equal(ca(5.3)[0], 0);
  p.run("setOpt('g3clip', 2)"); assert.equal(ca(1)[0], 1); p.run("setOpt('g3clip', 9)"); assert.equal(ca(1)[0], 1); // (past the last: the last)
  p.run("setOpt('g3anim', 'bars'); setOpt('g3abars', 4)"); const bar = p.run('60 / song.map.bpm * meter().qBar');
  const b5 = p.run(`barOfT(${5 * bar}, song.map)`); near(ca(5 * bar)[1], (b5 / 4 * 2) % 2);
  near(ca(p.run('qTime(song.map.first + 2 * meter().qBar, song.map) + opt.offset / 1000'))[1], 1); // (the third bar's downbeat: half way round a 4-bar loop)
  near(ca(p.run('qTime(song.map.first + 4 * meter().qBar, song.map) + opt.offset / 1000'))[1], 0);
  p.run("setOpt('g3anim', 'off')"); assert.equal(ca(1), null);
  p.run("setOpt('g3anim', 'loop'); RMQ.matches = true"); assert.equal(ca(1), null); p.run('RMQ.matches = false');
  const d = await p.run('window.lyraBridge.g3({ at: 0.5 })');
  assert.deepEqual([...d.model.animations].map(a => [a.number, a.name, a.seconds, a.channels]), [[1, 'Dance', 2, 3], [2, 'Spin', 2, 1]]);
  assert.equal(d.model.animation_channels_left_out, 1); assert.deepEqual({ ...d.model.animation_now }, { number: 2, name: 'Spin', t: 0.5 });
  // the export: which clip and how far in, frame by frame, with the cues laid over (a cue at 1 s stops it)
  p.run("setOpt('g3clip', 1)"); p.run(`window.lyraBridge.timeline({ cues: [{ at: 1, set: { g3anim: 'off' } }] })`);
  const x = p.run('brData({ fps: 10, from: 0, to: 2, bands: 8 })');
  assert.deepEqual([...x.channels.model_clip.slice(0, 12)], [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0]); near(x.channels.model_t[7], 0.7); assert.equal(x.channels.model_t[15], 0);
  assert.deepEqual([...x.meta.camera.model.animations].map(a => ({ ...a })), [{ number: 1, name: 'Dance', gltf_index: 0, seconds: 2 }, { number: 2, name: 'Spin', gltf_index: 1, seconds: 2 }]);
  assert.match(x.meta.channels.model_t, /seconds into/);
  p.run('window.lyraBridge.timeline({ cues: [] })'); p.world.__still = boxGltf(); p.run('G3M.mod = g3Parse(__still, "box.glb")');
  assert.equal(p.run('g3ClipAt(1)'), null); assert.equal(p.run('brData({ fps: 10, from: 0, to: 1, bands: 8 })').channels.model_t, undefined); // (no animation: no channels)
});

test('glTF: the files it can\'t read are turned away with a reason', async () => {
  const p = await loadPage(), bad = (src, re) => { p.world.__x = src; assert.throws(() => p.run('g3Parse(__x)'), re); };
  const j = () => JSON.parse(boxGltf({ glb: false }));
  bad(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]), /not a glTF file/);
  bad(JSON.stringify({ ...j(), asset: { version: '1.0' } }), /not glTF 2\.0/);
  bad(JSON.stringify({ ...j(), extensionsRequired: ['KHR_draco_mesh_compression'] }), /KHR_draco_mesh_compression.*compress/);
  bad(JSON.stringify({ ...j(), buffers: [{ byteLength: 1000, uri: 'box.bin' }] }), /in another file \(box\.bin\)/);
  bad(boxGltf({ glb: false, mode: 1 }), /no triangles \(only points or lines\)/);
  bad(JSON.stringify({ ...j(), meshes: [] , nodes: [{}] }), /no meshes/);
  const cut = j(); cut.accessors[2].count = 400; bad(JSON.stringify(cut), /runs past its data/);
  const sp = j(); sp.accessors[0].sparse = { count: 1 }; bad(JSON.stringify(sp), /sparse/);
  const g = boxGltf(); new DataView(g.buffer).setUint32(4, 1, true); bad(g, /version 1; only 2/);
});

test('the 3D settings: valid values, and the timeline\'s cues can move the camera', async () => {
  const p = (await loadPage()).withSong();
  assert.equal(p.run("pFix('g3', 'ON')"), 'on'); assert.equal(p.run("pFix('g3', 'maybe')"), 'off'); assert.equal(p.run("pFix('g3pos', 'front')"), 'front');
  assert.equal(p.run("pFix('g3yaw', 999)"), 360); assert.equal(p.run("pFix('g3fov', 5)"), 15); assert.equal(p.run("pFix('g3stars', '0')"), 0); assert.equal(p.run("pFix('g3bars', 'x')"), 1);
  assert.equal(p.run("pFix('g3form', 'bars')"), 'rings'); assert.equal(p.run("pFix('g3form', 'STRINGS')"), 'strings'); assert.equal(p.run("pFix('g3form', 'nope')"), 'auto'); // (the pillars read as the rings)
  assert.equal(p.run("pFix('g3dist', '7.12345')"), 7.123);
  const r = p.run("window.lyraBridge.timeline({ cues: [{ at: { bar: 2 }, set: { g3: 'on', g3yaw: 90, g3dist: 5 }, ramp_bars: 1 }] })");
  assert.equal(r.cues.length, 1);
  const t2 = p.run('tlResolved(song)[0].t'), bar = p.run('60 / song.map.bpm * meter().qBar');
  p.world.__t = t2 + 2 * bar; const o = p.run('tlAt(song, __t)'); assert.equal(o.g3yaw, 90); assert.equal(o.g3dist, 5); assert.equal(o.g3, 'on');
  assert.throws(() => p.run("window.lyraBridge.timeline({ cues: [{ at: 1, set: { g3nope: 1 } }] })"), /can't change on the timeline/);
});

// ---- a stand-in WebGL2: every call's arguments checked against what the call takes ----
function fakeGl(calls) {
  const C = { VERTEX_SHADER: 35633, FRAGMENT_SHADER: 35632, COMPILE_STATUS: 35713, LINK_STATUS: 35714, ACTIVE_UNIFORMS: 35718, ARRAY_BUFFER: 34962, ELEMENT_ARRAY_BUFFER: 34963, STATIC_DRAW: 35044,
    FLOAT: 5126, TRIANGLES: 4, POINTS: 0, UNSIGNED_INT: 5125, BLEND: 3042, ONE: 1, ONE_MINUS_SRC_ALPHA: 771, DEPTH_TEST: 2929, LEQUAL: 515, CULL_FACE: 2884, BACK: 1029,
    COLOR_BUFFER_BIT: 16384, DEPTH_BUFFER_BIT: 256, TEXTURE0: 33984, TEXTURE_2D: 3553, DYNAMIC_DRAW: 35048 };
  const uniforms = new Map(); let prog = null, vao = null, src = {};
  const want = { // name: [arguments, check]
    uniformMatrix4fv: (l, t, v) => l && t === false && v.length === 16 && Array.from(v).every(Number.isFinite), uniformMatrix3fv: (l, t, v) => l && t === false && v.length === 9 && Array.from(v).every(Number.isFinite),
    uniform4fv: (l, v) => l && v.length === 4 && Array.from(v).every(Number.isFinite), uniform3fv: (l, v) => l && v.length > 0 && v.length % 3 === 0 && Array.from(v).every(Number.isFinite),
    uniform1f: (l, x) => l && Number.isFinite(x), uniform1i: (l, x) => l && Number.isInteger(x),
    drawElements: (m, n, t, o) => vao && prog && m === 4 && n > 0 && t === C.UNSIGNED_INT && o === 0, drawArrays: (m, f, n) => vao && prog && [0, 4].includes(m) && n > 0,
    vertexAttribPointer: (loc, n, t) => [0, 1, 2, 3, 4].includes(loc) && n >= 2 && n <= 4 && t === C.FLOAT,
    bufferData: (t, d, u) => [C.ARRAY_BUFFER, C.ELEMENT_ARRAY_BUFFER].includes(t) && ArrayBuffer.isView(d) && d.length > 0 && (u === C.STATIC_DRAW || u === C.DYNAMIC_DRAW && t === C.ARRAY_BUFFER),
    bufferSubData: (t, o, d) => t === C.ARRAY_BUFFER && o === 0 && ArrayBuffer.isView(d) && d.length > 0 && Array.from(d).every(Number.isFinite),
    viewport: (x, y, w, h) => x === 0 && y === 0 && w >= 16 && h >= 16,
  };
  class WebGL2RenderingContext {}
  const gl = Object.assign(Object.create(WebGL2RenderingContext.prototype), C, {
    createShader: t => ({ t }), shaderSource: (s, x) => { s.src = x; src[s.t] = x; }, compileShader() {}, getShaderParameter: () => true, getShaderInfoLog: () => '',
    createProgram: () => ({ sh: [] }), attachShader: (p, s) => p.sh.push(s), linkProgram() {}, getProgramInfoLog: () => '',
    getProgramParameter: (p, k) => k === C.ACTIVE_UNIFORMS ? (p.names = [...new Set(p.sh.flatMap(s => [...s.src.matchAll(/uniform \w+ ([\w, ]+(?:\[\d+\])?);/g)].flatMap(m => m[1].split(/,\s*/).map(x => x.replace(/\[\d+\]$/, '[0]')))))]).length : true,
    getActiveUniform: (p, i) => ({ name: p.names[i] }), getUniformLocation: (p, n) => { const l = { n }; uniforms.set(l, n); return l; },
    useProgram: p => { prog = p; }, bindVertexArray: v => { vao = v; }, createVertexArray: () => ({}), createBuffer: () => ({}), bindBuffer() {}, enableVertexAttribArray() {}, disableVertexAttribArray() {}, vertexAttrib2f() {},
    clearColor() {}, clear() {}, enable() {}, disable() {}, blendFunc() {}, depthFunc() {}, depthMask() {}, cullFace() {}, activeTexture() {}, bindTexture() {},
  });
  for (const k in want) if (!gl[k]) gl[k] = () => {};
  const rec = new Proxy(gl, { get(o, k) { const f = o[k]; if (typeof f !== 'function' || k === 'constructor') return f;
    return (...a) => { calls.push([k, a]); if (want[k] && !want[k](...a)) throw new Error(`${k}(${a.map(x => ArrayBuffer.isView(x) ? `[${x.length}]` : JSON.stringify(x)).join(', ')})`); return f(...a); }; } });
  return { gl: rec, WebGL2RenderingContext, uniforms, src };
}

test('a frame with the 3D layer on: stars, 128 pillars and the model drawn through WebGL2, then laid into the view (the pillars, no longer offered since 2026-12-20, drawn by their code kept)', async () => {
  const p = (await loadPage('g3=on&g3pos=front')).withSong(), calls = [], f = fakeGl(calls);
  p.run("g3Form = () => 'bars'; for (const k of [].concat(...Object.values(G3X))) opt[k] = 0;"); // (the background's other things: their own test)
  p.world.WebGL2RenderingContext = f.WebGL2RenderingContext;
  const mkCanvas = p.doc.createElement; p.doc.createElement = n => { const c = mkCanvas(n); if (n === 'canvas') { const g2 = c.getContext; c.getContext = (t, o) => t === 'webgl2' ? (c.glOpts = o, f.gl) : g2(t, o); } return c; };
  p.run("G3.bad = '';"); // (the page drew its first frame on loading, before this browser had WebGL2)
  p.world.__glb = boxGltf(); await p.run('g3SetModel(new Blob([__glb]), "box.glb", false)');
  const laid = []; p.run('ctx').drawImage = (...a) => laid.push(a);
  p.run('F = features(4); frameView(1920, 1080); render();');
  assert.equal(p.run('G3.bad'), '');
  const n = k => calls.filter(c => c[0] === k);
  assert.equal(n('drawElements').length, 128 + 1); // the pillars and the box
  assert.deepEqual(n('drawArrays').map(c => [c[1][0], c[1][2]]), [[0, 2400]]); // the stars, as points
  assert.equal(n('viewport').length, 1);
  const g = p.run('G3.cv'); assert.ok(laid.some(a => a[0] === g && a.length === 5), 'the 3D picture is laid into the view: ' + laid.map(a => (a[0] && a[0].name) + '/' + a.length).join(' '));
  assert.equal(g.glOpts.premultipliedAlpha, true);
  const named = [...f.uniforms.values()]; for (const u of ['vp', 'm', 'nm', 'base', 'emis', 'eye', 'ink', 'glow', 'useTex', 'fogN', 'fogF', 'px', 'tw', 'kick']) assert.ok(named.includes(u), u); // (each uniform found in its program)
  // the layer at 'back' draws nothing when it is set 'front', and nothing at all when off
  calls.length = 0; p.run("setOpt('g3', 'off'); render();"); assert.equal(n('drawElements').length, 0);
  // the bridge's account
  p.run("setOpt('g3', 'on');"); const d = await p.run('window.lyraBridge.g3({ at: 3 })');
  assert.equal(d.on, true); assert.equal(d.webgl2, true); assert.equal(d.model.name, 'box.glb'); assert.equal(d.model.triangles, 12); assert.equal(d.camera.t, 3);
  // a model with its own animation: drawn where the clip has its node at the frame's time
  p.world.__anim = boxGltf({ anim: true }); await p.run('g3SetModel(new Blob([__anim]), "dance.glb", false)');
  calls.length = 0; p.run('F = features(4.5); render();');
  const ms = calls.filter(c => c[0] === 'uniformMatrix4fv' && c[1][0] && c[1][0].n === 'm'), last = [...ms[ms.length - 1][1][2]];
  const want = [...p.run(`(() => { const b = 1 + 0.04 * +opt.g3push * F.kick, mb = m4.mul(Float32Array.of(b, 0, 0, 0, 0, b, 0, 0, 0, 0, b, 0, 0, 0, 0, 1), g3Fit(G3M.mod, +opt.g3msize));
    return m4.mul(mb, g3Pose(G3M.mod, G3M.mod.clips[0], ${p.run('F.tt')} % 2)[1]); })()`)];
  want.forEach((v, i) => near(last[i], v)); assert.ok(Math.abs(last[0] - p.run('m4.mul(g3Fit(G3M.mod, 1), G3M.mod.prims[0].m)')[0]) > 1e-3, 'posed, not as it stands');
  const cleared = await p.run('window.lyraBridge.g3({ clear_model: true })'); assert.equal(cleared.model, null);
});

test('the spectrum as strings or rings (g3form; 83-gl3d-forms.js): bands turned to the camera and lights, drawn through WebGL2 in place of the pillars', async () => {
  for (const [q, form, lights] of [['', 'rings', 15], ['&look=cute', 'rings', 15], ['&look=star', 'rings', 15], ['&look=star&g3form=strings', 'strings', 21], ['&g3form=strings', 'rings', 15], ['&look=cute&g3form=strings', 'rings', 15], ['&g3form=bars', 'rings', 15]]) {
    const p = (await loadPage('g3=on&g3pos=front' + q)).withSong(), calls = [], f = fakeGl(calls);
    p.world.WebGL2RenderingContext = f.WebGL2RenderingContext;
    const mkCanvas = p.doc.createElement; p.doc.createElement = n => { const c = mkCanvas(n); if (n === 'canvas') { const g2 = c.getContext; c.getContext = (t, o) => t === 'webgl2' ? (c.glOpts = o, f.gl) : g2(t, o); } return c; };
    p.run("G3.bad = ''; for (const k of [].concat(...Object.values(G3X))) opt[k] = 0;"); p.run('F = features(4); frameView(1920, 1080); render();'); // (the background's other things: their own test)
    assert.equal(p.run('G3.bad'), ''); assert.equal(p.run('g3Form()'), form, q);
    const n = k => calls.filter(c => c[0] === k), sh = p.run('g3Shapes(F.tt, F.kick)'), segs = sh.lines.reduce((s, L) => s + (L.pts.length - 1) * (L.halo > 0 ? 12 : 6), 0);
    assert.equal(n('drawElements').length, 0, 'no pillars'); assert.equal(sh.lights.length, lights);
    assert.deepEqual(n('drawArrays').map(c => [c[1][0], c[1][2]]), [[4, segs], [0, lights], [0, 2400]], q); // the bands, the lights, the stars
    assert.ok(n('bufferData').some(c => c[1][2] === f.gl.DYNAMIC_DRAW));
    const named = [...f.uniforms.values()]; for (const u of ['vp', 'px']) assert.ok(named.includes(u), u);
    p.run("setOpt('g3bars', 0); render();"); calls.length = 0; p.run('render();'); assert.deepEqual(n('drawArrays').map(c => c[1][2]), [2400], 'the spectrum off: the stars alone');
  }
});

test('the strings: falling from Vega to the bridge in one plane, ringing as a string with its bands, still with reduced motion; the rings: round their middle, turning, their lights running', async () => {
  const p = (await loadPage('g3=on&look=star&g3form=strings')).withSong(), J = v => JSON.parse(JSON.stringify(v)); // (the page's values come from another realm)
  p.run('render();'); assert.equal(p.run('g3Form()'), 'strings');
  p.run('F = features(6); songBands(F.tt);');
  const S = J(p.run('Array.from({ length: 7 }, (_, k) => g3String(k))')), G = J(p.run('G3S')), fan = J(p.run('g3Fan()')), nrm = [0, fan.down[2], -fan.down[1]]; // (the plane's normal: right x down)
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => a.map((v, i) => v - b[i]);
  for (const s of S) { // from Vega to its foot on the bridge, in the plane; quivering in the plane, square to the string
    assert.deepEqual(s.from, G.vega); near(Math.hypot(...sub(s.to, s.from)), G.len); near(dot(sub(s.to, G.vega), nrm), 0); near(dot(s.side, nrm), 0); near(dot(s.side, sub(s.to, s.from)), 0); near(Math.hypot(...s.side), 1); }
  assert.ok(S.every((s, k) => k === 0 || s.to[0] > S[k - 1].to[0]), 'from the left'); assert.ok(S.every(s => s.to[1] < G.vega[1] - 3), 'falling from Vega above the middle');
  assert.ok(S[3].to[2] > G.vega[2] + 1, 'the plane leans back: the bridge\'s middle comes towards the camera');
  const groups = p.run('g3Groups(64, 7)'); assert.deepEqual(J(groups).flat(), Array.from({ length: 64 }, (_, i) => i)); // (every band in one group)
  assert.deepEqual(J(p.run('g3Groups(8, 7)')).map(g => g.length), [1, 1, 1, 1, 1, 1, 2]);
  for (const tt of [6, 6.13]) {
    const sh = J(p.run(`g3Shapes(${tt}, 0)`)); assert.equal(sh.lines.length, 8, 'seven strings and the bridge'); assert.equal(sh.lights.length, S.reduce((n, s) => n + s.h - 1, 0) + 7 + 3, 'still points, pegs, Vega and its two');
    for (let k = 0; k < 7; k++) { const L = sh.lines[k].pts, s = S[k], e = p.run(`g3Level(g3Groups(NBAND, 7)[${k}])`), q = G.amp * e * Math.cos(2 * Math.PI * s.rate * tt + s.phase);
      for (let i = 0; i < 3; i++) { near(L[0][i], s.from[i]); near(L[96][i], s.to[i]); } // (the ends stay where they are tied)
      const w = q * Math.sin(Math.PI * s.h * 0.25); for (let i = 0; i < 3; i++) near(L[24][i], s.from[i] + (s.to[i] - s.from[i]) * 0.25 + w * s.side[i]);
      assert.ok(L.every(pt => Math.abs(dot(sub(pt, G.vega), nrm)) < 1e-9), 'in the plane'); }
    const br = sh.lines[7].pts; assert.equal(br.length, G.bridgeSegs + 1); for (const pt of br) near(Math.hypot(...sub(pt, G.vega)), G.len);
    const vg = sh.lights.find(L => Math.hypot(...sub(L.p, G.vega)) < 1e-9); assert.ok(vg && vg.size >= 0.55, 'Vega');
  }
  assert.ok(p.run('g3Shapes(6, 0).lines.slice(0, 7).some(L => Math.abs(L.pts[24][1] - L.pts[0][1]) > 1e-3)'), 'the strings ring');
  p.run('RMQ.matches = true;'); const st = p.run('[g3Shapes(6, 0), g3Shapes(9, 0)]'); assert.deepEqual(J(st[0].lines), J(st[1].lines), 'reduced motion: the strings stand still'); p.run('RMQ.matches = false;');
  // the rings
  p.run("setOpt('g3form', 'rings');");
  const R = p.run('G3R'), C = p.run('G3RC');
  for (const [i, r] of R.entries()) for (const tt of [0, 7.5]) for (const th of [0, 1, 2.5]) { const q = p.run(`g3RingPt(G3R[${i}], ${th}, ${tt})`); near(Math.hypot(q[0] - C[0], q[1] - C[1], q[2] - C[2]), r.r); }
  const a0 = p.run('g3RingPt(G3R[1], 0, 0)'), a1 = p.run('g3RingPt(G3R[1], 0, 10)'); near(a1[1], a0[1]); // (turned about the upright: the height stays)
  near(Math.atan2(a1[0] - C[0], a1[2] - C[2]) - Math.atan2(a0[0] - C[0], a0[2] - C[2]), -60 * Math.PI / 180, 1e-6); // (-6 degrees a second, 10 seconds; positive from +z towards +x)
  const sh = p.run('g3Shapes(3, 0)'); assert.equal(sh.form, 'rings'); assert.equal(sh.lines.length, 5 + 72, 'five rings and the outer one\'s degree marks');
  near(sh.lights[0].p[0], p.run('g3RingPt(G3R[0], g3BeadAt(0, 0, 3), 3)')[0]);
  p.run("setOpt('look', 'cute');"); p.run('render();'); const cu = p.run('g3Shapes(3, 0)'); assert.equal(cu.lines.length, 5, 'no marks in the cute look'); assert.ok(cu.lights.every(L => L.star));
  assert.ok(cu.lines[0].w > sh.lines[0].w, 'the cute look\'s rings are thicker');
});

// ---- glTF skins: a column on two joints (test/box-gltf.mjs), its corners by hand against the page's, then drawn ----
test('glTF skins: a skinned mesh is bent by its joints as the clip plays, its own node left out, and its points sent to the card again only when the pose changes', async () => {
  const p = (await loadPage('g3=on&g3pos=front')).withSong(), calls = [], f = fakeGl(calls), S45 = Math.SQRT1_2;
  const close = (got, want, tol = 1e-5) => { const g = Array.from(got), w = want.flat(); assert.equal(g.length, w.length); g.forEach((v, i) => assert.ok(Math.abs(v - w[i]) < tol, `point ${Math.floor(i / 3)}: ${v} against ${w[i]}`)); };
  p.world.__g = skinGltf({ meshMove: [0, 0, 5] }); p.run('__m = g3Parse(__g, "rig.glb")');
  assert.equal(p.run('JSON.stringify(__m.skins.map(s => [...s.joints]))'), '[[1,2]]');
  assert.equal(p.run('__m.prims[0].inf.length'), 1); assert.deepEqual([...p.run('__m.prims[0].m')], [...p.run('m4.id()')]); // (the mesh node moved 5: left out)
  close(p.run('__m.prims[0].rest.pos'), skinCorners()); // (its joints where the nodes stand: the bind pose, so the points as they are)
  assert.deepEqual([...p.run('__m.bounds.min')].map(v => Math.round(v * 1e4) / 1e4), [1.317, 0, -0.683]); assert.equal(p.run('__m.bounds.max[1]'), 2);
  const at = (ci, t) => p.run(`g3Skin(__m.prims[0], __m.skins[0], g3Pose(__m, __m.clips[${ci}], ${t})).pos`);
  close(at(0, 1), skinCorners([0, 0.5, 0, Math.sqrt(3) / 2], [0, 0, S45, S45])); // Bend at 1 s: Hip 60 degrees round y, Knee 90 round z
  close(at(0, 0.5), skinCorners([0, Math.sin(Math.PI / 12), 0, Math.cos(Math.PI / 12)], [0, 0, Math.sin(Math.PI / 8), Math.cos(Math.PI / 8)])); // (half way: along the arc)
  close(at(1, 1.5), skinCorners([0, 0, 0, 1], [Math.sin(Math.PI / 16), 0, 0, Math.cos(Math.PI / 16)], [0, 0.5, 0])); // Lift: Hip stepped up, Knee half way to 45 round x
  // the weights made to add up to 1, and a point with none left where it is
  p.run('__w = { pos: Float32Array.of(1, 2, 3, 4, 5, 6), nrm: Float32Array.of(0, 1, 0, 0, 1, 0), inf: [[Uint32Array.of(0, 0, 0, 0, 0, 0, 0, 0), Float32Array.of(2, 0, 0, 0, 0, 0, 0, 0)]] }');
  close(p.run('g3Skin(__w, { joints: [0], ibm: [m4.id()] }, [m4.trs([10, 0, 0])]).pos'), [[11, 2, 3], [4, 5, 6]]);
  p.world.__bad = JSON.stringify(Object.assign(JSON.parse(skinGltf({ glb: false })), { skins: [{ joints: [9] }] }));
  assert.throws(() => p.run('g3Parse(__bad)'), /skin 0 names a joint that is not there/);
  // drawn: the points posed for the frame, sent again only when the pose changes; the mesh's matrix the fit alone
  p.world.WebGL2RenderingContext = f.WebGL2RenderingContext;
  const mkCanvas = p.doc.createElement; p.doc.createElement = n => { const c = mkCanvas(n); if (n === 'canvas') { const g2 = c.getContext; c.getContext = (t, o) => t === 'webgl2' ? f.gl : g2(t, o); } return c; };
  p.run("G3.bad = '';"); await p.run('g3SetModel(new Blob([__g]), "rig.glb", false)');
  const subs = () => calls.filter(c => c[0] === 'bufferSubData').map(c => Array.from(c[1][2]));
  calls.length = 0; p.run('F = features(4.5); frameView(1920, 1080); render();');
  assert.ok(calls.some(c => c[0] === 'bufferData' && c[1][2] === 35048), 'its points kept where they can change');
  const ca = p.run('g3ClipAt(F.tt)'); assert.equal(ca.ci, 0); const want = p.run(`g3Skin(G3M.mod.prims[0], G3M.mod.skins[0], g3Pose(G3M.mod, G3M.mod.clips[0], ${ca.t}))`);
  const sent = subs(); assert.equal(sent.length, 2); close(sent[0], [...want.pos].reduce((a, v, i) => (i % 3 ? a[a.length - 1].push(v) : a.push([v]), a), []), 1e-6);
  const ms = calls.filter(c => c[0] === 'uniformMatrix4fv' && c[1][0] && c[1][0].n === 'm'), last = [...ms[ms.length - 1][1][2]];
  const mb = [...p.run('(() => { const b = 1 + 0.04 * +opt.g3push * F.kick; return m4.mul(Float32Array.of(b, 0, 0, 0, 0, b, 0, 0, 0, 0, b, 0, 0, 0, 0, 1), g3Fit(G3M.mod, +opt.g3msize)); })()')];
  mb.forEach((v, i) => assert.ok(Math.abs(last[i] - v) < 1e-6, `matrix ${i}`));
  calls.length = 0; p.run('render();'); assert.equal(subs().length, 0, 'the same pose: nothing sent again');
  calls.length = 0; p.run("setOpt('g3anim', 'off'); render();"); close(subs()[0], skinCorners(), 1e-5); // (no clip: back as it stands)
  p.world.__r = skinGltf({ restPose: true }); p.run('__m = g3Parse(__r, "rig.glb")'); // joints standing turned: as they stand, and a clip that leaves Hip's turn alone keeps it
  close(p.run('__m.prims[0].rest.pos'), skinCorners(RIG.hipRest, RIG.kneeRest)); close(at(1, 1.5), skinCorners(RIG.hipRest, [Math.sin(Math.PI / 16), 0, 0, Math.cos(Math.PI / 16)], [0, 0.5, 0]));
  const d = await p.run('window.lyraBridge.g3({})'); assert.equal(d.model.skins, 1); assert.equal(d.model.skinned_meshes, 1);
  assert.deepEqual([...d.model.animations].map(a => a.name), ['Bend', 'Lift']);
  p.world.__b = boxGltf(); await p.run('g3SetModel(new Blob([__b]), "box.glb", false)'); assert.equal((await p.run('window.lyraBridge.g3({})')).model.skins, undefined);
});

test('no WebGL2 here: the layer is left out with a reason, and the frame is drawn as before', async () => {
  const p = (await loadPage('g3=on')).withSong(), before = (await loadPage()).withSong();
  for (const q of [p, before]) q.run('F = features(4); frameView(1920, 1080); render();');
  assert.equal(p.run('G3.bad'), 'this browser has no WebGL2');
  const d = await p.run('window.lyraBridge.g3({})'); assert.equal(d.webgl2, false); assert.match(d.why_not, /no WebGL2/);
  await assert.rejects(p.run('window.lyraBridge.g3({ model: { base64: "AAAA", name: "x.glb" } })'), /Could not read x\.glb: not a glTF file/);
});
// The shaders (G3VS_P, G3FS_P, G3VS_M, G3FS_M) pass glslangValidator 15.1 as GLSL ES 3.00 (checked 2026-12-17; not run here,
// since the tool is not part of the tests' setup). A real browser and GPU are still the last word.

test('the data export carries the camera, frame by frame, with the cues laid over it, and where the model sits', async () => {
  const S = structuredSong(), p = await loadPage();
  p.world.sound = { getChannelData: () => S.samples, sampleRate: S.sr, numberOfChannels: 1, duration: S.duration }; p.withSong('made-up.wav');
  let d = p.run(`brData({ fps: 10, from: 0, to: 8, bands: 8 })`);
  assert.equal(d.channels.cam_x, undefined, 'no camera while the 3D layer is off'); assert.equal(d.meta.camera, undefined);
  d = p.run(`brData({ fps: 10, from: 0, to: 8, bands: 8, camera: true })`);
  for (const k of ['cam_x', 'cam_y', 'cam_z', 'cam_aim_x', 'cam_aim_y', 'cam_aim_z', 'cam_fov']) { assert.equal(d.channels[k].length, 80, k); assert.ok(d.meta.channels[k].length > 10, k); }
  const k = 37, tt = d.channels.song_time[k], c = p.run(`g3Cam(${tt}, opt, features(${tt}).kick)`), r4 = v => Math.round(v * 1e4) / 1e4;
  assert.deepEqual([d.channels.cam_x[k], d.channels.cam_y[k], d.channels.cam_z[k]], [...c.eye].map(r4)); // (spread: the page's arrays come from another realm)
  assert.deepEqual([d.channels.cam_aim_x[k], d.channels.cam_aim_y[k], d.channels.cam_aim_z[k]], [...c.at].map(r4));
  assert.equal(d.channels.cam_fov[k], 45); assert.match(d.meta.camera.space, /Blender: \(x, -z, y\)/); assert.equal(d.meta.camera.model, null);
  p.run(`opt.g3 = 'on'; opt.g3spin = 0; opt.g3push = 0`); // (on: the camera comes without asking; still, so a cue's effect reads plainly)
  p.run(`window.lyraBridge.timeline({ cues: [{ at: 4, set: { g3yaw: 90, g3dist: 5, g3fov: 60 } }] })`);
  d = p.run(`brData({ fps: 10, from: 0, to: 8, bands: 8 })`);
  const near = (a, b) => Math.abs(a - b) < 2e-4, e0 = [d.channels.cam_x[5], d.channels.cam_z[5]], e1 = [d.channels.cam_x[70], d.channels.cam_z[70]];
  assert.ok(near(e0[0], 0) && e0[1] > 8, 'before the cue: in front, 9 away (' + e0 + ')');
  assert.ok(e1[0] > 4 && near(e1[1], 0), 'after it: turned 90 degrees, 5 away (' + e1 + ')'); assert.equal(d.channels.cam_fov[70], 60);
  p.world.__glb = boxGltf(); await p.run('g3SetModel(new Blob([__glb]), "Box.glb", false)');
  d = p.run(`brData({ fps: 10, from: 0, to: 1, bands: 8 })`);
  const f = p.run(`g3FitOf(G3M.mod, 1)`);
  assert.equal(d.meta.camera.model.name, 'Box.glb'); assert.equal(d.meta.camera.model.scale, r4(f.scale)); assert.deepEqual([...d.meta.camera.model.move], [...f.move].map(r4));
});

// ---- After Effects and Blender: the camera they build sees what the page sees. One export (the moved, scaled box on the 3D layer, the
// camera turning and pushed in by a cue), then the model's corners through the page's own matrices against the same corners through
// the camera that bridge/ae/lyra_ae.jsx makes (in a stand-in for After Effects' object model, with a two-node camera's projection)
// and, with LYRA_BPY set to a Python that has bpy, the camera that bridge/blender/lyra_blender.py makes (tools/check-blender-camera.py) ----
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
let EXP = null;
async function cameraExport() {
  if (EXP) return EXP;
  const S = structuredSong(), p = await loadPage(), W = 1920, H = 1080, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-cam-'));
  p.world.sound = { getChannelData: () => S.samples, sampleRate: S.sr, numberOfChannels: 1, duration: S.duration }; p.withSong('made-up.wav');
  const glb = boxGltf(); fs.writeFileSync(path.join(dir, 'model.glb'), glb); p.world.__glb = glb;
  await p.run('g3SetModel(new Blob([__glb]), "model.glb", false)');
  p.run(`opt.g3 = 'on'; opt.g3spin = 7; opt.g3pitch = 20; opt.g3h = 0.8`);
  p.run(`window.lyraBridge.timeline({ cues: [{ at: 3, set: { g3fov: 70, g3dist: 6 }, ramp_bars: 1 }] })`);
  const pk = p.run(`brPack({ fps: 10, from: 0, to: 6, w: ${W}, h: ${H}, bands: 8, camera: true })`), d = JSON.parse(pk.data), checks = [];
  fs.writeFileSync(path.join(dir, 'lyra-data.json'), pk.data);
  for (const k of [0, 17, 33, 59]) {
    const tt = d.channels.song_time[k];
    checks.push({ frame: k, pts: p.run(`(() => { const o3 = Object.assign({}, opt, tlAt(song, ${tt}) || {}), c = g3Cam(${tt}, o3, features(${tt}).kick);
      const vp = m4.mul(m4.persp(c.fovy, ${W / H}, 0.05, 200), m4.look(c.eye, c.at)), M = g3Fit(G3M.mod, +opt.g3msize), b = G3M.mod.bounds, pts = [];
      for (const x of [b.min[0], b.max[0]]) for (const y of [b.min[1], b.max[1]]) for (const z of [b.min[2], b.max[2]]) { const w = m4.pt(M, [x, y, z]); pts.push({ world: Array.from(w), ndc: Array.from(m4.pt(vp, w)) }); }
      return JSON.parse(JSON.stringify(pts)); })()`) });
  }
  fs.writeFileSync(path.join(dir, 'page-view.json'), JSON.stringify({ W, H, checks }));
  return (EXP = { dir, d, checks, W, H });
}

test('After Effects: the script builds a two-node camera that sees the model where the page saw it, and keeps the camera\'s numbers as they are', async () => {
  const { dir, d, checks } = await cameraExport(), log = { cams: [], sliders: {} };
  assert.equal(d.meta.camera.aspect, 1.7778); assert.equal(d.meta.camera.model.across, 4.8);
  const prop = () => { const q = { keys: null, setValuesAtTimes(t, v) { assert.equal(t.length, v.length); q.keys = v; }, setValueAtTime() {}, nearestKeyIndex: () => 1, setInterpolationTypeAtKey() {} }; return q; };
  const camLayer = () => { const g = { 'ADBE Anchor Point': prop(), 'ADBE Position': prop() }, o = { 'ADBE Camera Zoom': prop() };
    const L = { g, o, property(m) { if (m === 'ADBE Transform Group') return { property: k => g[k] }; if (m === 'ADBE Camera Options Group') return { property: k => o[k] }; throw new Error('no ' + m); } };
    log.cams.push(L); return L; };
  const nullLayer = () => { const fx = {}; return { property: () => ({ property: n => fx[n],
    addProperty() { const sl = prop(), e = { property: () => sl }; return new Proxy(e, { set(t, k, v) { t[k] = v; if (k === 'name') { fx[v] = e; log.sliders[v] = sl; } return true; } }); } }) }; };
  const comp = { layers: { add: () => ({}), addNull: nullLayer, addCamera: camLayer }, markerProperty: { setValueAtTime() {} }, openInViewer() {} };
  class File { constructor(p) { this.fsName = p; this.name = path.basename(p); } get exists() { return fs.existsSync(this.fsName); } get parent() { return { fsName: path.dirname(this.fsName) }; } open() { return true; } read() { return fs.readFileSync(this.fsName, 'utf8'); } close() {} }
  class Folder { constructor(p) { this.fsName = p; } get exists() { return fs.existsSync(this.fsName) && fs.statSync(this.fsName).isDirectory(); } }
  const ctx = vm.createContext({ $: { global: { LYRA: { data: dir, quiet: true } } }, File, Folder, ImportOptions: class {}, MarkerValue: class {}, KeyframeInterpolationType: { HOLD: 1 }, AlphaMode: {}, alert() {},
    app: { project: { items: { addFolder: () => ({}), addComp: (nm, w, h, pa, du, f) => Object.assign(comp, { name: nm, width: w, height: h, frameRate: f, duration: du }) }, importFile: () => ({ mainSource: {} }) }, beginUndoGroup() {}, endUndoGroup() {}, newProject() {} } });
  const res = vm.runInContext(fs.readFileSync(path.join(ROOT, 'bridge/ae/lyra_ae.jsx'), 'utf8'), ctx);
  assert.match(res, /^LYRA OK: .*the camera "LYRA CAMERA".*the model model\.glb was on the 3D layer: .*x 960, y 540, z 0.*480 pixels from corner to corner/);
  assert.equal(log.cams.length, 1); assert.equal(log.sliders.cam_x.keys[5], d.channels.cam_x[5], 'the camera\'s sliders are not scaled by 100');
  const C = log.cams[0], cx = comp.width / 2, cy = comp.height / 2, u = 100;
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm = a => a.map(v => v / Math.hypot(...a));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let worst = 0;
  for (const c of checks) {
    const k = c.frame, P = C.g['ADBE Position'].keys[k], Q = C.g['ADBE Anchor Point'].keys[k], z = C.o['ADBE Camera Zoom'].keys[k];
    const f = nrm(sub(Q, P)), dn = nrm(sub([0, 1, 0], f.map(v => v * f[1]))), rt = cross(dn, f); // (no roll: the screen's down follows +y)
    for (const p of c.pts) {
      const X = [cx + u * p.world[0], cy - u * p.world[1], -u * p.world[2]], dd = sub(X, P), depth = dot(dd, f);
      worst = Math.max(worst, Math.abs(z * dot(dd, rt) / depth / cx - p.ndc[0]), Math.abs(-z * dot(dd, dn) / depth / cy - p.ndc[1]));
    }
  }
  assert.ok(worst < 2e-3, 'the corners land ' + worst + ' apart');
});

test('Blender: the script builds a camera and the model that the page\'s view matches (needs LYRA_BPY)', { skip: !process.env.LYRA_BPY && 'set LYRA_BPY to a Python with bpy' }, async () => {
  const { dir } = await cameraExport();
  const r = spawnSync(process.env.LYRA_BPY, [path.join(ROOT, 'tools/check-blender-camera.py'), ROOT, dir], { encoding: 'utf8', cwd: os.tmpdir(), timeout: 120000 });

  assert.match(r.stdout, /CHECK OK/, r.stdout + r.stderr);
});

// ---- the model's own animation in Blender: one export (the box dancing, then spinning from a cue at 2 s, then still from a cue at 3 s), the box's
// corners where the page draws them on some frames, against the corners of the model that bridge/blender/lyra_blender.py keys (tools/check-blender-anim.py) ----
test('Blender: the model\'s own animation is keyed frame by frame as the page played it, each part\'s own place put back where none plays (needs LYRA_BPY)', { skip: !process.env.LYRA_BPY && 'set LYRA_BPY to a Python with bpy' }, async () => {
  const S = structuredSong(), p = await loadPage(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-anim-'));
  p.world.sound = { getChannelData: () => S.samples, sampleRate: S.sr, numberOfChannels: 1, duration: S.duration }; p.withSong('made-up.wav');
  const glb = boxGltf({ anim: true, weights: false }); fs.writeFileSync(path.join(dir, 'dance.glb'), glb); p.world.__glb = glb;
  const j = JSON.parse(boxGltf({ glb: false, anim: true, weights: false })); // (the same model as a .gltf that reads its data from dance.bin beside it)
  fs.writeFileSync(path.join(dir, 'dance.bin'), Buffer.from(j.buffers[0].uri.split(',')[1], 'base64')); j.buffers[0].uri = 'dance.bin';
  fs.writeFileSync(path.join(dir, 'dance.gltf'), JSON.stringify(j));
  await p.run('g3SetModel(new Blob([__glb]), "dance.glb", false)');
  p.run(`opt.g3 = 'on'`); p.run(`window.lyraBridge.timeline({ cues: [{ at: 2, set: { g3clip: 2 } }, { at: 3, set: { g3anim: 'off' } }] })`);
  const pk = p.run('brPack({ fps: 10, from: 0, to: 4, w: 640, h: 360, bands: 8, camera: true })'), d = JSON.parse(pk.data), checks = [];
  fs.writeFileSync(path.join(dir, 'lyra-data.json'), pk.data);
  assert.deepEqual([5, 25, 35].map(k => d.channels.model_clip[k]), [1, 2, 0]);
  for (const k of [0, 5, 9, 10, 12, 15, 19, 20, 25, 30, 35]) { // (at keys, half way and in between: the turns go along the arc in both)
    const tt = d.channels.song_time[k];
    checks.push({ frame: k, clip: d.channels.model_clip[k], pts: p.run(`(() => { const o3 = Object.assign({}, opt, tlAt(song, ${tt}) || {}), ca = g3ClipAt(${tt}, o3), pr = G3M.mod.prims[0];
      const pose = ca ? g3Pose(G3M.mod, ca.clip, ca.t) : null, M = m4.mul(g3Fit(G3M.mod, +opt.g3msize), pose && pose[pr.node] ? pose[pr.node] : pr.m), pts = [];
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) pts.push(Array.from(m4.pt(M, [x, y, z])));
      return JSON.parse(JSON.stringify(pts)); })()`) });
  }
  fs.writeFileSync(path.join(dir, 'page-anim.json'), JSON.stringify({ checks }));
  const r = spawnSync(process.env.LYRA_BPY, [path.join(ROOT, 'tools/check-blender-anim.py'), ROOT, dir], { encoding: 'utf8', cwd: os.tmpdir(), timeout: 180000 });
  assert.match(r.stdout, /CHECK OK/, r.stdout + r.stderr);
});

// ---- a skinned model in Blender: one export (the column bending, then lifting from a cue at 2 s, then still from a cue at 3 s), the column's
// points where the page bends them on some frames, against the points of the mesh that the bones bridge/blender/lyra_blender.py keys bend ----
test('Blender: a skinned model\'s bones are keyed frame by frame as the page played them, and bend the mesh where the page bent it (needs LYRA_BPY)', { skip: !process.env.LYRA_BPY && 'set LYRA_BPY to a Python with bpy' }, async () => {
  const S = structuredSong(), p = await loadPage(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-skin-')), how = { meshMove: [0, 0, 5], restPose: true };
  p.world.sound = { getChannelData: () => S.samples, sampleRate: S.sr, numberOfChannels: 1, duration: S.duration }; p.withSong('made-up.wav');
  const glb = skinGltf(how); fs.writeFileSync(path.join(dir, 'rig.glb'), glb); p.world.__glb = glb; // (the mesh's node moved, the joints standing turned)
  const j = JSON.parse(skinGltf({ glb: false, ...how })); // (the same model as a .gltf that reads its data from rig.bin beside it)
  fs.writeFileSync(path.join(dir, 'rig.bin'), Buffer.from(j.buffers[0].uri.split(',')[1], 'base64')); j.buffers[0].uri = 'rig.bin';
  fs.writeFileSync(path.join(dir, 'rig.gltf'), JSON.stringify(j));
  await p.run('g3SetModel(new Blob([__glb]), "rig.glb", false)');
  p.run(`opt.g3 = 'on'`); p.run(`window.lyraBridge.timeline({ cues: [{ at: 2, set: { g3clip: 2 } }, { at: 3, set: { g3anim: 'off' } }] })`);
  const pk = p.run('brPack({ fps: 10, from: 0, to: 4, w: 640, h: 360, bands: 8, camera: true })'), d = JSON.parse(pk.data), checks = [];
  fs.writeFileSync(path.join(dir, 'lyra-data.json'), pk.data);
  assert.deepEqual([5, 25, 35].map(k => d.channels.model_clip[k]), [1, 2, 0]);
  for (const k of [0, 3, 5, 9, 10, 12, 15, 19, 20, 22, 25, 29, 30, 35]) {
    const tt = d.channels.song_time[k];
    checks.push({ frame: k, clip: d.channels.model_clip[k], pts: p.run(`(() => { const o3 = Object.assign({}, opt, tlAt(song, ${tt}) || {}), ca = g3ClipAt(${tt}, o3), pr = G3M.mod.prims[0];
      const P = ca ? g3Skin(pr, G3M.mod.skins[pr.skin], g3Pose(G3M.mod, ca.clip, ca.t)).pos : pr.rest.pos, M = m4.mul(g3Fit(G3M.mod, +opt.g3msize), pr.m), pts = [];
      for (let i = 0; i < P.length; i += 3) pts.push(Array.from(m4.pt(M, [P[i], P[i + 1], P[i + 2]])));
      return JSON.parse(JSON.stringify(pts)); })()`) });
  }
  fs.writeFileSync(path.join(dir, 'page-anim.json'), JSON.stringify({ models: ['rig.glb', 'rig.gltf'], note: 'keyed on every frame of 2 bones', both_ways: true, checks }));
  const r = spawnSync(process.env.LYRA_BPY, [path.join(ROOT, 'tools/check-blender-anim.py'), ROOT, dir], { encoding: 'utf8', cwd: os.tmpdir(), timeout: 180000 });
  assert.match(r.stdout, /CHECK OK/, r.stdout + r.stderr);
});

// ---- more in the background (84-gl3d-more.js; Linn 2026-12-20: all nine, on unless set off, each with its own switch) ----
test('more in the background: three things a look, each on its own switch, standing round the middle, still with reduced motion, drawn through WebGL2 and exported', async () => {
  const J = v => JSON.parse(JSON.stringify(v));
  const want = { default: ['g3floor', 'g3solids', 'g3streaks'], star: ['g3dome', 'g3planet', 'g3galaxy'], cute: ['g3candy', 'g3cplanet', 'g3ribbon'] };
  for (const [look, keys] of Object.entries(want)) {
    const p = (await loadPage(`g3=on&g3pos=front&look=${look}`)).withSong(), calls = [], f = fakeGl(calls);
    p.world.WebGL2RenderingContext = f.WebGL2RenderingContext;
    const mkCanvas = p.doc.createElement; p.doc.createElement = n => { const c = mkCanvas(n); if (n === 'canvas') { const g2 = c.getContext; c.getContext = (t, o) => t === 'webgl2' ? (c.glOpts = o, f.gl) : g2(t, o); } return c; };
    p.run("G3.bad = '';"); p.run('F = features(4); frameView(1920, 1080); render();');
    assert.deepEqual(J(p.run('g3XHere()')), keys, look); for (const k of keys) assert.equal(p.run(`opt.${k}`), 1, `${k} on unless set off`);
    const size = X => X.back.length + X.front.length + X.sprites.length + X.lights.length + X.backLights.length + X.dots.length;
    const cam = J(p.run('g3Cam(4)')), all = J(p.run(`g3More(4, 0.5, ${JSON.stringify(cam.eye)})`));
    assert.ok(size(all) > 0, look);
    for (const k of keys) { // each switch takes its own away, and only its own
      p.run(`opt.${k} = 0;`); const less = J(p.run(`g3More(4, 0.5, ${JSON.stringify(cam.eye)})`)); assert.ok(size(less) < size(all) && size(less) > 0, `${look} ${k}`); p.run(`opt.${k} = 1;`); }
    p.run(`for (const k of ${JSON.stringify(keys)}) opt[k] = 0;`); assert.equal(p.run(`g3MoreDraw(null, null, g3Cam(4), 4, 0, 1080)`), null, 'all off: nothing drawn'); p.run(`for (const k of ${JSON.stringify(keys)}) opt[k] = 1;`);
    // standing all round the middle (Linn 2026-12-21: "前面有,但是背后没有"): from the camera turned to any side, things in view, few of them behind the logo
    p.run('opt.g3spin = 0;');
    for (const yaw of [0, 90, 180, 270]) {
      p.run(`opt.g3yaw = ${yaw};`); const c = J(p.run('g3Cam(4)')), X = J(p.run(`g3More(4, 0.5, ${JSON.stringify(c.eye)})`));
      const vp = J(p.run('(() => { const c = g3Cam(4); return Array.from(m4.mul(m4.persp(c.fovy, 16 / 9, 0.05, 200), m4.look(c.eye, c.at))); })()'));
      const ndc = q => { const x = vp[0] * q[0] + vp[4] * q[1] + vp[8] * q[2] + vp[12], y = vp[1] * q[0] + vp[5] * q[1] + vp[9] * q[2] + vp[13], w = vp[3] * q[0] + vp[7] * q[1] + vp[11] * q[2] + vp[15]; return [x / w, y / w, w]; };
      const pts = [...X.sprites.map(s => s.c), ...X.lights.map(L => L.p), ...X.back.flatMap(L => L.pts.filter((_, i) => i % 8 === 0))].map(ndc), seen = pts.filter(([x, y, w]) => w > 0 && Math.abs(x) < 1 && Math.abs(y) < 1);
      assert.ok(seen.length >= 20, `${look} from ${yaw} degrees: ${seen.length} points in view`);
      const sp = X.sprites.map(s => ndc(s.c)).filter(([x, y, w]) => w > 0 && Math.abs(x) < 1 && Math.abs(y) < 1), hid = sp.filter(([x, y]) => (x / 0.36) ** 2 + (y / 0.64) ** 2 < 1);
      if (X.sprites.length) assert.ok(sp.length >= 2 && hid.length <= Math.max(1, sp.length / 4), `${look} from ${yaw} degrees: ${sp.length} balls or stars in view, ${hid.length} behind the logo`);
    }
    p.run('opt.g3yaw = 0; opt.g3spin = 3;');
    // reduced motion: the same at any time
    p.run('RMQ.matches = true;'); assert.deepEqual(J(p.run(`g3More(6, 0, ${JSON.stringify(cam.eye)})`)), J(p.run(`g3More(9, 0, ${JSON.stringify(cam.eye)})`)), `${look}: still`); p.run('RMQ.matches = false;');
    // drawn: the WebGL calls grow by the background's, the sprites through their own program
    const n = k => calls.filter(c => c[0] === k);
    calls.length = 0; p.run('render();'); const withMore = n('drawArrays').length;
    p.run(`for (const k of ${JSON.stringify(keys)}) opt[k] = 0;`); calls.length = 0; p.run('render();'); const without = n('drawArrays').length; p.run(`for (const k of ${JSON.stringify(keys)}) opt[k] = 1;`);
    assert.ok(withMore > without, `${look}: ${withMore} > ${without}`);
    if (all.sprites.length) { const named = [...f.uniforms.values()]; for (const u of ['cr', 'cu']) assert.ok(named.includes(u), u); }
    // exported: which are on and where they stand
    const x = J(p.run('g3Export(8, 45)')); assert.deepEqual(x.more.on, keys); assert.equal(x.more.look, look);
    p.run(`opt.${keys[1]} = 0;`); assert.deepEqual(J(p.run('g3Export(8, 45)')).more.on, [keys[0], keys[2]]);
  }
  const p = await loadPage(''); assert.equal(p.run("pFix('g3planet', '0')"), 0); assert.equal(p.run("pFix('g3ribbon', 'x')"), 1); assert.equal(p.run('PDEF.g3galaxy'), 1);
  assert.ok(p.run("TLKEYS.includes('g3floor') && TLKEYS.includes('g3candy')"), 'the timeline can switch them');
});

test('the background sprites pick their colours by whole numbers that do not flicker: kind and seed come flat and are rounded before indexing the palette', async () => {
  const p = await loadPage('g3=on&look=cute'), vs = p.run('G3VS_S'), fs = p.run('G3FS_S');
  // (blended between a sprite's corners, a seed of 3 can come as 2.9999 on one pixel and 3.0001 on the next; on a real GPU the candy planets then
  // flickered between two colours, Linn 2026-12-22 "它一直会切换颜色,在那闪". A software renderer does not show it, so the source is checked)
  assert.match(vs, /flat out vec4 vk;/);
  assert.match(fs, /flat in vec4 vk;/);
  assert.match(fs, /sd = floor\(vk\.w \+ 0\.5\)/);
  const uses = fs.match(/pal\[[^\]]*\]/g);
  assert.deepEqual(uses, ['pal[5]', 'pal[i > 4 ? 0 : i]'], 'the palette is read only through pc(), which rounds');
  assert.doesNotMatch(fs, /int\(mod\((?!floor\(x \+ 0\.5\))/, 'no whole number made from an unrounded float');
});

test('the cute look\'s candy planets: pastel jelly with a little face that fades out when small, all above the sea of clouds, no near-white colour by night', async () => {
  // (Linn 2026-12-22 picked C of three sketches, the jelly with little faces; the faces upright to the camera and gone on a far, small planet)
  for (const theme of ['light', 'dark']) {
    const p = await loadPage(`g3=on&look=cute&theme=${theme}&g3spin=0`), fs = p.run('G3FS_S');
    assert.match(fs, /fwidth\(rb\)/); assert.match(fs, /smoothstep\(20\.0, 34\.0, 1\.0 \/ px\)/, 'the face fades by the planet\'s size on screen');
    const pal = p.run('g3CandyPal()'); assert.equal(pal.length, 5);
    for (const c of pal) assert.ok(0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2] < 0.86, `${c} is too pale to show a pattern`);
    for (const yaw of [0, 90, 180, 270]) {
      const r = p.run(`(() => { opt.g3yaw = ${yaw}; F = null; const c = g3Cam(0), X = g3More(0, 0, c.eye), D = g3MoreData(), vp = m4.mul(m4.persp(c.fovy, 16 / 9, 0.05, 200), m4.look(c.eye, c.at));
        return X.sprites.slice(D.candy.length, D.candy.length + D.cp.length).map((s, i) => { const v = s.c, w = vp[3] * v[0] + vp[7] * v[1] + vp[11] * v[2] + vp[15];
          return { kind: s.kind, ring: s.rim > 1, hasRing: !!D.cp[i].ring, w, x: (vp[0] * v[0] + vp[4] * v[1] + vp[8] * v[2] + vp[12]) / w, y: (vp[1] * v[0] + vp[5] * v[1] + vp[9] * v[2] + vp[13]) / w }; }); })()`);
      for (const s of r) { assert.ok([1, 6, 7, 8].includes(s.kind), `kind ${s.kind}`); assert.equal(s.ring, s.hasRing); if (s.w > 0 && Math.abs(s.x) < 1.1 && s.y > -1.1) assert.ok(s.y > -0.12, `a planet at ${s.y.toFixed(2)} sits in the sea of clouds (yaw ${yaw})`); }
    }
    p.run('opt.g3yaw = 0;');
  }
});
