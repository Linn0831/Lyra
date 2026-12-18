// ---------- the subject (the groundwork, 2026-12-16): one picture of His own (a logo: PNG, WebP, JPEG or SVG) in the middle of the view,
// drawn with the logo layer (so ?only=logo, a bridge export's layers and the effects carry it). Where it comes from, the first that gives one:
// window.LYRA_SUBJECT (a data: URL that a build puts in the page, as the Linn art player's does), ?subject=URL (a picture from another site
// stops video and frame exports: the browser keeps such a canvas from being read), the one chosen in P > SUBJECT (kept in this browser), or the
// bridge / MCP (lyra_subject, from a file path). The picture is cut to what it draws (its transparent border dropped), at most 2400 px wide.
// Settings: subj on|off, subjsize (its width on the 2560 px view), subjy (its centre above or below the middle), subjtint (fg: drawn in
// the theme's ink, as a one-colour logo; own: its own colours), subjpulse (0..1: how far the kick and the phrases push it).
// It follows the phrases: at each section start it pushes in (a drop the most) and settles over that bar ----------
const SUBJ = { pic: null, name: '', from: '', ink: null, inkOf: '', blob: null };
const SJT = {
  en: { s_subj: 'subject', b_subj_pick: 'choose a picture…', b_subj_clear: 'remove', l_subjsize: 'size', l_subjy: 'height', l_subjtint: 'colour', o_st_fg: 'one colour (the theme’s)',
    o_st_own: 'its own colours', l_subjpulse: 'push', c_subj: 'show the subject', sj_none: 'no subject: choose your logo (PNG, SVG, WebP; a transparent background works best)',
    sj_on: 'subject: {name}', sj_built: 'subject: built into this page ({name})', sj_bad: 'Could not read {name} as a picture.' },
  'zh-Hans': { s_subj: '主体', b_subj_pick: '选择图片…', b_subj_clear: '移除', l_subjsize: '大小', l_subjy: '高度', l_subjtint: '颜色', o_st_fg: '单色（跟随主题）',
    o_st_own: '原图颜色', l_subjpulse: '推动', c_subj: '显示主体', sj_none: '没有主体：选择你的 logo（PNG、SVG、WebP；透明背景效果最好）',
    sj_on: '主体：{name}', sj_built: '主体：页面自带（{name}）', sj_bad: '无法把 {name} 读成图片。' },
  'zh-Hant': { s_subj: '主體', b_subj_pick: '選擇圖片…', b_subj_clear: '移除', l_subjsize: '大小', l_subjy: '高度', l_subjtint: '顏色', o_st_fg: '單色（跟隨主題）',
    o_st_own: '原圖顏色', l_subjpulse: '推動', c_subj: '顯示主體', sj_none: '沒有主體：選擇你的 logo（PNG、SVG、WebP；透明背景效果最好）',
    sj_on: '主體：{name}', sj_built: '主體：頁面內建（{name}）', sj_bad: '無法把 {name} 讀成圖片。' },
  ja: { s_subj: 'サブジェクト', b_subj_pick: '画像を選ぶ…', b_subj_clear: '外す', l_subjsize: 'サイズ', l_subjy: '高さ', l_subjtint: '色', o_st_fg: '単色（テーマの色）',
    o_st_own: '画像の色', l_subjpulse: '押し出し', c_subj: 'サブジェクトを表示', sj_none: 'サブジェクトなし：ロゴを選んでください（PNG・SVG・WebP、透明背景がおすすめ）',
    sj_on: 'サブジェクト：{name}', sj_built: 'サブジェクト：ページに内蔵（{name}）', sj_bad: '{name} を画像として読めませんでした。' } };
for (const l in SJT) if (I18N[l]) Object.assign(I18N[l], SJT[l]);

async function subjDecode(src) { // a URL or a Blob -> an image (an SVG with no size of its own: 1024 px square)
  const u = typeof src === 'string' ? src : URL.createObjectURL(src), im = new Image(); im.src = u;
  try { await im.decode(); } finally { if (u !== src) URL.revokeObjectURL(u); }
  return im;
}
function subjCut(im) { // the picture at most 2400 px wide, cut to its drawn part (a picture from another site stays whole: it cannot be read)
  const iw = im.naturalWidth || im.width || 1024, ih = im.naturalHeight || im.height || 1024, k = Math.min(1, 2400 / iw);
  const w = Math.max(1, Math.round(iw * k)), h = Math.max(1, Math.round(ih * k)), c = mk(w, h), g = c.getContext('2d');
  g.drawImage(im, 0, 0, w, h);
  try {
    const d = g.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 >= x0 && (x0 > 0 || y0 > 0 || x1 < w - 1 || y1 < h - 1)) { const t = mk(x1 - x0 + 1, y1 - y0 + 1); t.getContext('2d').drawImage(c, -x0, -y0); return t; }
  } catch (e) { /* from another site: kept whole */ }
  return c;
}
function subjUse(pic, name, from, blob = null) { SUBJ.pic = pic; SUBJ.name = name; SUBJ.from = from; SUBJ.blob = blob; SUBJ.ink = null; SUBJ.inkOf = ''; if (typeof panelSync === 'function' && panelEl.innerHTML) panelSync(); }
async function subjSet(blob, name, keep = true) { // His own picture (a Blob): shown, and kept in this browser
  let im; try { im = await subjDecode(blob); } catch (e) { throw new Error(tr('sj_bad').replace('{name}', name)); }
  subjUse(subjCut(im), name, 'own', blob);
  if (keep && !WE) DB.set('subject', { blob, name }).catch(() => {});
}
function subjClear() { // back to the page's own subject (or none)
  if (!WE) DB.set('subject', null).catch(() => {});
  SUBJ.pic = null; SUBJ.name = ''; SUBJ.from = ''; SUBJ.blob = null; subjBuiltIn();
  if (typeof panelSync === 'function' && panelEl.innerHTML) panelSync();
}
async function subjBuiltIn() { // the page's own subject (a build's data: URL, or ?subject=)
  const u = window.LYRA_SUBJECT || (!WE && q.get('subject')) || ''; if (!u) return false;
  try { const im = await subjDecode(u); if (!SUBJ.pic) subjUse(subjCut(im), window.LYRA_SUBJECT ? window.LYRA_SUBJECT_NAME || 'logo' : u.split('/').pop().split('?')[0], 'built'); return true; }
  catch (e) { return false; }
}
async function subjBoot() { // at start: the one kept in this browser, else the page's own
  if (!WE) try { const k = await DB.get('subject'); if (k && k.blob) { await subjSet(k.blob, k.name, false); return; } } catch (e) { /* none kept, or unreadable */ }
  await subjBuiltIn();
}
function subjInk() { // the picture in the theme's ink (made again when the theme changes)
  if (opt.subjtint === 'own') return SUBJ.pic;
  if (SUBJ.ink && SUBJ.inkOf === T.fg) return SUBJ.ink;
  const p = SUBJ.pic, c = mk(p.width, p.height), g = c.getContext('2d');
  g.drawImage(p, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = T.fg; g.fillRect(0, 0, p.width, p.height);
  SUBJ.ink = c; SUBJ.inkOf = T.fg; return c;
}
function subjPush(tt) { // how far the phrases push the subject in at song time tt (0: none): at a section start, settling over its bar
  if (WE || !song || !song.map) return 0;
  let n; try { n = phrNow(tt); } catch (e) { return 0; }
  if (!n) return 0;
  const c = n.view.sections[n.section], bar = 60 / song.map.bpm * meter().qBar, x = (tt - c.t) / bar;
  if (n.section === 0 || x < 0 || x >= 1) return 0;
  return (c.role === 'drop' ? 0.09 : c.role === 'break' ? -0.04 : 0.05) * (1 - x) ** 2;
}
function subject() {
  if (!SUBJ.pic || opt.subj === 'off') return;
  if (typeof lookSubj === 'function' && lookSubj()) return; // (a look other than the default puts it in its own place: 74-look.js)
  const still = RMQ && RMQ.matches, p = SUBJ.pic, w = +opt.subjsize, h = w * p.height / p.width;
  const k = 1 + (still || !F ? 0 : +opt.subjpulse * (0.05 * F.kick + subjPush(F.tt)));
  ctx.save(); ctx.translate(W / 2, H / 2 + +opt.subjy); ctx.scale(k, k);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(subjInk(), -w / 2, -h / 2, w, h);
  ctx.restore();
}
function subjPanel() { // P > SUBJECT: its controls go in before the reset button
  const at = document.getElementById('o_reset'); if (!at || document.getElementById('o_subjpick')) return;
  const sel = (id, items) => `<select id="o_${id}">${items.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>`;
  const row = (lab, ctl, out = '') => `<label><span>${lab}</span>${ctl}<output id="v_${out}"></output></label>`;
  const rng = (id, a, b, st) => `<input type="range" id="o_${id}" min="${a}" max="${b}" step="${st}">`;
  at.insertAdjacentHTML('beforebegin', `<h4>${tr('s_subj')}</h4><div class="chk"><label><input type="checkbox" id="o_subj"><span>${tr('c_subj')}</span></label></div>`
    + row(tr('l_subjsize'), rng('subjsize', 200, 2400, 10), 'subjsize') + row(tr('l_subjy'), rng('subjy', -400, 400, 5), 'subjy')
    + row(tr('l_subjtint'), sel('subjtint', [['fg', tr('o_st_fg')], ['own', tr('o_st_own')]])) + row(tr('l_subjpulse'), rng('subjpulse', 0, 1, 0.05), 'subjpulse')
    + `<div class="chk"><button id="o_subjpick">${tr('b_subj_pick')}</button><button id="o_subjclear">${tr('b_subj_clear')}</button></div><small id="o_sinfo"></small>`);
  const $ = id => document.getElementById('o_' + id);
  $('subj').addEventListener('change', e => { setOpt('subj', e.target.checked ? 'on' : 'off'); e.target.blur(); });
  for (const k of ['subjsize', 'subjy', 'subjpulse']) $(k).addEventListener('input', e => setOpt(k, e.target.value));
  $('subjtint').addEventListener('change', e => { setOpt('subjtint', e.target.value); e.target.blur(); });
  $('subjpick').addEventListener('click', e => { e.target.blur(); pickFiles('image').then(async es => { if (!es.length) return;
    try { await subjSet(es[0].file, es[0].file.name); } catch (er) { note(() => [tr('s_subj'), er.message]); } }); });
  $('subjclear').addEventListener('click', e => { e.target.blur(); subjClear(); });
}
function subjSync() {
  const $ = id => document.getElementById('o_' + id); if (!$('subjpick')) return;
  const out = (id, s) => { const o = document.getElementById('v_' + id); if (o) o.textContent = s; };
  $('subj').checked = opt.subj !== 'off'; $('subjtint').value = opt.subjtint;
  for (const k of ['subjsize', 'subjy', 'subjpulse']) if (document.activeElement !== $(k)) $(k).value = opt[k];
  out('subjsize', opt.subjsize + ' px'); out('subjy', (opt.subjy > 0 ? '+' : '') + opt.subjy + ' px'); out('subjpulse', Math.round(opt.subjpulse * 100) + '%');
  $('subjclear').disabled = SUBJ.from !== 'own';
  $('sinfo').textContent = !SUBJ.pic ? tr('sj_none') : tr(SUBJ.from === 'built' ? 'sj_built' : 'sj_on').replace('{name}', SUBJ.name);
}
if (!WE) Object.assign(window.lyraBridge, {
  // the subject: { base64, name, type } sets His picture (kept in this browser); { clear: true } goes back to the page's own; {} reads it
  async subject(a = {}) {
    if (a.clear) subjClear();
    else if (a.base64) { const b = Uint8Array.from(atob(a.base64), ch => ch.charCodeAt(0)); await subjSet(new Blob([b], { type: a.type || 'image/png' }), a.name || 'subject'); }
    return { shown: !!SUBJ.pic && opt.subj !== 'off', name: SUBJ.name || null, from: SUBJ.from || null, width: SUBJ.pic ? SUBJ.pic.width : 0, height: SUBJ.pic ? SUBJ.pic.height : 0,
      settings: { subj: opt.subj, subjsize: opt.subjsize, subjy: opt.subjy, subjtint: opt.subjtint, subjpulse: opt.subjpulse } };
  } });
subjBoot();
