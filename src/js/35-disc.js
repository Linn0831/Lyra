// ---------- the disc (round 7): the song's embedded cover, or a picture of His own, spinning like a record while the song plays (33⅓ rpm on the
// song's clock, so a still, a pause and a video export all hold the same turn; still when the system asks for less motion, P > DISC > spin).
// Placement (P > DISC): a record in the lower right corner (the default), one inside the dial ring, or a large one behind the
// whole logo; off. Nothing is drawn without a picture, so with no cover the look is round 6's ----------
const RMQ = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
let NOW = null; // the song loaded: { title, artist, album, cover (a square canvas, or null) }
let userPic = null; // the user's own picture for the disc: { pic (a square canvas), name, blob (its file), crop (the circle chosen, or null), kept (in this browser) }
const DISC = { corner: { x: 2185, y: 1078, r: 140, a: 1 }, dial: { r: 186, a: 1 }, behind: { x: W / 2, y: H / 2, r: 600, a: 1, veil: 0.4 } }; // (solid everywhere since 2026-12-20, Linn: what is behind a disc never shows through it; behind: under a veil of the paper so the spectrum and the lyrics read)
function discPic() { const c = NOW && NOW.cover, u = userPic && userPic.pic; return opt.dsrc === 'image' ? u || c : c || u; }
const discRpm = () => opt.spin === 'auto' ? (RMQ && RMQ.matches ? 0 : 100 / 3) : opt.spin === '45' ? 45 : opt.spin === '33' ? 100 / 3 : opt.spin === 'man' ? opt.rpm : 0; // (man: P > DISC's slider, round 9)
let discPh = 0; // the turn kept when the speed is changed in the panel (the disc does not jump; 0 in a render)
const discAngle = () => song ? songT() * discRpm() / 60 * TAU + discPh : 0;
async function picLoad(blob) { // a picture's file -> a bitmap (or an image element)
  if (window.createImageBitmap) return createImageBitmap(blob);
  const im = new Image(), u = URL.createObjectURL(blob); im.src = u; try { await im.decode(); } finally { URL.revokeObjectURL(u); } return im;
}
// the circle cut from a picture (round 9): { x, y: its centre as fractions of the picture's width and height; s: its diameter as a fraction of
// the shorter side (1: the largest that fits, down to an eighth) }. None: the centre, the largest (as rounds 7 and 8 cut it)
const QCROP = q.has('crop') ? (a => a.length === 3 && a.every(v => isFinite(v)) ? { x: a[0], y: a[1], s: a[2] } : null)(q.get('crop').split(',').map(parseFloat)) : null; // ?crop=x,y,s (renders)
function cropFix(c, w, h) { // a kept, typed or dragged circle -> one inside a picture w x h
  const m = Math.min(w, h), num = (v, d) => typeof v === 'number' && isFinite(v) ? v : d, s = Math.min(1, Math.max(0.125, num(c && c.s, 1))), hx = s * m / 2 / w, hy = s * m / 2 / h;
  return { x: Math.min(1 - hx, Math.max(hx, num(c && c.x, 0.5))), y: Math.min(1 - hy, Math.max(hy, num(c && c.y, 0.5))), s };
}
async function picOf(blob, crop) { // a picture -> a square canvas (256 to 1600 px): the square round its circle, cut from the picture itself
  const im = await picLoad(blob), w = im.width, h = im.height, m = Math.min(w, h); if (!m) throw new Error('empty picture');
  const c = cropFix(crop, w, h), s = c.s * m, n = Math.max(256, Math.min(1600, Math.round(s))), sq = mk(n, n), g = sq.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage(im, c.x * w - s / 2, c.y * h - s / 2, s, s, 0, 0, n, n); if (im.close) im.close(); return sq;
}
function disc(where) {
  if (WE || opt.disc !== where || (where === 'corner' && narrow() && xp.shape !== 'tall')) return; const pic = discPic(); if (!pic) return;
  const G = DISC[where], r = G.r, ang = discAngle(), label = opt.dstyle === 'label', a = G.a;
  const [x, y] = where === 'dial' ? [W / 2, H / 2] : where === 'corner' && narrow() ? [W / 2, H + 330] : [G.x, G.y]; // (a tall export: under the composition, centred)
  const circ = rr => { ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); };
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a;
  ctx.save(); ctx.rotate(ang); circ(r); ctx.clip(); // the record, turning
  if (label) { ctx.fillStyle = '#0C0C12'; ctx.fillRect(-r, -r, 2 * r, 2 * r); ctx.save(); circ(r * 0.42); ctx.clip(); ctx.drawImage(pic, -r * 0.42, -r * 0.42, r * 0.84, r * 0.84); ctx.restore(); }
  else ctx.drawImage(pic, -r, -r, 2 * r, 2 * r);
  ctx.lineWidth = Math.max(0.6, r / 300); // the grooves
  for (let k = 0, rr = r * (label ? 0.46 : 0.34); rr < r * 0.97; k++, rr += r * 0.018) { ctx.strokeStyle = label ? `rgba(255,255,255,${k % 3 ? 0.035 : 0.08})` : `rgba(0,0,0,${k % 3 ? 0.07 : 0.15})`; circ(rr); ctx.stroke(); }
  ctx.save(); ctx.translate(0, -r * 0.86); ctx.rotate(D45); const d = r * 0.032; ctx.fillStyle = A.magenta; ctx.fillRect(-d, -d, 2 * d, 2 * d); ctx.restore(); // a lozenge on it: the turn shows on any picture
  ctx.restore();
  ctx.save(); circ(r); ctx.clip(); // the light on it stays still: two soft wedges across the 45° axis
  for (const s of [0, Math.PI]) { ctx.save(); ctx.rotate(-D45 + s); const gr = ctx.createLinearGradient(0, -r * 0.3, 0, r * 0.3);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r, -r * 0.3); ctx.lineTo(r, r * 0.3); ctx.closePath(); ctx.fill(); ctx.restore(); }
  if (G.veil) { ctx.fillStyle = T.bg; ctx.globalAlpha = G.veil; ctx.fillRect(-r, -r, 2 * r, 2 * r); ctx.globalAlpha = a; } // (the veil)
  ctx.restore();
  if (opt.dhole) { circ(r * 0.045); ctx.fillStyle = T.bg; ctx.fill(); ctx.strokeStyle = T.faint + '0.5)'; ctx.lineWidth = 1.5; ctx.stroke(); } // the spindle hole (P > DISC: with or without)
  const k = F ? Math.min(1, F.kick) : 0; // the rim: a hairline ring, split cyan / magenta on the kicks; four 45° ticks
  ctx.lineWidth = 2; ctx.strokeStyle = T.faint + '0.35)'; circ(r + 10); ctx.stroke();
  if (k > 0.05) { ctx.globalAlpha = a * k; for (const [c, dx] of [[A.cyan, -6 * k], [A.magenta, 6 * k]]) { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(dx, 0, r + 10, 0, TAU); ctx.stroke(); } ctx.globalAlpha = a; }
  ctx.strokeStyle = A.cyan; for (let i = 0; i < 4; i++) { const q2 = D45 + i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(Math.cos(q2) * (r + 18), Math.sin(q2) * (r + 18)); ctx.lineTo(Math.cos(q2) * (r + 34), Math.sin(q2) * (r + 34)); ctx.stroke(); }
  ctx.restore();
  if (where === 'corner' && opt.dcap && song && NOW && !narrow()) { // (a tall export has the title above the picture: tallHead, 10-layers.js) // the title above it (the mark NOW // in English, as the artwork's marks)
    const xr = x + r + 34, n = PL.items.length, i = PL.items.findIndex(it => it.id === PL.curId);
    ctx.save(); ctx.textAlign = 'right'; ctx.font = `18px ${MONO}`; ctx.fillStyle = A.cyan;
    ctx.fillText(`NOW // ${n > 1 && i >= 0 ? `${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}` : '01'}`, xr, y - r - 64);
    ctx.font = `20px ${MONO}`; ctx.fillStyle = T.fg; let s = NOW.artist ? `${NOW.title} · ${NOW.artist}` : NOW.title; const maxW = 2 * r + 120;
    if (ctx.measureText(s).width > maxW) { while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1); s += '…'; }
    ctx.fillText(s, xr, y - r - 36); ctx.restore();
  }
}
async function setUserPic(blob, name, keep = true, crop = null, kept = keep) { // His picture for the disc (kept in this browser, never uploaded), with the circle chosen for it
  try { userPic = { pic: await picOf(blob, QCROP || crop), name: name || '', blob, crop: crop || null, kept }; if (keep) DB.set('spectrum-picture', { blob, name: name || '', crop: crop || null }).catch(() => {}); }
  catch (e) { note(() => [tr('d_fail'), `${name || ''} · ${tr('d_fail_s')}`]); return; }
  if (!panelEl.hidden) panelSync();
}
function clearUserPic() { userPic = null; DB.del('spectrum-picture').catch(() => {}); if (!panelEl.hidden) panelSync(); }

// ---------- the circle (round 9): which part of the picture the disc shows, chosen the way an avatar is. P > DISC > ADJUST CIRCLE (and CHOOSE
// PICTURE, straight after the picture is chosen) opens the picture under the disc's circle: drag it to move, the wheel or the slider to
// zoom; USE THIS (Enter) keeps it, CANCEL (Esc) leaves the disc as it was. It is the picture on the disc that is cut: His own, or the
// song's cover. Kept in this browser: with His picture, or under the song's name and size for a cover. The disc's picture is cut again from
// the picture's own file, so zooming in stays sharp. A dropped picture is not asked about (the centre, as before; ADJUST CIRCLE changes
// it). ?crop=x,y,s sets the circle for a render ----------
const cropEl = document.getElementById('crop'), cropCv = document.getElementById('cropC'), cropKey = s => `crop:${s.name}|${s.size}`;
const CR = { full: null, c: null, of: '', song: null, blob: null, drag: null }; // full: the picture as shown (a canvas, 2048 px at most); c: the circle; of: 'image' | 'cover'
const cropOf = () => { const p = discPic(); return !p || WE ? '' : userPic && p === userPic.pic && userPic.blob ? 'image' : song && NOW && p === NOW.cover && song.tg && song.tg.pic ? 'cover' : ''; }; // whose circle: the picture on the disc
async function cropOpen() {
  const of = cropOf(); if (!of || !cropEl.hidden || xp) return;
  const s = song, blob = of === 'image' ? userPic.blob : new Blob([s.tg.pic], { type: imgMime(s.tg.pic) });
  let im; try { im = await picLoad(blob); } catch (e) { return; }
  const k = Math.min(1, 2048 / Math.max(im.width, im.height)), f = mk(Math.max(1, Math.round(im.width * k)), Math.max(1, Math.round(im.height * k)));
  f.getContext('2d').drawImage(im, 0, 0, f.width, f.height); if (im.close) im.close();
  CR.full = f; CR.of = of; CR.song = s; CR.blob = blob; CR.drag = null; CR.c = cropFix(QCROP || (of === 'image' ? userPic.crop : s.coverCrop), f.width, f.height);
  for (const [id, key] of [['cropT', 's_crop'], ['cropH', 'cr_hint'], ['cropZL', 'l_zoom'], ['cropOK', 'b_use'], ['cropNo', 'x_cancel']]) document.getElementById(id).textContent = tr(key);
  cropEl.hidden = false; cropDraw(); if (PWO.w) try { window.focus(); } catch (_) { /* it stays behind the small window */ } // (the picture is in the page)
}
function cropDraw() { // the picture under the circle: what is outside it dimmed, the disc's four ticks, the spindle hole where it will come
  const f = CR.full, c = CR.c; if (!f || !c) return;
  const g = cropCv.getContext('2d'), S = cropCv.width, R = S * 0.42, k = 2 * R / (c.s * Math.min(f.width, f.height));
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = T.bg; g.fillRect(0, 0, S, S);
  g.imageSmoothingQuality = 'high'; g.drawImage(f, S / 2 - c.x * f.width * k, S / 2 - c.y * f.height * k, f.width * k, f.height * k);
  g.fillStyle = light ? 'rgba(241, 241, 239, 0.74)' : 'rgba(11, 12, 24, 0.74)'; g.beginPath(); g.rect(0, 0, S, S); g.arc(S / 2, S / 2, R, 0, TAU, true); g.fill('evenodd');
  g.lineWidth = Math.max(2, S / 300); g.strokeStyle = A.cyan; g.beginPath(); g.arc(S / 2, S / 2, R, 0, TAU); g.stroke();
  for (let i = 0; i < 4; i++) { const a = D45 + i * Math.PI / 2; g.beginPath(); g.moveTo(S / 2 + Math.cos(a) * (R + S * 0.012), S / 2 + Math.sin(a) * (R + S * 0.012)); g.lineTo(S / 2 + Math.cos(a) * (R + S * 0.04), S / 2 + Math.sin(a) * (R + S * 0.04)); g.stroke(); }
  if (opt.dhole) { g.beginPath(); g.arc(S / 2, S / 2, R * 0.045, 0, TAU); g.fillStyle = T.bg; g.fill(); g.strokeStyle = T.faint + '0.5)'; g.lineWidth = Math.max(1, S / 480); g.stroke(); }
  document.getElementById('cropZ').value = 1 / c.s;
}
async function cropClose(ok) { // USE THIS (ok) or CANCEL
  if (cropEl.hidden) return; cropEl.hidden = true;
  const c = CR.c, of = CR.of, s = CR.song, blob = CR.blob; CR.full = CR.c = CR.song = CR.blob = CR.drag = null;
  if (!ok || !c) return;
  const crop = c.s > 0.999 && Math.abs(c.x - 0.5) < 0.001 && Math.abs(c.y - 0.5) < 0.001 ? null : { x: +c.x.toFixed(4), y: +c.y.toFixed(4), s: +c.s.toFixed(4) }; // (the centre, the largest: none kept)
  try {
    const pic = await picOf(blob, crop);
    if (of === 'image') { if (!userPic || userPic.blob !== blob) return; userPic.pic = pic; userPic.crop = crop; if (userPic.kept) DB.set('spectrum-picture', { blob, name: userPic.name, crop }).catch(() => {}); }
    else { s.cover = pic; s.coverCrop = crop; if (s === song && NOW) NOW.cover = pic; (crop ? DB.set(cropKey(s), crop) : DB.del(cropKey(s))).catch(() => {}); }
  } catch (e) { /* the picture no longer decodes: the disc stays as it was */ }
  if (!panelEl.hidden) panelSync();
}
if (!WE) {
  const zoom = s => { const f = CR.full; if (!f) return; CR.c = cropFix({ x: CR.c.x, y: CR.c.y, s }, f.width, f.height); cropDraw(); };
  cropCv.addEventListener('pointerdown', e => { if (!CR.full) return; CR.drag = { x: e.clientX, y: e.clientY, cx: CR.c.x, cy: CR.c.y }; cropCv.setPointerCapture(e.pointerId); e.preventDefault(); });
  cropCv.addEventListener('pointermove', e => { const d = CR.drag, f = CR.full; if (!d || !f) return;
    const k = 0.84 * cropCv.getBoundingClientRect().width / (CR.c.s * Math.min(f.width, f.height)); // screen px per picture px (the circle is 0.84 of the canvas across)
    CR.c = cropFix({ x: d.cx - (e.clientX - d.x) / k / f.width, y: d.cy - (e.clientY - d.y) / k / f.height, s: CR.c.s }, f.width, f.height); cropDraw(); });
  for (const ev of ['pointerup', 'pointercancel']) cropCv.addEventListener(ev, () => { CR.drag = null; });
  cropCv.addEventListener('wheel', e => { e.preventDefault(); if (CR.c) zoom(CR.c.s * Math.exp((e.deltaMode ? e.deltaY * 33 : e.deltaY) * 0.0015)); }, { passive: false }); // (wheel up: closer)
  document.getElementById('cropZ').addEventListener('input', e => zoom(1 / +e.target.value));
  document.getElementById('cropOK').addEventListener('click', () => cropClose(true));
  document.getElementById('cropNo').addEventListener('click', () => cropClose(false));
}

