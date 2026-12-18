// The demo page's night sky: the constellation Lyra (the lyre) drawn from the real positions of its brightest stars, simplified,
// with strings across its parallelogram that a visitor can pluck, inside a slowly turning astrolabe ring, over the Milky Way,
// nebulae, a faint star-chart grid and the odd meteor. Also draws the page's fixed starry backdrop and the demo song's cover.
// LyraSky.mount(canvas, { text }) -> { setText(t), stop() }   LyraSky.backdrop(canvas) -> { stop() }
// LyraSky.cover(size, base) -> Promise<Uint8Array> (PNG): the demo song's cover, with Lyra's logo from base (brand/star-lyre/)
// LyraSky.STARS, LyraSky.LINES, LyraSky.STRINGS, LyraSky.layout(w, h): plain data and geometry (no DOM), also read by the tests.
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  // right ascension and declination in degrees (J2000, rounded), visual magnitude
  const STARS = [
    { id: 'alpha', greek: 'α', ra: 279.235, dec: 38.784, mag: 0.03 }, // Vega
    { id: 'epsilon', greek: 'ε', ra: 281.08, dec: 39.67, mag: 4.7 }, // the Double Double
    { id: 'zeta', greek: 'ζ', ra: 281.193, dec: 37.605, mag: 4.3 },
    { id: 'delta', greek: 'δ', ra: 283.626, dec: 36.899, mag: 4.3 },
    { id: 'gamma', greek: 'γ', ra: 284.736, dec: 32.69, mag: 3.25 }, // Sulafat
    { id: 'beta', greek: 'β', ra: 282.52, dec: 33.363, mag: 3.5 }, // Sheliak
  ];
  const LINES = [['alpha', 'epsilon'], ['alpha', 'zeta'], ['epsilon', 'zeta'], ['zeta', 'delta'], ['delta', 'gamma'], ['gamma', 'beta'], ['beta', 'zeta']];
  // the lyre's strings run the long way across the parallelogram ζ δ γ β: from the edge ζ-δ to the edge β-γ. The outer two are
  // the constellation's own lines. Notes: D major pentatonic, D4 to D5 (MIDI)
  const STRINGS = [62, 64, 66, 69, 71, 74].map((m, i, a) => ({ m, t: i / (a.length - 1) }));
  const RA0 = 282, DEC0 = 36.2, COS0 = Math.cos(DEC0 * Math.PI / 180);
  const SKY = STARS.map(s => ({ ...s, x: -(s.ra - RA0) * COS0, y: -(s.dec - DEC0) })); // east to the left, north up, in degrees
  const byId = Object.fromEntries(SKY.map(s => [s.id, s]));
  const box = (() => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const s of SKY) { x0 = Math.min(x0, s.x); y0 = Math.min(y0, s.y); x1 = Math.max(x1, s.x); y1 = Math.max(y1, s.y); } return { x0, y0, x1, y1 }; })();
  const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

  // where the constellation goes in a w x h picture: the right part when wide, the upper part when narrow, or (cover) the middle
  function layout(w, h, mode) {
    const r = mode === 'cover' ? { x: w * 0.2, y: h * 0.16, w: w * 0.6, h: h * 0.6 }
      : w >= 900 ? { x: w * 0.55, y: h * 0.1, w: w * 0.38, h: h * 0.8 } : { x: w * 0.1, y: h * 0.09, w: w * 0.8, h: h * 0.33 };
    const s = Math.min(r.w / (box.x1 - box.x0), r.h / (box.y1 - box.y0));
    const ox = r.x + (r.w - (box.x1 - box.x0) * s) / 2 - box.x0 * s, oy = r.y + (r.h - (box.y1 - box.y0) * s) / 2 - box.y0 * s;
    const P = {}; for (const st of SKY) P[st.id] = { x: ox + st.x * s, y: oy + st.y * s };
    const strings = STRINGS.map((g, i) => ({ ...g, i, a: lerp(P.zeta, P.delta, g.t), b: lerp(P.beta, P.gamma, g.t) }));
    return { P, strings, scale: s };
  }
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 >>> 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }

  // ---------- drawing ----------
  // the star look's colours (the player's look=star): night blue, ice white, old gold. (Not the default look's cyan and magenta.)
  const C = { gold: '#F0D49C', goldRGB: '240,212,156', ice: '191,211,255', iceHex: '#BFD3FF' };
  const SERIF = '"Cormorant Garamond", "Cormorant", "EB Garamond", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif';
  // the background, drawn once: the Milky Way along a diagonal (star clouds, a warm core, dark dust lanes), a few nebulae,
  // many small stars and, unless opts.grid === false, a faint star-chart grid with the ecliptic dashed in gold
  function field(w, h, seed, density, opts = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), r = rng(seed), M = Math.max(w, h);
    const bg = g.createLinearGradient(0, 0, w * 0.3, h); bg.addColorStop(0, '#0A1030'); bg.addColorStop(0.5, '#060A1C'); bg.addColorStop(1, '#04060F');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const band = t => ({ x: w * (-0.1 + 1.2 * t), y: h * (1.05 - 1.15 * t) + Math.sin(t * 5.3) * h * 0.06 }); // bottom left to top right
    const blob = (x, y, rad, rgb, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); };
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 120; k++) { // the band's glow: mostly cool, warmer towards its core
      const t = r(), p = band(t), core = Math.exp(-((t - 0.42) ** 2) / 0.02), rad = (0.06 + r() * 0.15) * M, d = (r() - 0.5) * 0.12 * M;
      const rgb = r() < 0.35 + core * 0.4 ? '240,212,156' : r() < 0.7 ? '120,140,255' : '170,150,230';
      blob(p.x + d, p.y + d, rad, rgb, 0.02 + core * 0.03);
    }
    for (let k = 0; k < 260; k++) { // star clouds: small bright knots inside the band
      const p = band(r()), d = (r() - 0.5) * (r() - 0.5) * 0.5 * M;
      blob(p.x + d, p.y + d * 0.6, (0.005 + r() * 0.02) * M, r() < 0.5 ? '230,235,255' : '255,232,200', 0.05 + r() * 0.05);
    }
    // nebulae: a few soft coloured clouds away from the band
    for (const [fx, fy, fr, rgb, a] of [[0.08, 0.22, 0.22, '110,90,210', 0.05], [0.16, 0.3, 0.12, '230,150,180', 0.035], [0.88, 0.86, 0.2, '70,110,220', 0.045], [0.62, 0.08, 0.14, '150,120,230', 0.03]]) {
      for (let k = 0; k < 7; k++) blob(w * fx + (r() - 0.5) * fr * M * 0.8, h * fy + (r() - 0.5) * fr * M * 0.5, fr * M * (0.4 + r() * 0.6), rgb, a);
    }
    g.globalCompositeOperation = 'source-over';
    for (let k = 0; k < 70; k++) { // dark dust lanes along the band, a little off its middle
      const t = r(), p = band(t), rad = (0.015 + r() * 0.04) * M, d = (0.012 + (r() - 0.5) * 0.02) * M;
      blob(p.x + d, p.y + d, rad, '3,5,14', 0.22 + r() * 0.2);
    }
    if (opts.grid !== false) { // the chart grid: circles of declination round a pole above the picture, hour lines from it, the ecliptic
      const px = w * 0.16, py = -h * 0.42; g.lineWidth = Math.max(1, M / 1600);
      g.strokeStyle = `rgba(${C.ice},0.05)`;
      for (let k = 1; k <= 9; k++) { g.beginPath(); g.arc(px, py, k * M * 0.16, 0, TAU); g.stroke(); }
      for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * M * 2, py + Math.sin(a) * M * 2); g.stroke(); }
      g.strokeStyle = `rgba(${C.goldRGB},0.12)`; g.setLineDash([M / 200, M / 120]);
      g.beginPath(); g.ellipse(w * 0.5, h * 1.6, w * 1.1, h * 1.25, -0.12, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); g.setLineDash([]);
    }
    g.globalCompositeOperation = 'lighter';
    const n = Math.round(w * h / 1000 * density);
    for (let k = 0; k < n; k++) {
      let x, y; if (r() < 0.55) { const p = band(r()), d = (r() - 0.5) * (r() - 0.5) * M * 0.9; x = p.x + d * 0.7; y = p.y + d * 0.7; } else { x = r() * w; y = r() * h; }
      const m = r(), a = 0.12 + m * m * 0.55, rad = 0.35 + m * m * m * 1.1;
      g.fillStyle = `rgba(${r() < 0.22 ? '255,226,190' : r() < 0.55 ? '200,215,255' : '255,255,255'},${a})`;
      g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    return c;
  }
  function twinklers(w, h, seed) { // the brighter background stars, drawn each frame so they can twinkle
    const r = rng(seed), n = Math.round(w * h / 9000); const out = [];
    for (let k = 0; k < n; k++) out.push({ x: r() * w, y: r() * h, rad: 0.6 + r() * 1.1, ph: r() * TAU, sp: 0.6 + r() * 1.8, a: 0.35 + r() * 0.5 });
    return out;
  }
  function starAt(g, x, y, mag, scale, time, still) { // a constellation star: a core and a glow, bigger for brighter stars
    const b = Math.max(0.15, (5 - mag) / 5), core = (1.3 + b * 2.6) * scale, glow = core * (mag < 1 ? 13 : 5);
    const tw = still ? 1 : 0.88 + 0.12 * Math.sin(time * 1.7 + x * 0.01);
    const gr = g.createRadialGradient(x, y, 0, x, y, glow);
    gr.addColorStop(0, `rgba(225,235,255,${0.55 * b * tw})`); gr.addColorStop(0.25, `rgba(${C.ice},${0.18 * b * tw})`); gr.addColorStop(1, `rgba(${C.ice},0)`);
    g.fillStyle = gr; g.fillRect(x - glow, y - glow, glow * 2, glow * 2);
    if (mag < 1) { // Vega's four spikes
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4 + (still ? 0 : time * 0.03)); g.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 4; k++) { const len = core * (k % 2 ? 9 : 13) * tw, sg = g.createLinearGradient(0, 0, len, 0);
        sg.addColorStop(0, 'rgba(235,242,255,0.75)'); sg.addColorStop(1, `rgba(${C.ice},0)`); g.fillStyle = sg;
        g.beginPath(); g.moveTo(0, -core * 0.35); g.lineTo(len, 0); g.lineTo(0, core * 0.35); g.fill(); g.rotate(Math.PI / 2); }
      g.restore();
    }
    g.fillStyle = '#f4f8ff'; g.beginPath(); g.arc(x, y, core, 0, TAU); g.fill();
  }
  function drawLyre(g, L, time, opt = {}) { // the lines, the strings (each with its vibration), the stars and the labels
    const sc = opt.scale || 1, still = !!opt.still, pl = opt.plucks || [];
    g.lineCap = 'round';
    for (const s of L.strings) {
      const p = pl[s.i], inner = s.t > 0 && s.t < 1;
      const age = p ? time - p.t0 : 1e9, amp = p && age < 3 ? p.amp * Math.exp(-age / 0.8) : 0;
      const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len, f = 9 + s.i * 1.7;
      const lit = Math.min(1, amp / 10);
      g.strokeStyle = inner ? `rgba(${lit ? C.goldRGB : '255,255,255'},${0.2 + 0.6 * lit})` : `rgba(${C.ice},${0.55 + 0.45 * lit})`;
      g.lineWidth = (inner ? 1 : 1.4) * sc + lit * 1.5 * sc;
      if (lit) { g.shadowColor = C.gold; g.shadowBlur = 14 * lit * sc; }
      g.beginPath();
      for (let k = 0; k <= 24; k++) {
        const u = k / 24, d = amp ? amp * Math.sin(Math.PI * u) * Math.sin(TAU * f * age + u * 0.4) : 0;
        const x = s.a.x + dx * u + nx * d, y = s.a.y + dy * u + ny * d; k ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke(); g.shadowBlur = 0;
    }
    g.strokeStyle = `rgba(${C.ice},0.5)`; g.lineWidth = 1.2 * sc;
    for (const [a, b] of LINES) { if ((a === 'zeta' && b === 'delta') || (a === 'gamma' && b === 'beta')) continue; // the strings' two ends: drawn below, brighter
      if ((a === 'delta' && b === 'gamma') || (a === 'beta' && b === 'zeta')) continue; // (the outer strings)
      g.beginPath(); g.moveTo(L.P[a].x, L.P[a].y); g.lineTo(L.P[b].x, L.P[b].y); g.stroke(); }
    g.strokeStyle = `rgba(${C.goldRGB},0.8)`; g.lineWidth = 2.4 * sc; // the lyre's arms, top and bottom
    for (const [a, b] of [['zeta', 'delta'], ['beta', 'gamma']]) { g.beginPath(); g.moveTo(L.P[a].x, L.P[a].y); g.lineTo(L.P[b].x, L.P[b].y); g.stroke(); }
    for (const st of SKY) starAt(g, L.P[st.id].x, L.P[st.id].y, st.mag, sc, time, still);
    if (opt.labels) {
      g.font = `${12 * sc}px Consolas, "SFMono-Regular", monospace`; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(169,176,200,0.75)';
      for (const st of SKY) if (st.id !== 'alpha') g.fillText(st.greek, L.P[st.id].x + 9 * sc, L.P[st.id].y - 9 * sc);
      const v = L.P.alpha; g.fillStyle = 'rgba(240,212,156,0.95)'; g.font = `italic ${15 * sc}px ${SERIF}`;
      const tw = g.measureText(opt.labels.vega).width, cw = g.canvas.width / (g.getTransform ? g.getTransform().a || 1 : 1);
      g.fillText(opt.labels.vega, v.x + 16 * sc + tw > cw - 6 * sc ? v.x - 16 * sc - tw : v.x + 16 * sc, v.y + 18 * sc); // (on a narrow screen, left of the star)
    }
  }

  // the astrolabe ring round the lyre, as in the player's star look: two circles, a scale of 72 ticks, turning very slowly
  function ring(g, L, time, still) {
    const xs = Object.values(L.P).map(p => p.x), ys = Object.values(L.P).map(p => p.y);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const R = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 0.46, a0 = still ? 0 : time * 0.012;
    g.save(); g.translate(cx, cy); g.lineWidth = 1;
    g.strokeStyle = `rgba(${C.goldRGB},0.22)`; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke();
    g.strokeStyle = `rgba(${C.goldRGB},0.1)`; g.beginPath(); g.arc(0, 0, R * 1.07, 0, TAU); g.stroke();
    g.rotate(a0); g.strokeStyle = `rgba(${C.goldRGB},0.3)`; g.beginPath();
    for (let k = 0; k < 72; k++) { const a = k / 72 * TAU, l = k % 6 ? R * 0.025 : R * 0.06; g.moveTo(Math.cos(a) * R, Math.sin(a) * R); g.lineTo(Math.cos(a) * (R - l), Math.sin(a) * (R - l)); }
    g.stroke();
    g.setLineDash([2, 7]); g.strokeStyle = `rgba(${C.ice},0.16)`; g.beginPath(); g.arc(0, 0, R * 0.86, 0, TAU); g.stroke(); g.setLineDash([]);
    g.restore();
  }
  function meteor(g, m, time) { // a streak with a fading tail; m: { x, y, dx, dy, t0, life, len }
    const u = (time - m.t0) / m.life; if (u < 0 || u > 1) return false;
    const x = m.x + m.dx * u, y = m.y + m.dy * u, d = Math.hypot(m.dx, m.dy), tx = x - m.dx / d * m.len, ty = y - m.dy / d * m.len;
    const a = Math.sin(Math.PI * u), gr = g.createLinearGradient(x, y, tx, ty);
    gr.addColorStop(0, `rgba(255,246,225,${0.9 * a})`); gr.addColorStop(0.3, `rgba(${C.goldRGB},${0.4 * a})`); gr.addColorStop(1, `rgba(${C.goldRGB},0)`);
    g.strokeStyle = gr; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.stroke();
    return true;
  }

  // ---------- the hero: the animated sky; a tap starts the sound, then a sweep across the strings plucks them ----------
  function mount(canvas, options = {}) {
    const g = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let text = options.text || { vega: 'Vega' }, W = 0, H = 0, dpr = 1, L = null, bgc = null, tws = [], raf = 0, visible = true, last = null, ac = null, heard = false;
    let meteors = [], nextMeteor = 2.5;
    const plucks = [], bufs = new Map(), t0 = performance.now();
    const now = () => (performance.now() - t0) / 1000;
    function size() {
      dpr = Math.min(2, devicePixelRatio || 1); const r = canvas.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      L = layout(W, H); bgc = field(canvas.width, canvas.height, 17, 0.6 / dpr); tws = twinklers(W, H, 23);
    }
    function frame() {
      raf = 0; const time = now();
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bgc, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const s of tws) { const a = s.a * (still ? 0.8 : 0.55 + 0.45 * Math.sin(time * s.sp + s.ph)); g.fillStyle = `rgba(235,240,255,${a})`; g.beginPath(); g.arc(s.x, s.y, s.rad, 0, TAU); g.fill(); }
      if (!still && time > nextMeteor) { // now and then a meteor, from the upper right towards the lower left
        const len = (0.12 + Math.random() * 0.12) * Math.max(W, H);
        meteors.push({ x: W * (0.35 + Math.random() * 0.65), y: H * Math.random() * 0.45, dx: -len * (0.9 + Math.random() * 0.4), dy: len * (0.45 + Math.random() * 0.3), t0: time, life: 0.7 + Math.random() * 0.5, len: len * 0.35 });
        nextMeteor = time + 3 + Math.random() * 6;
      }
      meteors = meteors.filter(m => meteor(g, m, time));
      ring(g, L, time, still);
      drawLyre(g, L, time, { plucks, labels: text, still });
      if (visible && !document.hidden && (!still || plucks.some(p => p && time - p.t0 < 3))) raf = requestAnimationFrame(frame);
    }
    const go = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); };
    function sound(s, vel) { // a plucked string through the page's own AudioContext (only after a tap: browsers keep sound off until then)
      if (!ac || !root.LyraSong) return;
      let buf = bufs.get(s.m);
      if (!buf) { const d = root.LyraSong.pluck(root.LyraSong.hz(s.m), ac.sampleRate, 2.2, 31 + s.m); buf = ac.createBuffer(1, d.length, ac.sampleRate); buf.copyToChannel(d, 0); bufs.set(s.m, buf); }
      const src = ac.createBufferSource(), gain = ac.createGain(), pan = ac.createStereoPanner ? ac.createStereoPanner() : null;
      src.buffer = buf; gain.gain.value = 0.25 * vel; src.connect(gain);
      if (pan) { pan.pan.value = (s.t - 0.5) * 1.2; gain.connect(pan); pan.connect(ac.destination); } else gain.connect(ac.destination);
      src.start();
    }
    function pluck(s, vel) {
      const t = now(), p = plucks[s.i]; if (p && t - p.t0 < 0.07) return; // (one sweep plucks each string once)
      plucks[s.i] = { t0: t, amp: 6 + 10 * vel }; sound(s, vel); go();
      if (!heard) { heard = true; if (options.onPluck) options.onPluck(); }
    }
    const cross = (p, q, a, b) => { // do the segments p-q and a-b cross?
      const d = (q.x - p.x) * (b.y - a.y) - (q.y - p.y) * (b.x - a.x); if (!d) return false;
      const u = ((a.x - p.x) * (b.y - a.y) - (a.y - p.y) * (b.x - a.x)) / d, v = ((a.x - p.x) * (q.y - p.y) - (a.y - p.y) * (q.x - p.x)) / d;
      return u >= 0 && u <= 1 && v >= 0 && v <= 1;
    };
    const pos = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }; };
    function unlock() {
      if (!ac) { const A = root.AudioContext || root.webkitAudioContext; if (A) try { ac = new A(); } catch (e) { ac = null; } }
      if (ac && ac.state !== 'running') ac.resume().catch(() => {});
    }
    canvas.addEventListener('pointermove', e => {
      const p = pos(e);
      if (last && p.t - last.t < 200) { const v = Math.min(1, Math.hypot(p.x - last.x, p.y - last.y) / Math.max(1, p.t - last.t) / 2.5);
        for (const s of L.strings) if (cross(last, p, s.a, s.b)) pluck(s, 0.35 + 0.65 * v); }
      last = p;
    });
    canvas.addEventListener('pointerleave', () => { last = null; });
    canvas.addEventListener('pointerdown', e => {
      unlock(); const p = pos(e); last = p;
      let best = null, bd = 22; // a tap near a string plucks it
      for (const s of L.strings) { const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y, u = Math.max(0, Math.min(1, ((p.x - s.a.x) * dx + (p.y - s.a.y) * dy) / (dx * dx + dy * dy)));
        const d = Math.hypot(s.a.x + dx * u - p.x, s.a.y + dy * u - p.y); if (d < bd) { bd = d; best = s; } }
      if (best) pluck(best, 0.8);
    });
    canvas.addEventListener('keydown', e => { const k = +e.key; if (k >= 1 && k <= STRINGS.length) { unlock(); pluck(L.strings[k - 1], 0.8); e.preventDefault(); } });
    const io = 'IntersectionObserver' in root ? new IntersectionObserver(es => { visible = es[0].isIntersecting; go(); }) : null;
    if (io) io.observe(canvas);
    const onResize = () => { size(); go(); }; addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', go);
    size(); go(); requestAnimationFrame(() => { if (still) frame(); });
    return {
      setText(t) { text = t; go(); if (still) requestAnimationFrame(frame); },
      stop() { cancelAnimationFrame(raf); raf = 0; if (io) io.disconnect(); removeEventListener('resize', onResize); },
    };
  }

  // ---------- the page's fixed backdrop behind every section: the same sky, without the grid, fainter, drawn once per size ----------
  function backdrop(canvas) {
    const g = canvas.getContext('2d');
    function draw() {
      const dpr = Math.min(2, devicePixelRatio || 1), w = Math.max(1, Math.round(innerWidth * dpr)), h = Math.max(1, Math.round(innerHeight * dpr));
      if (canvas.width === w && canvas.height === h) return;
      canvas.width = w; canvas.height = h; g.drawImage(field(w, h, 53, 0.35 / dpr, { grid: false }), 0, 0);
      g.fillStyle = 'rgba(6,10,28,0.45)'; g.fillRect(0, 0, w, h); // (quieter than the hero, so the text stays easy to read)
    }
    let t = 0; const onResize = () => { clearTimeout(t); t = setTimeout(draw, 150); };
    addEventListener('resize', onResize); draw();
    return { stop() { removeEventListener('resize', onResize); } };
  }

  // ---------- the demo song's cover: Lyra's logo, 星琴 (brand/star-lyre/), on the night sky inside the astrolabe ring (the player shows it on its
  // spinning record); where the logo's files can't be loaded, the constellation and the name drawn here ----------
  const picture = src => new Promise(res => { if (typeof Image === 'undefined') return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  async function cover(size = 640, base = 'brand/star-lyre/') {
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
    g.drawImage(field(size, size, 41, 1.2), 0, 0);
    const vg = g.createRadialGradient(size / 2, size / 2, size * 0.1, size / 2, size / 2, size * 0.7);
    vg.addColorStop(0, 'rgba(30,40,110,0.3)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = vg; g.fillRect(0, 0, size, size);
    const L = layout(size, size, 'cover'), sc = size / 640, [mark, word] = await Promise.all([picture(base + 'mark-on-dark.svg'), picture(base + 'wordmark-on-dark.svg')]);
    ring(g, L, 0, true);
    if (mark && word) {
      const glow = g.createRadialGradient(size / 2, size * 0.44, 0, size / 2, size * 0.44, size * 0.3);
      glow.addColorStop(0, 'rgba(247,231,196,0.16)'); glow.addColorStop(1, 'rgba(247,231,196,0)'); g.fillStyle = glow; g.fillRect(0, 0, size, size);
      const m = size * 0.56; g.drawImage(mark, (size - m) / 2, size * 0.44 - m * 131 / 256, m, m); // (the mark's stars are centred on 128, 131 in its 256 box)
      const ww = size * 0.3, wh = ww * (word.naturalHeight || 112) / (word.naturalWidth || 400); g.drawImage(word, (size - ww) / 2, size * 0.8, ww, wh);
    } else {
      drawLyre(g, L, 0, { scale: sc * 1.6, still: true });
      g.fillStyle = 'rgba(240,212,156,0.92)'; g.font = `500 ${26 * sc}px ${SERIF}`; g.textAlign = 'center';
      if ('letterSpacing' in g) g.letterSpacing = `${8 * sc}px`;
      g.fillText('LYRA', size / 2 + 4 * sc, size * 0.86);
    }
    return new Promise(res => c.toBlob(b => b ? b.arrayBuffer().then(a => res(new Uint8Array(a))) : res(null), 'image/png')).catch(() => null);
  }

  const api = { STARS, LINES, STRINGS, layout, mount, backdrop, cover };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.LyraSky = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
