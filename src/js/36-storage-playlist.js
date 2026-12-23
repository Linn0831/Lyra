// ---------- kept in this browser (IndexedDB, else localStorage without file handles or pictures): the queue as it was, the saved lists, His
// picture. A browser page cannot reopen a file by its path, so a list keeps each song's name, size, title, length and, in Chrome / Edge, the
// file handle the browser gave when the song was added (it reopens after one Allow). The songs themselves are never copied anywhere ----------
const DB = (() => {
  let p = null; const LS = 'lyra-db-';
  const open = () => p || (p = new Promise((res, rej) => { if (!window.indexedDB) return rej(new Error('no IndexedDB'));
    const r = indexedDB.open('lyra', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = (mode, fn) => open().then(d => new Promise((res, rej) => { const t = d.transaction('kv', mode), rq = fn(t.objectStore('kv'));
    t.oncomplete = () => res(rq && rq.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }));
  const plain = v => JSON.parse(JSON.stringify(v, (k, x) => k === 'handle' || x instanceof Blob ? undefined : x));
  return {
    get: k => tx('readonly', s => s.get(k)).catch(() => { try { return JSON.parse(localStorage.getItem(LS + k)) ?? undefined; } catch (e) { return undefined; } }),
    set: (k, v) => tx('readwrite', s => s.put(v, k)).catch(() => tx('readwrite', s => s.put(plain(v), k))) // (a handle this browser cannot keep: without it)
      .catch(() => { if (k !== 'image') localStorage.setItem(LS + k, JSON.stringify(plain(v))); }),
    del: k => tx('readwrite', s => s.delete(k)).catch(() => { localStorage.removeItem(LS + k); }),
  };
})();

// ---------- the playlist (round 7, L): songs added together (drop several, O, or ADD SONGS) play one after another, in order or shuffled, the
// whole list or one song on repeat. A song is decoded and analysed when it comes up (one at a time: a song's analysis holds ~100 MB). N / ⇧N:
// next / previous ----------
const PL = { items: [], curId: 0, order: 'seq', repeat: 'off', shuf: null, nid: 1, msg: '' };
const AUDIO_EXT = /\.(mp3|wav|wave|flac|ogg|oga|opus|m4a|mp4|aac|aif|aiff|weba|webm)$/i, IMG_EXT = /\.(png|jpe?g|gif|webp|bmp|avif)$/i;
const isAudio = f => /^audio\//.test(f.type) || AUDIO_EXT.test(f.name), isImage = f => /^image\//.test(f.type) || IMG_EXT.test(f.name), isList = f => /\.json$/i.test(f.name);
const stripExt = n => String(n || '').replace(/\.[^.]+$/, '');
const plHas = it => !!it.file; // the file is open in this page (picked, dropped, or reopened through its handle)
let plLoading = '', plSaveT = 0;
function plIdx(id = PL.curId) { return PL.items.findIndex(it => it.id === id); }
const plStartId = () => { const c = PL.items[plIdx()], it = c && plHas(c) ? c : PL.items.find(plHas); return it ? it.id : 0; }; // what a bare Play starts: the list's current song (where the last visit stopped), else its first open one
function plAdd(entries, play) { // entries: [{ file, handle }] -> the end of the list; play: start the first of them
  const added = entries.map(({ file, handle }) => ({ id: PL.nid++, name: file.name, size: file.size, mod: file.lastModified || 0, title: '', artist: '', dur: 0, file, handle: handle || null }));
  PL.items.push(...added); PL.shuf = null;
  for (const it of added) plScan(it);
  plChanged(); if (play && added.length) plPlay(added[0].id);
}
async function plScan(it) { // tags (the title and artist for the list) and the length, without decoding the song
  try { const t = await tagsOf(fileReader(it.file), it.file.size); it.title = t.title; it.artist = t.artist; } catch (e) { /* no tags */ }
  if (!it.dur && window.Audio && window.URL) await new Promise(res => { const a = new Audio(), u = URL.createObjectURL(it.file); a.preload = 'metadata';
    const end = () => { if (isFinite(a.duration) && a.duration > 0) it.dur = a.duration; URL.revokeObjectURL(u); a.removeAttribute('src'); res(); };
    a.onloadedmetadata = end; a.onerror = end; setTimeout(end, 8000); a.src = u; });
  plChanged();
}
async function plPlay(id, quiet = false) {
  const it = PL.items[plIdx(id)]; if (!it) return false;
  if (XF.arm && XF.arm.id === id && !xp) { xfCommit(); return true; } // the next song, already scheduled (it starts now, the old one fading out)
  if (XF.pre && XF.pre.id === id && !xp && !busy) { // the next song, prepared (or being prepared): no wait to decode
    const pre = XF.pre, p = pre.p || (pre.promise && await pre.promise);
    if (p && XF.pre === pre && p.s !== song) { commitSong(p, true); return true; }
  }
  if (song && PL.curId === id && song.it === it) { offset = 0; if (!xp) play(); return true; } // the same song: from the top
  if (!plHas(it) && !(await plReopen(it, false))) { PL.msg = tr('pl_missing_row'); plSync(); return false; }
  return load(() => it.file.arrayBuffer(), it.name, true, it, quiet);
}
function plSeq() { // the play order (ids)
  if (PL.order !== 'shuffle') return PL.items.map(it => it.id);
  if (!PL.shuf || PL.shuf.length !== PL.items.length || PL.shuf.some(id => plIdx(id) < 0)) plShuffle();
  return PL.shuf;
}
function plShuffle(avoid = 0) { // a new shuffled order, the song playing first (or, starting over, any song but the one just heard)
  const ids = PL.items.map(it => it.id); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  const c = ids.indexOf(PL.curId); if (!avoid && c > 0) { ids.splice(c, 1); ids.unshift(PL.curId); }
  if (avoid && ids.length > 1 && ids[0] === avoid) [ids[0], ids[1]] = [ids[1], ids[0]];
  PL.shuf = ids;
}
function plNextId(dir, auto) { // the song after (dir 1) or before (-1) the current one, skipping songs not open; 0: none (the end, repeat off)
  if (!PL.items.length) return 0;
  if (auto && PL.repeat === 'one' && plIdx() >= 0) return PL.curId;
  let seq = plSeq(), pos = seq.indexOf(PL.curId);
  for (let tries = 0; tries < 2 * seq.length + 1; tries++) {
    pos += dir;
    if (pos >= seq.length || pos < 0) {
      if (PL.repeat === 'off' && auto) return 0;
      if (PL.order === 'shuffle' && pos >= seq.length) { plShuffle(PL.curId); seq = PL.shuf; }
      pos = (pos + seq.length) % seq.length;
    }
    const it = PL.items[plIdx(seq[pos])]; if (it && (plHas(it) || it.handle)) return it.id;
  }
  return 0;
}
function plStep(dir, auto = false) { // (the song played out: the one prepared, if the list is as it was)
  const pre = XF.pre, id = dir === 1 && auto && pre && pre.id && pre.sig === plSig() ? pre.id : plNextId(dir, auto);
  if (id) plPlay(id, auto);
}
function plEnded() { if (PL.items.length && !xp) setTimeout(() => plStep(1, true), 0); } // the song played out: the next, as the order and repeat say
function plChanged() { // the list changed: redraw it, keep it (debounced)
  plSync(); clearTimeout(plSaveT); plSaveT = setTimeout(() => { if (!shot && !q.has('preview')) DB.set('queue', plSnap()).catch(() => {}); }, 400);
}
const plSnap = (name = '') => ({ format: 'lyra-playlist', version: 1, name, order: PL.order, repeat: PL.repeat, cur: plIdx(),
  items: PL.items.map(it => ({ name: it.name, size: it.size, mod: it.mod, title: it.title, artist: it.artist, dur: Math.round(it.dur * 10) / 10, ...(it.handle ? { handle: it.handle } : {}) })) });
function plRestore(s) { // a kept or imported list -> the list (the songs not open until reopened or found again)
  if (!s || s.format !== 'lyra-playlist' || !Array.isArray(s.items)) return false;
  const str = (v, n = 400) => String(v == null ? '' : v).slice(0, n), num = v => isFinite(+v) && +v > 0 ? +v : 0;
  PL.items = s.items.slice(0, 5000).filter(x => x && x.name).map(x => ({ id: PL.nid++, name: str(x.name), size: num(x.size), mod: num(x.mod), title: str(x.title), artist: str(x.artist),
    dur: num(x.dur), file: null, handle: x.handle && typeof x.handle.getFile === 'function' ? x.handle : null }));
  PL.order = s.order === 'shuffle' ? 'shuffle' : 'seq'; PL.repeat = ['off', 'all', 'one'].includes(s.repeat) ? s.repeat : 'off'; PL.shuf = null;
  const c = PL.items[s.cur | 0]; PL.curId = c ? c.id : 0;
  if (song && song.it) { const m = PL.items.find(it => it.name === song.it.name && it.size === song.it.size); if (m) { m.file = song.it.file; song.it = m; PL.curId = m.id; } } // the song playing stays the one playing
  return true;
}
async function plReopen(it, ask) { // a song's file again from its handle (Chrome / Edge): silently if already allowed; ask: from a click, may show the browser's prompt
  if (!it.handle) return false;
  try {
    let st = await it.handle.queryPermission({ mode: 'read' });
    if (st !== 'granted' && ask) st = await it.handle.requestPermission({ mode: 'read' });
    if (st !== 'granted') return false;
    const f = await it.handle.getFile(); if (it.size && f.size !== it.size) return false; // changed or replaced since: found again by hand
    it.file = f; return true;
  } catch (e) { if (ask) throw e; return false; }
}
async function plReconnect() { // RECONNECT: one Allow per click where the browser asks each file (a prompt needs a click of its own)
  let k = 0;
  for (const it of PL.items) { if (plHas(it) || !it.handle) continue;
    try { if (await plReopen(it, true)) k++; else break; } catch (e) { PL.msg = tr('pl_more').replace('{k}', k); plChanged(); return; } }
  PL.msg = tr('pl_found').replace('{k}', k).replace('{m}', k + PL.items.filter(it => !plHas(it)).length); plChanged();
}
function plMatch(entries) { // FIND FILES: picked files -> the songs not open, by name and size (then name alone)
  let k = 0; const miss = () => PL.items.filter(it => !plHas(it));
  for (const pass of [1, 0]) for (const it of miss()) { const e = entries.find(x => !x.used && x.file.name === it.name && (!pass || !it.size || x.file.size === it.size));
    if (e) { e.used = true; it.file = e.file; it.size = e.file.size; if (e.handle) it.handle = e.handle; k++; } }
  const before = miss().length + k; PL.msg = tr('pl_found').replace('{k}', k).replace('{m}', before); plChanged();
  return entries.filter(x => !x.used);
}
async function pickFiles(kind) { // [{ file, handle }] from the browser's chooser (handles where it has them); kind: 'any' | 'audio' | 'image' | 'list'
  const acc = { audio: ['audio/*', ['.mp3', '.wav', '.flac', '.ogg', '.opus', '.m4a', '.aac', '.aiff']], image: ['image/*', ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp']], list: ['application/json', ['.json']], lyrics: ['text/plain', ['.lrc', '.srt', '.ass', '.ssa']], model: ['model/gltf-binary', ['.glb', '.gltf']] };
  const kinds = kind === 'any' ? ['audio', 'image', 'list', 'lyrics', 'model'] : [kind], many = kind !== 'image' && kind !== 'list' && kind !== 'lyrics' && kind !== 'model';
  const w = pwAt(); // (the window that was clicked: the settings may be in one of their own)
  if (w.showOpenFilePicker) {
    try { const hs = await w.showOpenFilePicker({ multiple: many, types: kinds.map(k => ({ description: k, accept: { [acc[k][0]]: acc[k][1] } })) });
      return Promise.all(hs.map(async h => ({ file: await h.getFile(), handle: h }))); }
    catch (e) { if (e && e.name === 'AbortError') return []; /* else: the plain chooser */ }
  }
  return new Promise(res => { const inp = w.document.createElement('input'); inp.type = 'file'; inp.multiple = many; inp.accept = kinds.map(k => [acc[k][0], ...acc[k][1]].join(',')).join(',');
    inp.addEventListener('change', () => res(Array.from(inp.files || []).map(file => ({ file, handle: null })))); inp.click(); });
}
async function takeFiles(entries, play = true) { // dropped or chosen files: songs into the list, a picture onto the disc, a .json list, project, scene or preset opened, a look's .toml put on, .lrc lyrics to their songs
  const lk = WE ? null : entries.find(e => /\.toml$/i.test(e.file.name)); if (lk) { await lcTakeFile(lk.file); if (entries.length === 1) return; } // (a look's settings file: 85-look-config.js)
  const au = entries.filter(e => isAudio(e.file)), im = entries.filter(e => isImage(e.file) && !isAudio(e.file)), js = entries.filter(e => isList(e.file)), ly = entries.filter(e => isLyricFile(e.file.name)), md = entries.filter(e => /\.(glb|gltf)$/i.test(e.file.name));
  if (md.length && !WE) await g3Take(md[md.length - 1].file); // (a glTF model: the 3D layer, 80-gl3d.js)
  if (ly.length) await lyrTake(ly, au); // (before the songs: a song dropped with its .lrc shows it from its first line)
  if (im.length) await setUserPic(im[im.length - 1].file, im[im.length - 1].file.name);
  for (const e of js) { let o = null; try { o = JSON.parse((await e.file.text()).replace(/^\uFEFF/, '')); } catch (x) { /* not JSON */ }
    if (o && o.format === 'lyra-project') await prjTake(o, au); else if (o && o.format === 'lyra-scene') sceneTake(o); else if (o && o.format === 'lyra-preset' && !WE) presetTake(o, e.file.name); else await plImport(e.file); } // (a project file: 74-project.js; a scene: 79-scene.js; a preset: 61-panel-window.js; else a list)
  const rest = PL.items.some(it => !plHas(it)) ? plMatch(au) : au; // a song that was missing from the list is found again first
  if (rest.length) plAdd(rest, play);
  if (!au.length && !im.length && !js.length && !ly.length && !md.length && entries.length) note(() => [tr('d_fail'), `${entries[0].file.name} · ${tr('d_fail_s')}`]);
}
async function plImport(file) { // a .json list exported before -> the list (and kept under its name)
  let s = null; try { s = JSON.parse(await file.text()); } catch (e) { /* not JSON */ }
  if (!s || !plRestore(s)) { PL.msg = tr('pl_bad'); plSync(); return; }
  const name = String(s.name || stripExt(file.name)).slice(0, 80); const lists = (await DB.get('lists')) || {}; lists[name] = plSnap(name); await DB.set('lists', lists);
  PL.msg = tr('pl_opened').replace('{name}', name).replace('{m}', PL.items.filter(it => !plHas(it)).length).replace('{n}', PL.items.length); plChanged(); plListsSync();
}
function plExport(snap) { // a list as a .json file to keep or share (names, sizes, titles, order; no songs, no paths, no file handles)
  const o = { ...snap, items: snap.items.map(({ handle, ...x }) => x) }; delete o.cur;
  const u = URL.createObjectURL(new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' })), l = document.createElement('a');
  l.href = u; l.download = `${(snap.name || 'lyra-playlist').replace(/[\\/:*?"<>|]+/g, '_')}.json`; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}

