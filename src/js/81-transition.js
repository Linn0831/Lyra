// ---------- transitions (2026-12-17): a timeline cue can change the look with a transition instead of a cut. For transition_bars
// bars from the cue, the frame is drawn twice: once as it was before the cue (the cues before it, their numbers still gliding) into a
// canvas of its own, once as it is now; the old one is then laid over the new one and taken away by the transition's shape. Every
// transition is a function of the song time, like the rest of the picture, so the view, lyra_still, the video and the PNG export all show
// the same frame. With "reduce motion" asked for by the system, every transition is a plain fade (no flash, no movement) ----------
const TRTYPES = ['cut', 'fade', 'flash', 'wipe', 'iris', 'zoom', 'stars'];
const TRDEF = { fade: 1, flash: 0.5, wipe: 1, iris: 1, zoom: 0.5, stars: 2 }; // (bars, when the cue gives none)
const TRWORDS = { // the words people may type in the timeline window (English, and the Chinese and Japanese ones its hint names)
  cut: ['cut', '切', '硬切', 'カット'], fade: ['fade', '淡入淡出', '叠化', '疊化', 'フェード'], flash: ['flash', '闪白', '閃白', 'フラッシュ'],
  wipe: ['wipe', '擦除', 'ワイプ'], iris: ['iris', '光圈', 'アイリス'], zoom: ['zoom', '推近', 'ズーム'], stars: ['stars', '星散', '星屑', 'スター'] };
const TRSHOW = { 'zh-Hans': { fade: '淡入淡出', flash: '闪白', wipe: '擦除', iris: '光圈', zoom: '推近', stars: '星散' }, // (the names the timeline window's hint shows)
  'zh-Hant': { fade: '淡入淡出', flash: '閃白', wipe: '擦除', iris: '光圈', zoom: '推近', stars: '星散' }, ja: { fade: 'フェード', flash: 'フラッシュ', wipe: 'ワイプ', iris: 'アイリス', zoom: 'ズーム', stars: 'スター' } };
const trShow = k => (TRSHOW[LANG] || {})[k] || k;
function trWord(w) { const lw = String(w).trim().toLowerCase(); for (const [k, ws] of Object.entries(TRWORDS)) if (ws.includes(lw)) return k; return null; }
const TR = { cv: null, ctx: null };
function tlWith(o, fn) { // fn() with the settings o laid over opt (null: as they are)
  if (!o) return fn();
  const keep = {}; for (const k in o) { keep[k] = opt[k]; opt[k] = o[k]; }
  try { return fn(); } finally { Object.assign(opt, keep); }
}
function tlTrans(s, tt) { // the transition running at time tt: { type, u (0 to 1), t (the cue's time), i (the cue), bars } or null
  let hit = null;
  for (const r of s ? tlResolved(s) : []) { if (r.t > tt) break; if (r.c.transition && tt < r.t2) hit = r; }
  if (!hit) return null;
  return { type: RMQ && RMQ.matches ? 'fade' : hit.c.transition, u: Math.min(1, Math.max(0, (tt - hit.t) / (hit.t2 - hit.t))), t: hit.t, i: hit.i, bars: hit.c.transition_bars };
}
function trDraw(x, tt, oNew) { // one frame of the transition x at time tt, oNew: the cues' settings now (the picture as it becomes)
  const e = x.u * x.u * (3 - 2 * x.u), w = cv.width, h = cv.height;
  if (x.type === 'flash') { // the new look at once, under a light that fades
    tlWith(oNew, render);
    const a = 0.85 * (1 - x.u) ** 2; if (a < 0.003) return;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-atop'; // (on a transparent export, only where there is picture)
    ctx.fillStyle = light ? `rgba(255,255,255,${a})` : `rgba(238,232,255,${a})`; ctx.fillRect(0, 0, w, h); ctx.restore();
    return;
  }
  if (!TR.cv || TR.cv.width !== w || TR.cv.height !== h) { TR.cv = mk(w, h); TR.ctx = TR.cv.getContext('2d'); }
  const oOld = tlAt(song, tt, x.t), keep = { cv, ctx };
  cv = TR.cv; ctx = TR.ctx;
  try { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, w, h); tlWith(oOld, render); }
  finally { cv = keep.cv; ctx = keep.ctx; }
  tlWith(oNew, render);
  const c2 = TR.ctx, vw = VX1 - VX0, vh = VY1 - VY0;
  c2.save(); c2.setTransform(VS, 0, 0, VS, VOX, VOY); c2.globalCompositeOperation = 'destination-out'; // (what is drawn now takes the old picture away)
  let alpha = 1, zoom = 1;
  if (x.type === 'fade') alpha = 1 - e;
  else if (x.type === 'zoom') { alpha = (1 - e) ** 1.5; zoom = 1 + 0.6 * e * e; }
  else if (x.type === 'wipe') { // a soft diagonal edge from the bottom left to the top right
    const soft = 0.12, p = -soft + (1 + 2 * soft) * e, g = c2.createLinearGradient(VX0, VY1, VX1, VY0);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(Math.min(1, Math.max(0, p - soft)), 'rgba(0,0,0,1)'); g.addColorStop(Math.min(1, Math.max(0, p + soft)), 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c2.fillStyle = g; c2.fillRect(VX0, VY0, vw, vh);
  } else if (x.type === 'iris') { // a circle that opens from the middle (where the logo is)
    const R = (Math.hypot(vw, vh) / 2 + 80) * e, soft = 60;
    if (R > 0.5) { const g = c2.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, R + soft);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(R / (R + soft), 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c2.fillStyle = g; c2.fillRect(VX0, VY0, vw, vh); }
  } else if (x.type === 'stars') { // four-pointed stars open here and there (the same places every time) until the new picture shows through
    const rnd = rng(1709 + x.i), N = 70, cover = Math.hypot(vw, vh) / Math.sqrt(N) * 1.6, glints = [];
    for (let k = 0; k < N; k++) {
      const sx = VX0 + rnd() * vw, sy = VY0 + rnd() * vh, d = rnd() * 0.55, rot = rnd() * Math.PI, uk = Math.min(1, Math.max(0, (e - d) / 0.45));
      if (uk <= 0) continue; const r = cover * uk ** 1.4;
      c2.fillStyle = '#000'; c2.beginPath(); for (let j = 0; j < 8; j++) { const a = rot + j * Math.PI / 4, rr = j % 2 ? r * 0.42 : r; c2.lineTo(sx + rr * Math.cos(a), sy + rr * Math.sin(a)); } c2.fill();
      if (uk < 1) glints.push([sx, sy, r, rot, Math.sin(Math.PI * uk)]);
    }
    alpha = 1 - Math.max(0, (e - 0.8) / 0.2); // (and the last of it fades, so nothing is left at the end)
    trGlints = glints;
  }
  c2.restore();
  if (alpha > 0.002) {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = alpha;
    if (zoom !== 1) { const cx = VOX + VS * W / 2, cy = VOY + VS * H / 2; ctx.translate(cx, cy); ctx.scale(zoom, zoom); ctx.translate(-cx, -cy); }
    ctx.drawImage(TR.cv, 0, 0); ctx.restore();
  }
  if (x.type === 'stars' && trGlints.length) { // a small light at each star while it opens
    ctx.save(); ctx.setTransform(VS, 0, 0, VS, VOX, VOY); ctx.globalCompositeOperation = light ? 'source-atop' : 'lighter';
    for (const [sx, sy, r, rot, a] of trGlints) { const s2 = Math.max(6, 0.22 * r); ctx.globalAlpha = 0.7 * a; ctx.strokeStyle = light ? A.violet : '#EDE8FF'; ctx.lineWidth = 2;
      ctx.beginPath(); for (let j = 0; j < 4; j++) { const an = rot + j * Math.PI / 2; ctx.moveTo(sx, sy); ctx.lineTo(sx + s2 * Math.cos(an), sy + s2 * Math.sin(an)); } ctx.stroke(); }
    ctx.restore(); trGlints = [];
  }
}
let trGlints = [];
