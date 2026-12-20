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
//   with the 3D layer on, its spectrum pillars and stars as 3D layers under a null "LYRA 3D", moved by expressions on the data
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
//   layer3d   false: no stars or pillars, even when the export has them (meta.layer3d: the 3D layer was on)
//   stars     how many of the 3D layer's stars to build, spread evenly (default 800 of 2400: each is a layer); 0 for none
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

        var rgb = function (hex) { var v = parseInt(String(hex).replace("#", "").substring(0, 6), 16); return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255]; };

        // ---- the 3D layer's stars and spectrum pillars (meta.layer3d), as 3D layers in the camera's space under a 3D null "LYRA 3D" at the
        //      floor's middle; expressions read "LYRA DATA"'s sliders and the null's "sens", so they follow the song as the page's do. Shy:
        //      the timeline's Shy switch hides them. Pillars are flat cards that keep facing the camera (turned about y only), lit by the
        //      page's light in their colour; stars are soft dots facing the camera, twinkling and swelling on the kick ----
        var L3 = meta.layer3d, l3 = null, l3p = 0, l3s = 0, l3of = 0;
        if (L3 && cams && CFG.layer3d !== false && (L3.pillars || L3.stars || L3.strings || L3.rings)) {
            try {
                var have = function (c) { return !!chans[c] && wanted(c); }, D0 = 'thisComp.layer("LYRA DATA").effect', per = scale ? 1 / scale : 1;
                var u3 = (CFG.unit === undefined || CFG.unit === null) ? 100 : Number(CFG.unit), nl, jj, side, tag, ang, L, t3, e3;
                var chan = function (c, raw) { return D0 + '("' + c + '")("Slider")' + (raw ? "" : "*" + per); };
                var under = function (L) { L.threeDLayer = true; L.shy = true; if (L.setParentWithJump) { L.setParentWithJump(l3); } else { L.parent = l3; } return L.property("ADBE Transform Group"); };
                l3 = comp.layers.addNull(comp.duration);
                l3.name = "LYRA 3D"; l3.threeDLayer = true;
                t3 = l3.property("ADBE Transform Group");
                t3.property("ADBE Anchor Point").setValue([0, 0, 0]); t3.property("ADBE Position").setValue([cx, cy, 0]);  // (the floor's middle; its children are placed from it)
                var P = L3.pillars, S3 = L3.stars, miss = [];
                if (P) {
                    var nb = Number(P.per_side), pw = Number(P.width) * u3, W3 = Math.max(2, Math.round(pw)), H3 = Math.max(2, Math.round(u3)), sx = 100 * pw / W3, sy = 100 * u3 / H3, src = null;
                    for (jj = 0; jj < nb; jj++) { if (!have("band_" + pad(jj + 1, 2))) { miss[miss.length] = "band_" + pad(jj + 1, 2); } }
                    if (!have("kick")) { miss[miss.length] = "kick"; }
                    if (!have("hat")) { miss[miss.length] = "hat"; }
                    if (miss.length) { notes[notes.length] = "no pillars: LYRA DATA lacks " + miss.slice(0, 4).join(", ") + " (import with those channels)"; }
                    else {
                        fx = l3.property("ADBE Effect Parade").addProperty("ADBE Slider Control");
                        fx.name = "sens";
                        l3.property("ADBE Effect Parade").property("sens").property("ADBE Slider Control-0001").setValue(Number(P.sens === undefined ? 1 : P.sens));
                        for (side = -1; side <= 1; side += 2) {
                            for (jj = 0; jj < nb; jj++) {
                                ang = side * (jj + 0.5) / nb * Math.PI; tag = (side < 0 ? "L" : "R") + pad(jj + 1, 2);
                                if (!src) { L = comp.layers.addSolid([1, 1, 1], "LYRA PILLAR", W3, H3, 1, comp.duration); src = L.source; try { src.parentFolder = bin; } catch (e9) { } }
                                else { L = comp.layers.add(src, comp.duration); }
                                L.name = "LYRA PILLAR " + tag;
                                tg = under(L);
                                tg.property("ADBE Anchor Point").setValue([W3 / 2, H3, 0]);                     // (it stands on its foot)
                                tg.property("ADBE Position").setValue([u3 * P.ring * Math.sin(ang), 0, -u3 * P.ring * Math.cos(ang)]);
                                var vv = 'b=' + chan("band_" + pad(jj + 1, 2)) + ';s=thisComp.layer("LYRA 3D").effect("sens")("Slider");v=Math.min(1.4,s*b);';
                                tg.property("ADBE Scale").expression = vv + "[" + sx + "," + sy + "*(0.04+2.2*v)," + sx + "]";
                                tg.property("ADBE Orientation").expression = 'c=thisComp.layer("LYRA CAMERA").toWorld([0,0,0]);p=parent.toWorld(position);lookAt(p,[c[0],p[1],c[2]])';
                                var col = rgb(P.colors[jj]);
                                e3 = L.property("ADBE Effect Parade").addProperty("ADBE Fill");
                                e3.property("ADBE Fill-0002").expression = vv + 'k=' + chan("kick") + ';h=' + chan("hat") + ';c=thisComp.layer("LYRA CAMERA").toWorld([0,0,0]);p=parent.toWorld(position);'
                                    + 'x=c[0]-p[0];z=p[2]-c[2];n=Math.sqrt(x*x+z*z)||1;l=0.3+0.7*Math.max(0,(0.4*x+0.5*z)/n/1.1045361);g=0.15+0.6*v*(0.45+0.55*Math.min(1,k+0.3*h));'
                                    + 'f=0.55*l+g;[' + col[0] + '*f,' + col[1] + '*f,' + col[2] + '*f,1]';
                                l3p++;
                            }
                        }
                        notes[notes.length] = "both sides of the pillars follow the bands of the two channels averaged (the page splits left and right); they are flat cards turned to the camera";
                    }
                }
                if (S3 && S3.points && S3.points.length) {
                    miss = [];
                    if (!have("song_time")) { miss[miss.length] = "song_time"; }
                    if (!have("kick")) { miss[miss.length] = "kick"; }
                    if (!have("cam_fov")) { miss[miss.length] = "cam_fov"; }
                    if (miss.length) { notes[notes.length] = "no stars: LYRA DATA lacks " + miss.join(", ") + " (import with those channels)"; }
                    else {
                        var all = S3.points.length, want = CFG.stars === undefined || CFG.stars === null || CFG.stars === true ? 800 : Number(CFG.stars), dots = [], DS = 64, pi, q, sd;
                        want = Math.max(0, Math.min(all, Math.round(want)));
                        var dot = function (hex, i) {                         // a soft dot, white in the middle, fading to nothing at its edge, in one colour
                            var dc = app.project.items.addComp("LYRA STAR " + (i + 1), DS, DS, 1, comp.duration, fps), sl, mk, sh, r = DS / 4, k = 0.5523 * DS / 4, m = DS / 2;
                            dc.parentFolder = bin;
                            sl = dc.layers.addSolid(rgb(hex), "dot", DS, DS, 1, comp.duration);
                            try { sl.source.parentFolder = bin; } catch (e10) { }
                            mk = sl.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
                            sh = new Shape();
                            sh.vertices = [[m, m - r], [m + r, m], [m, m + r], [m - r, m]];
                            sh.inTangents = [[-k, 0], [0, -k], [k, 0], [0, k]]; sh.outTangents = [[k, 0], [0, k], [-k, 0], [0, -k]]; sh.closed = true;
                            mk.property("ADBE Mask Shape").setValue(sh);
                            mk.property("ADBE Mask Feather").setValue([DS / 2, DS / 2]);   // (from the middle out to the comp's edge)
                            return dc;
                        };
                        var big = 100 * u3 * (140 / 1080) / DS;                // scale (%) of a dot DS wide for the page's soft dot at tan(fov/2) = 1
                        for (pi = 0; pi < want; pi++) {
                            q = S3.points[Math.floor(pi * all / want)]; sd = Number(q[4]);
                            if (!dots[q[3]]) { dots[q[3]] = dot(S3.palette[q[3]], q[3]); }
                            L = comp.layers.add(dots[q[3]], comp.duration);
                            L.name = "LYRA STAR " + (pi + 1);
                            tg = under(L);
                            tg.property("ADBE Anchor Point").setValue([DS / 2, DS / 2, 0]);
                            tg.property("ADBE Position").setValue([u3 * q[0], -u3 * q[1], -u3 * q[2]]);
                            L.autoOrient = AutoOrientType.CAMERA_OR_POINT_OF_INTEREST;
                            vv = 's=0.5+0.5*Math.sin(' + chan("song_time", true) + '*(0.7+2.3*' + sd + ')+40*' + sd + ');';
                            tg.property("ADBE Scale").expression = vv + 'z=' + big + '*Math.tan(' + chan("cam_fov", true) + '*Math.PI/360)*(0.55+0.6*s+0.9*' + chan("kick") + ');[z,z,z]';
                            tg.property("ADBE Opacity").expression = vv + '100*(0.3+0.7*s)';
                            l3s++;
                        }
                        l3of = all;
                        if (want < all) { notes[notes.length] = want + " of the " + all + " stars, spread evenly (set LYRA.stars to a number, up to " + all + ")"; }
                    }
                }
                // the spectrum as Vega's strings or as tilted rings (meta.layer3d.strings / rings, 83-gl3d-forms.js): each string a 3D shape layer in the
                // strings' plane whose path is worked out from the bands on each frame; the rings (which a flat shape layer cannot tilt and turn as
                // the page does) are rows of small soft lights whose places are worked out by expressions; the lights on them too
                var Q3 = L3.strings, R3 = L3.rings;
                if (Q3 || R3) {
                    var G3 = Q3 ? Q3.strings : R3.rings, gi, bj, cnt = 0, fdots = {}, nm3 = Q3 ? "strings" : "rings";
                    miss = [];
                    for (gi = 0; gi < G3.length; gi++) { for (bj = 0; bj < G3[gi].bands.length; bj++) { var bn = "band_" + pad(G3[gi].bands[bj], 2); if (!have(bn) && miss.join(",").indexOf(bn) < 0) { miss[miss.length] = bn; } } }
                    if (!have("song_time")) { miss[miss.length] = "song_time"; }
                    if (miss.length) { notes[notes.length] = "no " + nm3 + ": LYRA DATA lacks " + miss.slice(0, 4).join(", ") + " (import with those channels)"; }
                    else {
                        var F3 = Q3 || R3, FDS = 64;
                        if (!l3.property("ADBE Effect Parade").property("sens")) {
                            fx = l3.property("ADBE Effect Parade").addProperty("ADBE Slider Control"); fx.name = "sens";
                            l3.property("ADBE Effect Parade").property("sens").property("ADBE Slider Control-0001").setValue(Number(F3.sens === undefined ? 1 : F3.sens));
                        }
                        var lev = function (bands) { var parts = [], q; for (q = 0; q < bands.length; q++) { parts[parts.length] = chan("band_" + pad(bands[q], 2)); }
                            return 's=thisComp.layer("LYRA 3D").effect("sens")("Slider");e=Math.min(1.4,s*(' + parts.join("+") + ')/' + bands.length + ');'; };
                        var fdot = function (hex, star) {                    // a soft dot (or a little star) in one colour, DS wide, its middle DS/4 round
                            var key = hex + (star ? "*" : ""); if (fdots[key]) { return fdots[key]; }
                            var dc = app.project.items.addComp("LYRA LIGHT " + hex.replace("#", "") + (star ? " STAR" : ""), FDS, FDS, 1, comp.duration, fps), sl, mk, sh, r = FDS / 4, k = 0.5523 * FDS / 4, m = FDS / 2, vv3 = [], q;
                            dc.parentFolder = bin;
                            sl = dc.layers.addSolid(rgb(hex), "dot", FDS, FDS, 1, comp.duration);
                            try { sl.source.parentFolder = bin; } catch (e13) { }
                            mk = sl.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
                            sh = new Shape();
                            if (star) { for (q = 0; q < 10; q++) { vv3[q] = [m + (q % 2 ? 0.45 : 1) * r * Math.sin(q * Math.PI / 5), m - (q % 2 ? 0.45 : 1) * r * Math.cos(q * Math.PI / 5)]; } sh.vertices = vv3; }
                            else { sh.vertices = [[m, m - r], [m + r, m], [m, m + r], [m - r, m]]; sh.inTangents = [[-k, 0], [0, -k], [k, 0], [0, k]]; sh.outTangents = [[k, 0], [0, k], [-k, 0], [0, -k]]; }
                            sh.closed = true;
                            mk.property("ADBE Mask Shape").setValue(sh);
                            mk.property("ADBE Mask Feather").setValue(star ? [FDS / 16, FDS / 16] : [FDS / 4, FDS / 4]);
                            return fdots[key] = dc;
                        };
                        // a light: at a place (the camera's space: [x, y, z]) or a place worked out by an expression, size (its middle 0.46 size round, as the
                        // page's soft dot), shine; s0 + s1 * min(1, e) and a + b * min(1, e) when bands are given
                        var flight = function (name, hex, star, at, size, shine, bands, where) {
                            var Lf = comp.layers.add(fdot(hex, star), comp.duration), tf; Lf.name = name; tf = under(Lf);
                            tf.property("ADBE Anchor Point").setValue([FDS / 2, FDS / 2, 0]);
                            if (where) { tf.property("ADBE Position").expression = where; } else { tf.property("ADBE Position").setValue([u3 * at[0], -u3 * at[1], -u3 * at[2]]); }
                            Lf.autoOrient = AutoOrientType.CAMERA_OR_POINT_OF_INTEREST;
                            var big = 100 * u3 * 2 * 0.46 * 2 / FDS;            // (scale % for a middle as wide as 0.46 size: the dot's middle is FDS/2 of its FDS)
                            if (bands) {
                                tf.property("ADBE Scale").expression = lev(bands) + 'z=' + big + '*(' + size[0] + '+' + size[1] + '*Math.min(1,e));[z,z,z]';
                                tf.property("ADBE Opacity").expression = lev(bands) + '100*(' + shine[0] + '+' + shine[1] + '*Math.min(1,e))';
                            } else { tf.property("ADBE Scale").setValue([big * size, big * size, big * size]); tf.property("ADBE Opacity").setValue(100 * shine); }
                            cnt++; return Lf;
                        };
                        var lightCols = F3.lights && F3.lights.length ? F3.lights : [F3.glint], T0 = chan("song_time", true);
                        if (Q3) {
                            // the strings lie in one plane through Vega (plane.right, plane.down): each string a shape layer at Vega, turned as the plane
                            // (orientation x = -tilt: the layer's x along plane.right, its y along plane.down), its path in that plane
                            var PR = Q3.plane.right, PD = Q3.plane.down, VG = Q3.vega, inP = function (p) { var d = [p[0] - VG[0], p[1] - VG[1], p[2] - VG[2]];
                                return [d[0] * PR[0] + d[1] * PR[1] + d[2] * PR[2], d[0] * PD[0] + d[1] * PD[1] + d[2] * PD[2]]; };
                            var inPlane = function (Lp) { var tp = under(Lp); tp.property("ADBE Anchor Point").setValue([0, 0, 0]); tp.property("ADBE Position").setValue([u3 * VG[0], -u3 * VG[1], -u3 * VG[2]]);
                                tp.property("ADBE Orientation").setValue([-Q3.plane.tilt, 0, 0]); return tp; };
                            for (gi = 0; gi < Q3.strings.length; gi++) {
                                var S3g = Q3.strings[gi], Ls = comp.layers.addShape(), grp, pth, stk, jx, e3 = inP(S3g.to), sd3 = [S3g.side[0] * PR[0] + S3g.side[1] * PR[1] + S3g.side[2] * PR[2], S3g.side[0] * PD[0] + S3g.side[1] * PD[1] + S3g.side[2] * PD[2]];
                                Ls.name = "LYRA STRING " + (gi + 1); inPlane(Ls);
                                grp = Ls.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
                                pth = grp.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Group");
                                pth.property("ADBE Vector Shape").expression = lev(S3g.bands) + 't=' + T0 + ';q=' + Q3.amp + '*e*Math.cos(2*Math.PI*' + S3g.rate + '*t+' + S3g.phase + ');p=[];'
                                    + 'for(var i=0;i<=48;i++){w=q*Math.sin(Math.PI*' + S3g.harmonic + '*i/48);p.push([' + u3 + '*(' + e3[0] + '*i/48+' + sd3[0] + '*w),' + u3 + '*(' + e3[1] + '*i/48+' + sd3[1] + '*w)]);}createPath(p,[],[],false)';
                                stk = grp.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke");
                                stk.property("ADBE Vector Stroke Color").setValue(rgb(S3g.color));
                                stk.property("ADBE Vector Stroke Width").expression = lev(S3g.bands) + u3 + '*(0.035+0.03*e)';
                                stk.property("ADBE Vector Stroke Opacity").expression = lev(S3g.bands) + '100*(0.65+0.35*Math.min(1,e))';
                                for (jx = 1; jx < S3g.harmonic; jx++) {
                                    var fj = jx / S3g.harmonic;
                                    flight("LYRA LIGHT S" + (gi + 1) + "-" + jx, Q3.stars ? lightCols[(gi + jx) % lightCols.length] : Q3.glint, !!Q3.stars,
                                        [S3g.from[0] + (S3g.to[0] - S3g.from[0]) * fj, S3g.from[1] + (S3g.to[1] - S3g.from[1]) * fj, S3g.from[2] + (S3g.to[2] - S3g.from[2]) * fj],
                                        [Q3.stars ? 0.22 : 0.12, 0.08], [0.45, 0.55], S3g.bands);
                                }
                                flight("LYRA PEG " + (gi + 1), Q3.frame, false, S3g.to, 0.14, 0.95);
                            }
                            var Lb = comp.layers.addShape(), gb, pb, sb, bp = [], bq; Lb.name = "LYRA BRIDGE"; inPlane(Lb);
                            for (bq = 0; bq < Q3.bridge.length; bq++) { var lp = inP(Q3.bridge[bq]); bp[bp.length] = "[" + (u3 * lp[0]) + "," + (u3 * lp[1]) + "]"; }
                            gb = Lb.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
                            pb = gb.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Group");
                            pb.property("ADBE Vector Shape").expression = 'createPath([' + bp.join(",") + '],[],[],false)';
                            sb = gb.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke");
                            sb.property("ADBE Vector Stroke Color").setValue(rgb(Q3.frame)); sb.property("ADBE Vector Stroke Width").setValue(u3 * 0.06); sb.property("ADBE Vector Stroke Opacity").setValue(90);
                            var gw = rgb(Q3.glint), whiteHex = "#" + pad(Math.round(255 * (gw[0] + 1) / 2).toString(16), 2) + pad(Math.round(255 * (gw[1] + 1) / 2).toString(16), 2) + pad(Math.round(255 * (gw[2] + 1) / 2).toString(16), 2);
                            flight("LYRA VEGA", whiteHex.toUpperCase(), false, VG, 0.55, 1);
                            flight("LYRA VEGA 1", Q3.glint, false, [VG[0] - 0.9, VG[1] + 0.45, VG[2] - 0.2], 0.25, 0.9);
                            flight("LYRA VEGA 2", Q3.glint, false, [VG[0] + 0.85, VG[1] + 0.5, VG[2] + 0.1], 0.25, 0.9);
                            notes[notes.length] = "the spectrum as " + Q3.strings.length + " strings (shape layers \"LYRA STRING 1\" ...) falling from Vega to a bridge, in a plane leaning back " + Q3.plane.tilt + " degrees; the strings follow the bands of the two channels averaged, as the page's do";
                        } else {
                            var c3 = R3.center, w0 = R3.stars ? 0.07 : 0.03, w1 = R3.stars ? 0.06 : 0.035, ND = 64, ri, rk;
                            var ringAt = function (G, th) { // the page's g3RingPt as an expression: th an expression in radians
                                return 'a1=' + G.tilt_x + '*Math.PI/180;a2=' + G.tilt_z + '*Math.PI/180;p=' + G.turn + '*' + T0 + '*Math.PI/180;th=' + th + ';r=' + G.radius + ';'
                                    + 'x=r*Math.cos(th);z=r*Math.sin(th);y1=-z*Math.sin(a1);z1=z*Math.cos(a1);x2=x*Math.cos(a2)-y1*Math.sin(a2);y2=x*Math.sin(a2)+y1*Math.cos(a2);'
                                    + 'x3=x2*Math.cos(p)+z1*Math.sin(p);z3=-x2*Math.sin(p)+z1*Math.cos(p);[' + u3 + '*(x3+' + c3[0] + '),-' + u3 + '*(y2+' + c3[1] + '),-' + u3 + '*(z3+' + c3[2] + ')]';
                            };
                            for (ri = 0; ri < R3.rings.length; ri++) {
                                var G = R3.rings[ri];
                                for (rk = 0; rk < ND; rk++) { flight("LYRA RING " + (ri + 1) + "-" + pad(rk + 1, 2), G.color, false, null, [w0 * 1.6, w1 * 1.6], [0.55, 0.45], G.bands, ringAt(G, 2 * Math.PI * rk / ND)); }
                                for (rk = 0; rk < 3; rk++) {
                                    flight("LYRA LIGHT R" + (ri + 1) + "-" + (rk + 1), R3.stars ? lightCols[(ri + rk) % lightCols.length] : R3.glint, !!R3.stars, null, [R3.stars ? 0.3 : 0.14, 0.1], [0.6, 0.4], G.bands,
                                        ringAt(G, (2 * Math.PI * (rk / 3 + 0.13 * ri)) + '+' + G.run + '*' + T0));
                                }
                            }
                            notes[notes.length] = "the spectrum as " + R3.rings.length + " rings, each a ring of " + ND + " small lights (\"LYRA RING 1-01\" ...) turning as the page's" + (R3.ticks ? ", without the outer ring's degree marks" : "") + "; they follow the bands of the two channels averaged, as the page's do";
                        }
                        notes[notes.length - 1] += " (" + cnt + " lights)";
                    }
                }
                try { comp.hideShyLayers = true; } catch (e11) { }
                if (files && files.layers !== "logo" && (l3p || l3s)) { notes[notes.length] = "the frames have the page's own stars and pillars drawn in them too: export the logo only, or hide one of the two"; }
            } catch (e12) { notes[notes.length] = "no stars or pillars: " + (e12 && e12.message ? e12.message : String(e12)); }
        } else if (L3 && !cams && CFG.layer3d !== false) { notes[notes.length] = "no stars or pillars: they need the camera"; }

        // ---- the words: each lyric row and each text of the text layer as a text layer of its own, at the place and size the page draws
        //      it (meta.words, in the frames' pixels), coming in and going out as the page has them, under a null "LYRA WORDS" ----
        var ev = data.events || {}, lyr = ev.lyrics || [], txs = ev.texts || [], wd = meta.words, made = 0, wnul = null, plain = [];
        var wantWords = CFG.words === true || (CFG.words !== false && files && files.words === "apart");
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
            + marks + " bar markers" + (cams ? "; the camera \"LYRA CAMERA\"" : "") + (l3p || l3s ? "; " + l3p + " pillars and " + l3s + " stars under \"LYRA 3D\" (shy)" : "") + (made ? "; " + made + " text layers under \"LYRA WORDS\"" : "") + (notes.length ? "; notes: " + notes.join("; ") : "");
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
