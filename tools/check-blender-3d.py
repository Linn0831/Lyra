# check-blender-3d.py - for test/layer3d.test.mjs, with a Python that has Blender's bpy module (pip install bpy, or
# blender -b --python): brings an export made by the test into an empty scene with bridge/blender/lyra_blender.py, twice,
# and checks the 3D layer's stars and pillars against the rules in meta.layer3d, frame by frame; then renders a small frame.
#   LYRA_BPY=/path/to/python node --test test/layer3d.test.mjs
import bpy, json, math, os, runpy, sys
repo, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
lyra = runpy.run_path(repo + "/bridge/blender/lyra_blender.py")
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y = 160, 90
res = lyra["lyra_import"](out, plane=False, audio=False)
print("RESULT", json.dumps(res))
res = lyra["lyra_import"](out, plane=False, audio=False)              # a second time replaces the first
d = json.load(open(out + "/lyra-data.json"))
ch, L3 = d["channels"], d["meta"]["layer3d"]
P, S = L3["pillars"], L3["stars"]
nb = P["per_side"]
names = sorted(o.name for o in bpy.data.objects)
assert not any("." in n for n in names), names                      # no leftovers from the first import
pillars = [o for o in bpy.data.objects if o.name.startswith("LYRA_PILLAR ")]
assert len(pillars) == 2 * nb and res["layer3d"]["pillars"] == 2 * nb, (len(pillars), res)
stars = bpy.data.objects["LYRA_STARS"]
assert res["layer3d"]["stars"] == S["count"] == len(stars.data.vertices), res
assert all(o.parent and o.parent.name == "LYRA_3D" for o in pillars + [stars, bpy.data.objects["LYRA_SUN"]])
drivers = [fc for o in pillars + [stars] for fc in o.animation_data.drivers]
assert len(drivers) == 2 * len(pillars) + 3, len(drivers)
for fc in drivers:
    assert fc.driver.is_valid and fc.driver.is_simple_expression, (fc.data_path, fc.driver.expression)
root = bpy.data.objects["LYRA_3D"]
size0 = 70 / 1080 / math.sqrt(3)
worst = {"place": 0.0, "height": 0.0, "glow": 0.0, "radius": 0.0, "shine": 0.0, "where": 0.0}


def check(k, sens):
    sc.frame_set(1 + k)
    lv = 0.45 + 0.55 * min(1.0, ch["kick"][k] + 0.3 * ch["hat"][k])
    for side, tag in ((-1, "L"), (1, "R")):
        for j in range(nb):
            o = bpy.data.objects["LYRA_PILLAR %s%02d" % (tag, j + 1)]
            a = side * (j + 0.5) / nb * math.pi
            m = o.matrix_world
            worst["place"] = max(worst["place"], abs(m[0][3] - P["ring"] * math.sin(a)), abs(m[1][3] + P["ring"] * math.cos(a)), abs(m[2][3]))
            v = min(1.4, sens * ch["band_%02d" % (j + 1)][k])
            worst["height"] = max(worst["height"], abs(o.scale[2] - (0.04 + 2.2 * v)), abs(o.scale[0] - P["width"]))
            worst["glow"] = max(worst["glow"], abs(o.color[3] - (0.15 + 0.6 * v * lv)))
            assert abs(o.rotation_euler[2] - a) < 1e-6
    dg = bpy.context.evaluated_depsgraph_get()
    g = stars.evaluated_get(dg).evaluated_geometry()
    pc = g.pointcloud
    assert pc is not None and len(pc.points) == S["count"], g
    rad = [0.0] * len(pc.points); pc.attributes["radius"].data.foreach_get("value", rad)
    shi = [0.0] * len(pc.points); pc.attributes["lyra_shine"].data.foreach_get("value", shi)
    pos = [0.0] * (3 * len(pc.points)); pc.attributes["position"].data.foreach_get("vector", pos)
    t, kick, fov = ch["song_time"][k], ch["kick"][k], ch["cam_fov"][k]
    size = size0 * math.tan(math.radians(fov) / 2)
    for i in range(0, S["count"], 97):
        x, y, z, pal, seed = S["points"][i]
        s = 0.5 + 0.5 * math.sin(t * (0.7 + 2.3 * seed) + 40 * seed)
        worst["radius"] = max(worst["radius"], abs(rad[i] - size * (0.55 + 0.6 * s + 0.9 * kick)) / size)
        worst["shine"] = max(worst["shine"], abs(shi[i] - (0.3 + 0.7 * s)))
        worst["where"] = max(worst["where"], abs(pos[3 * i] - x), abs(pos[3 * i + 1] + z), abs(pos[3 * i + 2] - y))


for k in (0, 13, 27, 44, 59):
    check(k, P["sens"])
root["sens"] = 2.0 * P["sens"]                                      # the pillars follow the Empty's sens
root.update_tag()                                                   # (as the window does when the value is changed there)
for k in (13, 44):
    check(k, 2.0 * P["sens"])
print("worst", json.dumps(worst))
assert worst["place"] < 1e-5 and worst["height"] < 1e-4 and worst["glow"] < 1e-4, worst
assert worst["radius"] < 1e-3 and worst["shine"] < 1e-4 and worst["where"] < 1e-5, worst
# colours: the pillar's object colour, the star's attribute
for j in range(nb):
    c = lyra["_hex"](P["colors"][j])
    assert all(abs(bpy.data.objects["LYRA_PILLAR L%02d" % (j + 1)].color[i] - c[i]) < 1e-6 for i in range(3))
cols = [0.0] * (4 * S["count"]); stars.data.attributes["lyra_color"].data.foreach_get("color", cols)
for i in range(0, S["count"], 211):
    c = lyra["_hex"](S["palette"][S["points"][i][3]])
    assert all(abs(cols[4 * i + n] - c[n]) < 1e-6 for n in range(3)), (i, cols[4 * i:4 * i + 3], c)
# a small frame in Cycles, through LYRA_CAMERA: the pillars and stars light some pixels
root["sens"] = P["sens"]
root.update_tag()
sc.frame_set(1 + 27)
sc.render.engine = "CYCLES"
sc.cycles.samples, sc.cycles.device = 4, "CPU"
sc.render.filepath = os.path.join(out, "blender-3d.png")
bpy.ops.render.render(write_still=True)
img = bpy.data.images.load(sc.render.filepath)
px = list(img.pixels)
lit = sum(1 for i in range(0, len(px), 4) if max(px[i:i + 3]) > 0.05)
print("lit pixels", lit, "of", len(px) // 4)
assert lit > 20, lit
print("CHECK OK")
