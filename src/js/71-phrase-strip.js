// ---------- the phrase strip (M): the whole song as a band, its sections in colour and its phrase lines, to correct by hand.
// Drag a line to move it (to the nearest bar; Alt: to the beat; Shift: anywhere), double-click to add a phrase line (Shift: a
// section), click a line to select it (its name, role and kind below), Delete removes it; click elsewhere to seek. The row below:
// phrase length, the downbeat at the playhead, a new detection, the phrase file out and in (a lyra-phrases .json, or a cue-midi
// .mid / .json from a DAW) ----------
const PHT = {
  en: { l_xfunit: 'fade length in', o_xfu_s: 'seconds', o_xfu_bar: 'bars', o_xf_bars: '{n} bars', l_xfdip: 'max dip', o_xfd_full: 'full fade', o_xfd_db: 'at most -{n} dB',
    h_phrases: 'phrases', ph_title: 'PHRASES', ph_len: 'phrase', ph_auto: 'auto', ph_bars: '{n} bars', ph_down: 'downbeat at playhead', ph_redo: 'detect again',
    ph_out: 'export', ph_in: 'import', ph_del: 'delete', ph_name: 'name', ph_section: 'section', ph_phrase: 'phrase', ph_reset: 'undo all edits',
    ph_none: 'load a song first', ph_sel: 'click a line to edit it', ph_conf: 'confidence {c}', ph_src_auto: 'detected', ph_src_manual: 'by hand', ph_src_mcp: 'by AI (MCP)', ph_src_cue: 'from DAW markers',
    ph_hint: 'drag a line to move it (Alt: to the beat · Shift: free) · double-click adds a phrase line (Shift: a section) · Delete removes · M closes',
    ph_bad: 'not a phrase file or a cue-midi script', ph_r_intro: 'intro', ph_r_build: 'build', ph_r_drop: 'drop', ph_r_break: 'break', ph_r_main: 'main', ph_r_outro: 'outro' },
  'zh-Hans': { l_xfunit: '长度单位', o_xfu_s: '秒', o_xfu_bar: '小节', o_xf_bars: '{n} 小节', l_xfdip: '最多降低', o_xfd_full: '完全淡出', o_xfd_db: '最多降 {n} dB',
    h_phrases: '乐句', ph_title: '乐句', ph_len: '乐句长度', ph_auto: '自动', ph_bars: '{n} 小节', ph_down: '播放头处是强拍', ph_redo: '重新识别',
    ph_out: '导出', ph_in: '导入', ph_del: '删除', ph_name: '名字', ph_section: '段落', ph_phrase: '乐句', ph_reset: '撤销全部修改',
    ph_none: '先载入一首歌', ph_sel: '点一条线来改它', ph_conf: '把握 {c}', ph_src_auto: '自动识别', ph_src_manual: '手动', ph_src_mcp: 'AI（MCP）', ph_src_cue: 'DAW 标记',
    ph_hint: '拖动线可移动（Alt：对齐到拍 · Shift：不对齐）· 双击加一条乐句线（Shift：段落线）· Delete 删除 · M 关闭',
    ph_bad: '不是乐句文件，也不是 cue-midi 脚本', ph_r_intro: '前奏', ph_r_build: '铺垫', ph_r_drop: '高潮', ph_r_break: '间奏', ph_r_main: '主体', ph_r_outro: '尾奏' },
  'zh-Hant': { l_xfunit: '長度單位', o_xfu_s: '秒', o_xfu_bar: '小節', o_xf_bars: '{n} 小節', l_xfdip: '最多降低', o_xfd_full: '完全淡出', o_xfd_db: '最多降 {n} dB',
    h_phrases: '樂句', ph_title: '樂句', ph_len: '樂句長度', ph_auto: '自動', ph_bars: '{n} 小節', ph_down: '播放頭處是強拍', ph_redo: '重新辨識',
    ph_out: '匯出', ph_in: '匯入', ph_del: '刪除', ph_name: '名字', ph_section: '段落', ph_phrase: '樂句', ph_reset: '復原全部修改',
    ph_none: '先載入一首歌', ph_sel: '點一條線來改它', ph_conf: '把握 {c}', ph_src_auto: '自動辨識', ph_src_manual: '手動', ph_src_mcp: 'AI（MCP）', ph_src_cue: 'DAW 標記',
    ph_hint: '拖動線可移動（Alt：對齊到拍 · Shift：不對齊）· 雙擊加一條樂句線（Shift：段落線）· Delete 刪除 · M 關閉',
    ph_bad: '不是樂句檔，也不是 cue-midi 腳本', ph_r_intro: '前奏', ph_r_build: '鋪陳', ph_r_drop: '高潮', ph_r_break: '間奏', ph_r_main: '主體', ph_r_outro: '尾奏' },
  ja: { l_xfunit: '長さの単位', o_xfu_s: '秒', o_xfu_bar: '小節', o_xf_bars: '{n} 小節', l_xfdip: '最大の下げ幅', o_xfd_full: '完全にフェード', o_xfd_db: '最大 -{n} dB',
    h_phrases: 'フレーズ', ph_title: 'フレーズ', ph_len: 'フレーズ長', ph_auto: '自動', ph_bars: '{n} 小節', ph_down: '再生位置を強拍に', ph_redo: '再検出',
    ph_out: '書き出し', ph_in: '読み込み', ph_del: '削除', ph_name: '名前', ph_section: 'セクション', ph_phrase: 'フレーズ', ph_reset: '編集をすべて取り消す',
    ph_none: '先に曲を読み込んでください', ph_sel: '線をクリックして編集', ph_conf: '確度 {c}', ph_src_auto: '自動検出', ph_src_manual: '手動', ph_src_mcp: 'AI（MCP）', ph_src_cue: 'DAW マーカー',
    ph_hint: '線をドラッグで移動（Alt：拍に合わせる · Shift：自由）· ダブルクリックでフレーズ線を追加（Shift：セクション）· Delete で削除 · M で閉じる',
    ph_bad: 'フレーズファイルでも cue-midi スクリプトでもありません', ph_r_intro: 'イントロ', ph_r_build: 'ビルド', ph_r_drop: 'ドロップ', ph_r_break: 'ブレイク', ph_r_main: 'メイン', ph_r_outro: 'アウトロ' },
};
for (const l in PHT) Object.assign(I18N[l], PHT[l]); // (other languages: tr() falls back to English)
const ROLE_COL = { intro: '#5B6CFF', build: '#F2B33D', drop: '#F2479F', break: '#12B6F0', main: '#8C8C99', outro: '#7A5BFF' }, SRC_COL = { auto: null, manual: '#FFFFFF', mcp: '#3DF2C6', cue: '#F2B33D' };
const phStripEl = document.getElementById('phstrip');
function saveBlob(blob, name) { const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = name.replace(/[\\/:*?"<>|]+/g, '_');
  document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
let phStripDirty = true, phSel = null, phDrag = null, phCanvas = null, phMsg = '';
function phStripToggle() { phStripEl.hidden = !phStripEl.hidden; if (!phStripEl.hidden) { phStripBuild(); phStripDirty = true; } }
function phStripKey(k) {
  if (k === 'Escape') { phStripEl.hidden = true; return true; }
  if ((k === 'Delete' || k === 'Backspace') && phSel && song) { phDo({ op: 'delete', id: phSel }); phSel = null; return true; }
  return false;
}
function phDo(o) { try { phrApply(song, o, 'manual'); phMsg = ''; } catch (err) { phMsg = String(err.message || err); } phStripBuild(); }
function phStripBuild() { // the strip's controls, rebuilt when the selection, the song or the language change
  if (WE) return;
  const v = song ? phrView(song) : null, b = v && phSel ? v.boundaries.find(x => x.id === phSel) : null, esc = x => String(x).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  if (b === undefined || (v && phSel && !b)) phSel = null;
  const roles = PHR_ROLES.map(r => `<option value="${r}"${b && (b.role || (b.kind === 'section' && v.sections.find(c => c.id === b.id) || {}).role) === r ? ' selected' : ''}>${tr('ph_r_' + r)}</option>`).join('');
  phStripEl.innerHTML = `<canvas id="phC"></canvas><div class="bar"><b>${tr('ph_title')}</b>`
    + (v ? `<label>${tr('ph_len')} <select id="phLen"><option value="auto">${tr('ph_auto')} (${tr('ph_bars').replace('{n}', v.phrase_bars)})</option>${[2, 4, 8, 16].map(n => `<option value="${n}"${v.phrase_bars_source === 'set' && v.phrase_bars === n ? ' selected' : ''}>${tr('ph_bars').replace('{n}', n)}</option>`).join('')}</select></label>
      <button id="phDown">${tr('ph_down')}</button><button id="phRedo">${tr('ph_redo')}</button><button id="phOut">${tr('ph_out')}</button><button id="phIn">${tr('ph_in')}</button><button id="phReset">${tr('ph_reset')}</button>`
      + (b ? ` &nbsp; <small>${b.pos} · ${tr('ph_src_' + b.source)}${b.source === 'auto' ? ' · ' + tr('ph_conf').replace('{c}', Math.round(100 * b.confidence) + '%') : ''}</small>
      <select id="phKind"${b.id === 'start' ? ' disabled' : ''}><option value="section"${b.kind === 'section' ? ' selected' : ''}>${tr('ph_section')}</option><option value="phrase"${b.kind === 'phrase' ? ' selected' : ''}>${tr('ph_phrase')}</option></select>`
        + (b.kind === 'section' ? `<select id="phRole">${roles}</select><input id="phName" type="text" size="12" placeholder="${tr('ph_name')}" value="${esc((v.sections.find(c => c.id === b.id) || {}).label || '')}">` : '')
        + `<button id="phDel"${b.id === 'start' ? ' disabled' : ''}>${tr('ph_del')}</button>` : ` &nbsp; <small>${tr('ph_sel')}</small>`)
      + `</div><small>${phMsg ? esc(phMsg) : tr('ph_hint')}</small>` : ` <small>${tr('ph_none')}</small></div>`);
  phCanvas = phStripEl.querySelector ? phStripEl.querySelector('#phC') : null; phStripDirty = true;
  if (!v || !phStripEl.querySelector) return;
  const $ = id => phStripEl.querySelector('#' + id), on = (id, ev, f) => { const el = $(id); if (el) el.addEventListener(ev, f); };
  on('phLen', 'change', e => phDo({ op: 'phrase_bars', bars: e.target.value }));
  on('phDown', 'click', () => phDo({ op: 'downbeat', t: songT() }));
  on('phRedo', 'click', () => phDo({ op: 'redetect' }));
  on('phReset', 'click', () => phDo({ op: 'reset' }));
  on('phOut', 'click', () => saveBlob(new Blob([JSON.stringify(phrView(song), null, 1)], { type: 'application/json' }), stripExt(song.name) + '.phrases.json'));
  on('phIn', 'click', () => { const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,.mid,.midi';
    f.onchange = async () => { const file = f.files[0]; if (!file) return; try { phrImport(song, await file.arrayBuffer(), file.name); phMsg = ''; } catch (err) { phMsg = tr('ph_bad') + ' · ' + (err.message || err); } phStripBuild(); }; f.click(); });
  on('phKind', 'change', e => phDo({ op: 'set', id: phSel, kind: e.target.value }));
  on('phRole', 'change', e => phDo({ op: 'set', id: phSel, role: e.target.value }));
  on('phName', 'change', e => phDo({ op: 'set', id: phSel, label: e.target.value }));
  on('phDel', 'click', () => { phDo({ op: 'delete', id: phSel }); phSel = null; phStripBuild(); });
  const xOf = (tt, w) => 4 + (w - 8) * tt / song.dur, tOf = (px, w) => Math.min(song.dur, Math.max(0, (px - 4) / (w - 8) * song.dur));
  const at = e => { const r = phCanvas.getBoundingClientRect(); return { px: e.clientX - r.left, w: r.width }; };
  const hit = (px, w) => { let best = null; for (const x of phrView(song).boundaries) { const d = Math.abs(xOf(x.t, w) - px); if (d < 7 && (!best || d < best.d)) best = { d, b: x }; } return best && best.b; };
  phCanvas.addEventListener('pointerdown', e => { const { px, w } = at(e), h = hit(px, w);
    if (h) { phSel = h.id; phDrag = h.id === 'start' ? null : { id: h.id, x0: px, t: h.t }; phCanvas.setPointerCapture(e.pointerId); phStripBuild(); }
    else seekTo(tOf(px, w)); });
  phCanvas.addEventListener('pointermove', e => { if (!phDrag) return; const { px, w } = at(e); phDrag.t = tOf(px, w); phDrag.moved = phDrag.moved || Math.abs(px - phDrag.x0) > 3; phDrag.snap = e.shiftKey ? 'none' : e.altKey ? 'beat' : 'bar'; phStripDirty = true; });
  const up = () => { const d = phDrag; phDrag = null; if (d && d.moved) phDo({ op: 'move', id: d.id, t: d.t, snap: d.snap }); phStripDirty = true; };
  phCanvas.addEventListener('pointerup', up); phCanvas.addEventListener('pointercancel', up);
  phCanvas.addEventListener('dblclick', e => { const { px, w } = at(e); if (!hit(px, w)) phDo({ op: 'add', t: tOf(px, w), kind: e.shiftKey ? 'section' : 'phrase', snap: e.altKey ? 'beat' : 'bar' }); });
}
function phStripDraw() { // each frame while the strip shows: the song's level, the sections, the lines, the playhead
  if (WE || phStripEl.hidden || !phCanvas || !song) return;
  const dpr = devicePixelRatio || 1, w = Math.max(1, phCanvas.clientWidth || 800), h = 72, g = phCanvas.getContext('2d');
  if (phCanvas.width !== Math.round(w * dpr)) { phCanvas.width = Math.round(w * dpr); phCanvas.height = Math.round(h * dpr); }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const v = phrView(song), xOf = tt => 4 + (w - 8) * tt / song.dur, en = song.f.enR;
  for (const c of v.sections) { g.fillStyle = ROLE_COL[c.role] || '#888'; g.globalAlpha = 0.22; g.fillRect(xOf(c.t), 14, xOf(c.end) - xOf(c.t), h - 14); }
  g.globalAlpha = 0.55; g.fillStyle = T.fg; // the level, column by column (dB against the 95th percentile, -30 dB at the bottom)
  for (let x = 4; x < w - 4; x += 2) { const i = Math.min(en.length - 1, Math.floor((x - 4) / (w - 8) * song.dur / HOP)); const y = Math.max(0, Math.min(1, (en[i] + 30) / 30)); g.fillRect(x, h - 2 - y * (h - 22), 1.5, y * (h - 22)); }
  g.font = '11px ' + getComputedStyle(document.body).getPropertyValue('--mono'); g.textBaseline = 'top';
  for (const b of v.boundaries) {
    const x = Math.round(xOf(b.t)) + 0.5, sec = b.kind === 'section', sel = b.id === phSel;
    g.globalAlpha = b.source === 'auto' ? 0.35 + 0.65 * b.confidence : 1; g.strokeStyle = sel ? '#F2479F' : SRC_COL[b.source] || T.fg; g.lineWidth = sel ? 2 : sec ? 1.5 : 1;
    if (b.source === 'auto' && b.confidence < 0.5) g.setLineDash([3, 3]); else g.setLineDash([]);
    g.beginPath(); g.moveTo(x, sec ? 0 : 30); g.lineTo(x, h); g.stroke();
    if (sec) { const c = v.sections.find(s => s.id === b.id); if (c) { g.globalAlpha = 1; g.fillStyle = ROLE_COL[c.role] || T.fg; g.fillText(c.label, x + 3, 1); } }
  }
  g.setLineDash([]);
  if (phDrag && phDrag.moved) { g.globalAlpha = 1; g.strokeStyle = '#F2479F'; g.beginPath(); g.moveTo(xOf(phDrag.t) + 0.5, 0); g.lineTo(xOf(phDrag.t) + 0.5, h); g.stroke(); }
  const xn = Math.round(xOf(songT())) + 0.5; g.globalAlpha = 1; g.strokeStyle = '#F2479F'; g.lineWidth = 1; g.beginPath(); g.moveTo(xn, 0); g.lineTo(xn, h); g.stroke();
  g.globalAlpha = 1;
}
// the bridge (the MCP server's lyra_phrases / lyra_phrase_edit / lyra_phrase_import): the same edits as the strip, marked 'mcp'
if (!WE) Object.assign(window.lyraBridge, {
  phrases: () => { if (!song) throw new PhrError('no song is loaded'); return phrView(song); },
  phraseEdit: o => { const v = phrApply(song, o.ops, o.source === 'manual' ? 'manual' : 'mcp'); if (!phStripEl.hidden) phStripBuild(); return v; },
  phraseImport: o => { const r = phrImport(song, o.text !== undefined ? o.text : Uint8Array.from(atob(o.base64), c => c.charCodeAt(0)), o.name || ''); if (!phStripEl.hidden) phStripBuild(); return r.view; },
  at: o => { if (!song) throw new PhrError('no song is loaded'); const tt = songTime(o.t); return { t: r3(tt), pos: barBeatOf(tt), bar_seconds: r3(barStart(1) - barStart(0)), bpm: r2(song.map.bpm), meter: meter().label, ...(() => { const n = phrNow(tt); return { section: n.label, role: n.role, phrase: n.phrase, phrase_phase: r3(n.phrasePhase), bar_in_phrase: n.barInPhrase }; })() }; },
});
