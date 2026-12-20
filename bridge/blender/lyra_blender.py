# lyra_blender.py - bring an export of the Lyra visualizer into Blender.
#
# The player (lyra.html, key E, "PNG SEQUENCE + DATA") writes a folder with
#   lyra-data.json   what the song does on every frame (kick, hat, energy, spectrum bands, beat, bar ...)
#   lyra_000001.png  the picture, one PNG per frame, with or without a transparent background
#   lyra-audio.wav   the same stretch of the song
# This file reads that folder and makes, in the open scene:
#   an Empty "LYRA_DATA"       one animated custom property per channel: drive anything from it
#   a plane  "LYRA_FRAMES"     the PNG sequence as an emission material with alpha
#   a sound strip "LYRA_AUDIO" in the sequencer, and a timeline marker on every bar
#   a camera "LYRA_CAMERA"     when the export has the 3D layer's camera: the same moves, keyed on every frame
#   (and with model=) the 3D layer's glTF / .glb under an Empty "LYRA_MODEL", where the player had it
#   a collection "LYRA_3D"     the 3D layer's stars and spectrum pillars, built in 3D and driven by LYRA_DATA
#
# Four ways to run it (bridge/README.md has the steps):
#   1. through an MCP server for Blender, by your AI assistant (its "run Python code" tool):
#        import runpy; lyra = runpy.run_path(r"<repo>/bridge/blender/lyra_blender.py")
#        print(lyra["lyra_import"](r"<export folder>"))
#        lyra["lyra_drive"]("Cube", "scale", "kick", "1 + var * 0.5")
#   2. as an add-on: Preferences > Add-ons > Install from Disk > this file, then File > Import > Lyra visualizer export
#   3. in the Scripting tab: open this file, Run Script, then File > Import > Lyra visualizer export
#   4. without the window: blender -b --python lyra_blender.py -- <export folder> --save out.blend
#
# Tested on Blender 4.0 and on the bpy 5.x module. MIT licence, like the rest of the code in this repository.

bl_info = {
    "name": "Lyra visualizer import",
    "author": "Lyra contributors",
    "version": (1, 0, 0),
    "blender": (3, 0, 0),
    "location": "File > Import > Lyra visualizer export (lyra-data.json)",
    "description": "Audio data of a song as animated properties, the rendered frames on a plane, the audio and bar markers",
    "category": "Import-Export",
}

import bisect
import fnmatch
import json
import math
import os
import sys

import bpy

DATA_FILE = "lyra-data.json"
STEP = ("bar",)                 # channels that jump: held, not blended, between frames
MARK = "LYRA "                  # prefix of the markers this file makes (and removes on a new import)


def lyra_read(path):
    """Read an export. `path` is the folder or its lyra-data.json. Returns (data, folder)."""
    path = bpy.path.abspath(path) if path.startswith("//") else os.path.abspath(os.path.expanduser(path))
    if os.path.isdir(path):
        path = os.path.join(path, DATA_FILE)
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    meta = data.get("meta") or {}
    if meta.get("format") != "lyra-data" or "channels" not in data:
        raise ValueError("not a lyra-data file: " + path)
    if int(meta.get("version", 0)) > 1:
        print("lyra: this file is version %s, newer than this script (1); reading what it knows" % meta["version"])
    return data, os.path.dirname(path)


def _curve(obj, action, data_path, index=0):
    """A new f-curve for obj on its action: Blender 4.4+ (slots) and before."""
    if hasattr(action, "fcurve_ensure_for_datablock"):
        return action.fcurve_ensure_for_datablock(obj, data_path, index=index)
    fc = action.fcurves.find(data_path, index=index)
    return fc or action.fcurves.new(data_path, index=index)


def _fresh_action(owner, name):
    """A new action on `owner` (an object or its data), the old one dropped when nothing else uses it."""
    old = owner.animation_data.action if owner.animation_data else None
    if old is not None:
        owner.animation_data.action = None
        if old.users == 0:
            bpy.data.actions.remove(old)
    action = bpy.data.actions.new(name)
    owner.animation_data_create().action = action
    return action


def _keys(owner, action, data_path, index, frame_start, vals, mode="LINEAR"):
    """One key a frame on owner.data_path[index]."""
    fc = _curve(owner, action, data_path, index)
    fc.keyframe_points.clear()
    fc.keyframe_points.add(len(vals))
    co = [0.0] * (2 * len(vals))
    co[0::2] = [float(frame_start + i) for i in range(len(vals))]
    co[1::2] = [float(v) for v in vals]
    fc.keyframe_points.foreach_set("co", co)
    for kp in fc.keyframe_points:
        kp.interpolation = mode
    fc.update()
    ad = owner.animation_data
    if hasattr(ad, "action_slot") and ad.action_slot is None and len(getattr(action, "slots", [])):
        ad.action_slot = action.slots[0]
    return fc


def _data_empty(scene, name, data, frame_start, channels):
    """The Empty with one animated custom property per channel."""
    meta, chans = data["meta"], data["channels"]
    obj = bpy.data.objects.get(name)
    if obj is None:
        obj = bpy.data.objects.new(name, None)
        obj.empty_display_type = "PLAIN_AXES"
        obj.empty_display_size = 0.5
    if obj.name not in scene.collection.all_objects:
        scene.collection.objects.link(obj)
    old = obj.animation_data.action if obj.animation_data else None
    if old is not None:                                      # a second import replaces the first
        obj.animation_data.action = None
        if old.users == 0:
            bpy.data.actions.remove(old)
    for k in [k for k in obj.keys() if k in chans or k.startswith("band_")]:
        del obj[k]
    names = [k for k in chans if channels is None or any(fnmatch.fnmatch(k, p) for p in channels)]
    for k in names:
        obj[k] = float(chans[k][0]) if chans[k] else 0.0
        try:
            obj.id_properties_ui(k).update(description=str(meta.get("channels", {}).get(k, ""))[:240])
        except Exception:
            pass
    action = bpy.data.actions.new(name + "_action")
    obj.animation_data_create().action = action
    n = int(meta["frames"])
    for k in names:
        vals = chans[k][:n]
        fc = _curve(obj, action, '["%s"]' % k.replace("\\", "\\\\").replace('"', '\\"'))
        fc.keyframe_points.add(len(vals))
        co = [0.0] * (2 * len(vals))
        co[0::2] = [float(frame_start + i) for i in range(len(vals))]
        co[1::2] = [float(v) for v in vals]
        fc.keyframe_points.foreach_set("co", co)
        mode = "CONSTANT" if k in STEP else "LINEAR"
        for kp in fc.keyframe_points:
            kp.interpolation = mode
        fc.update()
    ad = obj.animation_data
    if hasattr(ad, "action_slot") and ad.action_slot is None and len(getattr(action, "slots", [])):
        ad.action_slot = action.slots[0]
    obj["lyra_folder"] = data.get("_folder", "")
    obj["lyra_fps"] = float(meta["fps"])
    obj["lyra_song_in"] = float(meta.get("song_in", 0))
    return obj, names


def _frames_plane(scene, name, folder, files, frame_start):
    """The PNG sequence on a plane 2 units high, facing +Z, as emission with alpha."""
    pattern = files["frames"]                                  # lyra_######.png
    digits = pattern.count("#")
    first = int(files.get("first", 1))
    first_path = os.path.join(folder, pattern.replace("#" * digits, str(first).zfill(digits)))
    if not os.path.isfile(first_path):
        return None, "the first frame is not in the folder: " + os.path.basename(first_path)
    w, h = float(files.get("width", 16)), float(files.get("height", 9))
    x, y = w / h, 1.0
    mesh = bpy.data.meshes.get(name) or bpy.data.meshes.new(name)
    mesh.clear_geometry()
    mesh.from_pydata([(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0)], [], [(0, 1, 2, 3)])
    uv = mesh.uv_layers.new(name="UVMap") if not mesh.uv_layers else mesh.uv_layers[0]
    for loop, co in zip(uv.data, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        loop.uv = co
    mesh.update()
    obj = bpy.data.objects.get(name)
    if obj is None:
        obj = bpy.data.objects.new(name, mesh)
    if obj.name not in scene.collection.all_objects:
        scene.collection.objects.link(obj)

    img = bpy.data.images.get(name)
    if img is None:
        img = bpy.data.images.load(first_path)
        img.name = name
    else:
        img.filepath = first_path
    img.source = "SEQUENCE"
    try:
        img.alpha_mode = "STRAIGHT"
    except Exception:
        pass

    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    tex = nt.nodes.new("ShaderNodeTexImage"); tex.location = (-600, 0)
    tex.image = img
    tex.extension = "CLIP"
    iu = tex.image_user
    iu.frame_duration = int(files.get("count", 1))
    iu.frame_start = int(frame_start)
    iu.frame_offset = first - 1
    iu.use_cyclic = False
    iu.use_auto_refresh = True
    emit = nt.nodes.new("ShaderNodeEmission"); emit.location = (-300, 80)
    clear = nt.nodes.new("ShaderNodeBsdfTransparent"); clear.location = (-300, -80)
    mix = nt.nodes.new("ShaderNodeMixShader"); mix.location = (-80, 0)
    out = nt.nodes.new("ShaderNodeOutputMaterial"); out.location = (120, 0)
    nt.links.new(tex.outputs["Color"], emit.inputs["Color"])
    nt.links.new(tex.outputs["Alpha"], mix.inputs[0])
    nt.links.new(clear.outputs[0], mix.inputs[1])
    nt.links.new(emit.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    if hasattr(mat, "surface_render_method"):                 # Blender 4.2+
        mat.surface_render_method = "BLENDED"
    elif hasattr(mat, "blend_method"):
        mat.blend_method = "BLEND"
        if hasattr(mat, "shadow_method"):
            mat.shadow_method = "NONE"
    if not obj.data.materials:
        obj.data.materials.append(mat)
    else:
        obj.data.materials[0] = mat
    return obj, ""


def _strips(se):
    return se.strips if hasattr(se, "strips") else se.sequences          # renamed in Blender 4.4


def _audio(scene, name, folder, files, frame_start):
    """The audio as a sound strip in the sequencer, on a free channel."""
    wav = os.path.join(folder, files.get("audio") or "lyra-audio.wav")
    if not os.path.isfile(wav):
        return None, "no audio file in the folder"
    se = scene.sequence_editor or scene.sequence_editor_create()
    strips = _strips(se)
    for s in [s for s in strips if s.name == name]:
        strips.remove(s)
    channel = max([s.channel for s in strips] + [0]) + 1
    return strips.new_sound(name, wav, channel, int(frame_start)), ""


def _markers(scene, data, frame_start):
    """A marker on every bar, named after its bar number."""
    meta, bars = data["meta"], (data.get("events") or {}).get("bars") or []
    for m in [m for m in scene.timeline_markers if m.name.startswith(MARK)]:
        scene.timeline_markers.remove(m)
    fps, n, barch = float(meta["fps"]), int(meta["frames"]), data["channels"].get("bar")
    for t in bars:
        k = min(n - 1, max(0, int(round(t * fps))))
        label = MARK + "bar %d" % int(barch[k]) if barch else MARK + "bar"
        scene.timeline_markers.new(label, frame=int(frame_start + k))
    return len(bars)


CAM_KEYS = ("cam_x", "cam_y", "cam_z", "cam_aim_x", "cam_aim_y", "cam_aim_z", "cam_fov")
SENSOR = 24.0                   # mm: the camera's sensor height (its fit is vertical, like the player's field of view)


def _object(scene, name, obj_data=None):
    """The object `name` in the scene, made if missing."""
    obj = bpy.data.objects.get(name)
    if obj is None:
        obj = bpy.data.objects.new(name, obj_data)
    if obj.name not in scene.collection.all_objects:
        scene.collection.objects.link(obj)
    return obj


def _camera(scene, data, frame_start, name="LYRA_CAMERA", aim="LYRA_AIM"):
    """The 3D layer's camera, a key on every frame: the camera at cam_x/y/z looking at an Empty at cam_aim_x/y/z
    (a Track To constraint), its lens from cam_fov. The player's y up becomes Blender's z up: (x, y, z) -> (x, -z, y)."""
    ch, n = data["channels"], int(data["meta"]["frames"])
    if not all(k in ch for k in CAM_KEYS):
        return None, "no camera in this file: export it with the 3D layer on (or ask for the camera)"
    cd = bpy.data.cameras.get(name) or bpy.data.cameras.new(name)
    cam = _object(scene, name, cd)
    tgt = _object(scene, aim)
    if tgt.type == "EMPTY":
        tgt.empty_display_type, tgt.empty_display_size = "SPHERE", 0.2
    tc = next((c for c in cam.constraints if c.type == "TRACK_TO"), None) or cam.constraints.new("TRACK_TO")
    tc.target, tc.track_axis, tc.up_axis = tgt, "TRACK_NEGATIVE_Z", "UP_Y"
    cam.rotation_euler = (0.0, 0.0, 0.0)
    cd.sensor_fit, cd.sensor_height = "VERTICAL", SENSOR
    cd.clip_start, cd.clip_end = 0.05, 400.0
    for obj, keys in ((cam, ("cam_x", "cam_y", "cam_z")), (tgt, ("cam_aim_x", "cam_aim_y", "cam_aim_z"))):
        x, y, z = (ch[k][:n] for k in keys)
        action = _fresh_action(obj, obj.name + "_action")
        for i, vals in enumerate((x, [-v for v in z], y)):
            _keys(obj, action, "location", i, frame_start, vals)
    lens = [SENSOR / (2 * math.tan(math.radians(max(1.0, min(179.0, float(f)))) / 2)) for f in ch["cam_fov"][:n]]
    _keys(cd, _fresh_action(cd, name + "_lens"), "lens", 0, frame_start, lens)
    return cam, ""


def _gltf_json(path):
    """The glTF's JSON (and for a .glb its binary chunk): (json, bin or None)."""
    with open(path, "rb") as f:
        raw = f.read()
    if raw[:4] == b"glTF":
        n = int.from_bytes(raw[12:16], "little")
        if raw[16:20] != b"JSON":
            raise ValueError("no JSON chunk first")
        return json.loads(raw[20:20 + n].decode("utf-8")), raw[20 + n:]
    return json.loads(raw.decode("utf-8-sig")), None


def _gltf_marked(path, gltf, rest):
    """A copy of the model whose nodes carry {"lyra_node": index} in their extras, so that each imported object can be
    matched to its glTF node (the importer copies a node's extras onto its object). Written beside the model when the
    model reads other files by name (they are found from there), else in a temporary folder. Returns the copy's path."""
    import copy, tempfile
    g = copy.deepcopy(gltf)
    for i, node in enumerate(g.get("nodes") or []):
        ex = node.get("extras")
        node["extras"] = dict(ex, lyra_node=i) if isinstance(ex, dict) else {"lyra_node": i}
    if g.get("skins") and g.get("animations"):
        _rest_clip(g)
    uses_files = any(isinstance(x, dict) and x.get("uri") and not str(x["uri"]).startswith("data:")
                     for x in (g.get("buffers") or []) + (g.get("images") or []))
    ext = ".glb" if rest is not None else ".gltf"
    if uses_files:
        fd, out = tempfile.mkstemp(prefix=".lyra-model-", suffix=ext, dir=os.path.dirname(path))
    else:
        fd, out = tempfile.mkstemp(prefix="lyra-model-", suffix=ext)
    body = json.dumps(g, separators=(",", ":")).encode("utf-8")
    with os.fdopen(fd, "wb") as f:
        if rest is None:
            f.write(body)
        else:
            body += b" " * (-len(body) % 4)
            total = 12 + 8 + len(body) + len(rest)
            f.write(b"glTF" + (2).to_bytes(4, "little") + total.to_bytes(4, "little"))
            f.write(len(body).to_bytes(4, "little") + b"JSON" + body + rest)
    return out


REST_CLIP = "lyra_rest"


def _rest_clip(g):
    """One more animation on the copy (last, so the others keep their numbers): every node that is not given as a matrix and
    is not a skinned mesh, at its own place, turn and size, one key. The importer turns it into each bone's pose the way it
    turns the model's own clips (against the bone it made from the joints' bind matrices), so the bake below can put each
    bone back where the model stands when no clip plays. It is taken out again after the import."""
    import base64, struct
    nodes = [(i, n) for i, n in enumerate(g.get("nodes") or []) if "matrix" not in n and "skin" not in n]
    if not nodes:
        return
    vals = [0.0]
    for _, n in nodes:
        vals += [float(v) for v in (n.get("translation") or [0, 0, 0])[:3]]
        vals += [float(v) for v in (n.get("rotation") or [0, 0, 0, 1])[:4]]
        vals += [float(v) for v in (n.get("scale") or [1, 1, 1])[:3]]
    data = struct.pack("<%df" % len(vals), *vals)
    g.setdefault("buffers", []).append({"byteLength": len(data), "uri": "data:application/octet-stream;base64," + base64.b64encode(data).decode("ascii")})
    g.setdefault("bufferViews", []).append({"buffer": len(g["buffers"]) - 1, "byteOffset": 0, "byteLength": len(data)})
    bv, acc = len(g["bufferViews"]) - 1, g.setdefault("accessors", [])
    acc.append({"bufferView": bv, "byteOffset": 0, "componentType": 5126, "count": 1, "type": "SCALAR", "min": [0.0], "max": [0.0]})
    t_in, samplers, channels, off = len(acc) - 1, [], [], 4
    for i, _ in nodes:
        for path, kind, n in (("translation", "VEC3", 3), ("rotation", "VEC4", 4), ("scale", "VEC3", 3)):
            acc.append({"bufferView": bv, "byteOffset": off, "componentType": 5126, "count": 1, "type": kind})
            samplers.append({"input": t_in, "output": len(acc) - 1, "interpolation": "STEP"})
            channels.append({"sampler": len(samplers) - 1, "target": {"node": i, "path": path}})
            off += 4 * n
    g["animations"].append({"name": REST_CLIP, "samplers": samplers, "channels": channels})


def _node_rest(node, u):
    """A glTF node's own place, turn and size in Blender's axes, the way the glTF importer turns them
    (y up to z up: (x, y, z) -> (x, -z, y), lengths by 1 / the scene's unit scale)."""
    from mathutils import Matrix
    if "matrix" in node:
        m = node["matrix"]
        t, q, s = Matrix([m[0:16:4], m[1:16:4], m[2:16:4], m[3:16:4]]).decompose()
        t, r, s = list(t), [q.x, q.y, q.z, q.w], list(s)
    else:
        t, r, s = node.get("translation", [0, 0, 0]), node.get("rotation", [0, 0, 0, 1]), node.get("scale", [1, 1, 1])
    return {"location": (t[0] * u, -t[2] * u, t[1] * u), "rotation_quaternion": (r[3], r[0], -r[2], r[1]),
            "scale": (s[0], s[2], s[1])}


def _track_names(gltf):
    """The NLA track (and action) name the glTF importer gives each animation: its name or Anim_<index>,
    made unique with .001, .002 ... and cut to Blender's 63 bytes."""
    names, taken = [], set()
    for i, a in enumerate(gltf.get("animations") or []):
        stem, suffix, k = (a.get("name") or "Anim_%d" % i)[:63], "", 1
        while True:
            nm = stem + suffix
            if len(nm.encode("utf-8")) > 63:
                stem = stem[:-1]
                continue
            if nm not in taken:
                break
            suffix, k = ".%03d" % k, k + 1
        taken.add(nm)
        names.append(nm)
    return names


def _slot_curves(action, slot):
    """The f-curves of one slot of an action (Blender 4.4+), or all of the action's (before)."""
    try:
        from bpy_extras import anim_utils
        if slot is not None and hasattr(anim_utils, "action_get_channelbag_for_slot"):
            bag = anim_utils.action_get_channelbag_for_slot(action, slot)
            return list(bag.fcurves) if bag else []
    except ImportError:
        pass
    return list(getattr(action, "fcurves", []))


MODEL_PATHS = (("location", 3), ("rotation_quaternion", 4), ("scale", 3))


def _turn_at(fcs, f):
    """A turn (w, x, y, z) from its four f-curves at action frame f. Between two LINEAR keys it goes along the arc
    (slerp), as glTF and the player turn, where Blender's own curves would go component by component."""
    kp = fcs[0].keyframe_points
    xs = [p.co[0] for p in kp]
    if len(xs) >= 2 and xs[0] < f < xs[-1] and all(len(fc.keyframe_points) == len(xs) for fc in fcs):
        i = max(0, min(len(xs) - 2, bisect.bisect_right(xs, f) - 1))
        if kp[i].interpolation == "LINEAR" and xs[i + 1] > xs[i]:
            a = [fc.keyframe_points[i].co[1] for fc in fcs]
            b = [fc.keyframe_points[i + 1].co[1] for fc in fcs]
            u, d = (f - xs[i]) / (xs[i + 1] - xs[i]), sum(x * y for x, y in zip(a, b))
            if d < 0:
                b, d = [-v for v in b], -d
            if d > 0.9995:
                return [x + (y - x) * u for x, y in zip(a, b)]
            th = math.acos(min(1.0, d))
            sa, sb = math.sin((1 - u) * th) / math.sin(th), math.sin(u * th) / math.sin(th)
            return [sa * x + sb * y for x, y in zip(a, b)]
    return [fc.evaluate(f) for fc in fcs]


def _bake_values(curves, rest, clips, times, rate, n):
    """A value a frame for each (data path, index) that a clip moves: from the clip that plays at that frame, at model_t seconds
    (curves: clip number -> {(path, index): f-curve}), else the part's own (rest). Turns go along the arc between LINEAR keys, are
    made unit length, and go the short way round from the frame before."""
    used = sorted({key for c in curves.values() for key in c})
    turns = sorted({p for p, _ in used if p.endswith("rotation_quaternion")})
    vals, last = {key: [0.0] * n for key in used}, {p: None for p in turns}
    for k in range(n):
        c = curves.get(int(round(clips[k]))) if clips[k] else None
        f = float(times[k]) * rate
        for key in used:
            fc = c.get(key) if c else None
            vals[key][k] = fc.evaluate(f) if fc else rest[key]
        for p in turns:
            turn = [c.get((p, j)) for j in range(4)] if c else []
            if turn and all(turn):
                for j, v in enumerate(_turn_at(turn, f)):
                    vals[(p, j)][k] = v
            q = [vals[(p, j)][k] if (p, j) in vals else rest[(p, j)] for j in range(4)]
            ln = math.sqrt(sum(v * v for v in q)) or 1.0
            q = [v / ln for v in q]
            if last[p] is not None and sum(a * b for a, b in zip(q, last[p])) < 0:
                q = [-v for v in q]
            last[p] = q
            for j in range(4):
                if (p, j) in vals:
                    vals[(p, j)][k] = q[j]
    return vals


def _is_pose_path(dp):
    return dp.startswith("pose.bones[") and dp.rsplit(".", 1)[-1] in dict(MODEL_PATHS)


def _owner_of(o, path):
    """The object or pose bone that a data path (location, pose.bones["Hip"].rotation_quaternion ...) names, and its property."""
    if path.startswith("pose.bones["):
        bone, prop = path[len('pose.bones["'):].rsplit('"].', 1)
        return o.pose.bones[bone.replace('\\"', '"').replace("\\\\", "\\")], prop
    return o, path


def _get_path(o, path, j):
    owner, prop = _owner_of(o, path)
    return float(getattr(owner, prop)[j])


def _set_path(o, path, j, v):
    owner, prop = _owner_of(o, path)
    arr = list(getattr(owner, prop))
    arr[j] = v
    setattr(owner, prop, arr)


def _model_anim(data, nodes, gltf, rate, frame_start, name, new=()):
    """The model's own animation as the player played it: a key a frame on every animated part and bone, from the clip in
    model_clip at model_t seconds (0: none, the model as it stands). The importer's clips stay as muted NLA tracks."""
    ch, n = data["channels"], int(data["meta"]["frames"])
    info = (((data["meta"].get("camera") or {}).get("model")) or {}).get("animations") or []
    if not gltf.get("animations"):
        return ""
    if "model_clip" not in ch or "model_t" not in ch or not info:
        return ("the export does not say which of the model's animations played (export it again from this player): "
                "the model keeps the glTF importer's first animation")
    clips, times, tracks = ch["model_clip"][:n], ch["model_t"][:n], _track_names(gltf)
    rest_track = _track_names({"animations": list(gltf["animations"]) + [{"name": REST_CLIP}]})[-1] if gltf.get("skins") else None
    gidx = [int(a.get("gltf_index", a.get("number", 1) - 1)) for a in info]
    u = 1.0 / (bpy.context.scene.unit_settings.scale_length or 1.0)
    node_of = {o: i for i, o in nodes.items()}
    baked = bones = 0
    for o in sorted(set(nodes.values()) | {o for o in new if o.type == "ARMATURE"}, key=lambda o: o.name):
        ad = o.animation_data
        if ad is None or o.type not in ("MESH", "EMPTY", "ARMATURE"):
            continue
        by_name = {t.name: t for t in ad.nla_tracks}
        keep = (lambda dp: dp in dict(MODEL_PATHS) and o in node_of) if o.type != "ARMATURE" else \
            (lambda dp: _is_pose_path(dp) or (dp in dict(MODEL_PATHS) and o in node_of))
        def curves_of(t):
            if t is None or not len(t.strips) or t.strips[0].action is None:
                return None
            st = t.strips[0]
            return {(fc.data_path, fc.array_index): fc for fc in _slot_curves(st.action, getattr(st, "action_slot", None)) if keep(fc.data_path)}
        curves = {}                                    # clip number -> {(path, index): f-curve}
        for num, g in enumerate(gidx, 1):
            c = curves_of(by_name.get(tracks[g]) if 0 <= g < len(tracks) else None)
            if c:
                curves[num] = c
        used = sorted({key for c in curves.values() for key in c})
        if not used:
            continue
        rest = {}                                      # each part's (and bone's) own place, turn and size
        if o in node_of:
            r = _node_rest(gltf["nodes"][node_of[o]], u)
            rest.update({(p, j): r[p][j] for p, k in MODEL_PATHS for j in range(k)})
        rc = curves_of(by_name.get(rest_track)) if rest_track else None
        for key in used:
            if rc and key in rc:
                rest[key] = rc[key].evaluate(0.0)
            elif key not in rest:
                rest[key] = _get_path(o, key[0], key[1])
        for p in {p for p, _ in used if p.endswith("rotation_quaternion")}:   # a turn needs all four of its parts
            for j in range(4):
                if (p, j) not in rest:
                    rest[(p, j)] = (rc[(p, j)].evaluate(0.0) if rc and (p, j) in rc else _get_path(o, p, j))
        vals = _bake_values(curves, rest, clips, times, rate, n)
        ad.action = None
        if o.type != "ARMATURE" or o in node_of:
            o.rotation_mode = "QUATERNION"
        for (path, j), v in rest.items():
            _set_path(o, path, j, v)
        for pb in getattr(o.pose, "bones", []) if o.type == "ARMATURE" else []:
            pb.rotation_mode = "QUATERNION"
        action = _fresh_action(o, name + "_" + o.name)
        for (path, j), v in vals.items():
            _keys(o, action, path, j, frame_start, v)
        if o.type == "ARMATURE":
            bones += len({p.split('"]', 1)[0] for p, _ in used if _is_pose_path(p)})
        if any(not _is_pose_path(p) for p, _ in used):
            baked += 1
    if not baked and not bones:
        return ""
    what = []
    if baked:
        what.append("%d part%s" % (baked, "" if baked == 1 else "s"))
    if bones:
        what.append("%d bone%s" % (bones, "" if bones == 1 else "s"))
    return ("the model's animation is keyed on every frame of %s, as the player played it (model_clip, model_t); "
            "its clips stay as muted NLA tracks" % " and ".join(what))


def _drop_rest_clip(new, gltf):
    """Takes the helper clip (_rest_clip) out of every object the import made."""
    if not (gltf.get("skins") and gltf.get("animations")):
        return
    nm = _track_names({"animations": list(gltf["animations"]) + [{"name": REST_CLIP}]})[-1]
    for o in new:
        ad = o.animation_data
        t = ad and ad.nla_tracks.get(nm)
        if not t:
            continue
        acts = {s.action for s in t.strips if s.action is not None}
        ad.nla_tracks.remove(t)
        if ad.action in acts:
            ad.action = None
        for a in acts:
            if a.users == 0:
                bpy.data.actions.remove(a)


def _model(scene, data, path, name="LYRA_MODEL", frame_start=1):
    """The glTF / .glb that the player showed, under an Empty that scales and moves it as the player fitted it
    (meta.camera.model: scale, then move, in the player's axes). The glTF importer turns y up into z up itself.
    Parts the model's own animations move are keyed on every frame from model_clip / model_t (each part's own
    place put back where the export plays none), and so are the bones of a skinned model, which bend its mesh."""
    fit = ((data["meta"].get("camera") or {}).get("model")) or {}
    path = os.path.abspath(os.path.expanduser(path))
    if not os.path.isfile(path):
        return None, "no model file at " + path
    notes, gltf, marked = [], None, None
    try:
        gltf, rest = _gltf_json(path)
        marked = _gltf_marked(path, gltf, rest)
    except (OSError, ValueError) as e:
        notes.append("could not read the model's parts (%s): its own animation is left as the glTF importer made it" % e)
    rate = bpy.context.scene.render.fps * bpy.context.scene.render.fps_base   # seconds to frames, as the importer counts
    before = set(bpy.data.objects)
    try:
        bpy.ops.import_scene.gltf(filepath=marked or path)
    finally:
        if marked and os.path.exists(marked):
            os.remove(marked)
    new = [o for o in bpy.data.objects if o not in before]
    if not new:
        return None, "the glTF importer brought nothing in from " + os.path.basename(path)
    nodes = {}
    for o in new:
        if "lyra_node" in o.keys():
            nodes[int(o["lyra_node"])] = o
            del o["lyra_node"]
        if o.type == "ARMATURE":                              # (the importer copies a joint's extras onto its bone too)
            for b in list(o.pose.bones) + list(o.data.bones):
                if "lyra_node" in b.keys():
                    del b["lyra_node"]
    old = bpy.data.objects.get(name)
    if old is not None:                                        # a second import replaces the first model (and its bones' look)
        gone = [c for c in old.children_recursive]
        shapes = {pb.custom_shape for o in gone if o.type == "ARMATURE" for pb in o.pose.bones if pb.custom_shape}
        for o in gone:
            bpy.data.objects.remove(o, do_unlink=True)
        kept = {pb.custom_shape for o in bpy.data.objects if o.type == "ARMATURE" for pb in o.pose.bones if pb.custom_shape}
        for o in shapes - kept:
            bpy.data.objects.remove(o, do_unlink=True)
    root = _object(scene, name)
    root.empty_display_type = "CUBE"
    root.location, root.rotation_euler, root.scale = (0.0, 0.0, 0.0), (0.0, 0.0, 0.0), (1.0, 1.0, 1.0)
    shapes = {pb.custom_shape for o in new if o.type == "ARMATURE" for pb in o.pose.bones if pb.custom_shape}
    for o in new:
        if o.parent is None and o not in shapes:                # (the importer's look for bones stays where it put it)
            o.parent = root
    k = float(fit.get("scale", 1.0))
    m = fit.get("move") or [0.0, 0.0, 0.0]
    root.scale = (k, k, k)
    root.location = (float(m[0]), -float(m[2]), float(m[1]))
    if not fit:
        notes.append("the export has no model fit (it was made with no model on the 3D layer): the model is at its own size")
    if gltf is not None and (nodes or any(o.type == "ARMATURE" for o in new)):
        why = _model_anim(data, nodes, gltf, rate, frame_start, name, new)
        if why:
            notes.append(why)
    if gltf is not None and marked:
        _drop_rest_clip(new, gltf)
    return root, "; ".join(notes)


def _hex(c, a=1.0):
    c = str(c).lstrip("#")[:6]
    try:
        v = int(c, 16)
    except ValueError:
        v = 0xFFFFFF
    return (((v >> 16) & 255) / 255.0, ((v >> 8) & 255) / 255.0, (v & 255) / 255.0, a)


def _words_material(name="LYRA_WORDS"):
    """One material for every word: it glows in the object's colour and is as see-through as the object colour's alpha,
    so each text's colour and its fading are keys on its own object (Object > Viewport Display > Color)."""
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    info = nt.nodes.new("ShaderNodeObjectInfo"); info.location = (-500, 0)
    emit = nt.nodes.new("ShaderNodeEmission"); emit.location = (-250, 80)
    clear = nt.nodes.new("ShaderNodeBsdfTransparent"); clear.location = (-250, -80)
    mix = nt.nodes.new("ShaderNodeMixShader"); mix.location = (-40, 0)
    out = nt.nodes.new("ShaderNodeOutputMaterial"); out.location = (160, 0)
    nt.links.new(info.outputs["Color"], emit.inputs["Color"])
    if "Alpha" in info.outputs:
        nt.links.new(info.outputs["Alpha"], mix.inputs[0])
    else:
        mix.inputs[0].default_value = 1.0
    nt.links.new(clear.outputs[0], mix.inputs[1])
    nt.links.new(emit.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    if hasattr(mat, "surface_render_method"):
        mat.surface_render_method = "BLENDED"
    elif hasattr(mat, "blend_method"):
        mat.blend_method = "BLEND"
    return mat


def _words(scene, data, frame_start, font=None, parent=None):
    """The lyrics and the text layer as text objects of their own (editable, in any font), where the page draws them on the frames
    plane (2 units high, at the origin, facing +Z), each coming in and going out as on the page (keys on its colour's alpha and its
    height), under the Empty LYRA_WORDS. Returns (the Empty, the number of texts, notes)."""
    meta, ev = data["meta"], data.get("events") or {}
    wd, files = meta.get("words") or {}, meta.get("files") or {}
    lyr, txs = ev.get("lyrics") or [], ev.get("texts") or []
    fps, w, h = float(meta["fps"]), float(files.get("width", 1920)), float(files.get("height", 1080))
    u = 2.0 / h                                                   # one pixel of the frames, in Blender units
    X, Y = (lambda px: px * u - w / h), (lambda py: 1.0 - py * u)
    F = lambda t: frame_start + t * fps
    root = _object(scene, "LYRA_WORDS")
    for o in [o for o in bpy.data.objects if o.name.startswith("LYRA_WORD ")]:    # (a second import replaces the first)
        cu = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if cu is not None and cu.users == 0:
            bpy.data.curves.remove(cu)
    root.empty_display_size = 0.2
    if parent is not None:
        root.parent = parent
    mat, fnt, notes, made = _words_material(), None, [], 0
    if font:
        try:
            fnt = bpy.data.fonts.load(os.path.abspath(font), check_existing=True)
        except Exception as e:
            notes.append("font not loaded (%s): Blender's own font" % e)

    def word(name, body, x, y, size, color, align, fades, moves, gap=None):
        cu = bpy.data.curves.new(name, "FONT")
        cu.body = body
        cu.size = size * u
        cu.align_x = {"left": "LEFT", "right": "RIGHT"}.get(align, "CENTER")
        cu.align_y = "TOP_BASELINE"                               # (the first line's baseline on the object's origin)
        if gap:
            cu.space_line = max(0.1, gap / (size * 1.2))         # (Blender's line height is about 1.2 of the size)
        if fnt:
            cu.font = fnt
        cu.materials.append(mat)
        ob = bpy.data.objects.new(name, cu)
        scene.collection.objects.link(ob)
        ob.parent = root
        ob.location = (X(x), Y(y), 0.002)
        rgba = list(_hex(color))
        for t, a in fades:
            rgba[3] = a
            ob.color = rgba
            ob.keyframe_insert("color", frame=F(t))
        for t, py in moves:
            ob.location = (X(x), Y(py), 0.002)
            ob.keyframe_insert("location", index=1, frame=F(t))
        return ob

    ly = wd.get("lyrics")
    if ly:
        R = float(ly.get("rise", 0.22))
        for li, line in enumerate(lyr):
            t0, t1 = float(line[0]), float(line[1])
            for ri, row in enumerate(line[2:]):
                if not row:
                    continue
                first = ri == 0
                y = ly["y"] if first else ly["rows_y"] + (ri - 1) * ly["rows_gap"]
                al = 1.0 if first else float(ly.get("rows_alpha", 0.85))
                word("LYRA_WORD LYRIC %d%s" % (li + 1, "" if first else ".%d" % ri), str(row), ly["x"], y,
                     ly["size"] if first else ly["rows_size"], ly["color"] if first else ly["rows_color"], "center",
                     [(t0 - 0.5 / fps, 0), (t0, 0), (t0 + R, al), (t1, al), (t1 + R, 0)],
                     [(t0, y + 0.3 * ly["size"]), (t0 + R, y), (t1, y), (t1 + R, y - 0.35 * ly["size"])])
                made += 1
    for ti, tx in enumerate(txs):
        fr = (tx[3] or {}).get("frame") if len(tx) > 3 else None
        if not fr:
            continue
        t0, t1 = float(tx[0]), float(tx[1])
        fin = min(0.6, (t1 - t0) / 4)
        size, y = float(fr["size"]), float(fr["y"][0]) + 0.35 * float(fr["size"])
        lift = 0.6 * size if fr.get("anim") == "rise" else 0
        word("LYRA_WORD TEXT %d" % (ti + 1), str(tx[2]), fr["x"], y, size, fr["color"], fr.get("align", "center"),
             [(t0 - 0.5 / fps, 0), (t0, 0), (t0 + fin, 1), (t1 - fin, 1), (t1, 0)],
             [(t0, y + lift), (t0 + fin, y)] if lift else [], gap=fr.get("line_gap"))
        made += 1
    if made:
        notes.append("the words fade and rise as on the page, without its edge, glow, typing or letter spacing")
        if files.get("words") != "apart":
            notes.append("the frames have the words drawn in them too: hide LYRA_WORDS or export with words apart")
    return root, made, notes


L3D = "LYRA_3D"                 # the collection and the Empty of the 3D layer's stars and pillars
STAR_SIZE = 70 / 1080 / math.sqrt(3)                        # a star's radius at tan(fov / 2) = 1 (meta.layer3d.stars.radius)


def _driver(owner, data_path, index, expression, variables):
    """A driver on owner.data_path[index] (index -1: a single value): variables {name: (ID, data path)}."""
    try:
        owner.driver_remove(data_path, index) if index >= 0 else owner.driver_remove(data_path)
    except Exception:
        pass
    fc = owner.driver_add(data_path, index) if index >= 0 else owner.driver_add(data_path)
    d = fc.driver
    d.type = "SCRIPTED"
    for v in list(d.variables):
        d.variables.remove(v)
    for name, (idb, path) in variables.items():
        v = d.variables.new()
        v.name, v.type = name, "SINGLE_PROP"
        v.targets[0].id = idb
        v.targets[0].data_path = path
    d.expression = expression
    return fc


def _socket(node, *names):
    for n in names:
        if n in node.inputs:
            return node.inputs[n]
    return None


def _pillar_material(name="LYRA_PILLARS"):
    """One material for every pillar: lit in the object's colour x 0.55 and glowing in that colour, as strongly as the
    object colour's alpha (a driver on each pillar: glow in meta.layer3d.pillars)."""
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    info = nt.nodes.new("ShaderNodeObjectInfo"); info.location = (-600, 0)
    dim = nt.nodes.new("ShaderNodeVectorMath"); dim.location = (-380, 120)
    dim.operation = "SCALE"
    dim.inputs["Scale"].default_value = 0.55
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled"); bsdf.location = (-150, 0)
    out = nt.nodes.new("ShaderNodeOutputMaterial"); out.location = (200, 0)
    nt.links.new(info.outputs["Color"], dim.inputs[0])
    nt.links.new(dim.outputs[0], bsdf.inputs["Base Color"])
    ec, es = _socket(bsdf, "Emission Color", "Emission"), _socket(bsdf, "Emission Strength")
    if ec is not None:
        nt.links.new(info.outputs["Color"], ec)
    if es is not None:
        if "Alpha" in info.outputs:
            nt.links.new(info.outputs["Alpha"], es)
        else:
            es.default_value = 0.3
    if "Roughness" in bsdf.inputs:
        bsdf.inputs["Roughness"].default_value = 0.45
    nt.links.new(bsdf.outputs[0], out.inputs["Surface"])
    return mat


def _star_material(name="LYRA_STARS"):
    """The stars glow in their own colour (attribute lyra_color), as strongly as their twinkle (lyra_shine)."""
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    col = nt.nodes.new("ShaderNodeAttribute"); col.location = (-500, 100)
    col.attribute_type, col.attribute_name = "GEOMETRY", "lyra_color"
    shine = nt.nodes.new("ShaderNodeAttribute"); shine.location = (-500, -100)
    shine.attribute_type, shine.attribute_name = "GEOMETRY", "lyra_shine"
    emit = nt.nodes.new("ShaderNodeEmission"); emit.location = (-220, 0)
    out = nt.nodes.new("ShaderNodeOutputMaterial"); out.location = (0, 0)
    nt.links.new(col.outputs["Color"], emit.inputs["Color"])
    nt.links.new(shine.outputs["Fac"], emit.inputs["Strength"])
    nt.links.new(emit.outputs[0], out.inputs["Surface"])
    return mat


def _star_nodes(mat, name="LYRA_STARS"):
    """Geometry nodes that turn the stars' points into balls: s = 0.5 + 0.5 sin(time (0.7 + 2.3 seed) + 40 seed),
    radius = size (0.55 + 0.6 s + 0.9 kick), shine = 0.3 + 0.7 s (meta.layer3d.stars). Inputs: Time, Kick, Size."""
    ng = bpy.data.node_groups.get(name)
    if ng is not None:
        bpy.data.node_groups.remove(ng)
    ng = bpy.data.node_groups.new(name, "GeometryNodeTree")
    sk = ng.interface.new_socket
    sk("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    for k in ("Time", "Kick", "Size"):
        sk(k, in_out="INPUT", socket_type="NodeSocketFloat")
    sk("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    N, L = ng.nodes, ng.links
    gi = N.new("NodeGroupInput"); gi.location = (-1200, 0)
    go = N.new("NodeGroupOutput"); go.location = (600, 0)
    seed = N.new("GeometryNodeInputNamedAttribute"); seed.location = (-1200, -300)
    seed.data_type = "FLOAT"
    seed.inputs["Name"].default_value = "lyra_seed"
    sv = seed.outputs["Attribute"]

    def mth(op, a, b=None, c=None, x=0):
        m = N.new("ShaderNodeMath"); m.operation = op; m.location = (x, -300)
        for i, v in enumerate((a, b, c)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                m.inputs[i].default_value = float(v)
            else:
                L.new(v, m.inputs[i])
        return m.outputs[0]
    speed = mth("MULTIPLY_ADD", sv, 2.3, 0.7, -1000)
    phase = mth("MULTIPLY", sv, 40.0, None, -1000)
    arg = mth("MULTIPLY_ADD", gi.outputs["Time"], speed, phase, -800)
    s = mth("MULTIPLY_ADD", mth("SINE", arg, None, None, -600), 0.5, 0.5, -400)
    grow = mth("MULTIPLY_ADD", gi.outputs["Kick"], 0.9, mth("MULTIPLY_ADD", s, 0.6, 0.55, -200), 0)
    radius = mth("MULTIPLY", grow, gi.outputs["Size"], None, 200)
    shine = mth("MULTIPLY_ADD", s, 0.7, 0.3, -200)
    store = N.new("GeometryNodeStoreNamedAttribute"); store.location = (-200, 0)
    store.data_type, store.domain = "FLOAT", "POINT"
    store.inputs["Name"].default_value = "lyra_shine"
    pts = N.new("GeometryNodeMeshToPoints"); pts.location = (100, 0)
    pts.mode = "VERTICES"
    setm = N.new("GeometryNodeSetMaterial"); setm.location = (350, 0)
    setm.inputs["Material"].default_value = mat
    L.new(gi.outputs["Geometry"], store.inputs["Geometry"])
    L.new(shine, store.inputs["Value"])
    L.new(store.outputs["Geometry"], pts.inputs["Mesh"])
    L.new(radius, pts.inputs["Radius"])
    L.new(pts.outputs["Points"], setm.inputs["Geometry"])
    L.new(setm.outputs["Geometry"], go.inputs["Geometry"])
    return ng


def _line_material(name="LYRA_LINES"):
    """One material for the strings, the rings, their arms and their lights: they glow in the object's colour, as strongly
    as the object colour's alpha (a driver on each: the shine in meta.layer3d.strings / rings)."""
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    info = nt.nodes.new("ShaderNodeObjectInfo"); info.location = (-500, 0)
    k = nt.nodes.new("ShaderNodeMath"); k.location = (-280, -120)
    k.operation = "MULTIPLY"
    k.inputs[1].default_value = 1.0
    emit = nt.nodes.new("ShaderNodeEmission"); emit.location = (-80, 0)
    out = nt.nodes.new("ShaderNodeOutputMaterial"); out.location = (150, 0)
    nt.links.new(info.outputs["Color"], emit.inputs["Color"])
    if "Alpha" in info.outputs:
        nt.links.new(info.outputs["Alpha"], k.inputs[0])
        nt.links.new(k.outputs[0], emit.inputs["Strength"])
    else:
        emit.inputs["Strength"].default_value = 1.5
    nt.links.new(emit.outputs[0], out.inputs["Surface"])
    return mat


def _ball(name="LYRA_LIGHT"):
    """A ball of radius 1 (the strings' and rings' lights; scaled to each light's size)."""
    import bmesh
    me = bpy.data.meshes.get(name)
    if me is not None:
        bpy.data.meshes.remove(me)
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=1.0)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(_line_material())
    return me


def _star_card(name="LYRA_LIGHT_STAR"):
    """A flat five-pointed star of radius 1 in the xy plane (the cute look's lights), turned to the camera by a constraint."""
    me = bpy.data.meshes.get(name)
    if me is not None:
        bpy.data.meshes.remove(me)
    me = bpy.data.meshes.new(name)
    v = [(0.0, 0.0, 0.0)] + [((1.0 if i % 2 == 0 else 0.45) * math.sin(i * math.pi / 5), (1.0 if i % 2 == 0 else 0.45) * math.cos(i * math.pi / 5), 0.0) for i in range(10)]
    me.from_pydata(v, [], [(0, 1 + i, 1 + (i + 1) % 10) for i in range(10)])
    me.update()
    me.materials.append(_line_material())
    return me


def _poly(name, pts, closed=False, width=0.03, splines=None):
    """A curve of straight pieces through pts (Blender's space), as thick as width (its bevel is half of it); splines: several."""
    cu = bpy.data.curves.get(name)
    if cu is not None:
        bpy.data.curves.remove(cu)
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth, cu.bevel_resolution = width / 2.0, 2
    for ps in (splines or [pts]):
        sp = cu.splines.new("POLY")
        sp.points.add(len(ps) - 1)
        for i, q in enumerate(ps):
            sp.points[i].co = (q[0], q[1], q[2], 1.0)
        sp.use_cyclic_u = closed
    cu.materials.append(_line_material())
    return cu


def _level(src, root, bands):
    """A driver's variables and expression for e = min(1.4, sens * (the mean of the bands))."""
    vs = {"s": (root, '["sens"]')}
    for i, b in enumerate(bands):
        vs["b%d" % i] = (src, '["band_%02d"]' % b)
    return "min(1.4, s * (%s) / %d)" % (" + ".join("b%d" % i for i in range(len(bands))), len(bands)), vs


def _form3d(scene, data, src, root, obj, cam):
    """The 3D layer's strings or rings (meta.layer3d.strings / rings), driven by LYRA_DATA: returns (what was made, notes)."""
    L3 = data["meta"].get("layer3d") or {}
    have, made, notes = set(src.keys()), {}, []
    Q, R = L3.get("strings"), L3.get("rings")
    F = Q or R
    if not F:
        return made, notes
    need = sorted({"band_%02d" % b for g in (F["strings"] if Q else F["rings"]) for b in g["bands"]}) + ["song_time", "kick"]
    miss = [k for k in need if k not in have]
    if miss:
        return made, ["no %s: LYRA_DATA lacks %s (import with those channels)" % ("strings" if Q else "rings", ", ".join(miss[:4]))]
    root["sens"] = float(F.get("sens", 1.0))
    t = (src, '["song_time"]')
    camo = bpy.data.objects.get(cam) if isinstance(cam, str) else cam
    lights = [_hex(c) for c in F.get("lights") or [F.get("glint", "#FFFFFF")]]
    ball, card = _ball(), (_star_card() if F.get("stars") else None)

    def light(name, parent, where, size, col, e_expr=None, e_vars=None, shine=None, star=False):
        o = obj(name, card if star else ball)
        o.parent = parent
        o.location = where
        r, g, b, _ = col
        o.color = (r, g, b, 0.95)
        if e_expr:
            a, k = shine
            sz, sk = size
            _driver(o, "color", 3, "%g + %g * min(1.0, %s)" % (a, k, e_expr), e_vars)
            for i in range(3):
                _driver(o, "scale", i, "0.46 * (%g + %g * min(1.0, %s))" % (sz, sk, e_expr), e_vars)
        else:
            o.scale = (0.46 * size,) * 3
        if star and camo is not None:
            c = o.constraints.new("TRACK_TO")
            c.target, c.track_axis, c.up_axis = camo, "TRACK_Z", "UP_Y"
        return o
    if Q:
        amp = float(Q["amp"])
        fr = _hex(Q["frame"])

        def bl(p):                                                  # the page's (x, y, z) -> Blender's (x, -z, y)
            return (float(p[0]), -float(p[2]), float(p[1]))

        def along(S, s):
            return bl([S["from"][j] + (S["to"][j] - S["from"][j]) * s for j in range(3)])
        for k, S in enumerate(Q["strings"]):
            n, h, side = 48, int(S["harmonic"]), bl(S["side"])
            e_expr, e_vars = _level(src, root, S["bands"])
            pts = [along(S, i / n) for i in range(n + 1)]
            cu = _poly("LYRA_STRING %d" % (k + 1), pts, width=0.035)
            o = obj("LYRA_STRING %d" % (k + 1), cu)
            o.parent = root
            o.shape_key_add(name="Basis", from_mix=False)
            kb = o.shape_key_add(name="ring", from_mix=False)
            kb.slider_min, kb.slider_max = -2.0, 2.0
            for i, pt in enumerate(kb.data):
                q, w = pts[i], amp * math.sin(math.pi * h * i / n)
                pt.co = (q[0] + w * side[0], q[1] + w * side[1], q[2] + w * side[2])
            r, g, b, _ = _hex(S["color"])
            o.color = (r, g, b, 0.65)
            vs = dict(e_vars, t=t)
            _driver(cu.shape_keys, 'key_blocks["ring"].value', -1, "%s * cos(%.7f * t + %g)" % (e_expr, 2 * math.pi * float(S["rate"]), float(S["phase"])), vs)
            _driver(cu, "bevel_depth", -1, "(0.035 + 0.03 * %s) / 2" % e_expr, e_vars)
            _driver(o, "color", 3, "0.65 + 0.35 * min(1.0, %s)" % e_expr, e_vars)
            for j in range(1, h):
                col = lights[(k + j) % len(lights)] if Q.get("stars") else _hex(Q["glint"])
                light("LYRA_LIGHT S%d-%d" % (k + 1, j), root, along(S, j / h), (0.22 if Q.get("stars") else 0.12, 0.08), col,
                      e_expr, e_vars, (0.45, 0.55), bool(Q.get("stars")))
            light("LYRA_PEG %d" % (k + 1), root, bl(S["to"]), 0.14, fr)
        o = obj("LYRA_BRIDGE", _poly("LYRA_BRIDGE", [bl(q) for q in Q["bridge"]], width=0.06))
        o.parent = root
        o.color = fr[:3] + (0.9,)
        gl = _hex(Q["glint"])
        for i, (dx, dy, dz, sz) in enumerate(((0, 0, 0, 0.55), (-0.9, 0.45, -0.2, 0.25), (0.85, 0.5, 0.1, 0.25))):
            v = Q["vega"]
            light("LYRA_VEGA" if i == 0 else "LYRA_VEGA %d" % i, root, bl((v[0] + dx, v[1] + dy, v[2] + dz)), sz, tuple((c + 1) / 2 for c in gl[:3]) + (1.0,) if i == 0 else gl)
        made["strings"] = len(Q["strings"])
        notes.append("the strings follow the bands of the two channels averaged, as the page's do")
    else:
        cx, cy, cz = R["center"]
        made["rings"] = 0
        for i, G in enumerate(R["rings"]):
            e_expr, e_vars = _level(src, root, G["bands"])
            turn = obj("LYRA_RING %d TURN" % (i + 1))
            turn.parent, turn.location = root, (cx, -cz, cy)
            turn.empty_display_size = 0.2
            _driver(turn, "rotation_euler", 2, "radians(%g) * t" % float(G["turn"]), {"t": t})
            tilt = obj("LYRA_RING %d TILT" % (i + 1))
            tilt.parent, tilt.empty_display_size = turn, 0.2
            tilt.rotation_euler = (math.radians(float(G["tilt_x"])), -math.radians(float(G["tilt_z"])), 0.0)
            r = float(G["radius"])
            pts = [(r * math.cos(2 * math.pi * j / 96), -r * math.sin(2 * math.pi * j / 96), 0.0) for j in range(96)]
            cu = _poly("LYRA_RING %d" % (i + 1), pts, closed=True)
            o = obj("LYRA_RING %d" % (i + 1), cu)
            o.parent = tilt
            w0, w1 = (0.07, 0.06) if R.get("stars") else (0.03, 0.035)
            _driver(cu, "bevel_depth", -1, "(%g + %g * %s) / 2" % (w0, w1, e_expr), e_vars)
            col = _hex(G["color"])
            o.color = col[:3] + (0.55,)
            _driver(o, "color", 3, "0.55 + 0.45 * min(1.0, %s)" % e_expr, e_vars)
            if i == 0 and R.get("ticks"):
                spl = []
                for j in range(72):
                    th, rr = 2 * math.pi * j / 72, r + (0.1 if j % 6 else 0.22)
                    spl.append([(r * math.cos(th), -r * math.sin(th), 0.0), (rr * math.cos(th), -rr * math.sin(th), 0.0)])
                tk = obj("LYRA_RING 1 MARKS", _poly("LYRA_RING 1 MARKS", None, width=0.012, splines=spl))
                tk.parent, tk.color = tilt, col[:3] + (0.7,)
            run = obj("LYRA_RING %d RUN" % (i + 1))
            run.parent, run.empty_display_size = tilt, 0.2
            _driver(run, "rotation_euler", 2, "-%g * t" % float(G["run"]), {"t": t})
            for b in range(3):
                th = 2 * math.pi * (b / 3.0 + 0.13 * i)
                c = lights[(i + b) % len(lights)] if R.get("stars") else _hex(R["glint"])
                light("LYRA_LIGHT R%d-%d" % (i + 1, b + 1), run, (r * math.cos(th), -r * math.sin(th), 0.0), (0.3 if R.get("stars") else 0.14, 0.1), c,
                      e_expr, e_vars, (0.6, 0.4), bool(R.get("stars")))
            made["rings"] += 1
        notes.append("the rings follow the bands of the two channels averaged, as the page's do")
    return made, notes


def _layer3d(scene, data, src, cam=None):
    """The 3D layer's stars and spectrum pillars (meta.layer3d), in a collection LYRA_3D under an Empty LYRA_3D:
    the pillars are boxes whose height and glow are drivers on LYRA_DATA's band_NN, kick and hat, and on the Empty's
    "sens" (change it there); the stars are one object of points made into glowing balls by geometry nodes, their
    twinkle and size driven by song_time, kick and cam_fov. A sun from where the page's light comes. A second import
    replaces them. Returns (Empty, what was made, notes)."""
    L3 = data["meta"].get("layer3d") or {}
    notes, made = [], {}
    for o in [o for o in bpy.data.objects if o.name == L3D or o.name.startswith(("LYRA_PILLAR ", "LYRA_STARS", "LYRA_SUN", "LYRA_STRING ", "LYRA_ARM ", "LYRA_BRIDGE", "LYRA_VEGA", "LYRA_RING ", "LYRA_LIGHT ", "LYRA_PEG "))]:
        bpy.data.objects.remove(o, do_unlink=True)
    col = bpy.data.collections.get(L3D) or bpy.data.collections.new(L3D)
    if scene.collection.children.get(col.name) is None:
        scene.collection.children.link(col)

    def obj(name, obj_data=None):
        o = bpy.data.objects.new(name, obj_data)
        col.objects.link(o)
        return o
    root = obj(L3D)
    root.empty_display_type, root.empty_display_size = "PLAIN_AXES", 0.6
    have = set(src.keys())
    P = L3.get("pillars")
    if P:
        nb, ring, w = int(P["per_side"]), float(P["ring"]), float(P["width"])
        root["sens"] = float(P.get("sens", 1.0))
        try:
            root.id_properties_ui("sens").update(description="how high the pillars stand for a band (the page's sensitivity)", min=0.0, soft_max=4.0)
        except Exception:
            pass
        need = ["band_%02d" % (j + 1) for j in range(nb)] + ["kick", "hat"]
        miss = [k for k in need if k not in have]
        if miss:
            notes.append("no pillars: LYRA_DATA lacks %s (import with those channels)" % ", ".join(miss[:4]))
        else:
            me = bpy.data.meshes.get("LYRA_PILLAR")
            if me is not None:
                bpy.data.meshes.remove(me)
            me = bpy.data.meshes.new("LYRA_PILLAR")             # a unit box standing on the floor: x, y -0.5 .. 0.5, z 0 .. 1
            v = [(x, y, z) for z in (0.0, 1.0) for y in (-0.5, 0.5) for x in (-0.5, 0.5)]
            me.from_pydata(v, [], [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)])
            me.update()
            me.materials.append(_pillar_material())
            for side, tag in ((-1, "L"), (1, "R")):
                for j in range(nb):
                    a = side * (j + 0.5) / nb * math.pi
                    ob = obj("LYRA_PILLAR %s%02d" % (tag, j + 1), me)
                    ob.parent = root
                    ob.location = (ring * math.sin(a), -ring * math.cos(a), 0.0)
                    ob.rotation_euler = (0.0, 0.0, a)
                    ob.scale = (w, w, 0.04)
                    r, g, b, _ = _hex(P["colors"][j])
                    ob.color = (r, g, b, 0.15)
                    band = (src, '["band_%02d"]' % (j + 1))
                    sens = (root, '["sens"]')
                    _driver(ob, "scale", 2, "0.04 + 2.2 * min(1.4, s * b)", {"s": sens, "b": band})
                    _driver(ob, "color", 3, "0.15 + 0.6 * min(1.4, s * b) * (0.45 + 0.55 * min(1.0, k + 0.3 * h))",
                            {"s": sens, "b": band, "k": (src, '["kick"]'), "h": (src, '["hat"]')})
            made["pillars"] = 2 * nb
            notes.append("both sides of the pillars follow the bands of the two channels averaged (the page splits left and right)")
    S = L3.get("stars")
    if S:
        if bpy.app.version < (4, 0, 0):
            notes.append("no stars: they are made with geometry nodes, which this script builds on Blender 4.0 and newer")
        elif not {"song_time", "kick"} <= have:
            notes.append("no stars: LYRA_DATA lacks song_time or kick (import with those channels)")
        else:
            pts, pal = S["points"], [_hex(c) for c in S["palette"]]
            me = bpy.data.meshes.get("LYRA_STARS")
            if me is not None:
                bpy.data.meshes.remove(me)
            me = bpy.data.meshes.new("LYRA_STARS")
            me.vertices.add(len(pts))
            me.vertices.foreach_set("co", [c for p in pts for c in (p[0], -p[2], p[1])])
            me.update()
            ac = me.attributes.new("lyra_color", "FLOAT_COLOR", "POINT")
            ac.data.foreach_set("color", [c for p in pts for c in pal[int(p[3]) % len(pal)][:3] + (1.0,)])
            me.attributes.new("lyra_seed", "FLOAT", "POINT").data.foreach_set("value", [float(p[4]) for p in pts])
            mat = _star_material()
            me.materials.append(mat)
            ob = obj("LYRA_STARS", me)
            ob.parent = root
            mod = ob.modifiers.new("LYRA_STARS", "NODES")
            mod.node_group = _star_nodes(mat)
            ids = {it.name: it.identifier for it in mod.node_group.interface.items_tree
                   if getattr(it, "item_type", "SOCKET") == "SOCKET" and it.in_out == "INPUT" and it.name != "Geometry"}
            props = getattr(getattr(mod, "properties", None), "inputs", None)   # Blender 5: mod.properties.inputs.Socket_N.value

            def path(k):
                return ('modifiers["LYRA_STARS"].properties.inputs.%s.value' if props is not None else 'modifiers["LYRA_STARS"]["%s"]') % ids[k]
            if props is not None:
                getattr(props, ids["Size"]).value = float(S.get("size", 0.0155))
            else:
                mod[ids["Size"]] = float(S.get("size", 0.0155))
            _driver(ob, path("Time"), -1, "t", {"t": (src, '["song_time"]')})
            _driver(ob, path("Kick"), -1, "k", {"k": (src, '["kick"]')})
            if "cam_fov" in have:
                _driver(ob, path("Size"), -1, "%.7f * tan(radians(f) * 0.5)" % STAR_SIZE, {"f": (src, '["cam_fov"]')})
            made["stars"] = len(pts)
    fm, fn = _form3d(scene, data, src, root, obj, cam if cam is not None else bpy.data.objects.get("LYRA_CAMERA"))
    made.update(fm)
    notes += fn
    if P or S or fm:
        sun = obj("LYRA_SUN", bpy.data.lights.get("LYRA_SUN") or bpy.data.lights.new("LYRA_SUN", "SUN"))
        sun.parent = root
        lt = (L3.get("light") or {}).get("towards") or [0.4, 0.9, 0.5]
        from mathutils import Vector
        sun.rotation_euler = Vector((lt[0], -lt[2], lt[1])).normalized().to_track_quat("Z", "Y").to_euler()
        sun.data.energy = 2.0
        made["sun"] = sun.name
    return root, made, notes


def lyra_import(path, name="LYRA_DATA", frame_start=1, set_scene=True, plane=True, audio=True, markers=True,
                channels=None, scene=None, camera=True, model=None, words=None, font=None, layer3d=None):
    """Bring an export into the scene. Safe to run again: it replaces what it made before.

    path         the export folder, or its lyra-data.json (a data-only file works too: then no plane and no audio)
    name         the name of the Empty that carries the data
    frame_start  the scene frame that shows the first frame of the export
    set_scene    set the scene's frame rate and frame range to the export's (the render size is left alone)
    plane        make the plane LYRA_FRAMES with the PNG sequence
    audio        add lyra-audio.wav to the sequencer as LYRA_AUDIO
    markers      put a timeline marker on every bar
    channels     None for all, or a list of names / patterns to keep, such as ["kick", "energy", "band_*"]
    camera       when the file has the 3D camera (cam_x ... cam_fov), make LYRA_CAMERA, keyed on every frame, and use it
    model        the .glb / .gltf that was on the 3D layer: imported under LYRA_MODEL, where the player had it
    words        the lyrics and the text layer as text objects (editable) on the frames plane, under LYRA_WORDS: True always,
                 False never; None (default) only when the frames were exported without them (words: apart)
    font         a .ttf / .otf file for those text objects (default: Blender's own font)
    layer3d      the 3D layer's stars and spectrum pillars, built in 3D under LYRA_3D (driven by LYRA_DATA): None (default)
                 and True when the export has them (meta.layer3d: exported with the 3D layer on), False never
    Returns a dict that says what was made.
    """
    scene = scene or bpy.context.scene
    data, folder = lyra_read(path)
    data["_folder"] = folder
    meta, files, notes = data["meta"], data["meta"].get("files"), []
    fps, n = float(meta["fps"]), int(meta["frames"])
    if isinstance(channels, str):
        channels = [channels]
    obj, names = _data_empty(scene, name, data, frame_start, channels)
    out = {"data_object": obj.name, "channels": names, "frames": n, "fps": fps,
           "frame_start": int(frame_start), "frame_end": int(frame_start) + n - 1,
           "title": meta.get("title", ""), "bpm": meta.get("bpm"), "folder": folder}
    if set_scene:
        scene.render.fps = max(1, int(round(fps)))
        scene.render.fps_base = scene.render.fps / fps
        scene.frame_start, scene.frame_end = out["frame_start"], out["frame_end"]
        if audio and hasattr(scene, "sync_mode"):
            scene.sync_mode = "AUDIO_SYNC"                     # playback follows the sound
    if plane:
        if files and files.get("frames"):
            p, why = _frames_plane(scene, "LYRA_FRAMES", folder, files, frame_start)
            if p:
                out["plane"] = p.name
                out["frame_size"] = [files.get("width"), files.get("height")]
                out["background"] = files.get("background")
            else:
                notes.append("no plane: " + why)
        else:
            notes.append("no plane: this file was saved without frames (data only)")
    if audio:
        if files:
            s, why = _audio(scene, "LYRA_AUDIO", folder, files, frame_start)
            if s:
                out["audio_strip"] = s.name
            else:
                notes.append("no audio: " + why)
        else:
            notes.append("no audio: this file was saved without frames (data only)")
    if markers:
        out["bar_markers"] = _markers(scene, data, frame_start)
    if camera and "cam_x" in data["channels"]:
        c, why = _camera(scene, data, frame_start)
        if c:
            out["camera"] = c.name
            scene.camera = c
            asp = (meta.get("camera") or {}).get("aspect")
            r = scene.render
            if asp and abs(r.resolution_x / max(1, r.resolution_y) - float(asp)) > 0.01:
                notes.append("the render size is %dx%d; the player's view was %s wide to 1 high: set the render size "
                             "to that shape to see what it saw" % (r.resolution_x, r.resolution_y, asp))
        else:
            notes.append(why)
    ev = data.get("events") or {}
    if (words is True or (words is None and files and files.get("words") == "apart")) and (ev.get("lyrics") or ev.get("texts")):
        if (meta.get("words") or {}).get("lyrics") is None and ev.get("lyrics"):
            notes.append("no words: this export has no meta.words (made before 2026-12-17)")
        else:
            root, made, why = _words(scene, data, frame_start, font, bpy.data.objects.get(out.get("plane", "")) if out.get("plane") else None)
            out["words"], out["word_count"] = root.name, made
            notes.extend(why)
    if layer3d is not False and meta.get("layer3d"):
        root, made, why = _layer3d(scene, data, obj)
        out["layer3d"] = dict(made, root=root.name)
        notes.extend(why)
    elif layer3d:
        notes.append("no stars or pillars: this export has no meta.layer3d (export it with the 3D layer on)")
    if model:
        m, why = _model(scene, data, model, frame_start=frame_start)
        if m:
            out["model"] = m.name
        if why:
            notes.append(why)
    out["notes"] = notes
    return out


def lyra_drive(target, data_path, channel, expression="var", index=-1, source="LYRA_DATA"):
    """Make a property follow a channel through a driver. `var` is the channel's value.

    lyra_drive("Cube", "scale", "kick", "1 + var * 0.5")                the cube swells on every kick
    lyra_drive("Cube", "rotation_euler", "beat", "var * 1.5708", 2)     a quarter turn about Z per beat
    lyra_drive(bpy.data.materials["Glow"].node_tree.nodes["Emission"].inputs["Strength"],
               "default_value", "energy", "2 + var * 30")               a light that follows the section
    target  an object name, or any Blender data (object, node socket, modifier, light ...)
    index   which component of a vector (0, 1, 2); -1 for all of them, or for a single value
    Returns the number of drivers made.
    """
    src = bpy.data.objects[source] if isinstance(source, str) else source
    if channel not in src.keys():
        raise KeyError("no channel %r on %s; it has: %s" % (channel, src.name, ", ".join(k for k in src.keys() if not k.startswith("lyra_"))))
    if isinstance(target, str):
        target = bpy.data.objects[target]
    try:
        target.driver_remove(data_path, index)
    except Exception:
        pass
    made = target.driver_add(data_path, index)
    made = made if isinstance(made, list) else [made]
    for fc in made:
        d = fc.driver
        d.type = "SCRIPTED"
        for v in list(d.variables):
            d.variables.remove(v)
        v = d.variables.new()
        v.name, v.type = "var", "SINGLE_PROP"
        v.targets[0].id = src
        v.targets[0].data_path = '["%s"]' % channel
        d.expression = expression
    return len(made)


# ---- the add-on: File > Import > Lyra visualizer export ---------------------------------------------------------

from bpy.props import BoolProperty, IntProperty, StringProperty   # noqa: E402
from bpy_extras.io_utils import ImportHelper                      # noqa: E402


class IMPORT_OT_lyra(bpy.types.Operator, ImportHelper):
    """Bring an export of the Lyra visualizer into the scene"""
    bl_idname = "import_anim.lyra"
    bl_label = "Import Lyra export"
    bl_options = {"REGISTER", "UNDO"}
    filename_ext = ".json"
    filter_glob: StringProperty(default="*.json", options={"HIDDEN"})
    frame_start: IntProperty(name="Start frame", default=1, description="The scene frame that shows the first frame of the export")
    set_scene: BoolProperty(name="Set frame rate and range", default=True)
    plane: BoolProperty(name="Frames on a plane", default=True)
    audio: BoolProperty(name="Audio in the sequencer", default=True)
    markers: BoolProperty(name="Marker on every bar", default=True)
    camera: BoolProperty(name="3D camera (when the export has it)", default=True)
    words: BoolProperty(name="Lyrics and texts as text objects", default=True,
                        description="Only when the frames were exported without them (words: apart)")
    layer3d: BoolProperty(name="3D stars and pillars (when the export has them)", default=True,
                          description="The 3D layer's stars and spectrum pillars, built in 3D and driven by the data")

    def execute(self, context):
        try:
            out = lyra_import(self.filepath, frame_start=self.frame_start, set_scene=self.set_scene, plane=self.plane,
                              audio=self.audio, markers=self.markers, scene=context.scene, camera=self.camera,
                              words=None if self.words else False, layer3d=None if self.layer3d else False)
        except Exception as e:
            self.report({"ERROR"}, str(e))
            return {"CANCELLED"}
        self.report({"INFO"}, "Lyra: %d frames, %d channels on %s%s" % (
            out["frames"], len(out["channels"]), out["data_object"], "; " + "; ".join(out["notes"]) if out["notes"] else ""))
        return {"FINISHED"}


def _menu(self, context):
    self.layout.operator(IMPORT_OT_lyra.bl_idname, text="Lyra visualizer export (lyra-data.json)")


def register():
    bpy.utils.register_class(IMPORT_OT_lyra)
    bpy.types.TOPBAR_MT_file_import.append(_menu)


def unregister():
    bpy.types.TOPBAR_MT_file_import.remove(_menu)
    bpy.utils.unregister_class(IMPORT_OT_lyra)


def _cli(argv):
    import argparse
    ap = argparse.ArgumentParser(prog="blender -b --python lyra_blender.py --")
    ap.add_argument("folder")
    ap.add_argument("--save", help="write the scene to this .blend file")
    ap.add_argument("--name", default="LYRA_DATA")
    ap.add_argument("--frame-start", type=int, default=1)
    ap.add_argument("--channels", nargs="*", help='names or patterns to keep, such as kick energy "band_*"')
    ap.add_argument("--model", help="the .glb / .gltf that was on the 3D layer")
    ap.add_argument("--words", choices=["auto", "yes", "no"], default="auto", help="lyrics and texts as text objects (auto: when the frames have none)")
    ap.add_argument("--font", help="a .ttf / .otf for them")
    for flag in ("plane", "audio", "markers", "set-scene", "camera", "layer3d"):
        ap.add_argument("--no-" + flag, action="store_true")
    a = ap.parse_args(argv)
    out = lyra_import(a.folder, name=a.name, frame_start=a.frame_start, set_scene=not a.no_set_scene,
                      plane=not a.no_plane, audio=not a.no_audio, markers=not a.no_markers, channels=a.channels or None,
                      camera=not a.no_camera, model=a.model, words={"auto": None, "yes": True, "no": False}[a.words], font=a.font,
                      layer3d=False if a.no_layer3d else None)
    print("LYRA " + json.dumps(out))
    if a.save:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a.save))


if __name__ == "__main__":
    if "--" in sys.argv:
        _cli(sys.argv[sys.argv.index("--") + 1:])
    else:                                                      # Run Script in Blender's text editor
        try:
            unregister()
        except Exception:
            pass
        register()
        print("Lyra: File > Import > Lyra visualizer export (lyra-data.json)")
