field.width = opt.width;
if (WE) { // the wallpaper: WE's listeners, set at the end of the body as WE asks (not in an onload handler)
  for (const p of WEPROPS) weProp(p.key, p.value); // the defaults until WE sends the user's (all of them at load, then each change)
  for (const k in PDEF) if (q.has(k)) opt[k] = pFix(k, q.get(k)); // URL params still override (tests); so does ?theme=
  if (q.has('theme')) light = q.get('theme') === 'light';
  field.width = opt.width;
  window.wallpaperPropertyListener = {
    applyUserProperties(p) { for (const k in p) weProp(k, p[k] && p[k].value); applyLang(); },
    applyGeneralProperties(p) { if (p.fps !== undefined) fpsCap = Math.max(0, +p.fps || 0); },
  };
  if (window.wallpaperRegisterAudioListener) window.wallpaperRegisterAudioListener(a => live.frame(a));
}
applyLang();
if (!WE && q.has('panel')) { panelEl.hidden = false; panelSync(); } // ?panel=1: open at the start (renders)
if (q.has('trace')) setInterval(() => { // ?trace=1: once a second, the live output level next to the precomputed one at the same song time
  if (!song || !playing || !an) return;
  const d = new Float32Array(an.fftSize); an.getFloatTimeDomainData(d); let e = 0; for (const v of d) e += v * v;
  const s = songT(), Fx = features(s), row = { song: +s.toFixed(2), ac: +ac.currentTime.toFixed(2), state: ac.state,
    liveDb: +(10 * Math.log10(e / d.length + 1e-10)).toFixed(1), preDb: +at(song.f.db, s).toFixed(1), kick: +Fx.kick.toFixed(2), slide: +Fx.slide.toFixed(2), step: clockAt(s, song.map).step };
  (window.__trace = window.__trace || []).push(row); console.log('trace ' + JSON.stringify(row));
}, 1000);
// ?shot=1 draws one frame (headless renders); with ?src= it draws once the song is analysed (then html[data-ready])
async function start() {
  if (!WE && q.has('img') && location.protocol !== 'file:') await fetch(q.get('img')).then(r => r.blob()).then(b => setUserPic(b, decodeURIComponent(q.get('img').split('/').pop()), false)).catch(() => {});
  if (!WE && !shot && !q.has('preview')) { // the list and the picture kept from last time (the songs reopen as the browser allows)
    queueBack = DB.get('queue').then(async s => { if (s && !PL.items.length && plRestore(s)) { for (const it of PL.items) await plReopen(it, false); plChanged(); } }).catch(() => {});
    DB.get('spectrum-picture').then(v => { if (v && v.blob && !userPic) setUserPic(v.blob, v.name, false, v.crop, true); }).catch(() => {});
    hiLoad();
  }
  if (WE) { fitView(); addEventListener('resize', fitView); } // the wallpaper: the screen's size, any aspect
  else if (q.has('src')) loadSrc(q.get('src')); // no panel otherwise: the page opens on the logo
  if (!shot) requestAnimationFrame(frame); else if (!q.has('src')) { render(); document.documentElement.dataset.ready = '1'; }
}
start(); appStart();
