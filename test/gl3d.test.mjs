// The 3D layer (src/js/80-gl3d.js): the camera's maths, the glTF 2.0 reader (a .glb and a .gltf made here, and the files it turns
// away with a reason), the settings and timeline cues, and a whole frame drawn through a stand-in WebGL2 that checks each call's
// arguments (the shaders themselves were checked with glslangValidator, see the note at the end). No browser, no GPU.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPage } from '../mcp/test/page-harness.mjs';

// ---- a glTF made here: a box (12 triangles, 24 corners, positions and normals interleaved, 16-bit indices) under a moved, scaled parent ----
function boxGltf({ glb = true, extra = {}, mode } = {}) {
  const pos = [], idx = [];
  for (const [n, u, v] of [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]]) {
    const k = pos.length / 6;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pos.push(...[0, 1, 2].map(c => n[c] + a * u[c] + b * v[c]), ...n);
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const vb = Buffer.from(Float32Array.from(pos).buffer), ib = Buffer.from(Uint16Array.from(idx).buffer), bin = Buffer.concat([vb, ib]);
  const j = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }],
    nodes: [{ translation: [10, 0, 0], scale: [2, 2, 2], children: [1] }, { mesh: 0, rotation: [0, Math.SQRT1_2, 0, Math.SQRT1_2] }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material: 0, ...(mode !== undefined ? { mode } : {}) }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [0.2, 0.4, 0.6, 1] }, emissiveFactor: [0.5, 0, 0] }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: vb.length, byteStride: 24 }, { buffer: 0, byteOffset: vb.length, byteLength: ib.length }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 24, type: 'VEC3', min: [-1, -1, -1], max: [1, 1, 1] }, { bufferView: 0, byteOffset: 12, componentType: 5126, count: 24, type: 'VEC3' },
      { bufferView: 1, componentType: 5123, count: 36, type: 'SCALAR' }],
    buffers: [{ byteLength: bin.length }], ...extra };
  if (!glb) { j.buffers[0].uri = 'data:application/octet-stream;base64,' + bin.toString('base64'); return JSON.stringify(j); }
  const js = Buffer.from(JSON.stringify(j).padEnd(Math.ceil(JSON.stringify(j).length / 4) * 4, ' ')), bp = Buffer.concat([bin, Buffer.alloc((4 - bin.length % 4) % 4)]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bp.length, 8);
  const ch = (type, b) => { const h = Buffer.alloc(8); h.writeUInt32LE(b.length, 0); h.writeUInt32LE(type, 4); return Buffer.concat([h, b]); };
  return new Uint8Array(Buffer.concat([head, ch(0x4E4F534A, js), ch(0x004E4942, bp)]));
}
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
    COLOR_BUFFER_BIT: 16384, DEPTH_BUFFER_BIT: 256, TEXTURE0: 33984, TEXTURE_2D: 3553 };
  const uniforms = new Map(); let prog = null, vao = null, src = {};
  const want = { // name: [arguments, check]
    uniformMatrix4fv: (l, t, v) => l && t === false && v.length === 16 && Array.from(v).every(Number.isFinite), uniformMatrix3fv: (l, t, v) => l && t === false && v.length === 9 && Array.from(v).every(Number.isFinite),
    uniform4fv: (l, v) => l && v.length === 4 && Array.from(v).every(Number.isFinite), uniform3fv: (l, v) => l && v.length === 3 && Array.from(v).every(Number.isFinite),
    uniform1f: (l, x) => l && Number.isFinite(x), uniform1i: (l, x) => l && Number.isInteger(x),
    drawElements: (m, n, t, o) => vao && prog && m === 4 && n > 0 && t === C.UNSIGNED_INT && o === 0, drawArrays: (m, f, n) => vao && prog && [0, 4].includes(m) && n > 0,
    vertexAttribPointer: (loc, n, t) => [0, 1, 2].includes(loc) && n >= 2 && n <= 4 && t === C.FLOAT,
    bufferData: (t, d, u) => [C.ARRAY_BUFFER, C.ELEMENT_ARRAY_BUFFER].includes(t) && ArrayBuffer.isView(d) && d.length > 0 && u === C.STATIC_DRAW,
    viewport: (x, y, w, h) => x === 0 && y === 0 && w >= 16 && h >= 16,
  };
  class WebGL2RenderingContext {}
  const gl = Object.assign(Object.create(WebGL2RenderingContext.prototype), C, {
    createShader: t => ({ t }), shaderSource: (s, x) => { s.src = x; src[s.t] = x; }, compileShader() {}, getShaderParameter: () => true, getShaderInfoLog: () => '',
    createProgram: () => ({ sh: [] }), attachShader: (p, s) => p.sh.push(s), linkProgram() {}, getProgramInfoLog: () => '',
    getProgramParameter: (p, k) => k === C.ACTIVE_UNIFORMS ? (p.names = [...new Set(p.sh.flatMap(s => [...s.src.matchAll(/uniform \w+ ([\w, ]+);/g)].flatMap(m => m[1].split(/,\s*/))))]).length : true,
    getActiveUniform: (p, i) => ({ name: p.names[i] }), getUniformLocation: (p, n) => { const l = { n }; uniforms.set(l, n); return l; },
    useProgram: p => { prog = p; }, bindVertexArray: v => { vao = v; }, createVertexArray: () => ({}), createBuffer: () => ({}), bindBuffer() {}, enableVertexAttribArray() {}, disableVertexAttribArray() {}, vertexAttrib2f() {},
    clearColor() {}, clear() {}, enable() {}, disable() {}, blendFunc() {}, depthFunc() {}, depthMask() {}, cullFace() {}, activeTexture() {}, bindTexture() {},
  });
  for (const k in want) if (!gl[k]) gl[k] = () => {};
  const rec = new Proxy(gl, { get(o, k) { const f = o[k]; if (typeof f !== 'function' || k === 'constructor') return f;
    return (...a) => { calls.push([k, a]); if (want[k] && !want[k](...a)) throw new Error(`${k}(${a.map(x => ArrayBuffer.isView(x) ? `[${x.length}]` : JSON.stringify(x)).join(', ')})`); return f(...a); }; } });
  return { gl: rec, WebGL2RenderingContext, uniforms, src };
}

test('a frame with the 3D layer on: stars, 128 pillars and the model drawn through WebGL2, then laid into the view', async () => {
  const p = (await loadPage('g3=on&g3pos=front')).withSong(), calls = [], f = fakeGl(calls);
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
  const cleared = await p.run('window.lyraBridge.g3({ clear_model: true })'); assert.equal(cleared.model, null);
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
