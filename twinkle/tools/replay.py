# Replays the WebGL2 calls that shot.mjs logged from the page's own 3D layer, on real OpenGL (Mesa's llvmpipe, through moderngl), with
# the page's own shaders (#version 300 es read as #version 330 core). Writes the frame as a PNG with straight (not premultiplied) alpha.
# python3 replay.py <log.json> <out.png>   (needs an X display: xvfb-run)
import sys, json, base64, re
import numpy as np, moderngl
from PIL import Image
d = json.load(open(sys.argv[1])); out = sys.argv[2]
ctx = moderngl.create_standalone_context(require=330)
TY = {'Float32Array': 'f4', 'Uint32Array': 'u4', 'Uint16Array': 'u2', 'Uint8Array': 'u1', 'Int32Array': 'i4'}
def arr(x):
    if isinstance(x, dict) and 't' in x: return np.frombuffer(base64.b64decode(x['b']), TY[x['t']])
    return np.array(x, 'f4')
src = {int(k): v for k, v in d['src'].items()}
shaders, progs, bufs, vaos = {}, {}, {}, {}
st = dict(prog=None, vao=None, abuf=None, blend=False, depth=False, cull=False, dmask=True, vp=(0, 0, 1920, 1080), clear=(0, 0, 0, 0))
fbo = [None, None]
def frame():
    w, h = st['vp'][2], st['vp'][3]
    if fbo[0] is None or fbo[0].size != (w, h):
        ms = ctx.framebuffer(ctx.renderbuffer((w, h), 4, samples=4), ctx.depth_renderbuffer((w, h), samples=4))
        fbo[0], fbo[1] = ms, ctx.framebuffer(ctx.renderbuffer((w, h), 4))
    return fbo[0]
def prog_of(ph):
    P = progs[ph]
    if P.get('mg') is None:
        vs, fs = [src[s] for s in P['sh']]
        fix = lambda s: s.replace('#version 300 es', '#version 330 core')
        P['mg'] = ctx.program(vertex_shader=fix(vs), fragment_shader=fix(fs))
        P['attr'] = {int(m.group(1)): m.group(2) for m in re.finditer(r'layout\s*\(\s*location\s*=\s*(\d+)\s*\)\s*in\s+\w+\s+(\w+)', vs)}
    return P
skipped = []
for name, args, rh in d['log']:
    a = args
    if name == 'createShader': shaders[rh] = a[0]
    elif name == 'createProgram': progs[rh] = {'sh': [], 'u': {}}
    elif name == 'attachShader': progs[a[0]['_h']]['sh'].append(a[1]['_h'])
    elif name == 'createBuffer': bufs[rh] = None
    elif name == 'createVertexArray': vaos[rh] = {'attr': {}, 'on': set(), 'idx': None}
    elif name == 'bindVertexArray': st['vao'] = a[0]['_h'] if a[0] else None
    elif name == 'bindBuffer':
        if a[0] == 34962: st['abuf'] = a[1]['_h'] if a[1] else None
        elif a[0] == 34963 and st['vao']: vaos[st['vao']]['idx'] = a[1]['_h'] if a[1] else None
    elif name == 'bufferData':
        x = arr(a[1]) if not isinstance(a[1], (int, float)) else np.zeros(int(a[1]), 'u1')
        if a[0] == 34962: bufs[st['abuf']] = x
        else: bufs[vaos[st['vao']]['idx']] = x
    elif name == 'bufferSubData':
        x = arr(a[2]); tgt = st['abuf'] if a[0] == 34962 else vaos[st['vao']]['idx']; b = bufs[tgt].view('u1').copy(); xb = x.view('u1'); b[a[1]:a[1] + len(xb)] = xb; bufs[tgt] = b.view(bufs[tgt].dtype)
    elif name == 'vertexAttribPointer': vaos[st['vao']]['attr'][a[0]] = (st['abuf'], a[1], a[4], a[5])
    elif name == 'enableVertexAttribArray': vaos[st['vao']]['on'].add(a[0])
    elif name == 'disableVertexAttribArray':
        if st['vao']: vaos[st['vao']]['on'].discard(a[0])
    elif name == 'useProgram': st['prog'] = a[0]['_h'] if a[0] else None
    elif name.startswith('uniform'):
        loc = a[0]
        if not loc: continue
        P = progs[loc['prog']]
        if name.startswith('uniformMatrix'): P['u'][loc['name']] = ('f4', arr(a[2]))
        elif name in ('uniform1i',): P['u'][loc['name']] = ('i4', np.array([a[1]], 'i4'))
        elif name.endswith('fv'): P['u'][loc['name']] = ('f4', arr(a[1]))
        else: P['u'][loc['name']] = ('f4', np.array(a[1:], 'f4'))
    elif name == 'enable' or name == 'disable':
        on = name == 'enable'; k = {3042: 'blend', 2929: 'depth', 2884: 'cull'}.get(a[0])
        if k: st[k] = on
    elif name == 'depthMask': st['dmask'] = bool(a[0])
    elif name == 'viewport': st['vp'] = tuple(a)
    elif name == 'clearColor': st['clear'] = tuple(a)
    elif name == 'clear':
        f = frame(); f.use(); f.depth_mask = True; f.clear(*st['clear'], depth=1.0)
    elif name in ('drawArrays', 'drawElements'):
        if name == 'drawElements': skipped.append(name); continue
        f = frame(); f.use(); P = prog_of(st['prog']); mg = P['mg']
        for un, (ty, v) in P['u'].items():
            key = un[:-3] if un.endswith('[0]') else un
            if key in mg: mg[key].write(v.astype(ty).tobytes())
        V = vaos[st['vao']]; content = []
        for loc in sorted(V['on']):
            bh, size, stride, off = V['attr'][loc]; an = P['attr'].get(loc)
            if an is None or an not in mg: continue
            assert stride == 0 and off == 0, (stride, off)
            content.append((ctx.buffer(bufs[bh].astype('f4').tobytes()), f'{size}f', an))
        vao = ctx.vertex_array(mg, content)
        ctx.enable_only((moderngl.BLEND if st['blend'] else 0) | (moderngl.DEPTH_TEST if st['depth'] else 0) | (moderngl.CULL_FACE if st['cull'] else 0) | moderngl.PROGRAM_POINT_SIZE)
        ctx.blend_func = (moderngl.ONE, moderngl.ONE_MINUS_SRC_ALPHA); ctx.depth_func = '<='; f.depth_mask = st['dmask']
        vao.render({4: moderngl.TRIANGLES, 0: moderngl.POINTS, 1: moderngl.LINES}[a[0]], vertices=a[2], first=a[1])
        vao.release()
ctx.copy_framebuffer(fbo[1], fbo[0])
w, h = fbo[1].size; px = np.frombuffer(fbo[1].read(components=4, dtype='f1'), 'u1').reshape(h, w, 4)[::-1].astype('f4') / 255
al = px[..., 3:4]; rgb = np.where(al > 1e-4, px[..., :3] / np.maximum(al, 1e-4), 0)
Image.fromarray((np.dstack([np.clip(rgb, 0, 1), al]) * 255 + 0.5).astype('u1'), 'RGBA').save(out)
print('ok', w, h, 'skipped', skipped)
