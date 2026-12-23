// ---------- system media keys (round 8): the Media Session API. The keyboard's play / pause, next and previous keys, a headset's
// buttons and Windows' media overlay (which shows the title, artist, album and the disc's picture) drive the player.
// Chrome gives a page a media session only while one of its <audio> / <video> elements plays, not for Web Audio alone,
// so a silent looping element plays and pauses with the song (it is never heard; it carries no sound of the song).
// The overlay's position comes from setPositionState. Nothing of this in the wallpaper ----------
const MS = { on: !WE && typeof navigator !== 'undefined' && !!navigator.mediaSession && typeof MediaMetadata === 'function', el: null, key: '', pos: '', art: null, artPic: undefined, act: '' };
function msSilence() { // a 6 s silent WAV (8 kHz, 16-bit mono), looped (Chrome lists media of 5 s and longer)
  const n = 8000 * 6, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, str) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
function msArt(pic) { // the overlay's picture: the disc's picture (the song's cover or the chosen picture), else a square frame of the view
  return new Promise(res => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    if (pic) g.drawImage(pic, 0, 0, 512, 512);
    else { g.fillStyle = (light ? themes.light : themes.dark).bg; g.fillRect(0, 0, 512, 512); const h = 512 * cv.height / cv.width; g.drawImage(cv, 0, (512 - h) / 2, 512, h); }
    if (!c.toBlob) { res(null); return; }
    c.toBlob(b => res(b ? URL.createObjectURL(b) : null), 'image/jpeg', 0.9);
  });
}
function msAct() { // the handlers (set again when what they can do changes: no next song, no song at all)
  const ms = navigator.mediaSession, has = !!song || PL.items.some(it => plHas(it) || it.handle);
  const nexts = PL.items.filter(it => plHas(it) || it.handle).length > (song && song.it ? 1 : 0) || (!!song && song.it && PL.repeat !== 'off');
  const key = `${has}${nexts}`; if (key === MS.act) return; MS.act = key;
  const set = (a, f) => { try { ms.setActionHandler(a, f); } catch (e) { /* not supported here */ } };
  const ok = () => !xp && !xRun;
  set('play', has ? () => { if (!ok()) return; if (song) { if (!playing) play(); } else if (plStartId()) plPlay(plStartId()); } : null);
  set('pause', has ? () => { if (ok() && playing) pause(); } : null);
  set('stop', has ? () => { if (ok() && song) { if (playing) pause(); offset = 0; msSync(true); } } : null);
  set('previoustrack', has ? () => { if (!ok() || busy) return; if (!song || audioPos() > 3 || !PL.items.length) { if (song) seekTo(0); } else plStep(-1); } : null); // (past 3 s: back to the start, as players do)
  set('nexttrack', nexts ? () => { if (ok() && !busy) plStep(1); } : null);
  set('seekbackward', has ? d => { if (ok() && song) seek(-(d && d.seekOffset || 10)); } : null);
  set('seekforward', has ? d => { if (ok() && song) seek(d && d.seekOffset || 10); } : null);
  set('seekto', has ? d => { if (ok() && song && d && isFinite(d.seekTime)) seekTo(d.seekTime); } : null);
}
function msSync(now = false) { // the media session follows the player (cheap: changes only what changed)
  if (!MS.on || shot) return;
  const ms = navigator.mediaSession;
  if (!MS.el && (playing || now)) { try { MS.el = new Audio(msSilence()); MS.el.loop = true; } catch (e) { MS.on = false; return; } }
  if (MS.el) { if (playing && !xp && MS.el.paused) MS.el.play().catch(() => {}); else if ((!playing || xp) && !MS.el.paused) MS.el.pause(); }
  ms.playbackState = !song ? 'none' : playing && !xp ? 'playing' : 'paused';
  msAct();
  if (!song || !NOW) { if (MS.key) { ms.metadata = null; MS.key = ''; } return; }
  const pic = discPic() || null, key = `${NOW.title}\n${NOW.artist}\n${NOW.album}`;
  if (key !== MS.key || pic !== MS.artPic) {
    const set = art => { if (key !== `${NOW.title}\n${NOW.artist}\n${NOW.album}`) return; // (a newer song meanwhile)
      try { ms.metadata = new MediaMetadata({ title: NOW.title, artist: NOW.artist, album: NOW.album, artwork: art ? [{ src: art, sizes: '512x512', type: 'image/jpeg' }] : [] }); } catch (e) { /* refused */ }
      if (MS.art && MS.art !== art) URL.revokeObjectURL(MS.art); MS.art = art; };
    const keep = pic && pic === MS.artPic ? MS.art : null; // (the same picture: its file again)
    MS.key = key; MS.artPic = pic; set(keep);
    if (!keep) setTimeout(() => { if (MS.artPic === pic && MS.key === key) msArt(pic).then(u => { if (MS.artPic === pic && MS.key === key) set(u); else if (u) URL.revokeObjectURL(u); }); }, pic ? 0 : 400); // (no picture: the view, once it shows the song)
  }
  const pos = `${song.dur}|${playing && !xp}|${offset}|${startedAt}`; // (a jump: the overlay's position told again; between jumps it runs on its own)
  if (pos !== MS.pos && ms.setPositionState) { MS.pos = pos; try { ms.setPositionState({ duration: song.dur, playbackRate: 1, position: Math.min(song.dur, Math.max(0, audioPos())) }); } catch (e) { /* refused */ } }
}
const dropEntries = dt => { // the dropped files, with their handles where the browser gives them (Chrome / Edge: a song can be reopened later)
  const its = Array.from(dt.items || []).filter(i => i.kind === 'file'), hs = its.map(i => i.getAsFileSystemHandle ? i.getAsFileSystemHandle().catch(() => null) : Promise.resolve(null));
  const files = its.length ? its.map(i => i.getAsFile()) : Array.from(dt.files || []);
  return Promise.all(hs).then(h => files.map((file, k) => ({ file, handle: h[k] && h[k].kind === 'file' ? h[k] : null })).filter(e => e.file));
};
if (!WE) addEventListener('dragover', e => { e.preventDefault(); if (plDragId) return; if (!busy && !dropEl.classList.contains('over')) { idle(); dropEl.classList.add('over'); } });
if (!WE) addEventListener('dragleave', e => { if (e.relatedTarget) return; dropEl.classList.remove('over'); if (!busy) dropEl.hidden = true; });
function onDrop(e) { // files dropped on the page, or on the settings' own small window
  e.preventDefault(); dropEl.classList.remove('over'); if (plDragId) return;
  const p = dropEntries(e.dataTransfer); if (!busy) dropEl.hidden = true; // (songs into the playlist, the first one playing; a picture onto the disc; a .json list opened)
  p.then(es => { if (es.length) takeFiles(es, true); });
}
if (!WE) addEventListener('drop', onDrop); // (the wallpaper takes no files, no keys)
const openFiles = () => pickFiles('any').then(es => { if (es.length) takeFiles(es, true); });
dropEl.addEventListener('click', () => { if (!busy) { dropEl.hidden = true; openFiles(); } }); // a message panel: click it away (and choose files)
pick.addEventListener('change', () => { const es = Array.from(pick.files || []).map(file => ({ file, handle: null })); if (es.length) takeFiles(es, true); pick.value = ''; });
function loadSrc(url) {
  if (location.protocol === 'file:') { note(() => [tr('d_http'), tr('d_http_s')]); return; }
  const lp = q.has('lrc') ? fetch(q.get('lrc')).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && lrcText(new Uint8Array(b))).catch(() => null) : null; // ?lrc=: its lyrics (renders)
  load(async () => { if (lp) LRCQ = await lp; const r = await fetch(url); if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`); return r.arrayBuffer(); }, decodeURIComponent(url.split('/').pop()), q.get('play') === '1');
}

