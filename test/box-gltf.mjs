// A glTF 2.0 made here for the tests (test/gl3d.test.mjs) and the Blender check (tools/check-blender-anim.py reads one; a .glb to try by hand:
// `node test/box-gltf.mjs out.glb anim`, without the weights channel, or `skin` for the column on two joints): no files from anywhere else.
// ---- a glTF made here: a box (12 triangles, 24 corners, positions and normals interleaved, 16-bit indices) under a moved, scaled parent ----
export function boxGltf({ glb = true, extra = {}, mode, anim = false, weights = true } = {}) {
  const pos = [], idx = [];
  for (const [n, u, v] of [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]]) {
    const k = pos.length / 6;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pos.push(...[0, 1, 2].map(c => n[c] + a * u[c] + b * v[c]), ...n);
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const vb = Buffer.from(Float32Array.from(pos).buffer), ib = Buffer.from(Uint16Array.from(idx).buffer);
  // anim: two animations. "Dance": the box node turns round y (LINEAR, 0 -> 90 -> 180 degrees over keys at 0, 1, 2 s), the parent steps up
  // (STEP: y 0, 3, 0) and grows (CUBICSPLINE: 2, 4, 2, flat tangents), and one channel on morph weights (left out). "Spin": the turn alone
  const S45 = Math.SQRT1_2, A = [0, 1, 2, /* rot */ 0, 0, 0, 1, 0, S45, 0, S45, 0, 1, 0, 0, /* move */ 10, 0, 0, 10, 3, 0, 10, 0, 0,
    /* grow: in, value, out per key */ 0, 0, 0, 2, 2, 2, 0, 0, 0, 0, 0, 0, 4, 4, 4, 0, 0, 0, 0, 0, 0, 2, 2, 2, 0, 0, 0];
  const ab = anim ? Buffer.from(Float32Array.from(A).buffer) : Buffer.alloc(0), bin = Buffer.concat([vb, ib, ab]);
  const j = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }],
    nodes: [{ translation: [10, 0, 0], scale: [2, 2, 2], children: [1] }, { mesh: 0, rotation: [0, Math.SQRT1_2, 0, Math.SQRT1_2] }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material: 0, ...(mode !== undefined ? { mode } : {}) }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [0.2, 0.4, 0.6, 1] }, emissiveFactor: [0.5, 0, 0] }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: vb.length, byteStride: 24 }, { buffer: 0, byteOffset: vb.length, byteLength: ib.length }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 24, type: 'VEC3', min: [-1, -1, -1], max: [1, 1, 1] }, { bufferView: 0, byteOffset: 12, componentType: 5126, count: 24, type: 'VEC3' },
      { bufferView: 1, componentType: 5123, count: 36, type: 'SCALAR' }],
    buffers: [{ byteLength: bin.length }], ...extra };
  if (anim) {
    j.bufferViews.push({ buffer: 0, byteOffset: vb.length + ib.length, byteLength: ab.length });
    j.accessors.push({ bufferView: 2, componentType: 5126, count: 3, type: 'SCALAR', min: [0], max: [2] }, { bufferView: 2, byteOffset: 12, componentType: 5126, count: 3, type: 'VEC4' },
      { bufferView: 2, byteOffset: 60, componentType: 5126, count: 3, type: 'VEC3' }, { bufferView: 2, byteOffset: 96, componentType: 5126, count: 9, type: 'VEC3' });
    j.animations = [{ name: 'Dance', samplers: [{ input: 3, output: 4 }, { input: 3, output: 5, interpolation: 'STEP' }, { input: 3, output: 6, interpolation: 'CUBICSPLINE' }],
      channels: [{ sampler: 0, target: { node: 1, path: 'rotation' } }, { sampler: 1, target: { node: 0, path: 'translation' } }, { sampler: 2, target: { node: 0, path: 'scale' } },
        ...(weights ? [{ sampler: 0, target: { node: 1, path: 'weights' } }] : [])] }, // (weights on a mesh with no morph targets: Blender's importer stops on it)
      { name: 'Spin', samplers: [{ input: 3, output: 4 }], channels: [{ sampler: 0, target: { node: 1, path: 'rotation' } }] }];
  }
  if (!glb) { j.buffers[0].uri = 'data:application/octet-stream;base64,' + bin.toString('base64'); return JSON.stringify(j); }
  const js = Buffer.from(JSON.stringify(j).padEnd(Math.ceil(JSON.stringify(j).length / 4) * 4, ' ')), bp = Buffer.concat([bin, Buffer.alloc((4 - bin.length % 4) % 4)]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bp.length, 8);
  const ch = (type, b) => { const h = Buffer.alloc(8); h.writeUInt32LE(b.length, 0); h.writeUInt32LE(type, 4); return Buffer.concat([h, b]); };
  return new Uint8Array(Buffer.concat([head, ch(0x4E4F534A, js), ch(0x004E4942, bp)]));
}

// ---- a glTF made here with a skin: a column (3 rings of 4 corners, 20 triangles, no normals) on two joints, Hip and Knee, under a
// moved, turned Rig node; the bottom ring on Hip, the middle half each, the top on Knee (joints as bytes). The mesh's own node can be moved
// (meshMove), which glTF says to leave out for a skinned mesh, and its joints can stand turned (restPose). Two animations: "Bend" (Knee 0 -> 90 -> 0 degrees round z, Hip 0 -> 60 -> 120
// round y, LINEAR, keys at 0, 1, 2 s) and "Lift" (Hip steps up 0.5 and back, STEP; Knee 0 -> 45 -> 0 round x) ----
const mm = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const trs = (t = [0, 0, 0], q = [0, 0, 0, 1]) => { const [x, y, z, w] = q;
  return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0, 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0,
    2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, t[0], t[1], t[2], 1]; };
const rigidInv = m => { const o = [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, 0, 0, 0, 1];
  for (let r = 0; r < 3; r++) o[12 + r] = -(o[r] * m[12] + o[4 + r] * m[13] + o[8 + r] * m[14]); return o; };
const ptm = (m, p) => [0, 1, 2].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
export const RIG = { t: [2, 0, 0], q: [0, Math.sin(Math.PI / 12), 0, Math.cos(Math.PI / 12)], knee: [0, 1, 0], // (Rig: 30 degrees round y)
  hipRest: [Math.sin(Math.PI / 18), 0, 0, Math.cos(Math.PI / 18)], kneeRest: [0, 0, Math.sin(Math.PI / 12), Math.cos(Math.PI / 12)] }; // (restPose: Hip 20 round x, Knee 30 round z)
export function skinGltf({ glb = true, meshMove = [0, 0, 0], restPose = false } = {}) { // restPose: the joints stand turned away from the pose the mesh was bound in
  const W = trs(RIG.t, RIG.q), Wk = mm(W, trs(RIG.knee)), local = [];
  for (let r = 0; r < 3; r++) for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) local.push([x, r, z]);
  const pos = local.flatMap(c => ptm(W, c)), idx = [0, 2, 1, 0, 3, 2, 8, 9, 10, 8, 10, 11];
  for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { const a = 4 * r + k, b = 4 * r + (k + 1) % 4; idx.push(a, b, b + 4, a, b + 4, a + 4); }
  const jn = local.flatMap(() => [0, 1, 0, 0]), wt = local.flatMap(c => c[1] === 0 ? [1, 0, 0, 0] : c[1] === 1 ? [0.5, 0.5, 0, 0] : [0, 1, 0, 0]);
  const S45 = Math.SQRT1_2, s30 = 0.5, c30 = Math.sqrt(3) / 2, s22 = Math.sin(Math.PI / 8), c22 = Math.cos(Math.PI / 8);
  const A = [0, 1, 2, /* Bend: knee */ 0, 0, 0, 1, 0, 0, S45, S45, 0, 0, 0, 1, /* hip */ 0, 0, 0, 1, 0, s30, 0, c30, 0, c30, 0, s30,
    /* Lift: hip moves */ 0, 0, 0, 0, 0.5, 0, 0, 0, 0, /* knee */ 0, 0, 0, 1, s22, 0, 0, c22, 0, 0, 0, 1];
  const parts = [Buffer.from(Float32Array.from(pos).buffer), Buffer.from(Uint16Array.from(idx).buffer), Buffer.from(Uint8Array.from(jn).buffer),
    Buffer.from(Float32Array.from(wt).buffer), Buffer.from(Float32Array.from([...rigidInv(W), ...rigidInv(Wk)]).buffer), Buffer.from(Float32Array.from(A).buffer)];
  let off = 0; const views = parts.map(b => { const v = { buffer: 0, byteOffset: off, byteLength: b.length }; off += b.length; return v; }), bin = Buffer.concat(parts);
  const lo = [0, 1, 2].map(c => Math.min(...local.map((_, k) => pos[3 * k + c]))), hi = [0, 1, 2].map(c => Math.max(...local.map((_, k) => pos[3 * k + c])));
  const j = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }],
    nodes: [{ name: 'Rig', translation: RIG.t, rotation: RIG.q, children: [1, 3] }, { name: 'Hip', children: [2], ...(restPose ? { rotation: RIG.hipRest } : {}) },
      { name: 'Knee', translation: RIG.knee, ...(restPose ? { rotation: RIG.kneeRest } : {}) },
      { name: 'Column', mesh: 0, skin: 0, translation: meshMove }],
    skins: [{ joints: [1, 2], inverseBindMatrices: 4 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, JOINTS_0: 2, WEIGHTS_0: 3 }, indices: 1, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [0.6, 0.5, 0.9, 1] } }],
    bufferViews: views,
    accessors: [{ bufferView: 0, componentType: 5126, count: 12, type: 'VEC3', min: lo, max: hi }, { bufferView: 1, componentType: 5123, count: idx.length, type: 'SCALAR' },
      { bufferView: 2, componentType: 5121, count: 12, type: 'VEC4' }, { bufferView: 3, componentType: 5126, count: 12, type: 'VEC4' },
      { bufferView: 4, componentType: 5126, count: 2, type: 'MAT4' }, { bufferView: 5, componentType: 5126, count: 3, type: 'SCALAR', min: [0], max: [2] },
      { bufferView: 5, byteOffset: 12, componentType: 5126, count: 3, type: 'VEC4' }, { bufferView: 5, byteOffset: 60, componentType: 5126, count: 3, type: 'VEC4' },
      { bufferView: 5, byteOffset: 108, componentType: 5126, count: 3, type: 'VEC3' }, { bufferView: 5, byteOffset: 144, componentType: 5126, count: 3, type: 'VEC4' }],
    animations: [{ name: 'Bend', samplers: [{ input: 5, output: 6 }, { input: 5, output: 7 }], channels: [{ sampler: 0, target: { node: 2, path: 'rotation' } }, { sampler: 1, target: { node: 1, path: 'rotation' } }] },
      { name: 'Lift', samplers: [{ input: 5, output: 8, interpolation: 'STEP' }, { input: 5, output: 9 }], channels: [{ sampler: 0, target: { node: 1, path: 'translation' } }, { sampler: 1, target: { node: 2, path: 'rotation' } }] }],
    buffers: [{ byteLength: bin.length }] };
  return pack(j, bin, glb);
}
// the column's corners by hand (for the tests): the Rig, then Hip turned by qh and moved by th, then Knee turned by qk; a corner on the middle ring halfway
export function skinCorners(qh = [0, 0, 0, 1], qk = [0, 0, 0, 1], th = [0, 0, 0]) {
  const W = trs(RIG.t, RIG.q), Wh = mm(W, trs(th, qh)), Wk = mm(Wh, mm(trs(RIG.knee), trs([0, 0, 0], qk))), Bk = mm(W, trs(RIG.knee)), out = [];
  for (let r = 0; r < 3; r++) for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
    const v = ptm(W, [x, r, z]), a = ptm(mm(Wh, rigidInv(W)), v), b = ptm(mm(Wk, rigidInv(Bk)), v);
    out.push(r === 0 ? a : r === 2 ? b : a.map((x, i) => (x + b[i]) / 2)); }
  return out;
}
function pack(j, bin, glb) {
  if (!glb) { j.buffers[0].uri = 'data:application/octet-stream;base64,' + bin.toString('base64'); return JSON.stringify(j); }
  const js = Buffer.from(JSON.stringify(j).padEnd(Math.ceil(JSON.stringify(j).length / 4) * 4, ' ')), bp = Buffer.concat([bin, Buffer.alloc((4 - bin.length % 4) % 4)]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bp.length, 8);
  const ch = (type, b) => { const h = Buffer.alloc(8); h.writeUInt32LE(b.length, 0); h.writeUInt32LE(type, 4); return Buffer.concat([h, b]); };
  return new Uint8Array(Buffer.concat([head, ch(0x4E4F534A, js), ch(0x004E4942, bp)]));
}

if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) { // node test/box-gltf.mjs out.glb [anim | skin]
  const { writeFileSync } = await import('node:fs'); writeFileSync(process.argv[2], process.argv[3] === 'skin' ? skinGltf() : boxGltf({ anim: process.argv[3] === 'anim', weights: false }));
}
