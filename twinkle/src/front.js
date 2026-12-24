// Twinkle: what the player does not have. The buttons (each with its key), the strip with the song's outline, the greeting of the first visit, the song a
// page may carry, and saving a video from inside a page that may not download by itself. Everything else is the player's own code.
const SAY = { play: 'Play', pause: 'Pause', start: 'Play the song', choose: 'Choose a song', load: 'One moment…', again: 'Play again', back: 'Back 5 seconds', fwd: 'Forward 5 seconds', mute: 'Sound off', unmute: 'Sound on', full: 'Full screen', unfull: 'Leave full screen',
  pick: 'Choose a song of your own', tune: 'Back to Twinkle’s own song', none: 'The music could not be loaded here. Choose a song of your own instead.', nofull: 'Full screen is not available here.', set: 'Settings, lyrics, video' };
Object.assign(I18N.en, { d_drop: 'Drop it here', d_drop_s: 'A song, its .lrc lyrics or a cover picture. It stays in this page.', d_decoding: 'Opening', d_analysing: 'Listening through', d_fail: 'This could not be opened', d_fail_s: 'an MP3 or WAV should work',
  lw_sky_x: 'snow, clouds, stars, and how fine it all is', lw_g_view: 'The view', l_csnow: 'snow far off', l_cbubble: 'snowflakes', c_cinst: 'shapes among the clouds', c_cnotes: 'bells, canes and presents', l_cfine: 'picture', l_kvmove: 'sky moving',
  o_cf_auto: 'automatic', o_cf_2160: 'finest (2160 lines)', o_cf_1440: 'fine (1440)', o_cf_1080: 'lighter (1080)', o_cf_720: 'lightest (720)', c_g3cplanet: 'baubles', c_g3candy: 'gingerbread stars', c_g3ribbon: 'ribbons and their lights', c_g3bars: 'rings of light',
  o_auto: 'automatic', o_manual: 'by hand', o_cs_auto: 'automatic', l_bpm: 'tempo', l_manbpm: 'bpm by hand', l_offset: 'first beat, ms', l_sens: 'how strongly it reacts', c_waves: 'waveforms at the sides', c_meters: 'level meters', o_d_corner: 'lower right', o_d_dial: 'in the badge', o_d_behind: 'large, behind the badge', o_lp_low: 'under the badge', o_spin_auto: '33⅓ (still where motion is reduced)',
  c_subj: 'a picture of yours in place of the moon', l_subjtint: 'colours', o_st_fg: 'one light colour', sj_none: 'none chosen: the moon stays. A logo as PNG, SVG or WebP with a clear background works best', sj_on: 'in the badge: {name}', o_cb_candy: 'star', b_subj_pick: 'Choose a picture …', b_subj_clear: 'Remove it', b_img_pick: 'Choose a picture …', b_img_clear: 'Remove it', b_crop: 'Adjust the circle', x_disc: 'It shows once the song has a cover or you choose a picture (or drop one on the page). A video has it too.',
  lw_lrc: 'Lyrics', lw_lrc_x: 'the song’s words, line by line', lw_words_x: 'where the words stand and how large', lw_time_x: 'found by listening; correct it here', b_lrc_pick: 'Choose an .lrc file …', b_lrc_clear: 'Remove them', l_lorder: 'which rows, in order', x_lyr: 'An .lrc file has the words with their times ([mm:ss.xx] before each line). A translation or a reading may stand in the same file, or in files beside it (song.lrc, song.ja-Latn.lrc). Drop them on the page or choose them here; they stay in this browser.',
  lw_video: 'Video', lw_video_x: 'the song and this picture as a video file', lw_g_video: 'Save a video', b_export: 'Save a video …', x_video: 'An MP4 with the sound, drawn frame by frame, so it is smooth whatever the computer. 16:9, upright 9:16 or square. A recent Chrome, Edge or Safari is needed.',
  x_in: 'from', x_out: 'to', o_inout: 'a part of it', x_here: 'here: where the song is now', o_a_auto: 'automatic', x_go: 'Make the video', x_cancel: 'Stop', x_save: 'Save again', x_nosong: 'Choose a song first.', x_nocodec: 'This browser cannot make an MP4. A recent Chrome, Edge or Safari can.', x_audio_enc: 'The sound first …', x_finish: 'Writing the file …', x_done: 'Done: {size}, in {time}', x_cancelled: 'Stopped.', x_fail: 'It did not work: {e}',
  x_title: 'Save a video', x_note: 'Drawn frame by frame from the song, so it is smooth whatever this computer manages; it can take longer than the song. The settings as they are now are used. 9:16 and 1:1 show the middle, without the meters at the edges.',
  x_big: 'That would be too large to keep in the page. Choose a smaller size, 30 fps or a part of the song.', x_cannot: 'Saving files isn’t available in this view of the page. Its owner can save a video here; you can still watch and use the settings.', x_wait: 'Asking whether files can be saved here …',
  x_refused: 'It was not saved. “Save again” asks once more.', x_unsaved: 'The video is ready, but it could not be saved from here. “Save again” tries once more.', x_kept: 'The video is saved.', pw_find: 'find a setting', pw_title: 'Settings', ly_nosong: 'Play a song first, then add its lyrics.' });

PWICON.film = '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M10 9.4v5.2l4.4-2.6z"/>';
// ---------- saving: a page of its own downloads as the player does; a page shown inside Claude has to ask it (null: not in this view)
const FRAMED = !!(window.claude && typeof window.claude.use === 'function'); let saver; // undefined: not known yet
if (FRAMED) document.documentElement.classList.add('framed'), window.claude.use('downloads').then(d => { saver = d || null; panelXSync(); }, () => { saver = null; panelXSync(); });
const canSave = () => !FRAMED || !!saver, xBytes = () => { const [a, b] = xRange(); return (b - a) * (xBitrate(xo) + 256000) / 8; }, xBig = () => !!song && !(window.showSaveFilePicker && !FRAMED) && xBytes() > 1.6e9;
async function saveHere(f) { // (Claude asks before it saves; the video stays at hand for "Save again")
  if (!saver) return xMsg(tr('x_cannot'), 'warn');
  try { await saver.save({ filename: f.name, data: f.blob }); xMsg(tr('x_kept')); } catch (e) { const c = e && e.code; xMsg(tr(c === 'declined' || c === 'rate_limited' ? 'x_refused' : 'x_unsaved'), 'warn'); }
}
function blobSink() { // the film's bytes: the head stays at hand (its length is written there last), the rest goes into blobs of 16 MB, which need not stay in memory
  const HEAD = 1 << 16, head = [], blobs = []; let n = 0, inHead = 0, wait = [], size = 0; const pack = () => { if (size) { blobs.push(new Blob(wait)); wait = []; size = 0; } };
  return { get parts() { pack(); return [...head, ...blobs]; }, write(b) { if (inHead < HEAD) { head.push(b); inHead += b.length; } else { wait.push(b); size += b.length; if (size > 1 << 24) pack(); } n += b.length; },
    patch(p, b) { let k = 0; for (const x of head) { if (p < k + x.length) { x.set(b, p - k); return; } k += x.length; } throw new Error('a patch outside the head'); } };
}
function exportOpen() { if (!panelEl.hidden && !PWO.w) pwToggle(); xpanelEl.hidden = false; panelXSync(); } // (the settings make room for it, unless they are in a window of their own)

// ---------- the player's own line of keys is not shown (the buttons are), nor its panels for lists and phrases
function hud() {}
function outlineOf(n) { const d = song.f.db, o = new Float32Array(n); for (let i = 0; i < n; i++) { let m = -90; for (let j = Math.floor(i / n * d.length), e = Math.max(j + 1, Math.floor((i + 1) / n * d.length)); j < e; j++) if (d[j] > m) m = d[j]; o[i] = Math.min(1, Math.max(0.03, (m + 42) / 38)); } return o; }
const T$ = id => document.getElementById(id), deck = T$('deck'), clockOf = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, blend = (a, b, u) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - u) + parseInt(b.slice(i, i + 2), 16) * u).toString(16).padStart(2, '0')).join('');
const kept = { get(k) { try { return localStorage.getItem('twinkle.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('twinkle.' + k, v); } catch (e) { /* no storage here: it asks again next time */ } } };

// ---------- the song: the page's own, if it carries one (heard through before it can be played, so that sound and picture start together)
const MAP = JSON.parse(T$('map').textContent); let own = null, loading = !!MAP;
const noSong = () => !song && !MAP, over = () => !!song && !playing && begun && offset >= song.dur - 0.05;
async function ownSong() {
  if (!MAP) return; try {
    const b = atob(T$('tune').textContent.trim()), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); T$('tune').textContent = '';
    const p = await prepSong(async () => a.buffer, MAP.name, null, null); p.s.tg = { title: MAP.name }; p.s.auto = { ...p.s.auto, bpm: MAP.bpm, beats: Array.from({ length: Math.ceil(p.s.dur * MAP.bpm / 60) + 1 }, (_, i) => i * 60 / MAP.bpm) }; remap(p.s); own = p; if (!song) commitSong(p, false);
  } catch (e) { say(SAY.none, 1); } loading = false; deckSync(); if (greeting) greet.querySelector('.big').focus({ preventScroll: true });
}
function startPlay() { if (!song) return void openFiles(); togglePlay(); }
function setMute(m) { muted = m; if (sndOut) sndOut.gain.value = m ? 0 : 1; }

// ---------- the buttons, each with its key (buttons.js)
const P$ = { play: '<path class="fill" d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/>', pause: '<rect class="fill" x="6" y="5" width="4.4" height="14" rx="1.6"/><rect class="fill" x="13.6" y="5" width="4.4" height="14" rx="1.6"/>',
  back: '<path d="M11.5 6.5 5 12l6.5 5.5M19 6.5 12.5 12l6.5 5.5"/>', fwd: '<path d="M12.5 6.5 19 12l-6.5 5.5M5 6.5l6.5 5.5L5 17.5"/>', note: '<path d="M9 17.5V6l10-2v11.5"/><circle class="fill" cx="6.6" cy="17.6" r="2.8"/><circle class="fill" cx="16.6" cy="15.6" r="2.8"/>',
  home: '<path d="M12 3.5l2.4 5.4 5.9.6-4.4 3.9 1.3 5.8L12 16.2l-5.2 3 1.3-5.8-4.4-3.9 5.9-.6z"/>', loud: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11"/>', mute: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', unfull: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>' };
P$.set = '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h9M17 17h3"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="17" r="2"/>';
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement, first = () => noSong() ? SAY.choose : SAY.start, playName = () => playing ? SAY.pause : loading ? SAY.load : over() ? SAY.again : begun ? SAY.play : first();
const acts = new Actions([
  { id: 'back', keys: ['ArrowLeft'], repeat: true, icon: () => P$.back, label: () => '5 s', name: () => SAY.back, off: () => !begun || !!xp, run: () => seek(-5) },
  { id: 'play', keys: [' ', 'k'], icon: () => playing ? P$.pause : noSong() ? P$.note : P$.play, label: playName, name: playName, off: () => loading || !!xp || (busy && !song), run: startPlay },
  { id: 'fwd', keys: ['ArrowRight'], repeat: true, icon: () => P$.fwd, label: () => '5 s', name: () => SAY.fwd, off: () => !begun || !!xp, run: () => seek(5) },
  { id: 'pick', keys: ['o'], icon: () => P$.note, label: () => 'My song', name: () => SAY.pick, off: () => busy || loading || !!xp, hide: noSong, run: () => openFiles() },
  { id: 'tune', keys: [], icon: () => P$.home, label: () => 'Twinkle’s song', name: () => SAY.tune, hide: () => !own || song === own.s, off: () => busy || !!xp, run: () => { PL.items = []; PL.curId = 0; commitSong(own, true); } },
  { id: 'mute', keys: ['m'], icon: () => muted ? P$.mute : P$.loud, label: () => muted ? 'Sound on' : 'Sound off', name: () => muted ? SAY.unmute : SAY.mute, run: () => setMute(!muted) },
  { id: 'set', keys: ['p'], icon: () => P$.set, label: () => 'Settings', name: () => SAY.set, on: () => !panelEl.hidden, run: () => pwToggle() },
  { id: 'full', keys: ['f'], icon: () => fsEl() ? P$.unfull : P$.full, label: () => fsEl() ? 'Leave' : 'Full screen', name: () => fsEl() ? SAY.unfull : SAY.full, run: () => { const d = document, e = d.documentElement; if (fsEl()) return void (d.exitFullscreen || d.webkitExitFullscreen).call(d); const f = e.requestFullscreen || e.webkitRequestFullscreen; if (!f) return say(SAY.nofull); try { const p = f.call(e); if (p && p.catch) p.catch(() => say(SAY.nofull)); } catch (x) { say(SAY.nofull); } } },
]);
acts.bar(T$('t_keys'), ['back', 'play', 'fwd', 'pick', 'tune', 'mute', 'set', 'full']); for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => acts.sync());
function keyHere(e) { // may the player have this key? (from its onKey, in the page or in the settings' own window). The keys of the buttons are theirs
  if (greeting) return false; const el = e.target; if (el && el.matches && el.matches('input[type=text], input[type=number], textarea')) return true; if (!cropEl.hidden) return true;
  if (acts.key(e)) return false; return !(e.ctrlKey || e.metaKey || e.altKey) && ['e', '/', 'Escape', '[', ']', 'MediaPlayPause', 'MediaStop'].includes(e.key.length === 1 ? e.key.toLowerCase() : e.key);
}

// ---------- the strip: the song's own outline, what has sounded in the look's candy colours, and the place in it to move about
const sk$ = T$('t_seek'), wav$ = T$('t_wave'), wg = wav$.getContext('2d'); let drag = false, shape = null, shapeOf = null, drawn = '';
sk$.addEventListener('input', () => { if (!begun || xp) { sk$.value = 0; return; } drag = true; }); sk$.addEventListener('change', () => { drag = false; if (begun && !xp && song) seekTo(sk$.value / 1000 * song.dur); deckSync(); });
function strip(u) {
  if (shapeOf !== song) { shapeOf = song; shape = song ? outlineOf(400) : null; drawn = ''; }
  const k = Math.min(2, window.devicePixelRatio || 1), w = Math.round((wav$.clientWidth || 300) * k), h = Math.round((wav$.clientHeight || 40) * k), x0 = 14 * k, span = w - 28 * k, at = Math.round(u * span), key = `${w}|${h}|${at}|${begun}`; if (key === drawn) return; drawn = key;
  if (wav$.width !== w || wav$.height !== h) { wav$.width = w; wav$.height = h; } wg.clearRect(0, 0, w, h); const step = 5 * k, n = Math.floor(span / step), col = ['#8FDCFF', '#A9C4FF', '#C6B6FF', '#EBB0F2', '#FFA6D2']; wg.lineCap = 'round'; wg.lineWidth = 2.6 * k;
  for (let i = 0; i < n; i++) { const v = (i + 0.5) / n, e = shape ? shape[Math.min(shape.length - 1, Math.floor(v * shape.length))] : 0.18 + 0.1 * Math.sin(i * 0.5), hh = Math.max(1.5 * k, e * (h * 0.5 - 6 * k)), x = x0 + v * span, on = v <= u && begun; wg.strokeStyle = on ? blend(col[Math.floor(v * 3.999)], col[Math.floor(v * 3.999) + 1], v * 3.999 % 1) : 'rgba(255,240,250,0.34)'; wg.beginPath(); wg.moveTo(x, h / 2 - hh); wg.lineTo(x, h / 2 + hh); wg.stroke(); }
  if (begun) lkStar(wg, x0 + at, h / 2, 15 * k, '#FFF6D8');
}

// ---------- what shows when: the buttons step aside while it plays, and come back at a touch
let seen = 0, byKey = false, noteAt = Infinity, dropAt = 0, dropWas = '', state = ''; const awake = () => { seen = performance.now(); };
for (const e of ['pointermove', 'pointerdown', 'keydown', 'focusin']) addEventListener(e, v => { if (!panelEl.contains(v.target)) awake(); }, { passive: true }); // (not while the settings are used: what they change is to be seen)
addEventListener('keydown', () => { byKey = true; }); addEventListener('pointerdown', () => { byKey = false; }); addEventListener('drop', () => shut(false), true);
function say(m, stay) { T$('note').textContent = m; T$('note').hidden = !m; noteAt = stay ? Infinity : performance.now() + 4500; }
function deckSync() { deck.classList.toggle('fresh', !begun || over()); T$('t_name').textContent = NOW && NOW.title || ''; const b = greet.querySelector('.big'); b.disabled = loading; b.querySelector('span').textContent = loading ? SAY.load : first(); b.querySelector('svg').innerHTML = noSong() ? P$.note : P$.play; acts.sync(); }
function deckFrame(now) { // every frame, after the picture
  const s = [playing, begun, over(), busy, !!xp, !!song && song.name, panelEl.hidden, loading].join(); if (s !== state) { state = s; awake(); deckSync(); }
  const idle = playing && performance.now() - seen > 3200 && !(byKey && deck.contains(document.activeElement)) && !drag; deck.classList.toggle('away', idle); document.body.style.cursor = idle && panelEl.hidden ? 'none' : '';
  if (!idle) { const len = song ? song.dur : 0, pos = song && begun ? songT() : 0, u = drag ? sk$.value / 1000 : len ? Math.min(1, pos / len) : 0; strip(u); if (!drag && begun) sk$.value = Math.round(u * 1000); const tx = `${clockOf(u * len)} / ${clockOf(len)}`; if (T$('t_time').textContent !== tx) T$('t_time').textContent = tx; }
  if (performance.now() > noteAt) { say(''); noteAt = Infinity; }
  if (!dropEl.hidden && !busy) { const w = T$('dropT').textContent + T$('dropS').textContent; if (w !== dropWas) { dropWas = w; dropAt = performance.now(); } else if (performance.now() - dropAt > 6000) { dropEl.hidden = true; dropWas = ''; } } // (a message of the player's goes by itself)
}

// ---------- the greeting: once, on the first visit; opening it starts the music, or asks for a song
const greet = T$('greet'); let greeting = false;
function shut(go) { if (!greeting) return; greeting = false; kept.set('greeted', '1'); greet.classList.add('gone'); setTimeout(() => { greet.hidden = true; }, 460); deck.inert = false; const b = deck.querySelector('[data-act=play]'); if (!go || !song) b.focus({ preventScroll: true }); if (go) startPlay(); }
if (!kept.get('greeted')) setTimeout(() => { if (begun) return; greeting = true; greet.hidden = false; deck.inert = true; greet.querySelector('.big').focus({ preventScroll: true }); }, RMQ && RMQ.matches ? 0 : 1500);
greet.addEventListener('click', e => { if (!loading || e.target.closest('.shut')) shut(MAP ? !e.target.closest('.shut') : !!e.target.closest('.big')); }); greet.addEventListener('keydown', e => { if (e.key === 'Escape') shut(false); else if (e.key === 'Tab') { e.preventDefault(); const b = greet.querySelector('.big'), x = greet.querySelector('.shut'); (document.activeElement === b ? x : b).focus(); } });

// ---------- the start: the pictures that are made once, a few at a time, before the first song
cv.addEventListener('contextrestored', () => { LOOK.cache = {}; }); // (the graphics card lost and given back: they are made again when next asked for)
if (document.fonts && document.fonts.load) document.fonts.load('700 32px "M PLUS Rounded 1c"').catch(() => {});
deckSync(); { const N = CUTE.night, warm = [() => { lookOn(); lkScene(N); }, () => lkScene(N, 'sea'), () => lkClouds(N), ...LN_LAYERS.flatMap(L => L.kinds).map(k => () => lnCloudPic(N, k)), () => g3Init()]; fitWindow();
  const some = () => { const e = performance.now() + 6; while (warm.length && performance.now() < e) warm.shift()(); if (warm.length) setTimeout(some, 8); }; setTimeout(some, 0); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ownSong); else ownSong();
