// ---------- the 3D layer (Linn 2026-12-16: "a 3D scene with a camera that can turn and move"; the plan: WebGL2, glTF / .glb) ----------
// A WebGL2 scene drawn into the 2D view: behind the backdrop's lines (g3pos back) or over them, under the spectrum (in the cute and star looks:
// over their sky, or over their scenery, in their colours: g3Pal). In it: stars all round
// (g3stars), the spectrum (g3bars) as strings on a lyre, tilted rings, or a ring of pillars on the floor, left channel on one side and right on the
// other (g3form: by default the look's own, 83-gl3d-forms.js), and a model of His
// own (g3model: glTF 2.0, a .glb or a .gltf with its data inside; fitted to the middle, g3msize times). The camera looks at the middle from
// g3dist away, g3yaw round and g3pitch up, g3h above the floor, with a g3fov lens; it turns g3spin degrees a bar, is pushed in on each kick
// and at each section's start (g3push). Everything is read from the song time, so a still, a frame export or a video shows what playing
// shows, and the timeline's cues can move the camera (the numbers glide over ramp_bars). g3amt: how strongly the layer shows.
// No WebGL2 (an old browser, the wallpaper, a test page): the layer is left out and P > 3D says why. Models: meshes of triangles with their
// base colour, colour texture and glow (emissive); a node tree; the model's own animations of its nodes (move, turn, scale), played with the
// song (g3anim: loop at their own speed, or one loop over g3abars bars; g3clip picks one); skins (a skeleton's joints bend the mesh: worked
// out here each time the pose changes, then sent to the card); no morph targets yet (drawn as they stand), no compressed meshes.
const G3T = {
  en: { s_g3: '3D', c_g3: 'show the 3D layer', l_g3pos: 'place', o_g3_back: 'behind the backdrop’s lines', o_g3_front: 'over the backdrop', c_g3stars: 'stars',
    c_g3bars: 'spectrum pillars', c_g3model: 'model', l_g3yaw: 'turn', l_g3pitch: 'height angle', l_g3dist: 'distance', l_g3fov: 'lens', l_g3h: 'look-at height',
    l_g3spin: 'turns a bar', l_g3push: 'push', l_g3amt: 'strength', l_g3msize: 'model size', l_g3anim: 'model animation', o_g3a_loop: 'at its own speed', o_g3a_bars: 'one loop over some bars', o_g3a_off: 'still', l_g3abars: 'bars a loop', l_g3clip: 'which animation', g3_anims: '{n} animations', b_g3pick: 'choose a model (.glb, .gltf)…', b_g3clear: 'remove the model',
    g3_none: 'no model: choose a glTF model (.glb, or .gltf with its data inside)', g3_on: 'model: {name} · {tris} triangles', g3_off: 'the 3D layer is off',
    g3_bad: 'no 3D here: {why}', g3_err: 'Could not read {name}: {why}' },
  'zh-Hans': { s_g3: '3D', c_g3: '显示 3D 层', l_g3pos: '位置', o_g3_back: '在背景线条后面', o_g3_front: '在背景上面', c_g3stars: '星星', c_g3bars: '频谱柱',
    c_g3model: '模型', l_g3yaw: '转角', l_g3pitch: '俯角', l_g3dist: '距离', l_g3fov: '镜头', l_g3h: '看向的高度', l_g3spin: '每小节转', l_g3push: '推镜',
    l_g3amt: '强度', l_g3msize: '模型大小', l_g3anim: '模型动画', o_g3a_loop: '按它自己的速度', o_g3a_bars: '几小节播一遍', o_g3a_off: '不动', l_g3abars: '几小节一遍', l_g3clip: '用哪段动画', g3_anims: '{n} 段动画', b_g3pick: '选择模型（.glb、.gltf）…', b_g3clear: '移除模型', g3_none: '没有模型：选择一个 glTF 模型（.glb，或数据在文件里的 .gltf）',
    g3_on: '模型：{name} · {tris} 个三角形', g3_off: '3D 层已关', g3_bad: '这里不能显示 3D：{why}', g3_err: '无法读取 {name}：{why}' },
  'zh-Hant': { s_g3: '3D', c_g3: '顯示 3D 層', l_g3pos: '位置', o_g3_back: '在背景線條後面', o_g3_front: '在背景上面', c_g3stars: '星星', c_g3bars: '頻譜柱',
    c_g3model: '模型', l_g3yaw: '轉角', l_g3pitch: '俯角', l_g3dist: '距離', l_g3fov: '鏡頭', l_g3h: '看向的高度', l_g3spin: '每小節轉', l_g3push: '推鏡',
    l_g3amt: '強度', l_g3msize: '模型大小', l_g3anim: '模型動畫', o_g3a_loop: '按它自己的速度', o_g3a_bars: '幾小節播一遍', o_g3a_off: '不動', l_g3abars: '幾小節一遍', l_g3clip: '用哪段動畫', g3_anims: '{n} 段動畫', b_g3pick: '選擇模型（.glb、.gltf）…', b_g3clear: '移除模型', g3_none: '沒有模型：選擇一個 glTF 模型（.glb，或資料在檔案裡的 .gltf）',
    g3_on: '模型：{name} · {tris} 個三角形', g3_off: '3D 層已關', g3_bad: '這裡不能顯示 3D：{why}', g3_err: '無法讀取 {name}：{why}' },
  ja: { s_g3: '3D', c_g3: '3D レイヤーを表示', l_g3pos: '位置', o_g3_back: '背景の線の後ろ', o_g3_front: '背景の上', c_g3stars: '星', c_g3bars: 'スペクトルの柱',
    c_g3model: 'モデル', l_g3yaw: '回転', l_g3pitch: '俯角', l_g3dist: '距離', l_g3fov: 'レンズ', l_g3h: '注視点の高さ', l_g3spin: '1 小節の回転', l_g3push: '寄り',
    l_g3amt: '強さ', l_g3msize: 'モデルの大きさ', l_g3anim: 'モデルのアニメーション', o_g3a_loop: 'そのままの速さ', o_g3a_bars: '数小節で一周', o_g3a_off: '止める', l_g3abars: '一周の小節数', l_g3clip: 'どのアニメーション', g3_anims: 'アニメーション {n} 個', b_g3pick: 'モデルを選ぶ（.glb・.gltf）…', b_g3clear: 'モデルを外す', g3_none: 'モデルなし：glTF モデルを選んでください（.glb、またはデータ入りの .gltf）',
    g3_on: 'モデル：{name} · 三角形 {tris}', g3_off: '3D レイヤーはオフ', g3_bad: 'ここでは 3D を表示できません：{why}', g3_err: '{name} を読めませんでした：{why}' } };
for (const l in G3T) if (I18N[l]) Object.assign(I18N[l], G3T[l]);

// ---- 4x4 matrices, column-major (as WebGL takes them) ----
const m4 = {
  id: () => Float32Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1),
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  persp(fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
  look(e, a, up = [0, 1, 0]) {
    const nz = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], z = nz([e[0] - a[0], e[1] - a[1], e[2] - a[2]]), x = nz(cr(up, z)), y = cr(z, x);
    return Float32Array.of(x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1);
  },
  trs(t = [0, 0, 0], q = [0, 0, 0, 1], s = [1, 1, 1]) { // a glTF node's translation, rotation (quaternion x, y, z, w) and scale
    const [x, y, z, w] = q, o = new Float32Array(16);
    o[0] = (1 - 2 * (y * y + z * z)) * s[0]; o[1] = 2 * (x * y + z * w) * s[0]; o[2] = 2 * (x * z - y * w) * s[0];
    o[4] = 2 * (x * y - z * w) * s[1]; o[5] = (1 - 2 * (x * x + z * z)) * s[1]; o[6] = 2 * (y * z + x * w) * s[1];
    o[8] = 2 * (x * z + y * w) * s[2]; o[9] = 2 * (y * z - x * w) * s[2]; o[10] = (1 - 2 * (x * x + y * y)) * s[2];
    o[12] = t[0]; o[13] = t[1]; o[14] = t[2]; o[15] = 1; return o;
  },
  pt(m, p) { const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15] || 1; // a point through m (with the divide, for a projection)
    return [0, 1, 2].map(r => (m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]) / w); },
  nrm(m) { // the normals' 3x3: the inverse transpose of m's upper 3x3 (column-major)
    const a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10];
    const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C || 1;
    return Float32Array.of(A / det, B / det, C / det, -(b * i - c * h) / det, (a * i - c * g) / det, -(a * h - b * g) / det, (b * f - c * e) / det, -(a * f - c * d) / det, (a * e - b * d) / det);
  },
};
const g3rgb = (c, a = 1) => { const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c).trim()); if (!m) return [1, 1, 1, a];
  const h = m[1].length === 3 ? m[1].replace(/./g, x => x + x) : m[1]; return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).concat(a); };

// ---- the camera at song time tt: { eye, at, fovy (radians), yaw, pitch (degrees), dist } ----
function g3Cam(tt, o = opt, kick0 = F ? F.kick : 0) { // (o: the settings with the cues laid over them; kick0: the kick at tt)
  const still = RMQ && RMQ.matches, bars = song && song.map ? barOfT(tt, song.map) : tt / 2; // (no song: a bar every 2 s)
  const kick = still ? 0 : kick0, push = still ? 0 : +o.g3push * (0.12 * kick + 2 * subjPush(tt)); // (a section's start: 72-subject.js)
  const yaw = +o.g3yaw + (still ? 0 : +o.g3spin * bars), pitch = Math.max(-89, Math.min(89, +o.g3pitch)), dist = Math.max(0.5, +o.g3dist * (1 - Math.min(0.6, push)));
  const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180, at = [0, +o.g3h, 0];
  const eye = [at[0] + dist * Math.cos(p) * Math.sin(y), at[1] + dist * Math.sin(p), at[2] + dist * Math.cos(p) * Math.cos(y)];
  return { eye, at, fovy: +o.g3fov * Math.PI / 180, yaw: Math.round(yaw * 1000) / 1000, pitch, dist: Math.round(dist * 1000) / 1000 };
}

// ---- glTF 2.0: a .glb (ArrayBuffer) or a .gltf (its JSON text, buffers inside as data: URIs) -> { prims, images, bounds, tris } ----
// prims: { pos, nrm, uv (Float32Array), idx (Uint32Array | null), m (the node's world matrix), base [r,g,b,a], emis [r,g,b], tex (image index | null) }
const G3MAXV = 3e6;
function g3Parse(data, name = 'model') {
  let j, bins = [];
  const b64 = u => { const m = /^data:[^,]*?(;base64)?,(.*)$/s.exec(u); if (!m) return null;
    return m[1] ? Uint8Array.from(atob(m[2]), ch => ch.charCodeAt(0)) : new TextEncoder().encode(decodeURIComponent(m[2])); };
  if (typeof data === 'string') j = JSON.parse(data.replace(/^\uFEFF/, ''));
  else {
    const u8 = ArrayBuffer.isView(data) ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength) : new Uint8Array(data), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    if (dv.byteLength < 20 || dv.getUint32(0, true) !== 0x46546C67) { // not "glTF": perhaps a .gltf's text
      const txt = new TextDecoder().decode(dv); if (/^\s*\{/.test(txt)) return g3Parse(txt, name); throw new Error('not a glTF file (.glb or .gltf)'); }
    if (dv.getUint32(4, true) !== 2) throw new Error(`glTF version ${dv.getUint32(4, true)}; only 2 is read`);
    for (let p = 12; p + 8 <= dv.byteLength;) {
      const len = dv.getUint32(p, true), type = dv.getUint32(p + 4, true), bytes = new Uint8Array(dv.buffer, dv.byteOffset + p + 8, Math.min(len, dv.byteLength - p - 8));
      if (type === 0x4E4F534A) j = JSON.parse(new TextDecoder().decode(bytes)); else if (type === 0x004E4942) bins.push(bytes);
      p += 8 + len;
    }
    if (!j) throw new Error('the .glb has no JSON part');
  }
  if (!j.asset || String(j.asset.version || '').split('.')[0] !== '2') throw new Error('not glTF 2.0');
  const req = (j.extensionsRequired || []).filter(x => x !== 'KHR_materials_emissive_strength' && x !== 'KHR_materials_unlit');
  if (req.length) throw new Error(`it needs ${req.join(', ')} (compressed or extended meshes are not read; export it without compression)`);
  const bufs = (j.buffers || []).map((b, i) => {
    if (b.uri === undefined) { if (!bins[0]) throw new Error('its data is missing (the .glb has no binary part)'); return bins[0]; }
    const d = b64(b.uri); if (!d) throw new Error(`its data is in another file (${String(b.uri).slice(0, 60)}): use a .glb, or a .gltf with the data inside`); return d; });
  const CT = { 5120: ['getInt8', 1, 127], 5121: ['getUint8', 1, 255], 5122: ['getInt16', 2, 32767], 5123: ['getUint16', 2, 65535], 5125: ['getUint32', 4, 0], 5126: ['getFloat32', 4, 0] };
  const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const acc = (i, asIndex = false) => { // an accessor's numbers (strided, normalised integers made 0..1)
    const a = j.accessors && j.accessors[i]; if (!a) throw new Error(`accessor ${i} is missing`);
    if (a.sparse) throw new Error('sparse accessors are not read');
    const [get, sz, max] = CT[a.componentType] || [], nc = NC[a.type]; if (!get || !nc) throw new Error(`accessor ${i} has an unknown type`);
    const out = new (asIndex ? Uint32Array : Float32Array)(a.count * nc); if (a.bufferView === undefined) return out;
    const bv = j.bufferViews[a.bufferView], buf = bufs[bv.buffer], stride = bv.byteStride || nc * sz, off = (bv.byteOffset || 0) + (a.byteOffset || 0);
    if (!buf || off + (a.count - 1) * stride + nc * sz > Math.min(buf.byteLength, (bv.byteOffset || 0) + bv.byteLength)) throw new Error(`accessor ${i} runs past its data`);
    const dv = new DataView(buf.buffer, buf.byteOffset + off);
    for (let k = 0; k < a.count; k++) for (let c = 0; c < nc; c++) { let v = dv[get](k * stride + c * sz, true); if (a.normalized && max) v = Math.max(v / max, -1); out[k * nc + c] = v; }
    return out;
  };
  const skins = (j.skins || []).map((sk, si) => { // a skin's joints (nodes) and each one's inverse bind matrix (none given: the identity)
    const jt = (sk.joints || []).map(Number); if (jt.some(x => !Number.isInteger(x) || !j.nodes || !j.nodes[x])) throw new Error(`skin ${si} names a joint that is not there`);
    const ib = sk.inverseBindMatrices !== undefined ? acc(sk.inverseBindMatrices) : null;
    return { joints: jt, ibm: jt.map((_, k) => ib && ib.length >= 16 * (k + 1) ? ib.slice(16 * k, 16 * k + 16) : m4.id()) }; });
  const prims = [], kids = new Set(); (j.nodes || []).forEach(n => (n.children || []).forEach(c => kids.add(c)));
  const sc = j.scenes && j.scenes[j.scene || 0], roots = sc ? sc.nodes || [] : (j.nodes || []).map((_, i) => i).filter(i => !kids.has(i));
  let nv = 0, skipped = 0;
  const walk = (ni, parent, depth) => {
    const n = j.nodes[ni]; if (!n || depth > 64) return;
    const m = m4.mul(parent, n.matrix ? Float32Array.from(n.matrix) : m4.trs(n.translation, n.rotation, n.scale));
    const mesh = n.mesh !== undefined && j.meshes && j.meshes[n.mesh];
    if (mesh) for (const p of mesh.primitives || []) {
      if (p.mode !== undefined && p.mode !== 4) { skipped++; continue; } // (points, lines, strips: not drawn)
      if (!p.attributes || p.attributes.POSITION === undefined) continue;
      const pos = acc(p.attributes.POSITION); nv += pos.length / 3; if (nv > G3MAXV) throw new Error(`more than ${G3MAXV / 1e6} million points`);
      const idx = p.indices !== undefined ? acc(p.indices, true) : null, uv = p.attributes.TEXCOORD_0 !== undefined ? acc(p.attributes.TEXCOORD_0) : null;
      const nrm = p.attributes.NORMAL !== undefined ? acc(p.attributes.NORMAL) : g3Normals(pos, idx);
      const mat = (j.materials || [])[p.material] || {}, pbr = mat.pbrMetallicRoughness || {}, ext = mat.extensions || {};
      const es = ext.KHR_materials_emissive_strength ? +ext.KHR_materials_emissive_strength.emissiveStrength || 1 : 1;
      const ti = pbr.baseColorTexture && j.textures && j.textures[pbr.baseColorTexture.index], tex = ti && ti.source !== undefined ? ti.source : null;
      const inf = []; // a skinned mesh: its joints and weights (four a set, JOINTS_0 / WEIGHTS_0, then _1 ...)
      if (n.skin !== undefined && skins[n.skin]) for (let s = 0; p.attributes['JOINTS_' + s] !== undefined && p.attributes['WEIGHTS_' + s] !== undefined; s++) {
        const jn = acc(p.attributes['JOINTS_' + s], true), wt = acc(p.attributes['WEIGHTS_' + s]);
        if (jn.length !== pos.length / 3 * 4 || wt.length !== jn.length) throw new Error('its joints or weights are not four to a point'); inf.push([jn, wt]); }
      prims.push({ node: ni, pos, nrm, uv: tex !== null ? uv : null, idx, m: inf.length ? m4.id() : m, base: (pbr.baseColorFactor || [1, 1, 1, 1]).slice(0, 4).map(Number), // (a skinned mesh: its node's own place left out, as glTF says)
        emis: (mat.emissiveFactor || [0, 0, 0]).map(v => +v * es), tex: uv ? tex : null, blend: mat.alphaMode === 'BLEND', ...(inf.length ? { skin: n.skin, inf } : {}) });
    }
    for (const c of n.children || []) walk(c, m, depth + 1);
  };
  for (const r of roots) walk(r, m4.id(), 0);
  if (!prims.length) throw new Error(skipped ? 'it has no triangles (only points or lines)' : 'it has no meshes');
  // the node tree as it stands, and the animations of its nodes (a channel on a node given as a matrix, or on morph weights, is left out)
  const v3 = (a, d) => Array.isArray(a) && a.length >= d.length ? a.slice(0, d.length).map(Number) : d.slice();
  const nodes = (j.nodes || []).map(n => ({ t: v3(n.translation, [0, 0, 0]), r: v3(n.rotation, [0, 0, 0, 1]), s: v3(n.scale, [1, 1, 1]), mat: n.matrix ? Float32Array.from(n.matrix) : null,
    kids: (n.children || []).filter(c => Number.isInteger(c)) }));
  let animLeft = 0;
  const clips = (j.animations || []).map((an, gi) => { const ch = []; let len = 0;
    for (const c of an.channels || []) { const t = c.target || {}, sm = (an.samplers || [])[c.sampler];
      if (!sm || !nodes[t.node] || nodes[t.node].mat || !['translation', 'rotation', 'scale'].includes(t.path)) { animLeft++; continue; }
      const interp = sm.interpolation === 'STEP' || sm.interpolation === 'CUBICSPLINE' ? sm.interpolation : 'LINEAR', nc = t.path === 'rotation' ? 4 : 3;
      const tin = acc(sm.input), vout = acc(sm.output);
      if (!tin.length || vout.length < tin.length * nc * (interp === 'CUBICSPLINE' ? 3 : 1)) { animLeft++; continue; }
      len = Math.max(len, tin[tin.length - 1]); ch.push({ node: t.node, path: t.path, interp, t: tin, v: vout, nc }); }
    return { index: gi, name: typeof an.name === 'string' && an.name.trim() ? an.name.trim().slice(0, 80) : `animation ${gi + 1}`, len, ch }; }).filter(c => c.ch.length && c.len > 0);
  const images = (j.images || []).map(im => { // the pictures' bytes (one in another file: left out, the colour alone is drawn)
    if (im.bufferView !== undefined) { const bv = j.bufferViews[im.bufferView], b = bufs[bv.buffer]; return { mime: im.mimeType || 'image/png', bytes: b.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength) }; }
    const d = im.uri ? b64(im.uri) : null; return d ? { mime: (/^data:([^;,]+)/.exec(im.uri) || [])[1] || 'image/png', bytes: d } : null; });
  const restW = g3Pose({ nodes, roots }, { ch: [] }, 0); // the joints where the nodes stand: each skinned mesh in that pose, kept (and measured below)
  for (const p of prims) if (p.inf) p.rest = g3Skin(p, skins[p.skin], restW);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; let tris = 0;
  for (const p of prims) { tris += (p.idx ? p.idx.length : p.pos.length / 3) / 3; const P = p.rest ? p.rest.pos : p.pos;
    for (let k = 0; k < P.length; k += 3) { const w = m4.pt(p.m, [P[k], P[k + 1], P[k + 2]]); for (let c = 0; c < 3; c++) { if (w[c] < lo[c]) lo[c] = w[c]; if (w[c] > hi[c]) hi[c] = w[c]; } } }
  const center = lo.map((v, c) => (v + hi[c]) / 2), radius = Math.max(1e-6, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2);
  return { name, prims, images, bounds: { min: lo, max: hi, center, radius }, tris: Math.round(tris), skipped, nodes, roots, clips, animLeft, skins };
}
// ---- the model's animation: a channel's value at t seconds (glTF's three ways between keys), every node's world matrix at t ----
function g3Slerp(a, b, u) { // quaternions, the short way round
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], q = b; if (d < 0) { d = -d; q = b.map(x => -x); }
  let ka = 1 - u, kb = u; if (d < 0.9995) { const th = Math.acos(Math.min(1, d)), sn = Math.sin(th); ka = Math.sin((1 - u) * th) / sn; kb = Math.sin(u * th) / sn; }
  const o = a.map((x, i) => ka * x + kb * q[i]), l = Math.hypot(...o) || 1; return o.map(x => x / l);
}
function g3Sample(c, t) { // before the first key the first value, after the last the last
  const T = c.t, n = T.length, nc = c.nc, cub = c.interp === 'CUBICSPLINE', w = cub ? 3 * nc : nc, val = (k, part = cub ? 1 : 0) => Array.from(c.v.subarray(k * w + part * nc, k * w + part * nc + nc));
  if (n === 1 || t <= T[0]) return val(0); if (t >= T[n - 1]) return val(n - 1);
  let lo = 0, hi = n - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (T[mid] <= t) lo = mid; else hi = mid; }
  const dt = T[hi] - T[lo], u = dt > 0 ? (t - T[lo]) / dt : 0;
  if (c.interp === 'STEP') return val(lo);
  if (cub) { // Hermite: the key's value, its out-tangent, the next key's in-tangent and value (tangents times the gap between the keys)
    const p0 = val(lo), m0 = val(lo, 2), p1 = val(hi), m1 = val(hi, 0), u2 = u * u, u3 = u2 * u;
    const o = p0.map((x, i) => (2 * u3 - 3 * u2 + 1) * x + (u3 - 2 * u2 + u) * dt * m0[i] + (-2 * u3 + 3 * u2) * p1[i] + (u3 - u2) * dt * m1[i]);
    if (c.path !== 'rotation') return o; const l = Math.hypot(...o) || 1; return o.map(x => x / l);
  }
  const a = val(lo), b = val(hi); return c.path === 'rotation' ? g3Slerp(a, b, u) : a.map((x, i) => x + (b[i] - x) * u);
}
function g3Pose(mod, clip, t) { // the nodes' world matrices with the clip at t seconds (a node the clip leaves alone stands as it is)
  const loc = mod.nodes.map(n => ({ t: n.t, r: n.r, s: n.s }));
  for (const c of clip.ch) loc[c.node][c.path === 'translation' ? 't' : c.path === 'rotation' ? 'r' : 's'] = g3Sample(c, t);
  const world = new Array(mod.nodes.length);
  const walk = (ni, parent, depth) => { const n = mod.nodes[ni]; if (!n || depth > 64 || world[ni]) return;
    world[ni] = m4.mul(parent, n.mat || m4.trs(loc[ni].t, loc[ni].r, loc[ni].s)); for (const k of n.kids) walk(k, world[ni], depth + 1); };
  for (const r of mod.roots) walk(r, m4.id(), 0);
  return world;
}
function g3Skin(p, sk, world, out) { // a skinned mesh's points and normals with its joints where world has them: each point by the sum of
  // weight x (joint's world matrix x its inverse bind matrix), the weights made to add up to 1 (as Blender's armature does); no weight: left where it is
  const J = sk.joints.map((ni, k) => m4.mul(world[ni] || m4.id(), sk.ibm[k])), P = p.pos, N = p.nrm, nv = P.length / 3;
  const pos = out ? out.pos : new Float32Array(P.length), nrm = out ? out.nrm : new Float32Array(P.length), M = new Float64Array(12);
  for (let v = 0; v < nv; v++) {
    M.fill(0); let sum = 0;
    for (const [jn, wt] of p.inf) for (let c = 0; c < 4; c++) { const w = wt[4 * v + c], m = J[jn[4 * v + c]]; if (!(w > 0) || !m) continue; sum += w;
      for (let col = 0; col < 4; col++) for (let r = 0; r < 3; r++) M[col * 3 + r] += w * m[col * 4 + r]; }
    const x = P[3 * v], y = P[3 * v + 1], z = P[3 * v + 2], a = N[3 * v], b = N[3 * v + 1], c = N[3 * v + 2];
    if (!(sum > 0)) { pos.set([x, y, z], 3 * v); nrm.set([a, b, c], 3 * v); continue; }
    for (let i = 0; i < 12; i++) M[i] /= sum;
    for (let r = 0; r < 3; r++) { pos[3 * v + r] = M[r] * x + M[3 + r] * y + M[6 + r] * z + M[9 + r]; nrm[3 * v + r] = M[r] * a + M[3 + r] * b + M[6 + r] * c; }
    const l = Math.hypot(nrm[3 * v], nrm[3 * v + 1], nrm[3 * v + 2]) || 1; nrm[3 * v] /= l; nrm[3 * v + 1] /= l; nrm[3 * v + 2] /= l;
  }
  return { pos, nrm };
}
function g3ClipAt(tt, o = opt) { // the clip and how far into it (seconds) at song time tt; null: the model stands as it is
  const mod = G3M.mod; if (!mod || !mod.clips || !mod.clips.length || o.g3anim === 'off' || RMQ && RMQ.matches) return null;
  const ci = Math.min(mod.clips.length, Math.max(1, Math.round(+o.g3clip || 1))) - 1, c = mod.clips[ci];
  const x = o.g3anim === 'bars' ? (song && song.map ? barOfT(tt, song.map) : tt / 2) / Math.max(0.25, +o.g3abars) * c.len : tt; // (no song: a bar every 2 s)
  return { ci, clip: c, t: (x % c.len + c.len) % c.len };
}
function g3Normals(pos, idx) { // smooth normals for a mesh that has none: each corner the sum of its faces' normals
  const n = new Float32Array(pos.length), nt = idx ? idx.length : pos.length / 3;
  for (let t = 0; t + 2 < nt; t += 3) {
    const [a, b, c] = idx ? [idx[t], idx[t + 1], idx[t + 2]] : [t, t + 1, t + 2], P = k => [pos[3 * k], pos[3 * k + 1], pos[3 * k + 2]];
    const p = P(a), q = P(b), r = P(c), u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const k of [a, b, c]) for (let i = 0; i < 3; i++) n[3 * k + i] += f[i];
  }
  for (let k = 0; k < n.length; k += 3) { const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1; n[k] /= l; n[k + 1] /= l; n[k + 2] /= l; }
  return n;
}
const g3FitOf = (mod, size = 1) => { const b = mod.bounds, k = 2.4 * size / b.radius; return { scale: k, move: [-k * b.center[0], -k * b.min[1], -k * b.center[2]] }; };
const g3Fit = (mod, size = 1) => { const b = mod.bounds, k = 2.4 * size / b.radius; // the model in the middle, 2.4 units round (g3msize times), standing on the floor
  return m4.mul(Float32Array.of(k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, -k * b.center[0], -k * b.min[1], -k * b.center[2], 1), m4.id()); };

// ---- the model of His own: kept in this browser, like the subject ----
const G3M = { name: '', blob: null, mod: null, gpu: null, err: '' };
async function g3SetModel(blob, name, keep = true) {
  let mod; try { const ab = await blob.arrayBuffer(); mod = g3Parse(/\.gltf$/i.test(name) ? new TextDecoder().decode(ab) : ab, name); }
  catch (e) { throw new Error(tr('g3_err').replace('{name}', name).replace('{why}', e.message)); }
  g3Free(); Object.assign(G3M, { name, blob, mod, err: '' });
  if (keep && !WE) DB.set('model', { blob, name }).catch(() => {});
  if (typeof panelSync === 'function' && panelEl.innerHTML) panelSync();
  return mod;
}
function g3ClearModel() { g3Free(); Object.assign(G3M, { name: '', blob: null, mod: null, err: '' }); if (!WE) DB.set('model', null).catch(() => {}); if (typeof panelSync === 'function' && panelEl.innerHTML) panelSync(); }
async function g3Boot() { if (WE) return; try { const k = await DB.get('model'); if (k && k.blob) await g3SetModel(k.blob, k.name, false); } catch (e) { /* none kept, or unreadable */ } }
async function g3Take(file) { try { await g3SetModel(file, file.name); if (opt.g3 !== 'on') setOpt('g3', 'on'); } catch (e) { note(() => [tr('s_g3'), e.message]); } }

// ---- WebGL2 ----
const G3 = { cv: null, gl: null, bad: '', pts: null, mesh: null, box: null, stars: null, inkOf: '' };
const G3VS_P = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec4 c;
uniform mat4 vp; uniform float px, tw, kick; out vec4 col;
void main() { vec4 q = vp * vec4(p, 1.0); gl_Position = q;
  float s = 0.5 + 0.5 * sin(tw * (0.7 + 2.3 * c.a) + 40.0 * c.a);
  gl_PointSize = clamp(px * (0.55 + 0.6 * s + 0.9 * kick) / max(q.w, 0.2), 1.0, 48.0); col = vec4(c.rgb, 0.3 + 0.7 * s); }`;
const G3FS_P = `#version 300 es
precision mediump float; in vec4 col; out vec4 o;
void main() { vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; float a = col.a * (1.0 - r) * (1.0 - r); o = vec4(col.rgb * a, a); }`;
const G3VS_M = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 uv;
uniform mat4 vp, m; uniform mat3 nm; out vec3 wn; out vec3 wp; out vec2 tc; out float dep;
void main() { vec4 w = m * vec4(p, 1.0); wp = w.xyz; wn = nm * n; tc = uv; gl_Position = vp * w; dep = gl_Position.w; }`;
const G3FS_M = `#version 300 es
precision highp float; in vec3 wn; in vec3 wp; in vec2 tc; in float dep;
uniform vec4 base; uniform vec3 emis, eye, ink; uniform sampler2D tex; uniform float useTex, glow, fogN, fogF; out vec4 o;
void main() { vec3 N = normalize(wn); if (!gl_FrontFacing) N = -N;
  vec4 b = base * (useTex > 0.5 ? texture(tex, tc) : vec4(1.0));
  float d = max(dot(N, normalize(vec3(0.4, 0.9, 0.5))), 0.0), rim = pow(1.0 - max(dot(N, normalize(eye - wp)), 0.0), 3.0);
  vec3 c = b.rgb * (0.3 + 0.7 * d) + emis + ink * rim * glow;
  float a = b.a * (1.0 - clamp((dep - fogN) / (fogF - fogN), 0.0, 1.0)); o = vec4(c * a, a); }`;
function g3Prog(gl, vs, fs) {
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('a shader did not compile: ' + (gl.getShaderInfoLog(s) || '?')); return s; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('the shaders did not link: ' + (gl.getProgramInfoLog(p) || '?'));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
  return { p, u };
}
function g3Init() {
  if (G3.gl) return true; if (G3.bad) return false;
  try {
    if (WE) throw new Error('the wallpaper has no 3D layer');
    const cv = mk(16, 16), gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true });
    if (!gl || typeof WebGL2RenderingContext === 'undefined' || !(gl instanceof WebGL2RenderingContext)) throw new Error('this browser has no WebGL2');
    G3.pts = g3Prog(gl, G3VS_P, G3FS_P); G3.mesh = g3Prog(gl, G3VS_M, G3FS_M);
    G3.box = g3Upload(gl, g3Box());
    cv.addEventListener && cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G3.gl = null; G3.stars = null; G3M.gpu = null; });
    G3.cv = cv; G3.gl = gl; return true;
  } catch (e) { G3.bad = String(e && e.message || e); if (typeof panelSync === 'function' && panelEl.innerHTML) panelSync(); return false; }
}
function g3Box() { // a unit box standing on the floor (x, z -0.5..0.5, y 0..1): 6 faces of 4 corners with their own normals, turning anticlockwise seen from outside
  const pos = [], nrm = [], idx = [];
  for (const [n, u, v] of [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]]) {
    const k = pos.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(...[0, 1, 2].map(c => 0.5 * (n[c] + a * u[c] + b * v[c]) + (c === 1 ? 0.5 : 0))); nrm.push(...n); }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  return { pos: Float32Array.from(pos), nrm: Float32Array.from(nrm), idx: Uint32Array.from(idx) };
}
function g3Upload(gl, d) { // a mesh's arrays -> a vertex array (flat normals where it has none); a skinned mesh's points and normals change each frame
  const vao = gl.createVertexArray(), use = d.inf ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW; gl.bindVertexArray(vao);
  const put = (loc, arr, n) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, use); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); return b; };
  const pb = put(0, d.rest ? d.rest.pos : d.pos, 3), nb = put(1, d.rest ? d.rest.nrm : d.nrm || g3Normals(d.pos, d.idx), 3);
  if (d.uv) put(2, d.uv, 2); else { gl.disableVertexAttribArray(2); gl.vertexAttrib2f(2, 0, 0); }
  let n = d.pos.length / 3; if (d.idx) { const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d.idx, gl.STATIC_DRAW); n = d.idx.length; }
  gl.bindVertexArray(null); return { vao, n, idx: !!d.idx, pb, nb, pose: 'rest' };
}
function g3SkinGpu(gl, mod, v, p, ca, pose) { // a skinned mesh's points on the card for this frame's pose (sent again only when the pose changed)
  const key = ca ? ca.ci + ':' + ca.t : 'rest'; if (v.pose === key) return;
  const r = ca ? g3Skin(p, mod.skins[p.skin], pose, v.buf || (v.buf = { pos: new Float32Array(p.pos.length), nrm: new Float32Array(p.pos.length) })) : p.rest;
  gl.bindBuffer(gl.ARRAY_BUFFER, v.pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, r.pos); gl.bindBuffer(gl.ARRAY_BUFFER, v.nb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, r.nrm); v.pose = key;
}
function g3Free() { const gl = G3.gl; if (gl && G3M.gpu) for (const t of G3M.gpu.tex) if (t) gl.deleteTexture(t); G3M.gpu = null; }
function g3ModelGpu(gl) { // the model on the card, its pictures decoded on the side (drawn without them until they are)
  if (G3M.gpu || !G3M.mod) return G3M.gpu;
  const mod = G3M.mod, g = { prims: mod.prims.map(p => ({ p, v: g3Upload(gl, p) })), tex: mod.images.map(() => null) };
  mod.images.forEach((im, i) => { if (!im || typeof createImageBitmap !== 'function') return;
    createImageBitmap(new Blob([im.bytes], { type: im.mime })).then(bm => { if (G3M.gpu !== g || G3.gl !== gl) return;
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bm); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); g.tex[i] = t; }).catch(() => {}); });
  return G3M.gpu = g;
}
function g3StarData() { // 2400 stars on a shell 14 - 40 units out, a third of them in a tilted band, the same every time (rng 1693): places,
  // which colour of g3StarPal, and a seed 0..1 (its twinkle's speed and phase, and its colour's alpha on the GPU)
  const r = rng(1693), N = 2400, pos = new Float32Array(N * 3), pal = new Uint8Array(N), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    let x, y, z; if (i % 3 === 0) { const a = r() * TAU, d = 14 + 26 * r(); x = d * Math.cos(a); z = d * Math.sin(a); y = (r() - 0.5) * 3 + 0.35 * x; }
    else { const u = 2 * r() - 1, a = r() * TAU, d = 14 + 26 * Math.sqrt(r()); x = d * Math.sqrt(1 - u * u) * Math.cos(a); y = d * u; z = d * Math.sqrt(1 - u * u) * Math.sin(a); }
    pos.set([x, y, z], 3 * i); pal[i] = Math.floor(r() * 5); seed[i] = r();
  }
  return { pos, pal, seed, n: N };
}
function g3Pal() { // the 3D layer's colours: the pillars' and rings' gradient (lowest band first), the stars' five, the strings' gradient, their frame and
  // the lights on them (83-gl3d-forms.js); a look other than the default gives its own (P.g3: 74-look.js, 75-look-star.js; there also its spectrum's form)
  const D = { bars: [A.violet, A.magenta, A.cyan], stars: [T.fg, T.fg, A.cyan, A.violet, A.magenta], // (the default: the theme's ink, twice as likely, and the three accents)
    strings: [T.fg, A.cyan, A.magenta], frame: A.violetL, glint: T.fg };
  const P = typeof LOOK === 'object' && LOOK.on; return P && P.g3 ? Object.assign(D, P.g3) : D;
}
const g3StarPal = () => g3Pal().stars;
function g3Stars(gl) { // the stars on the GPU, made again when their colours change (the theme's ink, a look)
  const pal0 = g3StarPal(), ink = pal0.join(); if (G3.stars && G3.inkOf === ink) return G3.stars;
  const S = g3StarData(), N = S.n, pal = pal0.map(c => g3rgb(c)), col = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { const c = pal[S.pal[i]]; col.set([c[0], c[1], c[2], S.seed[i]], 4 * i); }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  for (const [loc, arr, n] of [[0, S.pos, 3], [1, col, 4]]) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); }
  gl.bindVertexArray(null); G3.inkOf = ink; return G3.stars = { vao, n: N };
}
const g3BarCol = (u, accs = g3Pal().bars.map(c => g3rgb(c))) => { // a pillar's colour, u = 0 (lowest band) .. 1, along the gradient (the default: violet, magenta, cyan)
  const k = accs.length - 1, c0 = accs[Math.min(k - 1, Math.floor(u * k))], c1 = accs[Math.min(k, Math.floor(u * k) + 1)], f = u * k % 1; return [0, 1, 2].map(x => c0[x] + (c1[x] - c0[x]) * f); };
function g3Export(nb, fov0) { // the stars and pillars for an export (meta.layer3d), as numbers and rules that bridge/blender/lyra_blender.py builds them from
  const hex = c => '#' + c.slice(0, 3).map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase(), r3 = v => Math.round(v * 1e3) / 1e3, r4 = v => Math.round(v * 1e4) / 1e4;
  const form = +opt.g3bars ? g3Form() : null;
  const out = { about: 'the 3D layer\'s stars and its spectrum (pillars, strings or rings: form), in the camera\'s space (Blender: (x, -z, y)); song_time, kick, hat and band_NN are channels, sens a setting',
    place: opt.g3pos, amount: +opt.g3amt, ink: hex(g3rgb(T.fg)), light: { towards: [0.4, 0.9, 0.5], lit: '0.3 + 0.7 * max(0, normal . towards)' }, form: form === 'bars' ? 'pillars' : form, stars: null, pillars: null, strings: null, rings: null };
  if (+opt.g3stars) { const S = g3StarData(), pts = [];
    for (let i = 0; i < S.n; i++) pts.push([r3(S.pos[3 * i]), r3(S.pos[3 * i + 1]), r3(S.pos[3 * i + 2]), S.pal[i], r4(S.seed[i])]);
    out.stars = { count: S.n, palette: g3StarPal().map(c => hex(g3rgb(c))), points_are: '[x, y, z, palette index, seed]',
      twinkle: 's = 0.5 + 0.5 * sin(song_time * (0.7 + 2.3 * seed) + 40 * seed)', shine: '0.3 + 0.7 * s',
      radius: 'size * (0.55 + 0.6 * s + 0.9 * kick), size = 0.0374209 * tan(cam_fov / 2): a ball as bright as the page\'s soft dot (70/1080 of the view\'s height at depth 1 for tan(fov/2) = 1, its glow fading as (1 - r^2)^2)',
      size: r4(70 / 1080 / Math.sqrt(3) * Math.tan((+fov0 || +opt.g3fov) * Math.PI / 360)), points: pts }; }
  if (form && form !== 'bars') Object.assign(out, g3FormExport(nb));
  out.more = g3MoreExport(); // (84-gl3d-more.js)
  if (form === 'bars') { const per = NBAND / nb, cols = [];
    for (let j = 0; j < nb; j++) cols.push(hex(g3BarCol((j * per + (per - 1) / 2) / (NBAND - 1))));
    out.pillars = { per_side: nb, ring: 3.4, width: r4(0.16 * per), sens: +opt.sens, colors: cols,
      place: 'pillar j (0 = lowest band) of a side stands at angle a = side * (j + 0.5) / per_side * 180 degrees (side -1: left, 1: right; 0 is in front, +z): at (ring * sin a, 0, ring * cos a), turned a about y',
      height: '0.04 + 2.2 * min(1.4, sens * band)', base: 'colour * 0.55', glow: 'colour * (0.15 + 0.6 * min(1.4, sens * band) * (0.45 + 0.55 * min(1, kick + 0.3 * hat)))',
      sides: 'the page puts the left channel on the left and the right on the right; the export\'s bands are the two averaged, so both sides here follow band_NN (export 64 bands for the page\'s 64 a side)' }; }
  return out;
}
function g3Layer(pos) { // the 3D layer into the view (called by backdrop(): 'back' after the paper, 'front' after the lines)
  if (WE || opt.g3 !== 'on' || opt.g3pos !== pos || !(+opt.g3amt > 0) || !g3Init()) return;
  const gl = G3.gl, vw = VX1 - VX0, vh = VY1 - VY0, k = Math.min(VS, 4096 / vw, 4096 / vh), w = Math.max(16, Math.round(vw * k)), h = Math.max(16, Math.round(vh * k));
  if (G3.cv.width !== w || G3.cv.height !== h) { G3.cv.width = w; G3.cv.height = h; }
  const tt = F ? F.tt : idleSec, cam = g3Cam(tt), proj = m4.persp(cam.fovy, w / h, 0.05, 200), view = m4.look(cam.eye, cam.at), vp = m4.mul(proj, view);
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  const ink = g3rgb(T.fg), kick = F ? F.kick : 0, lv = F ? 0.45 + 0.55 * Math.min(1, F.kick + 0.3 * F.hi) : 0.6;
  const M = G3.mesh; gl.useProgram(M.p); gl.uniformMatrix4fv(M.u.vp, false, vp); gl.uniform3fv(M.u.eye, cam.eye); gl.uniform3fv(M.u.ink, ink.slice(0, 3));
  gl.uniform1f(M.u.fogN, cam.dist + 4); gl.uniform1f(M.u.fogF, cam.dist + 30); gl.uniform1i(M.u.tex, 0);
  const draw = (v, m, base, emis, glow, tex = null, both = false) => {
    gl.uniformMatrix4fv(M.u.m, false, m); gl.uniformMatrix3fv(M.u.nm, false, m4.nrm(m)); gl.uniform4fv(M.u.base, base); gl.uniform3fv(M.u.emis, emis); gl.uniform1f(M.u.glow, glow);
    gl.uniform1f(M.u.useTex, tex ? 1 : 0); if (tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); }
    if (both) gl.disable(gl.CULL_FACE); else { gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); }
    gl.bindVertexArray(v.vao); if (v.idx) gl.drawElements(gl.TRIANGLES, v.n, gl.UNSIGNED_INT, 0); else gl.drawArrays(gl.TRIANGLES, 0, v.n);
  };
  const form = +opt.g3bars ? g3Form() : 'none';
  if (form === 'bars') { // 128 pillars on a ring 3.4 units round: the left channel's 64 bands round one side, the right's round the other, low at the front
    const accs = g3Pal().bars.map(c => g3rgb(c));
    for (let i = 0; i < 2 * NBAND; i++) {
      const b = i % NBAND, side = i < NBAND ? -1 : 1, v = Math.min(1.4, +opt.sens * ((i < NBAND ? bandL : bandR)[b] || 0)), a = side * (b + 0.5) / NBAND * Math.PI; // (left on the view's left)
      const hgt = 0.04 + 2.2 * v, col = g3BarCol(b / (NBAND - 1), accs), s = Math.sin(a), c = Math.cos(a);
      const m = Float32Array.of(0.16 * c, 0, -0.16 * s, 0, 0, hgt, 0, 0, 0.16 * s, 0, 0.16 * c, 0, 3.4 * s, 0, 3.4 * c, 1);
      draw(G3.box, m, [...col.map(x => x * 0.55), 1], col.map(x => x * (0.15 + 0.6 * v * lv)), 0.5);
    }
  }
  if (+opt.g3model && G3M.mod) { const g = g3ModelGpu(gl), fit = g3Fit(G3M.mod, +opt.g3msize), still = RMQ && RMQ.matches, ca = g3ClipAt(tt), pose = ca ? g3Pose(G3M.mod, ca.clip, ca.t) : null;
    const bump = still ? 1 : 1 + 0.04 * +opt.g3push * kick, mb = m4.mul(Float32Array.of(bump, 0, 0, 0, 0, bump, 0, 0, 0, 0, bump, 0, 0, 0, 0, 1), fit);
    const pm = p => !p.inf && pose && pose[p.node] ? pose[p.node] : p.m; // (the node where the clip has it now; a skinned mesh is moved by its joints instead)
    for (const { p, v } of g.prims) if (p.inf) g3SkinGpu(gl, G3M.mod, v, p, ca, pose);
    for (const { p, v } of g.prims) { if (p.blend) continue; draw(v, m4.mul(mb, pm(p)), p.base, p.emis.map(x => x * (0.6 + 0.6 * lv)), 0.35, p.tex !== null ? g.tex[p.tex] : null, true); } // (both sides: a mirrored node turns its faces round)
    gl.depthMask(false); for (const { p, v } of g.prims) if (p.blend) draw(v, m4.mul(mb, pm(p)), p.base, p.emis, 0.35, p.tex !== null ? g.tex[p.tex] : null, true); gl.depthMask(true); }
  g3MoreDraw(gl, vp, cam, tt, kick, h); // (more in the background, behind the spectrum: 84-gl3d-more.js)
  if (form === 'strings' || form === 'rings') g3FormDraw(gl, vp, cam, tt, kick, h); // (the strings or the rings: 83-gl3d-forms.js)
  if (+opt.g3stars) { const S = g3Stars(gl), P = G3.pts; gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.vp, false, vp);
    gl.uniform1f(P.u.px, 7 * h / 1080 * 10); gl.uniform1f(P.u.tw, tt); gl.uniform1f(P.u.kick, kick); gl.bindVertexArray(S.vao); gl.drawArrays(gl.POINTS, 0, S.n); gl.depthMask(true); }
  gl.bindVertexArray(null);
  ctx.save(); ctx.globalAlpha = Math.min(1, +opt.g3amt); ctx.drawImage(G3.cv, VX0, VY0, vw, vh); ctx.restore();
}

// ---- P > 3D ----
function g3Panel() {
  const at = document.getElementById('o_reset'); if (!at || document.getElementById('o_g3pick')) return;
  const sel = (id, items) => `<select id="o_${id}">${items.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>`;
  const row = (lab, ctl, out = '') => `<label><span>${lab}</span>${ctl}<output id="v_${out}"></output></label>`;
  const sld = (id, a, b, st) => `<input type="range" id="o_${id}" min="${a}" max="${b}" step="${st}">`, ck = k => `<label><input type="checkbox" id="o_${k}"><span>${tr('c_' + k)}</span></label>`;
  at.insertAdjacentHTML('beforebegin', `<h4>${tr('s_g3')}</h4><div class="chk">${ck('g3')}</div>` + row(tr('l_g3pos'), sel('g3pos', [['back', tr('o_g3_back')], ['front', tr('o_g3_front')]]))
    + `<div class="chk">${ck('g3stars')}${ck('g3bars')}${ck('g3model')}</div>` + row(tr('l_g3form'), sel('g3form', G3FORMS.map(k => [k, tr('o_g3f_' + k)])))
    + G3SL.map(([k, a, b, st]) => row(tr('l_' + k), sld(k, a, b, st), k)).join('')
    + row(tr('l_g3anim'), sel('g3anim', [['loop', tr('o_g3a_loop')], ['bars', tr('o_g3a_bars')], ['off', tr('o_g3a_off')]])) + row(tr('l_g3abars'), sld('g3abars', 0.25, 16, 0.25), 'g3abars')
    + row(tr('l_g3clip'), sel('g3clip', [])) + `<div class="chk"><button id="o_g3pick">${tr('b_g3pick')}</button><button id="o_g3clear">${tr('b_g3clear')}</button></div><small id="o_g3info"></small>`);
  const $ = id => document.getElementById('o_' + id);
  $('g3').addEventListener('change', e => { setOpt('g3', e.target.checked ? 'on' : 'off'); e.target.blur(); });
  $('g3pos').addEventListener('change', e => { setOpt('g3pos', e.target.value); e.target.blur(); });
  $('g3anim').addEventListener('change', e => { setOpt('g3anim', e.target.value); e.target.blur(); });
  $('g3form').addEventListener('change', e => { setOpt('g3form', e.target.value); e.target.blur(); });
  $('g3clip').addEventListener('change', e => { setOpt('g3clip', +e.target.value); e.target.blur(); });
  $('g3abars').addEventListener('input', e => setOpt('g3abars', e.target.value));
  for (const k of ['g3stars', 'g3bars', 'g3model']) $(k).addEventListener('change', e => { setOpt(k, e.target.checked ? 1 : 0); e.target.blur(); });
  for (const [k] of G3SL) $(k).addEventListener('input', e => setOpt(k, e.target.value));
  $('g3pick').addEventListener('click', e => { e.target.blur(); pickFiles('model').then(es => { if (es.length) g3Take(es[0].file); }); });
  $('g3clear').addEventListener('click', e => { e.target.blur(); g3ClearModel(); });
}
const G3SL = [['g3yaw', -180, 180, 1, '°'], ['g3pitch', -80, 80, 1, '°'], ['g3dist', 2, 40, 0.1, ''], ['g3fov', 15, 110, 1, '°'], ['g3h', -5, 5, 0.05, ''],
  ['g3spin', -45, 45, 0.5, '°'], ['g3push', 0, 2, 0.05, ''], ['g3amt', 0, 1, 0.01, '%'], ['g3msize', 0.1, 5, 0.05, '×']];
function g3Sync() {
  const $ = id => document.getElementById('o_' + id); if (!$('g3pick')) return;
  const out = (id, s) => { const o = document.getElementById('v_' + id); if (o) o.textContent = s; };
  $('g3').checked = opt.g3 === 'on'; $('g3pos').value = opt.g3pos; $('g3form').value = opt.g3form; $('g3form').disabled = !+opt.g3bars; for (const k of ['g3stars', 'g3bars', 'g3model']) $(k).checked = !!+opt[k];
  for (const [k, , , , u] of G3SL) { if (document.activeElement !== $(k)) $(k).value = opt[k]; out(k, u === '%' ? Math.round(opt[k] * 100) + '%' : u === '×' ? '×' + opt[k] : (Math.round(opt[k] * 100) / 100) + u); }
  $('g3clear').disabled = !G3M.mod;
  const cl = G3M.mod && G3M.mod.clips || [], cs = $('g3clip'), key = cl.map(c => c.name).join('\n'); // (the model's animations, by name)
  if (cs.dataset.of !== key) { cs.dataset.of = key; cs.innerHTML = cl.map((c, i) => `<option value="${i + 1}">${String(c.name).replace(/[&<>"]/g, ch => `&#${ch.charCodeAt(0)};`)} (${Math.round(c.len * 10) / 10} s)</option>`).join(''); }
  cs.value = String(Math.min(cl.length, opt.g3clip)); cs.disabled = !cl.length; $('g3anim').value = opt.g3anim; $('g3anim').disabled = !cl.length;
  if (document.activeElement !== $('g3abars')) $('g3abars').value = opt.g3abars; out('g3abars', String(opt.g3abars)); $('g3abars').disabled = !cl.length || opt.g3anim !== 'bars';
  $('g3info').textContent = G3.bad ? tr('g3_bad').replace('{why}', G3.bad) : G3M.mod ? tr('g3_on').replace('{name}', G3M.name).replace('{tris}', G3M.mod.tris.toLocaleString()) + (cl.length ? ' · ' + tr('g3_anims').replace('{n}', cl.length) : '') : opt.g3 === 'on' ? tr('g3_none') : tr('g3_off');
}
function g3Describe(tt) { // the layer for the bridge: is it on, can it draw, the model, the camera now (or at tt)
  const t1 = tt !== undefined ? +tt : F ? F.tt : song ? songT() : 0, c = g3Cam(t1);
  return { on: opt.g3 === 'on', webgl2: G3.gl ? true : G3.bad ? false : null, why_not: G3.bad || null,
    model: G3M.mod ? { name: G3M.name, triangles: G3M.mod.tris, meshes: G3M.mod.prims.length, pictures: G3M.mod.images.filter(Boolean).length, left_out: G3M.mod.skipped,
      animations: (G3M.mod.clips || []).map((c, i) => ({ number: i + 1, name: c.name, seconds: Math.round(c.len * 1000) / 1000, channels: c.ch.length })),
      ...(G3M.mod.animLeft ? { animation_channels_left_out: G3M.mod.animLeft } : {}),
      ...((G3M.mod.skins || []).length ? { skins: G3M.mod.skins.length, skinned_meshes: G3M.mod.prims.filter(p => p.inf).length } : {}),
      animation_now: (ca => ca ? { number: ca.ci + 1, name: ca.clip.name, t: Math.round(ca.t * 1000) / 1000 } : null)(g3ClipAt(t1)) } : null,
    camera: { t: Math.round(t1 * 1000) / 1000, eye: c.eye.map(v => Math.round(v * 1000) / 1000), look_at: c.at, fov_deg: +opt.g3fov, yaw_deg: c.yaw, pitch_deg: c.pitch, distance: c.dist },
    settings: Object.fromEntries(Object.keys(PDEF).filter(k => k.startsWith('g3')).map(k => [k, opt[k]])) };
}
if (!WE) Object.assign(window.lyraBridge, {
  // the 3D layer: { model: { base64, name } } sets His model (kept in this browser), { clear_model: true } removes it, { at } the camera at a time; always the layer as it is
  async g3(a = {}) {
    if (a.clear_model) g3ClearModel();
    else if (a.model && a.model.base64) { const b = Uint8Array.from(atob(a.model.base64), ch => ch.charCodeAt(0)); await g3SetModel(new Blob([b]), a.model.name || 'model.glb'); }
    return g3Describe(a.at);
  } });
g3Boot();
