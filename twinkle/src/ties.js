// What the player's parts ask for and this page has no use for: the settings kept in the browser, other looks, a cover, a model, the wallpaper, exports.
// The settings are the cute look's own, by night, with the 3D layer and the waterfall on.
const W = 2560, H = 1440, LOOP = 12, TAU = Math.PI * 2, D45 = Math.PI / 4, q = new URLSearchParams('look=cute&theme=dark&g3=on&waterfall=1');
const WE = false, LANGN = [['en']], I18N = { en: {} }, RMQ = matchMedia('(prefers-reduced-motion: reduce)'), NOW = { title: '', artist: '' };
let song = null, idleSec = 0, xp = null; const songOn = () => !!song, live = null, QCLEAR = false, discPic = () => null, disc = () => {}, lkDisc = () => {}, SUBJ = { pic: null };
const G3M = { mod: null }, g3ModelGpu = null, g3Fit = null, g3ClipAt = null, g3Pose = null, g3SkinGpu = null, brandCandy = null, wfFloor = null;
const FXDEF = {}, PKEY = 'twinkle.look', localStorage = { getItem: () => null, setItem() {} };
const fxBuffers = {};
function fxBuffer(key, w, h) { let g = fxBuffers[key]; if (!g || g.canvas.width !== w || g.canvas.height !== h) g = fxBuffers[key] = mk(w, h).getContext('2d'); return g; }
function barOf(tt) { const m = meter(), qp = beatPos(tt - opt.offset / 1000, song.map) - song.map.first, bar = Math.floor(qp / m.qBar); return [bar + 1, Math.floor((qp - bar * m.qBar) / (4 / m.d)) + 1]; }
