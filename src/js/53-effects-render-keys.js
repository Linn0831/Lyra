// ---------- effects in canvas pixels, after the background, on the logo alone, then before guides and HUD ----------
const fxBuffers = {}, fxGrain = [], fxLines = {};
function fxBuffer(key, w, h) {
  let g = fxBuffers[key];
  if (!g || g.canvas.width !== w || g.canvas.height !== h) g = fxBuffers[key] = mk(w, h).getContext('2d');
  return g;
}
function fxStatic(g, strength) {
  const n = 256, r = rng(RMQ && RMQ.matches ? 0 : Math.floor((F ? F.tt : idleSec) * 30));
  const i = Math.floor(4 * r()), x = Math.floor(n * r()), y = Math.floor(n * r());
  if (!fxGrain[i]) {
    const tile = mk(n, n), tg = tile.getContext('2d'), im = tg.createImageData(n, n), d = im.data, rand = rng(371 + i);
    for (let j = 0; j < d.length; j += 4) { d[j] = d[j + 1] = d[j + 2] = Math.floor(rand() * 256); d[j + 3] = 255; }
    tg.putImageData(im, 0, 0); fxGrain[i] = g.createPattern(tile, 'repeat');
  }
  const s = 2 * VS;
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = strength;
  g.scale(s, s); g.translate(-x, -y); g.imageSmoothingEnabled = false;
  g.fillStyle = fxGrain[i]; g.fillRect(x, y, g.canvas.width / s, g.canvas.height / s);
}
function fxInvert(g, strength) {
  const { width: w, height: h } = g.canvas, b = fxBuffer('negative', w, h);
  if ('filter' in b) { // invert the colours, keeping alpha even on the edges of the isolated logo
    b.globalCompositeOperation = 'copy'; b.filter = 'invert(' + strength + ')'; b.drawImage(g.canvas, 0, 0); b.filter = 'none';
    g.globalCompositeOperation = 'copy';
  } else { // without filters, mix in a negative clipped to the original alpha
    b.fillStyle = '#fff'; b.fillRect(0, 0, w, h); b.globalCompositeOperation = 'difference';
    b.drawImage(g.canvas, 0, 0); b.globalCompositeOperation = 'source-over';
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = strength;
  }
  g.drawImage(b.canvas, 0, 0);
}
function fxBlur(g, strength) {
  const c = g.canvas, w = c.width, h = c.height, sw = Math.ceil(w / 4), sh = Math.ceil(h / 4);
  const radius = 12 * VS * strength, p = Math.ceil(36 * VS) + 2, pw = sw + 2 * p, ph = sh + 2 * p;
  const a = fxBuffer('small', pw, ph), b = fxBuffer('soft', pw, ph);
  g.globalCompositeOperation = 'copy';
  if (!('filter' in b)) { // bilinear downsample / upsample
    const x = Math.max(1, Math.round(sw / (1 + radius))), y = Math.max(1, Math.round(sh / (1 + radius)));
    a.globalCompositeOperation = 'copy'; a.drawImage(c, 0, 0, x, y);
    g.drawImage(a.canvas, 0, 0, x, y, 0, 0, w, h); return;
  }
  // Extend each edge by three times the largest blur radius, so an opaque frame stays opaque at the corners.
  a.clearRect(0, 0, pw, ph);
  const strip = (sy, srcH, dy, destH) => {
    a.drawImage(c, 0, sy, 1, srcH, 0, dy, p, destH);
    a.drawImage(c, 0, sy, w, srcH, p, dy, sw, destH);
    a.drawImage(c, w - 1, sy, 1, srcH, p + sw, dy, p, destH);
  };
  strip(0, 1, 0, p); strip(0, h, p, sh); strip(h - 1, 1, p + sh, p);
  b.globalCompositeOperation = 'copy'; b.filter = 'blur(' + radius + 'px)'; b.drawImage(a.canvas, 0, 0); b.filter = 'none';
  g.drawImage(b.canvas, p, p, sw, sh, 0, 0, w, h);
}
function fxScan(g, strength) { // dark lines every 4 composition pixels and a soft band rolling down, both on the scope's own pixels
  const { width: w, height: h } = g.canvas, p = Math.max(2, Math.round(4 * VS));
  if (!fxLines[p]) {
    const tile = mk(1, p), tg = tile.getContext('2d');
    tg.fillStyle = '#000'; tg.fillRect(0, 0, 1, Math.ceil(p / 2)); fxLines[p] = g.createPattern(tile, 'repeat');
  }
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.7 * strength;
  g.fillStyle = fxLines[p]; g.fillRect(0, 0, w, h);
  const now = RMQ && RMQ.matches ? 0 : F ? F.tt : idleSec, bh = Math.round(0.12 * h), y = Math.round((now / 8 % 1) * (h + bh)) - bh;
  const band = g.createLinearGradient(0, y, 0, y + bh);
  band.addColorStop(0, 'rgba(255,255,255,0)'); band.addColorStop(0.5, '#fff'); band.addColorStop(1, 'rgba(255,255,255,0)');
  g.globalAlpha = 0.12 * strength; g.fillStyle = band; g.fillRect(0, y, w, bh);
}
function fxGlitch(g, strength) { // a few horizontal slices slide sideways, wrapping round; new ones on each kick (no song: twice a second)
  const { width: w, height: h } = g.canvas, b = fxBuffer('glitch', w, h);
  const r = rng(RMQ && RMQ.matches ? 7 : F ? 7919 * F.kickN + 13 : Math.floor(idleSec * 2));
  b.globalCompositeOperation = 'copy'; b.drawImage(g.canvas, 0, 0);
  g.globalCompositeOperation = 'source-over';
  for (let n = 3 + Math.floor(4 * r()), i = 0; i < n; i++) {
    const sh = Math.max(1, Math.round((8 + 88 * r() * r()) * VS)), y = Math.floor(r() * (h - sh));
    const dx = Math.round((2 * r() - 1) * 0.12 * w * strength);
    if (!dx) continue;
    g.clearRect(0, y, w, sh);
    g.drawImage(b.canvas, 0, y, w, sh, dx, y, w, sh);
    g.drawImage(b.canvas, 0, y, w, sh, dx - Math.sign(dx) * w, y, w, sh);
  }
}
const FXRUN = { static: fxStatic, invert: fxInvert, blur: fxBlur, scan: fxScan, glitch: fxGlitch }; // one function for each name in FXDEF
function fxApply(list) {
  for (const f of list) {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    try { FXRUN[f.name](ctx, f.strength); } finally { ctx.restore(); }
  }
}
function logoGroup(fx) {
  if (!fx || !fx.logo.length) { logo(); subject(); bursts(); return; }
  const main = ctx, g = fxBuffer('logo', cv.width, cv.height);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  g.setTransform(VS, 0, 0, VS, VOX, VOY);
  try { ctx = g; logo(); subject(); bursts(); fxApply(fx.logo); }
  finally { ctx = main; }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(g.canvas, 0, 0); ctx.restore();
}

function render() {
  T = light ? themes.light : themes.dark; const LK = typeof lookOn === 'function' ? lookOn() : null; // (a look other than the default sets its own theme: 74-look.js)
  if (WE) { F = live.st.on ? live.feats(FL) : null; if (F) t = F.P % 1; } // the wallpaper: the live input while it sounds
  else if (songOn()) { F = features(songT()); t = F.P % 1; } else F = null; // the idle loop picks up at the song's last phase
  BRK = F ? F.brk : idleBRK();
  if (T !== panelT) { panelT = T; const ds = document.documentElement.style; // the panels' and the HUD's colours follow the theme
    for (const [v, c] of [['--bg', T.bg], ['--fg', T.fg], ['--dim', T.faint + '0.6)'], ['--line', T.faint + '0.3)'],
      ['--hud-dim', light ? '#5E5F72' : '#888'], ['--hud-key', light ? T.fg : '#ddd'], ['--hud-acc', light ? '#0A7DB0' : A.cyan]]) ds.setProperty(v, c); if (!WE) pwSkin(); }
  ctx.setTransform(VS, 0, 0, VS, VOX, VOY);
  const only = xp ? xp.only : QONLY; // the layer choice (a bridge export's, or ?only=): 'logo' the logo alone, 'around' everything but the logo
  const fx = fxStack();
  if (solo || only === 'logo') { paper(); logoGroup(fx); if (fx) fxApply(fx.all); hud(); return; }
  field.amount = F ? 1 : 0.3;
  if (F) field.advance(F.tt, WE ? 'live' : 'song', WE ? live.feed : songBands); else field.advance(idleSec, 'idle', idleBands);
  if (LK) lookBack(); else { backdrop(); disc('behind'); if (opt.waterfall) waterfall(); if (opt.particles) field.draw(); disc('dial'); dial(); if (opt.ring) ring(); hardware(); disc('corner'); } // (a large disc behind the waterfall's ridges, as the looks have it)
  if (fx) fxApply(fx.back);
  if (only !== 'around') logoGroup(fx);
  typeLayer();
  if (F && LY.cur && opt.lyr && !WE && (!xp || (xo.lyr !== 'off' && !xp.apart))) lyrLayer(); // (apart: a bridge export that leaves the words to AE or Blender)
  if (opt.scope && !WE) scopeView();
  if (fx) fxApply(fx.all);
  if (guides) drawGuides();
  hud();
}
let last = null, idleSec = t * LOOP; // idleSec: the idle clock in seconds (the stereo field's time with no song)
let fpsCap = 0, fpsAcc = 0, lastRaf = null; // the wallpaper: WE's FPS limit (applyGeneralProperties; 0: none)
function frame(ts) {
  if (fpsCap > 0) { // skip frames until 1 / fps has passed (WE's own recipe)
    fpsAcc += lastRaf === null ? 1 : Math.min(1, (ts - lastRaf) / 1000); lastRaf = ts;
    if (fpsAcc < 1 / fpsCap) { requestAnimationFrame(frame); return; }
    fpsAcc = Math.min(fpsAcc - 1 / fpsCap, 1 / fpsCap);
  }
  const dt = last === null ? 0 : Math.min(0.1, (ts - last) / 1000); last = ts;
  if (anim && !(WE ? live.st.on : songOn())) { t = (t + dt / LOOP) % 1; idleSec += dt; }
  if (!xp) { xfPump(); tlRender(); }
  phStripDraw(); // (a video export renders on its own clock; the view shows its frames meanwhile)
  tlpHere(); // (the timeline window's playhead readout)
  requestAnimationFrame(frame);
}
function onKey(e) { // a key, in the page or in the settings' own small window (62-panel-out.js)
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, el = e.target;
  if (!cropEl.hidden) { // the circle chooser is up: Enter keeps, Escape cancels, its slider takes the arrows; nothing else acts
    if (k === 'Escape') cropClose(false); else if (k === 'Enter' && !(el.matches && el.matches('button'))) cropClose(true);
    return; }
  // typing in a panel field goes to the field (Escape leaves it); on a slider / list / box the arrows, Space and Enter work it
  if (el.matches && el.matches('input[type=text], input[type=number], textarea')) { if (k === 'Escape') el.blur(); return; }
  if (el.matches && el.matches('input, select, button') && [' ', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) return;
  if (k === 's' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (!e.repeat) prjSave().catch(er => note(() => [tr('pj_title'), er.message])); return; } // (the project file: 74-project.js)
  if (k === 'p' && !e.repeat) pwToggle();
  if (k === '/' && !panelEl.hidden) { e.preventDefault(); pwFind(); return; } // (the settings window's search)
  if (k === 'e' && !e.repeat) { xpanelEl.hidden = !xpanelEl.hidden; if (!xpanelEl.hidden) lpanelEl.hidden = true; panelXSync(); }
  if (k === 'l' && !e.repeat) { lpanelEl.hidden = !lpanelEl.hidden; if (!lpanelEl.hidden && !xRun) xpanelEl.hidden = true; plSync(); }
  if (k === 'Escape' && !lpanelEl.hidden) lpanelEl.hidden = true;
  if (k === 'm' && !e.repeat) phStripToggle();
  if (k === 'k' && !e.repeat) tlpToggle(); // (the timeline window: cues and texts as lines; 78-timeline-panel.js)
  if (k === 'Escape' && tlPanelEl && !tlPanelEl.hidden) tlPanelEl.hidden = true;
  if (!phStripEl.hidden && phStripKey(k, e)) { e.preventDefault(); return; } // (the phrase strip: Delete, the arrows, , . A, Escape; 71-phrase-strip.js)
  if ((k === '[' || k === ']') && !e.repeat && !xRun) setInOut(k === ']' ? 1 : 0);
  if (k === 'Escape' && !xpanelEl.hidden && !xRun) xpanelEl.hidden = true;
  if (xp) return; // exporting: the song's clock is the export's until it ends (or is cancelled)
  if (k === 'b' && !e.repeat) tap();
  if (k === 'Escape' && !panelEl.hidden && !PWO.w) panelEl.hidden = true; // (the small window stays: P or its own button closes it)
  if (k === 'g') guides = !guides;
  if (k === 't') light = !light;
  if (k === 's') solo = !solo;
  if (k === 'f' && !e.repeat) { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); }
  if (k === 'o' && !busy && !e.repeat) openFiles();
  if (k === 'n' && !e.repeat && !busy) plStep(e.shiftKey ? -1 : 1);
  // the keyboard's media keys, where they reach the page as keys (Chrome sends them to the media session once one is up)
  if (k === 'MediaPlayPause' && !e.repeat) { if (song) togglePlay(); else if (plStartId()) plPlay(plStartId()); }
  if (k === 'MediaStop' && song) { if (playing) pause(); offset = 0; msSync(true); }
  if ((k === 'MediaTrackNext' || k === 'MediaTrackPrevious') && !e.repeat && !busy) { if (k === 'MediaTrackPrevious' && song && audioPos() > 3) seekTo(0); else plStep(k === 'MediaTrackNext' ? 1 : -1); }
  if (k === 'Escape' && !busy) dropEl.hidden = true;
  if (k === ' ') { e.preventDefault(); if (!e.repeat) { if (song) togglePlay(); else if (plStartId()) plPlay(plStartId()); else anim = !anim; } }
  if (k === 'ArrowRight') { if (song) seek(5); else { t = (t + 0.01) % 1; idleSec += 0.01 * LOOP; } }
  if (k === 'ArrowLeft') { if (song) seek(-5); else { t = (t + 0.99) % 1; idleSec -= 0.01 * LOOP; } }
}
if (!WE) addEventListener('keydown', onKey);
let taps = [];
function tap() { // B: the manual tempo from the last taps (up to 8; a pause over 2 s starts over), from the third tap on
  const now = performance.now(); if (taps.length && now - taps[taps.length - 1] > 2000) taps = [];
  taps.push(now); taps = taps.slice(-8);
  if (taps.length >= 3) setOpt('bpm', 60000 * (taps.length - 1) / (now - taps[0]));
}

