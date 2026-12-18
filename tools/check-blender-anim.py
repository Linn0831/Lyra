# check-blender-anim.py - for test/gl3d.test.mjs, with a Python that has Blender's bpy module (pip install bpy, or
# blender -b --python): brings an export of a model that plays its own glTF animation (made by the test) into an empty
# scene with bridge/blender/lyra_blender.py, from the .glb and from a .gltf that reads its data from a file beside it,
# and checks that the model's corners stand where the page drew them, frame by frame (two clips, then none). page-anim.json
# can name other models (a skinned one: its corners both ways, the mesh's points where the bones bend it).
#   LYRA_BPY=/path/to/python node --test test/gl3d.test.mjs
import bpy, json, os, runpy, sys
from mathutils import Vector
repo, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
lyra = runpy.run_path(repo + "/bridge/blender/lyra_blender.py")
sc = bpy.context.scene
pv = json.load(open(out + "/page-anim.json"))
before = set(os.listdir(out))
for model in pv.get("models", ["dance.glb", "dance.gltf"]):
    res = lyra["lyra_import"](out, plane=False, audio=False, model=out + "/" + model, layer3d=False)
    print("RESULT", model, json.dumps(res))
    assert pv.get("note", "keyed on every frame of 2 parts") in " ".join(res["notes"]), res["notes"]
    assert not any(t.name.startswith("lyra_rest") for o in bpy.data.objects if o.animation_data for t in o.animation_data.nla_tracks), "the rest clip is left in"
    assert not any(a.name.startswith("lyra_rest") for a in bpy.data.actions), [a.name for a in bpy.data.actions]
    assert all("lyra_node" not in b.keys() for o in bpy.data.objects if o.type == "ARMATURE" for b in list(o.pose.bones) + list(o.data.bones)), "node marks on bones"
    meshes = [o for o in bpy.data.objects["LYRA_MODEL"].children_recursive if o.type == "MESH"]
    shapes = {pb.custom_shape for o in bpy.data.objects if o.type == "ARMATURE" for pb in o.pose.bones if pb.custom_shape}  # (the importer's bone look)
    assert len(meshes) == 1 and sum(1 for o in bpy.data.objects if o.type == "MESH" and o not in shapes) == 1, [o.name for o in bpy.data.objects]
    assert len(shapes) <= 1 and all(o in shapes for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("Icosphere")), "the first model's bone look is left"
    assert all("lyra_node" not in o.keys() for o in bpy.data.objects), "the node marks are left on the objects"
    assert set(os.listdir(out)) == before, ("a file was left beside the model", set(os.listdir(out)) - before)
    worst = {}
    for c in pv["checks"]:
        k = c["frame"]; sc.frame_set(1 + k)
        dg = bpy.context.evaluated_depsgraph_get()
        oe = meshes[0].evaluated_get(dg)
        got = [oe.matrix_world @ v.co for v in oe.data.vertices]
        err = 0.0
        wants = [Vector((w[0], -w[2], w[1])) for w in c["pts"]]
        for want in wants:
            err = max(err, min((g - want).length for g in got))
        if pv.get("both_ways"):                                  # and no corner of Blender's somewhere the page has none
            for g in got:
                err = max(err, min((g - want).length for want in wants))
        worst[k] = err
        tol = c.get("tol", 1e-3)
        assert err < tol, (model, k, c["clip"], err, tol)
    print(model, "worst corner difference by frame", {k: round(v, 6) for k, v in worst.items()})
print("CHECK OK")
