// ---------- the settings window: the panel (P) as a window to move by its title bar and size from its corner, with a tab for each
// of the panel's sections (and all of them, in columns when it is wide), a search over the settings, and the person's own
// settings sets ("my presets": the look as set now, kept by name, loaded, removed, written to a .json and read back). The panel's
// sections are found by their headings after the panel is built, so a section added there gets its tab without a change here ----------
const PWT = {
  en: { pw_title: 'SETTINGS', pw_all: 'all', pw_find: 'find a setting', pw_mine: 'my presets', pw_pick: 'load a preset…', pw_name: 'preset name', pw_save: 'save', pw_del: 'remove',
    pw_out: 'export', pw_in: 'import', pw_close: 'close (P)', pw_saved: 'saved “{name}”', pw_loaded: 'now “{name}”', pw_gone: 'removed “{name}”', pw_bad: 'not a Lyra preset file',
    pw_noname: 'give the preset a name', pw_hint: 'drag the title bar to move it, the corner to size it; double-click the title to put it back. A preset keeps the look, not the song\'s tempo, meter, offset or language' },
  'zh-Hans': { pw_title: '设置', pw_all: '全部', pw_find: '搜索设置', pw_mine: '我的方案', pw_pick: '换上一个方案…', pw_name: '方案名字', pw_save: '存', pw_del: '删除',
    pw_out: '导出', pw_in: '导入', pw_close: '关闭（P）', pw_saved: '已存“{name}”', pw_loaded: '已换成“{name}”', pw_gone: '已删除“{name}”', pw_bad: '不是 Lyra 的设置方案文件',
    pw_noname: '先给方案起个名字', pw_hint: '拖标题栏可移动，拖右下角可改大小；双击标题回到原位。方案只存画面，不存歌的速度、拍号、偏移和语言' },
  'zh-Hant': { pw_title: '設定', pw_all: '全部', pw_find: '搜尋設定', pw_mine: '我的方案', pw_pick: '換上一個方案…', pw_name: '方案名字', pw_save: '存', pw_del: '刪除',
    pw_out: '匯出', pw_in: '匯入', pw_close: '關閉（P）', pw_saved: '已存「{name}」', pw_loaded: '已換成「{name}」', pw_gone: '已刪除「{name}」', pw_bad: '不是 Lyra 的設定方案檔',
    pw_noname: '先給方案取個名字', pw_hint: '拖標題列可移動，拖右下角可改大小；雙擊標題回到原位。方案只存畫面，不存歌的速度、拍號、偏移和語言' },
  ja: { pw_title: '設定', pw_all: 'すべて', pw_find: '設定を検索', pw_mine: 'マイプリセット', pw_pick: 'プリセットを読み込む…', pw_name: 'プリセット名', pw_save: '保存', pw_del: '削除',
    pw_out: '書き出し', pw_in: '読み込み', pw_close: '閉じる（P）', pw_saved: '「{name}」を保存', pw_loaded: '「{name}」に切り替え', pw_gone: '「{name}」を削除', pw_bad: 'Lyra のプリセットファイルではありません',
    pw_noname: 'プリセットに名前を付けてください', pw_hint: 'タイトルバーをドラッグで移動、右下の角でサイズ変更；タイトルをダブルクリックで元の位置へ。プリセットは見た目だけを保存し、曲のテンポ・拍子・オフセット・言語は含みません' },
};
for (const l in PWT) Object.assign(I18N[l], PWT[l]);
// my presets, kept in the browser: { name: { setting: value } }. The song's own clock (meter, tempo, offset), the language, the
// crossfade and the history stay out, so a preset changes how it looks and nothing else
const PRESET_SKIP = ['lang', 'meter', 'group', 'sub', 'bpm', 'offset', 'hist', 'xfade', 'xfunit', 'xfbars', 'xfdip'], PRESET_KEY = 'lyra.presets';
const presetKeys = () => Object.keys(PDEF).filter(k => !PRESET_SKIP.includes(k));
function presetAll() { try { const o = JSON.parse(localStorage.getItem(PRESET_KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (_) { return {}; } }
function presetKeep(all) { localStorage.setItem(PRESET_KEY, JSON.stringify(all)); }
const presetName = n => String(n == null ? '' : n).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, 40);
function presetSave(name) {
  name = presetName(name); if (!name) throw new Error(tr('pw_noname'));
  const all = presetAll(); all[name] = Object.fromEntries(presetKeys().map(k => [k, opt[k]])); presetKeep(all); return name;
}
function presetUse(settings) { // a preset's settings onto the player (each made valid; unknown ones and the song's clock left out)
  const sens0 = opt.sens, took = [];
  for (const k of presetKeys()) if (settings && settings[k] !== undefined) { opt[k] = pFix(k, settings[k]); took.push(k); }
  savedFx = opt.fx; if (song && opt.sens !== sens0) react(song);
  setOpt('width', opt.width); // (saves, and redraws the panel)
  return took;
}
function presetLoad(name) { const p = presetAll()[name]; if (!p) throw new Error(`no preset "${name}"`); presetUse(p); return name; }
function presetDelete(name) { const all = presetAll(); if (!all[name]) throw new Error(`no preset "${name}"`); delete all[name]; presetKeep(all); return name; }
function presetFile(name) { const p = presetAll()[name]; if (!p) throw new Error(`no preset "${name}"`); return { format: 'lyra-preset', version: 1, name, settings: p }; }
function presetRead(data, fallback = 'preset') { // a preset file (or a bare { setting: value } object) -> saved under its name
  const o = typeof data === 'string' ? JSON.parse(data) : data;
  const s = o && o.format === 'lyra-preset' ? o.settings : o && !o.format ? o : null;
  if (!s || typeof s !== 'object' || Array.isArray(s)) throw new Error(tr('pw_bad'));
  const keep = Object.fromEntries(presetKeys().filter(k => s[k] !== undefined).map(k => [k, pFix(k, s[k])]));
  if (!Object.keys(keep).length) throw new Error(tr('pw_bad'));
  const name = presetName(o.name) || presetName(fallback) || 'preset', all = presetAll(); all[name] = keep; presetKeep(all); return name;
}
function presetTake(o, file) { // a preset file dropped onto the player: kept under its name and put on the player
  try { const n = presetRead(o, String(file || '').replace(/(\.lyra-preset)?\.json$/i, '')); presetLoad(n); PW.cur = n; pwKeep(); pwMsg = tr('pw_loaded').replace('{name}', n);
    note(() => [tr('pw_mine'), tr('pw_loaded').replace('{name}', n)]); } catch (e) { note(() => [tr('pw_mine'), e.message]); }
}
// the window
let PW = (() => { try { return Object.assign({ tab: 'all', q: '' }, JSON.parse(!WE && localStorage.getItem('lyra.pwin') || '{}')); } catch (_) { return { tab: 'all', q: '' }; } })(), pwMsg = '';
function pwKeep() { try { localStorage.setItem('lyra.pwin', JSON.stringify(PW)); } catch (_) {} }
function pwPlace() { // the window where it was put (kept inside the view), at the size it was given
  if (WE || !panelEl.style) return;
  const vw = innerWidth || 1280, vh = innerHeight || 720;
  if (PW.w) panelEl.style.width = Math.min(vw - 8, Math.max(260, PW.w)) + 'px'; else panelEl.style.width = '';
  if (PW.h) panelEl.style.height = Math.min(vh - 8, Math.max(160, PW.h)) + 'px'; else panelEl.style.height = '';
  if (PW.x !== undefined) { panelEl.style.left = Math.max(0, Math.min(vw - 120, PW.x)) + 'px'; panelEl.style.top = Math.max(0, Math.min(vh - 40, PW.y)) + 'px'; panelEl.style.right = 'auto'; }
  else { panelEl.style.left = ''; panelEl.style.top = ''; panelEl.style.right = ''; }
}
function pwDress() { // called at the end of panelBuild: the title bar on top, the panel's sections in a scrolling body, one tab each
  if (WE || !panelEl.querySelector || !panelEl.childNodes) return;
  const esc = x => String(x).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), body = document.createElement('div'); body.className = 'pwbody';
  let sec = null; const secs = [];
  for (const el of Array.from(panelEl.childNodes)) {
    if (el.nodeName === 'H4') { sec = document.createElement('section'); sec.dataset.tab = String(secs.length); secs.push(el.textContent); body.appendChild(sec); }
    else if (!sec || el.id === 'o_reset') { sec = null; } // (the reset button and the note under it close the last section: shown under every tab)
    (sec || body).appendChild(el);
  }
  const names = presetAll(), head = document.createElement('div'); head.className = 'pwhead';
  head.innerHTML = `<div class="pwtitle"><b>${tr('pw_title')}</b><input id="pw_q" type="text" placeholder="${tr('pw_find')}" value="${esc(PW.q || '')}" spellcheck="false"><button id="pw_x" title="${tr('pw_close')}">×</button></div>`
    + `<div class="pwtabs">${[['all', tr('pw_all')], ...secs.map((s, i) => [String(i), s])].map(([k, s]) => `<button data-tab="${k}"${String(PW.tab) === k ? ' class="on"' : ''}>${esc(s)}</button>`).join('')}</div>`
    + `<div class="pwmine"><select id="pw_list"><option value="">${tr('pw_pick')}</option>${Object.keys(names).map(n => `<option value="${esc(n)}"${PW.cur === n ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`
    + `<input id="pw_name" type="text" size="10" placeholder="${tr('pw_name')}" spellcheck="false"><button id="pw_save">${tr('pw_save')}</button><button id="pw_del">${tr('pw_del')}</button><button id="pw_out">${tr('pw_out')}</button><button id="pw_in">${tr('pw_in')}</button></div>`
    + `<small id="pw_msg">${esc(pwMsg || tr('pw_hint'))}</small>`;
  panelEl.append(head, body);
  if (String(PW.tab) !== 'all' && +PW.tab >= secs.length) PW.tab = 'all';
  pwShow(); pwPlace();
  const $ = id => panelEl.querySelector('#' + id), say = m => { pwMsg = m; const e = $('pw_msg'); if (e) e.textContent = m || tr('pw_hint'); };
  for (const b of panelEl.querySelectorAll('.pwtabs button')) b.addEventListener('click', () => { PW.tab = b.dataset.tab; pwKeep(); for (const x of panelEl.querySelectorAll('.pwtabs button')) x.classList.toggle('on', x === b); pwShow(); });
  $('pw_q').addEventListener('input', e => { PW.q = e.target.value; pwShow(); });
  $('pw_x').addEventListener('click', () => { panelEl.hidden = true; });
  const redo = m => { pwMsg = m; panelEl.innerHTML = ''; panelSync(); };
  $('pw_list').addEventListener('change', e => { const n = e.target.value; if (!n) return; try { presetLoad(n); PW.cur = n; pwKeep(); redo(tr('pw_loaded').replace('{name}', n)); } catch (err) { say(err.message); } });
  $('pw_save').addEventListener('click', () => { try { const n = presetSave($('pw_name').value || PW.cur || ''); PW.cur = n; pwKeep(); redo(tr('pw_saved').replace('{name}', n)); } catch (err) { say(err.message); } });
  $('pw_del').addEventListener('click', () => { const n = $('pw_list').value; if (!n) return; try { presetDelete(n); if (PW.cur === n) PW.cur = ''; pwKeep(); redo(tr('pw_gone').replace('{name}', n)); } catch (err) { say(err.message); } });
  $('pw_out').addEventListener('click', () => { const n = $('pw_list').value; if (!n) { say(tr('pw_pick')); return; } saveBlob(new Blob([JSON.stringify(presetFile(n), null, 1)], { type: 'application/json' }), n + '.lyra-preset.json'); });
  $('pw_in').addEventListener('click', () => { const f = document.createElement('input'); f.type = 'file'; f.accept = '.json';
    f.onchange = async () => { const file = f.files[0]; if (!file) return; try { const n = presetRead(await file.text(), file.name.replace(/(\.lyra-preset)?\.json$/i, '')); redo(tr('pw_saved').replace('{name}', n)); } catch (err) { say(err instanceof SyntaxError ? tr('pw_bad') : err.message); } }; f.click(); });
  // moving: drag the title bar (not its field or button); double-click the title: back to the corner, at the first size
  const bar = head.querySelector('.pwtitle'); let drag = null;
  bar.addEventListener('pointerdown', e => { if (e.target.closest('input, button')) return; const r = panelEl.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top }; bar.setPointerCapture(e.pointerId); e.preventDefault(); });
  bar.addEventListener('pointermove', e => { if (!drag) return; PW.x = Math.round(e.clientX - drag.dx); PW.y = Math.round(e.clientY - drag.dy); pwPlace(); });
  const up = () => { if (drag) { drag = null; pwKeep(); } }; bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
  bar.addEventListener('dblclick', e => { if (e.target.closest('input, button')) return; delete PW.x; delete PW.y; delete PW.w; delete PW.h; pwKeep(); pwPlace(); });
}
function pwShow() { // the chosen tab's sections, the settings that match the search
  const q = String(PW.q || '').trim().toLowerCase();
  for (const s of panelEl.querySelectorAll('.pwbody section')) {
    let any = false;
    for (const el of s.querySelectorAll('label')) { const hit = !q || el.textContent.toLowerCase().includes(q); el.style.display = hit ? '' : 'none'; any = any || hit; }
    if (q && s.firstChild && s.firstChild.textContent.toLowerCase().includes(q)) { any = true; for (const el of s.querySelectorAll('label')) el.style.display = ''; }
    s.hidden = q ? !any : String(PW.tab) !== 'all' && s.dataset.tab !== String(PW.tab);
  }
}
if (!WE && typeof ResizeObserver === 'function') new ResizeObserver(() => { // the size the person gives it, from the corner
  if (panelEl.hidden || !panelEl.style.width && !panelEl.style.height) return; // (a size set from the corner is written on the element)
  const r = panelEl.getBoundingClientRect(); if (r.width < 50) return; PW.w = Math.round(r.width); PW.h = Math.round(r.height); pwKeep();
}).observe(panelEl);
if (!WE) addEventListener('resize', () => { if (!panelEl.hidden) pwPlace(); });
if (!WE) Object.assign(window.lyraBridge, { // the person's presets, for the MCP server and scripts
  // save / load / remove a name, read a preset file (name: the name when the file has none; use: put it on the player too).
  // After a save, load or read, preset is that preset as a file (format lyra-preset) and used the settings it set
  presets: (o = {}) => { let did = null, used = null;
    if (o.save !== undefined) did = presetSave(o.save); else if (o.load !== undefined) { did = presetLoad(o.load); used = Object.keys(presetAll()[did]); }
    else if (o.remove !== undefined) did = presetDelete(o.remove);
    else if (o.read !== undefined) { did = presetRead(o.read, o.name); if (o.use) { presetLoad(did); used = Object.keys(presetAll()[did]); } }
    const all = presetAll();
    return { did, ...(used ? { used } : {}), ...(did && o.remove === undefined ? { preset: presetFile(did) } : {}), presets: Object.keys(all).map(name => ({ name, settings: all[name] })), skipped: PRESET_SKIP };
  },
});
