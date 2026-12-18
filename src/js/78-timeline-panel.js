// ---------- the timeline window (K): the timeline's cues and the text layer's texts as lines, for people to read, type, paste from a
// spreadsheet and copy out (the same cues and texts lyra_timeline and lyra_text set). One line each; columns split by tabs (as a
// spreadsheet copies them) or by " | ". A time is bar.beat.sixteenth ("17.1.1", on the beat clock, so it follows the tempo), m:ss.mmm
// or seconds. "+ at playhead" writes a line where the song is, put on the phrase strip's grid (bar / beat / sixteenth / off).
//   cues:  time | settings (key=value …) | ramp in bars | label | transition (fade 1, stars 2 …: 81-transition.js)
//   texts: time | length (bars, or 8s) | the words (\n: a new line) | options (place, size, anim, style, colour, in any order)
// Applying replaces them all; a wrong line is named by its number and nothing changes. A third tab times the lyrics by hand (82-lyrics-tap.js) ----------
const TLPT = {
  en: { h_timeline: 'timeline & texts', tl_title: 'TIMELINE', tl_cues: 'look changes', tl_texts: 'texts', tl_apply: 'apply', tl_copy: 'copy', tl_reload: 'read again',
    tl_add: '+ at playhead', tl_go: 'go to this line', tl_close: 'close (K)', tl_applied: 'applied: {n}', tl_line: 'line {n}', tl_copied: 'copied',
    tl_stale: 'not applied yet', tl_nosong: 'load a song first', tl_here: 'playhead {pos} · {clock}',
    tl_cols_c: 'time\tsettings (key=value …)\tramp bars\tlabel\ttransition (type bars)', tl_cols_t: 'time\tlength (bars, or 8s)\twords (\\n: new line)\toptions',
    tl_hint_c: 'One cue per line. A cue changes the look from its time on, until the next cue changes it again; numbers can glide over the ramp bars. Keys: {keys}. Transition (fifth column, a type and its length in bars): {trans}; without one the look cuts.',
    tl_hint_t: 'One text per line. Options: place {place} · size {size} · anim {anim} · style {style} · colour {color} or #rrggbb. Tab or " | " between columns.' },
  'zh-Hans': { h_timeline: '时间线和文字', tl_title: '时间线', tl_cues: '画面变化', tl_texts: '文字', tl_apply: '应用', tl_copy: '复制', tl_reload: '重新读取',
    tl_add: '+ 在播放头加一行', tl_go: '跳到光标这一行', tl_close: '关闭（K）', tl_applied: '已应用：{n} 条', tl_line: '第 {n} 行', tl_copied: '已复制',
    tl_stale: '还没应用', tl_nosong: '先打开一首歌', tl_here: '播放头 {pos} · {clock}',
    tl_cols_c: '时间\t设置（键=值 …）\t渐变小节\t名字\t转场（方式 小节）', tl_cols_t: '时间\t长度（小节，或 8s）\t文字（\\n 换行）\t选项',
    tl_hint_c: '一行一个变化：从这个时间起改画面，直到下一个变化；数字可以在渐变小节里慢慢过去。能改的：{keys}。转场写在第五列，方式加小节数，比如「星散 2」：{trans}；不写就是直接切。',
    tl_hint_t: '一行一段文字。选项：位置 {place} · 大小 {size} · 出现 {anim} · 样式 {style} · 颜色 {color} 或 #rrggbb；中文也行：上 下 中 顶 底 左 右、小 大 特大、淡入 上浮 打字 乱码、宽 描边 发光、青 品红 紫。列之间用 Tab 或 " | "。' },
  'zh-Hant': { h_timeline: '時間線和文字', tl_title: '時間線', tl_cues: '畫面變化', tl_texts: '文字', tl_apply: '套用', tl_copy: '複製', tl_reload: '重新讀取',
    tl_add: '+ 在播放頭加一行', tl_go: '跳到游標這一行', tl_close: '關閉（K）', tl_applied: '已套用：{n} 條', tl_line: '第 {n} 行', tl_copied: '已複製',
    tl_stale: '還沒套用', tl_nosong: '先打開一首歌', tl_here: '播放頭 {pos} · {clock}',
    tl_cols_c: '時間\t設定（鍵=值 …）\t漸變小節\t名字\t轉場（方式 小節）', tl_cols_t: '時間\t長度（小節，或 8s）\t文字（\\n 換行）\t選項',
    tl_hint_c: '一行一個變化：從這個時間起改畫面，直到下一個變化；數字可以在漸變小節裡慢慢過去。能改的：{keys}。轉場寫在第五欄，方式加小節數，比如「星散 2」：{trans}；不寫就是直接切。',
    tl_hint_t: '一行一段文字。選項：位置 {place} · 大小 {size} · 出現 {anim} · 樣式 {style} · 顏色 {color} 或 #rrggbb；中文也行：上 下 中 頂 底 左 右、小 大 特大、淡入 上浮 打字 亂碼、寬 描邊 發光、青 品紅 紫。欄之間用 Tab 或 " | "。' },
  ja: { h_timeline: 'タイムラインと文字', tl_title: 'タイムライン', tl_cues: '画面の変化', tl_texts: '文字', tl_apply: '適用', tl_copy: 'コピー', tl_reload: '読み直す',
    tl_add: '+ 再生位置に 1 行', tl_go: 'カーソルの行へ移動', tl_close: '閉じる（K）', tl_applied: '適用：{n} 件', tl_line: '{n} 行目', tl_copied: 'コピーしました',
    tl_stale: '未適用', tl_nosong: '先に曲を開いてください', tl_here: '再生位置 {pos} · {clock}',
    tl_cols_c: '時間\t設定（キー=値 …）\tランプ小節\t名前\tトランジション（種類 小節）', tl_cols_t: '時間\t長さ（小節、または 8s）\t文字（\\n で改行）\tオプション',
    tl_hint_c: '1 行に 1 つ：その時間から次の変化まで画面を変えます。数値はランプ小節で滑らかに変わります。変えられるもの：{keys}。トランジションは 5 列目に種類と小節数（例「スター 2」）：{trans}。書かなければカットです。',
    tl_hint_t: '1 行に 1 つの文字。オプション：位置 {place} · 大きさ {size} · 登場 {anim} · スタイル {style} · 色 {color} または #rrggbb。列はタブか " | " で区切ります。' },
};
for (const l in TLPT) Object.assign(I18N[l], TLPT[l]);
// the option words people may type for a text (English, and the Chinese and Japanese ones the hint names); written out in English
const TXW = {
  place: { center: ['center', 'middle', '中', '中间', '中間', '居中', '中央'], upper: ['upper', '上'], lower: ['lower', '下'], top: ['top', '顶', '頂', '最上'], bottom: ['bottom', '底', '最下'], left: ['left', '左'], right: ['right', '右'] },
  size: { S: ['s', '小'], M: ['m', '中号', '中號'], L: ['l', '大'], XL: ['xl', '特大'] },
  anim: { fade: ['fade', '淡入', 'フェード'], rise: ['rise', '上浮', '浮上'], type: ['type', '打字', 'タイプ'], scramble: ['scramble', '乱码', '亂碼', 'ノイズ'] },
  style: { plain: ['plain', '普通', 'プレーン'], wide: ['wide', '宽', '寬', 'ワイド'], outline: ['outline', '描边', '描邊', 'アウトライン'], glow: ['glow', '发光', '發光', 'グロー'] },
  color: { fg: ['fg', '默认色', '預設色', '既定色'], cyan: ['cyan', '青'], magenta: ['magenta', '品红', '品紅', 'マゼンタ'], violet: ['violet', '紫'] },
};
const TXDEF = { place: 'lower', size: 'M', anim: 'fade', style: 'plain', color: 'fg' };
function tlpAt(at, s) { // a kept time as it is written in a line
  if (typeof at === 'number') return fmtClock(at);
  if (at && typeof at === 'object' && at.role) return `${at.role}${at.n ? '#' + at.n : ''}${at.bars ? (at.bars > 0 ? '+' : '') + at.bars : ''}`;
  if (at && typeof at === 'object') { const bt = at.beat === undefined ? 1 : at.beat; return Number.isInteger(+at.bar) && Number.isInteger(+bt) ? `${at.bar}.${bt}.1` : fmtClock(songTime(at, s)); }
  return String(at);
}
const tlpCols = line => (line.includes('\t') ? line.split('\t') : line.split('|')).map(c => c.trim());
function tlpText(kind, s) { // the cues or the texts as lines (a heading line first)
  if (kind === 'cues') return [`# ${tr('tl_cols_c')}`].concat(tlCues(s).map(c => [tlpAt(c.at, s), Object.entries(c.set).map(([k, v]) => `${k}=${v}`).join(' '), c.ramp_bars || '', c.label || '',
    c.transition ? `${c.transition} ${c.transition_bars}` : ''].join('\t').replace(/\t+$/, ''))).join('\n');
  return [`# ${tr('tl_cols_t')}`].concat(txList(s).map(c => [tlpAt(c.at, s), c.seconds ? `${c.seconds}s` : c.bars, c.text.replace(/\n/g, '\\n'),
    ['place', 'size', 'anim', 'style', 'color'].filter(k => c[k] && c[k] !== TXDEF[k]).map(k => c[k]).join(' ')].join('\t').replace(/\t+$/, ''))).join('\n');
}
function tlpTime(x) { const v = x.trim(); return /^-?\d+(\.\d+)?$/.test(v) ? +v : v; } // (seconds as a number, other forms as written)
function tlpWord(w) { // an option word -> [key, value] (null: not one)
  const m = /^(place|size|anim|style|colou?r)=(.+)$/i.exec(w); if (m) return [m[1].toLowerCase().replace('colour', 'color'), m[2]];
  if (/^#[0-9a-f]{6}$/i.test(w)) return ['color', w.toLowerCase()];
  const lw = w.toLowerCase();
  for (const [k, vals] of Object.entries(TXW)) for (const [v, words] of Object.entries(vals)) if (words.includes(lw)) return [k, v];
  return null;
}
function tlpParse(kind, s, text) { // lines -> the cues or texts, each checked as the bridge checks it; a wrong line throws with its number
  const out = [];
  String(text).replace(/\r/g, '').split('\n').forEach((line, i) => {
    if (!line.trim() || /^\s*#/.test(line)) return;
    const c = tlpCols(line), at = tlpTime(c[0] || '');
    try {
      if (at === '') throw new TlError('no time in the first column');
      let item;
      if (kind === 'cues') {
        const set = {};
        for (const w of (c[1] || '').split(/\s+/).filter(Boolean)) { const m = /^([a-z]+)=(.*)$/i.exec(w); if (!m) throw new TlError(`"${w}" is not key=value`); set[m[1]] = /^-?\d+(\.\d+)?$/.test(m[2]) ? +m[2] : m[2]; }
        item = { at, set }; if (c[2] && c[2] !== '-') item.ramp_bars = +c[2]; if (c[3] && c[3] !== '-') item.label = c[3];
        if (c[4] && c[4] !== '-') { const m = /^(\S+?)(?:[\s:：]+(\d+(?:\.\d+)?|\d+\/\d+))?\s*(?:bars?|小节|小節|小節)?$/i.exec(c[4]); // ("fade 1", "fade:1", "星散 2", "flash 1/2")
          if (!m) throw new TlError(`"${c[4]}" is a transition and its bars, such as "fade 1"`);
          item.transition = trWord(m[1]) || m[1]; if (m[2]) item.transition_bars = m[2].includes('/') ? m[2].split('/')[0] / m[2].split('/')[1] : +m[2]; }
        out.push(tlCheck(item, s));
      } else {
        item = { at, text: (c[2] || '').replace(/\\n/g, '\n') };
        const len = (c[1] || '').trim(), sec = /^(\d+(?:\.\d+)?)\s*(s|sec|秒)$/i.exec(len), bars = /^(\d+(?:\.\d+)?)\s*(bars?|小节|小節)?$/i.exec(len);
        if (sec) item.seconds = +sec[1]; else if (bars) item.bars = +bars[1]; else if (len && len !== '-') throw new TlError(`length "${len}" is a number of bars (4) or seconds (8s)`);
        for (const w of (c[3] || '').split(/\s+/).filter(Boolean)) { const kv = tlpWord(w); if (!kv) throw new TlError(`"${w}" is not an option (place, size, anim, style, colour)`); item[kv[0]] = kv[1]; }
        out.push(txCheck(item, s));
      }
    } catch (e) { if (e instanceof TlError) throw new TlError(`${tr('tl_line').replace('{n}', i + 1)}: ${e.message}`); throw e; }
  });
  if (out.length > (kind === 'cues' ? TLMAX : TXMAX)) throw new TlError(`at most ${kind === 'cues' ? TLMAX : TXMAX}`);
  return out;
}
function tlpApply(kind, s, text) { // the lines as the song's cues or texts (all of them); answers how many
  const list = tlpParse(kind, s, text);
  if (kind === 'cues') { s.tl = list; tlKeep(s); } else { s.tx = list; txKeep(s); }
  return list.length;
}
// the window
const tlPanelEl = WE ? null : document.getElementById('tlpanel');
let TLP = { tab: 'texts' }, tlpVal = null, tlpMsg = '';
try { Object.assign(TLP, JSON.parse(localStorage.getItem('lyra.tlp')) || {}); } catch (_) {}
function tlpToggle() { if (!tlPanelEl) return; tlPanelEl.hidden = !tlPanelEl.hidden; if (!tlPanelEl.hidden) { tlpVal = null; tlpMsg = ''; tlpBuild(); } }
function tlpBuild() {
  if (!tlPanelEl) return;
  const esc = x => String(x).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), kind = TLP.tab === 'cues' || TLP.tab === 'lyrics' ? TLP.tab : 'texts';
  const tabs = `<div class="bar"><b>${tr('tl_title')}</b>${['texts', 'cues', 'lyrics'].map(k => `<button data-tab="${k}"${k === kind ? ' class="on"' : ''}>${tr(k === 'cues' ? 'tl_cues' : k === 'lyrics' ? 'tl_lyrics' : 'tl_texts')}</button>`).join('')}<span class="sp"></span><button id="tlpX" title="${tr('tl_close')}">×</button></div>`;
  const tabsWire = () => { for (const b of tlPanelEl.querySelectorAll('[data-tab]')) b.addEventListener('click', () => { TLP.tab = b.dataset.tab; tlpVal = null; tlpMsg = ''; try { localStorage.setItem('lyra.tlp', JSON.stringify(TLP)); } catch (_) {} tlpBuild(); });
    const x = tlPanelEl.querySelector('#tlpX'); if (x) x.addEventListener('click', () => { tlPanelEl.hidden = true; }); };
  if (kind === 'lyrics') { // (the lyrics tab: 82-lyrics-tap.js)
    tlPanelEl.innerHTML = tabs + lytBuild(); tlpHere(); if (!tlPanelEl.querySelector) return;
    tabsWire(); if (song) lytWire(sel => tlPanelEl.querySelector(sel), tlpBuild); return;
  }
  const hint = kind === 'cues' ? tr('tl_hint_c').replace('{keys}', TLKEYS.join(' ')).replace('{trans}', TRTYPES.filter(k => k !== 'cut').map(trShow).join(' '))
    : tr('tl_hint_t').replace('{place}', TX.place.join(' ')).replace('{size}', Object.keys(TX.size).join(' ')).replace('{anim}', TX.anim.join(' ')).replace('{style}', TX.style.join(' ')).replace('{color}', TX.color.join(' '));
  tlPanelEl.innerHTML = tabs
    + (song ? `<textarea id="tlpT" rows="12" spellcheck="false" wrap="off">${esc(tlpVal !== null ? tlpVal : tlpText(kind, song))}</textarea>
      <div class="bar"><button id="tlpA">${tr('tl_apply')}</button><button id="tlpC">${tr('tl_copy')}</button><button id="tlpR">${tr('tl_reload')}</button><button id="tlpN">${tr('tl_add')}</button><button id="tlpG">${tr('tl_go')}</button><button id="tlpS">${tr('sc_save')}</button><button id="tlpU">${tr('sc_use')}</button>
      <small id="tlpH"></small>${tlpVal !== null ? `<small class="stale">${tr('tl_stale')}</small>` : ''}</div><small>${tlpMsg ? esc(tlpMsg) : esc(hint)}</small>`
      : `<small>${tr('tl_nosong')}</small>`);
  tlpHere();
  if (!tlPanelEl.querySelector) return;
  const $ = id => tlPanelEl.querySelector('#' + id), on = (id, ev, f) => { const el = $(id); if (el) el.addEventListener(ev, f); };
  tabsWire();
  if (!song) return;
  on('tlpT', 'input', e => { const was = tlpVal; tlpVal = e.target.value; if (was === null) { const n = $('tlpH'); if (n) n.insertAdjacentHTML('afterend', `<small class="stale">${tr('tl_stale')}</small>`); } });
  on('tlpT', 'keydown', e => { if (e.key !== 'Tab' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return; // (Tab types a tab: the columns' separator)
    e.preventDefault(); const ta = e.target; ta.setRangeText('\t', ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); });
  on('tlpA', 'click', () => { try { const n = tlpApply(kind, song, tlpVal !== null ? tlpVal : tlpText(kind, song)); tlpVal = null; tlpMsg = tr('tl_applied').replace('{n}', n); } catch (err) { tlpMsg = String(err.message || err); } tlpBuild(); });
  on('tlpR', 'click', () => { tlpVal = null; tlpMsg = ''; tlpBuild(); });
  on('tlpC', 'click', () => { const ta = $('tlpT'), txt = ta.value, done = () => { tlpMsg = tr('tl_copied'); tlpVal = txt === tlpText(kind, song) ? null : txt; tlpBuild(); };
    const old = () => { ta.focus(); ta.select(); try { document.execCommand('copy'); done(); } catch (_) {} };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, old); else old(); });
  on('tlpN', 'click', () => { const ta = $('tlpT'), at = tlpHerePos(), line = kind === 'cues' ? `${at}\tparticles=0` : `${at}\t4\t${tr('tl_texts')}\tlower fade`;
    const p0 = ta.value.lastIndexOf('\n', Math.max(0, ta.selectionStart - 1)) + 1, start = ta.selectionStart > 0 && ta.value[ta.selectionStart - 1] !== '\n' ? ta.value.indexOf('\n', ta.selectionStart) : p0;
    const pos = start < 0 ? ta.value.length : start, pre = pos > 0 && ta.value[pos - 1] !== '\n' ? '\n' : '';
    ta.setRangeText(pre + line + (pos < ta.value.length && ta.value[pos] !== '\n' ? '\n' : ''), pos, pos, 'end'); ta.focus(); ta.dispatchEvent(new Event('input')); });
  on('tlpS', 'click', () => { const sc = sceneMake(); saveBlob(new Blob([JSON.stringify(sc, null, 1)], { type: 'application/json' }), `${sc.name}.lyra-scene.json`); });
  on('tlpU', 'click', () => { const f = document.createElement('input'); f.type = 'file'; f.accept = '.json';
    f.onchange = async () => { const file = f.files[0]; if (!file) return; let o = null; try { o = JSON.parse((await file.text()).replace(/^\uFEFF/, '')); } catch (_) { /* not JSON */ }
      try { const r = sceneUse(o); tlpMsg = sceneSay(r).join(' · '); } catch (err) { tlpMsg = String(err.message || err); } tlpVal = null; tlpBuild(); }; f.click(); });
  on('tlpG', 'click', () => { const ta = $('tlpT'), a = ta.value.lastIndexOf('\n', ta.selectionStart - 1) + 1, b = ta.value.indexOf('\n', ta.selectionStart), line = ta.value.slice(a, b < 0 ? undefined : b);
    if (!line.trim() || /^\s*#/.test(line)) return;
    try { const t = songTime(tlpTime(tlpCols(line)[0] || ''), song); if (Number.isFinite(t)) seekTo(t); } catch (err) { tlpMsg = String(err.message || err); tlpBuild(); } });
}
function tlpOpenAt(kind, i) { // the window opened on a cue or text (from the phrase strip's lane), its line selected
  if (!tlPanelEl) return;
  TLP.tab = kind === 'cues' ? 'cues' : 'texts'; tlpVal = null; tlpMsg = ''; tlPanelEl.hidden = false; tlpBuild();
  const ta = tlPanelEl.querySelector && tlPanelEl.querySelector('#tlpT'); if (!ta || typeof ta.value !== 'string') return;
  const lines = ta.value.split('\n'); let a = 0; for (let k = 0; k < i + 1 && k < lines.length; k++) a += lines[k].length + 1;
  const ln = lines[i + 1] || ''; ta.focus(); ta.setSelectionRange(a, a + ln.length);
}
function tlpHerePos() { // the playhead put on the phrase strip's grid, written as a line's time
  const t = typeof phrSnapT === 'function' ? phrSnapT(song, songT(), phSnap) : songT();
  const pos = barBeatOf(t); // (before the first downbeat, bar 0 or less: as a clock time)
  return phSnap === 'none' || !/^[1-9]/.test(pos) ? fmtClock(Math.max(0, t)) : pos;
}
function tlpHere() { // the playhead's place, shown in the window's row (kept current by the frame loop while the window is open)
  if (!tlPanelEl || tlPanelEl.hidden || !song || !tlPanelEl.querySelector) return;
  const el = tlPanelEl.querySelector('#tlpH'); if (!el) return;
  const t = songT(), txt = tr('tl_here').replace('{pos}', barBeatOf(t)).replace('{clock}', fmtClock(t));
  if (el.textContent !== txt) el.textContent = txt;
}
