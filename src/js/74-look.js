// ---------- the looks (Reverie, 2026-12-16): a look restyles the whole view. 'default' is the player as it always was (nothing in this
// part draws then, and the default frames stay the same); 'cute' is a soft, pastel one: a sky (a day sky with the light theme, a night sky
// with the dark one), the key visual (His own picture, or a drawn sky with no figure in it) moving gently with the beat and the sections,
// drifting clouds, bubbles, twinkling stars, a candy-coloured spectrum (capsules round a badge that moves with the music, or a row of rounded bars), a title card,
// beat dots and the lyrics in a rounded face. Settings: look default|cute; kvfit full|card (the key visual covers the view, or sits in a
// rounded card); cspec auto|ring|bars|both|off (auto: the ring with no picture of His own, the bars with one, so the bars keep clear of a face; both: the two together);
// cbadge moon|candy (what the badge holds: the crescent, or Lyra's logo 星星糖; either one rocks on the beat and hops on the kick);
// csparkle 0..1 (the stars and their bursts on the hits); cbubble 0..1 (how many bubbles); kvmove 0..1 (how far the key visual moves); cinst, cnotes
// 0 | 1 (music in the clouds: 75-look-notes.js). The key visual comes
// from, the first that gives one: the one chosen in P > LOOK (kept in this browser), ?kv=URL, or the bridge / MCP (lyra_look, from a file
// path). Everything moves from the song's time (a video export is frame-exact); with reduced motion it holds still. Not in the wallpaper ----------
const LOOK = { on: null, A0: { ...A }, kv: null, kvName: '', kvFrom: '', kvBlob: null, cache: {} };
const LOOKS = ['default', 'cute'];
const CUTE = {
  day: { name: 'day', theme: { bg: '#FFFFFF', fg: '#3B4A85', faint: 'rgba(59,74,133,', axis: '#DCEFFF' },
    acc: { violet: '#8C7CF0', violetL: '#B9ADFF', magenta: '#FF7FB6', cyan: '#4DB8F0' },
    sky: ['#8ED2FF', '#C6E9FF', '#FFE4F1'], glow: 'rgba(255,255,255,', blush: 'rgba(255,170,205,', cloud: '#FFFFFF', shade: '#D4EBFF',
    card: 'rgba(255,255,255,', frame: '#FFFFFF', ink2: '#7C89C4', candy: ['#5CC3F5', '#8FB8FF', '#B9A8FF', '#E3A2F2', '#FF8FC1'], star: '#FFFFFF', moon: '#FFF7E6',
    g3: { bars: ['#5CC3F5', '#8FB8FF', '#B9A8FF', '#E3A2F2', '#FF8FC1'], stars: ['#FFFFFF', '#FFFFFF', '#FF8FC1', '#B9A8FF', '#5CC3F5'], form: 'rings', cute: true,
      strings: ['#5CC3F5', '#B9A8FF', '#FF8FC1'], frame: '#FFFFFF', glint: '#FFFFFF', beads: ['#FF8FC1', '#5CC3F5', '#B9A8FF', '#FFB86B'] } }, // (g3: the 3D layer's colours and its spectrum's form, 80-gl3d.js, 83-gl3d-forms.js)
  night: { name: 'night', theme: { bg: '#2A2D6B', fg: '#FFF6FB', faint: 'rgba(255,246,251,', axis: '#3A3C86' },
    acc: { violet: '#B8A8FF', violetL: '#D7CCFF', magenta: '#FF9ECF', cyan: '#8FDCFF' },
    sky: ['#1E2462', '#4A4A9E', '#C98BC4'], glow: 'rgba(255,233,246,', blush: 'rgba(255,158,207,', cloud: '#ECE6FF', shade: '#A9A1E8',
    card: 'rgba(58,60,134,', frame: '#F4EFFF', ink2: '#CFC7FF', candy: ['#8FDCFF', '#A9C4FF', '#C6B6FF', '#EBB0F2', '#FFA6D2'], star: '#FFF6D8', moon: '#FFF4DC',
    g3: { bars: ['#8FDCFF', '#A9C4FF', '#C6B6FF', '#EBB0F2', '#FFA6D2'], stars: ['#FFF6D8', '#FFF6D8', '#FFA6D2', '#C6B6FF', '#8FDCFF'], form: 'rings', cute: true,
      strings: ['#8FDCFF', '#C6B6FF', '#FFA6D2'], frame: '#FFF6FB', glint: '#FFF6D8', beads: ['#FFA6D2', '#FFF6D8', '#8FDCFF', '#C6B6FF'] } } };
// the rounded faces: Japanese and Chinese rounded Gothics where the system has one (macOS: Hiragino Maru Gothic; Windows with Office: HG丸ｺﾞｼｯｸM-PRO;
// Chinese Windows: YouYuan), the free M PLUS Rounded 1c / Zen Maru Gothic / Varela Round / Nunito if installed, else the usual sans
const ROUND = '"M PLUS Rounded 1c", "Zen Maru Gothic", "Varela Round", Nunito, "Arial Rounded MT Bold", "Hiragino Maru Gothic ProN", "HG丸ｺﾞｼｯｸM-PRO", HGMaruGothicMPRO';
const ROUNDF = { '': ROUND + ', "Segoe UI", sans-serif', ja: ROUND + ', "Yu Gothic UI", Meiryo, "Hiragino Sans", sans-serif',
  'zh-Hans': ROUND + ', YouYuan, 幼圆, "Yuanti SC", "Microsoft YaHei UI", "PingFang SC", "Noto Sans CJK SC", sans-serif',
  'zh-Hant': ROUND + ', "Yuanti TC", YouYuan, "Microsoft JhengHei UI", "PingFang TC", "Noto Sans CJK TC", sans-serif',
  ko: ROUND + ', Jua, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif', th: ROUND + ', "Leelawadee UI", Tahoma, sans-serif' };
const LKT = {
  en: { s_look: 'look', l_look: 'look', o_lk_default: 'default', o_lk_cute: 'cute (pastel sky)', l_kvfit: 'key visual', o_kv_full: 'fills the view', o_kv_card: 'in a card',
    l_cspec: 'spectrum', o_cs_auto: 'auto', o_cs_ring: 'ring', o_cs_bars: 'bars', o_cs_both: 'ring and bars', o_cs_off: 'off', l_csparkle: 'stars', l_kvmove: 'movement', l_cbubble: 'bubbles', l_cbadge: 'badge', o_cb_moon: 'crescent moon', o_cb_candy: '星星糖 (Lyra\'s logo)',
    b_kv_pick: 'choose a key visual…', b_kv_clear: 'remove', kv_none: 'key visual: a drawn sky (choose your own illustration: PNG, JPEG, WebP)', kv_on: 'key visual: {name}',
    kv_bad: 'Could not read {name} as a picture.', x_look: 'The cute look follows the theme: light = day sky, dark = night sky (key T).' },
  'zh-Hans': { s_look: '外观', l_look: '外观', o_lk_default: '默认', o_lk_cute: '可爱（粉彩天空）', l_kvfit: '主视觉', o_kv_full: '铺满画面', o_kv_card: '放进卡片',
    l_cspec: '频谱', o_cs_auto: '自动', o_cs_ring: '环形', o_cs_bars: '柱状', o_cs_both: '环形加柱状', o_cs_off: '关', l_csparkle: '星星', l_kvmove: '动感', l_cbubble: '气泡', l_cbadge: '徽章', o_cb_moon: '月牙', o_cb_candy: '星星糖（Lyra 标志）',
    b_kv_pick: '选择主视觉…', b_kv_clear: '移除', kv_none: '主视觉：画出来的天空（可以换成你自己的插画：PNG、JPEG、WebP）', kv_on: '主视觉：{name}',
    kv_bad: '无法把 {name} 读成图片。', x_look: '可爱外观跟随主题：浅色 = 白天的天空，深色 = 夜空（T 键）。' },
  'zh-Hant': { s_look: '外觀', l_look: '外觀', o_lk_default: '預設', o_lk_cute: '可愛（粉彩天空）', l_kvfit: '主視覺', o_kv_full: '鋪滿畫面', o_kv_card: '放進卡片',
    l_cspec: '頻譜', o_cs_auto: '自動', o_cs_ring: '環形', o_cs_bars: '柱狀', o_cs_both: '環形加柱狀', o_cs_off: '關', l_csparkle: '星星', l_kvmove: '動感', l_cbubble: '氣泡', l_cbadge: '徽章', o_cb_moon: '月牙', o_cb_candy: '星星糖（Lyra 標誌）',
    b_kv_pick: '選擇主視覺…', b_kv_clear: '移除', kv_none: '主視覺：畫出來的天空（可以換成你自己的插畫：PNG、JPEG、WebP）', kv_on: '主視覺：{name}',
    kv_bad: '無法把 {name} 讀成圖片。', x_look: '可愛外觀跟隨主題：淺色 = 白天的天空，深色 = 夜空（T 鍵）。' },
  ja: { s_look: 'ルック', l_look: 'ルック', o_lk_default: 'デフォルト', o_lk_cute: 'キュート（パステルの空）', l_kvfit: 'キービジュアル', o_kv_full: '全面に', o_kv_card: 'カードに',
    l_cspec: 'スペクトラム', o_cs_auto: '自動', o_cs_ring: 'リング', o_cs_bars: 'バー', o_cs_off: 'オフ', l_csparkle: '星', l_kvmove: '動き', l_cbubble: '泡', l_cbadge: 'バッジ', o_cb_moon: '三日月', o_cb_candy: '星星糖（Lyra のロゴ）',
    b_kv_pick: 'キービジュアルを選ぶ…', b_kv_clear: '外す', kv_none: 'キービジュアル：描いた空（自分のイラストに替えられます：PNG・JPEG・WebP）', kv_on: 'キービジュアル：{name}',
    kv_bad: '{name} を画像として読めませんでした。', x_look: 'キュートはテーマに合わせて変わります：ライト = 昼の空、ダーク = 夜空（T キー）。' } };
for (const l in LKT) if (I18N[l]) Object.assign(I18N[l], LKT[l]);
// the settings a look leaves unused (render() draws the look's own picture in place of backdrop() .. disc('corner'), 53-effects-render-keys.js;
// the subject goes in the badge, 72-subject.js): greyed in the settings window under that look, a note after them. The default look uses them all.
// cute: the broken blocks, the particles, the corner marks, the idle breaking and the subject's own size, place and pulse; star: those and the beat
// clock, the loudness and the spectrum ring (its own type layer and spectrum). The 3D layer works in every look (80-gl3d.js)
const LKOFF = { cute: ['shatter', 'travel', 'frame', 'width', 'idle', 'particles', 'marks', 'dbline', 'subjsize', 'subjy', 'subjpulse'] };
const LKOFFT = { en: { x_lkoff_cute: 'Greyed: the cute look does not use these.', x_lkoff_star: 'Greyed: the star look does not use these.' },
  'zh-Hans': { x_lkoff_cute: '标灰的几项可爱外观用不到。', x_lkoff_star: '标灰的几项星空外观用不到。' },
  'zh-Hant': { x_lkoff_cute: '標灰的幾項可愛外觀用不到。', x_lkoff_star: '標灰的幾項星空外觀用不到。' },
  ja: { x_lkoff_cute: 'グレーの項目はキュートでは使いません。', x_lkoff_star: 'グレーの項目は星空では使いません。' } };
for (const l in LKOFFT) if (I18N[l]) Object.assign(I18N[l], LKOFFT[l]);
function lkGrey() { // (from lookSync, after the other sections' syncs): grey what the look does not use, one note after each run of greyed rows
  if (WE || !panelEl.querySelectorAll) return;
  const off = new Set(LKOFF[opt.look] || []), all = new Set(Object.values(LKOFF).flat()), note = tr('x_lkoff_' + opt.look), runs = [];
  for (const n of Array.from(panelEl.querySelectorAll('.lknote'))) n.remove();
  for (const k of all) {
    const el = document.getElementById('o_' + k); if (!el) continue; const lab = el.closest ? el.closest('label') : null, no = off.has(k);
    if (no) { el.disabled = true; el.dataset.lkoff = '1'; } else if (el.dataset.lkoff) { el.disabled = false; delete el.dataset.lkoff; } // (only what this greyed)
    if (!lab) continue; lab.classList.toggle('lkoff', no); if (no) { lab.title = note; lab.dataset.lkt = '1'; } else if (lab.dataset.lkt) { lab.removeAttribute('title'); delete lab.dataset.lkt; }
    if (no) { const b = lab.parentElement && lab.parentElement.classList.contains('chk') ? lab.parentElement : lab; if (!runs.includes(b)) runs.push(b); }
  }
  for (const b of runs) { if (runs.includes(b.nextElementSibling)) continue; const n = document.createElement('small'); n.className = 'lknote'; n.textContent = note; b.after(n); }
}

function lookOn() { // once a frame, from render(): the look in force sets the theme and the accents; null: the default look (the accents as they were)
  const on = !WE && opt.look === 'cute' ? (light ? CUTE.day : CUTE.night) : null;
  if (on !== LOOK.on) { Object.assign(A, on ? on.acc : LOOK.A0); LOOK.on = on; }
  if (on) T = on.theme;
  return on;
}
function lookFont(px, sc) { return LOOK.on ? `700 ${px}px ${ROUNDF[sc] || ROUNDF[LANG] || ROUNDF['']}` : ''; } // the lyrics' face in the look ('': the usual one)
const cuteFont = (px, w = 700) => `${w} ${px}px ${ROUNDF[LANG] || ROUNDF['']}`;
const lkTime = () => RMQ && RMQ.matches ? 0 : F ? F.tt : idleSec; // the look's clock: the song's time, or the idle clock; still with reduced motion
const lkKick = () => RMQ && RMQ.matches || !F ? 0 : Math.min(1, F.kick);
function lkMix(a, b, u) { // two #RRGGBB colours mixed (u from a to b)
  const p = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * u).toString(16).padStart(2, '0')).join('');
}
function lkCandy(P, u) { const c = P.candy, x = Math.max(0, Math.min(1, u)) * (c.length - 1), i = Math.min(c.length - 2, Math.floor(x)); return lkMix(c[i], c[i + 1], x - i); }
function lkCached(key, w, h, draw) { // a picture drawn once (per palette) and kept
  if (!LOOK.cache[key]) { const c = mk(w, h), g = c.getContext('2d'); draw(g); LOOK.cache[key] = c; }
  return LOOK.cache[key];
}
function lkStar(g, x, y, r, c, rot = 0) { // a four-point star, rounder than star4 (the sparkle)
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = c; g.beginPath(); g.moveTo(0, -r);
  for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + i * Math.PI / 2, b = a + Math.PI / 2; g.quadraticCurveTo(Math.cos(a + Math.PI / 4) * r * 0.16, Math.sin(a + Math.PI / 4) * r * 0.16, Math.cos(b) * r, Math.sin(b) * r); }
  g.closePath(); g.fill(); g.restore();
}
function lkPuff(g, x, y, w, h, col, shade, r) { // a puffy cloud: a row of round bumps on a flat base, its lower part shaded
  const n = Math.max(3, Math.round(w / h * 1.6)), bumps = [];
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, rr = h * (0.42 + 0.38 * Math.sin(Math.PI * u) + 0.12 * r()); bumps.push([x - w / 2 + u * w, y - rr * 0.35, rr]); }
  const shape = dy => { g.beginPath(); for (const [bx, by, rr] of bumps) { g.moveTo(bx + rr, by + dy); g.arc(bx, by + dy, rr, 0, TAU); }
    g.moveTo(x - w / 2, y + dy); g.rect(x - w / 2, y - h * 0.3 + dy, w, h * 0.3 + h * 0.18); };
  g.fillStyle = shade; shape(h * 0.12); g.fill();
  g.fillStyle = col; shape(0); g.fill();
}

// ---------- the drawn key visual: a sky with no figure in it (day: a soft sun, a faint rainbow, a sea of clouds; night: a moon, stars, lavender clouds)
function lkSun(g, x, y, r, halo) { // a soft pastel sun: a warm disc, rounded rays, a halo (the day's sky and the day's badge)
  if (halo) { const h = g.createRadialGradient(x, y, r * 0.5, x, y, r * 4.8); h.addColorStop(0, 'rgba(255,244,200,0.95)'); h.addColorStop(0.3, 'rgba(255,248,226,0.5)'); h.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = h; g.fillRect(x - r * 4.8, y - r * 4.8, r * 9.6, r * 9.6); }
  g.save(); g.lineCap = 'round'; g.lineWidth = r * 0.2; g.strokeStyle = 'rgba(255,210,120,0.62)';
  for (let i = 0; i < 12; i++) { const a = 0.13 + i * TAU / 12, r0 = r * 1.28, r1 = r * (i % 2 ? 1.6 : 1.82); g.beginPath(); g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); g.stroke(); }
  const f = g.createRadialGradient(x - r * 0.3, y - r * 0.32, r * 0.1, x, y, r); f.addColorStop(0, '#FFFCE8'); f.addColorStop(0.6, '#FFE7A0'); f.addColorStop(1, '#FFD27A');
  g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.lineWidth = Math.max(3, r * 0.07); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.stroke();
  g.restore();
}
function lkScene(P, part = 'sky') { // the drawn sky, in two pictures: the sky itself (sun or moon, rainbow, stars, small clouds up high) and the sea of clouds
  // at its foot (part 'sea', transparent above it), so that the 3D layer can go between them: in front of the sky, behind the sea
  if (part === 'sea') { lkScene(P); return LOOK.cache['sea-' + P.name]; }
  return lkCached('scene-' + P.name, W, H, g => {
    const r = rng(P.name === 'day' ? 2026 : 1216), day = P.name === 'day';
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, P.sky[0]); sky.addColorStop(0.55, P.sky[1]); sky.addColorStop(1, P.sky[2]);
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    if (!day) for (let i = 0; i < 420; i++) { // the stars, thicker along a band
      const band = i < 180, x = r() * W, y = band ? (x * 0.32 + 60 + (r() - 0.5) * 260) : r() * H * 0.72, a = 0.25 + 0.7 * r() * (1 - y / H);
      g.fillStyle = `rgba(255,250,235,${a.toFixed(3)})`; g.beginPath(); g.arc(x, y, 0.8 + 2.2 * r() * r(), 0, TAU); g.fill(); }
    if (day) for (const [i, c] of ['#FFB3D1', '#FFD2B3', '#FFF0B3', '#C8F2D2', '#B8E2FF', '#CBB8FF'].entries()) { // a faint rainbow
      g.strokeStyle = c; g.globalAlpha = 0.34; g.lineWidth = 30; g.beginPath(); g.arc(W * 0.5, H * 1.08, 1180 - i * 30, Math.PI * 1.06, Math.PI * 1.94); g.stroke(); }
    g.globalAlpha = 1;
    const mx = W * 0.76, my = H * 0.24;
    if (day) lkSun(g, mx, my, 108, true); // by day a soft sun with rounded rays
    else { const mr = 132; // by night the moon and its halo
      const halo = g.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 4.2); halo.addColorStop(0, P.glow + '0.42)'); halo.addColorStop(1, P.glow + '0)');
      g.fillStyle = halo; g.fillRect(0, 0, W, H);
      g.fillStyle = P.moon; g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.fill();
      g.globalAlpha = 0.1; g.fillStyle = '#C7B9F0'; // its soft seas
      for (const [dx, dy, rr] of [[-38, -22, 30], [30, 26, 22], [12, -48, 14], [-20, 44, 16]]) { g.beginPath(); g.arc(mx + dx, my + dy, rr, 0, TAU); g.fill(); }
      g.globalAlpha = 1; }
    for (let i = 0; i < 26; i++) lkStar(g, r() * W, r() * H * 0.6, 8 + 18 * r() * r(), day ? 'rgba(255,255,255,0.9)' : P.star, r() * 0.6);
    for (let i = 0; i < 7; i++) lkPuff(g, r() * W, 140 + r() * 520, 220 + 300 * r(), 70 + 50 * r(), P.cloud, P.shade, r); // small clouds up high
    const sea = mk(W, H), s = sea.getContext('2d'); LOOK.cache['sea-' + P.name] = sea; // the sea of clouds: solid, the far rows melted into the sky by their colours
    const skyAt = y => { const u = y / H; return u < 0.55 ? lkMix(P.sky[0], P.sky[1], u / 0.55) : lkMix(P.sky[1], P.sky[2], (u - 0.55) / 0.45); };
    const rows = [[1010, P.shade, 0.75], [1110, lkMix(P.shade, P.cloud, 0.5), 0.9], [1230, P.cloud, 1], [1350, P.cloud, 1]];
    for (const [y, c0, a] of rows) { const c = lkMix(skyAt(y), c0, a); for (let x = -200; x < W + 300; x += 260 + 140 * r()) lkPuff(s, x, y + 30 * r(), 360 + 260 * r(), 120 + 70 * r(), c, lkMix(c, lkMix(skyAt(y), P.shade, a), 0.6), r);
      s.fillStyle = c; s.fillRect(0, y + 40, W, H - y); }
  });
}
function lkClouds(P) { // three loose clouds to drift across the view
  return [0, 1, 2].map(k => lkCached(`cloud-${P.name}-${k}`, 760, 300, g => lkPuff(g, 380, 210, 560 - k * 90, 150 - k * 22, P.cloud, P.shade, rng(77 + k))));
}
function lkBadge(P) { // the badge in the middle of the ring: a pale disc with a white rim (what it holds is drawn on it each frame, lkBadgeLive)
  return lkCached('badge-' + P.name, 520, 520, g => {
    const c = 260, R = 214, day = P.name === 'day';
    const fill = g.createRadialGradient(c - 60, c - 70, 20, c, c, R); fill.addColorStop(0, day ? '#FFFFFF' : '#5B5BB0'); fill.addColorStop(1, day ? '#E3F2FF' : '#34367E');
    g.fillStyle = fill; g.beginPath(); g.arc(c, c, R, 0, TAU); g.fill();
    g.lineWidth = 10; g.strokeStyle = day ? '#FFFFFF' : '#ECE6FF'; g.stroke();
  });
}
function lkBadgeArt(P, kind) { // what the badge holds with no subject: the crescent moon (moon, as the look first had it) or 星星糖 (candy, Lyra's cute logo, 76-brand.js)
  const k = kind === 'candy' && typeof brandCandy === 'function' ? 'candy' : 'moon';
  return lkCached('badge-art-' + k + '-' + P.name, 400, 400, g => {
    const c = 200;
    if (k === 'candy') { const s = 316 / 256; g.save(); g.translate(c - 128 * s, c - 128 * s); g.scale(s, s); brandCandy(g, BRAND.candyPal[P.name] || BRAND.candyPal.day, { shadow: P.blush + '0.55)' }); g.restore(); return; }
    const m = mk(400, 400), h = m.getContext('2d'); // the crescent: a disc with an offset disc taken out of it
    h.fillStyle = P.moon; h.beginPath(); h.arc(c - 8, c + 4, 104, 0, TAU); h.fill();
    h.globalCompositeOperation = 'destination-out'; h.beginPath(); h.arc(c + 42, c - 30, 96, 0, TAU); h.fill();
    g.shadowColor = P.blush + '0.8)'; g.shadowBlur = 30; g.drawImage(m, 0, 0); g.shadowBlur = 0;
  });
}
function lkBeats(tt) { // the beat count now, with its fraction: on the song's beat grid, else the idle clock's tempo
  if (F && song && song.map) try { return (beatPos(F.tt - opt.offset / 1000, song.map) - song.map.first) / (4 / meter().d); } catch (e) { /* no grid yet */ }
  return tt * (opt.bpm === 'auto' ? IDLE_BPM : +opt.bpm || IDLE_BPM) / 60;
}
function lkBadgeGlow(P, kick) { // (lookFront, before the ring) a soft glow behind the badge that swells on the kick
  const r = 214 * (1.18 + 0.22 * kick), g = ctx.createRadialGradient(0, 0, 150, 0, 0, r);
  g.addColorStop(0, P.blush + (0.3 + 0.45 * kick).toFixed(3) + ')'); g.addColorStop(1, P.blush + '0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
}
function lkBadgeLive(P, tt, kick, still, band) { // (lookFront, at the ring's middle) the badge alive with the music (with lkBadgeGlow behind it): the disc
  // bouncing, its dotted ring turning a notch on each beat, what it holds rocking from side to side beat by beat (a cradle) and hopping on the kick,
  // and three little stars circling it, each growing with its part of the spectrum (low, middle, high) and flashing on the snares and hats
  const sp = lkSubjPic(), day = P.name === 'day', bt = still ? 0 : lkBeats(tt), hat = still ? 0 : Math.min(1, (F && F.hi) || 0);
  const ease = u => 1 - (1 - u) ** 3, notch = Math.floor(bt) + ease(bt - Math.floor(bt)), sw = still ? 0 : Math.sin(Math.PI * bt);
  const k = 1 + 0.07 * kick, bd = lkBadge(P);
  ctx.save(); ctx.scale(k, k); ctx.drawImage(bd, -bd.width / 2, -bd.height / 2);
  ctx.save(); ctx.rotate(notch * TAU / 32); ctx.setLineDash([2, 16]); ctx.lineCap = 'round'; ctx.lineWidth = 6 + 3 * band[1]; // the dotted ring: a notch a beat
  ctx.strokeStyle = day ? '#BFE3FF' : '#8F8AD9'; ctx.beginPath(); ctx.arc(0, 0, 188, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  const hop = 22 * kick, sq = 1 + 0.12 * kick; // the hop on the kick, a little stretch upward with it
  ctx.save(); ctx.translate(0, -hop); ctx.rotate((sp ? 0.09 : 0.2) * sw); ctx.scale(sq * 0.97 + 0.03, sq);
  if (sp) { const f = Math.min(300 / sp.width, 300 / sp.height); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; // the subject (the page's own picture, or His), in place of the crescent
    ctx.drawImage(subjInk(), -sp.width * f / 2, -sp.height * f / 2, sp.width * f, sp.height * f); }
  else { const a = lkBadgeArt(P, opt.cbadge); ctx.drawImage(a, -a.width / 2, -a.height / 2); }
  ctx.restore();
  const cols = [P.candy[4], P.candy[0], day ? '#FFD36E' : P.star]; // the three stars: low, middle and high
  const wide = sp || opt.cbadge === 'candy'; // (round a subject or the logo's tile: out by the rim)
  for (let i = 0; i < 3; i++) {
    const a = [0.6, -0.05, -1.62][i] + (still ? 0 : tt * 0.35 + 0.12 * notch), r = wide ? [190, 194, 186][i] : [118, 146, 128][i], v = band[i];
    const s = [30, 16, 12][i] * (0.75 + 0.9 * v + (i ? 0.55 * hat : 0.35 * kick));
    lkStar(ctx, Math.cos(a) * r, Math.sin(a) * r - (i ? 0 : hop * 0.5), s, hat > 0.5 && i ? '#FFFFFF' : cols[i], still ? 0 : notch * 0.25 + i);
  }
  ctx.restore();
}

const lkSubjPic = () => typeof SUBJ !== 'undefined' && SUBJ.pic && opt.subj !== 'off' ? SUBJ.pic : null; // the subject slot (72-subject.js), if it shows
function lookSubj() { return !!LOOK.on; } // (from subject(): in a look the subject goes in the badge, drawn by lookFront; subjsize and subjy are the default look's)

// ---------- the layers in the look (render(): lookBack in place of backdrop .. disc('corner'); logo(), bursts() and typeLayer() hand over to the rest)
function lkKV(P, tt, kick, between = () => {}) { // the key visual: His picture (full or in a card), else the drawn sky; it breathes over each section and pushes in at section starts
  const mv = +opt.kvmove, still = RMQ && RMQ.matches;
  let ph = 0; if (F && song && song.map && !still) try { const n = phrNow(tt); if (n) ph = n.sectionPhase || 0; } catch (e) { /* no phrases yet */ }
  const z = 1.06 + mv * (0.03 * (1 - Math.cos(TAU * ph)) / 2 + 0.6 * subjPush(tt) + 0.014 * kick);
  const sx = still ? 0 : Math.sin(tt * 0.21) * 16 * mv, sy = still ? 0 : Math.cos(tt * 0.17) * 9 * mv;
  const own = LOOK.kv, card = own && opt.kvfit === 'card';
  const cover = (pic, k, ox, oy) => { // cover-fit to the visible canvas, scaled by k round the middle
    const vw = VX1 - VX0, vh = VY1 - VY0, s = Math.max(vw / pic.width, vh / pic.height) * k, w = pic.width * s, h = pic.height * s;
    ctx.drawImage(pic, (VX0 + VX1) / 2 - w / 2 + ox, (VY0 + VY1) / 2 - h / 2 + oy, w, h);
  };
  const sk = [card ? 1.04 + (z - 1.06) * 0.4 : z, sx * (card ? 0.5 : 1), sy * (card ? 0.5 : 1)];
  if (!own || card) cover(lkScene(P), ...sk);
  between(() => { if (!own || card) cover(lkScene(P, 'sea'), ...sk); }); // (between: what goes between the sky and its sea of clouds, and the sea's turn)
  if (!own) return;
  if (!card) { cover(own, z, sx, sy); // a wash at the foot, so the lyrics read over any picture
    const wash = ctx.createLinearGradient(0, H * 0.66, 0, VY1); wash.addColorStop(0, P.card + '0)'); wash.addColorStop(1, P.card + '0.55)');
    ctx.fillStyle = wash; ctx.fillRect(VX0, H * 0.66, VX1 - VX0, VY1 - H * 0.66); return; }
  const maxW = 1240, maxH = 700, s = Math.min(maxW / own.width, maxH / own.height), w = own.width * s, h = own.height * s, rad = 40;
  ctx.save(); ctx.translate(W / 2 + sx * 0.4, H / 2 - 60 + sy * 0.4); ctx.rotate(still ? -0.012 : -0.012 + Math.sin(tt * 0.13) * 0.006 * mv);
  const b = 1 + (still ? 0 : 0.012 * mv * kick); ctx.scale(b, b);
  ctx.shadowColor = P.blush + '0.45)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 18;
  ctx.fillStyle = P.frame; ctx.beginPath(); ctx.roundRect(-w / 2 - 18, -h / 2 - 18, w + 36, h + 36, rad + 14); ctx.fill();
  ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.save(); ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, rad); ctx.clip();
  const k = z / 1.06 * 1.02; ctx.drawImage(own, -w * k / 2 + sx * 0.3, -h * k / 2 + sy * 0.3, w * k, h * k); ctx.restore();
  lkStar(ctx, w / 2 - 6, -h / 2 + 4, 34, P.candy[4], 0.2); lkStar(ctx, w / 2 + 30, -h / 2 + 50, 16, P.candy[0]); lkStar(ctx, -w / 2 + 10, h / 2 - 6, 24, P.candy[2], -0.2);
  ctx.restore();
}
function lkTwinkles(P, tt) { // stars across the view, each twinkling at its own pace, more on the hi-hats
  const amt = +opt.csparkle; if (amt <= 0) return;
  const r = rng(4242), hi = F && !(RMQ && RMQ.matches) ? Math.min(1, F.hi) : 0, n = Math.round(46 * amt);
  for (let i = 0; i < n; i++) {
    const x = VX0 + r() * (VX1 - VX0), y = VY0 + r() * (VY1 - VY0) * 0.82, sz = 7 + 16 * r() * r(), rate = 0.6 + 1.8 * r(), ph0 = TAU * r();
    const tw = 0.5 + 0.5 * Math.sin(tt * rate + ph0), a = Math.min(1, (0.15 + 0.75 * tw * tw + 0.5 * hi * r()) * (0.4 + 0.6 * amt));
    ctx.globalAlpha = a; lkStar(ctx, x, y, sz * (0.75 + 0.35 * tw), i % 5 === 0 ? P.candy[4] : i % 7 === 0 ? P.candy[0] : P.star, 0);
  }
  ctx.globalAlpha = 1;
}
function lkDrift(P, tt, part = 'all') { // clouds drifting across: far ones high up, slow and faint; near ones low and solid (with His picture full, only the near ones, at the foot)
  const cl = lkClouds(P), full = LOOK.kv && opt.kvfit !== 'card', span = VX1 - VX0 + 1100;
  const lay = (full ? [[1, 1320, 1.25, 14, 3]] : [[0.55, 260, 0.7, 6, 4], [1, 1250, 1.1, 11, 3]]).filter(l => part === 'all' || (part === 'far') === (l[1] < 700)); // (the near ones solid: nothing behind them shows through, a cover included)
  for (const [a, y, s, speed, n] of lay) for (let i = 0; i < n; i++) {
    const c = cl[(i + Math.round(y)) % 3], x = VX0 - 550 + ((i / n * span + tt * speed * (1 + 0.3 * (i % 2))) % span + span) % span;
    ctx.globalAlpha = a; ctx.drawImage(c, x - c.width * s / 2, y + (i % 2 ? 40 : -20) - c.height * s / 2 + Math.sin(tt * 0.4 + i) * 6, c.width * s, c.height * s);
  }
  ctx.globalAlpha = 1;
}
function lkBubbles(P, tt, kick) { // bubbles rising from the foot of the view, swaying; they swell a little on the kick
  const nb = Math.round(30 * +opt.cbubble); if (nb <= 0) return;
  const r = rng(808), span = VY1 - VY0 + 260;
  ctx.lineWidth = 3;
  for (let i = 0; i < nb; i++) {
    const rr = 10 + 30 * r() * r(), speed = 30 + 50 * r(), x0 = VX0 + r() * (VX1 - VX0), off = r() * span, sw = 20 + 40 * r(), ph = TAU * r();
    const y = VY1 + 130 - ((tt * speed + off) % span), x = x0 + Math.sin(tt * 0.7 + ph) * sw, k = 1 + 0.12 * kick * (i % 3 === 0 ? 1 : 0.4);
    const top = 1 - Math.max(0, Math.min(1, (VY0 + 260 - y) / 260)); // they fade near the top
    ctx.globalAlpha = 0.85 * top; ctx.strokeStyle = P.glow + '0.9)'; ctx.fillStyle = P.glow + '0.12)';
    ctx.beginPath(); ctx.arc(x, y, rr * k, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x - rr * 0.35 * k, y - rr * 0.35 * k, rr * 0.22 * k, 0, TAU); ctx.fillStyle = P.glow + '0.9)'; ctx.fill();
  }
  ctx.globalAlpha = 1;
}
// ---------- the audio parts in the look, each under the default look's own switch (P > show, P > extras): the waterfall (candy hills),
// the waves (a soft ribbon), the meters (candy tubes), the loudness (a pill), the beat (the beat dots), the ring's peaks (little stars)
// and the vectorscope (a bubble). All from the song's time, like the rest
const lkWf = new Float32Array(2 * 64 + 3), lkPkL = new Float32Array(64), lkPkR = new Float32Array(64);
function lkWaterfall(P) { wfFar(1010, () => lkWaterfallRows(P)); } // (wfFar, 10-layers.js: the far rows fade into the sky and the clouds)
function lkWaterfallRows(P) { // the spectrum of the last 2.4 s as rounded hills on the cloud sea: the live one at the front, older ones going back to the horizon (left channel left,
  // lows in the middle, as in the default look). Each row is solid from its ridge down to the foot of the view, widening as the rows come near, so it hides the rows
  // behind it and everything further back (the sky, the sun, the 3D layer, a cover): only each ridge's top shows, shaded at its foot, nothing through it
  const ROWS = 16, SPAN = 2.4, dt = SPAN / ROWS, now = specNow(), K0 = Math.floor(now / dt), fr = now / dt - K0, N = NBAND, M = 2 * N + 2;
  const yh = 1010, yb = VY1 + 40, lv = lkWf, c0 = P.candy[0], c2 = P.candy[2], c4 = P.candy[4];
  ctx.save(); ctx.lineJoin = 'round';
  for (let k = ROWS; k >= -1; k--) { // far (old) -> near (new); k = -1: the live row
    const u = k < 0 ? 0 : (k + fr) / ROWS; if (u > 1 || !specAt(k < 0 ? now : (K0 - k) * dt)) continue;
    const z = (1 - u) ** 1.6, y = yh + (yb - yh) * z, hw = wfHW(640 + 1000 * z, z), fade = Math.min(1, (1 - u) / 0.15), amp = (20 + 210 * z) * fade, x0 = W / 2 - hw; // (the farthest row rises from the horizon)
    for (let c = 0; c < 2; c++) { const sp = c ? spR : spL; let a = F ? wfLvl(sp[0], 0) : sp[0], q = a;
      for (let b = 0; b < N; b++) { const nx = b + 1 < N ? (F ? wfLvl(sp[b + 1], b + 1) : sp[b + 1]) : q; lv[c ? N + 2 + b : N - b] = (0.25 * a + 0.5 * q + 0.25 * nx) * Math.min(1, (N - b) / 5); a = q; q = nx; } }
    lv[0] = lv[M] = 0; lv[N + 1] = (lv[N] + lv[N + 2]) / 2;
    const p = new Path2D(); p.moveTo(x0, y); let px = x0, py = y;
    for (let i = 1; i <= M; i++) { const x = x0 + i / M * 2 * hw, yy = y - lv[i] * amp; p.quadraticCurveTo(px, py, (px + x) / 2, (py + yy) / 2); px = x; py = yy; }
    p.lineTo(px, py);
    const fog = 0.25 + 0.6 * (1 - z), g = ctx.createLinearGradient(x0, 0, x0 + 2 * hw, 0); // far hills melt into the clouds
    for (const [o, c] of [[0, c4], [0.25, c2], [0.5, c0], [0.75, c2], [1, c4]]) g.addColorStop(o, lkMix(lkMix(c, '#FFFFFF', 0.35), P.cloud, fog));
    const body = new Path2D(p), foot = VY1 + 80, hf = wfHW(640 + 1000 * (foot - yh) / (yb - yh), (foot - yh) / (yb - yh)); body.lineTo(W / 2 + hf, foot); body.lineTo(W / 2 - hf, foot); body.closePath(); // (down to the foot, its sides on the rows' own perspective)
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fill(body);
    const sh = ctx.createLinearGradient(0, y - amp, 0, y + 26 + 40 * z); sh.addColorStop(0, P.shade + '00'); sh.addColorStop(1, P.shade + 'B0'); ctx.fillStyle = sh; ctx.fill(body); // (each ridge shaded at its foot, so the rows read apart)
    ctx.globalAlpha = fade; ctx.strokeStyle = P.glow + (0.5 + 0.45 * z).toFixed(3) + ')'; ctx.lineWidth = 2 + 4 * z; ctx.stroke(p);
  }
  ctx.restore();
}
function lkWaves(P) { // the two channels' waveforms as a soft ribbon at mid-height, flowing in towards the ring (the newest sample at the outer edge)
  const ym = H / 2, len = 560, step = 8;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [a, dir, c] of [[260, 1, 0], [W - 260, -1, 1]]) {
    const ch = F && !WE ? (c ? song.chR : song.chL) : null, p = new Path2D(); let px = a, py = ym; p.moveTo(px, py);
    for (let s = step; s <= len; s += step) {
      const u = s / len, x = a + dir * s, env = Math.sin(Math.PI * u) ** 0.7;
      const v = ch ? scope(ch, F.tt - u * SCOPE, step * SCOPE / len) * 150 : 34 * Math.sin(s / 26 - TAU * 0.5 * idleSec) * (0.7 + 0.3 * Math.sin(s / 71));
      const yy = ym + Math.max(-90, Math.min(90, v)) * env; p.quadraticCurveTo(px, py, (px + x) / 2, (py + yy) / 2); px = x; py = yy;
    }
    p.lineTo(px, py);
    const g = ctx.createLinearGradient(a, 0, a + dir * len, 0); g.addColorStop(0, P.candy[4]); g.addColorStop(0.5, P.candy[2]); g.addColorStop(1, P.candy[0]);
    ctx.strokeStyle = P.glow + '0.45)'; ctx.lineWidth = 16; ctx.stroke(p);
    ctx.strokeStyle = g; ctx.lineWidth = 6; ctx.stroke(p);
  }
  ctx.restore();
}
function lkMeters(P) { // the stereo levels as two candy tubes at the edges: the channel's RMS fills from the foot, a star holds its true peak of the last 1.5 s; the cap turns pink once the channel has clipped
  const h = 520, w = 28, top = H / 2 - h / 2;
  ctx.save(); ctx.textAlign = 'center';
  for (const [x, c, lab] of [[150, 0, 'L'], [W - 178, 1, 'R']]) {
    const lvl = Math.min(1, F ? dbF(at(c ? song.f.mR : song.f.mL, F.tt)) : 0.45 + 0.2 * Math.sin(idleSec * 2.1 + c));
    const hold = Math.min(1, F ? dbF(holdDb(c ? song.f.pR : song.f.pL, F.tt)) : lvl + 0.08), clip = F && F.tt >= song.clip0[c];
    ctx.fillStyle = P.card + '0.6)'; ctx.strokeStyle = P.glow + '0.95)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(x - 7, top - 7, w + 14, h + 14, (w + 14) / 2); ctx.fill(); ctx.stroke();
    const g = ctx.createLinearGradient(0, top + h, 0, top); P.candy.forEach((cc, i) => g.addColorStop(i / (P.candy.length - 1), cc));
    const fh = Math.max(w, h * lvl); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, top + h - fh, w, fh, w / 2); ctx.fill();
    lkStar(ctx, x + w / 2, top + h - Math.max(w / 2, h * hold), 15, P.star);
    ctx.fillStyle = clip ? A.magenta : P.glow + '0.7)'; ctx.beginPath(); ctx.arc(x + w / 2, top - 40, 11, 0, TAU); ctx.fill();
    ctx.fillStyle = T.fg; ctx.font = cuteFont(28); ctx.fillText(lab, x + w / 2, top + h + 56);
  }
  ctx.restore();
}
function lkPeaks() { // the most of each band over the last 0.4 s (for the ring's little peak stars)
  lkPkL.fill(0); lkPkR.fill(0); const now = specNow();
  for (let k = 0; k <= 4; k++) if (specAt(now - k * 0.1)) for (let b = 0; b < NBAND; b++) { lkPkL[b] = Math.max(lkPkL[b], spL[b]); lkPkR[b] = Math.max(lkPkR[b], spR[b]); }
}
function lookScope() { // the vectorscope as a bubble under the title card (from scopeView()): the last 40 ms as dots, mid up, side across; with no song a slow Lissajous figure
  const P = LOOK.on, cx = 370, cy = 400, R = 118, N = 480, gn = R * 0.6;
  ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha = 1;
  ctx.fillStyle = P.card + '0.86)'; ctx.strokeStyle = P.glow + '0.95)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.setLineDash([1, 12]); ctx.lineCap = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = P.ink2; ctx.globalAlpha = 0.6; ctx.beginPath();
  for (const a of [0, Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4]) { const c = Math.cos(a) * (R - 16), s = Math.sin(a) * (R - 16); ctx.moveTo(-c, -s); ctx.lineTo(c, s); }
  ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  ctx.fillStyle = P.ink2; ctx.font = cuteFont(20); ctx.textAlign = 'center'; ctx.fillText('L', -R * 0.3, -R * 0.56); ctx.fillText('R', R * 0.3, -R * 0.56);
  ctx.beginPath(); ctx.arc(0, 0, R - 8, 0, TAU); ctx.clip();
  const dots = [new Path2D(), new Path2D()];
  for (let i = 0; i < N; i++) {
    let l, r;
    if (F && !WE) { const j = Math.floor((F.tt - 0.04 * (1 - i / N)) * song.sr); l = song.chL[j] || 0; r = song.chR[j] || 0; }
    else { const u = idleSec - 0.6 * (1 - i / N); l = 0.6 * Math.sin(TAU * 1.3 * u) * Math.cos(0.4 * u); r = 0.6 * Math.sin(TAU * 1.3 * u + 1.1 + 0.6 * Math.sin(0.23 * u)) * Math.cos(0.4 * u); }
    const x = (r - l) * gn, y = -(l + r) * gn, d = dots[i < N * 0.7 ? 0 : 1]; d.moveTo(x + 3, y); d.arc(x, y, 3, 0, TAU);
  }
  ctx.globalAlpha = 0.6; ctx.fillStyle = P.candy[0]; ctx.fill(dots[0]); ctx.globalAlpha = 0.95; ctx.fillStyle = P.candy[4]; ctx.fill(dots[1]);
  ctx.globalAlpha = 1; ctx.restore();
}

function lkDisc(P, where) { // the disc in the look (P > DISC, behind or dial): the picture as a solid round print in a white rim, never see-through,
  // so the sky, the clouds and the hills are either behind it or in front of it and never mixed into it. behind: large, in front of the sky and the
  // far clouds, behind the near clouds and the hills, under a pale veil so the ring, the badge and the lyrics read; dial: in the badge's place.
  // (corner: the default look's disc(), solid already.) Turning as in the default look (P > DISC > spin), a candy star on it to show the turn
  if (WE || opt.disc !== where) return; const pic = discPic(); if (!pic) return;
  const big = where === 'behind', r = big ? 560 : 200, label = opt.dstyle === 'label', day = P.name === 'day', k = 1 + (big ? 0.006 : 0.03) * lkKick();
  const circ = rr => { ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); };
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(k, k);
  ctx.shadowColor = P.blush + (big ? '0.4)' : '0.55)'); ctx.shadowBlur = big ? 90 : 40; ctx.shadowOffsetY = big ? 26 : 14; // the rim, lifted off the sky
  ctx.fillStyle = P.frame; circ(r + (big ? 18 : 12)); ctx.fill();
  ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.save(); circ(r); ctx.clip(); ctx.rotate(discAngle()); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  if (label) { // a record in the look's ink, the picture as its label
    ctx.fillStyle = day ? '#5C64A8' : '#25275C'; ctx.fillRect(-r, -r, 2 * r, 2 * r); ctx.lineWidth = Math.max(1, r / 220);
    for (let i = 0, rr = r * 0.47; rr < r * 0.97; i++, rr += r * 0.022) { ctx.strokeStyle = `rgba(255,255,255,${i % 3 ? 0.06 : 0.14})`; circ(rr); ctx.stroke(); }
    ctx.save(); circ(r * 0.42); ctx.clip(); ctx.drawImage(pic, -r * 0.42, -r * 0.42, r * 0.84, r * 0.84); ctx.restore();
  } else ctx.drawImage(pic, -r, -r, 2 * r, 2 * r);
  lkStar(ctx, 0, -r * 0.86, r * (big ? 0.045 : 0.075), P.candy[4]);
  ctx.restore();
  if (big) { ctx.fillStyle = P.card + '0.3)'; circ(r); ctx.fill(); } // the veil
  ctx.setLineDash([2, big ? 22 : 16]); ctx.lineCap = 'round'; ctx.lineWidth = big ? 7 : 6; ctx.strokeStyle = P.glow + '0.85)'; circ(r - (big ? 30 : 20)); ctx.stroke(); ctx.setLineDash([]);
  if (opt.dhole) { ctx.fillStyle = P.frame; circ(big ? 16 : 10); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = P.candy[2]; ctx.stroke(); } // (P > DISC: the spindle hole)
  ctx.restore();
}
function lookBack() {
  const P = LOOK.on, tt = lkTime(), kick = lkKick(), full = LOOK.kv && opt.kvfit !== 'card';
  // back to front: the sky (sun or moon, rainbow) and the far clouds, pale and high up; the clouds shaped as instruments (75-look-notes.js); the 3D layer ('back', 80-gl3d.js); the sea of clouds; a large disc;
  // the rising notes (75-look-notes.js); the near clouds; the 3D layer ('front'); the hills of the waterfall, solid down to the foot; the sparkles and the sound parts; the ring and the badge
  // (lookFront, from logo()). Each one hides what is behind it: only the far clouds are see-through, and nothing but the sky is behind them
  if (xp ? xp.clear : QCLEAR) { ctx.clearRect(VX0, VY0, VX1 - VX0, VY1 - VY0); lnBack(P, tt, 0); lkDrift(P, tt, 'far'); lnBack(P, tt, 1); g3Layer('back'); lkDisc(P, 'behind'); }
  else lkKV(P, tt, kick, sea => { lnBack(P, tt, 0); lkDrift(P, tt, 'far'); lnBack(P, tt, 1); if (!full) g3Layer('back'); sea(); if (!full) lkDisc(P, 'behind'); }); // (the large disc behind His picture in a card)
  if (full) { g3Layer('back'); lkDisc(P, 'behind'); } // (over His full picture, which would hide them)
  const g = ctx.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 900); // a soft light in the middle that breathes with the kick
  g.addColorStop(0, P.glow + (0.22 + 0.25 * kick).toFixed(3) + ')'); g.addColorStop(1, P.glow + '0)');
  ctx.fillStyle = g; ctx.fillRect(VX0, VY0, VX1 - VX0, VY1 - VY0);
  lnNear(P); lkDrift(P, tt, 'near'); g3Layer('front'); if (opt.waterfall) lkWaterfall(P); lkTwinkles(P, tt); lkBubbles(P, tt, kick); // (the 3D layer's 'front': over the clouds, under the sound parts)
  if (opt.waves) lkWaves(P); if (opt.meters) lkMeters(P); lkDisc(P, 'dial'); disc('corner');
}
const lkSpec = () => opt.cspec !== 'auto' ? opt.cspec : LOOK.kv ? 'bars' : 'ring'; // ('both': the ring and the bars together, Linn 2026-12-22: "频谱的柱状环形,如果同时显示,可以吗")
const lkRing = () => ['ring', 'both'].includes(lkSpec());
function lookFront() { // the spectrum in the look (from logo()): candy capsules round the badge, a row of rounded bars, or both
  const P = LOOK.on, mode = lkSpec(), kick = lkKick(), still = RMQ && RMQ.matches;
  if (mode === 'off') return;
  if (!specAt(specNow(), spectrumLeft, spectrumRight)) { spectrumLeft.fill(0); spectrumRight.fill(0); }
  const N = NBAND / 2, lvl = (b, i) => Math.sqrt(Math.min(1, Math.max(0, Math.max(b[2 * i], b[2 * i + 1])) * (1 + i / N)));
  const pks = !!opt.ring; if (pks) lkPeaks(); // (P > extras > ring: the held peaks, once a frame)
  ctx.save(); ctx.lineCap = 'round';
  if (mode === 'ring' || mode === 'both') { ctx.save();
    ctx.translate(W / 2, H / 2); const R0 = 236, LIM = 150, tt = lkTime(), badge = !(opt.disc === 'dial' && discPic());
    if (badge) lkBadgeGlow(P, still ? 0 : kick);
    for (const side of [-1, 1]) { const b = side < 0 ? spectrumLeft : spectrumRight;
      for (let i = 0; i < N; i++) {
        const a = Math.PI / 2 - side * (i + 0.5) * Math.PI / N, v = lvl(b, i), len = 10 + v * LIM + kick * 14, c = Math.cos(a), s = Math.sin(a);
        ctx.strokeStyle = lkCandy(P, i / (N - 1)); ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(c * R0, s * R0); ctx.lineTo(c * (R0 + len), s * (R0 + len)); ctx.stroke();
        if (v > 0.5) { ctx.fillStyle = P.glow + '0.95)'; ctx.beginPath(); ctx.arc(c * (R0 + len + 22), s * (R0 + len + 22), 4.5, 0, TAU); ctx.fill(); }
        if (pks) { const pv = lvl(side < 0 ? lkPkL : lkPkR, i), rp = R0 + 10 + Math.max(v, pv) * LIM + kick * 14 + 30; lkStar(ctx, c * rp, s * rp, 9, lkCandy(P, i / (N - 1))); } // (P > extras > ring: the held peaks)
      } }
    if (badge) { const band = [0, 0, 0]; // the low, middle and high thirds of the spectrum, for the badge's stars
      for (const b of [spectrumLeft, spectrumRight]) for (let i = 0; i < N; i++) band[Math.min(2, Math.floor(i * 3 / N))] += lvl(b, i) / (2 * N / 3);
      lkBadgeLive(P, tt, still ? 0 : kick, still, still ? [0, 0, 0] : band); }
    ctx.setLineDash([1, 22]); ctx.lineWidth = 7; ctx.strokeStyle = P.glow + (0.55 + 0.4 * kick).toFixed(3) + ')'; // a dotted orbit that turns
    ctx.save(); ctx.rotate(still ? 0 : tt * 0.12); ctx.beginPath(); ctx.arc(0, 0, R0 + LIM + 62, 0, TAU); ctx.stroke(); ctx.restore(); ctx.setLineDash([]);
    ctx.restore(); }
  if (mode === 'bars' || mode === 'both') { // bars: from the middle out (left channel left), at the foot of the view
    const base = VY1 - 40, step = 34, bw = 20, MAXH = 132;
    for (const side of [-1, 1]) { const b = side < 0 ? spectrumLeft : spectrumRight;
      for (let i = 0; i < N; i++) {
        const v = lvl(b, i), h = 14 + v * MAXH + kick * 10, x = W / 2 + side * (i + 0.5) * step - bw / 2;
        ctx.fillStyle = lkCandy(P, i / (N - 1)); ctx.globalAlpha = 0.92; ctx.beginPath(); ctx.roundRect(x, base - h, bw, h, bw / 2); ctx.fill();
        ctx.globalAlpha = 1; ctx.fillStyle = P.glow + '0.9)'; ctx.beginPath(); ctx.arc(x + bw / 2, base - h + bw / 2, 3.5, 0, TAU); ctx.fill();
        if (pks) { const pv = lvl(side < 0 ? lkPkL : lkPkR, i); lkStar(ctx, x + bw / 2, base - 14 - Math.max(v, pv) * MAXH - kick * 10 - 22, 9, lkCandy(P, i / (N - 1))); }
      } }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
function lookBursts() { // star bursts on the song's hits (from bursts()): seeded per hit, so scrubbing and exports draw the same
  const amt = +opt.csparkle; if (!F || WE || amt <= 0 || (RMQ && RMQ.matches)) return;
  const P = LOOK.on, LF = 1.1, ev = song.hits, ring = lkRing(), cols = [P.star, P.candy[4], P.candy[0], P.candy[2]];
  for (let j = Math.max(0, lowerBound(ev, F.tt - LF)); j < ev.length && ev[j].t <= F.tt; j++) {
    const e = ev[j], age = F.tt - e.t, r = rng(5150 + j * 13), n = Math.round((2 + 9 * e.s * e.g) * amt), grow = 1 - Math.exp(-5 * age);
    for (let k = 0; k < n; k++) {
      const a = TAU * r(), d = ring ? 470 + (60 + 220 * r()) * grow : 0, x = ring ? W / 2 + Math.cos(a) * d : VX0 + r() * (VX1 - VX0), y = ring ? H / 2 + Math.sin(a) * d : VY1 - 200 - (120 + 420 * r()) * grow;
      ctx.globalAlpha = (1 - age / LF) ** 1.5; lkStar(ctx, x, y, (10 + 18 * r()) * (0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, age / LF * 1.6))), cols[k % 4], a);
    }
  }
  ctx.globalAlpha = 1;
}
function lookType() { // the title card (top left) and the beat dots (top right), in place of the code strips (from typeLayer())
  const P = LOOK.on, kick = lkKick();
  if (NOW && NOW.title) {
    const ti = NOW.title, ar = NOW.artist || ''; ctx.font = cuteFont(32); const tw = Math.min(900, ctx.measureText(ti).width);
    ctx.font = cuteFont(24, 500); const aw = ar ? Math.min(500, ctx.measureText(ar).width) + 28 : 0, w = 96 + tw + aw + 40, x = 110, y = 92, h = 72;
    ctx.fillStyle = P.card + '0.82)'; ctx.strokeStyle = P.glow + '0.95)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = A.magenta; ctx.beginPath(); ctx.arc(x + 38, y + h / 2, 22 * (1 + 0.1 * kick), 0, TAU); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = cuteFont(26); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('♪', x + 38, y + h / 2 + 1);
    ctx.textAlign = 'left'; ctx.fillStyle = T.fg; ctx.font = cuteFont(32); ctx.fillText(lkClip(ti, 900), x + 76, y + h / 2 + 1);
    if (ar) { ctx.fillStyle = P.ink2; ctx.font = cuteFont(24, 500); ctx.fillText(lkClip(ar, 500), x + 76 + tw + 28, y + h / 2 + 2); }
    ctx.textBaseline = 'alphabetic';
  }
  let ly = 128; // (the loudness pill goes under the beat dots, or in their place)
  if (opt.bar && F && song && song.map && !WE) { ly = 216; // one dot a beat of the bar; the beat that sounds is the big pink one
    const m = meter(), n = m.n; let beat = 0; try { beat = barOf(F.tt)[1] - 1; } catch (e) { /* before the first beat */ }
    const x1 = W - 150, y = 128, gap = 44, bpm = `${Math.round(song.map.bpm)} BPM`; ctx.font = cuteFont(24, 700); const bw = ctx.measureText(bpm).width + 30;
    ctx.fillStyle = P.card + '0.82)'; ctx.strokeStyle = P.glow + '0.95)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(x1 - (n - 1) * gap - 40 - bw, y - 36, (n - 1) * gap + 80 + bw, 72, 36); ctx.fill(); ctx.stroke();
    ctx.fillStyle = T.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(bpm, x1 - (n - 1) * gap - 22 - bw, y + 1); ctx.textBaseline = 'alphabetic';
    for (let i = 0; i < n; i++) { const x = x1 - (n - 1 - i) * gap, on = i === beat;
      ctx.fillStyle = on ? A.magenta : P.glow + '0.95)'; ctx.beginPath(); ctx.arc(x, y, on ? 13 + 5 * kick : 9, 0, TAU); ctx.fill();
      if (!on) { ctx.strokeStyle = A.cyan; ctx.lineWidth = 3; ctx.stroke(); } }
  }
  if (opt.loud && F && !WE) { // the loudness: short-term and integrated LUFS (the default look's readout, kept short)
    const v = loudAt(F.tt), lu = x => x === undefined || isNaN(x) ? '--' : x < -70 ? '-∞' : x.toFixed(1), txt = `S ${lu(v && v.s)}  ·  I ${lu(v && v.i)} LUFS`;
    ctx.font = cuteFont(22, 700); const w = ctx.measureText(txt).width + 44, x = W - 110 - w;
    ctx.fillStyle = P.card + '0.82)'; ctx.strokeStyle = P.glow + '0.95)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(x, ly - 28, w, 56, 28); ctx.fill(); ctx.stroke();
    ctx.fillStyle = v && v.tp > 0 ? A.magenta : P.ink2; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x + 22, ly + 1); ctx.textBaseline = 'alphabetic';
  }
}
function lkClip(s, w) { if (ctx.measureText(s).width <= w) return s; let t = s; while (t.length > 1 && ctx.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }

// ---------- His key visual: chosen in the panel, by the bridge / MCP, or ?kv=URL; kept in this browser (IndexedDB 'keyvisual')
function lkUse(pic, name, from, blob = null) { LOOK.kv = pic; LOOK.kvName = name; LOOK.kvFrom = from; LOOK.kvBlob = blob; if (typeof panelSync === 'function' && panelEl.innerHTML) panelSync(); }
function lkFit(im) { const iw = im.naturalWidth || im.width || 1, ih = im.naturalHeight || im.height || 1, k = Math.min(1, 2560 / iw, 2560 / ih), c = mk(Math.max(1, Math.round(iw * k)), Math.max(1, Math.round(ih * k)));
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c; }
async function lookKV(blob, name, keep = true) {
  let im; try { im = await subjDecode(blob); } catch (e) { throw new Error(tr('kv_bad').replace('{name}', name)); }
  lkUse(lkFit(im), name, 'own', blob);
  if (keep && !WE) DB.set('keyvisual', { blob, name }).catch(() => {});
}
function lookKVClear() { if (!WE) DB.set('keyvisual', null).catch(() => {}); lkUse(null, '', ''); lkKVBuiltIn(); }
async function lkKVBuiltIn() { const u = !WE && q.get('kv'); if (!u) return; try { const im = await subjDecode(u); if (!LOOK.kv) lkUse(lkFit(im), u.split('/').pop().split('?')[0], 'url'); } catch (e) { /* unreadable */ } }
async function lkBoot() { if (WE) return;
  try { const k = await DB.get('keyvisual'); if (k && k.blob) { await lookKV(k.blob, k.name, false); return; } } catch (e) { /* none kept */ }
  await lkKVBuiltIn(); }

function lookPanel() { // P > LOOK: at the top of the panel
  if (!panelEl.innerHTML || document.getElementById('o_look')) return;
  const sel = (id, items) => `<select id="o_${id}">${items.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>`;
  const row = (lab, ctl, out = '') => `<label><span>${lab}</span>${ctl}<output id="v_${out}"></output></label>`;
  const rng2 = (id, a, b, st) => `<input type="range" id="o_${id}" min="${a}" max="${b}" step="${st}">`;
  panelEl.insertAdjacentHTML('afterbegin', `<h4>${tr('s_look')}</h4>` + row(tr('l_look'), sel('look', LOOKS.map(k => [k, tr('o_lk_' + k)])))
    + `<div id="o_lookset">` + row(tr('l_kvfit'), sel('kvfit', [['full', tr('o_kv_full')], ['card', tr('o_kv_card')]]))
    + row(tr('l_cspec'), sel('cspec', ['auto', 'ring', 'bars', 'both', 'off'].map(k => [k, tr('o_cs_' + k)]))) + row(tr('l_cbadge'), sel('cbadge', ['moon', 'candy'].map(k => [k, tr('o_cb_' + k)])))
    + row(tr('l_csparkle'), rng2('csparkle', 0, 1, 0.05), 'csparkle')
    + row(tr('l_cbubble'), rng2('cbubble', 0, 1, 0.05), 'cbubble') + row(tr('l_kvmove'), rng2('kvmove', 0, 1, 0.05), 'kvmove')
    + `<div class="chk">${PLOOKB.map(k => `<label><input type="checkbox" id="o_${k}"><span>${tr('c_' + k)}</span></label>`).join('')}</div>`
    + `<div class="chk"><button id="o_kvpick">${tr('b_kv_pick')}</button><button id="o_kvclear">${tr('b_kv_clear')}</button></div><small id="o_kvinfo"></small></div><small>${tr('x_look')}</small>`);
  const $ = id => document.getElementById('o_' + id);
  for (const k of ['look', 'kvfit', 'cspec', 'cbadge']) $(k).addEventListener('change', e => { setOpt(k, e.target.value); e.target.blur(); });
  for (const k of ['csparkle', 'cbubble', 'kvmove']) $(k).addEventListener('input', e => setOpt(k, e.target.value));
  for (const k of PLOOKB) $(k).addEventListener('change', e => { setOpt(k, e.target.checked ? 1 : 0); e.target.blur(); });
  $('kvpick').addEventListener('click', e => { e.target.blur(); pickFiles('image').then(async es => { if (!es.length) return;
    try { await lookKV(es[0].file, es[0].file.name); } catch (er) { note(() => [tr('s_look'), er.message]); } }); });
  $('kvclear').addEventListener('click', e => { e.target.blur(); lookKVClear(); });
}
function lookSync() {
  const $ = id => document.getElementById('o_' + id); if (!$('look')) return;
  const out = (id, s) => { const o = document.getElementById('v_' + id); if (o) o.textContent = s; };
  for (const k of ['look', 'kvfit', 'cspec', 'cbadge']) $(k).value = opt[k];
  for (const k of PLOOKB) $(k).checked = !!+opt[k];
  for (const k of ['csparkle', 'cbubble', 'kvmove']) { if (document.activeElement !== $(k)) $(k).value = opt[k]; out(k, Math.round(opt[k] * 100) + '%'); }
  $('lookset').hidden = opt.look === 'default';
  $('kvclear').disabled = LOOK.kvFrom !== 'own';
  $('kvinfo').textContent = LOOK.kv ? tr('kv_on').replace('{name}', LOOK.kvName) : tr('kv_none');
  lkGrey();
}
if (!WE) Object.assign(window.lyraBridge, {
  // the look: { look } switches it; { base64, name, type } sets His key visual (kept in this browser); { clear: true } removes it; {} reads it
  async look(a = {}) {
    if (a.look !== undefined) { if (!LOOKS.includes(String(a.look).toLowerCase())) throw new Error(`look should be one of ${LOOKS.join(', ')}`); setOpt('look', a.look); }
    if (a.clear) lookKVClear();
    else if (a.base64) { const b = Uint8Array.from(atob(a.base64), ch => ch.charCodeAt(0)); await lookKV(new Blob([b], { type: a.type || 'image/png' }), a.name || 'key visual'); }
    return { look: opt.look, looks: LOOKS, palette: opt.look === 'cute' ? (light ? 'day' : 'night') : null, keyVisual: LOOK.kv ? { name: LOOK.kvName, from: LOOK.kvFrom, width: LOOK.kv.width, height: LOOK.kv.height } : null,
      spectrum: opt.look === 'cute' ? lkSpec() : null, settings: { kvfit: opt.kvfit, cspec: opt.cspec, cbadge: opt.cbadge, csparkle: opt.csparkle, cbubble: opt.cbubble, kvmove: opt.kvmove, cinst: opt.cinst, cnotes: opt.cnotes } };
  } });
lkBoot();
