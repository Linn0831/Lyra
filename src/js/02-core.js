const WE = !!window.LYRA_WE || q.get('we') === '1'; // the Wallpaper Engine build
const LANGS = LANGN.map(l => l[0]);
function langOf(tag) { // a language tag -> one of LANGS (else en): Chinese by script (Hans / Hant), else by region (TW, HK, MO: Traditional);
  // the others by their first part (pt-BR, pt-PT: pt; in: the old code for Indonesian)
  const s = String(tag || '').toLowerCase().replace(/_/g, '-'), p = s.split('-')[0];
  if (p === 'in') return 'id';
  if (p !== 'zh') return LANGS.includes(p) ? p : 'en';
  if (/-hans(-|$)|^zh-chs$/.test(s)) return 'zh-Hans';
  return /-hant(-|$)|-(tw|hk|mo)(-|$)|^zh-cht$/.test(s) ? 'zh-Hant' : 'zh-Hans';
}
let LANG = 'en'; // the language in use: opt.lang, or the browser's while that is auto
const tr = k => I18N[LANG][k] !== undefined ? I18N[LANG][k] : I18N.en[k] !== undefined ? I18N.en[k] : k;
let t = q.has('t') ? parseFloat(q.get('t')) : 0.3;
// ?solo=1: foreground only. The public layer key "logo" refers to the procedural spectrum.
// with no song the loop runs by default (mostly whole, a glitch burst every ~3 s); ?t= is a still, ?anim=0 stops it
let solo = q.has('solo'), guides = q.get('guides') === '1', anim = q.get('anim') === '1' || (!q.has('t') && q.get('anim') !== '0'), light = q.get('theme') === 'light';
if (!q.has('t') && !WE) document.getElementById('hud').hidden = false;
if (WE) document.body.classList.add('we');
let F = null; // the song's features at the current song time (null: no song, the v5 sine motion)
const A = { violet: '#5B49E6', violetL: '#9A8CFF', magenta: '#F2479F', cyan: '#12B6F0' };
const themes = {
  dark: { bg: '#0B0C18', fg: '#F4F4FA', faint: 'rgba(255,255,255,', axis: '#1B1840' },
  light: { bg: '#F1F1EF', fg: '#14152B', faint: 'rgba(20,21,43,', axis: '#E2DEF8' },
};
const MONO = 'Consolas, monospace';
let cv = document.getElementById('c'), ctx = cv.getContext('2d'); // (let: a video export draws into its own canvas)
// the view: the 2560 x 1440 composition drawn at VS, offset VOX / VOY on the canvas; VX0..VX1 / VY0..VY1 is the canvas in composition
// pixels (the backdrop fills it). The player's canvas is the composition; the wallpaper's is the screen, the composition fitted inside
let VS = 1, VOX = 0, VOY = 0, VX0 = 0, VY0 = 0, VX1 = W, VY1 = H;
function fitView() {
  const dpr = devicePixelRatio || 1, cw = Math.max(1, Math.round(innerWidth * dpr)), ch = Math.max(1, Math.round(innerHeight * dpr));
  if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  VS = Math.min(cw / W, ch / H); VOX = (cw - W * VS) / 2; VOY = (ch - H * VS) / 2;
  VX0 = -VOX / VS; VY0 = -VOY / VS; VX1 = W + VOX / VS; VY1 = H + VOY / VS;
}
// an export frame (w x h) in a shape: wide is the composition (16:9); tall (9:16) and square (1:1) show its middle, XHALF either side of
// the centre, as wide as the frame, with the backdrop carried on above and below. In those two the things at the composition's edges
// (stereo meters, loudness readout, vectorscope, print marks, the corner disc) are left out: narrow() says so to the layers
const XHALF = 740, XSHAPES = ['wide', 'tall', 'square'];
const narrow = () => !!(xp && (xp.shape === 'tall' || xp.shape === 'square'));
function frameView(w, h, shape) {
  if (shape !== 'tall' && shape !== 'square') { VS = w / W; VOX = VOY = 0; VX0 = 0; VY0 = 0; VX1 = W; VY1 = H; return; }
  VS = Math.min(w / (2 * XHALF), h / H); VOX = (w - W * VS) / 2; VOY = (h - H * VS) / 2;
  VX0 = -VOX / VS; VY0 = -VOY / VS; VX1 = VX0 + w / VS; VY1 = VY0 + h / VS;
}
const wave = (k, ph = 0) => 0.5 + 0.5 * Math.sin(TAU * (k * t + ph));
const grad = (g, x0, y0, x1, y1, stops) => { const r = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => r.addColorStop(i / (stops.length - 1), c)); return r; };
let T;

