// ---------- the play history (round 9, L > HISTORY): the songs played, newest first, each with where it stopped, kept in this browser by
// itself (IndexedDB, as the queue). A song goes on from where it stopped: the one last heard, the first time it is played after the page
// opens again (Space, Play or a click on it; where the browser asks for the file again, after RECONNECT or adding it again), and any song
// from a click on its row in HISTORY. Any other click on a playlist row starts the song from the top, as before; so does a song the list
// comes to by itself. Kept: the file's name and size, the title and artist, the length, when it was last played, how often, where it stopped
// (and, in Chrome / Edge, the handle that reopens the file). Never a song, never a path. hist = 0 (the box in the panel): nothing more is
// recorded, nothing continues by itself; what is kept stays until CLEAR ----------
const HI = { items: [], cur: null, resume: null, saveT: 0, msg: '' }; // items: [{ name, size, title, artist, dur, pos, at, n, handle }]; cur: the loaded song's entry; resume: { key, pos }
const HIMAX = 300, hiKey = e => `${e.name}|${e.size}`;
const hiCan = e => e.pos > 5 && e.dur > 0 && e.pos < e.dur - 10; // worth going on from: not the first seconds, not the last
function hiSave(now) { // (debounced; at once as the page goes away)
  clearTimeout(HI.saveT); const go = () => { if (!shot && !WE && !q.has('preview')) DB.set('history', { format: 'lyra-history', version: 1, items: HI.items }).catch(() => {}); };
  if (now) go(); else HI.saveT = setTimeout(go, 800);
}
async function hiLoad() { // what was kept; the song last heard goes on the first time it is played
  const s = await DB.get('history').catch(() => null); if (!s || s.format !== 'lyra-history' || !Array.isArray(s.items)) return;
  const str = (v, n = 400) => String(v == null ? '' : v).slice(0, n), num = v => isFinite(+v) && +v > 0 ? +v : 0;
  const kept = s.items.slice(0, HIMAX).filter(x => x && x.name).map(x => ({ name: str(x.name), size: num(x.size), title: str(x.title), artist: str(x.artist), dur: num(x.dur), pos: num(x.pos), at: num(x.at), n: num(x.n) || 1,
    handle: x.handle && typeof x.handle.getFile === 'function' ? x.handle : null }));
  HI.items = [...HI.items, ...kept.filter(x => !HI.items.some(e => hiKey(e) === hiKey(x)))].slice(0, HIMAX); // (a song played since the page opened stays first)
  const e = kept[0]; if (e && opt.hist && hiCan(e) && !HI.cur) HI.resume = { key: hiKey(e), pos: e.pos };
  plSync();
}
function hiTake(item, dur) { // a song is coming up: where it starts (null: from the top)
  const r = HI.resume; if (!r || !item || r.key !== hiKey(item)) return null;
  HI.resume = null; return r.pos > 5 && r.pos < dur - 10 ? r.pos : null;
}
function hiLeave(done) { // the loaded song is going: where it stopped (done: it played out, so the top)
  const e = HI.cur; if (!e) return; HI.cur = null;
  if (song) { e.pos = done ? 0 : Math.round(audioPos() * 10) / 10; hiSave(); }
}
function hiTouch(item, s) { // a song came up: first in the history
  if (HI.resume && item && HI.resume.key === hiKey(item)) HI.resume = null; // (it started some other way: from the top)
  if (!item || !opt.hist || shot || WE) return;
  const k = hiKey(item), i = HI.items.findIndex(e => hiKey(e) === k), old = i >= 0 ? HI.items.splice(i, 1)[0] : null;
  const e = { name: item.name, size: item.size, title: item.title || '', artist: item.artist || '', dur: Math.round(s.dur * 10) / 10, pos: old ? old.pos : 0, at: Date.now(), n: (old ? old.n : 0) + 1,
    handle: item.handle || (old && old.handle) || null };
  HI.items.unshift(e); if (HI.items.length > HIMAX) HI.items.length = HIMAX;
  HI.cur = e; hiSave();
}
function hiTick(now) { // (four times a second, and as the page goes away): where the song is, kept as it moves
  const e = HI.cur; if (!e || !song || xp) return;
  const p = Math.round(audioPos() * 10) / 10;
  if (Math.abs(p - e.pos) >= (playing && !now ? 5 : 0.05)) { e.pos = p; hiSave(now); if (!playing) plSync(); }
}
async function hiPlay(k) { // a click on a row: that song, from where it stopped
  const e = HI.items.find(x => hiKey(x) === k); if (!e || busy || xp) return;
  let it = PL.items.find(x => hiKey(x) === k);
  if (it && song && song.it === it) { if (!playing) play(); return; } // the song loaded: it goes on
  try {
    if (!it) { // no longer in the list: back at its end, where the browser can still open the file
      const tmp = { handle: e.handle, size: e.size, file: null }; if (!(await plReopen(tmp, true))) throw new Error('not open');
      plAdd([{ file: tmp.file, handle: e.handle }], false); it = PL.items[PL.items.length - 1];
    } else if (!plHas(it) && !(await plReopen(it, true))) throw new Error('not open');
  } catch (err) { HI.msg = tr('pl_missing_row'); plSync(); return; }
  xfDrop(); HI.resume = hiCan(e) ? { key: k, pos: e.pos } : null; HI.msg = ''; plPlay(it.id);
}
if (!WE) { addEventListener('pagehide', () => hiTick(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) hiTick(true); }); }

// the panel (L), at the left like the export panel (one of the two at a time)
const lpanelEl = document.getElementById('lpanel');
let plDragId = 0;
const fmtL = s => s >= 3600 ? `${Math.floor(s / 3600)}:${fmt(s % 3600).padStart(5, '0')}` : fmt(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function plBuild() {
  const sel = (id, items) => `<select id="l_${id}">${items.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>`;
  lpanelEl.innerHTML = `<h4>${tr('s_list')}</h4>`
    + `<div class="pctl"><button id="l_prev" title="${tr('pl_prev')}">⏮</button><button id="l_play" title="${tr('pl_play')}">▶</button><button id="l_next" title="${tr('pl_next')}">⏭</button></div>`
    + `<label><span>${tr('l_order')}</span>${sel('order', [['seq', tr('o_seq')], ['shuffle', tr('o_shuffle')]])}<output></output></label>`
    + `<label><span>${tr('l_repeat')}</span>${sel('repeat', [['off', tr('o_rep_off')], ['all', tr('o_rep_all')], ['one', tr('o_rep_one')]])}<output></output></label>`
    + `<label><span>${tr('l_xfunit')}</span>${sel('xfunit', [['s', tr('o_xfu_s')], ['bar', tr('o_xfu_bar')]])}<output></output></label>`
    + `<label id="l_xfsec"><span>${tr('l_xfade')}</span><input type="range" id="l_xfade" min="0" max="60" step="1"><output></output></label>`
    + `<label id="l_xfbar"><span>${tr('l_xfade')}</span><input type="range" id="l_xfbars" min="1" max="32" step="1"><output></output></label><div class="val" id="l_xfv"></div>`
    + `<label><span>${tr('l_xfdip')}</span><input type="range" id="l_xfdip" min="0" max="60" step="1"><output></output></label><div class="val" id="l_xfdv"></div>`
    + '<small id="l_sum"></small><ol id="l_list"></ol>'
    + `<div class="row2"><button id="l_add">${tr('b_add')}</button><button id="l_clear">${tr('b_clear')}</button></div>`
    + `<div class="row2" id="l_missrow"><button id="l_reconnect">${tr('b_reconnect')}</button><button id="l_find">${tr('b_find')}</button></div>`
    + '<small id="l_msg" class="msg"></small>'
    + `<h4>${tr('s_saved')}</h4>`
    + `<div class="row2"><input type="text" id="l_name" spellcheck="false" maxlength="80" placeholder="${tr('ph_listname')}"><button id="l_save">${tr('b_save')}</button></div>`
    + `<div class="row2"><select id="l_lists"></select><button id="l_open">${tr('b_open')}</button></div>`
    + `<div class="row2"><button id="l_del">${tr('b_delete')}</button><button id="l_exp">${tr('b_export')}</button></div>`
    + `<div class="row2"><button id="l_imp">${tr('b_import')}</button><span></span></div>`
    + `<small>${tr('pl_note')}</small>`
    + `<h4>${tr('s_hist')}</h4><div class="chk one"><label><input type="checkbox" id="l_hist"><span>${tr('c_hist')}</span></label></div>`
    + '<small id="l_hnone"></small><ol id="l_hlist"></ol>'
    + `<div class="row2"><button id="l_hclear">${tr('b_clear')}</button><span></span></div>`
    + '<small id="l_hmsg" class="msg"></small>'
    + `<small>${tr('x_hist')}</small>`;
  const $ = id => document.getElementById('l_' + id), on = (id, ev, fn) => $(id).addEventListener(ev, e => { fn(e); if (e.target.type !== 'text') e.target.blur(); });
  on('prev', 'click', () => plStep(-1)); on('next', 'click', () => plStep(1));
  on('play', 'click', () => { if (song && (playing || songOn())) togglePlay(); else { const id = plIdx() >= 0 ? PL.curId : plNextId(1, false) || (PL.items[0] && PL.items[0].id); if (id) plPlay(id); } });
  on('order', 'change', e => { PL.order = e.target.value; PL.shuf = null; plChanged(); });
  on('repeat', 'change', e => { PL.repeat = e.target.value; plChanged(); });
  $('xfade').addEventListener('input', e => { setOpt('xfade', e.target.value); plSync(); }); // (a slider: it keeps the focus while it is dragged)
  $('xfbars').addEventListener('input', e => { setOpt('xfbars', e.target.value); plSync(); }); $('xfdip').addEventListener('input', e => { setOpt('xfdip', e.target.value); plSync(); });
  on('xfunit', 'change', e => { setOpt('xfunit', e.target.value); plSync(); });
  on('add', 'click', async () => takeFiles(await pickFiles('audio'), !song));
  on('clear', 'click', () => { if (PL.items.length && confirm(tr('pl_confirm_clear'))) { PL.items = []; PL.curId = 0; PL.shuf = null; PL.msg = ''; plChanged(); } });
  on('reconnect', 'click', () => plReconnect());
  on('find', 'click', async () => { const rest = plMatch(await pickFiles('audio')); if (rest.length) plAdd(rest, false); });
  on('save', 'click', async () => { const name = $('name').value.trim() || stripExt(PL.items[0] ? PL.items[0].name : 'list'); if (!PL.items.length) return;
    const lists = (await DB.get('lists')) || {}; lists[name] = plSnap(name); await DB.set('lists', lists); PL.msg = tr('pl_saved').replace('{name}', name); plSync(); plListsSync(name); });
  on('open', 'click', async () => { const name = $('lists').value, lists = (await DB.get('lists')) || {}; if (!lists[name] || !plRestore(lists[name])) return;
    for (const it of PL.items) if (!plHas(it)) await plReopen(it, false); // the ones already allowed open at once
    const m = PL.items.filter(it => !plHas(it)).length; PL.msg = tr('pl_opened').replace('{name}', name).replace('{m}', m).replace('{n}', PL.items.length); $('name').value = name; plChanged(); });
  on('del', 'click', async () => { const name = $('lists').value, lists = (await DB.get('lists')) || {}; if (!lists[name] || !confirm(tr('pl_confirm_del').replace('{name}', name))) return;
    delete lists[name]; await DB.set('lists', lists); plListsSync(); });
  on('exp', 'click', async () => { const name = $('lists').value, lists = (await DB.get('lists')) || {}; plExport(lists[name] || plSnap($('name').value.trim())); });
  on('imp', 'click', async () => { const [e] = await pickFiles('list'); if (e) await plImport(e.file); });
  const list = $('list'), rowId = e => { const li = e.target.closest && e.target.closest('li'); return li ? +li.dataset.id : 0; };
  list.addEventListener('click', e => { const id = rowId(e); if (!id) return;
    if (e.target.classList.contains('x')) { const i = plIdx(id); PL.items.splice(i, 1); if (PL.curId === id) PL.curId = 0; PL.shuf = null; plChanged(); return; }
    plPlay(id); });
  list.addEventListener('dragstart', e => { plDragId = rowId(e); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'lyra-row'); });
  list.addEventListener('dragover', e => { if (plDragId) { e.preventDefault(); e.stopPropagation(); } });
  list.addEventListener('drop', e => { if (!plDragId) return; e.preventDefault(); e.stopPropagation(); const to = rowId(e), a = plIdx(plDragId); plDragId = 0;
    if (!to || a < 0) return; const [it] = PL.items.splice(a, 1); PL.items.splice(plIdx(to) + (plIdx(to) >= a ? 1 : 0), 0, it); plChanged(); });
  list.addEventListener('dragend', () => { plDragId = 0; });
  on('hist', 'change', e => { setOpt('hist', e.target.checked ? 1 : 0); if (!opt.hist) { HI.cur = null; HI.resume = null; } else if (song && song.it && !HI.cur) hiTouch(song.it, song); plSync(); });
  on('hclear', 'click', () => { if (HI.items.length && confirm(tr('hi_confirm_clear'))) { HI.items = []; HI.cur = null; HI.resume = null; HI.msg = ''; hiSave(true); plSync(); } });
  $('hlist').addEventListener('click', e => { const li = e.target.closest && e.target.closest('li'), k = li ? li.dataset.k : ''; if (!k) return;
    if (e.target.classList.contains('x')) { HI.items = HI.items.filter(x => hiKey(x) !== k); if (HI.cur && hiKey(HI.cur) === k) HI.cur = null; hiSave(); plSync(); return; }
    hiPlay(k); });
  plListsSync();
}
async function plListsSync(pickName) {
  const el = document.getElementById('l_lists'); if (!el) return; const lists = (await DB.get('lists')) || {}, names = Object.keys(lists).sort((a, b) => a.localeCompare(b));
  el.innerHTML = names.length ? names.map(n => `<option value="${esc(n)}">${esc(n)} (${lists[n].items.length})</option>`).join('') : `<option value="">${tr('pl_none')}</option>`;
  if (pickName && names.includes(pickName)) el.value = pickName;
  for (const id of ['l_open', 'l_del']) document.getElementById(id).disabled = !names.length;
}
function plSync() { // the panel shows the list
  if (lpanelEl.hidden) return;
  if (!lpanelEl.firstChild) plBuild();
  const $ = id => document.getElementById('l_' + id);
  $('order').value = PL.order; $('repeat').value = PL.repeat; $('xfade').value = opt.xfade; $('play').textContent = playing ? '❚❚' : '▶';
  $('xfunit').value = opt.xfunit; $('xfbars').value = opt.xfbars; $('xfdip').value = opt.xfdip; $('xfsec').hidden = opt.xfunit === 'bar'; $('xfbar').hidden = opt.xfunit !== 'bar';
  const xl = song ? xfLen(song) : 0; // (bars: the seconds for the song playing now, on its own tempo)
  $('xfv').textContent = opt.xfunit === 'bar' ? tr('o_xf_bars').replace('{n}', opt.xfbars) + (song ? ` · ${tr('o_xf_s').replace('{n}', xl.toFixed(1))}` : '') : opt.xfade ? tr('o_xf_s').replace('{n}', opt.xfade) : tr('o_xf_off');
  $('xfdv').textContent = opt.xfdip >= 60 ? tr('o_xfd_full') : tr('o_xfd_db').replace('{n}', opt.xfdip);
  const lk = it => `lrc:${it.name}|${it.size}`; // (which songs have lyrics: looked up once each)
  for (const it of PL.items) if (!it.lq && !LYM.has(lk(it))) { it.lq = 1; DB.get(lk(it)).then(v => { if (!LYM.has(lk(it))) LYM.set(lk(it), v || null); if (v) plSync(); }).catch(() => {}); }
  const miss = PL.items.filter(it => !plHas(it)).length, tot = PL.items.reduce((a, it) => a + (it.dur || 0), 0);
  $('sum').textContent = PL.items.length ? tr('pl_sum').replace('{n}', PL.items.length).replace('{dur}', fmtL(tot)) + (miss ? ' · ' + tr('pl_missing').replace('{m}', miss) : '') : tr('pl_empty');
  $('missrow').hidden = !miss; $('reconnect').hidden = !PL.items.some(it => !plHas(it) && it.handle);
  const html = PL.items.map((it, i) => { const nm = it.title ? (it.artist ? `${it.title} · ${it.artist}` : it.title) : stripExt(it.name);
    return `<li draggable="true" data-id="${it.id}" class="${it.id === PL.curId ? 'cur' : ''}${plHas(it) ? '' : ' miss'}" title="${esc(it.name)}${plHas(it) ? '' : ' · ' + esc(tr('pl_missing_row'))}">`
      + `<span class="n">${String(i + 1).padStart(2, '0')}</span><span class="t">${esc(nm)}${LYM.get(lk(it)) ? ` <i title="${esc(tr('ly_has'))}">♪</i>` : ''}</span><span class="d">${it.dur ? fmt(it.dur) : ''}</span><button class="x" title="${tr('pl_remove')}">×</button></li>`; }).join('');
  if ($('list').innerHTML !== html) $('list').innerHTML = html;
  $('msg').textContent = PL.msg;
  const hk = HI.cur ? hiKey(HI.cur) : ''; // the history: newest first; a song that can go on shows where it stopped
  const hh = HI.items.map((e, i) => { const k = hiKey(e), it = PL.items.find(x => hiKey(x) === k), can = it ? plHas(it) || !!it.handle : !!e.handle;
    const nm = e.title ? (e.artist ? `${e.title} · ${e.artist}` : e.title) : stripExt(e.name); let when = ''; try { when = e.at ? new Date(e.at).toLocaleString(LANG) : ''; } catch (err) { /* no such locale here */ }
    return `<li data-k="${esc(k)}" class="${k === hk ? 'cur' : ''}${can ? '' : ' miss'}" title="${esc(e.name)}${when ? ' · ' + esc(when) : ''}${e.n > 1 ? ` · ×${e.n}` : ''}${can ? '' : ' · ' + esc(tr('pl_missing_row'))}">`
      + `<span class="n">${String(i + 1).padStart(2, '0')}</span><span class="t">${esc(nm)}</span><span class="d">${k !== hk && hiCan(e) ? `${fmt(e.pos)} / ` : ''}${e.dur ? fmt(e.dur) : ''}</span><button class="x" title="${tr('pl_remove')}">×</button></li>`; }).join('');
  if ($('hlist').innerHTML !== hh) $('hlist').innerHTML = hh;
  $('hist').checked = !!opt.hist; $('hnone').textContent = HI.items.length ? '' : tr('hi_none'); $('hclear').disabled = !HI.items.length; $('hmsg').textContent = HI.msg;
}

