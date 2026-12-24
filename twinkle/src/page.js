// Twinkle, the page: the sound, the buttons, the greeting, and a frame of the picture at a time.
const TEXT = {
  en: { line: 'Twinkle Twinkle Little Star runs into Jingle Bells, and every note lights a bulb.', end: 'Merry Christmas! The lights stay on.', start: 'Light it up', load: 'Hanging the lights…', again: 'Play again', mine: 'Use my own song', open: 'Open it', close: 'Close', song: 'Twinkle Twinkle Little Star → Jingle Bells',
    play: 'Play', pause: 'Pause', back: 'Back 5 seconds', fwd: 'Forward 5 seconds', mute: 'Sound off', unmute: 'Sound on', full: 'Full screen', unfull: 'Leave full screen', pick: 'Choose a song', tune: 'Back to Twinkle’s own song', lang: 'Language: English', seek: 'Position in the song', buttons: 'Player',
    hear: 'Listening through {n}…', bad: 'This file could not be read as a song. An MP3 or WAV should work.', nofull: 'Full screen is not available here.', view: 'A snowy Christmas tree of lights with a crescent moon on top, moving with the music' },
  'zh-Hans': { line: '《小星星》接《Jingle Bells》，每响一个音，就亮一盏灯。', end: '圣诞快乐！灯会一直亮着。', start: '点亮它', load: '正在挂灯…', again: '再听一遍', mine: '放我自己的歌', open: '拆开听歌', close: '关闭', song: '小星星 → Jingle Bells',
    play: '播放', pause: '暂停', back: '后退 5 秒', fwd: '前进 5 秒', mute: '关掉声音', unmute: '打开声音', full: '全屏', unfull: '退出全屏', pick: '选一首歌', tune: '换回自带的歌', lang: '语言：简体中文', seek: '播放位置', buttons: '播放控制',
    hear: '正在把 {n} 先听一遍…', bad: '这个文件读不成歌曲，换成 MP3 或 WAV 试试。', nofull: '这里开不了全屏。', view: '挂满灯的雪中圣诞树，树顶是一弯月亮，跟着音乐变化' },
  'zh-Hant': { line: '《小星星》接《Jingle Bells》，每響一個音，就亮一盞燈。', end: '聖誕快樂！燈會一直亮著。', start: '點亮它', load: '正在掛燈…', again: '再聽一遍', mine: '放我自己的歌', open: '拆開聽歌', close: '關閉', song: '小星星 → Jingle Bells',
    play: '播放', pause: '暫停', back: '後退 5 秒', fwd: '前進 5 秒', mute: '關掉聲音', unmute: '打開聲音', full: '全螢幕', unfull: '離開全螢幕', pick: '選一首歌', tune: '換回內建的歌', lang: '語言：繁體中文', seek: '播放位置', buttons: '播放控制',
    hear: '正在把 {n} 先聽一遍…', bad: '這個檔案讀不成歌曲，換成 MP3 或 WAV 試試。', nofull: '這裡開不了全螢幕。', view: '掛滿燈的雪中聖誕樹，樹頂是一彎月亮，跟著音樂變化' },
};
const LANGS = ['zh-Hans', 'zh-Hant', 'en'], SHORT = { 'zh-Hans': '简', 'zh-Hant': '繁', en: 'EN' };
const store = { get(k) { try { return localStorage.getItem('twinkle.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('twinkle.' + k, v); } catch (e) { /* no storage here: it asks again next time */ } } };
function guessLang() { for (const l of navigator.languages || [navigator.language || 'en']) { const s = String(l).toLowerCase(); if (s.startsWith('zh')) return /hant|tw|hk|mo/.test(s) ? 'zh-Hant' : 'zh-Hans'; if (s.startsWith('en')) return 'en'; } return 'en'; }

function startPage() {
  const $ = id => document.getElementById(id), view = $('view'), g = view.getContext('2d', { alpha: false }), still = matchMedia('(prefers-reduced-motion: reduce)');
  let lang = TEXT[store.get('lang')] ? store.get('lang') : guessLang(); const T = (k, v) => TEXT[lang][k].replace('{n}', v || '');

  // ---------- the sound: a decoded song through an analyser (for the ring) and a gain (for the mute). A pause stops the source; going on starts a new one from there
  const own = { show: new Show(finish(JSON.parse($('map').textContent))), name: null, buf: null }; let song = own, ac = null, an = null, vol = null, db = null, src = null, off = 0, t0 = 0, muted = false, begun = false, ended = false, busy = false, wants = false;
  let loading = true; // (the built-in song is the last thing in the page: the picture is up before it has come and been decoded)
  const decode = ab => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(ab); // (needs no click, unlike a context that sounds)
  function wake() { // (from a click: a page may only make a sound after one)
    if (!ac) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* only some phones have it: it plays with the ring switch off too */ }
      ac = new (window.AudioContext || window.webkitAudioContext)(); an = ac.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0; an.minDecibels = -120; vol = ac.createGain(); an.connect(vol); vol.connect(ac.destination); db = new Float32Array(an.frequencyBinCount); setMute(muted); }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  }
  function setMute(m) { muted = m; if (vol) vol.gain.value = m ? 0 : 1; }
  const playing = () => !!src, pos = () => src ? Math.min(song.buf.duration, off + Math.max(0, ac.currentTime - t0)) : off;
  function silence() { if (!src) return; off = pos(); const s = src; src = null; s.onended = null; try { s.stop(); } catch (e) { /* it had ended */ } s.disconnect(); }
  function sound(at) { silence(); off = clamp(at, 0, song.buf.duration - 0.02); const s = ac.createBufferSource(); s.buffer = song.buf; s.connect(an); s.onended = () => { if (src !== s) return; src = null; off = 0; ended = true; clockT = song.show.map.len; layout(); awake(); }; t0 = ac.currentTime + 0.03; s.start(t0, off); src = s; clockT = off; }
  function play(from) { wake(); if (!song.buf) { wants = true; return; } const at = from !== undefined ? from : ended ? 0 : pos(); ended = false; begun = true; sound(at); awake(); layout(); }
  function pause() { silence(); awake(); acts.sync(); }
  function seek(t) { if (!begun) return; const on = playing() || ended; ended = false; const at = clamp(t, 0, song.show.map.len - 0.1); if (on) sound(at); else { off = at; clockT = at; } awake(); layout(); }
  function swap(s) { silence(); song = s; off = 0; $('name').textContent = s.name || T('song'); play(0); }
  async function take(file) { // a song of the visitor's own: heard through once, then played. It stays in this page
    if (!file || busy) return; busy = true; wake(); const was = playing(); if (was) silence(); say(T('hear', file.name), true); acts.sync();
    try { const buf = await decode(await file.arrayBuffer()); if (buf.duration < 5) throw new Error('short');
      const m = buf.getChannelData(0).slice(); if (buf.numberOfChannels > 1) { const r = buf.getChannelData(1); for (let i = 0; i < m.length; i++) m[i] = (m[i] + r[i]) / 2; }
      const map = await listen(m, buf.sampleRate); say(''); busy = false; swap({ show: new Show(map), name: file.name.replace(/\.[^.]+$/, ''), buf });
    } catch (e) { busy = false; say(T('bad')); if (was) sound(off); acts.sync(); }
  }

  // ---------- the buttons, each with its key (buttons.js)
  const P = { play: '<path class="fill" d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/>', pause: '<rect class="fill" x="6" y="5" width="4.4" height="14" rx="1.6"/><rect class="fill" x="13.6" y="5" width="4.4" height="14" rx="1.6"/>',
    back: '<path d="M11.5 6.5 5 12l6.5 5.5M19 6.5 12.5 12l6.5 5.5"/>', fwd: '<path d="M12.5 6.5 19 12l-6.5 5.5M5 6.5l6.5 5.5L5 17.5"/>', note: '<path d="M9 17.5V6l10-2v11.5"/><circle class="fill" cx="6.6" cy="17.6" r="2.8"/><circle class="fill" cx="16.6" cy="15.6" r="2.8"/>',
    home: '<path d="M12 3.5l2.4 5.4 5.9.6-4.4 3.9 1.3 5.8L12 16.2l-5.2 3 1.3-5.8-4.4-3.9 5.9-.6z"/>', loud: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11"/>', mute: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', unfull: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>' };
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const acts = new Actions([
    { id: 'play', keys: [' ', 'k'], icon: () => playing() ? P.pause : P.play, name: () => T(playing() ? 'pause' : 'play'), off: () => loading, run: () => playing() ? pause() : play() },
    { id: 'back', keys: ['ArrowLeft'], repeat: true, icon: () => P.back, name: () => T('back'), off: () => !begun, run: () => seek(pos() - 5) },
    { id: 'fwd', keys: ['ArrowRight'], repeat: true, icon: () => P.fwd, name: () => T('fwd'), off: () => !begun, run: () => seek(pos() + 5) },
    { id: 'pick', keys: ['o'], icon: () => P.note, name: () => T('pick'), off: () => busy || loading, run: () => $('file').click() },
    { id: 'tune', keys: [], icon: () => P.home, name: () => T('tune'), hide: () => song === own, run: () => swap(own) },
    { id: 'mute', keys: ['m'], icon: () => muted ? P.mute : P.loud, name: () => T(muted ? 'unmute' : 'mute'), on: () => muted, run: () => setMute(!muted) },
    { id: 'full', keys: ['f'], icon: () => fsEl() ? P.unfull : P.full, name: () => T(fsEl() ? 'unfull' : 'full'), run: () => { const d = document, e = d.documentElement; if (fsEl()) return void (d.exitFullscreen || d.webkitExitFullscreen).call(d); const f = e.requestFullscreen || e.webkitRequestFullscreen; if (!f) return say(T('nofull')); try { const p = f.call(e); if (p && p.catch) p.catch(() => say(T('nofull'))); } catch (x) { say(T('nofull')); } } },
    { id: 'lang', keys: ['l'], text: () => SHORT[lang], name: () => T('lang'), run: () => { lang = LANGS[(LANGS.indexOf(lang) + 1) % 3]; store.set('lang', lang); speak(); } },
  ]);
  acts.bar($('acts1'), ['back', 'play', 'fwd']); acts.bar($('acts2'), ['pick', 'tune', 'mute']); acts.bar($('corner'), ['lang', 'full']); acts.listen(window);
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => acts.sync());
  $('start').onclick = () => play(0); $('mine').onclick = () => acts.run('pick'); $('file').onchange = e => { take(e.target.files[0]); e.target.value = ''; };
  const sk = $('seek'); let drag = false; sk.addEventListener('input', () => { drag = true; $('time').textContent = clock(sk.value / 1000 * song.show.map.len); sk.style.setProperty('--at', sk.value / 10 + '%'); }); sk.addEventListener('change', () => { drag = false; seek(sk.value / 1000 * song.show.map.len); });
  addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('drag'); }); for (const k of ['dragleave', 'drop']) addEventListener(k, () => document.body.classList.remove('drag')); addEventListener('drop', e => { e.preventDefault(); const f = [...(e.dataTransfer ? e.dataTransfer.files : [])][0]; if (f) { shut(false); take(f); } });

  // ---------- what shows when: the buttons step aside while it plays, and come back at a touch
  let seen = 0, byKey = false; const awake = () => { seen = performance.now(); }, clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; let noteAt = 0;
  for (const e of ['pointermove', 'pointerdown', 'keydown', 'focusin']) addEventListener(e, awake, { passive: true });
  addEventListener('keydown', () => { byKey = true; }); addEventListener('pointerdown', () => { byKey = false; });
  function say(m, stay) { $('note').textContent = m; $('note').hidden = !m; noteAt = stay ? Infinity : performance.now() + 4500; }
  function speak() { document.documentElement.lang = lang; $('line1').textContent = T(ended ? 'end' : 'line'); $('start').querySelector('span').textContent = T(loading ? 'load' : ended ? 'again' : 'start'); for (const b of [$('start'), $('mine'), $('greet').querySelector('.big')]) b.disabled = loading; $('mine').textContent = T('mine'); $('greet').querySelector('.big span').textContent = T(loading ? 'load' : 'open'); $('greet').querySelector('.shut').setAttribute('aria-label', T('close')); $('name').textContent = song.name || T('song'); sk.setAttribute('aria-label', T('seek')); $('dock').setAttribute('aria-label', T('buttons')); view.setAttribute('aria-label', T('view')); acts.sync(); }
  function layout() { const front = !begun || ended; $('front').hidden = !front; $('dock').hidden = front; speak(); }

  // ---------- the greeting: once, on the first visit; opening it starts the music
  const greet = $('greet'), paper = greet.querySelector('canvas'), pg = paper.getContext('2d'); let greeting = false;
  function shut(go) { if (!greeting) return; greeting = false; store.set('greeted', '1'); greet.classList.add('gone'); setTimeout(() => { greet.hidden = true; }, 460); $('front').inert = false; if (go) play(0); else $('start').focus({ preventScroll: true }); }
  if (!store.get('greeted')) setTimeout(() => { if (begun) return; greeting = true; greet.hidden = false; $('front').inert = true; greet.querySelector('.big').focus({ preventScroll: true }); }, still.matches ? 0 : 1500);
  const fetchTune = async () => { try { const b = atob($('tune').textContent.trim()), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); own.buf = await decode(a.buffer); $('tune').textContent = ''; } catch (e) { say(T('bad')); } loading = false; speak(); if (greeting) greet.querySelector('.big').focus({ preventScroll: true }); if (wants && own.buf) play(0); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fetchTune); else fetchTune();
  greet.addEventListener('click', e => { if (!loading || e.target.closest('.shut')) shut(!e.target.closest('.shut')); }); greet.addEventListener('keydown', e => { if (e.key === 'Escape') shut(false); else if (e.key === 'Tab') { e.preventDefault(); const b = greet.querySelector('.big'), x = greet.querySelector('.shut'); (document.activeElement === b ? x : b).focus(); } e.stopPropagation(); });

  // ---------- the frames
  const spec = new Float32Array(BANDS), t00 = performance.now(); let W = 0, H = 0, scale = 1, last = t00, poster = 1, clockT = 0, count = 0, lit = 0, sum = 0, num = 0, before = 0, tried = 0;
  function size() { const dpr = Math.min(window.devicePixelRatio || 1, 2.5), w = innerWidth, h = innerHeight, most = matchMedia('(pointer: coarse)').matches ? 1.7e6 : 3.2e6, k = Math.min(dpr, Math.sqrt(most / Math.max(1, w * h))) * scale; const nw = Math.max(2, Math.round(w * k)), nh = Math.max(2, Math.round(h * k)); if (nw !== W || nh !== H) { W = view.width = nw; H = view.height = nh; } }
  addEventListener('resize', size); size();
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000), on = playing(); last = now; const clk = (now - t00) / 1000;
    // the song's time: the sound's own steps can be coarse, so it runs on by itself and is drawn towards them
    if (on) { clockT += dt; const at = off + Math.max(0, ac.currentTime - t0 - Math.min(0.3, ac.outputLatency || 0)), d = at - clockT; clockT = Math.abs(d) > 0.12 ? at : clockT + d * 0.08; } const t = Math.max(0, clockT), len = song.show.map.len;
    if (on && an) { an.getFloatFrequencyData(db); bandsOf(db, ac.sampleRate, spec); } else for (let i = 0; i < BANDS; i++) spec[i] += ((begun && !ended ? 0 : 0.16 + 0.10 * Math.sin(i * 0.8 + clk * 0.9)) - spec[i]) * 0.06;
    const ending = song === own && begun && !ended && t > len - 9.5, goal = !begun || ended || ending ? 1 : 0; poster += clamp(goal - poster, -dt / 2.4, dt / 4.5); lit = clamp(lit + (poster > 0.5 && !greeting && clk > 0.3 ? dt / 1.7 : -dt / 0.7)); // (the title makes room for the greeting)
    const wide = innerWidth / innerHeight > 1.15, S = song.show.state(t, { spec, poster, clock: clk + 20, still: still.matches, wide, aspect: W / H }); drawScene(g, W, H, S);
    if (lit > 0) title(g, W, H, still.matches ? (poster > 0.5 && !greeting ? 1 : 0) : lit, clk, still.matches, ended || ending ? 1 : 0);
    if (greeting) { pg.setTransform(2.15, 0, 0, 2.15, 0, 0); card(pg, 400, 400, clk, still.matches); }
    // the dock
    const idle = on && now - seen > 3200 && !(byKey && $('dock').contains(document.activeElement)) && !drag; $('dock').classList.toggle('away', idle); $('corner').classList.toggle('away', idle); document.body.style.cursor = idle ? 'none' : '';
    if (!drag && begun && ++count % 6 === 0) { const u = clamp(pos() / len); sk.value = Math.round(u * 1000); sk.style.setProperty('--at', (u * 100).toFixed(1) + '%'); $('time').textContent = `${clock(pos())} / ${clock(len)}`; } if (now > noteAt) { say(''); noteAt = Infinity; }
    // a machine that can't keep up gets a smaller picture, step by step; if that made it no faster (a screen held at 30 frames), it goes back and stays
    if (dt > 0 && dt < 0.1 && clk > 4) { sum += dt; num++; } if (num >= 80) { const avg = sum / num; sum = num = 0; if (before && avg > before * 0.93) { scale = Math.min(1, scale / 0.8); tried = 9; size(); } before = 0; if (avg > 0.024 && scale > 0.5 && tried < 4) { before = avg; tried++; scale *= 0.8; size(); } }
  }
  layout(); requestAnimationFrame(frame); const warm = [...WARM], some = () => { const e = performance.now() + 6; while (warm.length && performance.now() < e) warm.shift()(); if (warm.length) setTimeout(some, 24); }; setTimeout(some, 120);
}
