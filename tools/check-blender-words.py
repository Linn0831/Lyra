# Checks bridge/blender/lyra_blender.py's words against an export (test/words.test.mjs runs it with LYRA_BPY):
#   python check-blender-words.py <repository> <export folder>
# Prints one JSON line starting with WORDS: what was made, each text object's text, place, size and its colour's alpha at a few frames
import json, sys
import bpy

root, folder = sys.argv[1], sys.argv[2]
sys.path.insert(0, root + "/bridge/blender")
import lyra_blender as L

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene
out = L.lyra_import(folder, scene=sc, audio=False, plane=False)
out2 = L.lyra_import(folder, scene=sc, audio=False, plane=False)          # (again: it replaces what it made)
objs = sorted([o for o in bpy.data.objects if o.name.startswith("LYRA_WORD ")], key=lambda o: o.name)
rep = {"out": {k: out2.get(k) for k in ("words", "word_count", "notes")}, "count": len(objs), "texts": {}}
for o in objs:
    at = {}
    for f in (1, 11, 15, 30, 41, 44, 60):
        sc.frame_set(f)
        at[f] = [round(o.color[3], 3), round(o.matrix_world.translation.y, 4)]
    rep["texts"][o.name] = {"body": o.data.body, "x": round(o.location.x, 4), "size": round(o.data.size, 5), "align": o.data.align_x,
                            "parent": o.parent.name if o.parent else None, "at": at, "mat": o.data.materials[0].name if o.data.materials else None}
print("WORDS " + json.dumps(rep, ensure_ascii=False))
