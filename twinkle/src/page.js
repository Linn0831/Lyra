// Twinkle, the page: the sound, the buttons, the greeting, and a frame of the picture at a time.
const SAY = { play: 'Play', pause: 'Pause', start: 'Play the song', choose: 'Choose a song', load: 'One moment…', again: 'Play again', back: 'Back 5 seconds', fwd: 'Forward 5 seconds', mute: 'Sound off', unmute: 'Sound on', full: 'Full screen', unfull: 'Leave full screen', pick: 'Choose a song of your own', tune: 'Back to Twinkle’s own song',
  hear: 'Listening through {n}…', bad: 'This file could not be read as a song. An MP3 or WAV should work.', none: 'The music could not be loaded here. Choose a song of your own instead.', nofull: 'Full screen is not available here.' };
const store = { get(k) { try { return localStorage.getItem('twinkle.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('twinkle.' + k, v); } catch (e) { /* no storage here: it asks again next time */ } } };

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, u) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - u) + parseInt(b.slice(i, i + 2), 16) * u).toString(16).padStart(2, '0')).join('');

function startPage() {
  const $ = id => document.getElementById(id), view = $('view'), hud = $('hud'), still = matchMedia('(prefers-reduced-motion: reduce)'), clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  // ---------- the sound: a decoded song through a gain (for the mute). A pause stops the source; going on starts a new one from there. The picture is
  // drawn from what Sky.hear finds in the song, at the time that sounds; until it has heard it through, it moves as with no song
  const map = JSON.parse($('map').textContent), own = { len: 0, bpm: 0, name: '', ...map, buf: null, sky: null }; let song = own, // (own: the song that the page carries; with none, the first thing to do is to choose one)
    ac = null, vol = null, src = null, off = 0, t0 = 0, muted = false, begun = false, ended = false, busy = false, wants = false;
  let loading = !!map; // (that song is the last thing in the page: the picture is up before it has come and been decoded)
  const none = () => !map && song === own, first = () => none() ? SAY.choose : SAY.start;
  const decode = ab => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(ab); // (needs no click, unlike a context that sounds)
  function wake() { // (from a click: a page may only make a sound after one)
    if (!ac) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* only some phones have it: it plays with the ring switch off too */ }
      ac = new (window.AudioContext || window.webkitAudioContext)(); vol = ac.createGain(); vol.connect(ac.destination); setMute(muted); }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  }
  function setMute(m) { muted = m; if (vol) vol.gain.value = m ? 0 : 1; }
  const len = () => song.len, playing = () => !!src, pos = () => src ? Math.min(song.buf.duration, off + Math.max(0, ac.currentTime - t0)) : off;
  function silence() { if (!src) return; off = pos(); const s = src; src = null; s.onended = null; try { s.stop(); } catch (e) { /* it had ended */ } s.disconnect(); }
  function sound(at) { silence(); off = clamp(at, 0, song.buf.duration - 0.02); const s = ac.createBufferSource(); s.buffer = song.buf; s.connect(vol); s.onended = () => { if (src !== s) return; src = null; off = 0; ended = true; clockT = len(); layout(); awake(); }; t0 = ac.currentTime + 0.03; s.start(t0, off); src = s; clockT = off; }
  function play(from) { wake(); if (!song.buf) { wants = true; return; } const at = from !== undefined ? from : ended ? 0 : pos(); ended = false; begun = true; sound(at); awake(); layout(); }
  function pause() { silence(); awake(); acts.sync(); }
  function seek(t) { if (!begun) return; const on = playing() || ended; ended = false; const at = clamp(t, 0, len() - 0.1); if (on) sound(at); else { off = at; clockT = at; } awake(); layout(); }
  function swap(s) { silence(); song = s; off = 0; show(); play(0); }
  const title = () => song.name; let shape = null;
  function show() { Sky.use(song.sky, title()); shape = song.sky ? Sky.outline(400) : null; wave.w = 0; }
  async function heard(s) { try { s.sky = await Sky.hear(s.buf, s.bpm ? { bpm: s.bpm } : null); } catch (e) { s.sky = null; } if (song === s) show(); }
  async function take(file) { // a song of the visitor's own: heard through first, so that sound and picture start together; what plays goes on until then. It stays in this page
    if (!file || busy) return; busy = true; wake(); say(SAY.hear.replace('{n}', file.name), true); acts.sync();
    try { const buf = await decode(await file.arrayBuffer()); if (buf.duration < 5) throw new Error('short'); const s = { len: buf.duration, bpm: 0, name: file.name.replace(/\.[^.]+$/, ''), buf, sky: null }; await heard(s); busy = false; say(''); swap(s); }
    catch (e) { busy = false; say(SAY.bad); acts.sync(); }
  }

  // ---------- the buttons, each with its key (buttons.js)
  const P = { play: '<path class="fill" d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/>', pause: '<rect class="fill" x="6" y="5" width="4.4" height="14" rx="1.6"/><rect class="fill" x="13.6" y="5" width="4.4" height="14" rx="1.6"/>',
    back: '<path d="M11.5 6.5 5 12l6.5 5.5M19 6.5 12.5 12l6.5 5.5"/>', fwd: '<path d="M12.5 6.5 19 12l-6.5 5.5M5 6.5l6.5 5.5L5 17.5"/>', note: '<path d="M9 17.5V6l10-2v11.5"/><circle class="fill" cx="6.6" cy="17.6" r="2.8"/><circle class="fill" cx="16.6" cy="15.6" r="2.8"/>',
    home: '<path d="M12 3.5l2.4 5.4 5.9.6-4.4 3.9 1.3 5.8L12 16.2l-5.2 3 1.3-5.8-4.4-3.9 5.9-.6z"/>', loud: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11"/>', mute: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', unfull: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>' };
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement, playName = () => playing() ? SAY.pause : loading ? SAY.load : ended ? SAY.again : begun ? SAY.play : first();
  const acts = new Actions([
    { id: 'back', keys: ['ArrowLeft'], repeat: true, icon: () => P.back, label: () => '5 s', name: () => SAY.back, off: () => !begun, run: () => seek(pos() - 5) },
    { id: 'play', keys: [' ', 'k'], icon: () => playing() ? P.pause : none() ? P.note : P.play, label: playName, name: playName, off: () => loading || (none() && busy), run: () => none() ? $('file').click() : playing() ? pause() : play() },
    { id: 'fwd', keys: ['ArrowRight'], repeat: true, icon: () => P.fwd, label: () => '5 s', name: () => SAY.fwd, off: () => !begun, run: () => seek(pos() + 5) },
    { id: 'pick', keys: ['o'], icon: () => P.note, label: () => 'My song', name: () => SAY.pick, off: () => busy || loading, hide: none, run: () => $('file').click() },
    { id: 'tune', keys: [], icon: () => P.home, label: () => 'Twinkle’s song', name: () => SAY.tune, hide: () => song === own || !own.buf, run: () => swap(own) },
    { id: 'mute', keys: ['m'], icon: () => muted ? P.mute : P.loud, label: () => muted ? 'Sound on' : 'Sound off', name: () => muted ? SAY.unmute : SAY.mute, run: () => setMute(!muted) },
    { id: 'full', keys: ['f'], icon: () => fsEl() ? P.unfull : P.full, label: () => fsEl() ? 'Leave' : 'Full screen', name: () => fsEl() ? SAY.unfull : SAY.full, run: () => { const d = document, e = d.documentElement; if (fsEl()) return void (d.exitFullscreen || d.webkitExitFullscreen).call(d); const f = e.requestFullscreen || e.webkitRequestFullscreen; if (!f) return say(SAY.nofull); try { const p = f.call(e); if (p && p.catch) p.catch(() => say(SAY.nofull)); } catch (x) { say(SAY.nofull); } } },
  ]);
  acts.bar($('keys'), ['back', 'play', 'fwd', 'pick', 'tune', 'mute', 'full']); acts.listen(window);
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => acts.sync());
  $('file').onchange = e => { take(e.target.files[0]); e.target.value = ''; };
  const sk = $('seek'); let drag = false; sk.addEventListener('input', () => { if (!begun) { sk.value = 0; return; } drag = true; }); sk.addEventListener('change', () => { drag = false; seek(sk.value / 1000 * len()); });
  addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('drag'); }); for (const k of ['dragleave', 'drop']) addEventListener(k, () => document.body.classList.remove('drag')); addEventListener('drop', e => { e.preventDefault(); const f = [...(e.dataTransfer ? e.dataTransfer.files : [])][0]; if (f) { shut(false); take(f); } });

  // ---------- the strip: the song's own outline, what has sounded in the look's candy colours
  const wave = { c: $('wave'), w: 0, at: -1 }, wg = wave.c.getContext('2d');
  function strip() {
    const u = drag ? sk.value / 1000 : begun ? clamp(pos() / len()) : 0, k = Math.min(2, window.devicePixelRatio || 1), w = Math.round((wave.c.clientWidth || 300) * k), h = Math.round((wave.c.clientHeight || 40) * k), x0 = 14 * k, span = w - 28 * k, at = Math.round(u * span); if (wave.w === w && wave.at === at && wave.h === h) return;
    if (wave.w !== w || wave.h !== h) { wave.c.width = w; wave.c.height = h; } Object.assign(wave, { w, h, at }); wg.clearRect(0, 0, w, h); const step = 5 * k, n = Math.floor(span / step), col = ['#8FDCFF', '#A9C4FF', '#C6B6FF', '#EBB0F2', '#FFA6D2']; wg.lineCap = 'round'; wg.lineWidth = 2.6 * k;
    for (let i = 0; i < n; i++) { const v = (i + 0.5) / n, e = shape ? shape[Math.min(shape.length - 1, Math.floor(v * shape.length))] : 0.18 + 0.1 * Math.sin(i * 0.5), hh = Math.max(1.5 * k, e * (h * 0.5 - 6 * k)), x = x0 + v * span, on = v <= u && begun; wg.strokeStyle = on ? mix(col[Math.floor(v * 3.999)], col[Math.floor(v * 3.999) + 1], v * 3.999 % 1) : 'rgba(255,240,250,0.34)'; wg.beginPath(); wg.moveTo(x, h / 2 - hh); wg.lineTo(x, h / 2 + hh); wg.stroke(); }
    if (begun) Sky.star(wg, x0 + at, h / 2, 15 * k, '#FFF6D8');
  }

  // ---------- what shows when: the buttons step aside while it plays, and come back at a touch
  let seen = 0, byKey = false, noteAt = Infinity; const awake = () => { seen = performance.now(); };
  for (const e of ['pointermove', 'pointerdown', 'keydown', 'focusin']) addEventListener(e, awake, { passive: true });
  addEventListener('keydown', () => { byKey = true; }); addEventListener('pointerdown', () => { byKey = false; });
  function say(m, stay) { $('note').textContent = m; $('note').hidden = !m; noteAt = stay ? Infinity : performance.now() + 4500; }
  function layout() { hud.classList.toggle('fresh', !begun || ended); $('name').textContent = title(); const b = $('greet').querySelector('.big'); b.disabled = loading; b.querySelector('span').textContent = loading ? SAY.load : first(); b.querySelector('svg').innerHTML = none() ? P.note : P.play; acts.sync(); }

  // ---------- the greeting: once, on the first visit; opening it starts the music, or asks for a song
  const greet = $('greet'); let greeting = false;
  function shut(go) { if (!greeting) return; greeting = false; store.set('greeted', '1'); greet.classList.add('gone'); setTimeout(() => { greet.hidden = true; }, 460); hud.inert = false; if (go && map) return play(0); hud.querySelector('[data-act=play]').focus({ preventScroll: true }); if (go) acts.run('play'); }
  if (!store.get('greeted')) setTimeout(() => { if (begun) return; greeting = true; greet.hidden = false; hud.inert = true; greet.querySelector('.big').focus({ preventScroll: true }); }, still.matches ? 0 : 1500);
  const fetchTune = async () => { if (!map) return; try { const b = atob($('tune').textContent.trim()), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); own.buf = await decode(a.buffer); $('tune').textContent = ''; } catch (e) { say(SAY.none, true); } if (own.buf) await Promise.race([heard(own), new Promise(r => setTimeout(r, 9000))]); loading = false; layout(); if (greeting) greet.querySelector('.big').focus({ preventScroll: true }); if (own.buf && wants) play(0); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fetchTune); else fetchTune();
  greet.addEventListener('click', e => { if (!loading || e.target.closest('.shut')) shut(map ? !e.target.closest('.shut') : !!e.target.closest('.big')); }); greet.addEventListener('keydown', e => { if (e.key === 'Escape') shut(false); else if (e.key === 'Tab') { e.preventDefault(); const b = greet.querySelector('.big'), x = greet.querySelector('.shut'); (document.activeElement === b ? x : b).focus(); } e.stopPropagation(); });

  // ---------- the frames
  const t00 = performance.now(); let last = t00, clockT = 0, stale = false;
  // the picture as fine as the player's, which always draws 2560 x 1440 and lets the browser fit it to the screen (a phone: fewer). A new size empties the canvas, so it is only ever set at the head of a frame, which then draws
  const touch = matchMedia('(pointer: coarse)').matches, fine = () => touch ? 0.7 : 1;
  function size() { stale = false; const k = fine() / Sky.view(innerWidth, innerHeight); Sky.view(Math.max(2, Math.round(innerWidth * k)), Math.max(2, Math.round(innerHeight * k)), innerWidth); }
  addEventListener('resize', () => { stale = true; }); size(); view.addEventListener('contextrestored', () => { Sky.forget(); }); // (the graphics card lost and given back)
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000), on = playing(), clk = (now - t00) / 1000; last = now; if (stale) size();
    // the song's time: the sound's own steps can be coarse, so it runs on by itself and is drawn towards them
    if (on) { clockT += dt; const at = off + Math.max(0, ac.currentTime - t0 - Math.min(0.3, ac.outputLatency || 0)), d = at - clockT; clockT = Math.abs(d) > 0.12 ? at : clockT + d * 0.08; } const t = Math.max(0, clockT);
    Sky.draw(!begun || ended ? null : t, still.matches ? 6 : clk + 20);
    const idle = on && now - seen > 3200 && !(byKey && hud.contains(document.activeElement)) && !drag; hud.classList.toggle('away', idle); document.body.style.cursor = idle ? 'none' : '';
    if (!idle) { strip(); if (!drag && begun) sk.value = Math.round(clamp(pos() / len()) * 1000); const at = drag ? sk.value / 1000 * len() : ended ? len() : pos(), s = `${clock(at)} / ${clock(len())}`; if ($('time').textContent !== s) $('time').textContent = s; } if (now > noteAt) { say(''); noteAt = Infinity; }
  }
  if (document.fonts && document.fonts.load) document.fonts.load('700 32px "M PLUS Rounded 1c"').catch(() => {}); // (the picture's words want it too)
  Sky.use(null, title()); layout(); const warm = [...Sky.WARM]; warm.shift()(); requestAnimationFrame(frame); const some = () => { const e = performance.now() + 6; while (warm.length && performance.now() < e) warm.shift()(); if (warm.length) setTimeout(some, 8); }; setTimeout(some, 60);
}
