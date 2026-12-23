// ---------- the HUD: time, tempo, state, and the seek bar (round 6), drawn in the player palette on its own small canvas, so it never shows in a
// still, a video export or the wallpaper. The track is the song's drive as a mirrored step profile (what has played in the ink with an
// RGB split, what is ahead faint; no section labels: the analysis cannot tell an intro from a drop), the bars ticked on the beat clock's grid (numbered every 4, 8 or 16 as room
// allows), the playhead a magenta rule under a 45° lozenge, the export's in / out as violet brackets. Click or drag to seek; hovering
// shows the time and the bar. While a song plays and the mouse rests for 3 s the HUD fades out ----------
const tmEl = document.getElementById('tm'), ttEl = document.getElementById('tt'), hudEl = document.getElementById('hud');
const seekEl = document.getElementById('seek'), sk = seekEl.getContext('2d');
let hudTxt = '', seekHover = null, seekDrag = null, seekProf = null, xpIn = null, xpOut = null, lastMove = 0;
const fmt2 = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const UIFONT = { // the canvas's interface face per language (as the CSS --mono): Consolas has Latin, Vietnamese and Cyrillic; CJK and Thai fall back
  'zh-Hans': 'Consolas, "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", monospace',
  'zh-Hant': 'Consolas, "Microsoft JhengHei UI", "Microsoft JhengHei", "PingFang TC", "Noto Sans CJK TC", monospace',
  ja: 'Consolas, "Yu Gothic UI", Meiryo, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", monospace',
  ko: 'Consolas, "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans CJK KR", "Noto Sans KR", monospace',
  th: 'Consolas, "Leelawadee UI", Leelawadee, Tahoma, Thonburi, "Noto Sans Thai", monospace',
};
const uiFont = px => `${px}px ${UIFONT[LANG] || MONO}`;
function barOf(tt) { // [bar number from 1, beat in the bar from 1] on the beat clock's grid
  const m = meter(), qp = beatPos(tt - opt.offset / 1000, song.map) - song.map.first, bar = Math.floor(qp / m.qBar);
  return [bar + 1, Math.floor((qp - bar * m.qBar) / (4 / m.d)) + 1];
}
function seekProfile(w) { // the song's drive per column and its bars (redone when the song, width, map or sensitivity change)
  const key = `${w}|${opt.sens}|${meter().key}|${song.map.bpm}|${song.map.first}|${opt.offset}`;
  if (seekProf && seekProf.song === song && seekProf.key === key) return seekProf;
  const f = song.f.en, n = f.length, col = new Float32Array(w), m = meter();
  for (let x = 0; x < w; x++) { let v = 0; for (let i = Math.floor(x / w * n), e = Math.min(n, Math.ceil((x + 1) / w * n)); i < e; i++) v = Math.max(v, f[i]); col[x] = dr(v); }
  const bars = []; for (let k = 0; ; k++) { const t0 = qTime(song.map.first + k * m.qBar, song.map) + opt.offset / 1000; if (t0 > song.dur) break; if (t0 >= -0.01) bars.push({ k: k + 1, t: t0 }); if (k > 5000) break; }
  return seekProf = { song, key, col, bars };
}
function seekX(tt, w) { return 10 + (w - 20) * Math.min(1, Math.max(0, tt / song.dur)); }
function seekT(px, w) { return Math.min(song.dur, Math.max(0, (px - 10) / (w - 20) * song.dur)); }
function drawSeek() {
  const dpr = devicePixelRatio || 1, cw = Math.max(1, seekEl.clientWidth), ch = 46;
  if (seekEl.width !== Math.round(cw * dpr) || seekEl.height !== Math.round(ch * dpr)) { seekEl.width = Math.round(cw * dpr); seekEl.height = Math.round(ch * dpr); }
  const g = sk, w = cw, P = seekProfile(Math.max(1, Math.round(w - 20))), now = songT(), xNow = seekX(now, w), ink = T.fg, fa = a => T.faint + a + ')';
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, ch);
  const y0 = 14, th = 18, ym = y0 + th / 2; // the track
  g.fillStyle = light ? 'rgba(241,241,239,0.82)' : 'rgba(11,12,24,0.72)'; // a backing, so the bar reads over the artwork
  g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, ch); g.lineTo(0, ch); g.fill();
  // the frame: hairlines with 45° cuts at the ends (the lozenge's angle)
  g.strokeStyle = fa(0.35); g.lineWidth = 1; g.beginPath();
  g.moveTo(10, y0 + 0.5); g.lineTo(w - 10 - th, y0 + 0.5); g.lineTo(w - 10, y0 + th + 0.5); g.lineTo(10 + th, y0 + th + 0.5); g.lineTo(10, y0 + 0.5); g.stroke();
  // the export range
  if (xpIn !== null || xpOut !== null) {
    const a = seekX(xpIn ?? 0, w), b = seekX(xpOut ?? song.dur, w);
    g.fillStyle = 'rgba(91,73,230,0.22)'; g.fillRect(a, y0 - 3, b - a, th + 6);
    g.strokeStyle = A.violet; g.lineWidth = 2; g.beginPath();
    g.moveTo(a + 5, y0 - 4); g.lineTo(a + 1, y0 - 4); g.lineTo(a + 1, y0 + th + 4); g.lineTo(a + 5, y0 + th + 4);
    g.moveTo(b - 5, y0 - 4); g.lineTo(b - 1, y0 - 4); g.lineTo(b - 1, y0 + th + 4); g.lineTo(b - 5, y0 + th + 4); g.stroke();
    g.font = uiFont(10); g.fillStyle = light ? A.violet : A.violetL; g.textAlign = 'left'; g.fillText(tr('pb_in'), a + 4, 9); g.textAlign = 'right'; g.fillText(tr('pb_out'), b - 4, 9); g.textAlign = 'left';
  }
  // the profile: chunky mirrored steps, played in ink with a cyan / magenta split, ahead faint
  const q = v => Math.round(v * 4) / 4;
  for (const [x0, x1, cols] of [[10, xNow, [[A.cyan, -1], [A.magenta, 1], [ink, 0]]], [xNow, w - 10, [[fa(0.32), 0]]]]) {
    for (const [c, dx] of cols) {
      g.fillStyle = c; g.beginPath();
      for (let x = Math.floor(x0); x < x1; x += 2) { const v = q(P.col[Math.min(P.col.length - 1, Math.max(0, x - 10))]), hh = 1 + (th / 2 - 2) * v; g.rect(x + dx, ym - hh, 1.5, 2 * hh); }
      g.globalAlpha = dx ? 0.8 : 1; g.fill(); g.globalAlpha = 1;
    }
  }
  // the bars: ticks (when there is room), numbered every 4 / 8 / 16 / 32
  const pxBar = P.bars.length > 1 ? (w - 20) / P.bars.length : w, every = [4, 8, 16, 32, 64, 128].find(e => e * pxBar >= 34) || 256;
  g.font = uiFont(10); g.textAlign = 'center';
  for (const bb of P.bars) {
    const x = Math.round(seekX(bb.t, w)) + 0.5, big = (bb.k - 1) % every === 0;
    if (!big && pxBar < 3) continue;
    g.strokeStyle = big ? fa(0.6) : fa(0.25); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y0 + th + 11); g.lineTo(x, y0 + th + (big ? 18 : 14)); g.stroke();
    if (big && xpIn === null && xpOut === null || big && Math.abs(x - seekX(xpIn ?? -1e9, w)) > 24 && Math.abs(x - seekX(xpOut ?? 1e9, w)) > 24) { g.fillStyle = fa(0.5); g.fillText(String(bb.k), x, 9); }
  }
  // the hover readout
  if (seekHover !== null && seekDrag === null) {
    const x = seekX(seekHover, w), [bn, bt] = barOf(seekHover), txt = `${fmt2(seekHover)} · ${tr('pb_bar')} ${bn}.${bt}`;
    g.strokeStyle = A.cyan; g.lineWidth = 1; g.setLineDash([2, 2]); g.beginPath(); g.moveTo(Math.round(x) + 0.5, 11); g.lineTo(Math.round(x) + 0.5, ch); g.stroke(); g.setLineDash([]);
    g.font = uiFont(11); const tw = g.measureText(txt).width + 10, bx = Math.min(w - tw - 2, Math.max(2, x - tw / 2));
    g.fillStyle = light ? '#F1F1EF' : '#0B0C18'; g.fillRect(bx, 0, tw, 12); g.strokeStyle = A.cyan; g.strokeRect(bx + 0.5, 0.5, tw - 1, 11);
    g.fillStyle = light ? '#0A7DB0' : A.cyan; g.textAlign = 'left'; g.fillText(txt, bx + 5, 10);
  }
  // the playhead: a magenta rule under a 45° lozenge, a cyan ghost beside it while playing
  for (const [c, dx] of playing ? [[A.cyan, -2], [A.magenta, 0]] : [[A.magenta, 0]]) {
    const x = Math.round(xNow) + dx; g.fillStyle = c; g.fillRect(x - 1, y0 - 4, 2, th + 8);
    g.save(); g.translate(x, y0 - 6); g.rotate(D45); g.fillRect(-3.5, -3.5, 7, 7); g.restore();
  }
}
function hud() {
  if (!song || xp) return; tmEl.hidden = false;
  const s = songT(), state = !songOn() ? `${tr('st_ended')} · ${tr('st_space')} ▶` : !playing ? `${tr('st_paused')} · ${tr('st_space')} ▶` : ac.state !== 'running' ? `${tr('st_space')} ▶` : '▶';
  const [bn, bt] = barOf(s);
  const n = PL.items.length, i = plIdx(), mode = `${PL.order === 'shuffle' ? '⇄' : ''}${PL.repeat === 'all' ? '↻' : PL.repeat === 'one' ? '↻1' : ''}`;
  const pos = n > 1 && i >= 0 ? `${i + 1}/${n}${mode ? ' ' + mode : ''}   ` : mode ? mode + '   ' : '';
  const txt = `${fmt(s)} / ${fmt(song.dur)}   ${tr('pb_bar')} ${bn}.${bt}   ${song.map.bpm.toFixed(1)} BPM   ${state}   ${pos}${plLoading ? `${tr('st_loading')} · ${plLoading}` : song.name}`;
  if (!lpanelEl.hidden) { const b = document.getElementById('l_play'); if (b && b.textContent !== (playing ? '❚❚' : '▶')) b.textContent = playing ? '❚❚' : '▶'; }
  if (txt !== hudTxt) ttEl.textContent = hudTxt = txt;
  hudEl.classList.toggle('calm', playing && seekDrag === null && performance.now() - lastMove > 3000 && (panelEl.hidden || !!PWO.w) && xpanelEl.hidden && lpanelEl.hidden);
  drawSeek();
}
if (!WE) {
  for (const ev of ['pointermove', 'pointerdown']) addEventListener(ev, () => { lastMove = performance.now(); }); // (a finger's tap too)
  const at2 = e => { const r = seekEl.getBoundingClientRect(); return seekT(e.clientX - r.left, r.width); };
  seekEl.addEventListener('pointerdown', e => { if (!song || xp) return; e.preventDefault(); seekEl.setPointerCapture(e.pointerId);
    seekDrag = { was: playing }; if (playing) pause(); offset = at2(e); });
  seekEl.addEventListener('pointermove', e => { if (!song) return; const tt = at2(e); seekHover = tt; if (seekDrag) offset = tt; });
  const up = () => { if (!seekDrag) return; const was = seekDrag.was; seekDrag = null; if (was && offset < song.dur - 0.05) play(); };
  seekEl.addEventListener('pointerup', up); seekEl.addEventListener('pointercancel', up);
  seekEl.addEventListener('pointerleave', () => { seekHover = null; });
}
