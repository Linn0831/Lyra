// ---------- player effects: ?fx=blur@back:0.4;invert@logo:1;static@all:0.2 or setOpt('fx', '...') ----------
const FXDEF = {
  static: { scope: 'all', strength: 0.24, en: 'TV static opacity', zh: '雪花屏不透明度' },
  invert: { scope: 'all', strength: 1, en: 'Colour inversion', zh: '色反程度' },
  blur: { scope: 'back', strength: 0.4, en: 'Blur radius, up to 48 composition pixels', zh: '模糊半径，最大 48 构图像素' },
  scan: { scope: 'all', strength: 0.4, en: 'Scanline darkness, with a faint band rolling down every 8 s', zh: '扫描线深浅，带一条每 8 秒下移一遍的淡亮带' },
  glitch: { scope: 'all', strength: 0.5, en: 'Slice shift, up to 12% of the width; new slices on each kick', zh: '错位幅度，最大画面宽度的 12%；每个鼓点换一次' },
};
const FXSCOPES = ['back', 'logo', 'all']; // drawing order, then the order in the string inside each scope
function fxDescribe() {
  return { syntax: 'name[@scope][:strength];...', scopes: FXSCOPES.slice(), strength: [0, 1], effects: JSON.parse(JSON.stringify(FXDEF)) };
}
function fxParse(value) {
  const out = [];
  for (const item of value.split(';')) {
    const m = /^([a-z]+)(?:@([a-z]+))?(?::(-?(?:\d+\.?\d*|\.\d+)))?$/.exec(item.trim().toLowerCase());
    if (!m || !Object.hasOwn(FXDEF, m[1])) continue;
    const name = m[1], def = FXDEF[name], scope = m[2] || def.scope;
    const strength = m[3] === undefined ? def.strength : Math.round(Math.min(1, +m[3]) * 1000) / 1000;
    if (FXSCOPES.includes(scope) && strength > 0) out.push({ name, scope, strength });
  }
  return out;
}
function fxNorm(value) {
  return fxParse(value).map(f => f.name + '@' + f.scope + ':' + f.strength).join(';');
}
let fxKey = '', fxGroups;
function fxStack() { // read opt.fx after a URL override, setOpt or the panel's reset, parse once per change
  if (!opt.fx || WE) return null;
  if (fxKey !== opt.fx) {
    fxKey = opt.fx; fxGroups = { back: [], logo: [], all: [] };
    for (const f of fxParse(fxKey)) fxGroups[f.scope].push(f);
  }
  return fxGroups;
}

// ---------- settings (P opens the panel): kept in localStorage, a URL param of the same name overrides ----------
// meter=N/D (N 2-7, D 4 | 8), group=3+3 (empty: each beat, 6/8 3+3, 7/8 2+2+3 ...), sub=8 | 16 | t (three steps a beat),
// bpm=auto | 40-300, offset=ms of the first downbeat (+-250), sens (gain on the levels, 1 = as analysed), shatter (how far the
// pieces fly), travel (radial displacement), frame (the kick that tints the block frames), width (the particles' spread),
// idle (bars broken, then as many whole; 0: round 3's short bursts), meters / waves / bar / loud / particles = 0 | 1,
// marks = 0 | 1: the print marks in the four corners (the code strips at the top, the marks at the foot), off unless set: they ran under
// the page's status line when it shows (Linn 2026-12-21, "可以试试去掉"),
// dbline = 0 | 1: the 0 dB dashes and label beside the waveforms (off unless set: Linn 2026-12-20, "0db这块其实不太好看,暂时可以选择去掉"),
// lang=auto | en | zh-Hans | zh-Hant (auto: the browser's language; zh-CN, zh-TW ... are understood too, every other language is English;
// Linn 2026-12-20: "语言暂时先只作繁体简体,还有英文");
// waterfall / ring / scope = 0 | 1: the extras (round 6, off by default: the spectrum waterfall, the spectrum ring round the dial, the vectorscope);
// disc = corner | dial | behind | off, dstyle = picture | label, spin = auto | 33 | 45 | man | 0, dcap = 0 | 1, dsrc = cover | image: the disc (round 7);
// rpm = 1-78: the disc's speed when spin = man, dhole = 0 | 1: its spindle hole, crop = x,y,s: the circle cut from its picture (renders) (round 9);
// lyr = 0 | 1, lpos = low | top, lsize = s | m | l: the lyrics; xfade = 0-60: the playlist's crossfade in seconds (round 8; round 9: any length
// up to a minute, 8 unless set); hist = 0 | 1: the play history (round 9); xfunit = s | bar: the crossfade's length in seconds (xfade) or in
// bars (xfbars = 1-32 bars of the ending song, from its downbeat to its end), xfdip = 0-60: how many dB either song may dip at most during it
// (60: a full fade, as before; 6: both stay within 6 dB of full level) (the groundwork, 2026-12-16).
// opt holds the settings in force. Since 2026-12-23 each look keeps its own (all but the ones every look shares: LCSHARED), and opt takes them
// when the look changes: 77-look-config.js, where a look's settings are also a file of lines to read, change, export and import.
// The Wallpaper Engine build keeps nothing in the browser: its settings are WE's user properties (WEPROPS, weProp)
const PDEF = { meter: '4/4', group: '', sub: '16', bpm: 'auto', offset: 0, sens: 1, shatter: 1, travel: 0.5, frame: 0.68, width: 1, idle: 1,
  meters: 1, waves: 1, dbline: 0, bar: 1, loud: 1, particles: 1, marks: 0, lang: 'auto', waterfall: 0, ring: 0, scope: 0,
  disc: 'corner', dstyle: 'picture', spin: 'auto', rpm: 16, dhole: 1, dcap: 1, dsrc: 'cover', lyr: 1, lpos: 'low', lsize: 'm', xfade: 8, xfunit: 's', xfbars: 4, xfdip: 60, hist: 1, fx: '',
  subj: 'on', subjsize: 1100, subjy: 0, subjtint: 'fg', subjpulse: 0.4, lshow: 3, lorder: '', lscale: 65,
  g3: 'off', g3pos: 'back', g3stars: 1, g3bars: 1, g3form: 'auto', g3dome: 1, g3planet: 1, g3galaxy: 1, g3floor: 1, g3solids: 1, g3streaks: 1, g3candy: 1, g3cplanet: 1, g3ribbon: 1, g3model: 1, g3yaw: 0, g3pitch: 14, g3dist: 9, g3fov: 45, g3h: 0.6, g3spin: 3, g3push: 0.5, g3amt: 1, g3msize: 1, g3anim: 'loop', g3abars: 4, g3clip: 1 }; // (lyrics in several languages: 73-lyrics-lang.js) // (the groundwork: the subject, 72-subject.js)
const PNUM = { offset: [-250, 250], sens: [0.25, 4], shatter: [0, 2], travel: [0, 1.2], frame: [0.3, 1], width: [0, 3], rpm: [1, 78], xfade: [0, 60], xfbars: [1, 32], xfdip: [0, 60], subjsize: [200, 2400], subjy: [-400, 400], subjpulse: [0, 1], lshow: [1, 4], lscale: [30, 100],
  g3yaw: [-360, 360], g3pitch: [-80, 80], g3dist: [2, 60], g3fov: [15, 110], g3h: [-10, 10], g3spin: [-45, 45], g3push: [0, 2], g3amt: [0, 1], g3msize: [0.1, 10], g3abars: [0.25, 64], g3clip: [1, 32] }; // (the 3D layer: 80-gl3d.js)
const PDISC = { disc: ['corner', 'dial', 'behind', 'off'], dstyle: ['picture', 'label'], spin: ['auto', '33', '45', 'man', '0'], dsrc: ['cover', 'image'] };
const PCHO = { lpos: ['low', 'top'], lsize: ['s', 'm', 'l'], xfunit: ['s', 'bar'], subj: ['on', 'off'], subjtint: ['fg', 'own'], g3: ['off', 'on'], g3pos: ['back', 'front'], g3form: ['auto', 'rings', 'strings'], g3anim: ['loop', 'bars', 'off'] }; // (round 8: lyrics)
const PSHOW = ['meters', 'waves', 'dbline', 'bar', 'loud', 'particles', 'marks', 'dcap', 'lyr', 'dhole', 'hist'], PEXTRA = ['waterfall', 'ring', 'scope'], P3B = ['g3stars', 'g3bars', 'g3model', 'g3dome', 'g3planet', 'g3galaxy', 'g3floor', 'g3solids', 'g3streaks', 'g3candy', 'g3cplanet', 'g3ribbon'], IDLES = [0, 0.5, 1, 2, 4], PKEY = 'lyra';
function pFix(k, v) { // a stored, typed or URL value -> a valid one (else the default)
  const d = PDEF[k];
  if (v === undefined || v === null || String(v).trim() === '') return d;
  v = String(v).trim();
  if (k === 'fx') return WE ? '' : fxNorm(v);
  if (k === 'meter') return /^[2-7]\/(4|8)$/.test(v) ? v : d;
  if (k === 'group') return /^[1-7](\+[1-7])*$/.test(v) ? v : d;
  if (k === 'sub') return ['8', '16', 't'].includes(v) ? v : d;
  if (k === 'bpm') { const x = parseFloat(v); return x >= 40 && x <= 300 ? Math.round(x * 10) / 10 : 'auto'; }
  if (k === 'lorder') return /^[A-Za-z0-9_,-]{0,80}$/.test(v.replace(/\s+/g, '')) ? v.replace(/\s+/g, '') : d;
  if (k === 'idle') return IDLES.includes(parseFloat(v)) ? parseFloat(v) : d;
  if (k === 'lang') return v.toLowerCase() === 'auto' ? 'auto' : /^(en|de|es|fr|id|in|it|ja|ko|pl|pt|ru|th|tr|vi|zh)([-_]|$)/i.test(v) ? langOf(v) : d;
  if (PDISC[k]) { v = v.toLowerCase(); if (k === 'disc' && (v === '0' || v === 'false')) v = 'off'; return PDISC[k].includes(v) ? v : d; }
  if (k === 'g3form' && String(v).toLowerCase() === 'bars') return 'rings'; // (the pillars are no longer offered: 83-gl3d-forms.js)
  if (PCHO[k]) { v = v.toLowerCase(); return PCHO[k].includes(v) ? v : d; }
  if (PSHOW.includes(k) || P3B.includes(k) || PLOOKB.includes(k)) return v === '0' || v === 'false' ? 0 : 1;
  if (PEXTRA.includes(k)) return v === '1' || v === 'true' || v === 1 || v === true ? 1 : 0;
  const x = parseFloat(v); if (isNaN(x)) return d;
  const y = Math.min(PNUM[k][1], Math.max(PNUM[k][0], x)); return ['xfade', 'xfbars', 'xfdip', 'subjsize', 'subjy', 'lshow', 'lscale', 'g3clip'].includes(k) ? Math.round(y) : k === 'rpm' ? Math.round(y * 10) / 10 : k.startsWith('g3') ? Math.round(y * 1000) / 1000 : y;
}
// the looks (74-look.js): look default | cute, and the cute look's own settings
Object.assign(PDEF, { look: 'default', kvfit: 'full', cspec: 'auto', cbadge: 'moon', csparkle: 0.6, cbubble: 0.6, kvmove: 0.5, cinst: 1, cnotes: 1 }); Object.assign(PNUM, { csparkle: [0, 1], cbubble: [0, 1], kvmove: [0, 1] });
const PLOOKB = ['cinst', 'cnotes']; // (the cute look's music in the clouds, 0 | 1: 75-look-notes.js)
Object.assign(PCHO, { look: ['default', 'cute'], kvfit: ['full', 'card'], cspec: ['auto', 'ring', 'bars', 'both', 'off'], cbadge: ['moon', 'candy'] });
let savedFx = '';
const lookFirst = keys => keys.includes('look') ? ['look', ...keys.filter(k => k !== 'look')] : keys; // (several settings at once: the look brings in its own settings, so it goes before the rest)
const opt = (() => { let s = {}; if (!WE) try { s = JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (e) { /* none yet, or storage off */ }
  if (s.rpm === undefined && String(s.xfade) === '4') delete s.xfade; // (settings kept before round 9: round 8's default crossfade, 4 s, follows the new one)
  savedFx = pFix('fx', s.fx);
  const o = {}; for (const k in PDEF) o[k] = pFix(k, q.has(k) ? q.get(k) : s[k]); return o; })();
const LC = { on: false, looks: {}, undo: null, url: new Set() }; // each look's own settings (77-look-config.js fills it once every look is known)
const optSave = () => { if (!WE) try { localStorage.setItem(PKEY, JSON.stringify({ ...opt, fx: savedFx })); } catch (e) { /* storage off */ } if (LC.on) lcKeep(); };
// the meter: n beats of unit d (4: quarters, 8: eighths) in groups (each group's first beat is a beat of the bar: 6/8 = 3+3
// counts two), each beat cut into steps (8th, 16th or a triplet). The clock counts quarter notes, the tempo's beat
let MET = null;
function meter() {
  const key = opt.meter + opt.group + opt.sub; if (MET && MET.key === key) return MET;
  const [n, d] = opt.meter.split('/').map(Number);
  let g = opt.group ? opt.group.split('+').map(Number) : null;
  if (!g || g.reduce((a, b) => a + b, 0) !== n) g = d === 4 ? Array(n).fill(1) : { 2: [2], 3: [3], 4: [2, 2], 5: [3, 2], 6: [3, 3], 7: [2, 2, 3] }[n];
  const per = opt.sub === 't' ? 3 : +opt.sub / d, steps = n * per, acc = new Uint8Array(steps); // per: steps a beat; acc 3 downbeat, 2 group, 1 beat
  for (let u = 0, gi = 0, gs = 0; u < n; u++) { acc[u * per] = u === gs ? 2 : 1; if (u === gs) gs += g[gi++]; }
  acc[0] = 3;
  const plain = g.every(x => x === (d === 4 ? 1 : n));
  return MET = { key, n, d, g, per, steps, acc, qBar: n * 4 / d, qStep: 4 / d / per, label: `${n}/${d}` + (plain ? '' : ` ${g.join('+')}`) };
}

