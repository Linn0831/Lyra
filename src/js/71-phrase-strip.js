// ---------- the phrase strip (M): the song as a band, its sections in colour and its phrase lines, to correct by hand.
// A ruler of bars and beats; the wheel zooms (Shift+wheel scrolls). Drag a line to move it: it snaps live to the grid chosen in the
// row (bar / beat / sixteenth / off; Alt: the beat, Shift: free) and shows where it lands. Click a line to select it: its exact
// place below (bar.beat.sixteenth and m:ss.mmm, both typed in), the arrows nudge it, , and . step through the lines, A adds a line
// at the playhead. Click elsewhere to seek. The row: phrase length, the downbeat at the playhead, a new detection, the phrase file
// out and in (a lyra-phrases .json, or a cue-midi .mid / .json from a DAW), and the lines as text to copy and paste back ----------
const PHT = {
  en: { l_xfunit: 'fade length in', o_xfu_s: 'seconds', o_xfu_bar: 'bars', o_xf_bars: '{n} bars', l_xfdip: 'max dip', o_xfd_full: 'full fade', o_xfd_db: 'at most -{n} dB',
    h_phrases: 'phrases', ph_title: 'PHRASES', ph_len: 'phrase', ph_auto: 'auto', ph_bars: '{n} bars', ph_down: 'downbeat at playhead', ph_redo: 'detect again',
    ph_out: 'export', ph_in: 'import', ph_del: 'delete', ph_name: 'name', ph_section: 'section', ph_phrase: 'phrase', ph_reset: 'undo all edits',
    ph_none: 'load a song first', ph_sel: 'click a line to edit it', ph_conf: 'confidence {c}', ph_src_auto: 'detected', ph_src_manual: 'by hand', ph_src_mcp: 'by AI (MCP)', ph_src_cue: 'from DAW markers',
    ph_hint: 'drag a line to move it (it snaps as chosen above; Alt: to the beat · Shift: free) · ←/→ nudge the selected line (Shift: a bar · Alt: 10 ms) · , and . select the line before / after · A adds a phrase line at the playhead (Shift+A: a section) · double-click adds one there · wheel zooms, Shift+wheel scrolls · Delete removes · M closes · the row underneath: the look changes (◆) and the texts; drag to move, click to open in the timeline window (K)',
    ph_snap: 'snap', ph_s_bar: 'bar', ph_s_beat: 'beat', ph_s_step: '1/16', ph_s_none: 'off', ph_fit: 'whole song', ph_addp: '+ phrase', ph_adds: '+ section', ph_addt: 'at the playhead (A · Shift+A)',
    ph_pos: 'bar.beat.16th', ph_clock: 'm:ss.mmm', ph_here: 'to playhead', ph_go: 'go there', ph_text: 'as text', ph_apply: 'apply', ph_copy: 'copy', ph_reload: 'read again', ph_copied: 'copied',
    ph_applied: '{n} changes', ph_same: 'nothing changed', ph_stale: 'not applied yet', ph_cols: 'bar.beat.16th\ttime\tkind\trole\tname',
    ph_txthint: 'one line a boundary: position, time, kind, role, name, tab-separated (a spreadsheet copies it so). The time column wins over the position; - or nothing: as detected; a line left out is removed',
    ph_bad: 'not a phrase file or a cue-midi script', ph_r_intro: 'intro', ph_r_build: 'build', ph_r_drop: 'drop', ph_r_break: 'break', ph_r_main: 'main', ph_r_outro: 'outro' },
  'zh-Hans': { l_xfunit: '长度单位', o_xfu_s: '秒', o_xfu_bar: '小节', o_xf_bars: '{n} 小节', l_xfdip: '最多降低', o_xfd_full: '完全淡出', o_xfd_db: '最多降 {n} dB',
    h_phrases: '乐句', ph_title: '乐句', ph_len: '乐句长度', ph_auto: '自动', ph_bars: '{n} 小节', ph_down: '播放头处是强拍', ph_redo: '重新识别',
    ph_out: '导出', ph_in: '导入', ph_del: '删除', ph_name: '名字', ph_section: '段落', ph_phrase: '乐句', ph_reset: '撤销全部修改',
    ph_none: '先载入一首歌', ph_sel: '点一条线来改它', ph_conf: '把握 {c}', ph_src_auto: '自动识别', ph_src_manual: '手动', ph_src_mcp: 'AI（MCP）', ph_src_cue: 'DAW 标记',
    ph_hint: '拖动线可移动（按上面选的方式对齐；Alt：对齐到拍 · Shift：不对齐）· ←/→ 微调选中的线（Shift：一小节 · Alt：10 毫秒）· , 和 . 选前一条/后一条 · A 在播放头加乐句线（Shift+A：段落线）· 双击也能加 · 滚轮缩放，Shift+滚轮左右移动 · Delete 删除 · M 关闭 · 下面一排是画面变化（◆）和文字：拖动改位置，点一下在时间线窗口（K）里打开',
    ph_snap: '对齐', ph_s_bar: '小节', ph_s_beat: '拍', ph_s_step: '1/16', ph_s_none: '不对齐', ph_fit: '全曲', ph_addp: '＋乐句', ph_adds: '＋段落', ph_addt: '加在播放头（A · Shift+A）',
    ph_pos: '小节.拍.十六分', ph_clock: '分:秒.毫秒', ph_here: '移到播放头', ph_go: '跳到这里', ph_text: '文字', ph_apply: '应用', ph_copy: '复制', ph_reload: '重新读取', ph_copied: '已复制',
    ph_applied: '改了 {n} 处', ph_same: '没有变化', ph_stale: '文字还没应用', ph_cols: '小节.拍.十六分\t时间\t种类\t角色\t名字',
    ph_txthint: '每行一条：位置、时间、种类、角色、名字，用 Tab 分开（从表格复制出来就是这样）。有时间列就按时间；写 - 或空着＝按自动识别；删掉的行会删掉那条线',
    ph_bad: '不是乐句文件，也不是 cue-midi 脚本', ph_r_intro: '前奏', ph_r_build: '铺垫', ph_r_drop: '高潮', ph_r_break: '间奏', ph_r_main: '主体', ph_r_outro: '尾奏' },
  'zh-Hant': { l_xfunit: '長度單位', o_xfu_s: '秒', o_xfu_bar: '小節', o_xf_bars: '{n} 小節', l_xfdip: '最多降低', o_xfd_full: '完全淡出', o_xfd_db: '最多降 {n} dB',
    h_phrases: '樂句', ph_title: '樂句', ph_len: '樂句長度', ph_auto: '自動', ph_bars: '{n} 小節', ph_down: '播放頭處是強拍', ph_redo: '重新辨識',
    ph_out: '匯出', ph_in: '匯入', ph_del: '刪除', ph_name: '名字', ph_section: '段落', ph_phrase: '樂句', ph_reset: '復原全部修改',
    ph_none: '先載入一首歌', ph_sel: '點一條線來改它', ph_conf: '把握 {c}', ph_src_auto: '自動辨識', ph_src_manual: '手動', ph_src_mcp: 'AI（MCP）', ph_src_cue: 'DAW 標記',
    ph_hint: '拖動線可移動（按上面選的方式對齊；Alt：對齊到拍 · Shift：不對齊）· ←/→ 微調選中的線（Shift：一小節 · Alt：10 毫秒）· , 和 . 選前一條/後一條 · A 在播放頭加樂句線（Shift+A：段落線）· 雙擊也能加 · 滾輪縮放，Shift+滾輪左右移動 · Delete 刪除 · M 關閉 · 下面一排是畫面變化（◆）和文字：拖動改位置，點一下在時間線視窗（K）裡打開',
    ph_snap: '對齊', ph_s_bar: '小節', ph_s_beat: '拍', ph_s_step: '1/16', ph_s_none: '不對齊', ph_fit: '全曲', ph_addp: '＋樂句', ph_adds: '＋段落', ph_addt: '加在播放頭（A · Shift+A）',
    ph_pos: '小節.拍.十六分', ph_clock: '分:秒.毫秒', ph_here: '移到播放頭', ph_go: '跳到這裡', ph_text: '文字', ph_apply: '套用', ph_copy: '複製', ph_reload: '重新讀取', ph_copied: '已複製',
    ph_applied: '改了 {n} 處', ph_same: '沒有變化', ph_stale: '文字還沒套用', ph_cols: '小節.拍.十六分\t時間\t種類\t角色\t名字',
    ph_txthint: '每行一條：位置、時間、種類、角色、名字，用 Tab 分開（從表格複製出來就是這樣）。有時間欄就按時間；寫 - 或空著＝按自動辨識；刪掉的行會刪掉那條線',
    ph_bad: '不是樂句檔，也不是 cue-midi 腳本', ph_r_intro: '前奏', ph_r_build: '鋪陳', ph_r_drop: '高潮', ph_r_break: '間奏', ph_r_main: '主體', ph_r_outro: '尾奏' },
  ja: { l_xfunit: '長さの単位', o_xfu_s: '秒', o_xfu_bar: '小節', o_xf_bars: '{n} 小節', l_xfdip: '最大の下げ幅', o_xfd_full: '完全にフェード', o_xfd_db: '最大 -{n} dB',
    h_phrases: 'フレーズ', ph_title: 'フレーズ', ph_len: 'フレーズ長', ph_auto: '自動', ph_bars: '{n} 小節', ph_down: '再生位置を強拍に', ph_redo: '再検出',
    ph_out: '書き出し', ph_in: '読み込み', ph_del: '削除', ph_name: '名前', ph_section: 'セクション', ph_phrase: 'フレーズ', ph_reset: '編集をすべて取り消す',
    ph_none: '先に曲を読み込んでください', ph_sel: '線をクリックして編集', ph_conf: '確度 {c}', ph_src_auto: '自動検出', ph_src_manual: '手動', ph_src_mcp: 'AI（MCP）', ph_src_cue: 'DAW マーカー',
    ph_hint: '線をドラッグで移動（上で選んだ単位に合わせる；Alt：拍 · Shift：自由）· ←/→ 選んだ線を微調整（Shift：1 小節 · Alt：10 ms）· , と . で前後の線を選ぶ · A で再生位置にフレーズ線（Shift+A：セクション）· ダブルクリックでも追加 · ホイールで拡大縮小、Shift+ホイールで左右 · Delete で削除 · M で閉じる · 下の列は画面の変化（◆）と文字：ドラッグで移動、クリックでタイムライン（K）に開く',
    ph_snap: 'スナップ', ph_s_bar: '小節', ph_s_beat: '拍', ph_s_step: '1/16', ph_s_none: 'オフ', ph_fit: '全体', ph_addp: '＋フレーズ', ph_adds: '＋セクション', ph_addt: '再生位置に追加（A · Shift+A）',
    ph_pos: '小節.拍.16分', ph_clock: '分:秒.ミリ秒', ph_here: '再生位置へ', ph_go: 'ここへ移動', ph_text: 'テキスト', ph_apply: '適用', ph_copy: 'コピー', ph_reload: '読み直す', ph_copied: 'コピーしました',
    ph_applied: '{n} か所を変更', ph_same: '変更なし', ph_stale: 'テキストは未適用', ph_cols: '小節.拍.16分\t時間\t種類\t役割\t名前',
    ph_txthint: '1 行に 1 本：位置、時間、種類、役割、名前をタブ区切りで（表計算からのコピーはこの形）。時間の列が優先；- か空欄は自動のまま；消した行の線は削除',
    ph_bad: 'フレーズファイルでも cue-midi スクリプトでもありません', ph_r_intro: 'イントロ', ph_r_build: 'ビルド', ph_r_drop: 'ドロップ', ph_r_break: 'ブレイク', ph_r_main: 'メイン', ph_r_outro: 'アウトロ' },
};
for (const l in PHT) Object.assign(I18N[l], PHT[l]); // (other languages: tr() falls back to English)
const ROLE_COL = { intro: '#5B6CFF', build: '#F2B33D', drop: '#F2479F', break: '#12B6F0', main: '#8C8C99', outro: '#7A5BFF' }, SRC_COL = { auto: null, manual: '#FFFFFF', mcp: '#3DF2C6', cue: '#F2B33D' };
const phStripEl = document.getElementById('phstrip');
function saveBlob(blob, name) { const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = name.replace(/[\\/:*?"<>|]+/g, '_');
  document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
let phLaneDrag = null, phStripDirty = true, phSel = null, phDrag = null, phHover = null, phCanvas = null, phMsg = '', phZ = null, phFollow = false, phTxt = false, phTxtVal = null;
let phSnap = (() => { try { const v = !WE && localStorage.getItem('lyra.phsnap'); return PHR_SNAPS.includes(v) ? v : 'bar'; } catch (_) { return 'bar'; } })();
function phStripToggle() { phStripEl.hidden = !phStripEl.hidden; if (!phStripEl.hidden) { phStripBuild(); phStripDirty = true; } }
// the view: a part of the song (zoomed with the wheel) or all of it
function phSpan() { return phZ && phZ.s === song ? [phZ.t0, phZ.t1] : [0, song.dur]; }
function phSetSpan(t0, t1) { const d = song.dur, w = Math.min(d, Math.max(Math.min(2, d), t1 - t0)); t0 = Math.min(d - w, Math.max(0, t0));
  phZ = w >= d - 1e-6 ? null : { s: song, t0, t1: t0 + w }; phStripDirty = true; }
const phX = (tt, w) => { const [t0, t1] = phSpan(); return 4 + (w - 8) * (tt - t0) / (t1 - t0); };
const phT = (px, w) => { const [t0, t1] = phSpan(); return Math.min(song.dur, Math.max(0, t0 + (px - 4) / (w - 8) * (t1 - t0))); };
const phMode = e => e && e.shiftKey ? 'none' : e && e.altKey ? 'beat' : phSnap; // (the modifiers over the row's choice)
const phNear = tt => phrView(song).boundaries.find(b => Math.abs(b.t - tt) < 0.002);
function phStripKey(k, e) {
  if (k === 'Escape') { phStripEl.hidden = true; return true; }
  if (!song) return false;
  const v = phrView(song), i = phSel ? v.boundaries.findIndex(b => b.id === phSel) : -1, b = i >= 0 ? v.boundaries[i] : null;
  if ((k === 'Delete' || k === 'Backspace') && b) { phDo({ op: 'delete', id: phSel }); phSel = null; phStripBuild(); return true; }
  if ((k === 'ArrowLeft' || k === 'ArrowRight') && b && b.id !== 'start') { // nudge: one grid line (Shift: a bar, Alt: 10 ms)
    const u = e && e.shiftKey ? 'bar' : e && e.altKey ? 'none' : phSnap; phDo({ op: 'move', id: b.id, t: phrStepT(song, b.t, k === 'ArrowRight' ? 1 : -1, u, !!(e && e.shiftKey)), snap: 'none' }); phShow(); return true; }
  if (k === ',' || k === '.') { // the line before / after the selected one (none selected: around the playhead)
    const now = songT(), j = b ? i + (k === '.' ? 1 : -1) : k === '.' ? v.boundaries.findIndex(x => x.t > now + 0.01) : v.boundaries.map(x => x.t < now - 0.01).lastIndexOf(true);
    const c = v.boundaries[Math.max(0, Math.min(v.boundaries.length - 1, j < 0 ? (k === '.' ? v.boundaries.length - 1 : 0) : j))];
    if (c) { phSel = c.id; phShow(); phStripBuild(); } return true; }
  if (k === 'a' && !(e && (e.ctrlKey || e.metaKey))) { phDo({ op: 'add', t: songT(), kind: e && e.shiftKey ? 'section' : 'phrase', snap: phSnap }); return true; }
  return false;
}
function phShow() { // the selected line in the view (when zoomed in)
  const b = phSel && song ? phrView(song).boundaries.find(x => x.id === phSel) : null, [t0, t1] = song ? phSpan() : [0, 0];
  if (b && phZ && (b.t < t0 || b.t > t1)) { const sp = t1 - t0; phSetSpan(b.t - sp / 2, b.t + sp / 2); }
}
function phDo(o) { // an edit by hand. The selection follows the edited line (a detected line gets a new id once edited)
  if (!song) return;
  const was = phSel ? (phrView(song).boundaries.find(b => b.id === phSel) || {}).t : undefined; let at = was;
  try { if (o.op === 'move' || o.op === 'add') { at = phrTime(song, o); o = { ...o, t: at, snap: 'none' }; }
    phrApply(song, o, 'manual'); phMsg = ''; if (o.op !== 'delete' && at !== undefined) { const b = phNear(at); if (b) phSel = b.id; } }
  catch (err) { phMsg = String(err.message || err); }
  phStripBuild();
}
function phTxtApply() {
  try { const r = phrTextApply(song, phTxtVal !== null ? phTxtVal : phrText(song), 'manual'); phTxtVal = null; phMsg = r.changes ? tr('ph_applied').replace('{n}', r.changes) : tr('ph_same'); }
  catch (err) { phMsg = String(err.message || err); }
  phStripBuild();
}
function phStripBuild() { // the strip's controls, rebuilt when the selection, the song or the language change
  if (WE) return;
  const v = song ? phrView(song) : null, b = v && phSel ? v.boundaries.find(x => x.id === phSel) : null, esc = x => String(x).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  if (b === undefined || (v && phSel && !b)) phSel = null;
  const st = b && b.id === 'start' ? ' disabled' : '';
  const roles = PHR_ROLES.map(r => `<option value="${r}"${b && (b.role || (b.kind === 'section' && v.sections.find(c => c.id === b.id) || {}).role) === r ? ' selected' : ''}>${tr('ph_r_' + r)}</option>`).join('');
  phStripEl.innerHTML = `<canvas id="phC"></canvas><div class="bar"><b>${tr('ph_title')}</b>`
    + (v ? `<label>${tr('ph_snap')} <select id="phSnap">${PHR_SNAPS.map(m => `<option value="${m}"${m === phSnap ? ' selected' : ''}>${tr('ph_s_' + m)}</option>`).join('')}</select></label>
      <button id="phFit"${phZ && phZ.s === song ? '' : ' disabled'}>${tr('ph_fit')}</button><button id="phAddP" title="${tr('ph_addt')}">${tr('ph_addp')}</button><button id="phAddS" title="${tr('ph_addt')}">${tr('ph_adds')}</button>
      <label>${tr('ph_len')} <select id="phLen"><option value="auto">${tr('ph_auto')} (${tr('ph_bars').replace('{n}', v.phrase_bars)})</option>${[2, 4, 8, 16].map(n => `<option value="${n}"${v.phrase_bars_source === 'set' && v.phrase_bars === n ? ' selected' : ''}>${tr('ph_bars').replace('{n}', n)}</option>`).join('')}</select></label>
      <button id="phDown">${tr('ph_down')}</button><button id="phRedo">${tr('ph_redo')}</button><button id="phOut">${tr('ph_out')}</button><button id="phIn">${tr('ph_in')}</button><button id="phTxtB"${phTxt ? ' class="on"' : ''}>${tr('ph_text')}</button><button id="phReset">${tr('ph_reset')}</button></div>`
      + `<div class="bar">` + (b ? `<input id="phPos" type="text" size="9" title="${tr('ph_pos')}" value="${esc(b.pos)}"${st}><input id="phClk" type="text" size="10" title="${tr('ph_clock')}" value="${fmtClock(b.t)}"${st}>
      <button id="phHere"${st}>${tr('ph_here')}</button><button id="phGo">${tr('ph_go')}</button>
      <small>${tr('ph_src_' + b.source)}${b.source === 'auto' ? ' · ' + tr('ph_conf').replace('{c}', Math.round(100 * b.confidence) + '%') : ''}</small>
      <select id="phKind"${st}><option value="section"${b.kind === 'section' ? ' selected' : ''}>${tr('ph_section')}</option><option value="phrase"${b.kind === 'phrase' ? ' selected' : ''}>${tr('ph_phrase')}</option></select>`
        + (b.kind === 'section' ? `<select id="phRole">${roles}</select><input id="phName" type="text" size="12" placeholder="${tr('ph_name')}" value="${esc((v.sections.find(c => c.id === b.id) || {}).label || '')}">` : '')
        + `<button id="phDel"${st}>${tr('ph_del')}</button>` : `<small>${tr('ph_sel')}</small>`) + `</div>`
      + (phTxt ? `<div class="txt"><textarea id="phTxt" rows="7" spellcheck="false" wrap="off">${esc(phTxtVal !== null ? phTxtVal : phrText(song))}</textarea>
        <div class="bar"><button id="phTxtA">${tr('ph_apply')}</button><button id="phTxtC">${tr('ph_copy')}</button><button id="phTxtR">${tr('ph_reload')}</button>${phTxtVal !== null ? `<small>${tr('ph_stale')}</small>` : ''}<small>${tr('ph_txthint')}</small></div></div>` : '')
      + `<small>${phMsg ? esc(phMsg) : tr('ph_hint')}</small>` : ` <small>${tr('ph_none')}</small></div>`);
  phCanvas = phStripEl.querySelector ? phStripEl.querySelector('#phC') : null; phStripDirty = true;
  if (!v || !phStripEl.querySelector) return;
  const $ = id => phStripEl.querySelector('#' + id), on = (id, ev, f) => { const el = $(id); if (el) el.addEventListener(ev, f); };
  on('phSnap', 'change', e => { phSnap = e.target.value; try { localStorage.setItem('lyra.phsnap', phSnap); } catch (_) {} });
  on('phFit', 'click', () => { phZ = null; phStripBuild(); });
  on('phAddP', 'click', () => phDo({ op: 'add', t: songT(), kind: 'phrase', snap: phSnap }));
  on('phAddS', 'click', () => phDo({ op: 'add', t: songT(), kind: 'section', snap: phSnap }));
  on('phLen', 'change', e => phDo({ op: 'phrase_bars', bars: e.target.value }));
  on('phDown', 'click', () => phDo({ op: 'downbeat', t: songT() }));
  on('phRedo', 'click', () => phDo({ op: 'redetect' }));
  on('phReset', 'click', () => phDo({ op: 'reset' }));
  on('phOut', 'click', () => saveBlob(new Blob([JSON.stringify(phrView(song), null, 1)], { type: 'application/json' }), stripExt(song.name) + '.phrases.json'));
  on('phIn', 'click', () => { const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,.mid,.midi';
    f.onchange = async () => { const file = f.files[0]; if (!file) return; try { phrImport(song, await file.arrayBuffer(), file.name); phMsg = ''; } catch (err) { phMsg = tr('ph_bad') + ' · ' + (err.message || err); } phStripBuild(); }; f.click(); });
  on('phTxtB', 'click', () => { phTxt = !phTxt; phTxtVal = null; phStripBuild(); });
  on('phTxt', 'input', e => { const was = phTxtVal; phTxtVal = e.target.value; if (was === null) { const n = phStripEl.querySelector('.txt small'); if (n) n.insertAdjacentHTML('beforebegin', `<small>${tr('ph_stale')}</small>`); } });
  on('phTxt', 'keydown', e => { if (e.key !== 'Tab' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return; // (Tab types a tab: the columns' separator)
    e.preventDefault(); const ta = e.target; ta.setRangeText('\t', ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); });
  on('phTxtA', 'click', phTxtApply);
  on('phTxtR', 'click', () => { phTxtVal = null; phMsg = ''; phStripBuild(); });
  on('phTxtC', 'click', () => { const ta = $('phTxt'), txt = ta.value, done = () => { phMsg = tr('ph_copied'); phStripBuild(); };
    const old = () => { ta.focus(); ta.select(); try { document.execCommand('copy'); done(); } catch (_) {} };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, old); else old(); });
  const exact = (id, val) => phDo({ op: 'move', id, t: val, snap: 'none' });
  on('phPos', 'change', e => exact(phSel, e.target.value.trim()));
  on('phClk', 'change', e => exact(phSel, e.target.value.trim()));
  on('phHere', 'click', () => phDo({ op: 'move', id: phSel, t: songT(), snap: phSnap }));
  on('phGo', 'click', () => { const x = phrView(song).boundaries.find(y => y.id === phSel); if (x) { seekTo(x.t); phShow(); } });
  on('phKind', 'change', e => phDo({ op: 'set', id: phSel, kind: e.target.value }));
  on('phRole', 'change', e => phDo({ op: 'set', id: phSel, role: e.target.value }));
  on('phName', 'change', e => phDo({ op: 'set', id: phSel, label: e.target.value }));
  on('phDel', 'click', () => { phDo({ op: 'delete', id: phSel }); phSel = null; phStripBuild(); });
  const at = e => { const r = phCanvas.getBoundingClientRect(); return { px: e.clientX - r.left, py: e.clientY - r.top, w: r.width }; };
  const hit = (px, w) => { let best = null; for (const x of phrView(song).boundaries) { const d = Math.abs(phX(x.t, w) - px); if (d < 7 && (!best || d < best.d)) best = { d, b: x }; } return best && best.b; };
  const snapAt = (px, w, e) => { const m = phMode(e), tt = phrSnapT(song, phT(px, w), m); return Math.min(song.dur - 0.01, Math.max(0.06, tt)); };
  phCanvas.addEventListener('pointerdown', e => { const { px, py, w } = at(e), h = hit(px, w); phHover = null;
    if (py > 84) { const m = phLaneHit(px, w); if (m) { phLaneDrag = { ...m, x0: px }; phCanvas.setPointerCapture(e.pointerId); } else seekTo(phT(px, w)); return; }
    if (h) { phSel = h.id; phDrag = h.id === 'start' ? null : { id: h.id, x0: px, t: h.t }; phCanvas.setPointerCapture(e.pointerId); phStripBuild(); }
    else seekTo(phT(px, w)); });
  phCanvas.addEventListener('pointermove', e => { const { px, py, w } = at(e);
    if (phLaneDrag) { phLaneDrag.moved = !phLaneDrag.role && (phLaneDrag.moved || Math.abs(px - phLaneDrag.x0) > 3); if (phLaneDrag.moved) phLaneDrag.t = snapAt(px, w, e); phStripDirty = true; return; }
    if (py > 84) { const m = phLaneHit(px, w); phHover = m ? { t: m.t, mark: m, line: true } : null; phStripDirty = true; return; }
    if (!phDrag) { phHover = { t: snapAt(px, w, e), line: !!hit(px, w) }; phStripDirty = true; return; }
    phDrag.moved = phDrag.moved || Math.abs(px - phDrag.x0) > 3; if (phDrag.moved) phDrag.t = snapAt(px, w, e); phStripDirty = true; });
  phCanvas.addEventListener('pointerleave', () => { phHover = null; phStripDirty = true; });
  const up = e => { const l = phLaneDrag; phLaneDrag = null; if (l) { if (l.moved) phLaneMove(l, l.t, phMode(e || {})); else tlpOpenAt(l.kind, l.i); phStripDirty = true; return; }
    const d = phDrag; phDrag = null; if (d && d.moved) phDo({ op: 'move', id: d.id, t: d.t, snap: 'none' }); phStripDirty = true; };
  phCanvas.addEventListener('pointerup', up); phCanvas.addEventListener('pointercancel', up);
  phCanvas.addEventListener('dblclick', e => { const { px, py, w } = at(e); if (py <= 84 && !hit(px, w)) phDo({ op: 'add', t: snapAt(px, w, e), kind: e.shiftKey ? 'section' : 'phrase', snap: 'none' }); });
  phCanvas.addEventListener('wheel', e => { e.preventDefault(); const { px, w } = at(e), [t0, t1] = phSpan(), sp = t1 - t0, u = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? w : 1;
    const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
    if (dx) { const d = dx * u / (w - 8) * sp; phSetSpan(t0 + d, t1 + d); }
    else { const c = phT(px, w), f = Math.exp(Math.max(-0.5, Math.min(0.5, e.deltaY * u * 0.0015))), ns = sp * f, a = (c - t0) / sp; phSetSpan(c - a * ns, c - a * ns + ns); }
    phStripBuild(); }, { passive: false });
}
function phGrid(g, w, h, t0, t1) { // the ruler: bar lines and numbers (bar 1 = the first downbeat), beats and sixteenths when there is room
  const s = song, mt = meter(), sp = t1 - t0, pxs = (w - 8) / sp, barSec = barStart(1, s.map) - barStart(0, s.map), pxBar = barSec * pxs;
  if (!(pxBar > 0.5)) return;
  const k0 = Math.floor(barOfT(t0, s.map)) - 1, k1 = Math.ceil(barOfT(t1, s.map)) + 1, every = [1, 2, 4, 8, 16, 32, 64, 128].find(n => n * pxBar >= 34) || 256;
  const lineEvery = [1, 2, 4, 8, 16, 32, 64].find(n => n * pxBar >= 5) || 128, beats = mt.qBar / (4 / mt.d), pxBeat = pxBar / beats, steps = 16 / mt.d; // (sixteenths a beat)
  g.font = '10px ' + getComputedStyle(document.body).getPropertyValue('--mono'); g.textBaseline = 'top'; g.lineWidth = 1;
  for (let k = k0; k <= k1; k++) { const tb = barStart(k, s.map); if (tb > t1 + barSec) break;
    if (pxBeat >= 7) for (let j = 1; j < beats; j++) { const tt = qTime(s.map.first + k * mt.qBar + j * 4 / mt.d, s.map) + opt.offset / 1000; if (tt < t0 || tt > t1) continue;
      const x = Math.round(4 + (tt - t0) * pxs) + 0.5; g.globalAlpha = 0.14; g.strokeStyle = T.fg; g.beginPath(); g.moveTo(x, 6); g.lineTo(x, h); g.stroke(); }
    if (pxBeat / steps >= 7) for (let j = 1; j < beats * steps; j++) { if (j % steps === 0) continue; const tt = qTime(s.map.first + k * mt.qBar + j * 0.25, s.map) + opt.offset / 1000; if (tt < t0 || tt > t1) continue;
      const x = Math.round(4 + (tt - t0) * pxs) + 0.5; g.globalAlpha = 0.07; g.strokeStyle = T.fg; g.beginPath(); g.moveTo(x, 10); g.lineTo(x, h); g.stroke(); }
    if (tb < t0 - 1e-6 || tb > t1 || (k % lineEvery + lineEvery) % lineEvery) continue;
    const x = Math.round(4 + (tb - t0) * pxs) + 0.5; g.globalAlpha = k % every ? 0.22 : 0.4; g.strokeStyle = T.fg; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
    if (!((k % every + every) % every) && k >= 0) { g.globalAlpha = 0.75; g.fillStyle = T.fg; g.fillText(String(k + 1), x + 2, 0); } }
  g.globalAlpha = 1;
}
function phLabel(g, w, x, y, txt, col) { // a time tag beside a line (to its left near the right edge)
  const tw = g.measureText(txt).width + 6, lx = x + 4 + tw > w ? x - 4 - tw : x + 4;
  g.globalAlpha = 0.85; g.fillStyle = getComputedStyle(document.body).getPropertyValue('--bg') || '#000'; g.fillRect(lx, y, tw, 13); g.globalAlpha = 1; g.fillStyle = col; g.fillText(txt, lx + 3, y + 1);
}
function phStripDraw() { // each frame while the strip shows: the ruler, the song's level, the sections, the lines, the playhead
  if (WE || phStripEl.hidden || !phCanvas || !song) return;
  const dpr = devicePixelRatio || 1, w = Math.max(1, phCanvas.clientWidth || 800), h = 84, H = h + PH_LANE, g = phCanvas.getContext('2d');
  if (phCanvas.width !== Math.round(w * dpr) || phCanvas.height !== Math.round(H * dpr)) { phCanvas.width = Math.round(w * dpr); phCanvas.height = Math.round(H * dpr); }
  const now = songT(); let [t0, t1] = phSpan();
  if (phZ && playing && !phDrag) { if (phFollow && now > t1) { const sp = t1 - t0; phSetSpan(now - 0.05 * sp, now + 0.95 * sp); [t0, t1] = phSpan(); } }
  phFollow = now >= t0 && now <= t1; // (the view pages along with the playhead once it runs off the right edge, unless scrolled away)
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, H);
  const v = phrView(song), xOf = tt => phX(tt, w), en = song.f.enR, top = 12;
  for (const c of v.sections) { if (c.end < t0 || c.t > t1) continue; g.fillStyle = ROLE_COL[c.role] || '#888'; g.globalAlpha = 0.22; const a = Math.max(4, xOf(c.t)); g.fillRect(a, top, Math.min(w - 4, xOf(c.end)) - a, h - top); }
  phGrid(g, w, h, t0, t1);
  g.globalAlpha = 0.55; g.fillStyle = T.fg; // the level, column by column (dB against the 95th percentile, -30 dB at the bottom)
  for (let x = 4; x < w - 4; x += 2) { const i = Math.max(0, Math.min(en.length - 1, Math.floor(phT(x, w) / HOP))); const y = Math.max(0, Math.min(1, (en[i] + 30) / 30)); g.fillRect(x, h - 2 - y * (h - 34), 1.5, y * (h - 34)); }
  g.font = '11px ' + getComputedStyle(document.body).getPropertyValue('--mono'); g.textBaseline = 'top';
  for (const b of v.boundaries) {
    if (b.t < t0 - 0.001 || b.t > t1 + 0.001) continue;
    const x = Math.round(xOf(b.t)) + 0.5, sec = b.kind === 'section', sel = b.id === phSel;
    g.globalAlpha = b.source === 'auto' ? 0.35 + 0.65 * b.confidence : 1; g.strokeStyle = sel ? '#F2479F' : SRC_COL[b.source] || T.fg; g.lineWidth = sel ? 2 : sec ? 1.5 : 1;
    if (b.source === 'auto' && b.confidence < 0.5) g.setLineDash([3, 3]); else g.setLineDash([]);
    g.beginPath(); g.moveTo(x, sec ? top : 30); g.lineTo(x, h); g.stroke();
    if (sec) { const c = v.sections.find(q => q.id === b.id); if (c) { g.globalAlpha = 1; g.fillStyle = ROLE_COL[c.role] || T.fg; g.fillText(c.label, x + 3, top + 1); } }
  }
  g.setLineDash([]); g.lineWidth = 1;
  phLaneDraw(g, w, h, t0, t1);
  const tag = tt => `${barBeatOf(tt)}  ${fmtClock(tt)}`;
  if (phDrag && phDrag.moved) { const x = Math.round(xOf(phDrag.t)) + 0.5; g.globalAlpha = 1; g.strokeStyle = '#F2479F'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); phLabel(g, w, x, top + 14, tag(phDrag.t), '#F2479F'); }
  else if (phHover && !phHover.line) { const x = Math.round(xOf(phHover.t)) + 0.5; g.globalAlpha = 0.5; g.strokeStyle = '#12B6F0'; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(x, top); g.lineTo(x, h); g.stroke(); g.setLineDash([]); phLabel(g, w, x, h - 15, tag(phHover.t), '#12B6F0'); }
  else if (phSel) { const b = v.boundaries.find(q => q.id === phSel); if (b && b.t >= t0 && b.t <= t1) phLabel(g, w, Math.round(xOf(b.t)) + 0.5, top + 14, tag(b.t), '#F2479F'); }
  if (phLaneDrag && phLaneDrag.moved) { const x = Math.round(xOf(phLaneDrag.t)) + 0.5; g.globalAlpha = 1; g.strokeStyle = '#5B49E6'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); phLabel(g, w, x, top + 14, tag(phLaneDrag.t), '#5B49E6'); }
  else if (phHover && phHover.mark) phLabel(g, w, Math.round(xOf(phHover.mark.t)) + 0.5, top + 14, `${phHover.mark.name}  ${tag(phHover.mark.t)}`, '#5B49E6');
  if (now >= t0 && now <= t1) { const xn = Math.round(xOf(now)) + 0.5; g.globalAlpha = 1; g.strokeStyle = '#F2479F'; g.lineWidth = 1; g.beginPath(); g.moveTo(xn, 0); g.lineTo(xn, H); g.stroke(); }
  g.globalAlpha = 1;
}
// the bridge (the MCP server's lyra_phrases / lyra_phrase_edit / lyra_phrase_import): the same edits as the strip, marked 'mcp'
if (!WE) Object.assign(window.lyraBridge, {
  phrases: () => { if (!song) throw new PhrError('no song is loaded'); return phrView(song); },
  phraseEdit: o => { const v = phrApply(song, o.ops, o.source === 'manual' ? 'manual' : 'mcp'); if (!phStripEl.hidden) phStripBuild(); return v; },
  phraseImport: o => { const r = phrImport(song, o.text !== undefined ? o.text : Uint8Array.from(atob(o.base64), c => c.charCodeAt(0)), o.name || ''); if (!phStripEl.hidden) phStripBuild(); return r.view; },
  at: o => { if (!song) throw new PhrError('no song is loaded'); const tt = songTime(o.t); return { t: r3(tt), pos: barBeatOf(tt), bar_seconds: r3(barStart(1) - barStart(0)), bpm: r2(song.map.bpm), meter: meter().label, ...(() => { const n = phrNow(tt); return { section: n.label, role: n.role, phrase: n.phrase, phrase_phase: r3(n.phrasePhase), bar_in_phrase: n.barInPhrase }; })() }; },
});
// the strip's lane (2026-12-17): the timeline's cues (diamonds) and the texts (their spans) under the song's sections, so the look
// is seen and placed against the music. Hover names one; drag moves it on the grid (as a line: Alt the beat, Shift free); a click
// opens it in the timeline window (K). One placed by section role moves with its section and is not dragged
const PH_LANE = 26;
function phLaneMarks(w) { // what the lane shows: { kind, i, t, t1, name, role }
  const out = [];
  for (const r of tlResolved(song)) out.push({ kind: 'cues', i: r.i, t: r.t, t1: r.t, name: r.c.label || Object.keys(r.c.set).join(' '), role: !!tlRoleAt(r.c.at) });
  for (const r of txResolved(song)) out.push({ kind: 'texts', i: r.i, t: r.t, t1: r.t1, name: r.c.text.split('\n')[0], role: !!tlRoleAt(r.c.at) });
  return out;
}
function phLaneHit(px, w) { // the mark under the pointer (a cue near its diamond, a text near its start or inside its span)
  let best = null;
  for (const m of phLaneMarks(w)) { const x = phX(m.t, w), d = Math.abs(x - px), inside = m.kind === 'texts' && px > x && px < phX(m.t1, w);
    if ((d < 7 || inside) && (!best || d < best.d)) best = { d, m }; }
  return best && best.m;
}
function phLaneDraw(g, w, h, t0, t1) {
  const y = h + 3, lh = PH_LANE - 6, xOf = tt => phX(tt, w);
  g.globalAlpha = 0.35; g.fillStyle = T.fg; g.fillRect(4, h + 0.5, w - 8, 1);
  g.font = '10px ' + getComputedStyle(document.body).getPropertyValue('--mono'); g.textBaseline = 'middle';
  for (const m of phLaneMarks(w)) {
    if (m.t1 < t0 || m.t > t1) continue;
    const a = xOf(m.t), drag = phLaneDrag && phLaneDrag.kind === m.kind && phLaneDrag.i === m.i;
    g.setLineDash(m.role ? [3, 2] : []);
    if (m.kind === 'texts') { const b = Math.max(a + 3, xOf(m.t1));
      g.globalAlpha = drag ? 0.3 : 0.55; g.fillStyle = '#12B6F0'; g.fillRect(a, y + lh / 2, b - a, lh / 2 - 1); g.globalAlpha = 1; g.strokeStyle = '#12B6F0'; g.strokeRect(a + 0.5, y + lh / 2 + 0.5, b - a - 1, lh / 2 - 2);
      g.save(); g.beginPath(); g.rect(a, y + lh / 2, b - a, lh / 2); g.clip(); g.fillStyle = T.fg; g.fillText(m.name, a + 3, y + lh * 0.75); g.restore();
    } else {
      const cx = Math.round(a) + 0.5, cy = y + lh / 4, r = 4.5;
      g.globalAlpha = drag ? 0.4 : 1; g.fillStyle = '#5B49E6'; g.strokeStyle = '#8C7BFF';
      g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy); g.closePath(); g.fill(); g.stroke();
      g.globalAlpha = 0.85; g.fillStyle = T.fg; g.fillText(m.name.slice(0, 24), cx + 7, cy);
    }
  }
  g.setLineDash([]); g.globalAlpha = 1; g.textBaseline = 'top';
}
function phLaneMove(m, tt, mode) { // a cue or text dragged to tt (already on the grid): kept as a bar.beat.sixteenth on the grid, seconds when free
  const s = song, at = mode === 'none' ? r3(tt) : barBeatOf(tt, s);
  try {
    if (m.kind === 'cues') { s.tl[m.i] = tlCheck({ ...s.tl[m.i], at }, s); tlKeep(s); }
    else { s.tx[m.i] = txCheck({ ...s.tx[m.i], at }, s); txKeep(s); }
    phMsg = '';
  } catch (e) { phMsg = String(e.message || e); }
  if (tlPanelEl && !tlPanelEl.hidden) { tlpVal = null; tlpBuild(); }
  phStripBuild();
}
