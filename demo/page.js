// The demo page (index.html): its text in two languages, the player embedded below the sky, the demo song handed to it.
// The player is used only through what it offers any page: its URL (?src= ?play= ?look= ?theme= ?lang= ?preview= and the look's
// settings), dropping a file on it, and lyraBridge.set() / setOpt() for a setting while it runs (documented in the README).
// It opens in the star look (look=star, its own files src/js/75-look-star.js): the page wears the same night-sky colours. The visitor's own saved player settings are left as they were.
(function (root) {
  'use strict';
  const TEXT = {
    zh: {
      doc_title: 'Lyra · 开源音乐可视化',
      nav_demo: '演示', nav_features: '功能', nav_ai: '和 AI 一起做', nav_github: 'GitHub', lang_switch: 'English', lang_switch_label: 'Switch to English',
      hero_kicker: '开源 · 在浏览器里运行 · 以天琴座为名',
      hero_lead: '让音乐被看见。Lyra 是一个开源的音乐可视化播放器：把歌拖进来，它就在你自己的电脑上分析节拍和频谱，画出跟着音乐跳动的画面。',
      hero_play: '播放演示曲《Vega》', hero_own: '用我自己的歌',
      hero_note: '演示曲由这个页面里的代码现场合成，没有下载任何音频文件。',
      lyre_hint: '点一下星空，再划过天琴座的琴弦', vega: '织女星 Vega', sky_label: '天琴座星图：点一下，再划过琴弦就能弹；也可以按数字键 1 到 6',
      stage_title: '现场演示', stage_lead: '这就是 Lyra 播放器本身，和你下载后打开的是同一个文件。现在用的是星空外观：天琴座随节拍发亮，星盘刻度就是频谱。',
      status_idle: '还没有歌，画面在待机。点“播放演示曲”，或把你自己的音频文件拖到画面上。',
      status_synth: '正在合成《Vega》……',
      status_ready: '《Vega》已经交给播放器。点一下画面就能用键盘：空格暂停，← → 快退快进，P 打开设置，E 导出视频。',
      status_auto: '《Vega》已经在播放器里。没有声音的话，点一下页面任意处。',
      status_own: '{name} 已经交给播放器，只在这个浏览器里分析。',
      status_fail: '这个浏览器没能合成演示曲：{e}',
      status_file: '从本地文件打开这一页时，浏览器不让播放器读取演示曲。请通过网址打开，或直接打开 lyra.html 再拖入歌曲。',
      look_title: '星空外观', other_title: '其他外观',
      p_night: '夜空', p_chart: '星图', p_horizon: '地平线', p_meteor: '流星雨', p_default: '默认', p_cute: '可爱',
      p_night_d: '深蓝夜空，星盘一样的环形频谱', p_chart_d: '浅色主题：像一张印在纸上的星图', p_horizon_d: '频谱变成从地平线升起的光柱',
      p_meteor_d: '星星更多，流星更多', p_default_d: 'Lyra 的默认外观', p_cute_d: '可爱外观（白天的天空）',
      open_full: '全屏打开播放器', open_preview: '特效对比页', pick_file: '选择音频文件',
      own_title: '放你自己的歌',
      own_body: '把 MP3、WAV、FLAC 等音频文件拖到上面的画面里，或者点“选择音频文件”。歌曲只在你的浏览器里解码和分析，不会上传。桌面版 Chrome 或 Edge 效果最好。',
      features_title: '它能做什么',
      f1_t: '立体声频谱', f1_b: '左右声道分开画，节拍钟、电平表、响度和波形一起跟着音乐动。',
      f2_t: '导出视频', f2_b: '按 E，按歌曲的时间一帧一帧渲染成 MP4，电脑慢也不会掉帧。',
      f3_t: '歌单、唱盘、歌词', f3_b: '几首歌排成歌单，封面变成转动的唱盘，.lrc 歌词同步显示。',
      f4_t: '三种外观', f4_b: '默认、可爱、星空三种外观，深浅两种主题。另有雪花屏、反色、背景模糊等特效，都能写进网址带走。',
      f5_t: '桌面壁纸', f5_b: '有 Wallpaper Engine 版本，跟着电脑里正在放的声音动。',
      f6_t: '16 种界面语言', f6_b: '在设置里切换，或在网址里加 ?lang=。',
      ai_title: '和 AI 一起做音乐可视化',
      ai_lead: 'Lyra 不只想做一个播放器：它要让每个人都能借助 AI，做出自己的音乐可视化。所以它的设置、特效和每一帧背后的数据，都开放给脚本和 AI 工具。',
      ai_1: '把每一帧的数据和透明画面导出到 After Effects、Blender、DaVinci Resolve 和 OBS，附带让 AI 助手通过 MCP 来操作的说明。',
      ai_2: 'cue-midi 协议草案：用编曲软件导出的 MIDI 文件来指挥画面。',
      ai_3: '脚本接口：lyraBridge.describe() 列出全部设置，lyraBridge.set({ look: \'star\' }) 修改设置；网址参数也一样能用：',
      ai_link1: 'bridge 说明', ai_link2: 'cue-midi 指南', ai_link3: '源代码',
      foot_1: 'Lyra 以 MIT 许可开源。',
      foot_2: '演示曲《Vega》和这片星空都是代码做出来的：天琴座按真实星位简化绘制，琴弦、星盘和流星是想象出来的。本页没有任何音频或图片文件。',
    },
    en: {
      doc_title: 'Lyra · open-source music visualizer',
      nav_demo: 'Demo', nav_features: 'Features', nav_ai: 'Make it with AI', nav_github: 'GitHub', lang_switch: '中文', lang_switch_label: '切换到中文',
      hero_kicker: 'Open source · in your browser',
      hero_lead: 'See your music. Lyra is an open-source music visualizer: drop in a song and it analyses the beat and the spectrum on your own computer, then draws a picture that moves with the music.',
      hero_play: 'Play the demo song “Vega”', hero_own: 'Use my own song',
      hero_note: 'The demo song is synthesised by this page’s code as you listen. No audio file is downloaded.',
      lyre_hint: 'Tap the sky, then sweep across the strings of the Lyre', vega: 'Vega', sky_label: 'Star map of Lyra: tap, then sweep across the strings to play them, or press the keys 1 to 6',
      stage_title: 'Live demo', stage_lead: 'This is the Lyra player itself, the same file you get when you download it, here in its star look: the Lyre lights up on the beat, and the astrolabe’s scale is the spectrum.',
      status_idle: 'No song yet, so the player is idling. Press “Play the demo song”, or drop an audio file of your own onto the picture.',
      status_synth: 'Synthesising “Vega”…',
      status_ready: '“Vega” is in the player. Click the picture to use the keyboard: Space pauses, ← → seek, P opens the settings, E exports a video.',
      status_auto: '“Vega” is in the player. If you hear nothing, tap anywhere on the page.',
      status_own: '{name} is in the player, analysed in this browser only.',
      status_fail: 'This browser could not synthesise the demo song: {e}',
      status_file: 'Opened from a local file, the browser keeps the demo song from the player. Open this page from the web, or open lyra.html and drop a song on it.',
      look_title: 'Star look', other_title: 'Other looks',
      p_night: 'Night sky', p_chart: 'Star chart', p_horizon: 'Horizon', p_meteor: 'Meteor shower', p_default: 'Default', p_cute: 'Cute',
      p_night_d: 'A deep blue night, with a spectrum round like an astrolabe', p_chart_d: 'The light theme: a star chart printed on paper', p_horizon_d: 'The spectrum as pillars of light rising from the horizon',
      p_meteor_d: 'More stars and more meteors', p_default_d: 'Lyra’s default look', p_cute_d: 'The cute look (a daytime sky)',
      open_full: 'Open the full player', open_preview: 'Compare the effects', pick_file: 'Choose an audio file',
      own_title: 'Play your own song',
      own_body: 'Drop an MP3, WAV, FLAC or other audio file onto the picture above, or press “Choose an audio file”. The song is decoded and analysed in your browser and never uploaded. Desktop Chrome or Edge work best.',
      features_title: 'What it does',
      f1_t: 'Stereo spectrum', f1_b: 'Left and right drawn apart, with a beat clock, meters, loudness and waveforms that follow the music.',
      f2_t: 'Video export', f2_b: 'Press E to render an MP4 frame by frame from the song’s time, smooth even on a slow computer.',
      f3_t: 'Playlists, disc, lyrics', f3_b: 'Line songs up in a playlist, see the cover on a spinning disc, show synced .lrc lyrics.',
      f4_t: 'Three looks', f4_b: 'Default, cute and star, each with a dark and a light theme. Plus effects such as TV static, inversion and background blur, all carried in the URL.',
      f5_t: 'Desktop wallpaper', f5_b: 'A Wallpaper Engine build moves with whatever your computer is playing.',
      f6_t: '16 languages', f6_b: 'Switch in the settings, or add ?lang= to the URL.',
      ai_title: 'Make music visuals with AI',
      ai_lead: 'Lyra means to be more than a player: it should let anyone make their own music visuals with the help of AI. So its settings, its effects and the data behind every frame are open to scripts and AI tools.',
      ai_1: 'Export each frame’s data and transparent frames to After Effects, Blender, DaVinci Resolve and OBS, with guides for letting an AI assistant drive them over MCP.',
      ai_2: 'cue-midi, a draft protocol for directing the picture with a MIDI file exported from your DAW.',
      ai_3: 'Scripting: lyraBridge.describe() lists every setting and lyraBridge.set({ look: \'star\' }) changes them. The URL takes the same settings:',
      ai_link1: 'bridge guide', ai_link2: 'cue-midi guide', ai_link3: 'Source code',
      foot_1: 'Lyra is open source under the MIT licence.',
      foot_2: 'The demo song “Vega” and this sky are made by code: the Lyre is drawn from the real star positions, simplified; its strings, the astrolabe and the meteors are imagined. This page contains no audio or image files.',
    },
  };
  // the looks offered under the player: settings by name, as the player's URL and lyraBridge.set() take them (theme is the URL's)
  const STAR = { look: 'star', sspec: 'astrolabe', sstars: 0.7, smeteor: 0.5 };
  const PRESETS = {
    night: { ...STAR, theme: 'dark' },
    chart: { ...STAR, theme: 'light' },
    horizon: { ...STAR, theme: 'dark', sspec: 'horizon' },
    meteor: { ...STAR, theme: 'dark', sstars: 1, smeteor: 1 },
    default: { look: 'default', theme: 'dark' },
    cute: { look: 'cute', theme: 'light' },
  };
  const PLAYER = 'lyra.html';
  const query = preset => Object.entries(PRESETS[preset] || PRESETS.night).map(([k, v]) => k + '=' + v).join('&');
  const playerLang = lang => lang === 'zh' ? 'zh-Hans' : 'en';
  function langOf(search, navLang) { // ?lang=zh / en, else the browser's language
    const q = new URLSearchParams(search || '').get('lang');
    if (q) return /^zh/i.test(q) ? 'zh' : 'en';
    return /^zh/i.test(navLang || '') ? 'zh' : 'en';
  }
  // the embedded player: preview=1 keeps the visitor's saved playlist and history out of it, and the demo out of them
  function playerUrl(base, { lang, preset, src, play, at } = {}) {
    const u = new URL(PLAYER, base), p = u.searchParams;
    p.set('preview', '1'); p.set('lang', playerLang(lang));
    for (const [k, v] of Object.entries(PRESETS[preset] || PRESETS.night)) p.set(k, String(v));
    if (src) { p.set('src', src); if (play) p.set('play', '1'); if (at) p.set('at', String(Math.round(at * 10) / 10)); }
    return u.href;
  }
  function fullUrl(base, { lang, preset } = {}) { // the player on its own (a new tab): the visitor's own list and settings, the chosen look for this visit
    const u = new URL(PLAYER, base), p = u.searchParams; p.set('lang', playerLang(lang));
    for (const [k, v] of Object.entries(PRESETS[preset] || PRESETS.night)) p.set(k, String(v));
    return u.href;
  }

  function start() {
    const $ = id => document.getElementById(id), frame = $('player');
    let lang = langOf(location.search, navigator.language), preset = 'night', songUrl = '', songFile = null, songShown = false, busy = false, status = ['status_idle'], sky = null;
    const tr = (k, vars) => { let s = TEXT[lang][k] || TEXT.en[k] || k; for (const v in vars || {}) s = s.replace('{' + v + '}', vars[v]); return s; };
    function setStatus(key, vars) { status = [key, vars]; $('status').textContent = tr(key, vars); }
    function applyText() {
      document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en';
      document.title = tr('doc_title');
      for (const el of document.querySelectorAll('[data-t]')) el.textContent = tr(el.dataset.t);
      for (const el of document.querySelectorAll('[data-t-title]')) el.title = tr(el.dataset.tTitle);
      for (const el of document.querySelectorAll('[data-t-label]')) el.setAttribute('aria-label', tr(el.dataset.tLabel));
      $('status').textContent = tr(status[0], status[1]);
      $('full').href = fullUrl(location.href, { lang, preset });
      $('compare').href = new URL('preview.html', location.href).href;
      if (sky) sky.setText({ vega: tr('vega') });
    }
    // a setting changed while the player runs, through its setOpt(); whatever that saves in this browser is put back as it was,
    // so the demo leaves the visitor's own player settings alone. False: the player offers no setOpt (then it is reloaded)
    function quietSet(k, v) { // k: a setting's name, or an object of several (then through lyraBridge.set, which also takes theme)
      let w; try { w = frame.contentWindow; if (!w || typeof w.setOpt !== 'function') return false; if (typeof k === 'object' && !(w.lyraBridge && typeof w.lyraBridge.set === 'function')) return false; } catch (e) { return false; }
      const before = new Map(); try { for (let i = 0; i < localStorage.length; i++) { const key = localStorage.key(i); before.set(key, localStorage.getItem(key)); } } catch (e) { /* storage off */ }
      try { if (typeof k === 'object') { const r = w.lyraBridge.set(k); if (r && r.skipped && r.skipped.length) return false; } else w.setOpt(k, v); } catch (e) { return false; }
      try {
        const keys = []; for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
        for (const key of keys) if (!before.has(key)) localStorage.removeItem(key); else if (localStorage.getItem(key) !== before.get(key)) localStorage.setItem(key, before.get(key));
      } catch (e) { /* storage off */ }
      return true;
    }
    const reload = () => { frame.src = playerUrl(location.href, { lang, preset, src: songShown ? songUrl : '', play: songShown }); };
    function markPreset(name) {
      preset = PRESETS[name] ? name : 'night';
      for (const b of document.querySelectorAll('[data-look]')) b.setAttribute('aria-pressed', String(b.dataset.look === preset));
      $('full').href = fullUrl(location.href, { lang, preset });
      $('fxcode').textContent = PLAYER + '?' + query(preset);
    }
    function setPreset(name) { markPreset(name); if (!quietSet(PRESETS[preset])) reload(); }
    function setLang(l) {
      lang = l; applyText();
      if (!quietSet('lang', playerLang(lang))) reload();
      try { const u = new URL(location.href); u.searchParams.set('lang', lang); history.replaceState(null, '', u.href); } catch (e) { /* file: */ }
    }
    const wait = ms => new Promise(r => setTimeout(r, ms));
    async function playDemo(quiet) {
      if (busy) return;
      if (quiet !== true) $('stage').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
      if (location.protocol === 'file:') { setStatus('status_file'); return; }
      busy = true; $('play').disabled = true;
      try {
        if (!songUrl) {
          setStatus('status_synth'); await wait(60); // (the message shows before the work starts)
          const song = root.LyraSong.render(), pic = root.LyraSky ? await root.LyraSky.cover(640) : null;
          const bytes = root.LyraSong.wav(song, { title: 'Vega', artist: 'Lyra', album: 'Lyra demo', comment: 'Synthesised in the browser by the Lyra demo page', cover: pic });
          songFile = new File([bytes], 'Vega.wav', { type: 'audio/wav' });
          songUrl = URL.createObjectURL(songFile); // (kept for the visit: the player fetches it again after a reload)
        }
        // the player fetches ?src=; where the page's rules forbid fetching a blob: address (a sandboxed preview), the song is dropped on it instead
        if (await fetch(songUrl).then(r => r.ok, () => false)) { songShown = true; frame.src = playerUrl(location.href, { lang, preset, src: songUrl, play: true }); }
        else { await loaded; if (!drop(songFile)) throw new Error('player not reachable'); songShown = false; }
        setStatus(quiet === true ? 'status_auto' : 'status_ready');
      } catch (e) { setStatus('status_fail', { e: String(e && e.message || e) }); }
      busy = false; $('play').disabled = false;
    }
    function drop(file) { // a file dropped onto the player exactly as if it had been dragged there
      try {
        const w = frame.contentWindow, dt = new DataTransfer(); dt.items.add(file);
        w.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); return true;
      } catch (e) { return false; }
    }
    function giveFile(file) { // a visitor's song
      if (drop(file)) { songShown = false; setStatus('status_own', { name: file.name }); } else setStatus('status_fail', { e: 'player not reachable' });
    }
    for (const b of document.querySelectorAll('[data-look]')) b.addEventListener('click', () => setPreset(b.dataset.look));
    $('lang').addEventListener('click', () => setLang(lang === 'zh' ? 'en' : 'zh'));
    $('play').addEventListener('click', () => playDemo());
    $('own').addEventListener('click', () => { $('stage').scrollIntoView({ behavior: 'smooth', block: 'center' }); $('pick').click(); });
    $('pickbtn').addEventListener('click', () => $('pick').click());
    $('pick').addEventListener('change', () => { const f = $('pick').files && $('pick').files[0]; if (f) giveFile(f); $('pick').value = ''; });
    // a browser that held the player's sound back (Safari, or a page opened without a click): the next tap lets it play.
    // (reads the player's own `ac` and `playing`; if those ever change names, this quietly does nothing)
    // Where the page's rules forbid eval: after a song started with no click at all (data-autostart), the first tap presses the
    // player's own Space once, which lets held sound play.
    let held = false;
    const wake = () => {
      try { frame.contentWindow.eval('typeof ac !== "undefined" && ac && playing && ac.state !== "running" && ac.resume()'); held = false; return; } catch (e) { /* no eval, or not reachable */ }
      if (held) { held = false; try { frame.contentWindow.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true })); } catch (e) { /* not reachable */ } }
    };
    const loaded = new Promise(r => frame.addEventListener('load', r, { once: true })); // (the first player page, before a song is dropped on it)
    frame.addEventListener('load', () => { try { frame.contentWindow.addEventListener('pointerdown', wake, true); } catch (e) { /* not reachable */ } });
    addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
    frame.src = playerUrl(location.href, { lang, preset });
    if (root.LyraSky && $('night')) root.LyraSky.backdrop($('night'));
    if (document.body.hasAttribute('data-autostart')) { held = !(navigator.userActivation && navigator.userActivation.hasBeenActive); playDemo(true); } // (a page that starts the demo song by itself)
    if (root.LyraSky) sky = root.LyraSky.mount($('sky'), { text: { vega: tr('vega') }, onPluck: () => $('hint').classList.add('gone') });
    markPreset('night'); applyText();
  }

  const api = { TEXT, PRESETS, PLAYER, playerUrl, fullUrl, langOf, start };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.LyraPage = api;
  if (typeof document !== 'undefined' && document.getElementById && document.getElementById('player')) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
