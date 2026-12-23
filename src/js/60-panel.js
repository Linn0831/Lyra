// ---------- the settings panel (P) ----------
const panelEl = document.getElementById('panel'); let panelT = null;
const pDoc = () => panelEl.ownerDocument || document, pGet = id => { const d = pDoc(); return document.getElementById(id) || (d !== document ? d.getElementById(id) : null); }; // (the document the settings window is in, the page's or the small window's, and a control of it by its id: 62-panel-out.js)
function setOpt(k, v) { // a setting changed: keep it, save, and redo what hangs on it
  const rpm0 = k === 'spin' || k === 'rpm' ? discRpm() : 0;
  opt[k] = pFix(k, v); if (k === 'fx') savedFx = opt.fx; optSave();
  if (k === 'spin' || k === 'rpm') discPh += (song ? songT() : 0) * (rpm0 - discRpm()) / 60 * TAU; // (the disc keeps its angle, and turns on at the new speed)
  if (song && ['meter', 'group', 'sub', 'bpm'].includes(k)) remap(song);
  if (song && k === 'sens') react(song);
  field.width = opt.width;
  if (k === 'lang') applyLang();
  panelSync();
}
function panelBuild() {
  const sel = (id, items) => `<select id="o_${id}">${items.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>`;
  const row = (lab, ctl, out = '') => `<label><span>${lab}</span>${ctl}<output id="v_${out}"></output></label>`;
  const rng = (id, a, b, st) => `<input type="range" id="o_${id}" min="${a}" max="${b}" step="${st}">`;
  // (the languages are listed by their own names, so each can be found from any other)
  panelEl.innerHTML = `<h4>${tr('s_lang')}</h4>`
    + row(tr('l_lang'), sel('lang', [['auto', tr('o_lang_auto')], ...LANGN]))
    + `<h4>${tr('s_meter')}</h4>`
    + row(tr('l_beats'), sel('n', [2, 3, 4, 5, 6, 7].map(x => [x, x])), 'n') + row(tr('l_unit'), sel('d', [[4, tr('o_unit4')], [8, tr('o_unit8')]]))
    + row(tr('l_group'), '<input type="text" id="o_group" spellcheck="false">') + row(tr('l_steps'), sel('sub', [['8', tr('o_sub8')], ['16', tr('o_sub16')], ['t', tr('o_subt')]]), 'steps')
    + `<h4>${tr('s_tempo')}</h4>` + row(tr('l_bpm'), sel('bmode', [['auto', tr('o_auto')], ['man', tr('o_manual')]]), 'bpm') + row(tr('l_manbpm'), '<input type="number" id="o_bpm" min="40" max="300" step="0.1">')
    + row(tr('l_offset'), rng('offset', -250, 250, 5), 'offset')
    + `<h4>${tr('s_react')}</h4>` + row(tr('l_sens'), rng('sens', -2, 2, 0.05), 'sens') + row(tr('l_shatter'), rng('shatter', 0, 2, 0.05), 'shatter')
    + row(tr('l_travel'), rng('travel', 0, 1.2, 0.05), 'travel') + row(tr('l_frame'), rng('frame', 0.3, 1, 0.01), 'frame') + row(tr('l_width'), rng('width', 0, 3, 0.05), 'width')
    + `<h4>${tr('s_idle')}</h4>` + row(tr('l_idle'), sel('idle', [[0, tr('o_idle0')], [0.5, tr('o_idle05')], [1, tr('o_idle1')], [2, tr('o_idle2')], [4, tr('o_idle4')]]))
    + `<h4>${tr('s_show')}</h4><div class="chk">` + PSHOW.filter(k => !['dcap', 'lyr', 'dhole', 'hist'].includes(k)).map(k => `<label><input type="checkbox" id="o_${k}"><span>${tr('c_' + k)}</span></label>`).join('') + '</div>'
    + `<h4>${tr('s_disc')}</h4>` + row(tr('l_disc'), sel('disc', [['corner', tr('o_d_corner')], ['dial', tr('o_d_dial')], ['behind', tr('o_d_behind')], ['off', tr('o_d_off')]]))
    + row(tr('l_dstyle'), sel('dstyle', [['picture', tr('o_ds_pic')], ['label', tr('o_ds_label')]])) + row(tr('l_spin'), sel('spin', [['auto', tr('o_spin_auto')], ['33', tr('o_spin_33')], ['45', tr('o_spin_45')], ['man', tr('o_spin_man')], ['0', tr('o_spin_0')]]))
    + row(tr('l_rpm'), rng('rpm', 1, 78, 0.5), 'rpm')
    + row(tr('l_dsrc'), sel('dsrc', [['cover', tr('o_dsrc_cover')], ['image', tr('o_dsrc_image')]]))
    + `<div class="chk"><label><input type="checkbox" id="o_dcap"><span>${tr('c_dcap')}</span></label><label><input type="checkbox" id="o_dhole"><span>${tr('c_dhole')}</span></label></div>`
    + `<div class="chk"><button id="o_imgpick">${tr('b_img_pick')}</button><button id="o_imgclear">${tr('b_img_clear')}</button><button id="o_crop" style="grid-column: 1 / -1; margin-top: 6px">${tr('b_crop')}</button></div><small id="o_dinfo"></small><small>${tr('x_disc')}</small>`
    + `<h4>${tr('s_lyr')}</h4><div class="chk"><label><input type="checkbox" id="o_lyr"><span>${tr('c_lyr')}</span></label></div>`
    + row(tr('l_lpos'), sel('lpos', [['low', tr('o_lp_low')], ['top', tr('o_lp_top')]])) + row(tr('l_lsize'), sel('lsize', [['s', tr('o_ls_s')], ['m', tr('o_ls_m')], ['l', tr('o_ls_l')]]))
    + row(tr('l_loff'), rng('loff', -5, 5, 0.05), 'loff')
    + `<div class="chk"><button id="o_lrcpick">${tr('b_lrc_pick')}</button><button id="o_lrcclear">${tr('b_lrc_clear')}</button></div><small id="o_linfo"></small><small>${tr('x_lyr')}</small>`
    + `<h4>${tr('s_extra')}</h4><div class="chk">` + PEXTRA.map(k => `<label><input type="checkbox" id="o_${k}"><span>${tr('c_' + k)}</span></label>`).join('') + `</div><small>${tr('x_extra')}</small>`
    + row(tr('l_fx'), '<input type="text" id="o_fx" spellcheck="false" placeholder="blur@back:0.4">')
    + `<button id="o_reset">${tr('reset')}</button>`; // (the other sections' controls go in before this one; hidden in the window, which has its own)
  const $ = id => pGet('o_' + id), done = el => { if (el.type !== 'range' && el.type !== 'text' && el.type !== 'number') el.blur(); };
  const on = (id, ev, fn) => $(id).addEventListener(ev, e => { fn(e.target); done(e.target); });
  on('lang', 'change', el => setOpt('lang', el.value));
  on('n', 'change', el => setOpt('meter', `${el.value}/${opt.meter.split('/')[1]}`));
  on('d', 'change', el => setOpt('meter', `${opt.meter.split('/')[0]}/${el.value}`));
  on('group', 'change', el => setOpt('group', el.value));
  on('sub', 'change', el => setOpt('sub', el.value));
  on('bmode', 'change', el => setOpt('bpm', el.value === 'auto' ? 'auto' : Math.round(clockMap().bpm * 10) / 10));
  on('bpm', 'change', el => setOpt('bpm', el.value));
  for (const k of ['offset', 'shatter', 'travel', 'frame', 'width']) on(k, 'input', el => setOpt(k, el.value));
  on('sens', 'input', el => setOpt('sens', 2 ** +el.value));
  on('idle', 'change', el => setOpt('idle', el.value));
  for (const k of [...PSHOW, ...PEXTRA]) if ($(k)) on(k, 'change', el => setOpt(k, el.checked ? 1 : 0)); // (hist: its box is in the playlist panel)
  for (const k in PDISC) on(k, 'change', el => setOpt(k, el.value));
  on('rpm', 'input', el => { const v = el.value; if (opt.spin !== 'man') setOpt('spin', 'man'); setOpt('rpm', v); }); // (moving the slider is choosing the manual speed)
  for (const k of ['lpos', 'lsize']) on(k, 'change', el => setOpt(k, el.value));
  on('fx', 'change', el => { const x = lcTake1('fx', { v: el.value, raw: el.value }); if (x.bad) { pwSay(x.bad); return; } setOpt('fx', x.v); });
  on('loff', 'input', el => { lyrOffset(Math.round(+el.value * 1000)); panelSync(); });
  on('lrcpick', 'click', () => pickFiles('lyrics').then(async es => { if (!es.length) return; if (!song) { note(() => [tr('s_lyr'), tr('ly_nosong')]); return; }
    let text = ''; try { text = lrcText(new Uint8Array(await es[0].file.arrayBuffer())); } catch (e) { /* unreadable */ }
    if (!lrcParse(text)) { note(() => [tr('s_lyr'), tr('ly_bad').replace('{name}', es[0].file.name)]); return; }
    lyrStore(lyrKey(song), { text, name: es[0].file.name, off: 0 }); }));
  on('lrcclear', 'click', () => { if (song) lyrStore(lyrKey(song), null); });
  on('imgpick', 'click', () => pickFiles('image').then(async es => { if (!es.length) return; await setUserPic(es[0].file, es[0].file.name); if (cropOf() === 'image') cropOpen(); })); // (then its circle, as an avatar is chosen)
  on('crop', 'click', () => cropOpen());
  on('imgclear', 'click', () => clearUserPic());
  lyrPanel(); subjPanel(); g3Panel(); lookPanel(); // (the subject's own section, before the reset button: 72-subject.js; the look's at the top: 74-look.js)
  pwDress(); // (the controls into the settings window's categories: 61-panel-window.js. They keep their ids and handlers)
  on('reset', 'click', () => lcReset()); // (the look's own settings to their defaults: 85-look-config.js)
}
function panelSync() { // the controls show the settings (and what auto picked)
  if (!panelEl.firstChild) panelBuild();
  const $ = id => pGet('o_' + id), out = (id, v) => { pGet('v_' + id).textContent = v; }, m = meter();
  $('lang').value = opt.lang;
  const [n, d] = opt.meter.split('/'); $('n').value = n; $('d').value = d; $('sub').value = opt.sub;
  if (pDoc().activeElement !== $('group')) $('group').value = opt.group; $('group').placeholder = m.g.every(x => x === 1) ? tr('ph_group_each') : tr('ph_group').replace('{g}', m.g.join('+'));
  out('n', m.label.split(' ')[0]); out('steps', `${m.steps}`);
  $('bmode').value = opt.bpm === 'auto' ? 'auto' : 'man'; $('bpm').disabled = opt.bpm === 'auto';
  if (pDoc().activeElement !== $('bpm')) $('bpm').value = clockMap().bpm.toFixed(1); out('bpm', clockMap().bpm.toFixed(1));
  for (const k of ['offset', 'shatter', 'travel', 'frame', 'width']) $(k).value = opt[k];
  $('sens').value = Math.log2(opt.sens);
  out('offset', `${opt.offset > 0 ? '+' : ''}${opt.offset}`); out('sens', `×${opt.sens.toFixed(2)}`); out('shatter', `×${opt.shatter.toFixed(2)}`);
  out('travel', `×${opt.travel.toFixed(2)}`); out('frame', opt.frame.toFixed(2)); out('width', `×${opt.width.toFixed(2)}`);
  $('idle').value = String(opt.idle);
  for (const k of [...PSHOW, ...PEXTRA]) if ($(k)) $(k).checked = !!opt[k];
  for (const k in PDISC) $(k).value = opt[k];
  $('rpm').value = opt.rpm; $('rpm').style.opacity = opt.spin === 'man' ? '' : '0.4'; out('rpm', `${+discRpm().toFixed(1)}`); // (the speed in use; the slider's own when spin is manual)
  $('lpos').value = opt.lpos; $('lsize').value = opt.lsize;
  const Lc = LY.cur, lo = Lc ? Lc.off / 1000 : 0; $('loff').disabled = !Lc; $('lrcclear').disabled = !Lc; $('lrcpick').disabled = !song;
  if (pDoc().activeElement !== $('loff')) $('loff').value = lo; out('loff', `${lo > 0 ? '+' : ''}${lo.toFixed(2)} s`);
  $('linfo').textContent = (Lc ? tr('ly_on').replace('{name}', Lc.name).replace('{n}', Lc.lines.filter(l => l.text).length) : song ? tr('ly_none') : tr('ly_nosong')) + (LY.msg ? ' · ' + LY.msg : '');
  const pic = discPic(); $('imgclear').disabled = !userPic; $('crop').disabled = !cropOf();
  $('dinfo').textContent = !pic ? tr('di_none') : pic === (NOW && NOW.cover) ? tr('di_cover') : tr('di_image').replace('{name}', userPic.name);
  if (pDoc().activeElement !== $('fx')) $('fx').value = opt.fx;
  subjSync(); lyrPanelSync(); g3Sync(); lookSync(); pwSync();
}
function applyLang() { // the interface in opt.lang (auto: the browser's first language): the key line, the readout, the message, the panel
  LANG = opt.lang === 'auto' ? langOf(navigator.language) : opt.lang;
  document.documentElement.lang = LANG;
  if (WE) return; // (the wallpaper shows no interface text: its labels are WE's)
  document.getElementById('keys').innerHTML = [[tr('k_space'), 'h_play'], ['&larr; &rarr;', 'h_seek'], ['F', 'h_full'], ['S', 'h_letters'], ['G', 'h_guides'],
    ['T', 'h_theme'], ['O', 'h_open'], ['L', 'h_list'], ['N', 'h_next'], ['P', 'h_settings'], ['B', 'h_tap'], ['E', 'h_export'], ['[ ]', 'h_inout'], ['M', 'h_phrases'], ['K', 'h_timeline'], ['Ctrl+S', 'h_project']].map(([k, h]) => k === 'P' ? `<button type="button" id="keyP"><b>${k}</b> ${tr(h)}</button>` : `<b>${k}</b> ${tr(h)}`).join(' &nbsp; ');
  const kp = document.getElementById('keyP'); if (kp && kp.addEventListener) kp.addEventListener('click', () => { pwToggle(); kp.blur(); }); // (P for a finger)
  hudTxt = '';
  if (noteF && !dropEl.hidden) note(noteF);
  if (panelEl.firstChild) { panelEl.innerHTML = ''; panelSync(); }
  if (xpanelEl.firstChild && !xRun) { xpanelEl.innerHTML = ''; panelXSync(); }
  if (lpanelEl.firstChild) { lpanelEl.innerHTML = ''; plSync(); }
}
