// lyra_ae.jsx - bring an export of the Lyra visualizer into After Effects.
//
// The player (lyra.html, key E, "PNG SEQUENCE + DATA") writes a folder with
//   lyra-data.json   what the song does on every frame (kick, hat, energy, spectrum bands, beat, bar ...)
//   lyra_000001.png  the picture, one PNG per frame, with or without a transparent background
//   lyra-audio.wav   the same stretch of the song
// This script reads that folder and makes, in the open project:
//   a composition "LYRA <song>" at the export's size, frame rate and length
//   the PNG sequence and the audio as layers in it
//   a null layer "LYRA DATA" with one Slider Control per channel, one keyframe per frame
//   a composition marker on every bar
//   a camera "LYRA CAMERA" when the export has the 3D layer's camera (cam_x ... cam_fov): the same moves, a key a frame
// Any property can then follow the song with a one-line expression:
//   s = thisComp.layer("LYRA DATA").effect("kick")("Slider"); [100 + s * 0.3, 100 + s * 0.3]
//
// Three ways to run it (bridge/README.md has the steps):
//   1. through an MCP server for After Effects that can run a script, by your AI assistant:
//        $.global.LYRA = { data: "C:/exports/song_lyra_1080p30", quiet: true };
//        $.evalFile("C:/Lyra/bridge/ae/lyra_ae.jsx");
//        $.global.LYRA_RESULT
//   2. File > Scripts > Run Script File..., then choose lyra-data.json in the dialog
//   3. Windows command line, After Effects open:  afterfx -r C:\Lyra\bridge\ae\lyra_ae.jsx
//
// Options, all optional, in $.global.LYRA before the script runs:
//   data      the export folder or its lyra-data.json; without it the script asks
//   scale     sliders show 0-1 channels multiplied by this (default 100, so "kick" runs 0 to 100)
//   channels  names to keep, a * at the end matches the rest: ["kick", "energy", "band_*"]; default all
//   frames    false: leave the PNG sequence out      audio    false: leave the audio out
//   markers   false: no bar markers                  name     the composition's name
//   quiet     true: no message box at the end (the result is in $.global.LYRA_RESULT)
//   camera    false: no camera, even when the export has one
//   unit      pixels for one unit of the player's 3D space (default 100); its floor's middle is the composition's middle
//   words     the lyrics and the text layer as text layers of their own (editable), where the page draws them, under a null
//             "LYRA WORDS": true always, false never; by default only when the frames were exported without them (words: apart)
//   font      the PostScript name of the font for those text layers ("NotoSansSC-Regular"); default: After Effects' own
//
// Written for the ExtendScript engine (ES3). It has not been run in After Effects by its author: it was checked
// against Adobe's scripting guide and against a stand-in for the object model. MIT licence, like the rest of the code.

var LYRA_RESULT = (function () {
    var CFG = (typeof $ !== "undefined" && $.global && $.global.LYRA) ? $.global.LYRA : {};
    var RAW = { song_time: 1, beat: 1, bar: 1, lufs: 1, cam_x: 1, cam_y: 1, cam_z: 1, cam_aim_x: 1, cam_aim_y: 1, cam_aim_z: 1, cam_fov: 1 }; // channels that keep their own unit
    var undo = false;

    function fail(msg) { throw new Error(msg); }

    // ---- JSON, without eval: one regular expression per token ----
    function parseJSON(text) {
        var re = /\s*(?:[{}\[\],:]|"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+\-]?\d+)?|true|false|null)/g;
        var pos = 0, tok;
        function next() {
            re.lastIndex = pos;
            var m = re.exec(text), raw, c;
            if (!m || m.index !== pos) { fail("lyra-data.json: unexpected text at character " + pos); }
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
                    if (tok.t !== "s") { fail("lyra-data.json: a name was expected at character " + pos); }
                    key = tok.v;
                    if (next().t !== ":") { fail("lyra-data.json: a colon was expected at character " + pos); }
                    next();
                    out[key] = value();
                    next();
                    if (tok.t === "}") { return out; }
                    if (tok.t !== ",") { fail("lyra-data.json: a comma was expected at character " + pos); }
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
                    if (tok.t !== ",") { fail("lyra-data.json: a comma was expected at character " + pos); }
                    next();
                }
            }
            if (tok.t === "s" || tok.t === "n" || tok.t === "k") { return tok.v; }
            fail("lyra-data.json: a value was expected at character " + pos);
        }
        next();
        var result = value();
        if (/\S/.test(text.substring(pos))) { fail("lyra-data.json: text after the end"); }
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
            if (probe.exists && !/\.json$/i.test(String(CFG.data))) { file = new File(probe.fsName + "/lyra-data.json"); }
            else { file = new File(String(CFG.data)); }
        } else {
            file = File.openDialog("Choose lyra-data.json in the export folder");
        }
        if (!file) { return "LYRA: nothing chosen"; }
        if (!file.exists) { fail("no such file: " + file.fsName); }
        file.encoding = "UTF-8";
        if (!file.open("r")) { fail("cannot open " + file.fsName); }
        var text = file.read();
        file.close();
        var data = parseJSON(text);
        text = null;
        var meta = data.meta, chans = data.channels;
        if (!meta || meta.format !== "lyra-data" || !chans) { fail("not a lyra-data file: " + file.fsName); }
        var folder = file.parent.fsName, files = meta.files;
        var fps = Number(meta.fps), n = Number(meta.frames), scale = (CFG.scale === undefined || CFG.scale === null) ? 100 : Number(CFG.scale);
        var w = files && files.width ? Number(files.width) : 1920, h = files && files.height ? Number(files.height) : 1080;
        var title = meta.title ? String(meta.title) : "song";
        var notes = [];

        if (!app.project) { app.newProject(); }
        app.beginUndoGroup("Lyra import");
        undo = true;

        // ---- the composition, in a project folder of its own ----
        var bin = app.project.items.addFolder("LYRA " + title);
        var comp = app.project.items.addComp(CFG.name ? String(CFG.name) : "LYRA " + title, w, h, 1, Math.max(n / fps, 1 / fps), fps);
        comp.parentFolder = bin;

        // ---- audio, then the frames above it ----
        var item, io, f, layer;
        if (CFG.audio !== false && files) {
            f = new File(folder + "/" + (files.audio ? files.audio : "lyra-audio.wav"));
            if (f.exists) {
                item = app.project.importFile(new ImportOptions(f));
                item.parentFolder = bin;
                layer = comp.layers.add(item);
                layer.name = "LYRA AUDIO";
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
                layer.name = "LYRA FRAMES";
            } else { notes[notes.length] = "the first frame is not in the folder: " + f.name; }
        } else if (!files) { notes[notes.length] = "this file was saved without frames (data only): no picture, no audio"; }

        // ---- the null that carries the data: one Slider Control per channel ----
        var nul = comp.layers.addNull(comp.duration);
        nul.name = "LYRA DATA";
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

        // ---- the 3D layer's camera: the player's y up, z towards the viewer becomes x right, y down, z away (a half turn about x);
        //      a two-node camera at cam_x/y/z with its point of interest at cam_aim_x/y/z; Zoom from the vertical field of view ----
        var cams = null, camKeys = ["cam_x", "cam_y", "cam_z", "cam_aim_x", "cam_aim_y", "cam_aim_z", "cam_fov"], hasCam = true;
        for (k = 0; k < camKeys.length; k++) { if (!chans[camKeys[k]]) { hasCam = false; } }
        if (hasCam && CFG.camera !== false) {
            var u = (CFG.unit === undefined || CFG.unit === null) ? 100 : Number(CFG.unit), cx = w / 2, cy = h / 2;
            var pos = [], poi = [], zoom = [], m = Math.min(n, chans.cam_x.length), half;
            for (k = 0; k < m; k++) {
                pos[k] = [cx + u * chans.cam_x[k], cy - u * chans.cam_y[k], -u * chans.cam_z[k]];
                poi[k] = [cx + u * chans.cam_aim_x[k], cy - u * chans.cam_aim_y[k], -u * chans.cam_aim_z[k]];
                half = Math.max(0.5, Math.min(89.5, Number(chans.cam_fov[k]) / 2)) * Math.PI / 180;
                zoom[k] = (h / 2) / Math.tan(half);
            }
            try {
                cams = comp.layers.addCamera("LYRA CAMERA", [cx, cy]);
                var tg = cams.property("ADBE Transform Group"), ts = times.length === m ? times : times.slice(0, m);
                tg.property("ADBE Anchor Point").setValuesAtTimes(ts, poi);          // (a camera's anchor point is its point of interest)
                tg.property("ADBE Position").setValuesAtTimes(ts, pos);
                cams.property("ADBE Camera Options Group").property("ADBE Camera Zoom").setValuesAtTimes(ts, zoom);
            } catch (e5) { cams = null; notes[notes.length] = "no camera: " + (e5 && e5.message ? e5.message : String(e5)); }
            if (cams) {
                var cm = meta.camera || {}, fit = cm.model;
                if (cm.aspect && Math.abs(w / h - Number(cm.aspect)) > 0.01) { notes[notes.length] = "the composition is " + w + "x" + h + ", the player's view was " + cm.aspect + " wide to 1 high"; }
                if (fit) { notes[notes.length] = "the model " + fit.name + " was on the 3D layer: bring it in yourself and stand it on the composition's middle (x " + cx + ", y " + cy + ", z 0), its box about " + Math.round(u * Number(fit.across)) + " pixels from corner to corner"; }
            }
        }

        // ---- the words: each lyric row and each text of the text layer as a text layer of its own, at the place and size the page draws
        //      it (meta.words, in the frames' pixels), coming in and going out as the page has them, under a null "LYRA WORDS" ----
        var ev = data.events || {}, lyr = ev.lyrics || [], txs = ev.texts || [], wd = meta.words, made = 0, wnul = null, plain = [];
        var wantWords = CFG.words === true || (CFG.words !== false && files && files.words === "apart");
        var rgb = function (hex) { var v = parseInt(String(hex).replace("#", "").substring(0, 6), 16); return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255]; };
        var keys = function (prop, ts, vs) { var a = [], b = [], i; for (i = 0; i < ts.length; i++) { if (!a.length || ts[i] > a[a.length - 1] + 1e-4) { a[a.length] = ts[i]; b[b.length] = vs[i]; } } if (a.length > 1) { prop.setValuesAtTimes(a, b); } else { prop.setValue(b[0]); } };
        var word = function (name, str, o) { // o: x, y (baseline), size, color, align, t0, t1 (the layer's time), fades [t, opacity] pairs, moves [t, y] pairs ...
            var L = comp.layers.addText(str), sp = L.property("ADBE Text Properties").property("ADBE Text Document"), td = sp.value, j, ta = [], va = [];
            if (CFG.font) { td.font = String(CFG.font); }
            td.fontSize = o.size; td.applyFill = !o.outline; if (!o.outline) { td.fillColor = rgb(o.color); }
            if (o.edge) { td.applyStroke = true; td.strokeColor = rgb(o.edge); td.strokeWidth = o.edgeWidth; td.strokeOverFill = false; }
            else if (o.outline) { td.applyStroke = true; td.strokeColor = rgb(o.color); td.strokeWidth = o.outline; }
            else { td.applyStroke = false; }
            td.justification = o.align === "left" ? ParagraphJustification.LEFT_JUSTIFY : o.align === "right" ? ParagraphJustification.RIGHT_JUSTIFY : ParagraphJustification.CENTER_JUSTIFY;
            if (o.tracking) { td.tracking = o.tracking; }
            if (o.leading) { td.autoLeading = false; td.leading = o.leading; }
            sp.setValue(td);
            L.name = name;
            L.inPoint = o.t0; L.outPoint = Math.min(comp.duration, o.t1);
            var tg = L.property("ADBE Transform Group");
            for (j = 0; j < o.fades.length; j++) { ta[j] = o.fades[j][0]; va[j] = o.fades[j][1]; }
            keys(tg.property("ADBE Opacity"), ta, va);
            ta = []; va = []; for (j = 0; j < o.moves.length; j++) { ta[j] = o.moves[j][0]; va[j] = [o.x, o.moves[j][1]]; }
            keys(tg.property("ADBE Position"), ta.length ? ta : [o.t0], va.length ? va : [[o.x, o.y]]);
            if (L.setParentWithJump) { L.setParentWithJump(wnul); } else { L.parent = wnul; }
            made++;
            return L;
        };
        if (wantWords && wd && (lyr.length || txs.length)) {
            try {
                wnul = comp.layers.addNull(comp.duration);
                wnul.name = "LYRA WORDS";
                var wtg = wnul.property("ADBE Transform Group");
                wtg.property("ADBE Anchor Point").setValue([0, 0]); wtg.property("ADBE Position").setValue([0, 0]); // (so the words keep the frames' pixels)
                var ly = wd.lyrics, R = ly.rise || 0.22, row, li, ri, t0, t1, end, yb, sz, al;
                for (li = 0; li < lyr.length && ly; li++) {             // [start, end, row 0, row 1 ...]: the next line's start ends it; it then leaves upwards
                    t0 = lyr[li][0]; t1 = lyr[li][1]; end = t1 + R;
                    for (ri = 2; ri < lyr[li].length; ri++) {
                        row = String(lyr[li][ri]); if (!row) { continue; }
                        sz = ri === 2 ? ly.size : ly.rows_size; al = ri === 2 ? 100 : Math.round(100 * (ly.rows_alpha || 0.85));
                        yb = ri === 2 ? ly.y : ly.rows_y + (ri - 3) * ly.rows_gap;
                        word("LYRIC " + (li + 1) + (ri === 2 ? "" : "." + (ri - 2)), row, { x: ly.x, y: yb, size: sz, color: ri === 2 ? ly.color : ly.rows_color, align: "center",
                            edge: ly.edge, edgeWidth: ri === 2 ? ly.edge_width : (ly.rows_edge_width || ly.edge_width), t0: t0, t1: end,
                            fades: [[t0, 0], [t0 + R, al], [t1, al], [end, 0]], moves: [[t0, yb + 0.3 * ly.size], [t0 + R, yb], [t1, yb], [end, yb - 0.35 * ly.size]] });
                    }
                }
                var tx, fr, dur, fin, lift, tl;
                for (li = 0; li < txs.length; li++) {                  // [start, end, text, { ..., frame: { x, y: the middle of each line, size, line_gap, align, color, style, anim } }]
                    tx = txs[li]; fr = tx[3] && tx[3].frame; if (!fr) { continue; }
                    t0 = tx[0]; t1 = tx[1]; dur = t1 - t0; fin = Math.min(0.6, dur / 4);
                    yb = fr.y[0] + 0.35 * fr.size;                      // (the page sets each line by its middle; a baseline is about 0.35 of the size below it)
                    lift = fr.anim === "rise" ? 0.6 * fr.size : 0;
                    tl = word("TEXT " + (li + 1), String(tx[2]).replace(/\n/g, "\r"), { x: fr.x, y: yb, size: fr.size, color: fr.color, align: fr.align, leading: fr.line_gap,
                        outline: fr.style === "outline" ? Math.max(2, fr.size * 0.05) : 0, tracking: fr.tracking ? Math.round(fr.tracking * 1000) : 0, t0: t0, t1: t1,
                        fades: [[t0, 0], [t0 + (fr.anim === "type" || fr.anim === "scramble" ? fin / 2 : fin), 100], [t1 - fin, 100], [t1, 0]],
                        moves: lift ? [[t0, yb + lift], [t0 + fin, yb]] : [] });
                    if (fr.anim === "type" || fr.anim === "scramble") {  // the letters come in one by one: an animator at opacity 0 whose range opens
                        try {
                            var an = tl.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator");
                            an.property("ADBE Text Animator Properties").addProperty("ADBE Text Opacity").setValue(0);
                            an.property("ADBE Text Selectors").addProperty("ADBE Text Selector").property("ADBE Text Percent Start").setValuesAtTimes([t0, t0 + Math.min(1.6, dur * 0.4)], [0, 100]);
                            if (fr.anim === "scramble") { plain[plain.length] = "TEXT " + (li + 1); }
                        } catch (e7) { plain[plain.length] = "TEXT " + (li + 1); }
                    }
                    if (fr.style === "glow") { try { tl.property("ADBE Effect Parade").addProperty("ADBE Glo2"); } catch (e8) { notes[notes.length] = "TEXT " + (li + 1) + " has no glow"; } }
                }
                if (plain.length) { notes[notes.length] = plain.join(", ") + " type in letter by letter (the page also scrambles them)"; }
                if (!CFG.font && made) { notes[notes.length] = "the text layers use After Effects' font: set LYRA.font to a PostScript name to choose one"; }
                if (files && files.words !== "apart" && made) { notes[notes.length] = "the frames have the words drawn in them too: hide LYRA FRAMES' words or the text layers"; }
            } catch (e6) { notes[notes.length] = "no text layers: " + (e6 && e6.message ? e6.message : String(e6)); }
        } else if (files && files.words === "apart" && (lyr.length || txs.length) && CFG.words === false) { notes[notes.length] = "the frames have no words and words is false: no lyrics or texts"; }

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
        var msg = "LYRA OK: composition \"" + comp.name + "\" " + w + "x" + h + ", " + fps + " fps, " + n + " frames; "
            + count + " channels on the layer \"LYRA DATA\" (0-1 channels x " + scale + "; song_time, beat, bar, lufs and the camera as they are); "
            + marks + " bar markers" + (cams ? "; the camera \"LYRA CAMERA\"" : "") + (made ? "; " + made + " text layers under \"LYRA WORDS\"" : "") + (notes.length ? "; notes: " + notes.join("; ") : "");
        if (typeof $ !== "undefined" && $.global) { $.global.LYRA_RESULT = msg; }
        if (!CFG.quiet) { alert(msg); }
        return msg;
    } catch (err) {
        if (undo) { try { app.endUndoGroup(); } catch (e4) { } }
        var bad = "LYRA ERROR: " + (err && err.message ? err.message : String(err)) + (err && err.line ? " (line " + err.line + ")" : "");
        if (typeof $ !== "undefined" && $.global) { $.global.LYRA_RESULT = bad; }
        if (!CFG.quiet) { alert(bad); }
        return bad;
    }
}());
LYRA_RESULT;
