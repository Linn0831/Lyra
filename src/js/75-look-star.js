// ---------- the star look (Reverie, 2026-12-17): look=star, Lyra's own look: the constellation Lyra (天琴座) on a night sky that wheels slowly
// round the pole, with a Milky Way, nebulae and far hills; the spectrum an astrolabe (hairlines round the middle inside a graduated ring that
// turns) or light rising from the horizon; meteors from Vega's side of the sky on the song's hits (as the Lyrids come from Lyra); the lyre's
// strings sway with the bands and its lines light up beat by beat; Vega breathes with the kick. With the light theme it is a star chart: ink on
// paper. It stays apart from 74-look.js: this part adds 'star' to the looks and wraps the look's functions (lookOn, lookBack, lookFront,
// lookBursts, lookType, lookFont, lookPanel, lookSync and the bridge's look), so the default and the cute look draw as they did.
// Settings: sspec astrolabe|horizon|off (the spectrum); sstars 0..1 (how many stars); smeteor 0..1 (meteors on the hits); sturn 0..1 (how fast
// the sky turns); smove 0..1 (how much moves in the middle of the astrolabe: orbits, ripples, the rose; 0: none). Everything moves from the song's time (a video export is frame-exact); with reduced motion it holds still. Not in the wallpaper ----------
LOOKS.push('star'); PCHO.look.push('star');
Object.assign(PDEF, { sspec: 'astrolabe', sstars: 0.7, smeteor: 0.5, sturn: 0.4, smove: 0.6 }); Object.assign(PNUM, { sstars: [0, 1], smeteor: [0, 1], sturn: [0, 1], smove: [0, 1] });
Object.assign(PCHO, { sspec: ['astrolabe', 'horizon', 'off'] });
Object.assign(PDEF, { sbounce: 0.6 }); Object.assign(PNUM, { sbounce: [0, 1] }); // sbounce 0..1: how much the star waterfall jumps on the kicks (skWaterfall; 0: none)
{ // (the settings were read before this part added 'star' and its own settings: read those again)
  let s = {}; if (!WE) try { s = JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (e) { /* none yet, or storage off */ }
  for (const k of ['look', 'sspec', 'sstars', 'smeteor', 'sturn', 'smove', 'sbounce']) opt[k] = pFix(k, q.has(k) ? q.get(k) : s[k]);
}
const STAR = {
  night: { name: 'night', theme: { bg: '#060A1C', fg: '#EEF1FA', faint: 'rgba(238,241,250,', axis: '#141B3D' },
    acc: { violet: '#7E86D8', violetL: '#B4BCF0', magenta: '#F0D49C', cyan: '#9CC6FF' },
    sky: ['#02040C', '#070C22', '#111843', '#251F4F'], ink: '#E9EDF8', soft: '#8C9BCB', gold: '#F2D7A0', glow: 'rgba(247,231,196,', dim: 'rgba(233,237,248,',
    haze: 'rgba(150,165,230,', neb: ['rgba(80,105,220,', 'rgba(128,84,196,', 'rgba(52,150,196,'], dust: 'rgba(3,5,14,', ground: ['#0A0F27', '#03040B'],
    tint: ['#FFFFFF', '#CFE0FF', '#FFE9C7', '#E6EAFF'], spec: ['#7F90C8', '#B9C6EE', '#F2D7A0'],
    g3: { bars: ['#7F90C8', '#B9C6EE', '#F2D7A0'], stars: ['#FFFFFF', '#CFE0FF', '#FFE9C7', '#E6EAFF', '#F2D7A0'],
      strings: ['#E6EAFF', '#CFE0FF', '#FFE9C7'], frame: '#F2D7A0', glint: '#FFE9C7' } }, // (g3: the 3D layer's colours, 80-gl3d.js, 83-gl3d-forms.js)
  chart: { name: 'chart', theme: { bg: '#F2EEE4', fg: '#18203F', faint: 'rgba(24,32,63,', axis: '#E2DCCB' },
    acc: { violet: '#4A5596', violetL: '#7D87C2', magenta: '#A8752A', cyan: '#3C6FA8' },
    sky: ['#F6F2E9', '#F1ECE0', '#EBE4D4', '#E4DBC6'], ink: '#18203F', soft: '#6B7497', gold: '#A8752A', glow: 'rgba(200,150,70,', dim: 'rgba(24,32,63,',
    haze: 'rgba(70,90,150,', neb: ['rgba(70,90,160,', 'rgba(120,96,160,', 'rgba(70,130,150,'], dust: 'rgba(246,242,233,', ground: null,
    tint: ['#18203F', '#18203F', '#2A3358', '#18203F'], spec: ['#6B7497', '#2E3866', '#A8752A'],
    g3: { bars: ['#6B7497', '#2E3866', '#A8752A'], stars: ['#18203F', '#18203F', '#2A3358', '#6B7497', '#A8752A'],
      strings: ['#18203F', '#2E3866', '#6B7497'], frame: '#A8752A', glint: '#A8752A' } } };
const SKT = {
  en: { o_lk_star: 'star (Lyra, the night sky)', l_sspec: 'spectrum', o_ss_astrolabe: 'astrolabe', o_ss_horizon: 'from the horizon', o_ss_off: 'off',
    l_sstars: 'stars', l_smeteor: 'meteors', l_sturn: 'sky turning', l_smove: 'motion in the middle', x_star: 'The star look follows the theme: dark = the night sky, light = a star chart (key T).' },
  'zh-Hans': { o_lk_star: '星空（天琴座）', l_sspec: '频谱', o_ss_astrolabe: '星盘', o_ss_horizon: '地平线', o_ss_off: '关',
    l_sstars: '星星', l_smeteor: '流星', l_sturn: '星空转动', l_smove: '中间动态', x_star: '星空外观跟随主题：深色 = 夜空，浅色 = 星图（T 键）。' },
  'zh-Hant': { o_lk_star: '星空（天琴座）', l_sspec: '頻譜', o_ss_astrolabe: '星盤', o_ss_horizon: '地平線', o_ss_off: '關',
    l_sstars: '星星', l_smeteor: '流星', l_sturn: '星空轉動', l_smove: '中間動態', x_star: '星空外觀跟隨主題：深色 = 夜空，淺色 = 星圖（T 鍵）。' },
  ja: { o_lk_star: '星空（こと座）', l_sspec: 'スペクトラム', o_ss_astrolabe: 'アストロラーベ', o_ss_horizon: '地平線から', o_ss_off: 'オフ',
    l_sstars: '星', l_smeteor: '流れ星', l_sturn: '星空の回転', l_smove: '中央の動き', x_star: '星空はテーマに合わせて変わります：ダーク = 夜空、ライト = 星図（T キー）。' } };
for (const l in SKT) if (I18N[l]) Object.assign(I18N[l], SKT[l]);
for (const [l, v] of [['en', 'waterfall bounce'], ['zh-Hans', '瀑布跳动'], ['zh-Hant', '瀑布跳動'], ['ja', '滝の弾み']]) if (I18N[l]) I18N[l].l_sbounce = v;
LKOFF.star = [...LKOFF.cute, 'bar', 'loud', 'ring']; // (the star look's own type layer has no beat clock or loudness, its spectrum is its own: 74-look.js > LKOFF)
// a serif for the titles and the lyrics: Cormorant Garamond / EB Garamond / Noto Serif if installed, then the system's Mincho or Song faces
const SERIF = '"Cormorant Garamond", "EB Garamond", "Noto Serif", "Source Serif 4", Georgia, "Times New Roman"';
const SERIFF = { '': SERIF + ', serif', ja: SERIF + ', "Noto Serif JP", "Yu Mincho", YuMincho, "Hiragino Mincho ProN", serif',
  'zh-Hans': SERIF + ', "Noto Serif SC", "Source Han Serif SC", "Songti SC", STSong, SimSun, serif',
  'zh-Hant': SERIF + ', "Noto Serif TC", "Source Han Serif TC", "Songti TC", PMingLiU, MingLiU, serif', ko: SERIF + ', "Noto Serif KR", Batang, AppleMyungjo, serif' };
const skFont = (px, w = 500, sc) => `${w} ${px}px ${SERIFF[sc] || SERIFF[LANG] || SERIFF['']}`;
const skOn = () => LOOK.on === STAR.night || LOOK.on === STAR.chart; // (the look in force is this one)
const skStill = () => !!(RMQ && RMQ.matches);
function sk4(g, x, y, rL, rS, c, rot = 0, w = rS * 0.2) { // a four-point star with long vertical rays (Vega's)
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = c; g.beginPath(); g.moveTo(0, -rL); g.lineTo(w, -w); g.lineTo(rS, 0); g.lineTo(w, w);
  g.lineTo(0, rL); g.lineTo(-w, w); g.lineTo(-rS, 0); g.lineTo(-w, -w); g.closePath(); g.fill(); g.restore();
}
const skMix = (cols, u) => u < 0.5 ? lkMix(cols[0], cols[1], Math.max(0, u) * 2) : lkMix(cols[1], cols[2], Math.min(1, u) * 2 - 1); // three colours, low to high

// ---------- the sky: it turns round a pole above the view, slowly, as the song plays
const SKP = [W * 0.16, -H * 0.42]; // the pole
const skAngle = tt => skStill() ? 0 : -tt * (0.0006 + 0.0084 * +opt.sturn); // radians: up to ~0.5° a second, counter-clockwise
const skRot = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a), dx = x - SKP[0], dy = y - SKP[1]; return [SKP[0] + dx * c - dy * s, SKP[1] + dx * s + dy * c]; };
function skBand(u) { // the Milky Way's middle line (sky coordinates, as at angle 0): from low on the left to high on the right
  return [W * (-0.08 + 1.12 * u), H * (1.08 - 1.2 * u) + Math.sin(u * Math.PI * 1.3) * H * 0.16];
}
function skField() { // the stars that turn with the sky: polar about the pole, thicker along the Milky Way; brightest first
  if (LOOK.cache.skField) return LOOK.cache.skField;
  const r = rng(1937), out = [], R0 = 300, R1 = 3500;
  for (let i = 0; i < 4200; i++) {
    let x, y;
    if (i % 3 === 0) { const [bx, by] = skBand(r()), s = (r() + r() + r() - 1.5) * 260; x = bx + s * 0.55; y = by + s; } // (in the band)
    else { const rr = Math.sqrt(R0 * R0 + r() * (R1 * R1 - R0 * R0)), a = TAU * r(); x = SKP[0] + Math.cos(a) * rr; y = SKP[1] + Math.sin(a) * rr; }
    const m = r() ** 2.6; // (most are faint)
    out.push({ x, y, m, rate: 0.5 + 2.2 * r(), ph: TAU * r(), tint: Math.floor(r() * 4), hat: r() < 0.18 });
  }
  out.sort((a, b) => b.m - a.m);
  return (LOOK.cache.skField = out);
}
function skMilky(P) { // the Milky Way and the nebulae, drawn once at half size over a wider area than the view (it turns with the sky)
  return lkCached('sk-milky-' + P.name, 2048, 1152, g => {
    const r = rng(88), k = 2048 / (W * 1.6), X = x => (x + W * 0.3) * k, Y = y => (y + H * 0.3) * k, chart = P.name === 'chart'; // (sky x, y to the picture's)
    for (let i = 0; i < 170; i++) { // the band's glow: soft blobs, faint at its ends
      const u = r(), [bx, by] = skBand(u), end = Math.sin(Math.PI * u), rr = (150 + 260 * r()) * k, off = (r() - 0.5) * 240;
      const x = X(bx + off * 0.5), y = Y(by + off), gr = g.createRadialGradient(x, y, 0, x, y, rr), a = (chart ? 0.035 : 0.055) * end * (0.5 + r());
      gr.addColorStop(0, P.haze + a.toFixed(3) + ')'); gr.addColorStop(1, P.haze + '0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    for (let i = 0; i < 70; i++) { // the dark lanes of dust along it
      const u = 0.15 + 0.7 * r(), [bx, by] = skBand(u), rr = (70 + 130 * r()) * k, x = X(bx + Math.sin(u * 19) * 60), y = Y(by + Math.sin(u * 23) * 90 + 20);
      const gr = g.createRadialGradient(x, y, 0, x, y, rr), a = (chart ? 0.05 : 0.09) * (0.5 + r());
      gr.addColorStop(0, P.dust + a.toFixed(3) + ')'); gr.addColorStop(1, P.dust + '0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    for (const [u, dy, rr, c] of [[0.22, -320, 520, 0], [0.62, 260, 420, 1], [0.86, -180, 380, 2], [0.4, 420, 300, 1]]) { // nebulae
      const [bx, by] = skBand(u), x = X(bx), y = Y(by + dy), R = rr * k, gr = g.createRadialGradient(x, y, 0, x, y, R);
      gr.addColorStop(0, P.neb[c] + (chart ? '0.05)' : '0.12)')); gr.addColorStop(0.6, P.neb[c] + (chart ? '0.02)' : '0.05)')); gr.addColorStop(1, P.neb[c] + '0)');
      g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2);
    }
  });
}
function skHills(P) { // two far ranges of hills, the near one darker (night only)
  return lkCached('sk-hills-' + P.name, W, 460, g => {
    const r = rng(4410);
    for (const [k, base, amp, col] of [[0, 230, 120, P.ground[0]], [1, 330, 90, P.ground[1]]]) {
      const ph = [r(), r(), r(), r()].map(v => v * TAU);
      g.fillStyle = col; g.beginPath(); g.moveTo(0, 460);
      for (let x = 0; x <= W; x += 16) { const u = x / W;
        g.lineTo(x, base - amp * (0.55 * Math.sin(u * 5.1 + ph[0]) + 0.3 * Math.sin(u * 13.7 + ph[1]) + 0.12 * Math.sin(u * 41 + ph[2]) + 0.05 * Math.sin(u * 97 + ph[3])) - (k ? 0 : 40 * Math.sin(u * Math.PI))); }
      g.lineTo(W, 460); g.closePath(); g.fill();
    }
  });
}

// ---------- Lyra: its six stars (J2000) on the sky, north towards the pole; the lines; the lyre's body (ζ δ γ β) holds three strings
const SKS = { vega: [279.235, 38.784, 0.03], eps: [281.084, 39.670, 4.7], zeta: [281.193, 37.605, 4.3], delta: [283.626, 36.899, 4.3], gamma: [284.736, 32.690, 3.25], beta: [282.520, 33.363, 3.5] };
const SKL = [['vega', 'eps'], ['vega', 'zeta'], ['eps', 'zeta'], ['zeta', 'delta'], ['delta', 'gamma'], ['gamma', 'beta'], ['beta', 'zeta']];
const SKC = (() => { // the stars' places at sky angle 0: the constellation's middle at (0.76 W, 0.3 H), about 560 px from Vega to γ
  const c = [W * 0.76, H * 0.3], n0 = [SKP[0] - c[0], SKP[1] - c[1]], nl = Math.hypot(...n0), n = [n0[0] / nl, n0[1] / nl], w = [-n[1], n[0]], P = {};
  for (const k in SKS) P[k] = [-(SKS[k][0] - 281.5) * Math.cos(36.5 * Math.PI / 180), SKS[k][1] - 36.2];
  const s = 560 / Math.hypot(P.vega[0] - P.gamma[0], P.vega[1] - P.gamma[1]), out = {};
  for (const k in P) out[k] = [c[0] + s * (P[k][0] * w[0] + P[k][1] * n[0]), c[1] + s * (P[k][0] * w[1] + P[k][1] * n[1])];
  return out;
})();
const skLyra = a => { const o = {}; for (const k in SKC) o[k] = skRot(SKC[k][0], SKC[k][1], a); return o; };
function skBeat() { // the beat count from the song's start (-1: none yet)
  if (!F || !song || !song.map) return -1;
  try { const [bar, beat] = barOf(F.tt); return bar < 1 ? -1 : (bar - 1) * meter().n + beat - 1; } catch (e) { return -1; }
}
function skBands() { // the spectrum now: 32 levels a side (0..1), as the cute look reads them
  if (!specAt(specNow(), spectrumLeft, spectrumRight)) { spectrumLeft.fill(0); spectrumRight.fill(0); }
  const N = NBAND / 2, lv = (b, i) => Math.sqrt(Math.min(1, Math.max(0, Math.max(b[2 * i], b[2 * i + 1])) * (1 + i / N)));
  const L = [], R = []; for (let i = 0; i < N; i++) { L.push(lv(spectrumLeft, i)); R.push(lv(spectrumRight, i)); }
  return [L, R];
}
function skConstellation(P, tt, kick, a) {
  const S = skLyra(a), push = typeof subjPush === 'function' ? subjPush(tt) : 0, gb = skBeat(), lit = gb < 0 || skStill() ? -1 : gb % SKL.length, chart = P.name === 'chart';
  ctx.save(); ctx.lineCap = 'round';
  SKL.forEach(([p, q2], j) => { // the lines: faint, brighter at a section's start; the beat's line lights up, the one before it fading
    const on = j === lit ? 0.45 + 0.55 * kick : j === (lit + SKL.length - 1) % SKL.length && lit >= 0 ? 0.25 : 0;
    ctx.strokeStyle = (on > 0.3 ? P.glow : P.dim) + Math.min(1, (chart ? 0.45 : 0.3) + 0.45 * push + 0.6 * on).toFixed(3) + ')';
    ctx.lineWidth = (chart ? 2.4 : 2.2) + 2.2 * on; ctx.beginPath(); ctx.moveTo(...S[p]); ctx.lineTo(...S[q2]); ctx.stroke();
  });
  const [Lb, Rb] = skBands(), lerp2 = (A2, B2, u) => [A2[0] + (B2[0] - A2[0]) * u, A2[1] + (B2[1] - A2[1]) * u];
  for (let i = 0; i < 3; i++) { // the strings: from ζ–δ to β–γ, each swaying with a third of the bands
    const u = (i + 1) / 4, p0 = lerp2(S.zeta, S.delta, u), p1 = lerp2(S.beta, S.gamma, u), len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    let v = 0; for (let b = i * 10; b < i * 10 + 10; b++) v = Math.max(v, (Lb[b] + Rb[b]) / 2);
    const amp = skStill() ? 0 : v * 16 * Math.sin(tt * (21 + 6 * i) + i), nx = -(p1[1] - p0[1]) / len, ny = (p1[0] - p0[0]) / len, m = lerp2(p0, p1, 0.5);
    ctx.strokeStyle = P.dim + (chart ? 0.35 + 0.4 * v : 0.22 + 0.55 * v).toFixed(3) + ')'; ctx.lineWidth = 1.6 + 1.4 * v;
    ctx.beginPath(); ctx.moveTo(...p0); ctx.quadraticCurveTo(m[0] + nx * amp * 2, m[1] + ny * amp * 2, ...p1); ctx.stroke();
  }
  for (const k of ['eps', 'zeta', 'delta', 'gamma', 'beta']) { const [x, y] = S[k], rr = 9 - SKS[k][2] * 1.1;
    if (!chart) { const g = ctx.createRadialGradient(x, y, 0, x, y, rr * 4); g.addColorStop(0, P.glow + '0.35)'); g.addColorStop(1, P.glow + '0)'); ctx.fillStyle = g; ctx.fillRect(x - rr * 4, y - rr * 4, rr * 8, rr * 8); }
    ctx.fillStyle = chart ? P.ink : '#FFFFFF'; ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill(); }
  const [vx, vy] = S.vega, br = 1 + 0.7 * kick + 0.5 * push, halo = ctx.createRadialGradient(vx, vy, 0, vx, vy, 120 * br); // Vega
  halo.addColorStop(0, P.glow + (chart ? 0.35 : 0.55).toFixed(2) + ')'); halo.addColorStop(1, P.glow + '0)'); ctx.fillStyle = halo; ctx.fillRect(vx - 130 * br, vy - 130 * br, 260 * br, 260 * br);
  sk4(ctx, vx, vy, 52 * br, 20 * br, P.gold); sk4(ctx, vx, vy, 22 * br, 22 * br, P.gold, D45, 3); ctx.fillStyle = chart ? P.gold : '#FFFFFF'; ctx.beginPath(); ctx.arc(vx, vy, 6, 0, TAU); ctx.fill();
  ctx.restore();
  return S;
}

// ---------- the layers in the look (wrapped round 74-look.js's)
function skBack() {
  const P = LOOK.on, tt = lkTime(), kick = lkKick(), a = skAngle(tt), chart = P.name === 'chart', clear = xp ? xp.clear : QCLEAR;
  if (clear) ctx.clearRect(VX0, VY0, VX1 - VX0, VY1 - VY0);
  else { const g = ctx.createLinearGradient(0, VY0, 0, VY1); P.sky.forEach((c, i) => g.addColorStop(i / (P.sky.length - 1), c)); ctx.fillStyle = g; ctx.fillRect(VX0, VY0, VX1 - VX0, VY1 - VY0);
    if (chart) { // the chart's grid: circles round the pole and lines out from it, turning with the sky
      ctx.save(); ctx.strokeStyle = P.dim + '0.1)'; ctx.lineWidth = 1.6; ctx.beginPath();
      for (let rr = 380; rr < 3600; rr += 380) { ctx.moveTo(SKP[0] + rr, SKP[1]); ctx.arc(SKP[0], SKP[1], rr, 0, TAU); }
      for (let i = 0; i < 24; i++) { const an = a + i * TAU / 24; ctx.moveTo(SKP[0] + Math.cos(an) * 380, SKP[1] + Math.sin(an) * 380); ctx.lineTo(SKP[0] + Math.cos(an) * 3600, SKP[1] + Math.sin(an) * 3600); }
      ctx.stroke(); ctx.restore(); }
    const mw = skMilky(P); ctx.save(); ctx.translate(...SKP); ctx.rotate(a); ctx.translate(-SKP[0], -SKP[1]); ctx.drawImage(mw, -W * 0.3, -H * 0.3, W * 1.6, H * 1.6); ctx.restore(); }
  g3Layer('back'); // (the 3D layer, 80-gl3d.js: 'back' over the sky and the Milky Way, behind the stars, Lyra and the hills)
  // the stars that turn with the sky
  const fs = skField(), n = Math.round(fs.length * (0.2 + 0.8 * +opt.sstars)), hi = F && !skStill() ? Math.min(1, F.hi) : 0, c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < n; i++) { const st = fs[i], dx = st.x - SKP[0], dy = st.y - SKP[1], x = SKP[0] + dx * c - dy * s, y = SKP[1] + dx * s + dy * c;
    if (x < VX0 - 8 || x > VX1 + 8 || y < VY0 - 8 || y > VY1 + 8) continue;
    const tw = skStill() ? 0.8 : 0.62 + 0.38 * Math.sin(tt * st.rate + st.ph), al = Math.min(1, (0.25 + 0.75 * st.m) * tw + (st.hat ? 0.5 * hi * st.m : 0)), sz = 1.4 + 4.6 * st.m;
    ctx.globalAlpha = chart ? Math.min(1, 0.35 + 0.65 * st.m) : al; ctx.fillStyle = P.tint[st.tint];
    if (sz < 3) ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
    else { ctx.beginPath(); ctx.arc(x, y, sz / 2, 0, TAU); ctx.fill(); if (st.m > 0.82 && !chart) sk4(ctx, x, y, sz * 3.2, sz * 1.6, P.tint[st.tint]); }
  }
  ctx.globalAlpha = 1;
  skDisc(P, 'behind', kick); // (the large disc: in front of the sky and its faint stars, behind Lyra, the hills and the sound parts)
  skConstellation(P, tt, kick, a);
  if (!chart && !clear) { // the hills and the light over them
    const top = VY1 - 330, g = ctx.createLinearGradient(0, top - 260, 0, VY1); g.addColorStop(0, P.haze + '0)'); g.addColorStop(0.45, P.haze + (0.16 + 0.1 * kick).toFixed(3) + ')');
    g.addColorStop(1, P.haze + '0.06)'); ctx.fillStyle = g; ctx.fillRect(VX0, top - 260, VX1 - VX0, VY1 - top + 260); // (down to the foot: no edge where the hills dip)
    const hl = skHills(P); for (let x = Math.floor((VX0) / W) * W; x < VX1; x += W) ctx.drawImage(hl, x, VY1 - 460);
  }
  g3Layer('front'); // ('front': over the hills, under the sound parts)
  if (opt.waterfall) skWaterfall(P); if (opt.waves) skWaves(P); if (opt.meters) skMeters(P); // (the default look's switches)
  const g2 = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 760); // a soft light in the middle that breathes with the kick
  g2.addColorStop(0, P.glow + ((chart ? 0.05 : 0.07) + 0.1 * kick).toFixed(3) + ')'); g2.addColorStop(1, P.glow + '0)'); ctx.fillStyle = g2; ctx.fillRect(W / 2 - 760, H / 2 - 760, 1520, 1520);
  skDisc(P, 'dial', kick); disc('corner');
}
function skDisc(P, where, kick) { // the disc in the star look (P > DISC, behind or dial): the picture as a solid round plate in a dark rim with a gold
  // hairline (ink on paper in the chart), never see-through, so the sky, Lyra and the hills are behind it or in front of it and never mixed into it
  // (the default look's disc() is faint there: 20% behind, 50% dial). behind: large, under a veil so the astrolabe and the lyrics read; dial: in
  // the middle of the astrolabe. (corner: the default look's disc(), solid already.) Turning as in the default look (P > DISC > spin), a small
  // gold star on it to show the turn
  if (WE || opt.disc !== where) return; const pic = discPic(); if (!pic) return;
  const big = where === 'behind', r = big ? 560 : 200, rim = big ? 16 : 11, label = opt.dstyle === 'label', chart = P.name === 'chart', k = 1 + (big ? 0.004 : 0.02) * kick;
  const circ = rr => { ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); };
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(k, k);
  ctx.shadowColor = chart ? 'rgba(24,32,63,0.28)' : P.glow + (big ? '0.22)' : '0.3)'); ctx.shadowBlur = big ? 70 : 34; ctx.shadowOffsetY = chart ? (big ? 14 : 8) : 0;
  ctx.fillStyle = chart ? P.sky[0] : P.ground[0]; circ(r + rim); ctx.fill(); // the rim
  ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.save(); circ(r); ctx.clip(); ctx.rotate(discAngle()); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  if (label) { // a record in the night's blue (the chart's ink), the picture as its label
    ctx.fillStyle = chart ? '#1B2242' : '#0B1030'; ctx.fillRect(-r, -r, 2 * r, 2 * r); ctx.lineWidth = Math.max(1, r / 260);
    for (let i = 0, rr = r * 0.47; rr < r * 0.97; i++, rr += r * 0.02) { ctx.strokeStyle = `rgba(233,237,248,${i % 3 ? 0.05 : 0.11})`; circ(rr); ctx.stroke(); }
    ctx.save(); circ(r * 0.42); ctx.clip(); ctx.drawImage(pic, -r * 0.42, -r * 0.42, r * 0.84, r * 0.84); ctx.restore();
  } else ctx.drawImage(pic, -r, -r, 2 * r, 2 * r);
  sk4(ctx, 0, -r * 0.86, r * (big ? 0.05 : 0.08), r * (big ? 0.026 : 0.04), P.gold);
  ctx.restore();
  if (big) { ctx.fillStyle = chart ? 'rgba(246,242,233,0.5)' : 'rgba(2,4,12,0.5)'; circ(r); ctx.fill(); } // the veil
  ctx.lineWidth = big ? 2.4 : 2; ctx.strokeStyle = P.gold; circ(r + rim - 1); ctx.stroke(); // the gold hairline round it, a fainter one inside
  ctx.lineWidth = 1.4; ctx.strokeStyle = P.dim + (chart ? '0.35)' : '0.3)'); circ(r - (big ? 26 : 14)); ctx.stroke();
  if (opt.dhole) { ctx.fillStyle = P.theme.bg; circ(big ? 15 : 9); ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = P.gold; ctx.stroke(); } // (P > DISC: the spindle hole)
  ctx.restore();
}
function skFront() { // the spectrum: an astrolabe round the middle, or light rising from the horizon
  const P = LOOK.on, mode = opt.sspec, kick = lkKick(), tt = lkTime(), still = skStill(), chart = P.name === 'chart';
  const [Lb, Rb] = skBands(), N = Lb.length, sp = lkSubjPic(), dial = opt.disc === 'dial' && discPic();
  ctx.save(); ctx.lineCap = 'round';
  if (mode === 'astrolabe') {
    ctx.translate(W / 2, H / 2); const R0 = 262, LIM = 230, R1 = 560;
    for (const side of [-1, 1]) { const b = side < 0 ? Lb : Rb; // the bands: hairlines out from the inner ring, low at the top, high at the foot
      for (let i = 0; i < N; i++) { const an = -Math.PI / 2 + side * (i + 0.5) * Math.PI / N, v = b[i], len = 8 + v * LIM + kick * 10, co = Math.cos(an), si = Math.sin(an);
        ctx.strokeStyle = skMix(P.spec, v); ctx.globalAlpha = 0.55 + 0.45 * v; ctx.lineWidth = chart ? 2.6 : 3.2;
        ctx.beginPath(); ctx.moveTo(co * R0, si * R0); ctx.lineTo(co * (R0 + len), si * (R0 + len)); ctx.stroke();
        if (v > 0.55) { ctx.fillStyle = chart ? P.gold : P.glow + '0.95)'; ctx.beginPath(); ctx.arc(co * (R0 + len + 14), si * (R0 + len + 14), 3.2, 0, TAU); ctx.fill(); } } }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = P.dim + (chart ? '0.45)' : '0.35)'); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, R0 - 14, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, R1, 0, TAU); ctx.stroke();
    const ra = still ? 0 : tt * 0.015; ctx.beginPath(); // the graduated ring: a tick every 3°, longer every 15° and 30°, turning slowly
    for (let i = 0; i < 120; i++) { const an = ra + i * TAU / 120, l = i % 10 === 0 ? 30 : i % 5 === 0 ? 18 : 9; ctx.moveTo(Math.cos(an) * R1, Math.sin(an) * R1); ctx.lineTo(Math.cos(an) * (R1 - l), Math.sin(an) * (R1 - l)); }
    ctx.stroke();
    for (let i = 0; i < 12; i++) { const an = ra + i * TAU / 12; sk4(ctx, Math.cos(an) * (R1 + 16), Math.sin(an) * (R1 + 16), 7, 4, i % 3 ? P.dim + '0.5)' : P.gold, an + Math.PI / 2, 1.2); }
    const ea = still ? 0 : tt * 0.02; ctx.strokeStyle = P.dim + (chart ? '0.3)' : '0.2)'); ctx.setLineDash([2, 10]); // the off-centre circle of an astrolabe's rete
    ctx.beginPath(); ctx.arc(Math.sin(ea) * 70, -Math.cos(ea) * 70, 330, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = P.dim + (chart ? '0.35)' : '0.25)'); ctx.setLineDash([1, 14]); ctx.lineWidth = 3; ctx.save(); ctx.rotate(still ? 0 : -tt * 0.03);
    ctx.beginPath(); ctx.arc(0, 0, 200, 0, TAU); ctx.stroke(); ctx.restore(); ctx.setLineDash([]);
    const mv = still ? 0 : +opt.smove, [bt, bn] = skClock(tt), lv = skLevels(Lb, Rb); // (the middle's motion: below)
    if (mv > 0) skPointers(P, tt, bt, mv, dial ? 226 : 200);
    if (mv > 0 && !dial) { skRose(P, tt, kick, mv, lv); skAlidade(P, bt, bn, mv); skOrbits(P, tt, bt, bn, lv, mv, false); }
    if (!dial) skCentre(P, sp, kick, [Lb, Rb], mv > 0 ? [skBeat(), mv * (1 - (bt - Math.floor(bt))) ** 2] : null);
    if (mv > 0 && !dial) skOrbits(P, tt, bt, bn, lv, mv, true);
    if (mv > 0) skRipples(P, tt, mv, dial ? 214 : 150);
  } else {
    if (!dial && sp) { ctx.save(); ctx.translate(W / 2, H / 2); skCentre(P, sp, kick); ctx.restore(); }
    if (mode === 'horizon') { // pillars of light standing on the horizon, from the middle out (left channel left)
      const base = VY1 - (chart ? 120 : 40), g = ctx.createLinearGradient(0, base, 0, base - 560); // (at night from the foot of the hills, in front of them)
      g.addColorStop(0, chart ? P.dim + '0.75)' : P.glow + '0.85)'); g.addColorStop(1, chart ? P.dim + '0)' : P.glow + '0)');
      ctx.fillStyle = g; if (!chart) ctx.globalCompositeOperation = 'lighter';
      for (const side of [-1, 1]) { const b = side < 0 ? Lb : Rb;
        for (let i = 0; i < N; i++) { const v = b[i], h = (chart ? 30 : 90) + v * 470 + kick * 16, x = W / 2 + side * (i + 0.5) * 38; ctx.globalAlpha = 0.35 + 0.65 * v; ctx.fillRect(x - 5, base - h, 10, h); } }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      if (chart) { ctx.strokeStyle = P.dim + '0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(VX0, base); ctx.lineTo(VX1, base); ctx.stroke(); } // (the chart's horizon line)
    }
  }
  ctx.restore();
}
function skCentre(P, sp, kick, bands, lit) { // the middle: His own picture (the subject slot), else Lyra's own logo, 星琴 (76-brand.js): Vega breathes with the kick, the strings bow with the lows
  // (lit: [the beat's line, how bright]: the logo's line that matches the constellation's lit one, fading over the beat)
  const k = 1 + (skStill() ? 0 : 0.05 * kick);
  ctx.save(); ctx.scale(k, k);
  if (sp) { const f = Math.min(280 / sp.width, 280 / sp.height); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(subjInk(), -sp.width * f / 2, -sp.height * f / 2, sp.width * f, sp.height * f); }
  else { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 220); g.addColorStop(0, P.glow + (P.name === 'chart' ? '0.18)' : '0.26)')); g.addColorStop(1, P.glow + '0)');
    ctx.fillStyle = g; ctx.fillRect(-220, -220, 440, 440);
    const low = b => b ? (b[0] + b[1] + b[2] + b[3]) / 4 : 0, still = skStill(), [Lb, Rb] = bands || [], s = 1.6;
    ctx.translate(-128 * s, -131 * s); ctx.scale(s, s); // (the logo's stars are centred on 128, 131 in its 256 box)
    brandLyre(ctx, { ink: P.ink, soft: P.soft, gold: P.gold, glow: P.glow }, { kick: still ? 0 : kick, pull: still ? [0, 0] : [low(Lb), -low(Rb)], lit: still ? null : lit }); }
  ctx.restore();
}
// ---------- the middle's motion (Reverie, 2026-12-19, as Linn found the middle moved too little): how much with smove (0: the middle as it was,
// still with reduced motion). All from the song's time and its beat grid, so exports draw the same. Each step comes quick on the beat and eases
// before the next (skStep), so the middle moves with the music and settles between beats. Not over the dial disc's picture: with the dial only
// the pointers and the ripples, outside it
const skEase = u => 1 - (1 - u) ** 3;
const skAmt = mv => 0.4 + mv; // (how strong: 1 at the default smove 0.6)
const skStep = b => { const i = Math.floor(b); return i + skEase(b - i); }; // the beat count, eased within each beat
function skClock(tt) { // [beats since the first downbeat (fractional), beats a bar]; with no song, 2 beats a second in fours
  if (F && song && song.map) try { const m = meter(), b = (beatPos(tt - opt.offset / 1000, song.map) - song.map.first) / (4 / m.d); if (Number.isFinite(b)) return [b, m.n]; } catch (e) { /* no grid yet */ }
  return [tt * 2, 4];
}
function skLevels(Lb, Rb) { // [lows, mids, highs] 0..1 from the bands
  const v = i => (Lb[i] + Rb[i]) / 2, top = (a, b) => { let m = 0; for (let i = a; i < b; i++) m = Math.max(m, v(i)); return m; };
  return [top(0, 6), top(8, 18), top(20, 32)];
}
function skRose(P, tt, kick, mv, lv) { // a faint eight-point compass rose behind the logo (as on old star charts): turning slowly, swelling with the song
  const chart = P.name === 'chart', drive = (lv[0] + lv[1] + lv[2]) / 3, k = 1 + 0.1 * drive + 0.05 * kick;
  ctx.save(); ctx.rotate(tt * 0.025); ctx.scale(k, k); ctx.lineJoin = 'round'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 8; i++) { const L = i % 2 ? 150 : 226, w = i % 2 ? 12 : 18;
    ctx.save(); ctx.rotate(i * D45);
    ctx.fillStyle = (chart ? P.dim : P.glow) + Math.min(1, (chart ? 0.07 : 0.08 + 0.12 * drive) * skAmt(mv)).toFixed(3) + ')'; // (the lit half)
    ctx.beginPath(); ctx.moveTo(0, -L); ctx.lineTo(w, -w); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = P.dim + Math.min(1, (chart ? 0.3 : 0.18 + 0.14 * drive) * skAmt(mv)).toFixed(3) + ')';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, -w); ctx.lineTo(0, -L); ctx.lineTo(-w, -w); ctx.closePath(); ctx.stroke(); ctx.restore(); }
  ctx.restore();
}
function skAlidade(P, bt, bn, mv) { // an astrolabe's alidade: a rule across the middle with a sight at each end, half a round a bar, a step on
  // each beat, a fading light behind each end as it sweeps
  const chart = P.name === 'chart', A = skAmt(mv), R = 240, an = -Math.PI / 2 + Math.PI * skStep(bt) / bn, f = bt - Math.floor(bt), flash = (1 - f) ** 2;
  ctx.save(); ctx.rotate(an);
  for (const side of [0, Math.PI]) for (let i = 0; i < 14; i++) { // the light: slices back from the rule over 42 degrees, brighter on the beat
    ctx.fillStyle = (chart ? P.dim : P.glow) + Math.min(1, (chart ? 0.05 : 0.055 + 0.05 * flash) * (1 - i / 14) ** 1.5 * A).toFixed(3) + ')';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, side - (i + 1) * 0.05, side - i * 0.05); ctx.closePath(); ctx.fill(); }
  ctx.strokeStyle = (chart ? P.dim : P.glow) + Math.min(1, (chart ? 0.45 : 0.35 + 0.3 * flash) * A).toFixed(3) + ')'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-R, 0); ctx.lineTo(R, 0); ctx.stroke();
  ctx.fillStyle = P.gold; ctx.globalAlpha = Math.min(1, 0.75 * A);
  for (const sx of [-1, 1]) { ctx.fillRect(sx * (R - 26) - 3, -9, 6, 18); sk4(ctx, sx * R, 0, 7, 12, P.gold, 0, 2); } // (the sights, a small star at each end)
  ctx.restore();
}
const SKO = [[192, 0.3, -0.55, 2, 0.4, 2], [214, 0.42, 0.6, 4, 2.6, 1], [236, 0.26, 1.4, 8, 4.4, 0]]; // the orbits: radius, tilt, turn, bars a round, start, level (highs, mids, lows)
function skOrbits(P, tt, bt, bn, lv, mv, front) { // three small stars on tilted orbits round the middle, an armillary sphere's: the near half
  // of each orbit over the logo, the far half under it (front: draw the near half). Bright and large with their band, a short fading trail
  const chart = P.name === 'chart', s = skStep(bt), cols = chart ? [P.ink, P.ink, P.gold] : [P.tint[1], '#FFFFFF', P.gold];
  ctx.save(); ctx.lineCap = 'round';
  SKO.forEach(([a, e, rot0, bars, ph, li], i) => {
    const rot = rot0 + 0.12 * Math.sin(tt * 0.04 + i * 2), c = Math.cos(rot), sn = Math.sin(rot), b = a * e, v = Math.min(1, lv[li]);
    const at = th => { const x = a * Math.cos(th), y = b * Math.sin(th); return [x * c - y * sn, x * sn + y * c]; };
    if (!front) { ctx.strokeStyle = P.dim + Math.min(1, (chart ? 0.3 : 0.22) * skAmt(mv)).toFixed(3) + ')'; ctx.lineWidth = 1.8; ctx.setLineDash([1, 8]);
      ctx.beginPath(); ctx.ellipse(0, 0, a, b, rot, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
    const th = ph + TAU * s / (bn * bars), near = u => Math.sin(u) > 0; // (y down: the lower half is the near one)
    for (let j = 16; j >= 1; j--) { const t0 = th - j * 0.05, t1 = t0 + 0.05; if (near((t0 + t1) / 2) !== front) continue; // the trail
      const [x0, y0] = at(t0), [x1, y1] = at(t1), u = 1 - j / 17;
      ctx.strokeStyle = (chart ? P.dim : P.glow) + Math.min(1, u * u * (0.45 + 0.5 * v) * skAmt(mv) * (front ? 1 : 0.55)).toFixed(3) + ')'; ctx.lineWidth = 1.4 + 4 * u;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
    if (near(th) !== front) return;
    const [x, y] = at(th), r = (7 + 8 * v) * (front ? 1 : 0.75), al = Math.min(1, (0.6 + 0.4 * v) * (front ? 1 : 0.6) * skAmt(mv));
    if (!chart) { const g = ctx.createRadialGradient(x, y, 0, x, y, r * 7); g.addColorStop(0, P.glow + (0.55 * al).toFixed(3) + ')'); g.addColorStop(1, P.glow + '0)');
      ctx.fillStyle = g; ctx.fillRect(x - r * 7, y - r * 7, r * 14, r * 14); }
    ctx.globalAlpha = al; sk4(ctx, x, y, r * 2.6, r, cols[i], 0, r * 0.28); sk4(ctx, x, y, r * 1.1, r * 1.1, cols[i], D45, r * 0.18); ctx.globalAlpha = 1;
  });
  ctx.restore();
}
function skPointers(P, tt, bt, mv, r) { // six small stars on the dotted ring, a rete's pointers: a notch (15 degrees) on each beat, brighter on it
  const chart = P.name === 'chart', f = bt - Math.floor(bt), flash = (1 - f) ** 3, base = -tt * 0.03 + TAU * skStep(bt) / 24;
  ctx.save();
  for (let i = 0; i < 6; i++) { const an = base + i * TAU / 6, x = Math.cos(an) * r, y = Math.sin(an) * r;
    ctx.globalAlpha = Math.min(1, (0.4 + 0.6 * flash) * skAmt(mv) * (i % 2 ? 0.7 : 1)); sk4(ctx, x, y, 15 + 8 * flash, 6, i % 2 ? P.ink : P.gold, an + Math.PI / 2, 2); }
  ctx.restore();
}
function skRipples(P, tt, mv, r0) { // a hairline ring out from the middle on each kick, over 0.9 s; on a bar's first beat a gold one with four small stars
  if (!F || !song || !song.kicks) return; const ev = song.kicks, LF = 0.9, R1 = 250;
  ctx.save();
  for (let j = Math.max(0, lowerBound(ev, tt - LF)); j < ev.length && ev[j].t <= tt; j++) {
    const e = ev[j], u = Math.min(1, Math.max(0, (tt - e.t) / LF)), w = (1 - u) ** 1.4; if (w <= 0.002) continue;
    const [b, n] = skClock(e.t), nb = Math.round(b), down = Math.abs(b - nb) < 0.15 && ((nb % n) + n) % n === 0, r = r0 + (R1 - r0) * skEase(u);
    ctx.globalAlpha = Math.min(1, (0.25 + 0.55 * e.s) * w * skAmt(mv) * (down ? 1.3 : 1)); ctx.strokeStyle = down ? P.gold : P.ink; ctx.lineWidth = (down ? 3.4 : 2) * (0.5 + 0.5 * w);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
    if (down) for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2; sk4(ctx, Math.cos(an) * r, Math.sin(an) * r, 16, 6, P.gold, an + Math.PI / 2, 2); }
  }
  ctx.restore();
}
function skMeteors() { // meteors on the song's hits, each flying out from Vega's place on the sky (seeded per hit: scrubbing and exports draw the same)
  const amt = +opt.smeteor; if (!F || WE || amt <= 0 || skStill()) return;
  const P = LOOK.on, LF = 1.2, ev = song.hits, chart = P.name === 'chart', rad = skLyra(skAngle(F.tt)).vega;
  ctx.save(); ctx.lineCap = 'round'; if (!chart) ctx.globalCompositeOperation = 'lighter';
  for (let j = Math.max(0, lowerBound(ev, F.tt - LF)); j < ev.length && ev[j].t <= F.tt; j++) {
    const e = ev[j], r = rng(7310 + j * 31), str = e.s * e.g; if (r() > amt * (0.25 + 0.75 * str)) continue;
    const age = F.tt - e.t, tx = VX0 + r() * (VX1 - VX0), ty = VY0 + r() * (VY1 - VY0) * 0.7, dx = tx - rad[0], dy = ty - rad[1], d = Math.hypot(dx, dy) || 1;
    const ux = dx / d, uy = dy / d, d0 = 160 + r() * Math.min(900, d * 0.7), sp = 1300 + 900 * r(), hd = d0 + sp * age, len = (160 + 520 * str) * Math.min(1, age * 7);
    const hx = rad[0] + ux * hd, hy = rad[1] + uy * hd, tx2 = hx - ux * len, ty2 = hy - uy * len, al = Math.max(0, 1 - age / LF) ** 1.6; // (age can come out a hair over LF: a negative number to the 1.6 is NaN)
    if (al <= 0) continue;
    const g = ctx.createLinearGradient(tx2, ty2, hx, hy); g.addColorStop(0, (chart ? P.dim : P.glow) + '0)'); g.addColorStop(1, (chart ? P.dim : P.glow) + (0.95 * al).toFixed(3) + ')');
    ctx.strokeStyle = g; ctx.lineWidth = 2 + 2.5 * str; ctx.beginPath(); ctx.moveTo(tx2, ty2); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = (chart ? P.dim : P.glow) + al.toFixed(3) + ')'; ctx.beginPath(); ctx.arc(hx, hy, 2.5 + 2.5 * str, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function skType() { // the title (top left: spaced serif, a hairline with a small star) and the beat (top right: a row of small stars)
  const P = LOOK.on, kick = lkKick(), sp = 'letterSpacing' in ctx;
  ctx.save(); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  if (NOW && NOW.title) {
    const x = 120, y = 128; if (sp) ctx.letterSpacing = '6px'; ctx.font = skFont(40, 500); ctx.fillStyle = T.fg; const ti = lkClip(NOW.title, 1000); ctx.fillText(ti, x, y);
    const tw = Math.min(1000, ctx.measureText(ti).width);
    if (NOW.artist) { if (sp) ctx.letterSpacing = '4px'; ctx.font = skFont(24, 400); ctx.fillStyle = P.soft; ctx.fillText(lkClip(NOW.artist, 800), x, y + 44); }
    ctx.strokeStyle = P.dim + '0.45)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y + 70); ctx.lineTo(x + Math.max(220, tw), y + 70); ctx.stroke();
    sk4(ctx, x + Math.max(220, tw) + 16, y + 70, 12, 6, P.gold);
  }
  if (F && song && song.map && !WE) {
    const m = meter(), n = m.n; let beat = 0; try { beat = barOf(F.tt)[1] - 1; } catch (e) { /* before the first beat */ }
    const x1 = W - 140, y = 112, gap = 42; if (sp) ctx.letterSpacing = '5px'; ctx.font = skFont(24, 500); ctx.fillStyle = P.soft; ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(song.map.bpm)} BPM`, x1 - (n - 1) * gap - 40, y + 8);
    for (let i = 0; i < n; i++) { const x = x1 - (n - 1 - i) * gap, on = i === beat;
      if (on) sk4(ctx, x, y, 20 + 8 * kick, 9, P.gold); else { ctx.globalAlpha = 0.5; sk4(ctx, x, y, 9, 5, T.fg); ctx.globalAlpha = 1; } }
  }
  if (sp) ctx.letterSpacing = '0px';
  ctx.restore();
}

// ---------- the default look's switches, in this look's style: waterfall (the spectrum's last 2.4 s as rows of stars going back to the
// horizon), waves (the two channels as thin lines of light at mid-height), meters (graduated scales at the edges with a star for the peak)
// and the vectorscope (a small star chart under the title)
function skWaterfall(P) { // (the bounce, sbounce: on each kick the rows jump up and settle, the near ones first and the far ones a moment
  // later, a wave going back into the distance; the dots swell and brighten with it, the snares and hats add a little swell; from the song's
  // time, so exports draw the same; none with reduced motion or with sbounce 0, the waterfall then exactly as before)
  const ROWS = 16, SPAN = 2.4, dt = SPAN / ROWS, now = specNow(), K0 = Math.floor(now / dt), fr = now / dt - K0, N = NBAND, chart = P.name === 'chart';
  const yh = 1020, yb = VY1 - 30, bo = F && !skStill() ? +opt.sbounce / 0.6 : 0, tt = F ? F.tt : 0;
  ctx.save(); if (!chart) ctx.globalCompositeOperation = 'lighter';
  for (let k = ROWS; k >= -1; k--) { // far (old) -> near (new); k = -1: the live row
    const u = k < 0 ? 0 : (k + fr) / ROWS; if (u > 1 || !specAt(k < 0 ? now : (K0 - k) * dt)) continue;
    const z = (1 - u) ** 1.6, y = yh + (yb - yh) * z, hw = 560 + 1000 * z, fade = Math.min(1, (1 - u) / 0.15);
    const [jump, pop] = bo > 0 ? skBounce(tt - 0.3 * u) : [0, 0], lift = bo * jump * (10 + 34 * z), sw = 1 + 0.5 * bo * pop, br = 0.3 * bo * pop;
    for (let c = 0; c < 2; c++) { const sp = c ? spR : spL;
      for (let b = 0; b < N; b += 2) { const v = F ? wfLvl(Math.max(sp[b], sp[b + 1] || 0), b) : sp[b]; if (v < 0.04) continue;
        const x = W / 2 + (c ? 1 : -1) * (b + 1) / N * hw, r = (1.2 + 5 * v) * (0.4 + 0.6 * z) * sw, yy = y - v * 30 * z - lift * (0.55 + 0.45 * v);
        ctx.globalAlpha = Math.min(1, fade * ((0.25 + 0.75 * v) * (0.4 + 0.6 * z) + br * v)); ctx.fillStyle = skMix(P.spec, Math.min(1, v + 0.25 * br));
        if (v + 0.3 * br > 0.7 && z > 0.6) sk4(ctx, x, yy, r * 3, r * 1.4, ctx.fillStyle); else { ctx.beginPath(); ctx.arc(x, yy, r, 0, TAU); ctx.fill(); } } }
  }
  ctx.restore();
}
function skBounce(t) { // [jump, swell] at song time t: each kick of the last 0.6 s as a quick rise and a slower fall (peak 1 at 60 ms), by its
  // strength; the swell adds the snares and hats at half (song.kicks, song.hits)
  if (!song || !song.kicks) return [0, 0];
  const T0 = 0.06, pk = a => a <= 0 ? 0 : a / T0 * Math.exp(1 - a / T0), sum = (ev, w) => { let s = 0; if (ev) for (let j = Math.max(0, lowerBound(ev, t - 0.6)); j < ev.length && ev[j].t <= t; j++) s += w * ev[j].s * pk(t - ev[j].t); return s; };
  const kk = sum(song.kicks, 1); return [Math.min(1.2, kk), Math.min(1.2, kk + sum(song.hits, 0.5))];
}
function skWaves(P) {
  const ym = H / 2, len = 520, step = 8, chart = P.name === 'chart';
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [a, dir, c] of [[150, 1, 0], [W - 150, -1, 1]]) {
    const ch = F && !WE ? (c ? song.chR : song.chL) : null; ctx.beginPath(); ctx.moveTo(a, ym);
    for (let s = step; s <= len; s += step) {
      const u = s / len, env = Math.sin(Math.PI * u) ** 0.7;
      const v = ch ? scope(ch, F.tt - u * SCOPE, step * SCOPE / len) * 150 : (skStill() ? 0 : 30 * Math.sin(s / 26 - TAU * 0.5 * idleSec));
      ctx.lineTo(a + dir * s, ym + Math.max(-80, Math.min(80, v)) * env);
    }
    const g = ctx.createLinearGradient(a, 0, a + dir * len, 0); g.addColorStop(0, P.dim + '0)'); g.addColorStop(0.5, chart ? P.dim + '0.7)' : P.glow + '0.85)'); g.addColorStop(1, P.dim + '0)');
    ctx.strokeStyle = g; ctx.lineWidth = 2.4; ctx.stroke();
  }
  ctx.restore();
}
function skMeters(P) {
  const h = 520, top = H / 2 - h / 2, chart = P.name === 'chart';
  ctx.save(); ctx.textAlign = 'center'; ctx.lineCap = 'round';
  for (const [x, c, lab] of [[96, 0, 'L'], [W - 96, 1, 'R']]) {
    const lvl = Math.min(1, F ? dbF(at(c ? song.f.mR : song.f.mL, F.tt)) : 0.45);
    const hold = Math.min(1, F ? dbF(holdDb(c ? song.f.pR : song.f.pL, F.tt)) : lvl + 0.08), clip = F && F.tt >= song.clip0[c];
    ctx.strokeStyle = P.dim + (chart ? '0.45)' : '0.3)'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, top + h);
    for (let i = 0; i <= 20; i++) { const y = top + h * i / 20, l = i % 5 ? 6 : 14; ctx.moveTo(x - l, y); ctx.lineTo(x + l, y); } ctx.stroke();
    const g = ctx.createLinearGradient(0, top + h, 0, top); g.addColorStop(0, P.spec[0]); g.addColorStop(0.6, P.spec[1]); g.addColorStop(1, P.spec[2]);
    ctx.strokeStyle = g; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, top + h); ctx.lineTo(x, top + h - h * lvl); ctx.stroke();
    sk4(ctx, x, top + h - h * hold, 16, 7, P.gold);
    ctx.fillStyle = clip ? P.gold : P.dim + '0.4)'; ctx.beginPath(); ctx.arc(x, top - 34, clip ? 7 : 4, 0, TAU); ctx.fill();
    ctx.fillStyle = P.soft; ctx.font = skFont(24, 500); ctx.fillText(lab, x, top + h + 48);
  }
  ctx.restore();
}
function skScope() { // the vectorscope as a small star chart under the title: the last 40 ms as stars, mid up, side across
  const P = LOOK.on, cx = 260, cy = 420, R = 120, N = 420, gn = R * 0.6, chart = P.name === 'chart';
  ctx.save(); ctx.translate(cx, cy);
  ctx.strokeStyle = P.dim + (chart ? '0.45)' : '0.35)'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU);
  for (let i = 0; i < 72; i++) { const a = i * TAU / 72, l = i % 6 ? 5 : 11; ctx.moveTo(Math.cos(a) * R, Math.sin(a) * R); ctx.lineTo(Math.cos(a) * (R - l), Math.sin(a) * (R - l)); }
  ctx.stroke(); ctx.setLineDash([2, 9]); ctx.beginPath();
  for (const a of [0, Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4]) { const c = Math.cos(a) * (R - 14), s = Math.sin(a) * (R - 14); ctx.moveTo(-c, -s); ctx.lineTo(c, s); }
  ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = P.soft; ctx.font = skFont(20, 500); ctx.textAlign = 'center'; ctx.fillText('L', -R * 0.32, -R * 0.55); ctx.fillText('R', R * 0.32, -R * 0.55);
  ctx.beginPath(); ctx.arc(0, 0, R - 6, 0, TAU); ctx.clip();
  const dots = [new Path2D(), new Path2D()];
  for (let i = 0; i < N; i++) {
    let l, r;
    if (F && !WE) { const j = Math.floor((F.tt - 0.04 * (1 - i / N)) * song.sr); l = song.chL[j] || 0; r = song.chR[j] || 0; }
    else { const u = (skStill() ? 0 : idleSec) - 0.6 * (1 - i / N); l = 0.6 * Math.sin(TAU * 1.3 * u) * Math.cos(0.4 * u); r = 0.6 * Math.sin(TAU * 1.3 * u + 1.1) * Math.cos(0.4 * u); }
    const x = (r - l) * gn, y = -(l + r) * gn, d = dots[i < N * 0.7 ? 0 : 1]; d.moveTo(x + 2.2, y); d.arc(x, y, 2.2, 0, TAU);
  }
  ctx.globalAlpha = 0.5; ctx.fillStyle = chart ? P.ink : P.soft; ctx.fill(dots[0]); ctx.globalAlpha = 0.95; ctx.fillStyle = P.gold; ctx.fill(dots[1]);
  ctx.restore();
}

// ---------- wrapped round the look's own functions (74-look.js): the star look's, else as they were
lookOn = (prev => function () {
  if (WE || opt.look !== 'star') return prev();
  const on = light ? STAR.chart : STAR.night;
  if (on !== LOOK.on) { Object.assign(A, on.acc); LOOK.on = on; }
  T = on.theme; return on;
})(lookOn);
lookBack = (prev => function () { return skOn() ? skBack() : prev(); })(lookBack);
lookFront = (prev => function () { return skOn() ? skFront() : prev(); })(lookFront);
lookBursts = (prev => function () { return skOn() ? skMeteors() : prev(); })(lookBursts);
lookType = (prev => function () { return skOn() ? skType() : prev(); })(lookType);
if (typeof lookScope === 'function') lookScope = (prev => function () { return skOn() ? skScope() : prev(); })(lookScope);
lookFont = (prev => function (px, sc) { return skOn() ? skFont(px, 500, sc) : prev(px, sc); })(lookFont);
lookPanel = (prev => function () { // P > LOOK: the star look's own settings under the cute look's
  prev();
  if (!panelEl.innerHTML || !document.getElementById('o_lookset') || document.getElementById('o_starset')) return;
  const row = (lab, ctl, out = '') => `<label><span>${lab}</span>${ctl}<output id="v_${out}"></output></label>`;
  const rng2 = id => `<input type="range" id="o_${id}" min="0" max="1" step="0.05">`;
  document.getElementById('o_lookset').insertAdjacentHTML('afterend', `<div id="o_starset">` + row(tr('l_sspec'), `<select id="o_sspec">${['astrolabe', 'horizon', 'off'].map(k => `<option value="${k}">${tr('o_ss_' + k)}</option>`).join('')}</select>`)
    + row(tr('l_sstars'), rng2('sstars'), 'sstars') + row(tr('l_smeteor'), rng2('smeteor'), 'smeteor') + row(tr('l_sturn'), rng2('sturn'), 'sturn') + row(tr('l_smove'), rng2('smove'), 'smove') + row(tr('l_sbounce'), rng2('sbounce'), 'sbounce') + `<small>${tr('x_star')}</small></div>`);
  document.getElementById('o_sspec').addEventListener('change', e => { setOpt('sspec', e.target.value); e.target.blur(); });
  for (const k of ['sstars', 'smeteor', 'sturn', 'smove', 'sbounce']) document.getElementById('o_' + k).addEventListener('input', e => setOpt(k, e.target.value));
})(lookPanel);
lookSync = (prev => function () {
  prev();
  const $ = id => document.getElementById('o_' + id); if (!$('look') || !$('starset') || !$('lookset')) return;
  $('lookset').hidden = opt.look !== 'cute'; $('starset').hidden = opt.look !== 'star'; $('sspec').value = opt.sspec;
  for (const k of ['sstars', 'smeteor', 'sturn', 'smove', 'sbounce']) { if (document.activeElement !== $(k)) $(k).value = opt[k]; const o = document.getElementById('v_' + k); if (o) o.textContent = Math.round(opt[k] * 100) + '%'; }
})(lookSync);
if (!WE && window.lyraBridge && window.lyraBridge.look) { const prev = window.lyraBridge.look;
  window.lyraBridge.look = async function (a = {}) { // (the star look's palette and spectrum, and its settings beside the cute look's)
    const r = await prev.call(this, a);
    if (opt.look === 'star') { r.palette = light ? 'chart' : 'night'; r.spectrum = opt.sspec; }
    Object.assign(r.settings, { sspec: opt.sspec, sstars: opt.sstars, smeteor: opt.smeteor, sturn: opt.sturn, smove: opt.smove, sbounce: opt.sbounce }); return r;
  }; }
