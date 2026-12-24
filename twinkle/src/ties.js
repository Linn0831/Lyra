// What the player's parts ask for and this page has no use for: the settings kept in the browser, other looks, the 3D layer, the wallpaper, exports.
const W = 2560, H = 1440, LOOP = 12, TAU = Math.PI * 2, D45 = Math.PI / 4, q = new URLSearchParams('look=cute&theme=dark&waterfall=1&scope=1');
const WE = false, LANGN = [['en']], I18N = { en: {} }, RMQ = matchMedia('(prefers-reduced-motion: reduce)'), NOW = { title: '', artist: '' };
let song = null, idleSec = 0, xp = null; const songOn = () => !!song, live = null, g3Cam = null, discPic = () => null;
const FXDEF = {}, PKEY = 'twinkle.look', localStorage = { getItem: () => null, setItem() {} };
const fxBuffers = {};
function fxBuffer(key, w, h) { let g = fxBuffers[key]; if (!g || g.canvas.width !== w || g.canvas.height !== h) g = fxBuffers[key] = mk(w, h).getContext('2d'); return g; }
function barOf(tt) { const m = meter(), qp = beatPos(tt - opt.offset / 1000, song.map) - song.map.first, bar = Math.floor(qp / m.qBar); return [bar + 1, Math.floor((qp - bar * m.qBar) / (4 / m.d)) + 1]; }
