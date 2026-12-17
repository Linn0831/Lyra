# check-blender-camera.py - for test/gl3d.test.mjs, with a Python that has Blender's bpy module (pip install bpy, or
# blender -b --python): brings an export made by the test into an empty scene with bridge/blender/lyra_blender.py, twice,
# and checks that the camera stands where the data says and sees the model's corners where the page saw them.
#   LYRA_BPY=/path/to/python node --test test/gl3d.test.mjs
import bpy, json, math, runpy, sys
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
repo, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
lyra = runpy.run_path(repo + "/bridge/blender/lyra_blender.py")
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
res = lyra["lyra_import"](out, plane=False, audio=False, model=out + "/model.glb", layer3d=False)
print("RESULT", json.dumps(res))
lyra["lyra_import"](out, plane=False, audio=False, model=out + "/model.glb", layer3d=False)    # a second time replaces the first
models = [o for o in bpy.data.objects["LYRA_MODEL"].children_recursive if o.type == "MESH"]
assert len(models) == 1 and sum(1 for o in bpy.data.objects if o.type == "MESH") == 1, [o.name for o in bpy.data.objects]
print("objects", sorted(o.name for o in bpy.data.objects))
pv = json.load(open(out + "/page-view.json"))
d = json.load(open(out + "/lyra-data.json"))
cam = bpy.data.objects["LYRA_CAMERA"]
worst = 0.0
for c in pv["checks"]:
    k = c["frame"]; sc.frame_set(1 + k)
    ch = d["channels"]
    e = Vector((ch["cam_x"][k], -ch["cam_z"][k], ch["cam_y"][k]))
    assert (cam.matrix_world.translation - e).length < 1e-3, (k, cam.matrix_world.translation, e)
    fov = math.degrees(cam.data.angle_y)
    assert abs(fov - ch["cam_fov"][k]) < 0.05, (k, fov, ch["cam_fov"][k])
    # the model's corners in Blender's world (from the imported objects, evaluated) against the page's
    for p in c["pts"]:
        w = p["world"]; bw = Vector((w[0], -w[2], w[1]))
        v = world_to_camera_view(sc, cam, bw)
        ndc = (2 * v.x - 1, 2 * v.y - 1)
        err = max(abs(ndc[0] - p["ndc"][0]), abs(ndc[1] - p["ndc"][1]))
        worst = max(worst, err)
# the imported model's own corners land where the page put them
dg = bpy.context.evaluated_depsgraph_get()
pts = []
for o in bpy.data.objects["LYRA_MODEL"].children_recursive:
    if o.type == "MESH":
        oe = o.evaluated_get(dg)
        pts += [oe.matrix_world @ v.co for v in oe.data.vertices]
lo = [min(p[i] for p in pts) for i in range(3)]; hi = [max(p[i] for p in pts) for i in range(3)]
want = pv["checks"][0]["pts"]; wl = [min(p["world"][i] for p in want) for i in range(3)]; wh = [max(p["world"][i] for p in want) for i in range(3)]
bl = (wl[0], -wh[2], wl[1]); bh = (wh[0], -wl[2], wh[1])
assert all(abs(a - b) < 1e-3 for a, b in zip(lo, bl)) and all(abs(a - b) < 1e-3 for a, b in zip(hi, bh)), (lo, hi, bl, bh)
print("worst ndc difference %.6f" % worst)
assert worst < 2e-3
print("CHECK OK")
