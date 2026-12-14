# lyra_resolve.py - bring an export of the Lyra visualizer into DaVinci Resolve.
#
# The player (lyra.html, key E, "PNG SEQUENCE + DATA") writes a folder with
#   lyra-data.json   what the song does on every frame (and where its bars and beats are)
#   lyra_000001.png  the picture, one PNG per frame, with or without a transparent background
#   lyra-audio.wav   the same stretch of the song
# This file reads that folder and makes, in the open project:
#   a bin "LYRA <song>" with the PNG sequence (as one clip) and the audio
#   a timeline "LYRA <song>" with the two on it
#   a timeline marker on every bar
# With markers_only=True it only puts the bar markers on the timeline that is open.
#
# Three ways to run it (bridge/README.md has the steps):
#   1. through an MCP server for Resolve that can run Python, by your AI assistant:
#        import runpy; lyra = runpy.run_path(r"<repo>/bridge/resolve/lyra_resolve.py")
#        print(lyra["lyra_resolve"](r"<export folder>", resolve=resolve))
#   2. inside Resolve: copy this file to the Scripts/Utility folder, then Workspace > Scripts > lyra_resolve
#      (it asks for the export folder; or set the environment variable LYRA_EXPORT before Resolve starts)
#   3. from a terminal, Resolve open:  python lyra_resolve.py <export folder>
#      (needs Resolve's scripting module on the Python path, see Resolve's Help > Documentation > Developer)
#
# Scripting from outside the application needs DaVinci Resolve Studio; see bridge/README.md for what the free
# edition allows. This file has not been run in Resolve by its author: it was checked against Blackmagic's scripting
# README and against a stand-in for the API. MIT licence, like the rest of the code in this repository.

import json
import os
import sys

DATA_FILE = "lyra-data.json"


def lyra_read(path):
    """Read an export. `path` is the folder or its lyra-data.json. Returns (data, folder)."""
    path = os.path.abspath(os.path.expanduser(path))
    if os.path.isdir(path):
        path = os.path.join(path, DATA_FILE)
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    meta = data.get("meta") or {}
    if meta.get("format") != "lyra-data" or "channels" not in data:
        raise ValueError("not a lyra-data file: " + path)
    return data, os.path.dirname(path)


def _resolve(given=None):
    """The Resolve object: the one given, the one Resolve hands its own scripts, or the outside module."""
    if given is not None:
        return given
    g = globals()
    main = sys.modules.get("__main__")
    for scope in (g, getattr(main, "__dict__", {})):
        if scope.get("resolve") is not None:
            return scope["resolve"]
        if scope.get("bmd") is not None:
            try:
                r = scope["bmd"].scriptapp("Resolve")
                if r is not None:
                    return r
            except Exception:
                pass
    try:
        import DaVinciResolveScript as dvr                      # needs Resolve's Modules folder on the Python path
        r = dvr.scriptapp("Resolve")
        if r is not None:
            return r
    except ImportError:
        pass
    raise RuntimeError("cannot reach DaVinci Resolve: open it first; from outside the application this needs "
                       "Resolve Studio with Preferences > System > General > External scripting using = Local")


def _free_name(project, name):
    """A timeline name that is not taken yet."""
    taken = set()
    for i in range(1, int(project.GetTimelineCount() or 0) + 1):
        t = project.GetTimelineByIndex(i)
        if t is not None:
            taken.add(t.GetName())
    if name not in taken:
        return name
    k = 2
    while "%s %d" % (name, k) in taken:
        k += 1
    return "%s %d" % (name, k)


def _bar_marks(data):
    """[(frame from 0, bar number or None)] for every bar in the export."""
    meta = data["meta"]
    fps, n, barch = float(meta["fps"]), int(meta["frames"]), data["channels"].get("bar")
    out = []
    for t in (data.get("events") or {}).get("bars") or []:
        k = min(n - 1, max(0, int(round(t * fps))))
        out.append((k, int(barch[k]) if barch else None))
    return out


def lyra_resolve(path, resolve=None, timeline_name=None, markers=True, audio=True, set_project=True,
                 marker_color="Blue", markers_only=False):
    """Bring an export into the open Resolve project. Returns a dict that says what was made.

    path           the export folder, or its lyra-data.json
    resolve        the Resolve object, when the caller already has it (an MCP server's code tool does)
    timeline_name  default "LYRA <song title>"; a number is added if the name is taken
    markers        a timeline marker on every bar
    audio          put lyra-audio.wav on the timeline
    set_project    in a project with no timeline yet, set the timeline frame rate and size to the export's
    marker_color   Blue, Cyan, Green, Yellow, Red, Pink, Purple, Fuchsia, Rose, Lavender, Sky, Mint, Lemon, Sand, Cocoa, Cream
    markers_only   import nothing; put the bar markers on the timeline that is open (they start at its first frame)
    """
    data, folder = lyra_read(path)
    meta, files, notes = data["meta"], data["meta"].get("files"), []
    fps, n = float(meta["fps"]), int(meta["frames"])
    title = str(meta.get("title") or "song")
    res = _resolve(resolve)
    project = res.GetProjectManager().GetCurrentProject()
    if project is None:
        raise RuntimeError("no project is open in Resolve")
    out = {"frames": n, "fps": fps, "title": title, "folder": folder}

    if markers_only:
        tl = project.GetCurrentTimeline()
        if tl is None:
            raise RuntimeError("no timeline is open: open one, or run without markers_only")
    else:
        if not files or not files.get("frames"):
            raise ValueError("this file was saved without frames (data only): use markers_only=True to put its bar "
                             "markers on the open timeline")
        if set_project and int(project.GetTimelineCount() or 0) == 0:
            done = [project.SetSetting("timelineFrameRate", "%g" % fps),
                    project.SetSetting("timelinePlaybackFrameRate", "%g" % fps),
                    project.SetSetting("timelineResolutionWidth", str(int(files.get("width", 1920)))),
                    project.SetSetting("timelineResolutionHeight", str(int(files.get("height", 1080))))]
            out["project_set"] = all(bool(x) for x in done)
            if not out["project_set"]:
                notes.append("Resolve refused a project setting: check the frame rate and size in Project Settings")
        else:
            have = project.GetSetting("timelineFrameRate")
            try:
                if abs(float(have) - fps) > 0.01:
                    notes.append("the project runs at %s fps and the export at %g: the picture and the markers will "
                                 "drift; export at the project's rate, or use a new project" % (have, fps))
            except (TypeError, ValueError):
                pass
        pool = project.GetMediaPool()
        bin_ = pool.AddSubFolder(pool.GetRootFolder(), "LYRA " + title)
        if bin_ is not None:
            pool.SetCurrentFolder(bin_)
        pattern = files["frames"]                                  # lyra_######.png
        digits = pattern.count("#")
        first, count = int(files.get("first", 1)), int(files.get("count", n))
        seq_path = os.path.join(folder, pattern.replace("#" * digits, "%%0%dd" % digits))
        got = pool.ImportMedia([{"FilePath": seq_path, "StartIndex": first, "EndIndex": first + count - 1}]) or []
        if not got:
            raise RuntimeError("Resolve did not import the PNG sequence: " + seq_path)
        seq = got[0]
        if files.get("background") == "transparent":
            try:
                if not seq.SetClipProperty("Alpha mode", "Straight"):
                    notes.append("alpha mode left as Resolve chose it (Clip Attributes > Alpha Mode to change it)")
            except Exception:
                notes.append("alpha mode left as Resolve chose it (Clip Attributes > Alpha Mode to change it)")
        wav = None
        if audio:
            wav_path = os.path.join(folder, files.get("audio") or "lyra-audio.wav")
            if os.path.isfile(wav_path):
                got = pool.ImportMedia([wav_path]) or []
                wav = got[0] if got else None
            if wav is None:
                notes.append("no audio: the file is missing or Resolve did not import it")
        tl = pool.CreateEmptyTimeline(_free_name(project, timeline_name or "LYRA " + title))
        if tl is None:
            raise RuntimeError("Resolve did not make the timeline")
        project.SetCurrentTimeline(tl)
        start = int(tl.GetStartFrame())
        placed = pool.AppendToTimeline([{"mediaPoolItem": seq, "startFrame": 0, "endFrame": count - 1,
                                         "mediaType": 1, "trackIndex": 1, "recordFrame": start}])
        if not placed:
            placed = pool.AppendToTimeline([seq])
        if not placed:
            notes.append("the picture is in the bin but Resolve did not put it on the timeline")
        if wav is not None:
            placed = pool.AppendToTimeline([{"mediaPoolItem": wav, "startFrame": 0, "endFrame": count - 1,
                                             "mediaType": 2, "trackIndex": 1, "recordFrame": start}])
            if not placed:
                notes.append("the audio is in the bin but Resolve did not put it on the timeline: drag it to the start")
        out["bin"] = "LYRA " + title
        out["frame_size"] = [files.get("width"), files.get("height")]

    out["timeline"] = tl.GetName()
    if markers:
        made = 0
        for k, bar in _bar_marks(data):
            if tl.AddMarker(k, marker_color, "bar %d" % bar if bar is not None else "bar", "", 1, "lyra"):
                made += 1
        out["bar_markers"] = made
    out["notes"] = notes
    return out


def _ask_folder():
    """The export folder when nobody passed one: LYRA_EXPORT, then Resolve's own folder dialog."""
    if os.environ.get("LYRA_EXPORT"):
        return os.environ["LYRA_EXPORT"]
    main = sys.modules.get("__main__")
    fusion = globals().get("fusion") or getattr(main, "fusion", None)
    if fusion is not None:
        try:
            return fusion.RequestDir()
        except Exception:
            pass
    return None


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    target = args[0] if args else _ask_folder()
    if not target:
        print("LYRA: no export folder given (pass it as the first argument, or set LYRA_EXPORT)")
    else:
        try:
            print("LYRA " + json.dumps(lyra_resolve(target, markers_only="--markers-only" in sys.argv)))
        except Exception as e:                                     # shown in Resolve's console
            print("LYRA ERROR: %s" % e)
