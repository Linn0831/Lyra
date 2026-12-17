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


def _model(scene, data, path, name="LYRA_MODEL"):
    """The glTF / .glb that the player showed, under an Empty that scales and moves it as the player fitted it
    (meta.camera.model: scale, then move, in the player's axes). The glTF importer turns y up into z up itself."""
    fit = ((data["meta"].get("camera") or {}).get("model")) or {}
    path = os.path.abspath(os.path.expanduser(path))
    if not os.path.isfile(path):
        return None, "no model file at " + path
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    if not new:
        return None, "the glTF importer brought nothing in from " + os.path.basename(path)
    old = bpy.data.objects.get(name)
    if old is not None:                                        # a second import replaces the first model
        for o in [c for c in old.children_recursive]:
            bpy.data.objects.remove(o, do_unlink=True)
    root = _object(scene, name)
    root.empty_display_type = "CUBE"
    root.location, root.rotation_euler, root.scale = (0.0, 0.0, 0.0), (0.0, 0.0, 0.0), (1.0, 1.0, 1.0)
    for o in new:
        if o.parent is None:
            o.parent = root
    k = float(fit.get("scale", 1.0))
    m = fit.get("move") or [0.0, 0.0, 0.0]
    root.scale = (k, k, k)
    root.location = (float(m[0]), -float(m[2]), float(m[1]))
    note = "" if fit else "the export has no model fit (it was made with no model on the 3D layer): the model is at its own size"
    return root, note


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


def lyra_import(path, name="LYRA_DATA", frame_start=1, set_scene=True, plane=True, audio=True, markers=True,
                channels=None, scene=None, camera=True, model=None, words=None, font=None):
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
    if model:
        m, why = _model(scene, data, model)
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

    def execute(self, context):
        try:
            out = lyra_import(self.filepath, frame_start=self.frame_start, set_scene=self.set_scene, plane=self.plane,
                              audio=self.audio, markers=self.markers, scene=context.scene, camera=self.camera,
                              words=None if self.words else False)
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
    for flag in ("plane", "audio", "markers", "set-scene", "camera"):
        ap.add_argument("--no-" + flag, action="store_true")
    a = ap.parse_args(argv)
    out = lyra_import(a.folder, name=a.name, frame_start=a.frame_start, set_scene=not a.no_set_scene,
                      plane=not a.no_plane, audio=not a.no_audio, markers=not a.no_markers, channels=a.channels or None,
                      camera=not a.no_camera, model=a.model, words={"auto": None, "yes": True, "no": False}[a.words], font=a.font)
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
