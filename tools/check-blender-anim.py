# check-blender-anim.py - for test/gl3d.test.mjs, with a Python that has Blender's bpy module (pip install bpy, or
# blender -b --python): brings an export of a model that plays its own glTF animation (made by the test) into an empty
# scene with bridge/blender/lyra_blender.py, from the .glb and from a .gltf that reads its data from a file beside it,
# and checks that the model's corners stand where the page drew them, frame by frame (two clips, then none).
#   LYRA_BPY=/path/to/python node --test test/gl3d.test.mjs
import bpy, json, os, runpy, sys
from mathutils import Vector
repo, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
lyra = runpy.run_path(repo + "/bridge/blender/lyra_blender.py")
sc = bpy.context.scene
pv = json.load(open(out + "/page-anim.json"))
before = set(os.listdir(out))
for model in ("dance.glb", "dance.gltf"):
    res = lyra["lyra_import"](out, plane=False, audio=False, model=out + "/" + model, layer3d=False)
    print("RESULT", model, json.dumps(res))
    assert "keyed on every frame of 2 parts" in " ".join(res["notes"]), res["notes"]
    meshes = [o for o in bpy.data.objects["LYRA_MODEL"].children_recursive if o.type == "MESH"]
    assert len(meshes) == 1 and sum(1 for o in bpy.data.objects if o.type == "MESH") == 1, [o.name for o in bpy.data.objects]
    assert all("lyra_node" not in o.keys() for o in bpy.data.objects), "the node marks are left on the objects"
    assert set(os.listdir(out)) == before, ("a file was left beside the model", set(os.listdir(out)) - before)
    worst = {}
    for c in pv["checks"]:
        k = c["frame"]; sc.frame_set(1 + k)
        dg = bpy.context.evaluated_depsgraph_get()
        oe = meshes[0].evaluated_get(dg)
        got = [oe.matrix_world @ v.co for v in oe.data.vertices]
        err = 0.0
        for w in c["pts"]:
            want = Vector((w[0], -w[2], w[1]))
            err = max(err, min((g - want).length for g in got))
        worst[k] = err
        tol = c.get("tol", 1e-3)
        assert err < tol, (model, k, c["clip"], err, tol)
    print(model, "worst corner difference by frame", {k: round(v, 6) for k, v in worst.items()})
print("CHECK OK")
