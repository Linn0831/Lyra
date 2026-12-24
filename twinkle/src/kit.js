// Twinkle, the pieces the picture is made of: colours, soft lights, baubles, firs, houses, a wreath, a sleigh, snow crystals, and the words written in
// lights. Each is drawn by code, once, and kept as a picture. Nothing here knows of the song or the page.
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, smooth = u => { u = clamp(u); return u * u * (3 - 2 * u); };
const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, u) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], u)).toString(16).padStart(2, '0')).join(''); };
const rgba = (c, a) => `rgba(${hex(c).join(',')},${a})`;
const C = {
  sky: ['#1B2059', '#45469A', '#C98BC4'], cloud: '#ECE6FF', shade: '#A9A1E8', moon: '#FFF4DC', star: '#FFF6D8', ink: '#2A2D6B', white: '#FFFFFF',
  leaf: ['#2F6F86', '#3F8F95', '#5DB3A4', '#93D9BC'], leafDark: '#27507A',   // the tree: teal in the shade, mint where the moon falls on it
  bulbs: ['#FFE9B0', '#FF8FB0', '#8FE8C8', '#9ED2FF', '#FFC46B'],            // warm white, berry, mint, ice, gold
  glows: ['#FFC45E', '#FF5F92', '#3FD9A0', '#5AAEFF', '#FF9A3D'],            // the light they throw
  berry: '#F0607F', gold: '#FFCE73', mint: '#8FE0C0', ice: '#8FDCFF', lilac: '#C6B6FF', pink: '#FFA6D2',
};
let mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const cache = new Map();
function pic(key, w, h, s, draw) { // a picture drawn once at s pixels a unit, its middle at 0,0
  let c = cache.get(key); if (!c) { c = mk(w * s, h * s); const g = c.getContext('2d'); g.scale(s, s); g.translate(w / 2, h / 2); draw(g); c.uw = w; c.uh = h; cache.set(key, c); }
  return c;
}
const put = (g, c, x, y, k = 1, a = 1, rot = 0) => { // draw such a picture at x, y
  if (a <= 0.003) return; g.globalAlpha = Math.min(1, a);
  if (rot) { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(c, -c.uw * k / 2, -c.uh * k / 2, c.uw * k, c.uh * k); g.restore(); }
  else g.drawImage(c, x - c.uw * k / 2, y - c.uh * k / 2, c.uw * k, c.uh * k);
  g.globalAlpha = 1;
};
const glow = col => pic('glow' + col, 64, 64, 2, g => { const f = g.createRadialGradient(0, 0, 0, 0, 0, 32); // a soft light (drawn with 'lighter')
  f.addColorStop(0, rgba(col, 1)); f.addColorStop(0.16, rgba(col, 0.62)); f.addColorStop(0.42, rgba(col, 0.17)); f.addColorStop(1, rgba(col, 0)); g.fillStyle = f; g.fillRect(-32, -32, 64, 64); });
const haze = col => pic('haze' + col, 256, 256, 1, g => { const f = g.createRadialGradient(0, 0, 0, 0, 0, 128); // a wide, even one
  f.addColorStop(0, rgba(col, 1)); f.addColorStop(0.35, rgba(col, 0.5)); f.addColorStop(0.7, rgba(col, 0.12)); f.addColorStop(1, rgba(col, 0)); g.fillStyle = f; g.fillRect(-128, -128, 256, 256); });
function star4(g, x, y, r, c, rot = 0, a = 1) { // the look's four-point star
  if (a <= 0.01) return; g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); g.fillStyle = c; g.beginPath(); g.moveTo(0, -r);
  for (let i = 0; i < 4; i++) { const k = -Math.PI / 2 + i * Math.PI / 2, b = k + Math.PI / 2, q = k + Math.PI / 4; g.quadraticCurveTo(Math.cos(q) * r * 0.15, Math.sin(q) * r * 0.15, Math.cos(b) * r, Math.sin(b) * r); }
  g.fill(); g.restore();
}
function jelly(g, r, c, kind, face) { // a glass ball: the body, its shade below, a band or drops of sugar, two lights, a cap
  const dark = mix(c, '#6A4FB8', 0.42), light = mix(c, C.white, 0.62);
  g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip();
  const f = g.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.08); f.addColorStop(0, light); f.addColorStop(0.45, c); f.addColorStop(1, dark); g.fillStyle = f; g.fillRect(-r, -r, 2 * r, 2 * r);
  if (kind === 'band') { g.fillStyle = 'rgba(255,250,240,0.92)'; g.beginPath(); g.moveTo(-r, -r * 0.12); g.quadraticCurveTo(0, r * 0.2, r, -r * 0.12); g.lineTo(r, r * 0.3); g.quadraticCurveTo(0, r * 0.62, -r, r * 0.3); g.fill();
    g.fillStyle = rgba(dark, 0.28); g.beginPath(); g.moveTo(r, -r * 0.12); g.quadraticCurveTo(r * 0.7, r * 0.05, r * 0.5, r * 0.08); g.lineTo(r * 0.42, r * 0.52); g.quadraticCurveTo(r * 0.8, r * 0.44, r, r * 0.3); g.fill(); }
  if (kind === 'dots') { g.fillStyle = 'rgba(255,250,240,0.8)'; for (const [x, y, q] of [[-0.5, 0.1, 0.1], [0, 0.32, 0.12], [0.5, 0.12, 0.1], [-0.26, 0.66, 0.09], [0.32, 0.64, 0.09], [0.1, -0.12, 0.09], [0.74, -0.2, 0.07]]) { g.beginPath(); g.arc(x * r, y * r, q * r, 0, TAU); g.fill(); } }
  if (kind === 'swirl') { g.strokeStyle = 'rgba(255,250,240,0.75)'; g.lineWidth = r * 0.13; g.lineCap = 'round'; for (const o of [-0.55, 0, 0.55]) { g.beginPath(); g.moveTo(-r * 1.1, r * (o + 0.3)); g.bezierCurveTo(-r * 0.4, r * (o - 0.15), r * 0.3, r * (o + 0.55), r * 1.1, r * (o + 0.05)); g.stroke(); } }
  g.fillStyle = rgba(dark, 0.34); g.beginPath(); g.arc(0, 0, r * 1.02, 0, TAU); g.arc(-r * 0.2, -r * 0.24, r * 1.02, 0, TAU, true); g.fill(); // the shaded side
  g.restore();
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(-r * 0.42, -r * 0.46, r * 0.2, r * 0.12, -0.75, 0, TAU); g.fill(); g.beginPath(); g.arc(-r * 0.66, -r * 0.14, r * 0.055, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = r * 0.05; g.beginPath(); g.arc(0, 0, r * 0.9, 0.35, 1.25); g.stroke();
  if (face) { const y = r * 0.18, e = r * 0.27; g.fillStyle = '#43305F'; g.strokeStyle = '#43305F'; g.lineWidth = r * 0.055; g.lineCap = 'round';
    if (face === 'sleep') for (const s of [-1, 1]) { g.beginPath(); g.arc(s * e, y - r * 0.03, r * 0.085, 0.15, Math.PI - 0.15); g.stroke(); }
    else for (const s of [-1, 1]) { g.beginPath(); g.arc(s * e, y, r * 0.075, 0, TAU); g.fill(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(s * e - r * 0.02, y - r * 0.03, r * 0.026, 0, TAU); g.fill(); g.fillStyle = '#43305F'; }
    g.beginPath(); g.arc(0, y + r * 0.05, r * 0.075, 0.25, Math.PI - 0.25); g.stroke(); g.fillStyle = 'rgba(255,110,150,0.55)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * r * 0.45, y + r * 0.12, r * 0.09, r * 0.055, 0, 0, TAU); g.fill(); } }
  const cap = g.createLinearGradient(-r * 0.2, 0, r * 0.2, 0); cap.addColorStop(0, '#FFE9B8'); cap.addColorStop(0.5, C.gold); cap.addColorStop(1, '#D99A55');
  g.fillStyle = cap; g.beginPath(); g.roundRect(-r * 0.2, -r * 1.16, r * 0.4, r * 0.23, r * 0.05); g.fill(); g.strokeStyle = C.gold; g.lineWidth = r * 0.055; g.beginPath(); g.arc(0, -r * 1.24, r * 0.1, 0, TAU); g.stroke();
}
const BALLS = [['#FF9CBC', 'band', 'smile'], ['#8CCBFF', 'dots', null], ['#FFD07A', 'swirl', null], ['#F27A93', 'dots', 'sleep'], ['#9BE3C6', 'band', null], ['#C3AEFF', 'swirl', 'smile'], ['#FF9CBC', 'swirl', null], ['#8CCBFF', 'band', 'sleep']];
const ballPic = i => pic('ball' + i, 2.4, 2.8, 110, g => { g.translate(0, 0.12); jelly(g, 1, ...BALLS[i % BALLS.length]); }); // (radius 1)
function bow(g, s, c) { const d = mix(c, '#5A3A9C', 0.35);
  for (const k of [-1, 1]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(k * s * 0.3, -s * 0.85, k * s * 1.25, -s * 0.75, k * s * 1.05, -s * 0.1); g.bezierCurveTo(k * s * 0.95, s * 0.35, k * s * 0.35, s * 0.25, 0, 0); g.fill();
    g.fillStyle = d; g.beginPath(); g.ellipse(k * s * 0.62, -s * 0.2, s * 0.2, s * 0.1, k * -0.35, 0, TAU); g.fill();
    g.fillStyle = c; g.beginPath(); g.moveTo(k * s * 0.05, s * 0.05); g.quadraticCurveTo(k * s * 0.35, s * 0.5, k * s * 0.55, s * 0.95); g.lineTo(k * s * 0.78, s * 0.7); g.quadraticCurveTo(k * s * 0.5, s * 0.3, k * s * 0.18, 0); g.fill(); }
  g.fillStyle = mix(c, C.white, 0.25); g.beginPath(); g.ellipse(0, 0, s * 0.22, s * 0.2, 0, 0, TAU); g.fill(); }
const giftPic = (i, w, h, c, rb) => pic('gift' + i, w + 40, h + 60, 2.4, g => { // a present: a lid, a side in shade, a ribbon, a bow, a little snow
  g.translate(0, 24); const d = mix(c, '#5A4AB0', 0.34), lid = h * 0.24;
  g.fillStyle = c; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 5); g.fill(); g.save(); g.clip(); g.fillStyle = rgba(d, 0.75); g.beginPath(); g.moveTo(w * 0.16, -h); g.lineTo(w, -h); g.lineTo(w, h); g.lineTo(w * 0.3, h); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.35)'; if (i % 2) for (let k = 0; k < 16; k++) { g.beginPath(); g.arc(-w / 2 + (k * 37 % 100) / 100 * w, -h / 2 + (k * 61 % 100) / 100 * h, 2.6, 0, TAU); g.fill(); } else for (let k = -4; k < 6; k++) { g.save(); g.translate(k * w * 0.2, 0); g.rotate(0.5); g.fillRect(0, -h, w * 0.05, h * 2); g.restore(); }
  g.fillStyle = rb; g.fillRect(-w * 0.09, -h / 2, w * 0.18, h); g.restore();
  g.fillStyle = mix(c, C.white, 0.22); g.beginPath(); g.roundRect(-w / 2 - 4, -h / 2 - 2, w + 8, lid, 5); g.fill(); g.fillStyle = rgba(d, 0.5); g.beginPath(); g.roundRect(w * 0.18, -h / 2 - 2, w * 0.32 + 4, lid, 5); g.fill();
  g.fillStyle = mix(rb, C.white, 0.2); g.fillRect(-w * 0.09, -h / 2 - 2, w * 0.18, lid); g.translate(0, -h / 2 - 4); bow(g, Math.min(w, 60) * 0.3, rb);
});
const housePic = pic.bind(null, 'house', 190, 180, 2.2, g => { g.translate(0, 26);   // a small house with its windows lit
  g.fillStyle = '#7A5FB4'; g.beginPath(); g.roundRect(34, -84, 22, 44, 3); g.fill(); g.fillStyle = C.white; g.beginPath(); g.roundRect(30, -92, 30, 12, 6); g.fill();
  g.fillStyle = '#F3B6C9'; g.beginPath(); g.roundRect(-58, -26, 116, 78, 4); g.fill(); g.fillStyle = 'rgba(122,95,190,0.42)'; g.fillRect(20, -26, 38, 78); g.fillRect(-58, -26, 116, 10);
  g.fillStyle = '#8A6CC2'; g.beginPath(); g.moveTo(-76, -20); g.lineTo(0, -82); g.lineTo(76, -20); g.closePath(); g.fill();
  g.fillStyle = '#F7F2FF'; g.beginPath(); g.moveTo(-84, -18); g.quadraticCurveTo(-52, -52, 0, -92); g.quadraticCurveTo(52, -52, 84, -18); g.arc(70, -18, 14, 0, Math.PI); g.arc(43, -22, 14, 0, Math.PI); g.arc(16, -26, 13, 0.2, Math.PI); g.arc(-10, -26, 13, 0, Math.PI); g.arc(-38, -22, 15, 0, Math.PI); g.arc(-68, -18, 15, 0, Math.PI); g.fill();
  g.fillStyle = 'rgba(169,161,232,0.5)'; g.beginPath(); g.moveTo(0, -92); g.quadraticCurveTo(52, -52, 84, -18); g.arc(70, -18, 14, 0, Math.PI); g.arc(43, -22, 14, 0, Math.PI); g.quadraticCurveTo(24, -58, 0, -92); g.fill();
  for (const x of [-36, 30]) { g.fillStyle = '#FFE7A6'; g.beginPath(); g.roundRect(x - 14, -4, 28, 28, 6); g.fill(); g.strokeStyle = '#FFF8EC'; g.lineWidth = 4; g.stroke(); g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, -4); g.lineTo(x, 24); g.moveTo(x - 14, 10); g.lineTo(x + 14, 10); g.stroke(); }
  g.fillStyle = '#A9507F'; g.beginPath(); g.moveTo(-12, 52); g.lineTo(-12, 22); g.arc(-3, 22, 9, Math.PI, TAU); g.lineTo(6, 52); g.fill(); g.fillStyle = C.gold; g.beginPath(); g.arc(2, 36, 1.8, 0, TAU); g.fill(); });
function tiers(g, n, half, top, foot, cols, snow, k = 1) { // a fir as a pile of scalloped skirts, the lowest first; snow lies on each
  const H = foot - top;
  for (let i = n - 1; i >= 0; i--) {
    const u0 = Math.max(0, (i - 0.55) / n), u1 = (i + 1) / n, y0 = top + H * u0, y1 = top + H * u1, w0 = half(u0) * 0.42, w1 = half(u1), m = Math.max(3, Math.round(3 + i * (k === 1 ? 1.15 : 0.7))) | (k === 1 ? 1 : 0), sc = w1 * 2 / m;
    const skirt = (dy, grow = 0) => { g.beginPath(); g.moveTo(-w0, y0); g.quadraticCurveTo(-w1 * 0.62, lerp(y0, y1, 0.62), -w1 - grow, y1 - sc * 0.22 + dy);
      for (let j = 0; j < m; j++) { const x = -w1 + sc * (j + 0.5), edge = Math.abs(x / w1); g.arc(x, y1 - sc * (0.2 + 0.24 * edge * edge) + dy, sc * 0.54 + grow * 0.4, Math.PI * (0.98 - 0.1 * edge), Math.PI * 0.02 + 0.1 * edge, true); }
      g.quadraticCurveTo(w1 * 0.62, lerp(y0, y1, 0.62), w0, y0); if (i === 0) g.quadraticCurveTo(0, y0 - 16 * k, -w0, y0); g.closePath(); };
    if (i < n - 1) { g.fillStyle = 'rgba(30,38,104,0.34)'; skirt(sc * 0.30); g.fill(); } // its shadow on the skirt below
    const f = g.createLinearGradient(-w1, y0, w1 * 0.7, y1); f.addColorStop(0, cols[3]); f.addColorStop(0.34, cols[2]); f.addColorStop(0.7, cols[1]); f.addColorStop(1, cols[0]); if (snow) { g.fillStyle = '#C4BCF2'; skirt(sc * 0.05); g.fill(); g.fillStyle = '#F6F2FF'; skirt(0); g.fill(); g.save(); skirt(0); g.clip(); g.fillStyle = f; skirt(-sc * 0.15); g.fill(); g.restore(); } else { g.fillStyle = f; skirt(0); g.fill(); }
    g.save(); skirt(snow ? -sc * 0.15 : 0); g.clip(); // the darker hem, and the snow on the shoulders
    g.fillStyle = rgba(cols[0], 0.32); for (let j = 0; j < m; j++) { const x = -w1 + sc * (j + 0.5); g.beginPath(); g.arc(x + sc * 0.1, y1 + sc * 0.42, sc * 0.6, 0, TAU); g.fill(); }
    g.restore();
  }
}
const FIRS = [['#2F6F86', '#3F8F95', '#5DB3A4', '#93D9BC'], ['#5A5BB2', '#7674CC', '#9A94E2', '#C9C2FA'], ['#A65C9C', '#CE7FB2', '#EFA3C8', '#FFCFE2']];
const firPic = k => pic('fir' + k, 170, 210, 2, g => { g.fillStyle = '#6B4C93'; g.fillRect(-8, 70, 16, 34); tiers(g, 4, u => 72 * (0.10 + 0.90 * u), -92, 82, FIRS[k], true, 0.4); });
const BUSH = [C.leaf[0], C.leaf[1], C.leaf[2], C.leaf[3]];
const wreathPic = pic.bind(null, 'wreath', 3.2, 3.2, 230, g => { // the wreath round the moon's window (the window's radius is 1)
  const r = rng(5150), N = 26; for (const [rad, sz, c, dx] of [[1.135, 0.175, 1, 0.012], [1.13, 0.155, 2, -0.006], [1.115, 0.105, 3, -0.03]]) for (let i = 0; i < N; i++) { const a = (i + (c % 2) * 0.5) / N * TAU, q = sz * (0.85 + 0.3 * r());
    if (c === 3 && Math.sin(a) > 0.35) continue; g.fillStyle = BUSH[c]; g.beginPath(); g.arc(Math.cos(a) * rad + dx, Math.sin(a) * rad + dx, q, 0, TAU); g.fill(); }
  for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (i - 5) * 0.21, q = 0.075 * (1.2 - Math.abs(i - 5) * 0.09); g.fillStyle = '#F4F0FF'; g.beginPath(); g.ellipse(Math.cos(a) * 1.2, Math.sin(a) * 1.2, q * 1.5, q, a + Math.PI / 2, 0, TAU); g.fill(); }
  for (const [a, c] of [[0.35, 0], [0.75, 1], [2.4, 0], [2.85, 1], [3.6, 0], [5.8, 1]]) for (let j = 0; j < 3; j++) { const x = Math.cos(a) * 1.13 + Math.cos(j * 2.1) * 0.06, y = Math.sin(a) * 1.13 + Math.sin(j * 2.1) * 0.06; g.fillStyle = c ? C.gold : C.berry; g.beginPath(); g.arc(x, y, 0.052, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(x - 0.016, y - 0.018, 0.014, 0, TAU); g.fill(); }
  g.translate(0, 1.15); bow(g, 0.27, C.berry); });
const flakePic = k => pic('flake' + k, 40, 40, 2, g => { g.strokeStyle = '#FFFFFF'; g.lineCap = 'round'; g.lineWidth = 2.4; // a snow crystal
  for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -16); for (const [y, l] of k ? [[-7, 5], [-12, 4]] : [[-10, 6]]) { g.moveTo(-l * 0.8, y - l * 0.7); g.lineTo(0, y); g.lineTo(l * 0.8, y - l * 0.7); } g.stroke(); g.restore(); } });
const sleighPic = pic.bind(null, 'sleigh', 330, 210, 2, g => { // a sleigh full of presents, nobody in it
  g.save(); g.translate(20, 6); g.scale(0.8, 0.8);
  for (const [x, y, w, h, c, rb, a] of [[-46, -44, 56, 54, C.mint, '#FFF3FA', -0.12], [44, -38, 60, 46, '#8EC5FF', C.gold, 0.12], [2, -64, 62, 58, C.pink, C.berry, 0.04]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 5); g.fill(); g.fillStyle = 'rgba(90,74,176,0.25)'; g.fillRect(w * 0.18, -h / 2, w * 0.32, h); g.fillStyle = rb; g.fillRect(-w * 0.09, -h / 2, w * 0.18, h); g.translate(0, -h / 2); bow(g, 15, rb); g.restore(); }
  g.restore();
  const f = g.createLinearGradient(0, -40, 0, 50); f.addColorStop(0, '#FF8FA8'); f.addColorStop(1, '#D24A78'); g.fillStyle = f;
  g.beginPath(); g.moveTo(-96, -58); g.bezierCurveTo(-116, -60, -116, -30, -98, -28); g.bezierCurveTo(-92, 10, -78, 44, -40, 46); g.lineTo(72, 46); g.bezierCurveTo(112, 44, 122, 6, 108, -20); g.bezierCurveTo(98, -34, 82, -20, 92, -8); g.bezierCurveTo(88, 8, 60, 2, 40, 0); g.bezierCurveTo(-10, -4, -60, -2, -80, -36); g.bezierCurveTo(-82, -50, -86, -58, -96, -58); g.fill();
  g.strokeStyle = C.gold; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-80, -34); g.bezierCurveTo(-60, 0, -10, -2, 40, 2); g.bezierCurveTo(60, 4, 88, 10, 94, -8); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(-104, 72); g.lineTo(96, 72); g.bezierCurveTo(140, 72, 146, 34, 122, 30); g.stroke(); g.lineWidth = 4.5; for (const x of [-52, 8, 62]) { g.beginPath(); g.moveTo(x, 46); g.lineTo(x + 4, 72); g.stroke(); }
  g.fillStyle = '#FFF3D6'; star4(g, -8, 24, 13, '#FFF3D6'); });
const GLYPH = {
  T: [132, 'M2,-172 C26,-196 54,-176 88,-180 C118,-184 136,-196 158,-206', 'M88,-180 C84,-124 82,-66 70,-24 C62,4 36,10 20,-8'], w: [152, 'M0,-94 C-6,-58 -8,-2 18,-2 C44,-2 50,-46 50,-74 C50,-40 54,-2 80,-2 C110,-2 118,-58 108,-96'],
  i: [64, 'M0,-92 C-4,-58 -8,-2 16,-2 C28,-2 36,-10 42,-20'], n: [108, 'M0,-92 C0,-62 -2,-30 -4,-2', 'M-2,-46 C6,-80 28,-98 46,-94 C68,-88 60,-44 60,-24 C60,-4 70,0 84,-10'],
  k: [110, 'M6,-198 C4,-132 2,-62 0,-2', 'M58,-94 C44,-70 24,-56 4,-48 C28,-44 40,-4 64,-2 C76,-1 84,-8 90,-16'], l: [74, 'M0,-58 C28,-104 46,-196 26,-200 C4,-204 0,-122 0,-62 C0,-18 8,0 28,-4 C38,-6 46,-14 52,-26'], e: [88, 'M0,-50 C26,-50 56,-60 54,-80 C52,-102 22,-104 8,-80 C-12,-46 -4,-2 34,-2 C56,-2 72,-14 82,-28'],
  M: [218, 'M8,-6 C22,-60 34,-130 46,-186', 'M46,-186 C58,-130 74,-84 96,-50 C116,-86 138,-140 154,-188', 'M154,-188 C160,-120 164,-60 172,-24 C176,-4 188,0 200,-12'], r: [80, 'M4,-92 C6,-60 4,-30 2,-2', 'M4,-50 C12,-80 34,-100 60,-90'],
  y: [92, 'M2,-94 C-2,-60 0,-22 28,-20 C52,-18 62,-56 64,-92', 'M64,-92 C64,-40 62,10 46,42 C32,68 4,62 4,40 C4,20 40,2 82,-22'], C: [158, 'M136,-152 C122,-198 72,-204 40,-160 C6,-112 8,-40 46,-12 C78,8 118,-8 142,-40'],
  h: [108, 'M8,-198 C6,-132 4,-62 2,-2', 'M4,-46 C12,-80 34,-98 52,-94 C74,-88 66,-44 66,-24 C66,-4 76,0 90,-10'], s: [82, 'M58,-80 C42,-102 8,-96 12,-72 C16,-50 60,-52 58,-24 C56,2 14,4 0,-18'], t: [78, 'M32,-166 C28,-110 22,-50 28,-20 C32,0 50,0 64,-14', 'M2,-104 C22,-108 42,-108 62,-112'],
  m: [154, 'M4,-92 C4,-60 2,-30 0,-2', 'M2,-46 C10,-80 28,-98 42,-94 C60,-88 54,-44 54,-4', 'M54,-46 C62,-80 82,-98 98,-94 C118,-88 112,-44 112,-24 C112,-4 122,0 136,-10'], a: [118, 'M66,-80 C48,-104 12,-96 4,-56 C-4,-16 18,2 38,-6 C56,-14 66,-44 68,-84', 'M70,-90 C66,-56 62,-6 82,-2 C92,0 100,-10 106,-18'],
};
const words = new Map();
function lettered(text) { // its strokes as points, its bulbs, the stars over its i's, its width
  if (words.has(text)) return words.get(text); const L = [], stars = []; let ox = 0;
  for (const ch of text) { const [w, ...ds] = GLYPH[ch]; if (ch === 'i') stars.push([ox + 5, -142]); for (const d of ds) { const n = d.match(/-?\d+(\.\d+)?/g).map(Number), p = []; let x = n[0], y = n[1];
      for (let i = 2; i < n.length; i += 6) { const [a, b, c, e, f, h] = n.slice(i, i + 6); for (let j = i > 2 ? 1 : 0; j <= 24; j++) { const u = j / 24, v = 1 - u; p.push([ox + v * v * v * x + 3 * v * v * u * a + 3 * v * u * u * c + u * u * u * f, v * v * v * y + 3 * v * v * u * b + 3 * v * u * u * e + u * u * u * h]); } x = f; y = h; }
      const dots = []; let len = 0; for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const m = Math.max(2, Math.round(len / 27)); let want = 0, s = 0, q = 0;
      for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); while (q <= m && want <= s + l + 1e-6) { const u = l ? (want - s) / l : 0; dots.push([lerp(p[i - 1][0], p[i][0], u), lerp(p[i - 1][1], p[i][1], u)]); q++; want = q * len / m; } s += l; }
      L.push({ p, dots }); } ox += w; }
  const o = { L, stars, w: ox - 10, n: L.reduce((q, s) => q + s.dots.length, 0) }; words.set(text, o); return o;
}
const trace = (g, L) => { g.beginPath(); for (const s of L) s.p.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); };
function word(g, text, x, y, k, on, t, still, paper) { // from x, y (the left end of the baseline), k pixels a unit; on 0..1: how far its lights have come on; paper: written in icing on a card instead
  if (on <= 0) return; const { L, stars, n: N } = lettered(text); let n = 0; g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = 'round'; g.lineJoin = 'round';
  if (paper) { g.save(); g.translate(0, 7); g.lineWidth = 25; g.strokeStyle = 'rgba(150,92,150,0.28)'; trace(g, L); g.stroke(); g.restore(); g.lineWidth = 23; g.strokeStyle = '#D9486F'; trace(g, L); g.stroke(); g.lineWidth = 15; g.strokeStyle = '#F0708D'; trace(g, L); g.stroke();
    for (const s of L) for (const [a, b] of s.dots) { const tw = still ? 0.8 : 0.6 + 0.4 * Math.sin(t * 2.4 + n * 1.9); g.fillStyle = mix('#FFC9D6', ['#FFFFFF', '#FFF3C4', '#D9FFF0', '#DDF0FF', '#FFE3C0'][n % 5], tw); g.beginPath(); g.arc(a, b, 4.6, 0, TAU); g.fill(); n++; }
    for (const [a, b] of stars) star4(g, a, b, 25, '#F2B04E', 0.12); g.restore(); return; }
  const lit = clamp(on * 1.15); const ow = lettered(text).w, dusk = pic('dusk' + text, ow + 200, 460, 0.8, q => { q.translate(-ow / 2, 70); q.lineCap = q.lineJoin = 'round'; for (let w = 104; w >= 26; w -= 3) { q.lineWidth = w; q.strokeStyle = 'rgba(40,36,104,0.055)'; trace(q, L); q.stroke(); } }); put(g, dusk, ow / 2, -70, 1, lit); g.globalCompositeOperation = 'lighter'; // (a dusk of their own, to be read over a white cloud)
  for (const [w, a, c] of [[58, 0.022, C.pink], [48, 0.026, C.pink], [39, 0.032, C.pink], [31, 0.042, '#FFB08A'], [24, 0.055, '#FFC08A'], [18, 0.085, '#FFC98A']]) { g.lineWidth = w; g.strokeStyle = rgba(c, a * lit); trace(g, L); g.stroke(); }
  g.globalCompositeOperation = 'source-over'; g.lineWidth = 12; g.strokeStyle = rgba('#FFF3DA', clamp(0.95 * lit)); trace(g, L); g.stroke(); g.lineWidth = 5; g.strokeStyle = rgba('#FFC46B', 0.55 * lit); trace(g, L); g.stroke(); g.globalCompositeOperation = 'lighter';
  for (const s of L) for (const [a, b] of s.dots) { const up = smooth((on * 1.3 - n / N) / 0.25), tw = still ? 0.8 : 0.62 + 0.38 * Math.sin(t * 2.1 + n * 1.9); put(g, glow(C.glows[n % 5]), a, b, 0.92 * (0.8 + 0.3 * tw), up * (0.45 + 0.45 * tw)); n++; }
  g.globalCompositeOperation = 'source-over'; n = 0;
  for (const s of L) for (const [a, b] of s.dots) { g.globalAlpha = smooth((on * 1.3 - n / N) / 0.25); g.fillStyle = mix(C.bulbs[n % 5], C.white, 0.45); g.beginPath(); g.arc(a, b, 5.4, 0, TAU); g.fill(); n++; } g.globalAlpha = 1;
  const tw = still ? 0.6 : 0.5 + 0.5 * Math.sin(t * 1.7); for (const [a, b] of stars) { g.globalCompositeOperation = 'lighter'; put(g, glow(C.star), a, b, 2.6, lit * (0.5 + 0.4 * tw)); g.globalCompositeOperation = 'source-over'; star4(g, a, b, 25 + 5 * tw, C.white, 0.12, lit); }
  g.restore();
}
function title(g, W, H, on, t, still, greet = 0) { // the words of the start and the end, beside the tree (or over it on a phone); greet: Merry Christmas in their place
  const wide = W / H > 1.15; if (greet) { const a = lettered('Merry').w, b = lettered('Christmas').w, k = wide ? Math.min(W * 0.345, H * 0.62) / b : Math.min(W * 0.82 / b, H * 0.16 / 330), x0 = wide ? W * 0.075 : (W - b * k) / 2; word(g, 'Merry', x0 + (wide ? 0 : (b - a) * k / 2), wide ? H * 0.315 : H * 0.175, k, on, t, still); word(g, 'Christmas', x0, wide ? H * 0.315 + 250 * k : H * 0.175 + 225 * k, k, on * 1.2 - 0.2, t, still); return; }
  const w = lettered('Twinkle').w, k = wide ? Math.min(W * 0.36, H * 0.63) / w : Math.min(W * 0.80 / w, H * 0.15 / 206); word(g, 'Twinkle', wide ? W * 0.075 : (W - w * k) / 2, wide ? H * 0.47 : H * 0.25, k, on, t, still);
}
function card(g, w, h, t, still) { // the greeting that pops up on the first visit: a paper card under snow, a bow on top, small lights round it
  const r = 34, x0 = 14, y0 = 46, x1 = w - 14, y1 = h - 16; g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(24,20,74,0.30)'; g.beginPath(); g.roundRect(x0 + 4, y0 + 12, x1 - x0 - 8, y1 - y0, r); g.fill();
  const f = g.createLinearGradient(0, y0, 0, y1); f.addColorStop(0, '#FFFDF6'); f.addColorStop(1, '#FFEAF1'); g.fillStyle = f; g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, r); g.fill(); g.lineWidth = 3; g.strokeStyle = '#FFC3D3'; g.setLineDash([2, 10]); g.lineCap = 'round'; g.beginPath(); g.roundRect(x0 + 13, y0 + 13, x1 - x0 - 26, y1 - y0 - 26, r - 11); g.stroke(); g.setLineDash([]);
  g.save(); g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, r); g.clip(); for (const [dy, c] of [[6, '#CFC6F6'], [0, '#FFFFFF']]) { g.fillStyle = c; g.beginPath(); const n = 7, s = (x1 - x0) / n; for (let i = 0; i < n; i++) g.arc(x0 + s * (i + 0.5), y0 - 2 + dy, s * (0.56 + 0.1 * ((i * 5) % 3) / 2), 0, TAU); g.fill(); } g.restore();
  const b = lettered('Christmas').w, a = lettered('Merry').w, k = (x1 - x0 - 62) / b; word(g, 'Merry', w / 2 - a * k / 2, y0 + 206 * k + 74, k, 1, t, still, true); word(g, 'Christmas', w / 2 - b * k / 2, y0 + 206 * k + 74 + 244 * k, k, 1, t, still, true);
  g.save(); g.translate(w / 2, y0 + 4); bow(g, 34, C.berry); g.restore();
  put(g, giftPic(0, 74, 62, C.pink, '#FFF3D6'), x0 + 48, y1 - 32, 0.66, 1, -0.06); put(g, giftPic(5, 66, 84, C.mint, '#FFF3FA'), x1 - 46, y1 - 38, 0.62, 1, 0.06);
  const P = 2 * (x1 - x0 + y1 - y0), m = 26; for (let i = 0; i < m; i++) { let d = (i + 0.5) / m * P, x, y; if (d < x1 - x0) { continue; } else if ((d -= x1 - x0) < y1 - y0) { x = x1; y = y0 + d; } else if ((d -= y1 - y0) < x1 - x0) { x = x1 - d; y = y1; } else { x = x0; y = y1 - (d - (x1 - x0)); }
    const cx = clamp(x, x0 + r, x1 - r), cy = clamp(y, y0 + r, y1 - r), L = Math.hypot(x - cx, y - cy); if (L > r) { x = cx + (x - cx) * r / L; y = cy + (y - cy) * r / L; } const on = still ? 0.8 : 0.45 + 0.55 * Math.max(0, Math.sin(t * 2.4 + i * 2.1)); g.globalCompositeOperation = 'lighter'; put(g, glow(C.glows[i % 5]), x, y, 0.62, on * 0.9); g.globalCompositeOperation = 'source-over'; g.fillStyle = mix(C.glows[i % 5], C.white, 0.35 * on + 0.15); g.beginPath(); g.arc(x, y, 5.2, 0, TAU); g.fill(); }
}
function burst(g, b, x, y, k) { // a firework in the shape of a snow crystal
  const e = 1 - (1 - b.u) ** 3, a = (1 - b.u) ** 1.4 * smooth((b.u - 0.05) / 0.12), R = b.r * k * e; g.globalCompositeOperation = 'lighter'; g.globalCompositeOperation = 'source-over'; star4(g, x, y, 46 * k * smooth(b.u / 0.05) * (1 - b.u) ** 3, C.white, b.u * 2, 1 - b.u); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) { const q = i * TAU / 6 + b.rot, c = Math.cos(q), s = Math.sin(q); for (let j = 1; j <= 7; j++) { const f = j / 7, px = x + c * R * f, py = y + s * R * f + 26 * k * b.u * b.u; put(g, glow(j % 2 ? C.star : b.c), px, py, k * (0.95 - 0.3 * f) * (0.3 + 0.7 * e), a); if (j === 4 || j === 6) for (const o of [-1, 1]) for (let m = 1; m < 4; m++) { const w = q + o * 0.95, l = R * 0.09 * m * (j === 4 ? 1.25 : 0.85); put(g, glow(b.c), px + Math.cos(w) * l, py + Math.sin(w) * l, k * 0.55 * (0.3 + 0.7 * e), a); } } }
  g.globalCompositeOperation = 'source-over';
}
const KIT = { rng, mk, burst }; // (names the player's own parts use too: sky.js asks for ours by this)
