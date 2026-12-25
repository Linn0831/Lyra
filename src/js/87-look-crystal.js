// ---------- the crystal look (Reverie, 2026-12-25): look=crystal. The picture is 86-look-crystal-gl.js; here is the road through the song, the camera, the words, and
// the hooks into the player (as 75-look-star.js does it: this part adds the look and wraps the look's functions, the others draw as before).
//
// Where the player's readouts went, so that nothing stands in front of the view: the spectrum is the crystals on both sides of the road (left channel left, low notes
// by the road), the beat clock is the lines across the road, the two meters are the light running along the road's two edges, the waveforms are the leading
// crystal's two wakes, the waterfall is cut into the road and runs ahead, the cover is a small disc beside the title. Settings: tfall off|on (the waterfall), tspace auto|valley|open (auto: the loud sections are the open land), tspeed 0.5..1.6,
// tcrystal 0..1.5 (how tall the crystals by the road are; 0: none), tquality auto|540..1440 (lines of the 3D picture; auto starts at 1080 and goes down while frames come
// late), tstat off|on (frames a second and the picture's size, in a corner). With reduced motion the camera stands still and moves on once a phrase ----------
LOOKS.push('crystal'); PCHO.look.push('crystal');
Object.assign(PDEF, { tspace: 'auto', tspeed: 1, tcrystal: 1, tquality: 'auto', tstat: 'off', tfall: 'on' }); Object.assign(PNUM, { tspeed: [0.5, 1.6], tcrystal: [0, 1.5] });
Object.assign(PCHO, { tspace: ['auto', 'valley', 'open'], tquality: ['auto', '540', '720', '900', '1080', '1440'], tstat: ['off', 'on'], tfall: ['off', 'on'] });
const TKT = {
  en: { o_lk_crystal: 'crystal track', lw_n_crystal: 'crystal track', lw_track: 'The flight', lw_track_x: 'where the road leads and how fast', lw_g_land: 'Land', lw_g_pict: 'Picture', lw_road: 'On the road', lw_road_x: 'what the sound does along the road',
    lw_g_road: 'By and on the road', lw_g_corner: 'In the corners', l_tspace: 'land', o_ts_auto: 'by section', o_ts_valley: 'always the valley', o_ts_open: 'always open', l_tspeed: 'speed', l_tcrystal: 'height of the crystals', l_tquality: 'quality (lines)', o_tq_auto: 'automatic',
    l_tstat: 'frame rate', l_tfall: 'waterfall', o_tn_off: 'hidden', o_tn_on: 'shown', lw_c_bar: 'beat lines', lw_c_meters: 'level lights', lw_c_waves: 'wakes', lw_c_loud: 'tempo and loudness', x_crystal: 'Day and night share one sky here, so this look has no light version and key T does nothing.', x_tknone: 'This look needs WebGL2, which this browser does not give.' },
  'zh-Hans': { o_lk_crystal: '水晶轨道', lw_n_crystal: '水晶轨道', lw_track: '往前飞', lw_track_x: '路通到哪、飞多快', lw_g_land: '地形', lw_g_pict: '画质', lw_road: '路上的声音', lw_road_x: '声音在路边、路面上变成什么',
    lw_g_road: '路边和路面', lw_g_corner: '角落', l_tspace: '地形', o_ts_auto: '跟着段落', o_ts_valley: '一直在谷里', o_ts_open: '一直在谷外', l_tspeed: '速度', l_tcrystal: '水晶高度', l_tquality: '画质（行数）', o_tq_auto: '自动',
    l_tstat: '帧数', l_tfall: '瀑布频谱', o_tn_off: '不显示', o_tn_on: '显示', lw_c_bar: '节拍线', lw_c_meters: '音量光', lw_c_waves: '尾光', lw_c_loud: '速度和响度', x_crystal: '白天和黑夜在同一片天里，所以这个外观不分深色浅色，T 键在这里不起作用。', x_tknone: '这个外观要用 WebGL2，这个浏览器没有。' },
  'zh-Hant': { o_lk_crystal: '水晶軌道', lw_n_crystal: '水晶軌道', lw_track: '往前飛', lw_track_x: '路通到哪、飛多快', lw_g_land: '地形', lw_g_pict: '畫質', lw_road: '路上的聲音', lw_road_x: '聲音在路邊、路面上變成什麼',
    lw_g_road: '路邊和路面', lw_g_corner: '角落', l_tspace: '地形', o_ts_auto: '跟著段落', o_ts_valley: '一直在谷裡', o_ts_open: '一直在谷外', l_tspeed: '速度', l_tcrystal: '水晶高度', l_tquality: '畫質（行數）', o_tq_auto: '自動',
    l_tstat: '幀數', l_tfall: '瀑布頻譜', o_tn_off: '不顯示', o_tn_on: '顯示', lw_c_bar: '節拍線', lw_c_meters: '音量光', lw_c_waves: '尾光', lw_c_loud: '速度和響度', x_crystal: '白天和黑夜在同一片天裡，所以這個外觀不分深色淺色，T 鍵在這裡不起作用。', x_tknone: '這個外觀要用 WebGL2，這個瀏覽器沒有。' } };
for (const l in TKT) if (I18N[l]) Object.assign(I18N[l], TKT[l]);
const TKL = { name: 'crystal', theme: { bg: '#070B1A', fg: '#F3F6FF', faint: 'rgba(226,234,255,', axis: '#16204A' }, acc: { violet: '#7C93E8', violetL: '#B7C6FF', magenta: '#FFC38C', cyan: '#9FD4FF' }, soft: '#B4C2EA', gold: '#FFD3A0' };
const tkOn = () => LOOK.on === TKL, tkStill = () => !!(RMQ && RMQ.matches), tkStep = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); }, tkLerp = (a, b, u) => a + (b - a) * u;

// ---------- the song as land: which parts are open. The phrases (70-phrases.js) within 1.8 dB of the loudest that also have its bass are; where someone has set the
// sections' roles, the ones called "drop". A song that is loud all the way is cut at its phrases' own middle level, so that there is always a way out and a way back in
const tkCache = new WeakMap();
function tkSpans() { // [[from, to], ...] in seconds
  if (opt.tspace === 'open') return [[-1e6, 1e6]]; if (opt.tspace === 'valley') return [];
  if (!F || !song) { const k = Math.floor(idleSec / 48), out = []; for (let i = k - 1; i < k + 3; i++) out.push([48 * i + 26, 48 * i + 48]); return out; } // (no song: 26 seconds of valley, 22 outside)
  const v = phrNow(F.tt).view, had = tkCache.get(v); if (had) return had;
  const tidy = L => { const o = []; for (const s of L.sort((a, b) => a[0] - b[0])) { const p = o[o.length - 1]; if (p && s[0] - p[1] < 5) p[1] = Math.max(p[1], s[1]); else o.push([...s]); } return o.filter(s => s[1] - s[0] > 5); }, share = L => L.reduce((n, s) => n + s[1] - s[0], 0) / song.dur;
  const lvl = E => v.phrases.map(p => { const a = Math.max(0, Math.round(p.t / HOP)), b = Math.min(E.length, Math.round(p.end / HOP)); let n = 0; for (let i = a; i < b; i++) n += E[i]; return n / Math.max(1, b - a); }), en = lvl(song.f.enR), lo = lvl(song.f.lowR), Em = Math.max(...en), Lm = Math.max(...lo);
  const pick = f => tidy(v.phrases.filter((p, i) => f(en[i], lo[i])).map(p => [p.t, p.end]));
  let L = v.sections.some(s => s.role !== s.auto_role) ? tidy(v.sections.filter(s => s.role === 'drop').map(s => [s.t, s.end])) : null; // (roles set by hand or by an AI: those)
  if (!L) { L = pick((e, l) => e >= Em - 1.8 && l >= Lm - 4); if (share(L) < 0.12) L = pick((e, l) => e >= Em - 3.5 && l >= Lm - 8); if (share(L) > 0.7) { const m = [...en].sort((x, y) => x - y)[Math.floor(en.length * 0.55)], alt = pick(e => e > m); if (share(alt) > 0.1) L = alt; } }
  for (const s of L) if (s[1] > song.dur - 1) s[1] = song.dur + 60; // (the song ends outside: the road goes on)
  tkCache.set(v, L); return L;
}
// the road: places are s units along +z, V units a second. In the valley it winds gently at the water's level; outside it rises, swings wide and leans into its turns
function tkLand(V) { const L = tkSpans().map(([a, b]) => [a * V, b * V]); return {
  open(s) { let o = 0; for (const [a, b] of L) o = Math.max(o, tkStep(a - 8, a + 12, s) * (1 - tkStep(b - 14, b + 4, s))); return o; },
  at(s) { let x = 18 * Math.sin(s / 90) + 7 * Math.sin(s / 41 + 1), y = 0; for (const [a, b] of L) { if (s < a || s > b || b - a > 1e6) continue; const m = (b - a) / 2, w = tkStep(0, Math.min(150, m), s - a) * tkStep(0, Math.min(170, m), b - s), q = s - a; x += w * 40 * Math.sin(q / 62); y += w * (15 + 8 * Math.sin(q / 83 - 0.6)); }
    if (L.length && L[0][1] - L[0][0] > 1e6) { x += 40 * Math.sin(s / 62); y = 15 + 8 * Math.sin(s / 83); } return [x, y]; } }; }
function tkFrame(land, s) { // the road's place, right (+x: the view's left), up and forward at s
  const p = land.at(s), a = land.at(s - 5), b = land.at(s + 5), t = [(b[0] - a[0]) / 10, (b[1] - a[1]) / 10, 1], n = Math.hypot(...t), bend = (a[0] - 2 * p[0] + b[0]) * -0.8, bank = Math.max(-0.45, Math.min(0.45, bend)) * Math.min(1, p[1] / 6);
  for (let i = 0; i < 3; i++) t[i] /= n; const rl = Math.hypot(t[2], t[0]), r0 = [t[2] / rl, 0, -t[0] / rl], u0 = [t[1] * r0[2] - t[2] * r0[1], t[2] * r0[0] - t[0] * r0[2], t[0] * r0[1] - t[1] * r0[0]], c = Math.cos(bank), d = Math.sin(bank), r = r0.map((v, i) => c * v + d * u0[i]);
  return { x: p[0], y: p[1], r, t, u: [t[1] * r[2] - t[2] * r[1], t[2] * r[0] - t[0] * r[2], t[0] * r[1] - t[1] * r[0]], bank };
}

// ---------- the song's sound, a row for each step of the beat grid (a sixteenth, or the step nearest to an eighth of a second): 15 bands a channel, how loud the
// section is, and whether a beat or a bar begins there
const tkSounds = new WeakMap();
const TKE = Array.from({ length: TKB + 1 }, (_, i) => Math.round(i * NBAND / TKB)), TKTILT = Array.from({ length: TKB }, (_, b) => 3 * Math.log2(40 * 400 ** ((b + 0.5) / TKB) / 1000)); // (3 dB an octave: music falls about that much, so the high crystals are not all short)
function tkDb(f, c, b) { let p = 0; const B = song.bands, at0 = (f * 2 + c) * NBAND; for (let i = TKE[b]; i < TKE[b + 1]; i++) p += B[at0 + i] ** 2; return 10 * Math.log10(p / (TKE[b + 1] - TKE[b]) + 1e-9) + TKTILT[b]; }
function tkSound() { // the song's rows, worked out as they come into view and kept
  const m = meter(), key = [song.map.bpm, song.map.first, opt.offset, m.key].join('|'); let c = tkSounds.get(song);
  if (!c) { const nf = song.bands.length / (2 * NBAND), a = []; for (let f = 0; f < nf; f += 5) for (let b = 0; b < TKB; b++) a.push(tkDb(f, 0, b), tkDb(f, 1, b)); a.sort((x, y) => x - y); tkSounds.set(song, c = { top: a.length ? a[Math.floor(a.length * 0.995)] : 0, nf, beats: null }); }
  if (c.key !== key || c.beats !== song.map.beats) { c.key = key; c.beats = song.map.beats; c.rows = new Map(); const q0 = TKV * 60 / song.map.bpm; c.div = q0 / 4 > 4.6 ? 8 : q0 / 4 < 2.2 ? 2 : 4; }
  return c;
}
function tkRow(c, k) { // row k of the song: { t, lv: 30 levels, loud, kind }
  let r = c.rows.get(k); if (r) return r; const m = meter(), qp = k / c.div, t = qTime(qp, song.map) + opt.offset / 1000, t1 = qTime(qp + 1 / c.div, song.map) + opt.offset / 1000, q = qp - song.map.first, is = x => Math.abs(x - Math.round(x)) < 1e-4;
  r = { t, lv: new Float32Array(2 * TKB), loud: t > 0 && t < song.dur ? dr(at(song.f.en, t)) : 0, kind: is(q / m.qBar) ? 2 : is(q * m.d / 4) ? 1 : 0 };
  if (t1 > 0 && t < song.dur) for (let f = Math.max(0, Math.floor(t * BRATE)), e = Math.min(c.nf - 1, Math.max(f, Math.ceil(t1 * BRATE) - 1)); f <= e; f++) for (let ch = 0; ch < 2; ch++) for (let b = 0; b < TKB; b++) { const v = Math.min(1, Math.max(0, (tkDb(f, ch, b) - c.top + 48) / 48)) ** 3; if (v > r.lv[ch * TKB + b]) r.lv[ch * TKB + b] = v; }
  if (c.rows.size > 4000) c.rows.clear(); c.rows.set(k, r); return r;
}
const tkIdleL = new Float32Array(NBAND), tkIdleR = new Float32Array(NBAND);
function tkIdleRow(k) { // no song: the player's own idle cloud, at the clock's tempo
  const m = meter(), bpm = idleMap().bpm, t = k / 4 * 60 / bpm, r = { t, lv: new Float32Array(2 * TKB), loud: 0.4, kind: k % (4 * m.qBar) === 0 ? 2 : k % (16 / m.d) === 0 ? 1 : 0 }; idleSpec(t, tkIdleL, tkIdleR);
  for (let b = 0; b < TKB; b++) { const i = TKE[b], w = 0.6 + 0.4 * Math.sin(1.9 * k + 2.4 * b) * Math.sin(0.7 * k + b); r.lv[b] = 0.55 * Math.max(0, tkIdleL[i]) ** 2 * w; r.lv[b + TKB] = 0.55 * Math.max(0, tkIdleR[i]) ** 2 * w; } return r;
}

const tkGateOf = new WeakMap();
function tkGates(on, tt) { // the seconds at which a phrase begins (at least six seconds apart)
  if (!on) { const k = Math.floor(tt / 48) * 48; return [-16, -8, 2, 10, 18, 26, 34, 42, 50, 58, 66, 74].map(x => k + x); }
  const v = phrNow(tt).view; let g = tkGateOf.get(v); if (!g) { g = []; for (const p of v.phrases) if (p.t > 1 && (!g.length || p.t - g[g.length - 1] >= 6)) g.push(p.t); tkGateOf.set(v, g); } return g;
}
// ---------- the moment: everything the drawing needs, from the song's time alone (an export draws the same frames)
const tkMul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
function tkInv(m) { const a = Array.from({ length: 4 }, (_, r) => [m[r], m[4 + r], m[8 + r], m[12 + r], +(r === 0), +(r === 1), +(r === 2), +(r === 3)]); // Gauss-Jordan, with the largest pivot first
  for (let c = 0; c < 4; c++) { let p = c; for (let r = c + 1; r < 4; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r; [a[c], a[p]] = [a[p], a[c]]; const d = a[c][c]; for (let k = 0; k < 8; k++) a[c][k] /= d; for (let r = 0; r < 4; r++) if (r !== c) { const f = a[r][c]; for (let k = 0; k < 8; k++) a[r][k] -= f * a[c][k]; } }
  const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r][4 + c]; return o; }
function tkView(eye, dir, roll) { let r = [-dir[2], 0, dir[0]]; const n = Math.hypot(...r), c = Math.cos(roll), s = Math.sin(roll); r = r.map(v => v / n); const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], u = cross(r, dir), r2 = r.map((v, i) => c * v + s * u[i]), u2 = u.map((v, i) => c * v - s * r[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return Float32Array.of(r2[0], u2[0], -dir[0], 0, r2[1], u2[1], -dir[1], 0, r2[2], u2[2], -dir[2], 0, -dot(r2, eye), -dot(u2, eye), dot(dir, eye), 1); }
const tkPersp = (fovy, asp, n, f) => { const t1 = 1 / Math.tan(fovy * Math.PI / 360); return Float32Array.of(t1 / asp, 0, 0, 0, 0, t1, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0); };
// the night's own things, by direction (x: the view's left, y: up, z: ahead): the Lyre's six stars as they stand to each other in the sky, four times as large, and the moon
const TKNIGHT = (() => { const at3 = (az, el) => [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], L = [[0, 0, 1], [-1.95, 0.9, 0.42], [-2.05, -0.95, 0.42], [-3.6, -4.55, 0.5], [-5.45, -5.4, 0.6], [-3.75, -6.0, 0.66]]; // (degrees from Vega: epsilon, zeta, delta, gamma, beta)
  return { lyre: Float32Array.from(L.flatMap(([x, y, b]) => [...at3((-34 + 3.2 * x) * Math.PI / 180, (33 + 3.2 * y) * Math.PI / 180), b])), moon: Float32Array.of(...at3(-0.50, 0.40), 0.052) }; })();
const TKA = { path: new Float32Array(TKPN * 12), rows: new Float32Array(TKRN * 36), wake: new Float32Array(1024), fall: new Float32Array(TKFN * 36) }; // (the tables, used again every frame)
function tkScene(asp) {
  const on = !!(F && song), still = tkStill(), V = TKV * +opt.tspeed, land = tkLand(V), spans = tkSpans(); let tt = on ? F.tt : idleSec;
  const snd = tt; if (still) tt = on ? phrNow(tt).view.phrases[phrNow(tt).phrase].t + 1 : 12; // (reduced motion: one place a phrase, the light still follows the sound)
  let day = 0, near = 0, burst = 0; for (const [a, b] of spans) { day = Math.max(day, tkStep(a - 0.1, a + 0.9, tt) * (1 - tkStep(b - 0.4, b + 1.8, tt))); near = Math.max(near, tkStep(a - 9, a, tt) * (1 - tkStep(a, a + 1.4, tt))); burst = Math.max(burst, tkStep(a - 0.35, a + 0.2, tt) * (1 - tkStep(a + 0.2, a + 1.1, tt))); }
  // the morning: it comes on through the whole song. In the valley less of it is seen than outside, but each valley is lighter than the one before, and so is each way out
  const dur = on ? song.dur : 48, u = on ? snd : ((snd % 48) + 48) % 48, first = on ? (spans.length ? Math.max(0, spans[0][0]) : dur * 0.4) : 26, last = on ? (spans.length ? Math.min(dur, spans[spans.length - 1][1]) : dur) : 48, along = Math.min(1, Math.max(0, u / dur)), out = day;
  day = tkLerp(tkLerp(0.05, 0.52, along), tkLerp(0.50, 1, Math.min(1, Math.max(0, (u - first) / Math.max(1, last - first)))), out);
  const se = V * tt - TKLEAD, o0 = land.open(se), E = tkFrame(land, se), f2 = v => v[0] * v[0], x0 = E.x, kick = still || !on ? 0 : Math.min(1, F.kick), time = still ? 0 : snd; void f2;
  // the road's table
  const P = TKA.path, base = Math.floor(se / TKPD) * TKPD - 24; for (let i = 0; i < TKPN; i++) { const s = base + i * TKPD, q = tkFrame(land, s), k = i * 4, a = TKPN * 4, b = TKPN * 8; P[k] = q.x - x0; P[k + 1] = q.y; P[k + 2] = s - se; P[k + 3] = land.open(s); P.set(q.r, a + k); P.set(q.u, b + k); }
  // the rows of crystals
  const R = TKA.rows, c = on ? tkSound() : null, dv = c ? c.div : 4, row = k => c ? tkRow(c, k) : tkIdleRow(k), t0 = (se - 7) / V, k0 = Math.ceil((c ? beatPos(t0 - opt.offset / 1000, song.map) : t0 * idleMap().bpm / 60) * dv);
  for (let i = 0; i < TKRN; i++) { const r = row(k0 + i), k = i * 36; R.set(r.lv, k); R[k + 30] = r.t * V - se; R[k + 31] = r.loud; R[k + 32] = r.kind; }
  const step = V * 60 / (c ? song.map.bpm : idleMap().bpm) / dv;
  // the gates: one where each phrase begins. Its light climbs from the water to the top in the two bars before, and it flashes as the leading crystal goes through
  const beat0 = 60 / (c ? song.map.bpm : idleMap().bpm), beat = beat0 < 0.36 ? beat0 * 2 : beat0, G = tkGates(on, tt).filter(t => t * V - se > -14 && t * V - se < 600).slice(0, 4), gt = new Float32Array(20); G.forEach((t, i) => { const ago = tt - t; gt.set([t * V - se, ago / beat, ago > -0.05 ? tkStep(-0.05, 0.03, ago) * Math.exp(-Math.max(0, ago) / 0.55) : 0, 0], i * 4); });
  const loud = spans.find(([a, b]) => tt > a && tt < b), flock = loud && !still ? Float32Array.of(tt - loud[0], loud[1] - tt, beat, time) : null;
  const bars = c ? (beatPos(tt - opt.offset / 1000, song.map) - song.map.first) / meter().qBar : tt / (4 * beat0), turn = still ? 0 : Math.floor(bars) + tkStep(0.86, 1, bars - Math.floor(bars)); // (the halo's scale: a notch a bar)

  // the waterfall: the last steps of the beat grid, each as far ahead as it has run since it was struck at the foot of the picture. In one beat it reaches the leading crystal, so a beat's line comes there as the road's own line for the next beat does
  let fall = null; const s0 = 2.2, run = (TKLEAD - s0) / (beat > 0.72 ? beat / 2 : beat); if (opt.tfall === 'on' && !still) { fall = TKA.fall; const q0 = c ? beatPos(tt - opt.offset / 1000, song.map) : tt * idleMap().bpm / 60, gd = Math.max(1, dv / (beat0 / dv < 0.085 ? 2 : 1)), kf = Math.floor(q0 * gd + 1e-6);
    for (let i = 0; i < TKFN; i++) { const r = row((kf - i) * dv / gd), k = i * 36, ago = tt - r.t; fall.set(r.lv, k); fall[k + 30] = s0 + run * ago; fall[k + 31] = ago >= 0 && r.t > 0 ? 1 : 0; fall[k + 32] = r.kind; } }
  // the camera: just over the road, looking along it; outside a little higher and turned towards the sun
  const eye = [E.r[0] * -0.6 * o0 + E.u[0] * tkLerp(2.35, 3.5, o0), E.y + E.r[1] * -0.6 * o0 + E.u[1] * tkLerp(2.35, 3.5, o0), E.r[2] * -0.6 * o0 + E.u[2] * tkLerp(2.35, 3.5, o0)], far = tkFrame(land, se + 40), az = tkLerp(0.07, 0.25, out), el = tkLerp(0.105, 0.225, along);
  const sun = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], yaw = Math.atan2(far.x - x0 - eye[0], 40) * (1 - 0.35 * o0) + az * 0.4 * o0, pit = Math.atan2(far.y + 4.4 - eye[1], 40) * tkLerp(1, 0.55, o0) + 0.075 * o0, dir = [Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)], roll = tkFrame(land, se + 12).bank * 0.4;
  const fov0 = tkLerp(58, 66, o0), fov = asp >= 1.2 ? fov0 : Math.min(92, 2 * Math.atan(Math.tan(fov0 * Math.PI / 360) * Math.min(1.75, 1.35 / asp)) * 180 / Math.PI), pr = tkPersp(fov, asp, 0.3, 2600), vp = tkMul(pr, tkView(eye, dir, roll));
  const bk = tkFrame(land, se - 1), back = [eye[0] - (x0 - bk.x) * 1.1, eye[1] - (E.y - bk.y) * 1.1, eye[2] - 1.1], prev = tkMul(pr, tkView(back, dir, roll)), flip = Float32Array.of(1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1), vm = tkMul(vp, flip);
  const qF = tkFrame(land, se + 62), dF = [qF.x - x0 - eye[0], 62 - eye[2]], nF = Math.hypot(...dF), fo = [dF[0] / nF, dF[1] / nF, qF.y, 0]; // (the way the birds fly)
  // the crystal that leads, and its two small companions: they turn slowly on themselves; a kick only lights them
  const H = tkFrame(land, se + TKLEAD), put = (r, u, t) => [0, 1, 2].map(i => [H.x - x0, H.y, TKLEAD][i] + H.r[i] * r + H.u[i] * u + H.t[i] * t), axis = (r, u, t) => { const v = [0, 1, 2].map(i => H.r[i] * r + H.u[i] * u + H.t[i] * t), n = Math.hypot(...v); return v.map(x => x / n); }, oH = land.open(se + TKLEAD), up = tkLerp(4.1, 4.6, oH) + 0.12 * Math.sin(time * 0.9);
  const hp = [], ha = [], hs = []; for (const [len, off, dy, dt, w, w2, g, lean, ph] of [[5, 0, 0, 0, 0.92, 0.78, 1, 0.10, 0.35], [2.5, 1.75, -0.3, -0.6, 0.36, 0.30, 0.8, -0.22, 1.9], [1.9, -1.6, 0.35, -0.6, 0.36, 0.30, 0.8, 0.22, 0.1]]) { const ax = axis(lean, 1, 0.42), mid = put(off, up + dy + (off ? 0.14 * Math.sin(time * 1.1 + off) : 0), dt);
    hp.push(...mid.map((v, i) => v - ax[i] * len / 2), ph + time * (off ? 0.5 : 0.22)); ha.push(...ax, len); hs.push(w * 0.866, w2 * 0.9, (w + w2) * 0.44, g * (0.75 + 1.9 * kick)); }
  let wake = null; if (opt.waves && !still) { wake = TKA.wake; const n = 128; // the wakes: where the leading crystal has just been, as wide and as bright as its channel was loud at that moment
    for (let ch = 0; ch < 2; ch++) for (let i = 0; i < n; i++) { const ago = i / (n - 1) * 15.5, q = tkFrame(land, se + TKLEAD - 0.5 - ago), t = snd - (0.5 + ago) / V; let v = 0; if (on) { v = Math.max(0, Math.min(1, 1 + at(ch ? song.f.mR : song.f.mL, Math.max(0, t)) / 24)) ** 2; } else v = 0.45 + 0.3 * Math.sin(t * 5 + ch);
      const sg = ch ? -1 : 1, r = sg * (0.22 + 0.10 * ago + 0.006 * ago * ago), h = up - 1.1 + 0.05 * ago + 0.10 * Math.sin(t * 2.2 + ch * 2), k = (ch * n + i) * 4; for (let m = 0; m < 3; m++) wake[k + m] = [q.x - x0, q.y, TKLEAD - 0.5 - ago][m] + q.r[m] * r + q.u[m] * h; wake[k + 3] = v * Math.min(1, ago / 1.2) * (1 - tkStep(5, 14.5, ago)); } }
  const cell = (len, from) => { const i = Math.floor((se + from) / len); return [i, i * len - se]; }, meters = on ? [dbF(at(song.f.mL, snd)), dbF(at(song.f.mR, snd))] : [0.5 + 0.2 * Math.sin(snd * 2), 0.5 + 0.2 * Math.sin(snd * 2.3 + 1)], fogD = tkLerp(0.005, 0.0011, out);
  let anyOpen = false; for (let i = 0; i < 150; i += 6) if (P[i * 4 + 3] > 0.01) { anyOpen = true; break; }
  return { p0: base - se, path: P, rows: R, wake, k0, time, day, out, sun, glow: 1 + 0.9 * near, low: on ? Math.min(1, dr(at(song.f.low, snd)) * 0.5 + 0.5 * F.kick) : 0.4, lev: meters, anyOpen,
    fog: [fogD, tkLerp(0.03, 0.02, out), 0, tkLerp(0.97, 0.9, out)], key: [tkLerp(1.6, 3.2, day), tkLerp(1, 2, day), tkLerp(0.6, 1.1, day)], teeth: [+opt.tcrystal, 1, step, TKRN], px: 2 * Math.tan(fov * Math.PI / 360),
    view: { eye, vp, inv: tkInv(vp), clip: -1e6 }, mir: { eye: [eye[0], -eye[1], eye[2]], vp: vm, inv: tkInv(vm), clip: -0.02, up: 2 }, prev, blur: still ? 0 : tkLerp(0.8, 0.5, out), ...TKNIGHT,
    hero: { uHp: Float32Array.from(hp), uHa: Float32Array.from(ha), uHs: Float32Array.from(hs), uHt: [tkLerp(0.86, 1, oH), tkLerp(0.93, 0.88, oH), tkLerp(1, 0.76, oH), 1] },
    c0: cell(8, -32), c1: cell(16, -16), c2: cell(8, 0), c3: cell(190, 0), fall, fa: [2.2, 84, on && LY.cur && opt.lyr && opt.lpos !== 'top' ? 0.42 : 1, 0], gt, gates: G.length, flock, fo, turn: turn % 120, walls: opt.tspace === 'open' ? 0 : 60, isles: opt.tspace === 'valley' ? 0 : 42, rowsR: 64, show: { teeth: +opt.tcrystal > 0, bars: !!opt.bar, meters: !!opt.meters },
    thr: tkLerp(0.9, 1.25, day), post: [tkLerp(1.15, 0.86, day) * (1 + 0.5 * burst), tkLerp(0.055, 0.045, day) * (1 + 1.2 * burst), 0.45, 0.012], roll };
}

// ---------- the picture into the view. Quality: live, "auto" keeps to the frame rate by drawing fewer lines when frames come late; an export draws every line
const TKQ = { h: 1080, last: 0, sum: 0, n: 0, late: 0, fps: 0, from: 0, floor: 0 }, TKSTEPS = [540, 720, 900, 1080];
function tkPace() { // (called once a live frame) every 45 frames: how long they took; in auto one step down when more than a third came late (over 21 ms), and back up for good when that did not help (then the card is not what holds it up)
  const now = performance.now(), d = now - TKQ.last; TKQ.last = now; if (d > 250 || d <= 0) { TKQ.n = TKQ.late = TKQ.sum = 0; return; } TKQ.sum += d; TKQ.n++; if (d > 21) TKQ.late++; if (TKQ.n < 45) return;
  const ms = TKQ.sum / TKQ.n, bad = TKQ.late > 15, i = TKSTEPS.indexOf(TKQ.h); TKQ.fps = 1000 / ms; TKQ.n = TKQ.late = TKQ.sum = 0; if (opt.tquality !== 'auto') return;
  if (TKQ.from && ms > 0.93 * TKQ.from) { TKQ.h = TKSTEPS[i + 1]; TKQ.floor = i + 1; } else if (bad && i > TKQ.floor) { TKQ.h = TKSTEPS[i - 1]; TKQ.from = ms; return; } TKQ.from = 0;
}
let tkRoll = 0;
function tkBack() {
  const vw = VX1 - VX0, vh = VY1 - VY0; if (!xp) tkPace();
  if (!tkInit(!!xp)) { const g = ctx.createLinearGradient(0, VY0, 0, VY1); g.addColorStop(0, '#04060F'); g.addColorStop(0.62, '#16204A'); g.addColorStop(0.68, '#C98A5C'); g.addColorStop(0.7, '#0A1026'); g.addColorStop(1, '#04060F'); ctx.fillStyle = g; ctx.fillRect(VX0, VY0, vw, vh); // (no WebGL2, or not ready yet: a plain sky; with the first, a word on why)
    if (TK.bad) { ctx.save(); ctx.fillStyle = TKL.soft; ctx.font = lyrFont(26, tr('x_tknone')); ctx.textAlign = 'center'; ctx.fillText(tr('x_tknone'), W / 2, H * 0.84); ctx.font = `18px ${MONO}`; ctx.fillText(TK.bad.replace(/\s+/g, ' ').slice(0, 160), W / 2, H * 0.84 + 40); ctx.restore(); } return; }
  const top = xp ? 4096 : opt.tquality === 'auto' ? TKQ.h : +opt.tquality, h = Math.max(16, Math.round(Math.min(vh * VS, top, 4096 * vh / vw))), w = Math.max(16, Math.round(h * vw / vh)), S = tkScene(vw / vh); tkRoll = S.roll;
  tkDraw(S, w, h); ctx.drawImage(TK.cv, VX0, VY0, vw, vh);
}
function tkInk(str, x, y, px, col, a = 1) { // words on the picture: a soft dark line round them in place of a panel behind
  ctx.lineJoin = 'round'; ctx.globalAlpha = a * a; ctx.strokeStyle = 'rgba(8,14,40,0.16)'; ctx.lineWidth = px * 0.42; ctx.strokeText(str, x, y); ctx.lineWidth = px * 0.24; ctx.strokeText(str, x, y); ctx.lineWidth = px * 0.1; ctx.strokeStyle = 'rgba(8,14,40,0.34)'; ctx.strokeText(str, x, y); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillText(str, x, y); ctx.globalAlpha = 1;
}
function tkType() { // the corners: cover, title and artist at the top left; tempo and loudness at the top right
  if (narrow()) return; const sp = 'letterSpacing' in ctx, pic = opt.disc !== 'off' && song && discPic(); ctx.save(); ctx.textBaseline = 'alphabetic'; let x = 110;
  if (pic) { const D = DISC.corner, k = 44 / D.r, keep = [opt.disc, opt.dcap]; opt.disc = 'corner'; opt.dcap = 0; ctx.save(); ctx.translate(x + 54, 122); ctx.scale(k, k); ctx.translate(-D.x, -D.y); try { disc('corner'); } finally { [opt.disc, opt.dcap] = keep; ctx.restore(); } x += 138; }
  if (NOW && NOW.title) { const ar = NOW.artist || ''; ctx.textAlign = 'left'; if (sp) ctx.letterSpacing = '3px'; ctx.font = skFont(34, 500); tkInk(lkClip(NOW.title, 900), x, ar ? 118 : 134, 34, T.fg); if (ar) { if (sp) ctx.letterSpacing = '2px'; ctx.font = skFont(22, 400); tkInk(lkClip(ar, 800), x, 154, 22, TKL.soft); } }
  if (opt.loud) { const x1 = W - 110, bpm = F && song && song.map ? song.map.bpm : idleMap().bpm; ctx.textAlign = 'right'; if (sp) ctx.letterSpacing = '2px'; ctx.font = skFont(34, 500); tkInk(String(Math.round(bpm)), x1 - 74, 118, 34, T.fg); ctx.font = skFont(20, 400); tkInk('BPM', x1, 118, 20, TKL.soft);
    if (F && song && song.loud) { const l = loudAt(F.tt).s; ctx.font = skFont(24, 500); tkInk(isFinite(l) && l > -70 ? l.toFixed(1).replace('-', '−') : '--', x1 - 74, 154, 24, T.fg); ctx.font = skFont(20, 400); tkInk('LUFS', x1, 154, 20, TKL.soft); } }
  if (sp) ctx.letterSpacing = '0px';
  if (opt.tstat === 'on' && !xp) { ctx.font = `22px ${MONO}`; ctx.textAlign = 'right'; tkInk(`${Math.round(TKQ.fps)} fps · ${TK.cv ? TK.cv.width + '×' + TK.cv.height : '-'}`, W - 110, 200, 22, TKL.gold); }
  ctx.restore();
}
function tkScope() { // the vectorscope: small, under the numbers
  const cx = W - 180, cy = 320, R = 84, N = 360, gn = R * 0.6; ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = T.faint + '0.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -R); ctx.lineTo(R, 0); ctx.lineTo(0, R); ctx.lineTo(-R, 0); ctx.closePath(); ctx.moveTo(0, -R); ctx.lineTo(0, R); ctx.stroke(); ctx.fillStyle = TKL.gold; ctx.globalAlpha = 0.85; ctx.beginPath();
  for (let i = 0; i < N; i++) { let l, r; if (F) { const j = Math.floor((F.tt - 0.04 * (1 - i / N)) * song.sr); l = song.chL[j] || 0; r = song.chR[j] || 0; } else { const u = (tkStill() ? 0 : idleSec) - 0.6 * (1 - i / N); l = 0.5 * Math.sin(TAU * 1.3 * u); r = 0.5 * Math.sin(TAU * 1.3 * u + 1.1); } const x = (r - l) * gn, y = -(l + r) * gn, m = (Math.abs(x) + Math.abs(y)) / R, k = m > 1 ? 1 / m : 1; ctx.rect(x * k - 1.6, y * k - 1.6, 3.2, 3.2); } ctx.fill(); ctx.restore();
}
function tkLyr() { // the lyrics low over the road, leaning a little with it; the same rows, timing and settings as the player's own (32-lyrics.js), without the shade behind them
  const L = LY.cur, tt = songT() - L.off / 1000, ls = L.lines; let i = -1, lo = 0, hi = ls.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (ls[m].t <= tt) { i = m; lo = m + 1; } else hi = m - 1; }
  const px = LYSZ[opt.lsize] || 46, ps = Math.round(px * opt.lscale / 100), top = opt.lpos === 'top', maxW = narrow() ? 2 * XHALF - 120 : top ? 1120 : 1600, y0 = top ? 214 + px * 0.5 : 1120 + px * 0.5, yS = y0 + px * 0.72, age = i >= 0 ? tt - ls[i].t : 0, e = Math.min(1, age / 0.22), ease = 1 - (1 - e) * (1 - e), sp = 'letterSpacing' in ctx;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.translate(W / 2, y0); if (!top) ctx.rotate(-tkRoll * 0.5); ctx.translate(-W / 2, -y0);
  const line = (str, size, y, a, col) => { if (!str || a <= 0.01) return 0; if (sp) ctx.letterSpacing = size * 0.06 + 'px'; const [p, s, w] = lyrFit(str, size, maxW); ctx.font = lyrFont(p, s); tkInk(s, W / 2, y, p, col, a); return w; };
  const p0 = i >= 1 ? lyrRows(ls[i - 1]) : []; if (p0.length && e < 1) { line(p0[0], px, y0 - ease * px * 0.35, 1 - ease, T.fg); line(p0[1], ps, yS - ease * px * 0.35, (1 - ease) * 0.8, TKL.soft); }
  const cur = i >= 0 ? ls[i] : null, rise = (1 - ease) * px * 0.3, rows = lyrRows(cur);
  if (rows.length) { const w = line(rows[0], px, y0 + rise, ease, T.fg), end = i + 1 < ls.length ? ls[i + 1].t : song.dur, u = Math.min(1, Math.max(0, age / Math.max(0.1, end - cur.t))); ctx.globalAlpha = ease * 0.85; ctx.fillStyle = TKL.gold; ctx.fillRect(W / 2 - w / 2, y0 + rise + px * 0.24, w * u, 2);
    for (let j = 1; j < rows.length; j++) line(rows[j], ps, yS + rise + 6 + (j - 1) * ps * 1.25, ease * 0.9, TKL.soft); }
  const nx = ls.slice(i + 1).find(l => lyrRows(l).length), yN = rows.length > 1 ? yS + rise + 6 + (rows.length - 1) * ps * 1.25 : yS + 6; if (nx && nx.t - tt < 12 && (top || lyrBlock().preview)) line(lyrRows(nx)[0], ps, yN, (rows.length > 1 ? 0.4 : 0.55) * Math.min(1, (12 - (nx.t - tt)) / 2), TKL.soft);
  if (sp) ctx.letterSpacing = '0px'; ctx.restore();
}

// ---------- into the player: the look's functions (74-look.js), the lyrics, the settings window (61, 85)
lookOn = (prev => function () { if (WE || opt.look !== 'crystal') return prev(); if (LOOK.on !== TKL) { Object.assign(A, TKL.acc); LOOK.on = TKL; } T = TKL.theme; return TKL; })(lookOn);
lookBack = (prev => function () { return tkOn() ? tkBack() : prev(); })(lookBack);
lookFront = (prev => function () { return tkOn() ? undefined : prev(); })(lookFront);
lookBursts = (prev => function () { return tkOn() ? undefined : prev(); })(lookBursts);
lookType = (prev => function () { return tkOn() ? tkType() : prev(); })(lookType);
lookScope = (prev => function () { return tkOn() ? tkScope() : prev(); })(lookScope);
lookFont = (prev => function (px, sc) { return tkOn() ? skFont(px, 500, sc) : prev(px, sc); })(lookFont);
if (typeof lookSubj === 'function') lookSubj = (prev => function () { return tkOn() ? true : prev(); })(lookSubj); // (a logo of one's own has no place in this look yet)
lyrLayer = (prev => function () { return tkOn() ? tkLyr() : prev(); })(lyrLayer);
lookPanel = (prev => function () { prev(); if (!panelEl.innerHTML || !pGet('o_lookset') || pGet('o_crystalset')) return;
  const row = (id, ctl, out = '') => `<label><span>${tr('l_' + id)}</span>${ctl}<output id="v_${out}"></output></label>`, sel = (id, pre) => row(id, `<select id="o_${id}">${PCHO[id].map(k => `<option value="${k}">${I18N.en['o_' + pre + k] ? tr('o_' + pre + k) : k}</option>`).join('')}</select>`), sl = id => row(id, `<input type="range" id="o_${id}" min="${PNUM[id][0]}" max="${PNUM[id][1]}" step="0.05">`, id);
  pGet('o_lookset').insertAdjacentHTML('afterend', `<div id="o_crystalset">${sel('tspace', 'ts_')}${sl('tspeed')}${sl('tcrystal')}${sel('tquality', 'tq_')}${sel('tstat', 'tn_')}${sel('tfall', 'tn_')}</div>`);
  for (const k of ['tspace', 'tquality', 'tstat', 'tfall']) pGet('o_' + k).addEventListener('change', e => { setOpt(k, e.target.value); e.target.blur(); }); for (const k of ['tspeed', 'tcrystal']) pGet('o_' + k).addEventListener('input', e => setOpt(k, e.target.value)); })(lookPanel);
lookSync = (prev => function () { prev(); const $ = id => pGet('o_' + id); if (!$('look') || !$('crystalset') || !$('lookset')) return; $('crystalset').hidden = opt.look !== 'crystal'; if (opt.look === 'crystal') { $('lookset').hidden = true; if ($('starset')) $('starset').hidden = true; }
  for (const k of ['tspace', 'tquality', 'tstat', 'tfall']) $(k).value = opt[k]; for (const k of ['tspeed', 'tcrystal']) { if (pDoc().activeElement !== $(k)) $(k).value = opt[k]; const o = pGet('v_' + k); if (o) o.textContent = Math.round(opt[k] * 100) + '%'; } })(lookSync);
// one sky for day and night, so one dress: whatever reads the light or dark choice reads dark while this look is the one drawn (the seek bar, the lyrics' second rows, the
// settings window, the media keys' picture, the words handed to AE and Blender). The choice itself is kept for the other looks: here T and the window's two buttons leave it alone
const tkDark = f => function (...a) { if (WE || opt.look !== 'crystal') return f.apply(this, a); const was = light; light = false; try { return f.apply(this, a); } finally { light = was; } };
const tkKeyT = () => { const el = document.getElementById('keys'); if (WE || !el || !el.querySelector) return; let s = el.querySelector('.tkt'); // (the key line's word on T, faint in this look)
  if (!s) { const b = Array.from(el.querySelectorAll('b')).find(x => x.textContent === 'T'); if (!b || !b.nextSibling) return; s = document.createElement('span'); s.className = 'tkt'; const w = b.nextSibling; b.before(s); s.append(b, w); }
  const on = opt.look === 'crystal'; s.style.opacity = on ? '0.35' : ''; s.title = on ? tr('x_crystal') : ''; };
render = tkDark(render); msArt = tkDark(msArt); brWords = tkDark(brWords); cropDraw = tkDark(cropDraw);
pwSkin = (prev => function () { prev(); if (WE || !panelEl.querySelector) return; const on = opt.look === 'crystal'; tkKeyT(); if (on && panelEl.classList) panelEl.classList.add('look-default'); // (the window has no dress of its own for this look yet: the standard one)
  for (const b of panelEl.querySelectorAll('.pwmodes button')) { b.disabled = on; b.title = on ? tr('x_crystal') : ''; } })(tkDark(pwSkin));
applyLang = (prev => function () { prev(); tkKeyT(); })(applyLang);
{ const was = onKey; onKey = function (e) { const keep = light, here = !WE && opt.look === 'crystal'; was(e); if (here) light = keep; }; if (!WE && typeof removeEventListener === 'function') { removeEventListener('keydown', was); addEventListener('keydown', onKey); } }
PWEMB.crystal = '<svg viewBox="0 0 40 40" fill="none" stroke-width="1.8" stroke-linejoin="round"><path stroke="#9FD4FF" d="M20 4 28 15v11l-8 10-8-10V15ZM12 15l8 4 8-4M20 19v17M12 26l8-7 8 7"/></svg>';
LCAT.crystal = () => [['track', 'lw_track', 'shard', [['lw_g_land', ['tspace', 'tspeed', '~x_crystal']], ['lw_g_pict', ['tquality', 'tstat']]]],
  ['spectrum', 'lw_road', 'bars', [['lw_g_road', ['tcrystal', 'tfall', 'bar', 'meters', 'waves']], ['lw_g_corner', ['loud', 'scope']], LCFX]], ['disc', 'lw_disc', 'disc', [['lw_g_where', ['disc', 'dstyle', 'dhole']], ['lw_g_spin', ['spin', 'rpm']], ['lw_g_pic', ['dsrc', '@imgpick,imgclear,crop', '%dinfo', '~x_disc']]]], LCWORDS];
LCNAME.crystal = { bar: 'lw_c_bar', meters: 'lw_c_meters', waves: 'lw_c_waves', loud: 'lw_c_loud' }; Object.assign(LCW, { tspace: 'o_ts_', tstat: 'o_tn_', tfall: 'o_tn_', tquality: { auto: 'o_tq_auto', 540: 'o_tq_540', 720: 'o_tq_720', 900: 'o_tq_900', 1080: 'o_tq_1080', 1440: 'o_tq_1440' } });
for (const l in TKT) for (const k of PCHO.tquality.slice(1)) I18N[l]['o_tq_' + k] = k;
if (!WE) { // the settings were read, and each look's own set put in place, before this part added the look: do both again for it
  const raw = lcRaw(); let flat = {}; try { flat = JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (e) { /* none yet, or storage off */ }
  const mine = raw && raw.looks.crystal, moved = raw && LOOKS.every(l => l === 'crystal' || JSON.stringify(raw.looks[l]) === JSON.stringify(lcFix(l, flat))); // (moved: every look has just been given the one set kept before, so this one gets it too; else it starts at its defaults)
  LC.looks.crystal = lcFix('crystal', mine || (moved ? flat : {})); if (!mine) lcStore(['crystal']); for (const k of ['tspace', 'tspeed', 'tcrystal', 'tquality', 'tstat', 'tfall']) { opt[k] = pFix(k, q.has(k) ? q.get(k) : LC.looks.crystal[k]); if (q.has(k)) LC.url.add(k); }
  if (pFix('look', q.has('look') ? q.get('look') : flat.look) === 'crystal') { opt.look = 'crystal'; lcLive(); }
  if (window.lyraBridge && window.lyraBridge.look) { const prev = window.lyraBridge.look; window.lyraBridge.look = async function (a = {}) { const r = await prev.call(this, a); if (opt.look === 'crystal') { r.palette = 'day and night'; r.spectrum = 'road'; } if (r.settings) Object.assign(r.settings, { tspace: opt.tspace, tspeed: opt.tspeed, tcrystal: opt.tcrystal, tquality: opt.tquality, tstat: opt.tstat, tfall: opt.tfall }); return r; }; }
}
