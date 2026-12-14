# linn_blender.py - bring an export of the Linn visualizer into Blender.
#
# The player (logo-v6-live.html, key E, "PNG SEQUENCE + DATA") writes a folder with
#   linn-data.json   what the song does on every frame (kick, hat, energy, spectrum bands, beat, bar ...)
#   linn_000001.png  the picture, one PNG per frame, with or without a transparent background
#   linn-audio.wav   the same stretch of the song
# This file reads that folder and makes, in the open scene:
#   an Empty "LINN_DATA"       one animated custom property per channel: drive anything from it
#   a plane  "LINN_FRAMES"     the PNG sequence as an emission material with alpha
#   a sound strip "LINN_AUDIO" in the sequencer, and a timeline marker on every bar
#
# Four ways to run it (bridge/README.md has the steps):
#   1. through an MCP server for Blender, by your AI assistant (its "run Python code" tool):
#        import runpy; linn = runpy.run_path(r"<repo>/bridge/blender/linn_blender.py")
#        print(linn["linn_import"](r"<export folder>"))
#        linn["linn_drive"]("Cube", "scale", "kick", "1 + var * 0.5")
#   2. as an add-on: Preferences > Add-ons > Install from Disk > this file, then File > Import > Linn visualizer export
#   3. in the Scripting tab: open this file, Run Script, then File > Import > Linn visualizer export
#   4. without the window: blender -b --python linn_blender.py -- <export folder> --save out.blend
#
# Tested on Blender 4.0 and on the bpy 5.x module. MIT licence, like the rest of the code in this repository.

bl_info = {
    "name": "Linn visualizer import",
    "author": "linn-logo contributors",
    "version": (1, 0, 0),
    "blender": (3, 0, 0),
    "location": "File > Import > Linn visualizer export (linn-data.json)",
    "description": "Audio data of a song as animated properties, the rendered frames on a plane, the audio and bar markers",
    "category": "Import-Export",
}

import fnmatch
import json
import os
import sys

import bpy

DATA_FILE = "linn-data.json"
STEP = ("bar",)                 # channels that jump: held, not blended, between frames
MARK = "LINN "                  # prefix of the markers this file makes (and removes on a new import)


def linn_read(path):
    """Read an export. `path` is the folder or its linn-data.json. Returns (data, folder)."""
    path = bpy.path.abspath(path) if path.startswith("//") else os.path.abspath(os.path.expanduser(path))
    if os.path.isdir(path):
        path = os.path.join(path, DATA_FILE)
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    meta = data.get("meta") or {}
    if meta.get("format") != "linn-data" or "channels" not in data:
        raise ValueError("not a linn-data file: " + path)
    if int(meta.get("version", 0)) > 1:
        print("linn: this file is version %s, newer than this script (1); reading what it knows" % meta["version"])
    return data, os.path.dirname(path)


def _curve(obj, action, data_path):
    """A new f-curve for obj on its action: Blender 4.4+ (slots) and before."""
    if hasattr(action, "fcurve_ensure_for_datablock"):
        return action.fcurve_ensure_for_datablock(obj, data_path)
    fc = action.fcurves.find(data_path)
    return fc or action.fcurves.new(data_path)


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
    obj["linn_folder"] = data.get("_folder", "")
    obj["linn_fps"] = float(meta["fps"])
    obj["linn_song_in"] = float(meta.get("song_in", 0))
    return obj, names


def _frames_plane(scene, name, folder, files, frame_start):
    """The PNG sequence on a plane 2 units high, facing +Z, as emission with alpha."""
    pattern = files["frames"]                                  # linn_######.png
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
    wav = os.path.join(folder, files.get("audio") or "linn-audio.wav")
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


def linn_import(path, name="LINN_DATA", frame_start=1, set_scene=True, plane=True, audio=True, markers=True,
                channels=None, scene=None):
    """Bring an export into the scene. Safe to run again: it replaces what it made before.

    path         the export folder, or its linn-data.json (a data-only file works too: then no plane and no audio)
    name         the name of the Empty that carries the data
    frame_start  the scene frame that shows the first frame of the export
    set_scene    set the scene's frame rate and frame range to the export's (the render size is left alone)
    plane        make the plane LINN_FRAMES with the PNG sequence
    audio        add linn-audio.wav to the sequencer as LINN_AUDIO
    markers      put a timeline marker on every bar
    channels     None for all, or a list of names / patterns to keep, such as ["kick", "energy", "band_*"]
    Returns a dict that says what was made.
    """
    scene = scene or bpy.context.scene
    data, folder = linn_read(path)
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
            p, why = _frames_plane(scene, "LINN_FRAMES", folder, files, frame_start)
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
            s, why = _audio(scene, "LINN_AUDIO", folder, files, frame_start)
            if s:
                out["audio_strip"] = s.name
            else:
                notes.append("no audio: " + why)
        else:
            notes.append("no audio: this file was saved without frames (data only)")
    if markers:
        out["bar_markers"] = _markers(scene, data, frame_start)
    out["notes"] = notes
    return out


def linn_drive(target, data_path, channel, expression="var", index=-1, source="LINN_DATA"):
    """Make a property follow a channel through a driver. `var` is the channel's value.

    linn_drive("Cube", "scale", "kick", "1 + var * 0.5")                the cube swells on every kick
    linn_drive("Cube", "rotation_euler", "beat", "var * 1.5708", 2)     a quarter turn about Z per beat
    linn_drive(bpy.data.materials["Glow"].node_tree.nodes["Emission"].inputs["Strength"],
               "default_value", "energy", "2 + var * 30")               a light that follows the section
    target  an object name, or any Blender data (object, node socket, modifier, light ...)
    index   which component of a vector (0, 1, 2); -1 for all of them, or for a single value
    Returns the number of drivers made.
    """
    src = bpy.data.objects[source] if isinstance(source, str) else source
    if channel not in src.keys():
        raise KeyError("no channel %r on %s; it has: %s" % (channel, src.name, ", ".join(k for k in src.keys() if not k.startswith("linn_"))))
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


# ---- the add-on: File > Import > Linn visualizer export ---------------------------------------------------------

from bpy.props import BoolProperty, IntProperty, StringProperty   # noqa: E402
from bpy_extras.io_utils import ImportHelper                      # noqa: E402


class IMPORT_OT_linn(bpy.types.Operator, ImportHelper):
    """Bring an export of the Linn visualizer into the scene"""
    bl_idname = "import_anim.linn"
    bl_label = "Import Linn export"
    bl_options = {"REGISTER", "UNDO"}
    filename_ext = ".json"
    filter_glob: StringProperty(default="*.json", options={"HIDDEN"})
    frame_start: IntProperty(name="Start frame", default=1, description="The scene frame that shows the first frame of the export")
    set_scene: BoolProperty(name="Set frame rate and range", default=True)
    plane: BoolProperty(name="Frames on a plane", default=True)
    audio: BoolProperty(name="Audio in the sequencer", default=True)
    markers: BoolProperty(name="Marker on every bar", default=True)

    def execute(self, context):
        try:
            out = linn_import(self.filepath, frame_start=self.frame_start, set_scene=self.set_scene, plane=self.plane,
                              audio=self.audio, markers=self.markers, scene=context.scene)
        except Exception as e:
            self.report({"ERROR"}, str(e))
            return {"CANCELLED"}
        self.report({"INFO"}, "Linn: %d frames, %d channels on %s%s" % (
            out["frames"], len(out["channels"]), out["data_object"], "; " + "; ".join(out["notes"]) if out["notes"] else ""))
        return {"FINISHED"}


def _menu(self, context):
    self.layout.operator(IMPORT_OT_linn.bl_idname, text="Linn visualizer export (linn-data.json)")


def register():
    bpy.utils.register_class(IMPORT_OT_linn)
    bpy.types.TOPBAR_MT_file_import.append(_menu)


def unregister():
    bpy.types.TOPBAR_MT_file_import.remove(_menu)
    bpy.utils.unregister_class(IMPORT_OT_linn)


def _cli(argv):
    import argparse
    ap = argparse.ArgumentParser(prog="blender -b --python linn_blender.py --")
    ap.add_argument("folder")
    ap.add_argument("--save", help="write the scene to this .blend file")
    ap.add_argument("--name", default="LINN_DATA")
    ap.add_argument("--frame-start", type=int, default=1)
    ap.add_argument("--channels", nargs="*", help='names or patterns to keep, such as kick energy "band_*"')
    for flag in ("plane", "audio", "markers", "set-scene"):
        ap.add_argument("--no-" + flag, action="store_true")
    a = ap.parse_args(argv)
    out = linn_import(a.folder, name=a.name, frame_start=a.frame_start, set_scene=not a.no_set_scene,
                      plane=not a.no_plane, audio=not a.no_audio, markers=not a.no_markers, channels=a.channels or None)
    print("LINN " + json.dumps(out))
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
        print("Linn: File > Import > Linn visualizer export (linn-data.json)")
