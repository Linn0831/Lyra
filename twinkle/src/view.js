// Twinkle: the window. The player draws a 16:9 picture; here it fills the window, whatever its shape (a phone held upright too), and what stands at
// the picture's edges keeps to the window's. In a 16:9 window every number is the player's own.
window.lyraBridge = {}; // (the ways to other programs are left out; the player's parts still put their own calls here)
const FINE = { auto: 0, 2160: 1.5, 1440: 1, 1080: 0.75, 720: 0.5 }; // how fine: the scale of the picture (1: as the player, 2560 x 1440). auto: that, and on a phone a little less
const TOUCH = matchMedia('(pointer: coarse)').matches, FIT = { tall: false, side: 150, pill: 110, wave: 560, low: 0, u: 1 }; // (edits.mjs puts these in place of the player's numbers)
const ORDER = ['sky', 'middle', 'spectrum', 'g3', 'disc', 'lrc', 'lyrics', 'time', 'video']; // (the settings' categories, in this order)
let viewKey = '', begun = false, muted = false, sndOut = null;
function fitWindow() { // at the head of a frame, which then draws: a new size empties the canvas, so no frame is ever shown empty
  const w = Math.max(2, cv.clientWidth || innerWidth), h = Math.max(2, cv.clientHeight || innerHeight), key = `${w}|${h}|${opt.cfine}`; if (key === viewKey) return; viewKey = key;
  const tall = w / h < 1.15, s = FINE[opt.cfine] || (TOUCH ? 0.7 : 1); let k = s / (tall ? Math.min(w / 1240, h / 1900) : Math.min(w / 1900, h / H)); k *= Math.min(1, Math.sqrt(W * H * s * s * 1.25 / (w * h * k * k))); // (a very wide strip, as over the open settings: no more dots than that)
  const cw = Math.round(w * k), ch = Math.round(h * k); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  VS = tall ? Math.min(cw / 1240, ch / 1900) : Math.min(cw / 1900, ch / H); VOX = (cw - W * VS) / 2; VOY = (ch - H * VS) / 2; VX0 = -VOX / VS; VY0 = -VOY / VS; VX1 = VX0 + cw / VS; VY1 = VY0 + ch / VS;
  fitEdges(Math.min(2, Math.max(1.2, 15 / (32 * VS * w / cw))));
}
function fitEdges(u) { // where the edges' things stand in the view as it is now; u: how much larger the words are in an upright one
  const vw = VX1 - VX0, vh = VY1 - VY0, tall = vw / vh < 1.15; FIT.tall = tall; FIT.u = u; FIT.side = tall ? 44 : Math.max(60, Math.min(150, 150 + (vw - W) * 0.14)); FIT.pill = Math.max(40, Math.min(110, 110 + (vw - W) * 0.11));
  FIT.wave = tall ? 0 : Math.min(560, vw / 2 - 720); FIT.low = 307 * (Math.max(vw / W, vh / H) - 1); // (the drawn sky covers the window, so its horizon sinks as it grows)
}
function tallType() { // an upright phone: the song's name and the tempo one above the other in the middle, larger
  const P = LOOK.on, u = FIT.u, box = (x, y, w, h) => { ctx.fillStyle = P.card + '0.82)'; ctx.strokeStyle = P.glow + '0.95)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill(); ctx.stroke(); }; ctx.save(); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.font = cuteFont(32 * u); const ti = lkClip(NOW && NOW.title || '', VX1 - VX0 - 80 - 130 * u), w = 116 * u + ctx.measureText(ti).width, x = W / 2 - w / 2, y = VY0 + 92, h = 72 * u; if (ti) { box(x, y, w, h);
  ctx.fillStyle = A.magenta; ctx.beginPath(); ctx.arc(x + 38 * u, y + h / 2, 22 * u, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.font = cuteFont(26 * u); ctx.textAlign = 'center'; lkStar(ctx, x + 38 * u, y + h / 2, 16 * u, '#FFFFFF'); ctx.textAlign = 'left'; ctx.fillStyle = T.fg; ctx.font = cuteFont(32 * u); ctx.fillText(ti, x + 76 * u, y + h / 2 + 1); }
  if (F && song.map) { const v = u * 0.8, n = meter().n, bpm = `${Math.round(song.map.bpm)} BPM`, y2 = y + h + 24 + 36 * v; let beat = -1; try { beat = barOf(F.tt)[1] - 1; } catch (e) { /* before the first beat */ } ctx.font = cuteFont(24 * v); const bw = ctx.measureText(bpm).width, w2 = bw + (70 + (n - 1) * 44 + 40) * v, x2 = W / 2 - w2 / 2; box(x2, y2 - 36 * v, w2, 72 * v); ctx.fillStyle = T.fg; ctx.fillText(bpm, x2 + 30 * v, y2 + 1);
    for (let i = 0; i < n; i++) { const on = i === beat; ctx.fillStyle = on ? A.magenta : P.glow + '0.95)'; ctx.beginPath(); ctx.arc(x2 + bw + (70 + i * 44) * v, y2, (on ? 13 + 5 * lkKick() : 9) * v, 0, TAU); ctx.fill(); if (!on) { ctx.strokeStyle = A.cyan; ctx.lineWidth = 3; ctx.stroke(); } } }
  ctx.restore();
}
const lySize = () => Math.round((LYSZ[opt.lsize] || 46) * (FIT.tall ? FIT.u : 1)); // (the lyrics too are larger in an upright window)
function wordCard(cx, yT, yB, shade, maxW, ls, i, ease) { // behind the lyrics: as wide as the line's rows and the next line need, moving from the last line's width as the words change
  const P = LOOK.on, px = lySize(), ps = Math.round(px * opt.lscale / 100), next = lyrBlock().preview, one = (t, size) => t ? lyrFit(t, size, maxW)[2] : 0, wide = n => { const r = n >= 0 && n < ls.length ? lyrRows(ls[n]) : [], a = next && n + 1 < ls.length ? lyrRows(ls[n + 1])[0] : ''; return Math.max(320, one(r[0], px), one(a, ps), ...r.slice(1).map(t => one(t, ps))); };
  const w = Math.min(maxW + 90, wide(i - 1) * (1 - ease) + wide(i) * ease + 110), y0 = yT - 26, h = yB - yT + 44, r = Math.min(54, h / 2); ctx.save(); ctx.globalAlpha = shade; ctx.fillStyle = P.card + '0.78)'; ctx.strokeStyle = P.glow + '0.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(cx - w / 2, y0, w, h, r); ctx.fill(); ctx.stroke(); ctx.restore();
}
