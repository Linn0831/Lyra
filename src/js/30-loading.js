// ---------- loading: drop a file anywhere, O for the file chooser, or ?src= over http ----------
// the panel only shows while a file is dragged over the window, while a song decodes, or to say what went wrong
const dropEl = document.getElementById('drop'), pick = document.getElementById('pick');
let noteF = null; // the message showing, as a function giving [title, line] in the language in use (redrawn when it changes)
function note(f) { noteF = f; const [a, b] = f(); dropEl.hidden = false; document.getElementById('dropT').textContent = a; document.getElementById('dropS').textContent = b; }
const idle = () => note(() => [tr('d_drop'), tr('d_drop_s')]);
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
async function load(getBuffer, name, start, item = null, quiet = false) { // item: the playlist's entry; quiet: the next song, no panel over the view
  if (busy) return false; busy = true; let ok = false;
  try {
    if (quiet) plLoading = name; else { note(() => [tr('d_decoding'), name]); await new Promise(r => setTimeout(r, 30)); }
    const p = await prepSong(getBuffer, name, item, quiet ? null : buf => note(() => [tr('d_analysing'), `${name} · ${fmt(buf.duration)}`]));
    commitSong(p, start);
    ok = true;
  } catch (err) { const msg = String(err && err.message || err); note(() => [tr('d_fail'), `${msg} · ${tr('d_fail_s')}`]); }
  busy = false; plLoading = ''; return ok;
}
// a song's file -> the song (decoded, tags read, analysed: in a worker, 23-analysis-worker.js), not yet playing. onStage(buf): the panel's
// message before the analysis; none: the playlist's next song, prepared while one plays
async function prepSong(getBuffer, name, item, onStage, cancelled = () => false) {
  const ab = await getBuffer(), size = ab.byteLength;
  const tg = await tagsOf(bytesReader(new Uint8Array(ab)), size).catch(() => null); // (before decoding: that takes the bytes)
  const cc = tg && tg.pic && !shot && !WE ? await DB.get(`crop:${name}|${size}`).catch(() => null) : null; // the circle chosen for this song's cover (round 9)
  const cover = tg && tg.pic ? await picOf(new Blob([tg.pic], { type: imgMime(tg.pic) }), QCROP || cc).catch(() => null) : null;
  const buf = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(ab);
  if (cancelled()) return null;
  const t0 = performance.now(); let s;
  if (onStage) { onStage(buf); await new Promise(r => setTimeout(r, 30)); } // (the worker keeps the view drawing; without one the page analyses: in one go, or in slices for the next song)
  if (!(s = await analyseOff(buf, cancelled, () => onStage ? analyse(buf) : analyseSliced(buf, cancelled)))) return null;
  s.name = name; s.it = item; s.size = size; s.tg = tg; s.cover = cover; s.coverCrop = cover && cc || null; s.ms = performance.now() - t0;
  return { s, item };
}
function commitSong(p, start) { // a prepared song becomes the song (the one before stops)
  xfDrop(); hiLeave();
  if (song) { stopSrc(); playing = false; }
  const from = shot || q.has('at') ? null : hiTake(p.item, p.s.dur); // (the history: the song goes on from where it stopped)
  setSong(p); offset = from !== null ? from : Math.min(startAt, song.dur);
  if (from !== null) HI.msg = tr('hi_from').replace('{t}', fmt(from));
  const s = song;
  if (q.has('trace')) { const Lf = s.loud, nI = Lf.I.length - 1; console.log(`analysed ${s.name}: ${s.dur.toFixed(1)} s in ${s.ms.toFixed(0)} ms (${s.via || 'page'}), ${s.auto.bpm.toFixed(2)} BPM (scan ${s.bpm0.toFixed(2)}, ${s.grid ? 'steady grid' : 'tracked'}), ${s.auto.beats.length} beats, clock ${s.map.bpm.toFixed(2)} BPM ${meter().label} first downbeat on quarter ${s.map.first}, ${s.kicks.length} kicks, ${s.hits.length} hits, first clip L ${s.clip0[0]} R ${s.clip0[1]}, I ${Lf.I[nI].toFixed(2)} LUFS, LRA ${Lf.LRA[nI].toFixed(2)} LU, TP ${Lf.tp[Lf.tp.length - 1].toFixed(2)} dBTP`); }
  if (shot) { tlRender(); document.documentElement.dataset.ready = '1'; } else if (start) play(); else msSync(true);
}
function setSong(p) { // the song, its title and cover, its row in the list, its lyrics, the system's media info
  const s = p.s, tg = s.tg, item = p.item;
  song = s; dropEl.hidden = true; if (!panelEl.hidden) panelSync(); // the panel shows the song's tempo
  NOW = { title: tg && tg.title || stripExt(s.name), artist: tg && tg.artist || '', album: tg && tg.album || '', cover: s.cover };
  if (item) { PL.curId = item.id; item.dur = s.dur; if (tg && tg.title) { item.title = tg.title; item.artist = tg.artist; } PL.msg = ''; hiTouch(item, s); plChanged(); }
  lyrFor(s); s.phrP = phrLoad(s); prjPending(s); // (the song's phrase edits: 70-phrases.js; a project dropped with it: 74-project.js)
}

