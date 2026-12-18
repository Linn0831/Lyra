// ---------- the video export (E): the visual rendered frame by frame at song times in + k / fps into a canvas of the chosen size, encoded
// with WebCodecs (H.264), the song's audio from in to out encoded with it (AAC, or Opus where the browser has no AAC encoder: Chrome on
// Linux), written to an MP4. Nothing is captured from the screen, so the file is smooth and in sync whatever the machine manages.
// Where the browser offers a save dialog for files (Chrome / Edge) the file is written straight to disk as it renders; otherwise it
// is kept in memory and downloaded at the end. The live view pauses while it runs and shows every tenth frame ----------
const XRES = { 1080: [1920, 1080], 1440: [2560, 1440], 2160: [3840, 2160] }, XBPP = [0.07, 0.11, 0.17, 0.26];
const xo = { res: '1080', shape: 'wide', fps: '60', range: 'whole', q: '1', audio: 'auto', lyr: 'on' }; // the panel's choices (kept in this browser with the settings)
try { Object.assign(xo, JSON.parse(localStorage.getItem(PKEY + '-export')) || {}); } catch (e) { /* none */ }
if (!XSHAPES.includes(xo.shape)) xo.shape = 'wide';
// the frame's size: the resolution is the short side; wide 16:9, tall 9:16 (phones: Shorts, Reels, TikTok), square 1:1
const xDims = o => { const [w, h] = XRES[o.res] || XRES[1080]; return o.shape === 'tall' ? [h, w] : o.shape === 'square' ? [h, h] : [w, h]; };
const XSHAPE_TAG = { wide: '', tall: '_9x16', square: '_1x1' };
const xpanelEl = document.getElementById('xpanel');
let xRun = null, xLast = null; // the export running (its cancel flag, progress); the last file (memory: to save again)
// an XFD being made (75-xfd.js; busy while its songs are prepared and its frames render; stop: its CANCEL), and the panel's choices for it:
// the songs ticked and their starts (by playlist id), the parts the last one got
const XD = { busy: false, stop: false, on: new Map(), at: new Map(), got: new Map(), sig: '' };
const xBitrate = o => { const [w, h] = xDims(o); return Math.min(160e6, Math.round(XBPP[+o.q] * w * h * +o.fps)); };
function xRange() { const a = xo.range === 'inout' && xpIn !== null ? xpIn : 0, b = xo.range === 'inout' && xpOut !== null ? xpOut : song.dur; return [Math.min(a, b), Math.max(a, b)]; }
function avcCodecs(w, h, fps) { // H.264 High, then Main, at the smallest level that holds the frame size and rate, then the higher ones
  const fs = Math.ceil(w / 16) * Math.ceil(h / 16), mbps = fs * fps, L = [[0x28, 8192, 245760], [0x2a, 8704, 522240], [0x32, 22080, 589824], [0x33, 36864, 983040], [0x34, 36864, 2073600]];
  const lv = L.filter(([, f, r]) => f >= fs && r >= mbps).map(l => l[0]);
  return ['64', '4d'].flatMap(p => lv.map(l => `avc1.${p}00${l.toString(16)}`));
}
async function videoConfig(w, h, fps, bitrate) {
  if (typeof VideoEncoder === 'undefined') return null;
  for (const codec of avcCodecs(w, h, fps)) for (const hw of ['no-preference', 'prefer-software']) {
    const c = { codec, width: w, height: h, bitrate, framerate: fps, avc: { format: 'avc' }, latencyMode: 'quality', hardwareAcceleration: hw };
    try { if ((await VideoEncoder.isConfigSupported(c)).supported) return c; } catch (e) { /* try the next */ }
  }
  return null;
}
async function audioConfig(want, sr, ch, q) {
  if (typeof AudioEncoder === 'undefined') return null;
  const list = want === 'opus' ? ['opus'] : want === 'aac' ? ['mp4a.40.2'] : ['mp4a.40.2', 'opus'];
  for (const codec of list) {
    const c = { codec, sampleRate: sr, numberOfChannels: ch, bitrate: codec === 'opus' ? (+q >= 2 ? 256000 : 192000) : (+q >= 2 ? 320000 : 256000) };
    try { if ((await AudioEncoder.isConfigSupported(c)).supported) return c; } catch (e) { /* next */ }
  }
  return null;
}
// encode [a, b) seconds of the song's channels from sample i0 (a + delay) -> { chunks: [{ data, ts (samples), dur }], description }
async function encodeAudio(cfg, i0, i1, cancel, src = song) { // (src: the samples, chL and chR: the song's, or an XFD's mix)
  const chunks = []; let meta = null, fail = null;
  const enc = new AudioEncoder({ output: (c, m) => { const d = new Uint8Array(c.byteLength); c.copyTo(d); chunks.push({ data: d, ts: c.timestamp, dur: c.duration }); if (m && m.decoderConfig) meta = m.decoderConfig; }, error: e => { fail = e; } });
  enc.configure(cfg);
  const sr = cfg.sampleRate, B = 4800;
  for (let i = i0, k = 0; i < i1; i += B, k++) {
    const n = Math.min(B, i1 - i), d = new Float32Array(2 * n);
    for (let j = 0; j < n; j++) { const x = i + j; d[j] = x >= 0 && x < src.chL.length ? src.chL[x] : 0; d[n + j] = x >= 0 && x < src.chR.length ? src.chR[x] : 0; }
    const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((i - i0) / sr * 1e6), data: d });
    enc.encode(ad); ad.close();
    if (k % 20 === 0) { while (enc.encodeQueueSize > 20) await new Promise(r => setTimeout(r, 1)); if (cancel && cancel()) break; }
    if (fail) break;
  }
  await enc.flush(); enc.close(); if (fail) throw fail;
  return { chunks, decoderConfig: meta };
}
// the encoder's delay in samples: a 2 s probe from the song's loudest part is encoded and decoded again (with the Opus pre-skip zeroed,
// so no decoder trims anything) and lined up with the source by cross-correlation. The export then feeds the encoder from in + delay,
// so the encoder's leading samples (AAC priming, Opus look-ahead) fill exactly that delay and the real sound starts on time
async function audioDelay(cfg) {
  const sr = cfg.sampleRate, f = song.f.en, win = Math.round(2 / HOP); let best = 0, bi = 0, acc = 0;
  for (let i = 0; i < f.length; i++) { acc += f[i]; if (i >= win) acc -= f[i - win]; if (i >= win - 1 && acc > best) { best = acc; bi = i - win + 1; } }
  const i0 = Math.round(bi * HOP * sr), n = 2 * sr, { chunks, decoderConfig } = await encodeAudio(cfg, i0, i0 + n);
  let desc = decoderConfig && decoderConfig.description ? bytesOf(decoderConfig.description) : undefined;
  if (desc && cfg.codec === 'opus' && desc.length >= 12) { desc = desc.slice(); desc[10] = desc[11] = 0; }
  const out = []; let fail = null;
  const dec = new AudioDecoder({ output: d => { const m = new Float32Array(d.numberOfFrames), r = new Float32Array(d.numberOfFrames);
    d.copyTo(m, { planeIndex: 0, format: 'f32-planar' }); if (d.numberOfChannels > 1) d.copyTo(r, { planeIndex: 1, format: 'f32-planar' }); else r.set(m);
    for (let j = 0; j < m.length; j++) m[j] += r[j]; out.push(m); d.close(); }, error: e => { fail = e; } });
  dec.configure({ codec: cfg.codec, sampleRate: sr, numberOfChannels: 2, ...(desc ? { description: desc } : {}) });
  for (const c of chunks) dec.decode(new EncodedAudioChunk({ type: 'key', timestamp: c.ts, duration: c.dur, data: c.data }));
  await dec.flush(); dec.close(); if (fail) throw fail;
  const y = new Float32Array(out.reduce((a, m) => a + m.length, 0)); let k = 0; for (const m of out) { y.set(m, k); k += m.length; }
  const x = new Float32Array(n); for (let j = 0; j < n; j++) x[j] = (song.chL[i0 + j] || 0) + (song.chR[i0 + j] || 0);
  return xcorrLag(x, y, 8192);
}
function xcorrLag(x, y, maxLag) { // the lag (0..maxLag samples) at which y best repeats x, scored over x's middle second; -1: no clear match
  const a = Math.floor(x.length / 4), len = Math.min(Math.floor(x.length / 2), y.length - maxLag - a);
  if (len < 1000) return -1;
  let ex = 0; for (let j = 0; j < len; j++) ex += x[a + j] * x[a + j];
  let best = -Infinity, lag = -1;
  for (let L = 0; L <= maxLag; L++) { let s = 0, ey = 0; for (let j = 0; j < len; j += 2) { const v = y[a + L + j]; s += x[a + j] * v; ey += v * v; } const c = s / Math.sqrt(ex * ey / 2 + 1e-12); if (c > best) { best = c; lag = L; } }
  return best > 0.5 ? lag : -1;
}
function memorySink() { const parts = []; let n = 0; return { parts,
  write(b) { parts.push(b); n += b.length; },
  patch(p, b) { let k = 0; for (const x of parts) { if (p < k + x.length) { x.set(b, p - k); return; } k += x.length; } } }; }
async function fileSink(name) {
  const h = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: 'MP4 video', accept: { 'video/mp4': ['.mp4'] } }] });
  const w = await h.createWritable(); let pos = 0;
  return { write: async b => { await w.write({ type: 'write', position: pos, data: b }); pos += b.length; }, patch: (p, b) => w.write({ type: 'write', position: p, data: b }),
    close: () => w.close(), abort: () => w.abort().catch(() => {}) };
}
const xName = () => `${(song.name || 'song').replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]+/g, '_')}_lyra_${xo.res}p${xo.fps}${XSHAPE_TAG[xo.shape] || ''}.mp4`;
function xMsg(text, cls = 'msg') { const el = document.getElementById('x_msg'); if (el) { el.className = cls; el.textContent = text; } }
function xProg(u) { const el = document.getElementById('x_prog'); if (el) el.style.width = `${(100 * Math.min(1, Math.max(0, u))).toFixed(1)}%`; }
const xTime = s => s >= 3600 ? `${Math.floor(s / 3600)}:${fmt(s % 3600).padStart(5, '0')}` : fmt(s);
async function exportVideo(plan = null) { // plan: an XFD's timeline (75-xfd.js): its own length, sound and song at each moment
  if (!song || xRun) return;
  const [w, h] = xDims(xo), fps = +xo.fps, [a, b] = plan ? [0, plan.dur] : xRange(), nF = Math.max(1, Math.round((b - a) * fps)), sr = song.sr;
  const vcfg = await videoConfig(w, h, fps, xBitrate(xo));
  if (!vcfg) { xMsg(tr('x_nocodec'), 'warn'); return; }
  const acfg = await audioConfig(xo.audio, sr, 2, xo.q);
  const run = xRun = { stop: false, t0: performance.now() }; panelXSync();
  const warn = !acfg ? tr('x_noaudio') : acfg.codec === 'opus' && xo.audio !== 'opus' ? tr('x_opus') : '';
  let sink = null, file = false;
  try {
    if (window.showSaveFilePicker) { try { sink = await fileSink(plan ? plan.name : xName()); file = true; } catch (e) { if (e && e.name === 'AbortError') throw e; sink = null; } }
    if (!sink) sink = memorySink();
    if (playing) pause();
    // the sound first (it is small): its delay, then the range from in + delay
    let audio = null;
    if (acfg) {
      xMsg(tr('x_audio_enc'));
      let d = plan ? -1 : await audioDelay(acfg); run.delay = d; if (d < 0) d = acfg.codec === 'opus' ? 312 : 1024; // no clear match (a silent song; an XFD): the usual delays
      const i0 = Math.round(a * sr) + d, i1 = Math.round(b * sr) + d;
      audio = await encodeAudio(acfg, i0, i1, () => run.stop, plan ? { chL: plan.L, chR: plan.R } : song);
      if (run.stop) throw new DOMException('cancelled', 'AbortError');
    }
    const W4 = mp4.writer(sink), vt = W4.track({ kind: 'video', ts: fps * 1000, w, h }), at = audio && W4.track({ kind: 'audio', ts: sr, sr, ch: 2, codec: acfg.codec === 'opus' ? 'opus' : 'aac', bitrate: acfg.bitrate });
    if (at) { const dc = audio.decoderConfig; at.description = dc && dc.description ? bytesOf(dc.description) : null; }
    let ai = 0, vFail = null, got = 0;
    const aDur = audio ? Math.round((b - a) * sr) : 0;
    const putAudio = upTo => { // the audio samples that start before upTo (samples), interleaved with the video
      while (audio && ai < audio.chunks.length) { const c = audio.chunks[ai], ts = Math.round(c.ts * sr / 1e6); if (ts >= upTo || ts >= aDur) break;
        W4.sample(at, c.data, ts, Math.round(c.dur * sr / 1e6) || 1024, true); ai++; }
    };
    const venc = new VideoEncoder({ output: (c, m) => {
      if (m && m.decoderConfig) { if (m.decoderConfig.description) vt.description = bytesOf(m.decoderConfig.description); vt.colorSpace = m.decoderConfig.colorSpace; }
      const d = new Uint8Array(c.byteLength); c.copyTo(d); const k = Math.round(c.timestamp * fps / 1e6);
      putAudio(Math.round(k / fps * sr)); W4.sample(vt, d, k * 1000, 1000, c.type === 'key'); got++;
    }, error: e => { vFail = e; } });
    venc.configure(vcfg);
    // render: the export canvas stands in for the page's (the composition scaled to the chosen size), the field warmed up at in
    const xc = document.createElement('canvas'); xc.width = w; xc.height = h;
    const keep = { cv, ctx, VS, VOX, VOY, VX0, VY0, VX1, VY1 }, mainCtx = ctx, xctx = xc.getContext('2d');
    xp = { t: plan ? plan.at(0) : a, shape: xo.shape }; field.reset();
    try {
      for (let k = 0; k < nF; k++) {
        if (run.stop || vFail || W4.error) break;
        xp.t = plan ? plan.at(a + k / fps) : a + k / fps;
        cv = xc; ctx = xctx; frameView(w, h, xo.shape);
        tlRender();
        ({ cv, ctx, VS, VOX, VOY, VX0, VY0, VX1, VY1 } = keep);
        const vf = new VideoFrame(xc, { timestamp: Math.round(k * 1e6 / fps), duration: Math.round(1e6 / fps) });
        venc.encode(vf, { keyFrame: k % (2 * fps) === 0 }); vf.close();
        if (k % 10 === 0) { mainCtx.setTransform(1, 0, 0, 1, 0, 0); mainCtx.drawImage(xc, 0, 0, cv.width, cv.height); }
        while (venc.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 1));
        if (k % 4 === 0) { const el = (performance.now() - run.t0) / 1000, rate = (k + 1) / el;
          xProg((k + 1) / nF); xMsg(`${tr('x_frames').replace('{i}', k + 1).replace('{n}', nF)} · ${tr('x_speed').replace('{fps}', rate.toFixed(1)).replace('{left}', xTime((nF - k - 1) / rate))}`);
          await new Promise(r => setTimeout(r, 0)); }
      }
      if (!run.stop && !vFail) await venc.flush();
    } finally { ({ cv, ctx, VS, VOX, VOY, VX0, VY0, VX1, VY1 } = keep); xp = null; if (plan) plan.done(); field.reset(); try { venc.close(); } catch (e) { /* closed */ } }
    if (vFail) throw vFail; if (run.stop) throw new DOMException('cancelled', 'AbortError');
    putAudio(Infinity);
    xMsg(tr('x_finish')); const size = await W4.finish();
    if (file) await sink.close(); else xLast = { blob: new Blob(sink.parts, { type: 'video/mp4' }), name: plan ? plan.name : xName() };
    if (!file) xSave();
    const el = (performance.now() - run.t0) / 1000;
    xProg(1); xMsg(`${tr('x_done').replace('{size}', `${(size / 1048576).toFixed(1)} MB`).replace('{time}', xTime(el))}${file ? ' · ' + tr('x_saved') : ''}${warn ? ' · ' + warn : ''}`, warn ? 'warn' : 'msg');
    window.__export = { frames: nF, got, audioChunks: ai, delay: run.delay, codec: vcfg.codec, audio: acfg && acfg.codec, size, seconds: el }; // (tests)
  } catch (e) {
    if (sink && sink.abort) sink.abort();
    if (e && e.name === 'AbortError') { xProg(0); xMsg(tr('x_cancelled')); } else { xMsg(tr('x_fail').replace('{e}', String(e && e.message || e)), 'warn'); }
  } finally { xRun = null; panelXSync(); }
}
function xSave() { if (!xLast) return; const u = URL.createObjectURL(xLast.blob), l = document.createElement('a'); l.href = u; l.download = xLast.name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
const xParse = v => { v = String(v).trim(); if (!v) return null; const p = v.split(':').map(Number); if (p.some(isNaN)) return null; return p.reduce((acc, x) => acc * 60 + x, 0); };
function xpBuild() {
  const sel = (id, items) => `<select id="x_${id}">${items.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>`;
  const row = (lab, ctl, out = '') => `<label><span>${lab}</span>${ctl}${out}</label>`;
  xpanelEl.innerHTML = `<h4>${tr('x_title')}</h4>`
    + row(tr('x_res'), sel('res', [['1080', '1080p'], ['1440', '1440p'], ['2160', '2160p (4K)']]), '<output id="xv_res"></output>')
    + row(tr('x_shape'), sel('shape', [['wide', '16:9'], ['tall', '9:16'], ['square', '1:1']]), '<output id="xv_shape"></output>')
    + row(tr('x_fps'), sel('fps', [['30', '30'], ['60', '60']]), '<output>fps</output>')
    + row(tr('x_range'), sel('range', [['whole', tr('o_whole')], ['inout', tr('o_inout')]]), '<output></output>')
    + row(tr('x_in'), '<input type="text" id="x_in" spellcheck="false" placeholder="0:00.0">', `<button id="x_hin" title="${tr('x_here')}">[ ▸</button>`)
    + row(tr('x_out'), '<input type="text" id="x_out" spellcheck="false">', `<button id="x_hout" title="${tr('x_here')}">▸ ]</button>`)
    + row(tr('x_quality'), sel('q', [['0', tr('o_q1')], ['1', tr('o_q2')], ['2', tr('o_q3')], ['3', tr('o_q4')]]), '<output id="xv_q"></output>')
    + row(tr('x_audio'), sel('audio', [['auto', tr('o_a_auto')], ['aac', tr('o_a_aac')], ['opus', tr('o_a_opus')]]), '<output></output>')
    + row(tr('x_lyrics'), sel('lyr', [['on', tr('o_xl_on')], ['off', tr('o_xl_off')]]), '<output></output>')
    + '<small id="x_info"></small><button id="x_go" class="go"></button><div class="prog"><u id="x_prog"></u></div><small id="x_msg" class="msg"></small><button id="x_again" hidden></button>'
    + `<small>${tr('x_note')}</small>`;
  const $ = id => document.getElementById('x_' + id), save = () => { try { localStorage.setItem(PKEY + '-export', JSON.stringify(xo)); } catch (e) { /* off */ } };
  for (const k of ['res', 'shape', 'fps', 'range', 'q', 'audio', 'lyr']) $(k).addEventListener('change', e => { xo[k] = e.target.value; save(); e.target.blur(); panelXSync(); });
  $('in').addEventListener('change', e => { xpIn = song ? Math.min(song.dur, Math.max(0, xParse(e.target.value) ?? 0)) : null; if (e.target.value.trim() === '') xpIn = null; xo.range = 'inout'; panelXSync(); });
  $('out').addEventListener('change', e => { xpOut = song ? Math.min(song.dur, Math.max(0, xParse(e.target.value) ?? song.dur)) : null; if (e.target.value.trim() === '') xpOut = null; xo.range = 'inout'; panelXSync(); });
  $('hin').addEventListener('click', e => { setInOut(0); e.target.blur(); });
  $('hout').addEventListener('click', e => { setInOut(1); e.target.blur(); });
  $('go').addEventListener('click', e => { e.target.blur(); if (xRun) xRun.stop = true; else exportVideo(); });
  $('again').addEventListener('click', e => { e.target.blur(); xSave(); });
  xdBuild(); brBuild(); // (the XFD's part: 75-xfd.js; the bridge's: 52-bridge.js)
}
function setInOut(which) { if (!song) return; const t0 = Math.round(songT() * 10) / 10; if (which) xpOut = t0; else xpIn = t0; xo.range = 'inout'; if (!xpanelEl.hidden) panelXSync(); }
function panelXSync() {
  if (xpanelEl.hidden) return;
  if (!xpanelEl.firstChild) xpBuild();
  const $ = id => document.getElementById('x_' + id);
  for (const k of ['res', 'shape', 'fps', 'range', 'q', 'audio', 'lyr']) $(k).value = xo[k];
  for (const k of ['res', 'shape', 'fps', 'range', 'q', 'audio', 'lyr', 'in', 'out', 'hin', 'hout']) $(k).disabled = !!xRun || XD.busy;
  document.getElementById('xv_shape').textContent = xDims(xo).join('×');
  if (document.activeElement !== $('in')) $('in').value = xpIn === null ? '' : fmt2(xpIn);
  if (document.activeElement !== $('out')) $('out').value = xpOut === null ? '' : fmt2(xpOut);
  document.getElementById('xv_q').textContent = `${(xBitrate(xo) / 1e6).toFixed(0)} Mb/s`;
  $('again').hidden = !xLast || !!xRun; $('again').textContent = tr('x_save');
  const go = $('go'); go.textContent = xRun ? tr('x_cancel') : tr('x_go'); go.disabled = !song && !xRun || XD.busy && !xRun;
  brSync(); xdSync();
  if (!song) { $('info').textContent = tr('x_nosong'); return; }
  const [a, b] = xRange(), n = Math.round((b - a) * +xo.fps);
  $('info').textContent = `${xDims(xo).join('×')} · ${xo.fps} fps · ` + tr('x_info').replace('{dur}', `${fmt2(a)} → ${fmt2(b)}`).replace('{n}', n).replace('{mb}', Math.round((b - a) * (xBitrate(xo) + 256000) / 8 / 1048576));
}

