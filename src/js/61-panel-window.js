// ---------- the settings window (P): docked under the picture, which moves up to make room (Linn 2026-12-23, picking it from the drawings:
// "B / 似乎更合适"). At the top the look, light or dark, and the look's settings file (how many are changed, copies under a name, export, import, the file as text, the
// defaults), which folds to one line; under it one tab for each category (the look's own, then the ones every look shares), each setting in a group
// under a heading, with a dot when it is not at its default (press it to put it back). A search looks through all of them. The window takes the look's own
// art (src/panel.css). Which settings are where, and the settings file itself: 85-look-config.js. panelBuild (60-panel.js) makes the
// controls; pwDress puts them in place, so a control keeps its id and its handlers. Out of the page, in a small window: 62-panel-out.js ----------
const PWT = {
  en: { pw_title: 'Settings', pw_find: 'find a setting ( / )', pw_close: 'close (P)', pw_fold: 'fold', pw_unfold: 'unfold', pw_light: 'light', pw_dark: 'dark', pw_look: 'look', pw_mode: 'light or dark',
    pw_file: 'Settings file: {look}', pw_file_x: 'Each look has a settings file of its own. A preset is a copy of it kept under a name; choosing one puts its settings into this look.', pw_now: 'as set now', pw_mine: 'my presets', pw_mine_g: 'copies kept for this look', pw_other_g: 'copies for the other looks', pw_edited: '{name} (changed since)',
    pw_same: 'all at their defaults', pw_diff: '{n} changed', pw_undo: 'undo', pw_save: 'save a copy', pw_del: 'remove this copy', pw_out: 'export', pw_in: 'import', pw_text: 'edit as text', pw_form: 'back to the form', pw_reset: 'defaults', pw_ok: 'save', pw_no: 'cancel', pw_name: 'name of the copy',
    pw_saved: 'saved “{name}”', pw_loaded: 'now “{name}”', pw_gone: 'removed “{name}”', pw_back: 'put it back', pw_bad: 'not a Lyra preset file', pw_noname: 'give the preset a name', pw_wasreset: 'The {look} look is at its defaults. “Undo” brings yours back.', pw_undone: 'Back to the settings before.',
    pw_took: 'The {look} look took {n} settings.', pw_errn: '{n} lines are wrong', pw_apply: 'apply', pw_text_x: 'This is the settings file itself: change it, then press apply (Ctrl+Enter). A line left out means the default.', pw_fine: 'Every line reads well.', pw_dirty: 'not applied yet',
    pw_dot: 'not at its default; press to put it back', pw_catreset: 'these back to defaults', pw_none: 'No setting is called “{q}”.', pw_else: '“{name}” is in the {look} look', pw_go: 'switch to it', pw_grip: 'drag to change the height, double-click for the usual one', pw_cats: 'categories', pw_shared: 'the same in every look', pw_shared_s: 'every look', pw_line: 'line {n}', pw_was: '{look} · {what}',
    pw_pop: 'pop out', pw_pop_x: 'the settings in a small window of their own, off the picture', pw_dock: 'dock', pw_dock_x: 'back to the foot of the picture (closing the small window does the same)', pw_nout: 'This browser could not open a small window, so the settings stay here.', pw_own: '{look} only', pw_nav: 'fold', pw_nav_x: 'fold or unfold the categories' },
  'zh-Hans': { pw_title: '设置', pw_find: '搜索设置（/）', pw_close: '关闭（P）', pw_fold: '收起', pw_unfold: '展开', pw_light: '浅色', pw_dark: '深色', pw_look: '外观', pw_mode: '浅色或深色',
    pw_file: '{look}的设置文件', pw_file_x: '每个外观有自己的一份设置文件。方案就是把这一份另存一个名字；选一个方案，就是把它的内容放进这个外观。', pw_now: '现在的设置', pw_mine: '我的方案', pw_mine_g: '这个外观存过的方案', pw_other_g: '其他外观的方案', pw_edited: '{name}（改过）',
    pw_same: '和默认一样', pw_diff: '和默认不同 {n} 项', pw_undo: '复原', pw_save: '另存', pw_del: '删除方案', pw_out: '导出', pw_in: '导入', pw_text: '改文字', pw_form: '回到表单', pw_reset: '恢复默认', pw_ok: '存', pw_no: '取消', pw_name: '方案名字',
    pw_saved: '已存“{name}”', pw_loaded: '已换成“{name}”', pw_gone: '已删除“{name}”', pw_back: '放回去', pw_bad: '不是 Lyra 的设置方案文件', pw_noname: '先给方案起个名字', pw_wasreset: '{look}外观已恢复默认，按“复原”可以回到刚才的。', pw_undone: '已回到上一份设置。',
    pw_took: '{look}外观套用了 {n} 项设置。', pw_errn: '有 {n} 行写错了', pw_apply: '套用', pw_text_x: '这份就是设置文件本身，改完按“套用”（Ctrl+Enter）。没写的行用默认值。', pw_fine: '每一行都看得懂。', pw_dirty: '还没套用',
    pw_dot: '和默认不同，按一下改回去', pw_catreset: '这一类恢复默认', pw_none: '没有叫“{q}”的设置。', pw_else: '“{name}”在{look}外观里', pw_go: '换过去', pw_grip: '拖动改高度，双击回到原来的高度', pw_cats: '分类', pw_shared: '三个外观共用', pw_shared_s: '共用', pw_line: '第 {n} 行', pw_was: '{look} · {what}',
    pw_pop: '拖出去', pw_pop_x: '把设置放到一个独立的小窗口里，画面整个空出来', pw_dock: '放回底部', pw_dock_x: '把设置放回画面底部（关掉小窗口也一样）', pw_nout: '这个浏览器开不了小窗口，设置还是放在底部。', pw_own: '{look}自己的', pw_nav: '收起分类', pw_nav_x: '收起或展开分类' },
  'zh-Hant': { pw_title: '設定', pw_find: '搜尋設定（/）', pw_close: '關閉（P）', pw_fold: '收起', pw_unfold: '展開', pw_light: '淺色', pw_dark: '深色', pw_look: '外觀', pw_mode: '淺色或深色',
    pw_file: '{look}的設定檔', pw_file_x: '每個外觀有自己的一份設定檔。方案就是把這一份另存一個名字；選一個方案，就是把它的內容放進這個外觀。', pw_now: '現在的設定', pw_mine: '我的方案', pw_mine_g: '這個外觀存過的方案', pw_other_g: '其他外觀的方案', pw_edited: '{name}（改過）',
    pw_same: '和預設一樣', pw_diff: '和預設不同 {n} 項', pw_undo: '復原', pw_save: '另存', pw_del: '刪除方案', pw_out: '匯出', pw_in: '匯入', pw_text: '改文字', pw_form: '回到表單', pw_reset: '恢復預設', pw_ok: '存', pw_no: '取消', pw_name: '方案名字',
    pw_saved: '已存「{name}」', pw_loaded: '已換成「{name}」', pw_gone: '已刪除「{name}」', pw_back: '放回去', pw_bad: '不是 Lyra 的設定方案檔', pw_noname: '先給方案取個名字', pw_wasreset: '{look}外觀已恢復預設，按「復原」可以回到剛才的。', pw_undone: '已回到上一份設定。',
    pw_took: '{look}外觀套用了 {n} 項設定。', pw_errn: '有 {n} 行寫錯了', pw_apply: '套用', pw_text_x: '這份就是設定檔本身，改完按「套用」（Ctrl+Enter）。沒寫的行用預設值。', pw_fine: '每一行都看得懂。', pw_dirty: '還沒套用',
    pw_dot: '和預設不同，按一下改回去', pw_catreset: '這一類恢復預設', pw_none: '沒有叫「{q}」的設定。', pw_else: '「{name}」在{look}外觀裡', pw_go: '換過去', pw_grip: '拖動改高度，雙擊回到原來的高度', pw_cats: '分類', pw_shared: '三個外觀共用', pw_shared_s: '共用', pw_line: '第 {n} 行', pw_was: '{look} · {what}',
    pw_pop: '拖出去', pw_pop_x: '把設定放到一個獨立的小視窗裡，畫面整個空出來', pw_dock: '放回底部', pw_dock_x: '把設定放回畫面底部（關掉小視窗也一樣）', pw_nout: '這個瀏覽器開不了小視窗，設定還是放在底部。', pw_own: '{look}自己的', pw_nav: '收起分類', pw_nav_x: '收起或展開分類' },
};
for (const l in PWT) Object.assign(I18N[l], PWT[l]);
// my presets, kept in the browser: { name: { setting: value } }: a copy of one look's settings under a name, the look with it. The song's own clock (meter,
// tempo, offset), the language, the crossfade and the history were never in one; a file from before 2026-12-23 may hold sens, lyr, lshow and lorder (shared by
// every look since), and still sets them. A scene (79-scene.js) keeps the settings of presetKeys
const PRESET_SKIP = ['lang', 'meter', 'group', 'sub', 'bpm', 'offset', 'hist', 'xfade', 'xfunit', 'xfbars', 'xfdip'], PRESET_KEY = 'lyra.presets';
const presetKeys = () => Object.keys(PDEF).filter(k => !PRESET_SKIP.includes(k));
function presetAll() { try { const o = JSON.parse(localStorage.getItem(PRESET_KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (_) { return {}; } }
function presetKeep(all) { localStorage.setItem(PRESET_KEY, JSON.stringify(all)); }
const presetName = n => String(n == null ? '' : n).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, 40);
function presetSave(name) {
  name = presetName(name); if (!name) throw new Error(tr('pw_noname'));
  const all = presetAll(); all[name] = { look: opt.look, ...lcNow() }; presetKeep(all); return name;
}
function presetUse(settings) { // a preset's (or a scene's) settings onto its look, or the look on screen when it names none: each made valid; the ones that look does not have, unknown ones and the song's clock left out
  settings = settings || {}; const to = settings.look === undefined ? opt.look : pFix('look', settings.look), sens0 = opt.sens, took = [];
  lcMark(to); if (settings.look !== undefined) { setOpt('look', to); took.push('look'); }
  for (const k of [...lcUsed(to), ...LCSHARED.filter(k => k !== 'look' && !PRESET_SKIP.includes(k))]) if (settings[k] !== undefined) { opt[k] = pFix(k, settings[k]); LC.url.delete(k); took.push(k); }
  if (took.includes('fx')) savedFx = opt.fx; if (song && opt.sens !== sens0) react(song);
  field.width = opt.width; optSave(); panelSync();
  return took;
}
function presetLoad(name) { const p = presetAll()[name]; if (!p) throw new Error(`no preset "${name}"`); presetUse(p); return name; }
function presetDelete(name) { const all = presetAll(); if (!all[name]) throw new Error(`no preset "${name}"`); delete all[name]; presetKeep(all); return name; }
function presetFile(name) { const p = presetAll()[name]; if (!p) throw new Error(`no preset "${name}"`); return { format: 'lyra-preset', version: 1, name, settings: p }; }
function presetRead(data, fallback = 'preset') { // a preset file (or a bare { setting: value } object) -> saved under its name
  const o = typeof data === 'string' ? JSON.parse(data.replace(/^\uFEFF/, '')) : data;
  const s = o && o.format === 'lyra-preset' ? o.settings : o && !o.format ? o : null;
  if (!s || typeof s !== 'object' || Array.isArray(s)) throw new Error(tr('pw_bad'));
  const keep = Object.fromEntries(presetKeys().filter(k => s[k] !== undefined).map(k => [k, pFix(k, s[k])]));
  if (!Object.keys(keep).length) throw new Error(tr('pw_bad'));
  const name = presetName(o.name) || presetName(fallback) || 'preset', all = presetAll(); all[name] = keep; presetKeep(all); return name;
}
function presetTake(o, file) { // a preset file dropped onto the player: kept under its name and put on the player
  try { const n = presetRead(o, String(file || '').replace(/(\.lyra-preset)?\.json$/i, '')); presetLoad(n); PW.cur = n; pwKeep(); pwSay(tr('pw_loaded').replace('{name}', n));
    note(() => [tr('pw_mine'), tr('pw_loaded').replace('{name}', n)]); } catch (e) { note(() => [tr('pw_mine'), e.message]); }
}
const presetSame = p => { const S = lcNow(); return (p.look === undefined || p.look === opt.look) && Object.keys(S).every(k => p[k] === undefined || pFix(k, p[k]) === S[k]); }; // (a copy that is what the look has now)

// ---- the window's own state: which category, folded or not, the height, the copy last put on; out: last used in a small window of its own, ow and oh its size, nav: its categories folded (62-panel-out.js); kept in this browser
let PW = (() => { let s = {}; try { s = JSON.parse(!WE && localStorage.getItem('lyra.pwin') || '{}') || {}; } catch (_) { /* none */ }
  return s.v === 2 ? { v: 2, cat: s.cat, fold: !!s.fold, h: +s.h || 0, cur: s.cur || '', out: !!s.out, nav: !!s.nav, ow: +s.ow || 0, oh: +s.oh || 0, q: '' } : { v: 2, cat: '', fold: !WE && innerWidth <= 640, h: 0, cur: s.cur || '', out: false, nav: false, ow: 0, oh: 0, q: '' }; })(); // (before 2026-12-23 it was a floating window: its place and size are left behind; on a phone the top starts folded)
const PWS = { msg: '', act: null, text: null, errs: [], dirty: false, kb: false, naming: false }; // (not kept: the line of news and its button, the file as text, whether the keyboard is in use)
function pwKeep() { const { q: _, ...s } = PW; try { localStorage.setItem('lyra.pwin', JSON.stringify(s)); } catch (_) { /* storage off */ } }
const pwEsc = x => String(x).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), pwT = (k, p) => lcTr(k, p), pw$ = id => panelEl.querySelector('#' + id);
function pwSay(msg, act = null) { PWS.msg = msg; PWS.act = act; pwSync(); } // act: [label, what it does]
const PWICON = { cloud: '<path d="M6.5 18h11a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.3 4.4 4.4 0 0 0 6.5 18Z"/>', moon: '<path d="M19.5 14.2A8 8 0 1 1 9.8 4.5a6.4 6.4 0 0 0 9.7 9.7Z"/>', bars: '<path d="M5 19v-6M9.7 19V6M14.3 19v-9M19 19v-4"/>',
  disc: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/>', words: '<path d="M5 7h14M5 12h10M5 17h12"/>', cube: '<path d="M12 3.8 19 7.8v8.4l-7 4-7-4V7.8Z"/><path d="M5 7.8l7 4 7-4M12 11.8v8.4"/>', shard: '<path d="M4 5h7l-3 6H4ZM14 4h6v7l-6-2ZM4 14l7 2-2 4H4ZM14 13l6 3v4h-7Z"/>',
  mid: '<circle cx="12" cy="12" r="8"/><path d="M9 12h6M12 9v6"/>', star: '<path d="M12 3C12.7 8.6 15.4 11.3 21 12 15.4 12.7 12.7 15.4 12 21 11.3 15.4 8.6 12.7 3 12 8.6 11.3 11.3 8.6 12 3Z"/>', astro: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="3.2"/><path d="M12 3.8v3M12 17.2v3M3.8 12h3M17.2 12h3"/>',
  metro: '<path d="M9 4h6l3 16H6ZM12 15l5-8M7 15h10"/>', file: '<path d="M7 3.8h7l4 4v12.4H7ZM14 3.8v4h4M10 12h5M10 16h5"/>', globe: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 2.6 3 13.4 0 16M12 4c-3 2.6-3 13.4 0 16"/>' };
const PWEMB = { // the small picture before the title: the look's own
  default: '<svg viewBox="0 0 40 40" fill="none" stroke-width="2.5"><path d="M20 5a15 15 0 0 1 15 15" stroke="#F2479F"/><path d="M20 35A15 15 0 0 1 5 20" stroke="#12B6F0"/><path d="M12 18v4M16 14v12M20 10.5v19M24 14v12M28 18v4" stroke="#9A8CFF"/></svg>',
  cute: '<svg class="day" viewBox="0 0 40 40"><g stroke="#FFC861" stroke-width="3" stroke-linecap="round"><path d="M20 3v4M20 33v4M3 20h4M33 20h4M8 8l3 3M29 29l3 3M32 8l-3 3M11 29l-3 3"/></g><circle cx="20" cy="20" r="9.5" fill="#FFD67E" stroke="#fff" stroke-width="2"/></svg><svg class="night" viewBox="0 0 40 40"><path d="M32 24A13.5 13.5 0 1 1 17 7a11 11 0 0 0 15 17Z" fill="#FFF4DC"/><path d="M31 8l1.3 3.7L36 13l-3.7 1.3L31 18l-1.3-3.7L26 13l3.7-1.3Z" fill="#FF9ECF"/></svg>',
  star: '<svg viewBox="0 0 40 40"><path fill="none" stroke="currentColor" stroke-width="1.1" d="M27 6 21 12 15 9 27 6M21 12 13 18 14 34 22 30 21 12M15.5 17l.8 15.8M18 15.5l.8 15.8"/><path fill="var(--gold)" d="M27 .5 28 6l5.5 1-5.5 1-1 5.5L26 8l-5.5-1L26 6Z"/><g fill="currentColor"><circle cx="13" cy="18" r="1.5"/><circle cx="14" cy="34" r="1.5"/><circle cx="22" cy="30" r="1.5"/><circle cx="21" cy="12" r="1.5"/></g></svg>' };
const pwCats = () => [...lcCats(opt.look).map(c => [...c, 0]), ...LCATS.map(c => [...c, 1])];
const PWKEY = { n: 'meter', d: 'meter', bmode: 'bpm' }; // (rows whose control is one part of a setting)
function pwCatNow() { // the category to show: the one last chosen, or in another look the one in its place
  const ids = pwCats().map(c => c[0]); return ids.includes(PW.cat) ? PW.cat : ['burst', 'sky'].includes(PW.cat) ? ids[0] : ids.includes('spectrum') && !PW.cat ? ids[0] : ids[0]; }

const PWDOT = [22, 38, 16, 34, 20, 36, 24, 40, 20]; // (where the star look's categories stand in the small window's list: a constellation)
const pwDot = (i, on) => { const x = PWDOT[i % 9], y = 19; return `<svg class="pwst" width="60" height="38" viewBox="0 0 60 38" aria-hidden="true">${on ? `<path class="ln" d="M${x} ${y}L${PWDOT[(i + 1) % 9]} ${y + 38}"/>` : ''}<circle cx="${x}" cy="${y}" r="3"/><path class="is" d="M${x} ${y - 13}L${x + 1.8} ${y - 1.8}L${x + 13} ${y}L${x + 1.8} ${y + 1.8}L${x} ${y + 13}L${x - 1.8} ${y + 1.8}L${x - 13} ${y}L${x - 1.8} ${y - 1.8}Z"/></svg>`; };
function pwDress() { // called at the end of panelBuild: the controls just made, put in place
  if (WE || !panelEl.querySelector || !panelEl.childNodes) return;
  const mkE = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }, look = opt.look, el = id => pGet('o_' + id);
  const attic = mkE('div'); attic.hidden = true; attic.append(...Array.from(panelEl.childNodes)); panelEl.append(attic); // (what the look does not use stays out of sight, its handlers and its sync as they were)
  const row = item => {
    if (item[0] === '@') { const d = mkE('div', 'pwacts'); for (const id of item.slice(1).split(',')) { const b = el(id); if (b) { b.removeAttribute('style'); d.append(b); } } return d; }
    if (item[0] === '%') { const e = el(item.slice(1)); if (e) e.className = 'pwinfo'; return e; }
    if (item[0] === '~') return mkE('small', 'pwinfo', pwEsc(tr(item.slice(1))));
    const c = el(item), lab = c && c.closest('label'); if (!lab) return null;
    const k = PWKEY[item] || item, d = mkE('div', 'pwrow ' + (c.type === 'checkbox' ? 'pwb' : c.type === 'range' ? 'pwr' : 'pwc')); d.dataset.k = k;
    if ((LCNAME[look] || {})[k]) lab.querySelector('span').textContent = lcLabel(look, k);
    if (item !== 'd' && Object.hasOwn(PDEF, k) && item !== 'bpm') { const b = mkE('button', 'pwdot'); b.type = 'button'; b.title = tr('pw_dot'); b.hidden = true; b.setAttribute('aria-label', lab.querySelector('span').textContent + ': ' + tr('pw_dot')); d.append(b); }
    d.append(lab); return d;
  };
  const main = mkE('div', 'pwmain'), nav = mkE('div', 'pwnav'); nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', tr('pw_cats')); nav.append(mkE('span', 'pwown', pwEsc(pwT('pw_own', { look: lcName(look) }))));
  const cats = pwCats(); for (const [i, c] of cats.entries()) {
    const [id, title, icon, groups, shared] = c, sec = mkE('section', 'pwcat'); sec.dataset.cat = id; sec.id = 'pws_' + id; sec.setAttribute('role', 'tabpanel'); sec.setAttribute('aria-labelledby', 'pwt_' + id);
    const b = mkE('button', shared ? 'pwshared' : '', `${look === 'star' ? pwDot(i, i + 1 < cats.length && cats[i + 1][4] === shared) : ''}<svg class="pwic" viewBox="0 0 24 24" aria-hidden="true">${PWICON[icon]}</svg><b>${pwEsc(tr(title))}</b>`); b.type = 'button'; b.id = 'pwt_' + id; b.dataset.cat = id; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', sec.id); b.title = tr(title) + (shared ? ' · ' + tr('pw_shared') : '');
    if (shared && !nav.querySelector('.pwsh')) nav.append(mkE('span', 'pwsh', `<i>${pwEsc(tr('pw_shared_s'))}</i><i>${pwEsc(tr('pw_shared'))}</i>`)); nav.append(b);
    sec.append(mkE('div', 'pwhd', `<h2>${pwEsc(tr(title))}</h2><p>${pwEsc(tr(title + '_x'))}</p><button type="button" class="pwcr">${pwEsc(tr('pw_catreset'))}</button>`));
    const gs = mkE('div', 'pwgs');
    for (const [gt, items] of groups) { const g = mkE('div', 'pwgr', `<h3>${pwEsc(tr(gt))}</h3>`), rs = mkE('div', 'pwrows'), made = items.map(row).filter(Boolean); g.style.setProperty('--w', String(Math.max(1, Math.ceil(made.filter(e => e.classList.contains('pwrow')).length / 4)))); rs.append(...made); g.append(rs); gs.append(g); }
    sec.append(gs); main.append(sec);
  }
  main.append(mkE('p', 'pwnone'));
  const grip = mkE('div', 'pwgrip'); grip.tabIndex = 0; grip.title = tr('pw_grip'); grip.setAttribute('role', 'separator'); grip.setAttribute('aria-orientation', 'horizontal'); grip.setAttribute('aria-label', tr('pw_grip'));
  const bt = (id, k, cls = '') => `<button type="button" id="${id}"${cls ? ` class="${cls}"` : ''}>${pwEsc(tr(k))}</button>`;
  const top = mkE('div', 'pwtop', `<div class="pwbar"><span class="pwemb" aria-hidden="true">${PWEMB[look] || ''}</span><b class="pwtt">${pwEsc(tr('pw_title'))}</b>`
    + `<span class="pwseg pwlooks" role="group" aria-label="${pwEsc(tr('pw_look'))}">${LOOKS.map(l => `<button type="button" data-look="${l}">${pwEsc(lcName(l))}</button>`).join('')}</span>`
    + `<span class="pwseg pwmodes" role="group" aria-label="${pwEsc(tr('pw_mode'))}"><button type="button" data-mode="light">${pwEsc(tr('pw_light'))}</button><button type="button" data-mode="dark">${pwEsc(tr('pw_dark'))}</button></span>`
    + `<span id="pw_was"></span><span class="pwsp"></span><input id="pw_q" type="text" placeholder="${pwEsc(tr('pw_find'))}" aria-label="${pwEsc(tr('pw_find'))}" spellcheck="false" autocomplete="off"><button type="button" id="pw_pop"></button><button type="button" id="pw_fold"></button><button type="button" id="pw_x" title="${pwEsc(tr('pw_close'))}" aria-label="${pwEsc(tr('pw_close'))}">×</button></div>`
    + `<div class="pwfile"><label class="pwfl" title="${pwEsc(tr('pw_file_x'))}"><span>${pwEsc(pwT('pw_file', { look: lcName(look) }))}</span><select id="pw_list"></select></label><span id="pw_n"></span>`
    + `<span class="pwbts">${bt('pw_undo', 'pw_undo')}${bt('pw_save', 'pw_save')}${bt('pw_del', 'pw_del')}${bt('pw_out', 'pw_out')}${bt('pw_in', 'pw_in')}${bt('pw_text', 'pw_text')}${bt('pw_reset', 'pw_reset')}</span>`
    + `<span class="pwname" hidden><input id="pw_name" type="text" maxlength="40" placeholder="${pwEsc(tr('pw_name'))}" aria-label="${pwEsc(tr('pw_name'))}" spellcheck="false">${bt('pw_ok', 'pw_ok', 'pri')}${bt('pw_no', 'pw_no')}</span></div>`);
  const news = mkE('div', 'pwnews', '<span id="pw_msg" role="status"></span><button type="button" id="pw_act"></button>');
  const ed = mkE('div', 'pwed', `<div class="pwhd"><h2>${pwEsc(pwT('pw_file', { look: lcName(look) }))}</h2><p>${pwEsc(tr('pw_text_x'))}</p></div><div class="pwedb"><div class="pwta"><div class="pwln" aria-hidden="true"></div><textarea id="pw_t" spellcheck="false" wrap="off" autocomplete="off" autocapitalize="off" aria-label="${pwEsc(pwT('pw_file', { look: lcName(look) }))}"></textarea></div>`
    + `<div class="pweds"><ol id="pw_errs" role="alert"></ol><div class="pwacts">${bt('pw_apply', 'pw_apply', 'pri')}${bt('pw_form', 'pw_form')}<span id="pw_dirty"></span></div></div></div>`);
  const nf = mkE('button', 'pwnf'); nf.type = 'button'; nf.id = 'pw_nf'; nf.title = tr('pw_nav_x'); nf.setAttribute('aria-label', tr('pw_nav_x'));
  panelEl.append(grip, top, news, nav, nf, main, ed); if (look === 'star') for (const c of 'abcd') panelEl.append(mkE('i', 'pwco ' + c)); // (the frame's four corners, in the small window)
  panelEl.dataset.look = look; panelEl.setAttribute('role', 'region'); panelEl.setAttribute('aria-label', tr('pw_title'));
  pwWire(); pwSkin(); pwShow();
}
function pwWire() {
  const on = (id, ev, f) => pw$(id).addEventListener(ev, f), all = (s, ev, f) => { for (const e of panelEl.querySelectorAll(s)) e.addEventListener(ev, f); };
  all('.pwlooks button', 'click', e => { const l = e.currentTarget.dataset.look; PWS.text = null; setOpt('look', l); const b = panelEl.querySelector(`.pwlooks [data-look="${l}"]`); if (b && !e.detail) b.focus(); });
  all('.pwmodes button', 'click', e => { light = e.currentTarget.dataset.mode === 'light'; pwSkin(); });
  // the categories: a click, or the arrows from the one in use
  all('.pwnav button', 'click', e => pwGo(e.currentTarget.dataset.cat));
  all('.pwnav button', 'keydown', e => { const bs = Array.from(panelEl.querySelectorAll('.pwnav button')), i = bs.indexOf(e.currentTarget), to = { ArrowRight: i + 1, ArrowLeft: i - 1, ...(PWO.w ? { ArrowDown: i + 1, ArrowUp: i - 1 } : {}), Home: 0, End: bs.length - 1 }[e.key]; if (to === undefined) return;
    e.preventDefault(); e.stopPropagation(); const b = bs[(to + bs.length) % bs.length]; pwGo(b.dataset.cat); b.focus(); });
  all('.pwdot', 'click', e => { const r = e.currentTarget.parentNode, k = r.dataset.k; setOpt(k, PDEF[k]); if (!e.detail) { const c = r.querySelector('label input, label select'); if (c) c.focus(); } });
  all('.pwcr', 'click', e => { const id = e.currentTarget.closest('.pwcat').dataset.cat, keys = pwCatKeys(id); if (keys.some(k => !LCSHARED.includes(k))) lcMark(); for (const k of keys) if (opt[k] !== PDEF[k]) setOpt(k, PDEF[k]); });
  on('pw_q', 'input', e => { PW.q = e.target.value; pwShow(); });
  on('pw_q', 'keydown', e => { if (e.key === 'Escape' && PW.q) { e.stopPropagation(); PW.q = e.target.value = ''; pwShow(); } });
  on('pw_fold', 'click', () => { PW.fold = !PW.fold; pwKeep(); pwSync(); });
  on('pw_x', 'click', () => { panelEl.hidden = true; });
  on('pw_pop', 'click', () => { if (PWO.w) pwBack(); else pwOut(); }); on('pw_nf', 'click', () => { PW.nav = !PW.nav; pwKeep(); pwSync(); }); // (62-panel-out.js)
  // the settings file: the copies, what was before, out, in, as text, the defaults
  on('pw_list', 'change', e => { const n = e.target.value; if (!n) { pwSync(); return; } try { presetLoad(n); PW.cur = n; pwKeep(); PWS.text = null; pwSay(pwT('pw_loaded', { name: n })); pwShow(); } catch (err) { pwSay(err.message); } });
  on('pw_undo', 'click', () => { if (lcUndo()) { PWS.text = null; pwSay(tr('pw_undone')); pwShow(); } });
  const naming = v => { PWS.naming = v; pwSync(); if (v) { const i = pw$('pw_name'); i.value = PW.cur && presetAll()[PW.cur] ? PW.cur : ''; i.focus(); i.select(); } else pw$('pw_save').focus(); };
  const save = () => { try { const n = presetSave(pw$('pw_name').value); PW.cur = n; pwKeep(); naming(false); pwSay(pwT('pw_saved', { name: n })); } catch (err) { pwSay(err.message); pw$('pw_name').focus(); } };
  on('pw_save', 'click', () => naming(true)); on('pw_ok', 'click', save); on('pw_no', 'click', () => naming(false));
  on('pw_name', 'keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save(); } else if (e.key === 'Escape') { e.stopPropagation(); naming(false); } });
  on('pw_del', 'click', () => { const n = pw$('pw_list').value || PW.cur, was = presetAll()[n]; if (!was) return; presetDelete(n); PW.cur = ''; pwKeep();
    pwSay(pwT('pw_gone', { name: n }), [tr('pw_back'), () => { const a = presetAll(); if (!a[n]) a[n] = was; presetKeep(a); PW.cur = n; pwKeep(); pwSay(pwT('pw_saved', { name: n })); }]); });
  on('pw_out', 'click', () => { const n = pwCopyNow(); saveBlob(new Blob([lcWrite(opt.look, undefined, { name: n })], { type: 'text/plain' }), lcFileName(opt.look, n)); });
  on('pw_in', 'click', () => { const f = pwAt().document.createElement('input'); f.type = 'file'; f.accept = '.toml,.json,.txt'; f.onchange = async () => { if (f.files[0]) pwImport(f.files[0].name, await f.files[0].text()); }; f.click(); });
  on('pw_reset', 'click', () => { lcReset(); PWS.text = null; pwSay(pwT('pw_wasreset', { look: lcName(opt.look) })); pwShow(); });
  on('pw_act', 'click', () => { const a = PWS.act; if (a) a[1](); });
  // the file as text
  on('pw_text', 'click', () => { if (PWS.text === null) pwEdit(lcWrite(opt.look, undefined, { name: pwCopyNow() })); else { PWS.text = null; pwShow(); } });
  on('pw_form', 'click', () => { PWS.text = null; pwShow(); });
  const ta = pw$('pw_t'); let wait = 0;
  ta.addEventListener('input', () => { PWS.text = ta.value; PWS.dirty = true; clearTimeout(wait); wait = setTimeout(() => { if (PWS.text === null) return; PWS.errs = lcParse(PWS.text, { look: opt.look }).errs; pwErrs(); }, 300); pwErrs(true); });
  ta.addEventListener('scroll', () => { panelEl.querySelector('.pwln').scrollTop = ta.scrollTop; });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); pwApply(); } });
  on('pw_apply', 'click', pwApply);
  pw$('pw_errs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pwLine(+b.dataset.line); });
  // the height: drag the edge, or the up and down keys on it; double-click: the usual height
  const grip = panelEl.querySelector('.pwgrip'), body = () => panelEl.querySelector(PWS.text === null ? '.pwmain' : '.pwed'); let drag = null;
  const size = h => { PW.h = Math.round(Math.max(110, Math.min((innerHeight || 720) - 220, h))); panelEl.style.setProperty('--pwh', PW.h + 'px'); };
  grip.addEventListener('pointerdown', e => { drag = { y: e.clientY, h: body().offsetHeight }; grip.setPointerCapture(e.pointerId); e.preventDefault(); });
  grip.addEventListener('pointermove', e => { if (drag) size(drag.h + drag.y - e.clientY); });
  const up = () => { if (drag) { drag = null; pwKeep(); } }; grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  grip.addEventListener('dblclick', () => { PW.h = 0; panelEl.style.removeProperty('--pwh'); pwKeep(); });
  grip.addEventListener('keydown', e => { const d = { ArrowUp: 24, ArrowDown: -24 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); size(body().offsetHeight + d); pwKeep(); });
  if (PW.h) size(PW.h);
}
if (!WE && panelEl.addEventListener) { // a control changed by hand lets go of the keys (so Space plays the song again); one changed from the keyboard keeps them, so the next Tab or arrow goes on from there
  panelEl.addEventListener('keydown', () => { PWS.kb = true; }, true); panelEl.addEventListener('pointerdown', () => { PWS.kb = false; }, true);
  panelEl.addEventListener('change', e => { if (!PWS.kb || !e.target.id) return; const n = pGet(e.target.id); if (n && n.focus && pDoc().activeElement !== n && panelEl.contains(n)) n.focus(); });
  panelEl.addEventListener('click', e => { const b = e.detail && e.target.closest ? e.target.closest('button') : null; if (b && pDoc().activeElement === b) b.blur(); });
  panelEl.addEventListener('input', e => { if (e.target.type === 'range') pwFill(e.target); });
}
const pwCatKeys = id => { const c = pwCats().find(x => x[0] === id); return c ? [...new Set(lcItems(c).map(k => PWKEY[k] || k).filter(k => Object.hasOwn(PDEF, k)))] : []; };
const pwCopyNow = () => { const all = presetAll(); return PW.cur && all[PW.cur] && presetSame(all[PW.cur]) ? PW.cur : Object.keys(all).find(n => all[n].look === opt.look && presetSame(all[n])) || ''; }; // (the copy whose settings the look has now)
function pwGo(cat) { PW.cat = cat; PW.q = ''; PWS.text = null; pw$('pw_q').value = ''; pwKeep(); pwShow(); panelEl.querySelector('.pwmain').scrollTop = 0; }
function pwFind() { const i = pw$ && panelEl.querySelector && pw$('pw_q'); if (!i) return; if (PW.fold) { PW.fold = false; pwKeep(); pwSync(); } if (PWO.w) try { PWO.w.focus(); } catch (_) { /* it keeps its place */ } i.focus(); i.select(); } // (the / key)
function pwFill(e) { const a = +e.min, b = +e.max; e.style.setProperty('--p', String(Math.max(0, Math.min(1, (+e.value - a) / (b - a || 1))))); } // (how far a slider is filled)
let pwStars = null; // (the cute sliders' knobs, a star in a ring for each mode: drawn here, as the page carries no picture)
function pwKnob() { if (!pwStars && typeof Blob === 'function' && URL.createObjectURL) try { pwStars = ['#FF7FB6', '#F08BC0'].map(c => 'url(' + URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="10.5" fill="#fff" stroke="${c}" stroke-width="2.5"/><path fill="${c}" d="M12 6.5 13.6 10l3.8.4-2.8 2.6.8 3.8L12 14.9l-3.4 1.9.8-3.8-2.8-2.6 3.8-.4Z"/></svg>`], { type: 'image/svg+xml' })) + ') center / contain no-repeat'); } catch (_) { pwStars = []; }
  const v = pwStars && opt.look === 'cute' ? pwStars[light ? 0 : 1] : ''; if (v) panelEl.style.setProperty('--thstar', v); else if (panelEl.style.removeProperty) panelEl.style.removeProperty('--thstar'); }
function pwSkin() { // the look's art, light or dark: from panelSync, and from render() when the theme changes
  if (WE || !panelEl.querySelector) return; const w = ['look-' + opt.look, light ? 'light' : 'dark', PW.fold ? 'folded' : '', PWS.text !== null ? 'texting' : '', PWO.w ? 'out' : '', PWO.w && PW.nav ? 'navfold' : ''].filter(Boolean).join(' ');
  if (panelEl.className !== w) { panelEl.className = w; pwKnob(); }
  if (PWO.w) { const d = PWO.w.document; if (d.documentElement.lang !== LANG) d.documentElement.lang = LANG; const n = tr('pw_title') + ' · Lyra'; if (d.title !== n) d.title = n; }
  for (const b of panelEl.querySelectorAll('.pwmodes button')) b.setAttribute('aria-pressed', String((b.dataset.mode === 'light') === !!light));
}
function pwSync() { // the window shows the settings (from panelSync, after the controls)
  if (WE || !panelEl.querySelector || !pw$('pw_list')) return;
  if (panelEl.dataset.look !== opt.look) { const at = panelEl.scrollTop; panelEl.innerHTML = ''; panelBuild(); panelSync(); panelEl.scrollTop = at; return; } // (another look: its own categories)
  pwSkin();
  for (const r of panelEl.querySelectorAll('.pwrow')) { const b = r.querySelector('.pwdot'); if (b) b.hidden = opt[r.dataset.k] === PDEF[r.dataset.k]; }
  for (const e of panelEl.querySelectorAll('input[type=range]')) pwFill(e);
  for (const s of panelEl.querySelectorAll('.pwcat')) s.querySelector('.pwcr').hidden = !pwCatKeys(s.dataset.cat).some(k => opt[k] !== PDEF[k]);
  for (const b of panelEl.querySelectorAll('.pwlooks button')) b.setAttribute('aria-pressed', String(b.dataset.look === opt.look));
  const n = lcDiff().length, all = presetAll(), names = Object.keys(all), cur = pwCopyNow(), was = !cur && PW.cur && all[PW.cur] && (all[PW.cur].look || opt.look) === opt.look ? PW.cur : '';
  const opts = l => l.map(x => `<option value="${pwEsc(x)}">${pwEsc(x)}</option>`).join(''), mine = names.filter(x => (all[x].look || opt.look) === opt.look), rest = names.filter(x => !mine.includes(x)), group = (k, l) => l.length ? `<optgroup label="${pwEsc(tr(k))}">${opts(l)}</optgroup>` : '';
  const html = `<option value="">${pwEsc(was ? pwT('pw_edited', { name: was }) : tr('pw_now'))}</option>` + group('pw_mine_g', mine) + group('pw_other_g', rest), L = pw$('pw_list');
  if (L.dataset.of !== html) { L.dataset.of = html; L.innerHTML = html; } L.value = cur;
  const what = n ? pwT('pw_diff', { n }) : tr('pw_same'); pw$('pw_n').textContent = what;
  pw$('pw_was').textContent = pwT('pw_was', { look: lcName(opt.look), what: (cur || was ? (cur || pwT('pw_edited', { name: was })) + ' · ' : '') + what });
  pw$('pw_undo').disabled = !lcCanUndo(); pw$('pw_del').hidden = !(cur || was); pw$('pw_reset').disabled = !n;
  const f = pw$('pw_fold'); f.textContent = tr(PW.fold ? 'pw_unfold' : 'pw_fold') + (PW.fold ? ' ▾' : ' ▴'); f.setAttribute('aria-expanded', String(!PW.fold));
  const o = pw$('pw_pop'), out = !!PWO.w; o.textContent = tr(out ? 'pw_dock' : 'pw_pop'); o.title = tr(out ? 'pw_dock_x' : 'pw_pop_x'); pw$('pw_x').hidden = out; // (the small window has a close button of its own)
  const nf = pw$('pw_nf'); nf.textContent = PW.nav ? '»' : '« ' + tr('pw_nav'); nf.setAttribute('aria-expanded', String(!PW.nav));
  panelEl.querySelector('.pwname').hidden = !PWS.naming; panelEl.querySelector('.pwbts').hidden = PWS.naming;
  pw$('pw_msg').textContent = PWS.msg; const a = pw$('pw_act'); a.hidden = !PWS.act; a.textContent = PWS.act ? PWS.act[0] : ''; panelEl.querySelector('.pwnews').hidden = !PWS.msg;
  if (PWS.text !== null && !PWS.dirty) { const t1 = lcWrite(opt.look, undefined, { name: cur }); if (t1 !== PWS.text && !PWS.errs.length) { PWS.text = t1; pw$('pw_t').value = t1; pwErrs(); } } // (the text follows a setting changed elsewhere, until it is edited)
}
function pwShow() { // the category in use, or what the search finds in all of them; or the file as text
  if (!panelEl.querySelector || !pw$('pw_q')) return; const q2 = String(PW.q || '').trim().toLowerCase(), cat = pwCatNow(), hit = s => String(s).toLowerCase().includes(q2); let any = false;
  for (const s of panelEl.querySelectorAll('.pwcat')) { let sec = false;
    const whole = q2 && hit(s.querySelector('h2').textContent);
    for (const g of s.querySelectorAll('.pwgr')) { let grp = false; const gw = whole || q2 && hit(g.querySelector('h3').textContent);
      for (const r of g.querySelector('.pwrows').children) { const isRow = r.classList.contains('pwrow'), ok = !q2 || gw || (isRow ? hit(r.textContent) || hit(r.dataset.k) : r.classList.contains('pwacts') && hit(r.textContent)); r.classList.toggle('pwno', !ok); grp = grp || ok; }
      g.classList.toggle('pwno', !grp); sec = sec || grp; }
    s.hidden = q2 ? !sec : s.dataset.cat !== cat; any = any || sec; }
  const none = panelEl.querySelector('.pwnone'); let more = '';
  if (q2) { const seen = lcUsed(opt.look), found = []; for (const l of LOOKS) if (l !== opt.look) for (const k of lcUsed(l)) if (!seen.includes(k) && !found.some(f => f[1] === k) && (hit(lcLabel(l, k)) || hit(k))) found.push([l, k]); // (a setting another look has: say so)
    more = (any ? '' : `<span>${pwEsc(pwT('pw_none', { q: PW.q.trim() }))}</span>`) + found.slice(0, 4).map(([l, k]) => `<span>${pwEsc(pwT('pw_else', { name: lcLabel(l, k), look: lcName(l) }))} <button type="button" data-go="${l}">${pwEsc(tr('pw_go'))}</button></span>`).join(''); }
  none.innerHTML = more; none.hidden = !more; for (const b of none.querySelectorAll('button')) b.addEventListener('click', () => setOpt('look', b.dataset.go));
  for (const b of panelEl.querySelectorAll('.pwnav button')) { const is = !q2 && PWS.text === null && b.dataset.cat === cat; b.setAttribute('aria-selected', String(is)); b.tabIndex = b.dataset.cat === cat ? 0 : -1; }
  const t = pw$('pw_text'); t.textContent = tr(PWS.text === null ? 'pw_text' : 'pw_form'); t.setAttribute('aria-pressed', String(PWS.text !== null));
  if (PWS.text !== null && pw$('pw_t').value !== PWS.text) { pw$('pw_t').value = PWS.text; pwErrs(); }
  pwSkin();
}
function pwEdit(text, errs = [], dirty = false) { PWS.text = text; PWS.errs = errs; PWS.dirty = dirty; pwShow(); pw$('pw_t').value = text; pwErrs(); pw$('pw_t').scrollTop = 0; } // the look's file as text, in the window
function pwErrs(light1 = false) { // the line numbers, the wrong ones marked, and what is wrong with each. light1: only the numbers (while typing)
  const ta = pw$('pw_t'), n = ta.value.split('\n').length, bad = new Set(PWS.errs.map(e => e.line)), ln = panelEl.querySelector('.pwln');
  ln.innerHTML = Array.from({ length: n }, (_, i) => bad.has(i + 1) ? `<i class="bad">${i + 1}</i>` : `<i>${i + 1}</i>`).join(''); ln.scrollTop = ta.scrollTop; pw$('pw_dirty').textContent = PWS.dirty ? tr('pw_dirty') : '';
  if (light1) return; const o = pw$('pw_errs');
  o.innerHTML = PWS.errs.length ? PWS.errs.map(e => `<li>${e.line ? `<button type="button" data-line="${e.line}">${pwEsc(pwT('pw_line', { n: e.line }))}</button>` : ''}<span>${pwEsc(e.msg)}</span></li>`).join('') : `<li class="fine">${pwEsc(tr('pw_fine'))}</li>`;
}
function pwLine(n) { const ta = pw$('pw_t'), L = ta.value.split('\n'), a = L.slice(0, n - 1).reduce((s, x) => s + x.length + 1, 0); ta.focus(); ta.setSelectionRange(a, a + (L[n - 1] || '').length); ta.scrollTop = Math.max(0, (n - 4) * ta.scrollHeight / L.length); } // (to a wrong line)
function pwApply() { // the text onto the look: the right lines count, the wrong ones are named and keep what they had
  PWS.dirty = true; const r = lcApply(pw$('pw_t').value, { look: opt.look }); PWS.errs = r.errs; // (dirty: the text stays as typed while the settings change)
  if (r.done && !r.errs.length) { PWS.dirty = false; PWS.text = lcWrite(opt.look, undefined, { name: r.name || pwCopyNow() }); pw$('pw_t').value = PWS.text; } else PWS.dirty = !r.done;
  pwErrs(); pwSay(r.done ? pwT('pw_took', { look: lcName(r.look), n: r.n }) + (r.errs.length ? ' ' + pwT('pw_errn', { n: r.errs.length }) : '') : r.errs[0].msg);
}
function pwImport(name, text) { // a file chosen or dropped: a look's file onto its look (its wrong lines shown in the text), or a preset file (.json) kept and put on
  let o = null; if (/^\s*[{[]/.test(text.replace(/^\uFEFF/, '')) && !lcIsText(text)) { try { o = JSON.parse(text.replace(/^\uFEFF/, '')); } catch (_) { /* not JSON */ }
    try { const n = presetRead(o, name.replace(/(\.lyra-preset)?\.json$/i, '')); presetLoad(n); PW.cur = n; pwKeep(); PWS.text = null; pwSay(pwT('pw_loaded', { name: n })); pwShow(); } catch (e) { pwSay(e.message); } return null; }
  const r = lcApply(text); if (r.done && r.name) { presetSave(r.name); PW.cur = r.name; pwKeep(); } // (a file with a name is kept as a copy too)
  const said = r.done ? pwT('pw_took', { look: lcName(r.look), n: r.n }) + (r.errs.length ? ' ' + pwT('pw_errn', { n: r.errs.length }) : '') : r.errs[0].msg;
  if (r.errs.length && panelEl.querySelector) { panelEl.hidden = false; panelSync(); } // (dropped with the window closed: open it on the wrong lines)
  if (panelEl.querySelector && pw$('pw_t')) { if (r.errs.length) pwEdit(text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), r.errs, true); else { PWS.text = null; pwShow(); } } else PWS.text = null;
  pwSay(said); return { said, r };
}
if (!WE && typeof ResizeObserver === 'function') new ResizeObserver(() => pwRoom()).observe(panelEl); // (the picture makes room for it: 62-panel-out.js)
if (!WE) Object.assign(window.lyraBridge, { // the person's presets, for the MCP server and scripts
  // save / load / remove a name, read a preset file (name: the name when the file has none; use: put it on the player too).
  // After a save, load or read, preset is that preset as a file (format lyra-preset) and used the settings it set
  presets: (o = {}) => { let did = null, used = null;
    if (o.save !== undefined) did = presetSave(o.save); else if (o.load !== undefined) { did = presetName(o.load); if (!presetAll()[did]) throw new Error(`no preset "${o.load}"`); used = presetUse(presetAll()[did]); }
    else if (o.remove !== undefined) did = presetDelete(o.remove);
    else if (o.read !== undefined) { did = presetRead(o.read, o.name); if (o.use) used = presetUse(presetAll()[did]); }
    if (did) pwSync(); const all = presetAll();
    return { did, ...(used ? { used } : {}), ...(did && o.remove === undefined ? { preset: presetFile(did) } : {}), presets: Object.keys(all).map(name => ({ name, settings: all[name] })), skipped: PRESET_SKIP };
  },
});
