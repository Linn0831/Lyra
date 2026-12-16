// ---------- the live input (the Wallpaper Engine build): WE's spectrum of whatever the system plays, 128 values at ~30 Hz (64 bands a
// channel, low to high, L then R, about 0..1 and scaled by the system volume). No samples and no song to look ahead in, so:
// - auto level: each band group's level runs against its own running 95th percentile (tracked: a step up when above it, a twentieth
//   of a step down when below, ~11 dB/s up and ~0.6 dB/s down), standing in for the song's percentile; the sensitivity is a gain on top.
//   Off: fixed references (REF0, the test song's drop fed at full scale)
// - onsets: the rise of the low group (kicks) and of the high + mid groups (snares, hats) over the two frames before, against a
//   running reference, picked over a trailing mean with a refractory time; they drive the same pulses, break gate and chips as a song
// - silence: nothing over -60 dB (or 45 dB under the reference) for a second, or no frames for 1.5 s -> the idle loop; two frames of
//   sound bring it back
// - the side curves: six band groups as tones, each as loud as its group was when it left the outer edge (wave)
// - the beat clock: free-running at the BPM property, nudged onto the strong kicks (sync)
const live = (() => {
  const NB = NBAND, G = [[0, 14], [22, 44], [52, 64], [0, 64]]; // low ~40-150 Hz, mid ~300-2500 Hz, high ~5-16 kHz, all (if WE's bands are log-spaced as bandsOf's)
  const ATT = [0.03, 0.08, 0.05, 0.1], REL = [0.3, 0.5, 0.3, 0.6], RANGE = [15, 12, 12, 12]; // the song's followers and ranges (analyse, react)
  const REF0 = [-6, -18, -30, -14], STEP = 0.4; // the references with the auto level off (dB); the tracker's step (dB at 30 frames a second)
  const WG = [[0, 6], [6, 14], [14, 24], [24, 36], [36, 50], [50, 64]], WF = [5, 9, 15, 24, 37, 55], WW = [0.5, 0.42, 0.34, 0.28, 0.22, 0.18];
  const WD = 0.5, WH = 24; // the side curves: band groups, their tones (Hz: WF x WD cycles across a side), weights (each group against its own
  // loudest of the last ~8 s, so the highs show too); seconds across a side; frames kept
  const rawL = new Float32Array(NB), rawR = new Float32Array(NB), nL = new Float32Array(NB), nR = new Float32Array(NB); // n: at the reference scale (~ the song's bands)
  const db = new Float32Array(4), prev = new Float32Array(8), lev = new Float32Array(4), top = new Float32Array(4), ref = new Float32Array(4), lv = new Float32Array(4);
  const fRef = Float32Array.of(6, 6), fMean = new Float32Array(2), fLast = new Float32Array(2), SEC = new Float32Array(45), wav = new Float32Array(2 * 6 * WH), wRef = new Float32Array(12);
  const stLo = new Float32Array(128), stHi = new Float32Array(128), stBar = new Int32Array(128).fill(-1e9), S2 = [0, 0], Z2 = [0, 0];
  const hits = Array.from({ length: 24 }, () => ({ t: -9, s: 0, g: 0, id: 0 })); // the snare / hat onsets of the last ~LIFE s (a ring)
  const HN = 80, hist = new Float32Array(HN * 2 * NB), histT = new Float64Array(HN).fill(-1e9); let histI = 0; // the bands of the last ~2.6 s (the extras)
  const st = { on: false, agc: true, sync: true, seen: false, frames: 0, at: 0, dt: 1 / 30, t: 0, quiet: 9, loud: 0, gain: 0,
    en: 0, mid: 0, low: 0, kick: 0, hi: 0, kickN: 0, kT: -9, kS: 0, hT: -9, hitN: 0, secI: 0, secSum: 0, brkOn: false, tg: 0, brkV: 0,
    P: 0, pr: 0, dial: 0, dr: 0, q: 0, wavI: 0, lvl: [-90, -90], pk: [-90, -90], pkT: [-9, -9], pkF: [-9, -9], pM: [0, 0], pS: 0, m: -90, s: -90, bal: 0 };
  const kf = tc => 1 - Math.exp(-st.dt / tc), rf = g => st.agc ? ref[g] : REF0[g];
  const bpmNow = () => opt.bpm === 'auto' ? IDLE_BPM : opt.bpm;
  function wake() { // sound after silence (or the first): carry on from the idle loop's phase and break
    st.on = true; st.P = t; st.brkV = BRK; st.tg = 0; st.brkOn = false; SEC.fill(0); st.secSum = 0; st.secI = 0;
    for (let g = 0; g < 4; g++) { prev[2 * g] = prev[2 * g + 1] = db[g]; if (!st.seen) { lev[g] = db[g]; top[g] = ref[g] = db[g] + 3; } }
    st.seen = true;
  }
  function rise(g) { // the group's rise in dB over the two frames before, gated by its level (24 dB under the reference -> 0)
    return Math.max(0, db[g] - 0.5 * (prev[2 * g] + prev[2 * g + 1])) * Math.min(1, Math.max(0, (db[g] - rf(g) + 24) / 24) * 1.6);
  }
  function onsetF(i, x) { // a rise -> its strength against the 95th percentile of the rises over 0.5 dB (~1: a typical onset), 0 under the trailing floor
    if (x > 0.5) fRef[i] = Math.max(1, fRef[i] + (x > fRef[i] ? 0.95 : -0.05) * 0.25 * st.dt * 30);
    const f = x / fRef[i]; fMean[i] += (f - fMean[i]) * kf(0.5); fLast[i] = f;
    return f > (i ? 0.2 + 1.2 * fMean[i] : 0.3 + 1.5 * fMean[i]) ? f : 0; // (at 30 Hz the hats blur together: a lower floor for them)
  }
  function frame(a) { // one frame from WE (or the test harness)
    const now = performance.now(); st.dt = st.frames++ ? Math.min(0.1, Math.max(0.004, (now - st.at) / 1000)) : 1 / 30;
    const dt = st.dt, R0 = a.length >= 2 * NB ? NB : 0; st.at = now; st.t += dt;
    let peak = 0;
    for (let b = 0; b < NB; b++) { const l = a[b] > 0 ? Math.min(4, a[b]) : 0, r = a[b + R0] > 0 ? Math.min(4, a[b + R0]) : 0; rawL[b] = l; rawR[b] = r; if (l > peak) peak = l; if (r > peak) peak = r; }
    for (let g = 0; g < 4; g++) { let p = 0; for (let b = G[g][0]; b < G[g][1]; b++) p += rawL[b] * rawL[b] + rawR[b] * rawR[b]; db[g] = 10 * Math.log10(p / (2 * (G[g][1] - G[g][0])) + 1e-12); }
    const quiet = peak < 1e-3 || (st.seen && db[3] < rf(3) - 45);
    st.quiet = quiet ? st.quiet + dt : 0; st.loud = quiet ? 0 : st.loud + 1;
    if (st.on && st.quiet >= 1) st.on = false; else if (!st.on && st.loud >= 2) wake();
    if (!st.on) return; // silence: the references hold
    const gs = 20 * Math.log10(opt.sens), sp = dt * 30 * STEP;
    for (let g = 0; g < 4; g++) { // the levels (the song's followers, in dB, floored 40 dB down) and their running references
      const x = Math.max(ref[g] - 40, db[g]);
      lev[g] += (x - lev[g]) * kf(x > lev[g] ? ATT[g] : REL[g]);
      top[g] += lev[g] > top[g] ? 0.95 * sp : -0.05 * sp; ref[g] += (top[g] - ref[g]) * kf(1);
      lv[g] = Math.min(1.2, Math.max(0, (lev[g] - rf(g) + gs + RANGE[g]) / RANGE[g]));
    }
    st.gain = st.agc ? Math.min(40, Math.max(-20, REF0[3] - ref[3])) : 0;
    const ng = 10 ** (st.gain / 20); for (let b = 0; b < NB; b++) { nL[b] = rawL[b] * ng; nR[b] = rawR[b] * ng; }
    histI = (histI + 1) % HN; histT[histI] = st.t; hist.set(nL, histI * 2 * NB); hist.set(nR, histI * 2 * NB + NB);
    const en = dr(lv[3]), mid = dr(lv[1]), low = dr(lv[0]); st.en = en; st.mid = mid; st.low = low;
    // onsets: kicks from the lows, snares / hats from the highs and mids, each with its refractory time (a stronger frame inside it lifts the same onset)
    const fk = onsetF(0, rise(0)), fh = onsetF(1, rise(2) + 0.6 * rise(1));
    for (let g = 0; g < 4; g++) { prev[2 * g + 1] = prev[2 * g]; prev[2 * g] = db[g]; }
    st.kick *= Math.exp(-dt / 0.13); st.hi *= Math.exp(-dt / 0.16);
    if (fk > 0) { const s = Math.min(1, fk);
      if (st.t - st.kT >= 0.1) { st.kT = st.t; st.kS = s; st.kickN++; if (st.sync && s > 0.5) { const e = st.q - Math.round(st.q); if (Math.abs(e) < 0.2) st.q -= 0.25 * e; } }
      else st.kS = Math.max(st.kS, s);
      st.kick = Math.max(st.kick, s); }
    if (fh > 0) { const s = Math.min(1, fh);
      if (st.t - st.hT >= 0.06) { st.hT = st.t; const e = hits[st.hitN % hits.length]; st.hitN++; e.t = st.t; e.s = s; e.g = 0.25 + 0.75 * en; e.id = st.hitN; }
      else { const e = hits[(st.hitN - 1) % hits.length]; e.s = Math.max(e.s, s); }
      st.hi = Math.max(st.hi, s); }
    // the break: the section (the drive over the last 1.5 s) or a hard hit, eased as with a song (react)
    const v = Math.max(en, 0.9 * mid); st.secSum += v - SEC[st.secI]; SEC[st.secI] = v; st.secI = (st.secI + 1) % SEC.length;
    if (!st.secI) { st.secSum = 0; for (let i = 0; i < SEC.length; i++) st.secSum += SEC[i]; }
    const sec = st.secSum / SEC.length, kick = st.kick * (0.1 + 0.9 * Math.max(en, low) ** 1.5), hg = st.hi * (0.3 + 0.7 * en);
    st.brkOn = st.brkOn ? sec > 0.5 : sec > 0.62; st.tg = st.brkOn || kick > 0.3 || hg > 0.55 ? 1 : 0;
    st.brkV = st.tg > st.brkV ? Math.min(st.tg, st.brkV + dt / 0.08) : Math.max(st.tg, st.brkV - dt / 0.15);
    st.pr = (0.12 + 1.6 * en) / LOOP; st.dr = 0.01 + 0.3 * en + 0.25 * kick; st.P += dt * st.pr; st.dial += dt * st.dr;
    // the meters: each channel's band level, the reference at -3 on the scale; the peak holds 1.5 s, then falls 24 dB/s
    let pt = 0;
    for (let c = 0; c < 2; c++) {
      const raw = c ? rawR : rawL; let p = 0; for (let b = 0; b < NB; b++) p += raw[b] * raw[b];
      const x = 10 * Math.log10(p / NB + 1e-12) - rf(3) - 3; pt += p;
      st.lvl[c] = Math.max(x, st.lvl[c] - 20 * dt);
      if (x >= st.pk[c]) { st.pk[c] = x; st.pkT[c] = st.t; } else if (st.t - st.pkT[c] > 1.5) st.pk[c] = Math.max(x, st.pk[c] - 24 * dt);
      if (x + gs > 0) st.pkF[c] = st.t;
      st.pM[c] += (p / NB - st.pM[c]) * kf(0.4);
    }
    st.pS += (0.5 * pt / NB - st.pS) * kf(3);
    st.m = 10 * Math.log10(0.5 * (st.pM[0] + st.pM[1]) + 1e-12) - rf(3); st.s = 10 * Math.log10(st.pS + 1e-12) - rf(3);
    st.bal = 10 * Math.log10((st.pM[0] + 1e-12) / (st.pM[1] + 1e-12));
    // the side curves' history: each band group's level against the group's loudest of the last ~8 s (floored at 1/20 of the loudest group's)
    const wi = st.wavI = (st.wavI + 1) % WH; let wTop = 0;
    for (let c = 0; c < 2; c++) { const nb = c ? nR : nL;
      for (let w = 0; w < 6; w++) { let p = 0; for (let b = WG[w][0]; b < WG[w][1]; b++) p += nb[b] * nb[b];
        const a = Math.sqrt(p / (WG[w][1] - WG[w][0])), r = c * 6 + w; wRef[r] = Math.max(a, wRef[r] * Math.exp(-dt / 8)); if (wRef[r] > wTop) wTop = wRef[r];
        wav[r * WH + wi] = a; } }
    for (let r = 0; r < 12; r++) wav[r * WH + wi] /= Math.max(wRef[r], 0.05 * wTop, 1e-6);
    // the beat clock: on at the tempo; what the playhead sees on each step is kept for this bar and the one before
    const bpm = bpmNow(), m = meter(); st.q += dt * bpm / 60;
    const qp = st.q - opt.offset / 1000 * bpm / 60, bar = Math.floor(qp / m.qBar), j = Math.min(m.steps - 1, Math.floor((qp - bar * m.qBar) / m.qStep));
    let lo = 0, hi = 0; for (let b = 0; b < NB; b++) { const x = nL[b] + nR[b]; if (b < 14) lo += x; else if (b >= 44) hi += x; }
    const sl = (bar & 1) * 64 + j; if (stBar[sl] !== bar) { stBar[sl] = bar; stLo[sl] = stHi[sl] = 0; }
    stLo[sl] = Math.max(stLo[sl], lo / 28); stHi[sl] = Math.max(stHi[sl], hi / 40);
  }
  function feats(o) { // the features now: the last frame's, carried on by the time since (the pulses decay, the break eases, the phases run)
    if (performance.now() - st.at > 1500) st.on = false; // no frames: silence too
    const since = Math.min(0.1, Math.max(0, (performance.now() - st.at) / 1000)), bpm = bpmNow();
    let v = st.brkV; v = st.tg > v ? Math.min(st.tg, v + since / 0.08) : Math.max(st.tg, v - since / 0.15);
    return featOf(o, st.t + since, (st.q + since * bpm / 60) * 60 / bpm, st.en, st.mid, st.low, st.hi * Math.exp(-since / 0.16),
      st.kick * Math.exp(-since / 0.13), v * v * (3 - 2 * v), st.P + since * st.pr, st.dial + since * st.dr, st.kickN);
  }
  function wave(c, u, tt) { // the side curve of channel c at u (0: the outer edge, now): ~+-1 at the reference level
    let back = (st.t - (tt - u * WD)) * 30; back = Math.min(WH - 2, Math.max(0, back)); // frames back from the newest
    const i0 = Math.floor(back), fr = back - i0, a = (st.wavI - i0 + WH) % WH, b = (a - 1 + WH) % WH, tau = tt - u * WD;
    let y = 0;
    for (let w = 0; w < 6; w++) { const o = (c * 6 + w) * WH; y += WW[w] * (wav[o + a] * (1 - fr) + wav[o + b] * fr) * Math.sin(TAU * WF[w] * tau + 1.7 * w + 0.9 * c); }
    return -y;
  }
  function step(bar, j) { // the beat clock's light on step j of the bar [low, high], as stepEnergy
    const sl = (bar & 1) * 64 + j; if (stBar[sl] !== bar) return Z2;
    S2[0] = Math.min(1, opt.sens * stLo[sl] / LREF); S2[1] = Math.min(1, opt.sens * stHi[sl] / HREF); return S2;
  }
  function past(tt, bL, bR) { // the bands of the newest frame at or before tt (the waterfall and the ring); false: none kept that old
    for (let k = 0; k < HN; k++) { const i = (histI - k + HN) % HN; if (histT[i] <= tt) { if (histT[i] < -1e8) break;
      bL.set(hist.subarray(i * 2 * NB, i * 2 * NB + NB)); bR.set(hist.subarray(i * 2 * NB + NB, (i + 1) * 2 * NB)); return true; } }
    bL.fill(0); bR.fill(0); return false;
  }
  return { st, hits, frame, feats, wave, step, past, feed() { field.feed(nL, nR); }, dbg: { db, lev, ref, lv, fRef, fMean, fLast } }; // dbg: for the test harness
})();
const FL = {}; // the wallpaper's features, one object reused
// the wallpaper's user properties -> the settings (WE sends them all at load, then each change)
function weProp(k, v) {
  if (v === undefined || v === null) return;
  const on = v === true || v === 'true' || v === 1 || v === '1';
  if (k === 'language') opt.lang = pFix('lang', v);
  else if (k === 'theme') light = v === 'light';
  else if (k === 'beats') opt.meter = pFix('meter', `${v}/${opt.meter.split('/')[1]}`);
  else if (k === 'unit') opt.meter = pFix('meter', `${opt.meter.split('/')[0]}/${v}`);
  else if (k === 'grouping') opt.group = pFix('group', v);
  else if (k === 'steps') opt.sub = pFix('sub', v);
  else if (k === 'sens') opt.sens = pFix('sens', 10 ** (parseFloat(v) / 20)); // dB
  else if (k === 'sync') live.st.sync = on;
  else if (k === 'autogain') live.st.agc = on;
  else if (PSHOW.includes(k) || PEXTRA.includes(k)) opt[k] = on ? 1 : 0;
  else if (k in PDEF) opt[k] = pFix(k, v); // bpm offset shatter travel frame width idle
  field.width = opt.width;
}
let song = null, ac = null, src = null, an = null, playing = false, offset = 0, startedAt = 0, busy = false, xp = null; // xp: a video export running ({ t: the frame's song time })
const shot = q.has('shot'), startAt = q.has('at') ? Math.max(0, parseFloat(q.get('at')) || 0) : 0;
function audio() { if (!ac) { ac = new AudioContext(); an = ac.createAnalyser(); an.fftSize = 2048; an.connect(ac.destination); } return ac; }
const audioPos = () => playing ? Math.min(song.dur, offset + Math.max(0, ac.currentTime - startedAt)) : offset;
function songT() { // what is heard now: the playing position minus the output latency (a video export: the frame's time)
  if (!song) return 0;
  if (xp) return xp.t;
  return playing ? Math.max(offset, audioPos() - (ac.outputLatency || ac.baseLatency || 0)) : offset;
}
function stopSrc() { // (also the next song's scheduled start and the last one's fading tail: a pause, a seek or another song stops all)
  xfDisarm(); xfTail();
  if (src) { const s = src; src = null; try { s.stop(); } catch (e) { /* not started */ } s.disconnect(); if (s.g) s.g.disconnect(); }
}
function newSrc(buf) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.connect(g); g.connect(an); s.g = g; s.onended = () => srcEnded(s); return s; } // each source with its own gain (the crossfade)
function play() {
  if (!song) return; audio(); if (ac.state !== 'running') ac.resume();
  if (offset >= song.dur - 0.05) offset = 0;
  stopSrc(); const s = newSrc(song.buf);
  src = s; startedAt = ac.currentTime; s.start(0, offset); playing = true; msSync(true);
}
function srcEnded(s) { // a source played out
  if (XF.tail === s) { XF.tail = null; s.disconnect(); s.g.disconnect(); return; } // the last song's fade-out, over
  if (src !== s) return; // stopped (a pause, a seek, another song)
  if (XF.arm) { xfCommit(); xfTail(); return; } // the next song already started (gapless, or the commit came late)
  offset = song.dur; playing = false; src = null; msSync(true); plEnded();
}
function pause() { offset = audioPos(); stopSrc(); playing = false; msSync(true); }
function togglePlay() { if (playing && ac.state !== 'running') ac.resume(); else if (playing) pause(); else play(); } // a blocked autoplay resumes on the key
function seek(d) { seekTo(audioPos() + d); }
function seekTo(p) { offset = Math.min(song.dur, Math.max(0, p)); if (playing) play(); else msSync(true); }
// the song drives the page while it plays or is paused inside it (pause holds its frame, the arrows scrub it);
// no song, or the song played out: the idle loop
const songOn = () => !!song && (!!xp || playing || offset < song.dur - 0.05);

