// A glTF 2.0 made here for the tests (test/gl3d.test.mjs) and the Blender check (tools/check-blender-anim.py reads one; a .glb to try by hand:
// `node test/box-gltf.mjs out.glb anim`, without the weights channel): no files from anywhere else.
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

if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) { // node test/box-gltf.mjs out.glb [anim]
  const { writeFileSync } = await import('node:fs'); writeFileSync(process.argv[2], boxGltf({ anim: process.argv[3] === 'anim', weights: false }));
}
