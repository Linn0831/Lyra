// The picture is the player's cute look by night, drawn by the player's own code (join.mjs takes it from ../src/js/). Here is only what stands round it:
// the window, the order of a frame, the song. What is changed for Christmas is in swaps.mjs and swaps.js, and nowhere else.
const FIT = { tall: false, side: 150, pill: 110, wave: 560, low: 0, u: 1 }; // the player's own numbers, and what a window that is not 16:9 makes of them
function view(w, h, css) { // the canvas in pixels, its width on the page. Returns the picture's scale (1: as the player draws it); without css it says only that
  const tall = w / h < 1.15, s = tall ? Math.min(w / 1240, h / 1900) : Math.min(w / 1900, h / H); if (!css) return s; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } FIT.tall = tall;
  VS = s; VOX = (w - W * VS) / 2; VOY = (h - H * VS) / 2; VX0 = -VOX / VS; VY0 = -VOY / VS; VX1 = VX0 + w / VS; VY1 = VY0 + h / VS;
  const vw = VX1 - VX0; FIT.side = tall ? 44 : Math.max(60, Math.min(150, 150 + (vw - W) * 0.14)); FIT.pill = Math.max(40, Math.min(110, 110 + (vw - W) * 0.11)); FIT.wave = tall ? 0 : Math.min(560, vw / 2 - 720);
  FIT.low = 307 * (Math.max(vw / W, (VY1 - VY0) / H) - 1); FIT.u = Math.min(2, Math.max(1.2, 15 / (32 * VS * css / w))); // (the drawn sky covers the window, so its horizon sinks as it grows)
}
function songBands(tt) { const B = song.bands, nf = B.length / (2 * NBAND), x = Math.min(nf - 1, Math.max(0, tt * BRATE)), i = Math.max(0, Math.min(nf - 2, Math.floor(x))), u = x - i; // the spectrum now, for the 3D layer
  for (let b = 0; b < NBAND; b++) { const a = i * 2 * NBAND + b, z = a + 2 * NBAND; bandL[b] = B[a] * (1 - u) + B[z] * u; bandR[b] = B[a + NBAND] * (1 - u) + B[z + NBAND] * u; } }
function tallType() { // an upright phone: the song's name and the tempo one above the other in the middle, larger
  const P = LOOK.on, u = FIT.u, box = (x, y, w, h) => { ctx.fillStyle = P.card + '0.82)'; ctx.strokeStyle = P.glow + '0.95)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill(); ctx.stroke(); }; ctx.save(); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.font = cuteFont(32 * u); const ti = lkClip(NOW.title || '', VX1 - VX0 - 80 - 130 * u), w = 116 * u + ctx.measureText(ti).width, x = W / 2 - w / 2, y = VY0 + 92, h = 72 * u; if (ti) { box(x, y, w, h);
  ctx.fillStyle = A.magenta; ctx.beginPath(); ctx.arc(x + 38 * u, y + h / 2, 22 * u, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.font = cuteFont(26 * u); ctx.textAlign = 'center'; lkStar(ctx, x + 38 * u, y + h / 2, 16 * u, '#FFFFFF'); ctx.textAlign = 'left'; ctx.fillStyle = T.fg; ctx.font = cuteFont(32 * u); ctx.fillText(ti, x + 76 * u, y + h / 2 + 1); }
  if (F && song.map) { const v = u * 0.8, n = meter().n, bpm = `${Math.round(song.map.bpm)} BPM`, y2 = y + h + 24 + 36 * v; let beat = -1; try { beat = barOf(F.tt)[1] - 1; } catch (e) { /* before the first beat */ } ctx.font = cuteFont(24 * v); const bw = ctx.measureText(bpm).width, w2 = bw + (70 + (n - 1) * 44 + 40) * v, x2 = W / 2 - w2 / 2; box(x2, y2 - 36 * v, w2, 72 * v); ctx.fillStyle = T.fg; ctx.fillText(bpm, x2 + 30 * v, y2 + 1);
    for (let i = 0; i < n; i++) { const on = i === beat; ctx.fillStyle = on ? A.magenta : P.glow + '0.95)'; ctx.beginPath(); ctx.arc(x2 + bw + (70 + i * 44) * v, y2, (on ? 13 + 5 * lkKick() : 9) * v, 0, TAU); ctx.fill(); if (!on) { ctx.strokeStyle = A.cyan; ctx.lineWidth = 3; ctx.stroke(); } } }
  ctx.restore();
}
function draw(tt, clock) { // tt: the song's time, or null with no song on; clock: seconds that always run (the player's idle clock)
  idleSec = clock; F = tt === null || !song ? null : features(Math.min(tt, song.dur)); lookOn(); if (F) songBands(F.tt); else idleSpec(idleSec, bandL, bandR);
  ctx.setTransform(VS, 0, 0, VS, VOX, VOY); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; lookBack(); lookFront(); lookBursts(); lookType(); ctx.setTransform(1, 0, 0, 1, 0, 0); // (as render() in the player, 53-effects-render-keys.js)
}
async function hear(buf, map, cancelled) { // the player's analysis of a decoded song, on another thread where the browser lets it; map: { bpm, first } when the tempo is known
  const s = await analyseOff(buf, cancelled, () => analyseSliced(buf, cancelled)); if (s && map) s.map = { beats: null, bpm: map.bpm, first: map.first || 0 }; if (s) try { phrNow(0, s); } catch (e) { /* no sections in it */ } return s;
}
const use = (s, title, artist) => { song = s; NOW.title = title; NOW.artist = artist || ''; };
const forget = () => { LOOK.cache = {}; }; // (the pictures made once are gone: they are drawn again when next asked for)
function outline(n) { // the song's loudness in n columns, for the position strip
  if (!song) return null; const d = song.f.db, o = new Float32Array(n); for (let i = 0; i < n; i++) { let m = -90; for (let j = Math.floor(i / n * d.length), e = Math.max(j + 1, Math.floor((i + 1) / n * d.length)); j < e; j++) if (d[j] > m) m = d[j]; o[i] = Math.min(1, Math.max(0.03, (m + 42) / 38)); } return o;
}
const WARM = [() => { lookOn(); lkScene(CUTE.night); }, () => lkScene(CUTE.night, 'sea'), () => lkClouds(CUTE.night), ...LN_LAYERS.flatMap(L => L.kinds).map(k => () => lnCloudPic(CUTE.night, k)), () => g3Init()]; // (what is made once: the page has it done before the first song)
const star = lkStar;
