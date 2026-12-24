// What this page changes in the player, as edits to its text: [file, what stands there, what goes in its place]. Each must be found exactly
// once, so a change in the player that touches one of these places stops the build instead of passing unseen.
// FIT changes nothing in a 16:9 window: there every number below is the player's own.
export const FIT = [ // the sound's parts keep to the window's edges in a window that is not 16:9, the horizon to where the drawn sky has it
  ['74-look.js', 'const ym = H / 2, len = 560, step = 8;', 'const ym = H / 2, len = FIT.wave, step = 8; if (len < 130) return;'],
  ['74-look.js', '[[260, 1, 0], [W - 260, -1, 1]]', '[[VX0 + 260, 1, 0], [VX1 - 260, -1, 1]]'],
  ['74-look.js', "[[150, 0, 'L'], [W - 178, 1, 'R']]", "[[VX0 + FIT.side, 0, 'L'], [VX1 - FIT.side - 28, 1, 'R']]"],
  ['74-look.js', 'function lookType() {', 'function lookType() { if (FIT.tall) return tallType();'],
  ['74-look.js', 'x = 110, y = 92, h = 72;', 'x = VX0 + FIT.pill, y = VY0 + 92, h = 72;'],
  ['74-look.js', 'let ly = 128;', 'let ly = VY0 + 128;'], ['74-look.js', '{ ly = 216;', '{ ly = VY0 + 216;'],
  ['74-look.js', 'const x1 = W - 150, y = 128,', 'const x1 = VX1 - FIT.pill - 40, y = VY0 + 128,'],
  ['74-look.js', 'x = W - 110 - w;', 'x = VX1 - FIT.pill - w;'],
  ['74-look.js', 'wfFar(1010,', 'wfFar(1010 + FIT.low,'], ['74-look.js', 'const yh = 1010, yb', 'const yh = 1010 + FIT.low, yb'],
  ['74-look.js', '[1, 1250, 1.1, 11, 3]]', '[1, 1250 + FIT.low, 1.1, 11, 3]]'],
  ['75-look-notes.js', 'let y = L.y +', 'let y = L.y + (li === 2 ? FIT.low : 0) +'], ['75-look-notes.js', 'y0 = 1130 + 60 * r()', 'y0 = 1130 + FIT.low + 60 * r()'],
  // the graphics card lost: everything that was on it is made again, once the browser gives it back
  ['80-gl3d.js', "e => { e.preventDefault(); G3.gl = null; G3.stars = null; G3M.gpu = null; });", "e => { e.preventDefault(); for (const k in G3) if (G3[k] && typeof G3[k] === 'object') G3[k] = null; G3.bad = 'lost'; });\n    cv.addEventListener && cv.addEventListener('webglcontextrestored', () => { G3.bad = ''; });"],
  ['23-analysis-worker.js', '// Lyra: the whole-song analysis (built by the page from its own functions)\n', ''],
];
export const DROP = { // parts of the player that this page leaves out, and what stands in their place for the parts that stay: the ways to other programs, the star look, the mix of a playlist, the installed app
  '52-bridge.js': 'window.lyraBridge = {};\n', '75-look-star.js': '', '75-xfd.js': '', '76-star-emblem.js': '', '90-app.js': 'let queueBack; function appStart() {}\n' };
export const PAGE = [ // one look and one language, and only the settings that help to picture a song
  ['00-head.js', 'const q = new URLSearchParams(location.search);', "const q = new URLSearchParams('theme=dark');"],
  ['01-text.js', "const LANGN = [['en', 'English'], ['zh-Hans', '简体中文'], ['zh-Hant', '繁體中文']];", "const LANGN = [['en', 'English']];"],
  ['03-settings.js', "lang: 'auto', waterfall: 0,", "lang: 'en', waterfall: 1,"], ['03-settings.js', "disc: 'corner', dstyle", "disc: 'off', dstyle"], ['03-settings.js', 'dhole: 1, dcap: 1,', 'dhole: 1, dcap: 0,'], ['03-settings.js', "xfdip: 60, hist: 1,", "xfdip: 60, hist: 0,"], ['03-settings.js', "  g3: 'off', g3pos", "  g3: 'on', g3pos"],
  ['03-settings.js', "{ look: 'default', kvfit: 'full', cspec: 'auto', cbadge: 'moon', csparkle: 0.6, cbubble: 0.6,", "{ look: 'cute', cfine: 'auto', csnow: 0.5, kvfit: 'full', cspec: 'auto', cbadge: 'moon', csparkle: 0.6, cbubble: 0.6,"],
  ['03-settings.js', '{ csparkle: [0, 1], cbubble: [0, 1],', '{ csnow: [0, 1], csparkle: [0, 1], cbubble: [0, 1],'], ['03-settings.js', "Object.assign(PCHO, { look: ['default', 'cute'],", "Object.assign(PCHO, { cfine: Object.keys(FINE), look: ['default', 'cute'],"],
  // the window: the picture fills it, set at the head of a frame (view.js). A video is drawn in its own size, and shown whole while it is made
  ['53-effects-render-keys.js', 'if (!xp) { xfPump(); tlRender(); }', 'if (!xp) { fitWindow(); xfPump(); tlRender(); } deckFrame(ts, dt);'],
  ['51-video-export.js', 'cv = xc; ctx = xctx; frameView(w, h, xo.shape);', 'cv = xc; ctx = xctx; frameView(w, h, xo.shape); fitEdges(1.2);'],
  ['51-video-export.js', 'mainCtx.drawImage(xc, 0, 0, cv.width, cv.height); }', "{ const s = Math.min(cv.width / w, cv.height / h); mainCtx.fillStyle = '#1e2055'; mainCtx.fillRect(0, 0, cv.width, cv.height); mainCtx.drawImage(xc, (cv.width - w * s) / 2, (cv.height - h * s) / 2, w * s, h * s); } }"],
  ['51-video-export.js', 'xp = null; if (plan) plan.done();', 'xp = null; viewKey = \'\'; if (plan) plan.done();'],
  // the lyrics: on a card like the song's name has, for a dark shade on the pale waterfall looks like a stain; in an upright window as wide as that is
  ['32-lyrics.js', /    ctx\.save\(\); ctx\.translate\(cx, \(yT \+ yB\) \/ 2\);[\s\S]*?ctx\.restore\(\);\n  \}/, '    wordCard(cx, yT, yB, shade, maxW, ls, i, ease); }'], ['32-lyrics.js', 'px = LYSZ[opt.lsize] || 46, ps =', 'px = lySize(), ps ='], ['32-lyrics.js', 'px = LYSZ[opt.lsize] || 46, top =', 'px = lySize(), top ='], ['32-lyrics.js', 'const k = on ? `${opt.lshow}|', 'const k = on ? `${px}|${opt.lshow}|'],
  ['32-lyrics.js', 'maxW = narrow() ?', 'maxW = FIT.tall ? VX1 - VX0 - 130 : narrow() ?'],
  // the sound: a mute; the picture idles until the song was first played
  ['21-live-and-playback.js', 'an.connect(ac.destination); }', 'sndOut = ac.createGain(); sndOut.gain.value = muted ? 0 : 1; an.connect(sndOut); sndOut.connect(ac.destination); }'],
  ['21-live-and-playback.js', 'function play() {\n  if (!song) return;', 'function play() {\n  if (!song) return; begun = true;'],
  ['21-live-and-playback.js', '(!!xp || playing || offset < song.dur - 0.05)', '(!!xp || playing || (begun && offset < song.dur - 0.05))'],
  // no playlist: the songs chosen together play one after another, the next choice takes their place, and none is remembered
  ['36-storage-playlist.js', 'PL.items.push(...added); PL.shuf = null;', 'PL.items = added; PL.shuf = null;'], ['36-storage-playlist.js', "if (!shot && !q.has('preview')) DB.set('queue', plSnap()).catch(() => {}); }, 400);", '}, 400);'],
  ['99-start.js', "DB.get('queue').then(async s => { if (s && !PL.items.length && plRestore(s)) { for (const it of PL.items) await plReopen(it, false); plChanged(); } }).catch(() => {});", 'Promise.resolve();'],
  // the keys: those that have a button here
  ['53-effects-render-keys.js', "in the settings' own small window (62-panel-out.js)\n", "in the settings' own small window (62-panel-out.js)\n  if (!keyHere(e)) return;\n"],
  // saving a file: as the page can (front.js); a video too long to keep in memory goes into blobs, which the browser may put on the disk
  ['51-video-export.js', 'if (window.showSaveFilePicker) { try', 'if (window.showSaveFilePicker && !FRAMED) { try'],
  ['51-video-export.js', /function memorySink\(\) \{[^\n]*\n[^\n]*\n[^\n]*\n/, "function memorySink() { return blobSink(); }\n"],
  ['51-video-export.js', 'function xSave() { if (!xLast) return; const u', 'function xSave() { if (!xLast) return; if (FRAMED) return void saveHere(xLast); const u'],
  ['51-video-export.js', "go.disabled = !song && !xRun || XD.busy && !xRun;", "go.disabled = !xRun && (!song || !canSave() || xBig());"],
  ['51-video-export.js', "xpanelEl.innerHTML = `<h4>${tr('x_title')}</h4>`", "xpanelEl.innerHTML = `<h4>${tr('x_title')}</h4><button type=\"button\" class=\"shut\" id=\"x_x\" aria-label=\"Close\">×</button>`"],
  ['51-video-export.js', 'xdBuild(); brBuild();', "$('x').addEventListener('click', () => { if (!xRun) xpanelEl.hidden = true; });"], ['51-video-export.js', '  brSync(); xdSync();\n', "  $('x').hidden = !!xRun; const no = canSave() ? xBig() ? tr('x_big') : '' : tr(saver === undefined ? 'x_wait' : 'x_cannot'); if (!xRun && (no || $('msg').className === 'warn no')) { $('msg').className = no ? 'warn no' : 'msg'; $('msg').textContent = no; }\n"],
  // the settings window: its categories, and two settings of this page's own (how fine the picture is, the snow far off)
  ['85-look-config.js', /  cute: \(\) => \[\['sky'[\s\S]*?LCG3\('cute', \[\]\)\],\n/, `  cute: () => [['sky', 'lw_sky', 'cloud', [['lw_g_sky', ['csnow', 'cbubble', 'csparkle', 'cinst', 'cnotes']], ['lw_g_view', ['cfine', 'kvmove']]]],
    ['middle', 'lw_mid_cute', 'moon', [['lw_g_badge', LCSUBJ]]],
    ['spectrum', 'lw_spec', 'bars', [['lw_g_shapes', ['cspec', 'ring', 'waterfall', 'waves', 'scope']], ['lw_g_read', ['meters', 'bar', 'loud']]]], LCDISC,
    ['g3', 'lw_g3', 'cube', [['lw_g_g3show', ['g3cplanet', 'g3candy', 'g3ribbon', 'g3bars', 'g3stars']], ['lw_g_cam', ['g3spin', 'g3push', 'g3amt']]]], LCWORDS,
    ['video', 'lw_video', 'film', [['lw_g_video', ['@export', '~x_video']]]]],
`],
  ['61-panel-window.js', '...LCATS.map(c => [...c, 1])];', "...LCATS.map(c => [...c, 1])].sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]));"],
  ['85-look-config.js', ", ['lang', 'lw_lang', 'globe', [['lw_g_ui', ['lang', '~x_shared']]]]];", '];'],
  ['74-look.js', "+ row(tr('l_cbubble'), rng2('cbubble', 0, 1, 0.05), 'cbubble')", "+ row(tr('l_cbubble'), rng2('cbubble', 0, 1, 0.05), 'cbubble') + row(tr('l_csnow'), rng2('csnow', 0, 1, 0.05), 'csnow') + row(tr('l_cfine'), sel('cfine', Object.keys(FINE).map(k => [k, tr('o_cf_' + k)]))) + `<button id=\"o_export\">${tr('b_export')}</button>`"],
  ['74-look.js', "  for (const k of ['look', 'kvfit', 'cspec', 'cbadge']) $(k).addEventListener(", "  $('export').addEventListener('click', e => { e.target.blur(); exportOpen(); });\n  for (const k of ['look', 'kvfit', 'cspec', 'cbadge', 'cfine']) $(k).addEventListener("],
  ['74-look.js', "  for (const k of ['csparkle', 'cbubble', 'kvmove']) $(k).addEventListener(", "  for (const k of ['csparkle', 'cbubble', 'kvmove', 'csnow']) $(k).addEventListener("],
  ['74-look.js', "  for (const k of ['look', 'kvfit', 'cspec', 'cbadge']) $(k).value = opt[k];", "  for (const k of ['look', 'kvfit', 'cspec', 'cbadge', 'cfine']) $(k).value = opt[k];"],
  ['74-look.js', "  for (const k of ['csparkle', 'cbubble', 'kvmove']) { if (pDoc()", "  for (const k of ['csparkle', 'cbubble', 'kvmove', 'csnow']) { if (pDoc()"],
];
export const SWAPS = [ // Christmas: one thing in the place of another (the other half, what is drawn anew, is in swaps.js)
  // 1. each little planet is a bauble: the same ball, size, place, pattern, face and bobbing; the candy ring gone, a cap and its loop on top
  ['84-gl3d-more.js', 'r: Q.ring ? Q.ring * Q.r : Q.r, kind: Q.kind', 'r: 1.5 * Q.r, kind: Q.kind'],
  ['84-gl3d-more.js', 'rim: Q.ring ? 2 + Math.max(-0.45, Math.min(0.45, Q.tilt[1] * Math.PI / 180)) : 0,', 'rim: 0,'],
  ['84-gl3d-more.js', 'bool ring = vk.z > 1.0; vec2 b = uv * (ring ? 1.9 : 1.0);', 'vec2 b = uv * 1.5;'],
  ['84-gl3d-more.js', /float ra = 0\.0; vec3 rc = vec3\(0\.0\); bool front = false;\n\s*if \(ring\) \{[\s\S]*?front = e\.y < 0\.0; \}[^\n]*\n/, `float ra, w2 = max(fwidth(b.x), 1e-4); vec3 rc; { vec2 d = abs(b - vec2(0.0, 1.02)) - vec2(0.17, 0.09);
      float cap = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.045, loop = abs(length(b - vec2(0.0, 1.235)) - 0.082) - 0.027, s = min(cap, loop);
      ra = 1.0 - smoothstep(-w2, w2, s); rc = mix(vec3(1.0, 0.95, 0.82), vec3(1.0, 0.82, 0.56), smoothstep(-0.16, 0.2, b.x)); rc = mix(rc, ol, 0.6 * smoothstep(-0.03, -0.008, s)); }
    const bool front = false;
`],
  // 2. a light of a Christmas string for each little star that lies on the ribbons and on the rings, each shining with its fifth of the spectrum
  ['84-gl3d-more.js', 'X.lights.push({ p: g3Add(pts[j], [0, 0.3, 0]), size: 0.28 * R.R / 18, col: glint, a: 0.9, star: true });', 'X.lights.push(...lamp(g3Add(pts[j], [0, -0.1, 0]), 0.28 * R.R / 18, i * 2 + (j - 6) / 24));'],
  ['83-gl3d-forms.js', 'lights.push({ p: g3RingPt(R, g3BeadAt(i, b, tt), tt), size: (cute ? 0.3 : 0.14) + 0.1 * Math.min(1, e), col: cute ? beads[(i + b) % beads.length] : glint, a: 0.6 + 0.4 * Math.min(1, e), star: cute });', 'lights.push(...lamp(g3RingPt(R, g3BeadAt(i, b, tt), tt), 0.3 + 0.1 * Math.min(1, e), i + b));'],
  ...['83-gl3d-forms.js', '84-gl3d-more.js'].map(f => [f, 'sz.set([2 * L.size, L.star ? 1 : 0], 2 * i);', 'sz.set([2 * L.size, L.lamp ? -1 : L.star ? 1 : 0], 2 * i);']),
  ['83-gl3d-forms.js', '1.0, 64.0); col = c; shp = s.y; }`;', '1.0, s.y < -0.5 ? 160.0 : 64.0); col = c; shp = s.y; }`;'],
  ['83-gl3d-forms.js', 'if (shp > 0.5) {', `if (shp < -0.5) { float f = max(0.0, 1.0 - r), hot = smoothstep(0.78, 0.90, f), lit = col.a * min(1.0, 1.1 * pow(f, 1.9) + 0.6 * smoothstep(0.62, 0.80, f)); // (white in the middle, its colour round it, fading out softly)
    o = vec4(mix(col.rgb, vec3(1.0), 0.95 * hot) * lit, lit); return; }
  if (shp > 0.5) {`],
  // 3. some of the clouds shaped as instruments are a present, a fir, a snowman: as many clouds, in the same places; the piano, the bell, the trumpet and the drum stay
  ['75-look-notes.js', "kinds: ['clef', 'piano', 'bell']", "kinds: ['gift', 'piano', 'bell']"],
  ['75-look-notes.js', "kinds: ['lyre', 'trumpet', 'headphones']", "kinds: ['fir', 'trumpet', 'snowman']"],
  ['75-look-notes.js', "kinds: ['quaver', 'drum']", "kinds: ['fir', 'drum']"],
  ['75-look-notes.js', "if (k === 'drum') { g.lineWidth = 5;", "cloudMarks(P, g, k, soft); if (k === 'drum') { g.lineWidth = 5;"],
  // 4. the puffy stars are gingerbread stars: as many, tumbling and hopping as they did; a line of icing along the edge, a sugar button on each arm
  ['84-gl3d-more.js', 'kind: 2, col: pal[S.col % pal.length],', "kind: 2, stripe: S.col, col: rgb('#F2C9A4'),"],
  ['84-gl3d-more.js', 'a = vc.a * (1.0 - smoothstep(0.93, 1.0, d)); }', `float w3 = max(fwidth(d), 0.012); rgb = mix(vc.rgb, vc.rgb * vec3(0.86, 0.74, 0.70), smoothstep(0.86, 1.0, d));
    rgb = mix(rgb, vec3(1.0, 0.98, 0.95), 1.0 - smoothstep(0.045, 0.045 + w3, abs(d - 0.76 - 0.022 * sin(an * 25.0))));
    float a5 = mod(an + 0.6283185, 1.2566371) - 0.6283185, arm = floor((an + 0.6283185) / 1.2566371); vec2 p5 = r * vec2(sin(a5), cos(a5)); float b5 = min(length(p5 - vec2(0.0, 0.42)) - 0.085, r - 0.105);
    rgb = mix(rgb, r < 0.2 ? vec3(1.0, 0.98, 0.95) : pc(arm + sd + 5.0), 1.0 - smoothstep(-w3, w3, b5)); a = vc.a * (1.0 - smoothstep(0.93, 1.0, d)); }`],
  // 5. the moon in the sky (not the crescent in the middle) wears a hat, drawn into the sky with it; it hangs a little lower, to leave the hat room (moonAt)
  ['74-look.js', "return lkCached('scene-' + P.name, W, H, g => {", "return lkCached('scene-' + P.name + moonAt()[0], W, H, g => {"],
  ['74-look.js', 'const mx = W * 0.76, my = H * 0.24;', 'const [mx, my, moonR] = moonAt();'], ['74-look.js', 'const mr = 132;', 'const mr = moonR;'],
  ['74-look.js', 'rr, 0, TAU); g.fill(); }\n      g.globalAlpha = 1; }', 'rr, 0, TAU); g.fill(); }\n      g.globalAlpha = 1; moonHat(P, g, mx, my, mr); }'],
  // 6. the note in the song's name is a star
  ['74-look.js', "ctx.fillText('♪', x + 38, y + h / 2 + 1);", "lkStar(ctx, x + 38, y + h / 2, 16, '#FFFFFF');"],
  // 7. snow far off, behind the clouds: the only thing that is not in the player
  ['74-look.js', 'sea => { lnBack(P, tt, 0);', 'sea => { farSnow(P, tt); lnBack(P, tt, 0);'],
];
