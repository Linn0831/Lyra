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
names = sorted(o.name for o in bpy.data.objects)
assert not any("." in n for n in names), names                      # no leftovers from the first import
if not P:                                                           # the strings or the rings (meta.layer3d.strings / rings)
    Q, R = L3.get("strings"), L3.get("rings")
    root = bpy.data.objects["LYRA_3D"]
    worst = {"key": 0.0, "width": 0.0, "shine": 0.0, "where": 0.0, "ring": 0.0}

    def lev(bands, k, sens):
        return min(1.4, sens * sum(ch["band_%02d" % b][k] for b in bands) / len(bands))

    def rot(R0, th, t, rr=None):                                    # the page's g3RingPt, from the export's numbers
        rr = R0["radius"] if rr is None else rr
        a1, a2, p = math.radians(R0["tilt_x"]), math.radians(R0["tilt_z"]), math.radians(R0["turn"] * t)
        x, y, z = rr * math.cos(th), 0.0, rr * math.sin(th)
        y, z = y * math.cos(a1) - z * math.sin(a1), y * math.sin(a1) + z * math.cos(a1)
        x, y = x * math.cos(a2) - y * math.sin(a2), x * math.sin(a2) + y * math.cos(a2)
        x, z = x * math.cos(p) + z * math.sin(p), -x * math.sin(p) + z * math.cos(p)
        c = R["center"]
        return (x + c[0], y + c[1], z + c[2])

    def near(o, q):                                                 # an object's place in the world against a page point (x, y, z)
        m = o.matrix_world
        return max(abs(m[0][3] - q[0]), abs(m[1][3] + q[2]), abs(m[2][3] - q[1]))
    for k in (0, 13, 27, 44, 59):
        sc.frame_set(1 + k)
        t, sens = ch["song_time"][k], root["sens"]
        if Q:
            assert res["layer3d"]["strings"] == 7, res
            for i, G in enumerate(Q["strings"]):
                o, e = bpy.data.objects["LYRA_STRING %d" % (i + 1)], lev(G["bands"], k, sens)
                kv = o.data.shape_keys.key_blocks["ring"].value
                worst["key"] = max(worst["key"], abs(kv - e * math.cos(2 * math.pi * G["rate"] * t + G["phase"])))
                worst["width"] = max(worst["width"], abs(2 * o.data.bevel_depth - (0.035 + 0.03 * e)))
                worst["shine"] = max(worst["shine"], abs(o.color[3] - (0.65 + 0.35 * min(1.0, e))))
                kp = o.data.shape_keys.key_blocks["ring"].data[12].co
                bp = o.data.shape_keys.key_blocks["Basis"].data[12].co
                at = [G["from"][j] + (G["to"][j] - G["from"][j]) * 12 / 48 for j in range(3)]  # the page's point a quarter along, and its quiver
                w = Q["amp"] * math.sin(math.pi * G["harmonic"] * 12 / 48)
                worst["where"] = max(worst["where"], abs(bp[0] - at[0]), abs(bp[1] + at[2]), abs(bp[2] - at[1]),
                                     abs(kp[0] - bp[0] - w * G["side"][0]), abs(kp[1] - bp[1] + w * G["side"][2]), abs(kp[2] - bp[2] - w * G["side"][1]))
                for j in range(1, G["harmonic"]):
                    q = [G["from"][m] + (G["to"][m] - G["from"][m]) * j / G["harmonic"] for m in range(3)]
                    worst["where"] = max(worst["where"], near(bpy.data.objects["LYRA_LIGHT S%d-%d" % (i + 1, j)], q))
                worst["where"] = max(worst["where"], near(bpy.data.objects["LYRA_PEG %d" % (i + 1)], G["to"]))
            worst["where"] = max(worst["where"], near(bpy.data.objects["LYRA_VEGA"], Q["vega"]))
            bc = bpy.data.objects["LYRA_BRIDGE"].data.splines[0].points
            worst["where"] = max(worst["where"], max(abs(bc[m].co[0] - Q["bridge"][m][0]) + abs(bc[m].co[1] + Q["bridge"][m][2]) + abs(bc[m].co[2] - Q["bridge"][m][1]) for m in (0, 24, 48)))
        else:
            assert res["layer3d"]["rings"] == 5, res
            for i, G in enumerate(R["rings"]):
                o, e = bpy.data.objects["LYRA_RING %d" % (i + 1)], lev(G["bands"], k, sens)
                w0, w1 = (0.07, 0.06) if R["stars"] else (0.03, 0.035)
                worst["width"] = max(worst["width"], abs(2 * o.data.bevel_depth - (w0 + w1 * e)))
                worst["shine"] = max(worst["shine"], abs(o.color[3] - (0.55 + 0.45 * min(1.0, e))))
                for th in (0.0, 1.0, 2.5):                           # a point of the ring, through its parents
                    from mathutils import Vector
                    q = o.matrix_world @ Vector((G["radius"] * math.cos(th), -G["radius"] * math.sin(th), 0.0))
                    pg = rot(G, th, t)
                    worst["ring"] = max(worst["ring"], abs(q[0] - pg[0]), abs(q[1] + pg[2]), abs(q[2] - pg[1]))
                for b in range(3):
                    th = 2 * math.pi * (b / 3.0 + 0.13 * i) + G["run"] * t
                    worst["ring"] = max(worst["ring"], near(bpy.data.objects["LYRA_LIGHT R%d-%d" % (i + 1, b + 1)], rot(G, th, t)))
    print("worst", json.dumps(worst))
    assert all(v < 1e-4 for v in worst.values()), worst
    drivers = [fc for o in bpy.data.objects if o.animation_data for fc in o.animation_data.drivers]
    drivers += [fc for c in bpy.data.curves if c.animation_data for fc in c.animation_data.drivers]
    drivers += [fc for c in bpy.data.curves if c.shape_keys and c.shape_keys.animation_data for fc in c.shape_keys.animation_data.drivers]
    for fc in drivers:
        assert fc.driver.is_valid and fc.driver.is_simple_expression, (fc.data_path, fc.driver.expression)
    sc.frame_set(1 + 27)
    sc.render.engine = "CYCLES"
    sc.cycles.samples, sc.cycles.device = 4, "CPU"
    sc.render.filepath = os.path.join(out, "blender-3d.png")
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(sc.render.filepath)
    px = list(img.pixels)
    lit = sum(1 for i in range(0, len(px), 4) if max(px[i:i + 3]) > 0.05)
    print("lit pixels", lit, "of", len(px) // 4, "drivers", len(drivers))
    assert lit > 20, lit
    print("CHECK OK")
    sys.exit(0)
nb = P["per_side"]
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
