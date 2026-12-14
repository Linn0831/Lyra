// linn_ae.jsx - bring an export of the Linn visualizer into After Effects.
//
// The player (logo-v6-live.html, key E, "PNG SEQUENCE + DATA") writes a folder with
//   linn-data.json   what the song does on every frame (kick, hat, energy, spectrum bands, beat, bar ...)
//   linn_000001.png  the picture, one PNG per frame, with or without a transparent background
//   linn-audio.wav   the same stretch of the song
// This script reads that folder and makes, in the open project:
//   a composition "LINN <song>" at the export's size, frame rate and length
//   the PNG sequence and the audio as layers in it
//   a null layer "LINN DATA" with one Slider Control per channel, one keyframe per frame
//   a composition marker on every bar
// Any property can then follow the song with a one-line expression:
//   s = thisComp.layer("LINN DATA").effect("kick")("Slider"); [100 + s * 0.3, 100 + s * 0.3]
//
// Three ways to run it (bridge/README.md has the steps):
//   1. through an MCP server for After Effects that can run a script, by your AI assistant:
//        $.global.LINN = { data: "C:/exports/song_linn_1080p30", quiet: true };
//        $.evalFile("C:/linn-logo/bridge/ae/linn_ae.jsx");
//        $.global.LINN_RESULT
//   2. File > Scripts > Run Script File..., then choose linn-data.json in the dialog
//   3. Windows command line, After Effects open:  afterfx -r C:\linn-logo\bridge\ae\linn_ae.jsx
//
// Options, all optional, in $.global.LINN before the script runs:
//   data      the export folder or its linn-data.json; without it the script asks
//   scale     sliders show 0-1 channels multiplied by this (default 100, so "kick" runs 0 to 100)
//   channels  names to keep, a * at the end matches the rest: ["kick", "energy", "band_*"]; default all
//   frames    false: leave the PNG sequence out      audio    false: leave the audio out
//   markers   false: no bar markers                  name     the composition's name
//   quiet     true: no message box at the end (the result is in $.global.LINN_RESULT)
//
// Written for the ExtendScript engine (ES3). It has not been run in After Effects by its author: it was checked
// against Adobe's scripting guide and against a stand-in for the object model. MIT licence, like the rest of the code.

var LINN_RESULT = (function () {
    var CFG = (typeof $ !== "undefined" && $.global && $.global.LINN) ? $.global.LINN : {};
    var RAW = { song_time: 1, beat: 1, bar: 1, lufs: 1 };       // channels that keep their own unit
    var undo = false;

    function fail(msg) { throw new Error(msg); }

    // ---- JSON, without eval: one regular expression per token ----
    function parseJSON(text) {
        var re = /\s*(?:[{}\[\],:]|"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+\-]?\d+)?|true|false|null)/g;
        var pos = 0, tok;
        function next() {
            re.lastIndex = pos;
            var m = re.exec(text), raw, c;
            if (!m || m.index !== pos) { fail("linn-data.json: unexpected text at character " + pos); }
            pos = m.index + m[0].length;
            raw = m[0].replace(/^\s+/, "");
            c = raw.charAt(0);
            if (c === '"') { tok = { t: "s", v: unescapeString(raw.substring(1, raw.length - 1)) }; }
            else if (c === "t" || c === "f" || c === "n") { tok = { t: "k", v: raw === "true" ? true : (raw === "false" ? false : null) }; }
            else if (raw.length === 1 && "{}[],:".indexOf(c) >= 0) { tok = { t: c }; }
            else { tok = { t: "n", v: parseFloat(raw) }; }
            return tok;
        }
        function value() {
            var out, key;
            if (tok.t === "{") {
                out = {};
                next();
                if (tok.t === "}") { return out; }
                while (true) {
                    if (tok.t !== "s") { fail("linn-data.json: a name was expected at character " + pos); }
                    key = tok.v;
                    if (next().t !== ":") { fail("linn-data.json: a colon was expected at character " + pos); }
                    next();
                    out[key] = value();
                    next();
                    if (tok.t === "}") { return out; }
                    if (tok.t !== ",") { fail("linn-data.json: a comma was expected at character " + pos); }
                    next();
                }
            }
            if (tok.t === "[") {
                out = [];
                next();
                if (tok.t === "]") { return out; }
                while (true) {
                    out[out.length] = value();
                    next();
                    if (tok.t === "]") { return out; }
                    if (tok.t !== ",") { fail("linn-data.json: a comma was expected at character " + pos); }
                    next();
                }
            }
            if (tok.t === "s" || tok.t === "n" || tok.t === "k") { return tok.v; }
            fail("linn-data.json: a value was expected at character " + pos);
        }
        next();
        var result = value();
        if (/\S/.test(text.substring(pos))) { fail("linn-data.json: text after the end"); }
        return result;
    }
    function unescapeString(s) {
        if (s.indexOf("\\") < 0) { return s; }
        return s.replace(/\\(u[0-9a-fA-F]{4}|.)/g, function (all, c) {
            if (c.length === 5) { return String.fromCharCode(parseInt(c.substring(1), 16)); }
            if (c === "n") { return "\n"; }
            if (c === "t") { return "\t"; }
            if (c === "r") { return "\r"; }
            if (c === "b") { return "\b"; }
            if (c === "f") { return "\f"; }
            return c;
        });
    }

    function wanted(name) {
        var list = CFG.channels, i, p;
        if (!list) { return true; }
        for (i = 0; i < list.length; i++) {
            p = String(list[i]);
            if (p === name) { return true; }
            if (p.charAt(p.length - 1) === "*" && name.substring(0, p.length - 1) === p.substring(0, p.length - 1)) { return true; }
        }
        return false;
    }
    function pad(n, digits) { var s = String(n); while (s.length < digits) { s = "0" + s; } return s; }

    try {
        // ---- find and read the data ----
        var file = null, probe;
        if (CFG.data) {
            probe = new Folder(String(CFG.data));
            if (probe.exists && !/\.json$/i.test(String(CFG.data))) { file = new File(probe.fsName + "/linn-data.json"); }
            else { file = new File(String(CFG.data)); }
        } else {
            file = File.openDialog("Choose linn-data.json in the export folder");
        }
        if (!file) { return "LINN: nothing chosen"; }
        if (!file.exists) { fail("no such file: " + file.fsName); }
        file.encoding = "UTF-8";
        if (!file.open("r")) { fail("cannot open " + file.fsName); }
        var text = file.read();
        file.close();
        var data = parseJSON(text);
        text = null;
        var meta = data.meta, chans = data.channels;
        if (!meta || meta.format !== "linn-data" || !chans) { fail("not a linn-data file: " + file.fsName); }
        var folder = file.parent.fsName, files = meta.files;
        var fps = Number(meta.fps), n = Number(meta.frames), scale = (CFG.scale === undefined || CFG.scale === null) ? 100 : Number(CFG.scale);
        var w = files && files.width ? Number(files.width) : 1920, h = files && files.height ? Number(files.height) : 1080;
        var title = meta.title ? String(meta.title) : "song";
        var notes = [];

        if (!app.project) { app.newProject(); }
        app.beginUndoGroup("Linn import");
        undo = true;

        // ---- the composition, in a project folder of its own ----
        var bin = app.project.items.addFolder("LINN " + title);
        var comp = app.project.items.addComp(CFG.name ? String(CFG.name) : "LINN " + title, w, h, 1, Math.max(n / fps, 1 / fps), fps);
        comp.parentFolder = bin;

        // ---- audio, then the frames above it ----
        var item, io, f, layer;
        if (CFG.audio !== false && files) {
            f = new File(folder + "/" + (files.audio ? files.audio : "linn-audio.wav"));
            if (f.exists) {
                item = app.project.importFile(new ImportOptions(f));
                item.parentFolder = bin;
                layer = comp.layers.add(item);
                layer.name = "LINN AUDIO";
            } else { notes[notes.length] = "no audio file in the folder"; }
        }
        if (CFG.frames !== false && files && files.frames) {
            var hashes = files.frames.match(/#+/), digits = hashes ? hashes[0].length : 6, first = files.first ? Number(files.first) : 1;
            f = new File(folder + "/" + files.frames.replace(/#+/, pad(first, digits)));
            if (f.exists) {
                io = new ImportOptions(f);
                io.sequence = true;
                io.forceAlphabetical = false;
                item = app.project.importFile(io);
                item.parentFolder = bin;
                item.mainSource.conformFrameRate = fps;
                try { if (item.mainSource.hasAlpha) { item.mainSource.alphaMode = AlphaMode.STRAIGHT; } } catch (e1) { notes[notes.length] = "alpha mode left as After Effects chose it"; }
                layer = comp.layers.add(item);
                layer.name = "LINN FRAMES";
            } else { notes[notes.length] = "the first frame is not in the folder: " + f.name; }
        } else if (!files) { notes[notes.length] = "this file was saved without frames (data only): no picture, no audio"; }

        // ---- the null that carries the data: one Slider Control per channel ----
        var nul = comp.layers.addNull(comp.duration);
        nul.name = "LINN DATA";
        var times = [], k, name, vals, out, fx, slider, count = 0, mul, key, last;
        for (k = 0; k < n; k++) { times[k] = k / fps; }
        for (name in chans) {
            if (!chans.hasOwnProperty(name) || !wanted(name)) { continue; }
            vals = chans[name];
            mul = RAW[name] ? 1 : scale;
            fx = nul.property("ADBE Effect Parade").addProperty("ADBE Slider Control");
            fx.name = name;
            slider = nul.property("ADBE Effect Parade").property(name).property("ADBE Slider Control-0001");
            if (name === "bar") {                               // a number that jumps: a held key where it changes
                last = null;
                for (k = 0; k < n && k < vals.length; k++) {
                    if (vals[k] !== last) {
                        slider.setValueAtTime(times[k], vals[k]);
                        key = slider.nearestKeyIndex(times[k]);
                        slider.setInterpolationTypeAtKey(key, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
                        last = vals[k];
                    }
                }
            } else {
                out = [];
                for (k = 0; k < n && k < vals.length; k++) { out[k] = vals[k] * mul; }
                slider.setValuesAtTimes(times.length === out.length ? times : times.slice(0, out.length), out);
            }
            count++;
        }

        // ---- a composition marker on every bar ----
        var bars = (data.events && data.events.bars) ? data.events.bars : [], marks = 0, frame;
        if (CFG.markers !== false && bars.length) {
            try {
                for (k = 0; k < bars.length; k++) {
                    frame = Math.min(n - 1, Math.max(0, Math.round(bars[k] * fps)));
                    comp.markerProperty.setValueAtTime(frame / fps, new MarkerValue(chans.bar ? "bar " + chans.bar[frame] : "bar"));
                    marks++;
                }
            } catch (e2) { notes[notes.length] = "no composition markers (this After Effects has none, or refused them)"; }
        }

        try { comp.openInViewer(); } catch (e3) { }
        app.endUndoGroup();
        undo = false;
        var msg = "LINN OK: composition \"" + comp.name + "\" " + w + "x" + h + ", " + fps + " fps, " + n + " frames; "
            + count + " channels on the layer \"LINN DATA\" (0-1 channels x " + scale + "; song_time, beat, bar and lufs as they are); "
            + marks + " bar markers" + (notes.length ? "; notes: " + notes.join("; ") : "");
        if (typeof $ !== "undefined" && $.global) { $.global.LINN_RESULT = msg; }
        if (!CFG.quiet) { alert(msg); }
        return msg;
    } catch (err) {
        if (undo) { try { app.endUndoGroup(); } catch (e4) { } }
        var bad = "LINN ERROR: " + (err && err.message ? err.message : String(err)) + (err && err.line ? " (line " + err.line + ")" : "");
        if (typeof $ !== "undefined" && $.global) { $.global.LINN_RESULT = bad; }
        if (!CFG.quiet) { alert(bad); }
        return bad;
    }
}());
LINN_RESULT;
