// Vega: the demo page's song, written as code and rendered in the visitor's browser, so the demo plays music without any audio file
// in the repository. A lyre (plucked strings), a pad, a bass, bells and drums in D major at 120 BPM, about 70 seconds.
// LyraSong.render() -> { sampleRate, left, right, duration, bpm, bars, notes } (Float32Array channels, peak about -1 dBFS)
// LyraSong.wav(song, { title, artist, album, cover }) -> Uint8Array: 16-bit PCM WAV with a LIST INFO chunk and an ID3v2.4 'id3 '
//   chunk (title, artist, album, cover picture), which the player reads like any song's tags.
// LyraSong.pluck(freq, sampleRate, seconds, seed) -> Float32Array: one plucked string (Karplus-Strong), also used by the page's lyre.
// No DOM: the same file runs in the page and in node (test/demo.test.mjs).
(function (root) {
  'use strict';
  const BPM = 120, BEAT = 60 / BPM, BAR = 4 * BEAT, BARS = 34, TAIL = 3.5, TAU = Math.PI * 2;
  // one chord a bar, D major: I vi IV V. root: the bass (MIDI), tones: the lyre's strings for that bar, low to high
  const CHORDS = [
    { name: 'D', root: 38, tones: [62, 66, 69, 74, 76] },
    { name: 'Bm', root: 35, tones: [59, 62, 66, 71, 73] },
    { name: 'G', root: 43, tones: [55, 59, 62, 67, 69] },
    { name: 'A', root: 45, tones: [57, 61, 64, 69, 71] },
  ];
  // the parts, by bar: intro (lyre and pad), verse (half-time kick, bass), chorus (all), break (no drums), drop (all, octave lyre), outro
  const SECTIONS = [
    { name: 'intro', from: 0, to: 4 }, { name: 'verse', from: 4, to: 12 }, { name: 'chorus', from: 12, to: 20 },
    { name: 'break', from: 20, to: 24 }, { name: 'drop', from: 24, to: 32 }, { name: 'outro', from: 32, to: 34 },
  ];
  // the bells' tune: eight bars of [beat, MIDI note, length in beats]
  const TUNE = [
    [[0, 78, 1.5], [1.5, 76, 0.5], [2, 74, 1], [3, 76, 1]],
    [[0, 78, 2], [2, 81, 1], [3, 78, 1]],
    [[0, 79, 1.5], [1.5, 78, 0.5], [2, 74, 1], [3, 71, 1]],
    [[0, 73, 2], [2, 76, 2]],
    [[0, 78, 1.5], [1.5, 76, 0.5], [2, 74, 1], [3, 81, 1]],
    [[0, 83, 2], [2, 81, 1], [3, 78, 1]],
    [[0, 79, 1], [1, 78, 1], [2, 76, 1], [3, 74, 1]],
    [[0, 76, 1.5], [1.5, 73, 0.5], [2, 69, 2]],
  ];
  const ARP = [0, 2, 1, 3, 2, 4, 3, 1]; // the lyre's sixteenths, as indices into the bar's tones
  const TWINKLE = [86, 88, 90, 93, 95, 98]; // high D major pentatonic: the stars

  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const sectionOf = bar => SECTIONS.find(s => bar >= s.from && bar < s.to) || SECTIONS[SECTIONS.length - 1];
  function rng(seed) { // mulberry32: the same song every time
    let a = seed >>> 0;
    return () => { a = a + 0x6D2B79F5 >>> 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  }
  function table(harmonics) { // one cycle of a band-limited wave, 4096 points: harmonics[k] is the level of partial k + 1
    const n = 4096, t = new Float32Array(n + 1);
    for (let i = 0; i <= n; i++) { let v = 0; for (let k = 0; k < harmonics.length; k++) v += harmonics[k] * Math.sin(TAU * (k + 1) * i / n); t[i] = v; }
    let peak = 0; for (const v of t) peak = Math.max(peak, Math.abs(v));
    for (let i = 0; i <= n; i++) t[i] /= peak;
    return t;
  }
  const SINE = table([1]), SOFT = table([1, 0.5, 0.33, 0.25, 0.2, 0.16, 0.12, 0.09, 0.06, 0.04]), ROUND = table([1, 0.3, 0.12, 0.05]);
  const look = (t, ph) => { const x = ph * 4096, i = x | 0; return t[i] + (t[i + 1] - t[i]) * (x - i); }; // ph in [0, 1)

  function pluck(freq, sr, seconds, seed = 1) { // a plucked string: a noise burst in a delay line one period long, averaged as it goes round
    const n = Math.max(1, Math.round(seconds * sr)), out = new Float32Array(n), r = rng(seed);
    const L = Math.max(2, Math.round(sr / freq - 0.5)), line = new Float32Array(L);
    let lp = 0; for (let i = 0; i < L; i++) { lp += 0.55 * (r() * 2 - 1 - lp); line[i] = lp; } // a soft pick: lowpassed noise
    const loss = 0.001 ** (1 / (seconds * freq)); // about -60 dB at the end, before the averaging's own loss
    for (let i = 0, j = 0; i < n; i++) {
      const a = line[j], k = j + 1 === L ? 0 : j + 1;
      out[i] = a; line[j] = loss * 0.5 * (a + line[k]); j = k;
    }
    const fade = Math.min(n, Math.round(0.05 * sr)); for (let i = 0; i < fade; i++) out[n - 1 - i] *= i / fade;
    return out;
  }

  function render(options = {}) {
    const sr = options.sampleRate || 44100, seed = options.seed || 7;
    const duration = BARS * BAR + TAIL, N = Math.ceil(duration * sr);
    const r = rng(seed), notes = [];
    const music = [new Float32Array(N), new Float32Array(N)]; // ducked by the kick
    const drums = [new Float32Array(N), new Float32Array(N)];
    const send = [new Float32Array(N), new Float32Array(N)]; // into the reverb
    const duck = new Float32Array(N).fill(1);
    const at = s => Math.round(s * sr);
    function put(bus, src, start, gain, pan, wet = 0) { // add a mono sound at a time (seconds), panned -1..1, some of it into the reverb
      const i0 = at(start), a = (pan + 1) * Math.PI / 4, gl = Math.cos(a) * gain, gr = Math.sin(a) * gain, n = Math.min(src.length, N - i0);
      const L = bus[0], R = bus[1];
      for (let i = 0; i < n; i++) { const v = src[i]; L[i0 + i] += v * gl; R[i0 + i] += v * gr; }
      if (!wet) return;
      const SL = send[0], SR = send[1], wl = gl * wet, wr = gr * wet;
      for (let i = 0; i < n; i++) { const v = src[i]; SL[i0 + i] += v * wl; SR[i0 + i] += v * wr; }
    }
    const plucks = new Map(); // one rendering per pitch and length, reused
    const pluckOf = (m, len) => { const key = m + '/' + len; if (!plucks.has(key)) plucks.set(key, pluck(hz(m), sr, len, 11 + m)); return plucks.get(key); };
    const memo = new Map(), once = (key, make) => { if (!memo.has(key)) memo.set(key, make()); return memo.get(key); }; // each sound rendered once
    const voice = (tab, m, len, attack, release, detune = 0) => once(['v', tab.length, tab[100], m, len, attack, release, detune].join(), () => {
      // a held note from a wavetable: attack, sustain, release (seconds)
      const n = at(len + release), out = new Float32Array(n), f = hz(m) * 2 ** (detune / 1200) / sr, nA = Math.max(1, at(attack)), nS = at(len);
      const k = Math.exp(-4 / (release * sr)); let ph = r(), e = 1;
      for (let i = 0; i < n; i++) {
        if (i >= nS) e *= k;
        out[i] = look(tab, ph) * (i < nA ? i / nA : e); ph += f; if (ph >= 1) ph -= 1;
      }
      return out;
    });
    const padOf = (ch, d) => once(['p', ch.name, d].join(), () => { // the chord's lower four tones, one detuned voice each, as one sound
      const vs = ch.tones.slice(0, 4).map(m => voice(SOFT, m - 12, BAR, 0.5, 1.2, d)), out = new Float32Array(vs[0].length);
      for (const v of vs) for (let i = 0; i < out.length; i++) out[i] += v[i];
      return out;
    });
    const bell = (m, len) => once(['b', m, len].join(), () => { // a struck bell: a sine and two quieter partials, each dying away
      const n = at(len + 1.4), out = new Float32Array(n), f = hz(m) / sr, nA = at(0.004);
      const k1 = Math.exp(-1 / (0.9 * sr)), k2 = Math.exp(-1 / (0.35 * sr)), k3 = Math.exp(-1 / (0.18 * sr));
      let p1 = 0, p2 = 0, p3 = 0, e1 = 1, e2 = 0.32, e3 = 0.12;
      for (let i = 0; i < n; i++) {
        out[i] = (i < nA ? i / nA : 1) * (look(SINE, p1) * e1 + look(SINE, p2) * e2 + look(SINE, p3) * e3);
        e1 *= k1; e2 *= k2; e3 *= k3; p1 += f; p2 += 2 * f; p3 += 3.01 * f; p1 -= p1 | 0; p2 -= p2 | 0; p3 -= p3 | 0;
      }
      return out;
    });
    const KICK = (() => { const n = at(0.45), out = new Float32Array(n); let ph = 0;
      for (let i = 0; i < n; i++) { const tt = i / sr; ph += (46 + 115 * Math.exp(-tt / 0.03)) / sr; out[i] = Math.sin(TAU * ph) * Math.exp(-tt / 0.17) + (i < 40 ? 0.4 * (1 - i / 40) : 0); }
      return out; })();
    const CLAP = (() => { const n = at(0.3), out = new Float32Array(n), q = rng(5); let lo = 0, hi = 0;
      for (let i = 0; i < n; i++) { const tt = i / sr, x = q() * 2 - 1; lo += 0.08 * (x - lo); hi += 0.45 * (x - hi);
        const burst = tt < 0.02 ? Math.exp(-(tt % 0.0095) / 0.003) : Math.exp(-(tt - 0.02) / 0.09); out[i] = (hi - lo) * burst * 1.6; }
      return out; })();
    const HAT = (() => { const n = at(0.06), out = new Float32Array(n), q = rng(9); let lo = 0;
      for (let i = 0; i < n; i++) { const x = q() * 2 - 1; lo += 0.6 * (x - lo); out[i] = (x - lo) * Math.exp(-i / sr / 0.018); }
      return out; })();
    const kickAt = s => { put(drums, KICK, s, 0.95, 0); const i0 = at(s), n = Math.min(at(0.5), N - i0);
      for (let i = 0; i < n; i++) duck[i0 + i] = Math.min(duck[i0 + i], 1 - 0.5 * Math.exp(-i / sr / 0.11)); notes.push({ t: s, part: 'kick' }); };

    for (let bar = 0; bar < BARS; bar++) {
      const sec = sectionOf(bar).name, ch = CHORDS[bar % 4], t0 = bar * BAR, rise = sec === 'intro' ? 0.45 + 0.15 * bar : 1;
      // the pad: the chord's lower four tones, two detuned voices each (left and right)
      if (sec !== 'outro') for (const d of [-7, 7]) put(music, padOf(ch, d), t0, (sec === 'break' ? 0.075 : 0.05) * rise, d / 14, 0.5);
      // the lyre
      if (sec === 'intro') for (let k = 0; k < 8; k++) { const m = ch.tones[[0, 1, 2, 3, 4, 3, 2, 1][k]]; put(music, pluckOf(m, 1.6), t0 + k * BEAT / 2, 0.34 * rise, k % 2 ? 0.35 : -0.35, 0.45); notes.push({ t: t0 + k * BEAT / 2, part: 'lyre', m }); }
      if (sec === 'verse' || sec === 'chorus' || sec === 'drop') for (let k = 0; k < 16; k++) {
        const m = ch.tones[ARP[k % 8]], s = t0 + k * BEAT / 4, acc = k % 4 === 0 ? 1 : 0.72;
        put(music, pluckOf(m, 1.3), s, 0.3 * acc, k % 2 ? 0.4 : -0.4, 0.35); notes.push({ t: s, part: 'lyre', m });
        if (sec === 'drop' && k % 2 === 1) put(music, pluckOf(m + 12, 0.9), s, 0.13, k % 4 === 1 ? 0.7 : -0.7, 0.5);
      }
      if (sec === 'break') for (let k = 0; k < 5; k++) put(music, pluckOf(ch.tones[k], 2.4), t0 + k * 0.03, 0.28, -0.5 + k * 0.25, 0.6); // a strum
      if (sec === 'outro' && bar === 32) for (let k = 0; k < 5; k++) for (const o of [0, 12]) put(music, pluckOf(CHORDS[0].tones[k] + o, 5), t0 + k * 0.045 + o / 400, o ? 0.16 : 0.3, -0.6 + k * 0.3, 0.7);
      // the bass
      if (sec === 'verse') for (const b of [0, 1.5, 2, 3.5]) put(music, voice(ROUND, ch.root, BEAT * 0.45, 0.005, 0.12), t0 + b * BEAT, 0.42, 0);
      if (sec === 'chorus' || sec === 'drop') for (let b = 0; b < 4; b++) put(music, voice(ROUND, ch.root, BEAT * 0.35, 0.005, 0.1), t0 + (b + 0.5) * BEAT, 0.46, 0);
      // the bells' tune
      if (sec === 'chorus' || sec === 'break' || sec === 'drop') for (const [b, m, len] of TUNE[(bar - { chorus: 12, break: 20, drop: 24 }[sec]) % 8]) {
        put(music, bell(m, len * BEAT), t0 + b * BEAT, sec === 'break' ? 0.22 : 0.17, 0.15, 0.55); notes.push({ t: t0 + b * BEAT, part: 'bell', m });
      }
      // the stars: high pings, scattered
      if (sec === 'break' || sec === 'drop' || sec === 'outro') for (let k = 0; k < 6; k++) if (r() < 0.55) {
        const m = TWINKLE[Math.floor(r() * TWINKLE.length)]; put(music, bell(m, 0.05), t0 + k * BAR / 6 + r() * 0.1, 0.05, r() * 1.6 - 0.8, 0.9);
      }
      // the drums
      if (sec === 'verse') { kickAt(t0); kickAt(t0 + 2 * BEAT); }
      if (sec === 'chorus' || sec === 'drop') {
        for (let b = 0; b < 4; b++) kickAt(t0 + b * BEAT);
        for (const b of [1, 3]) { put(drums, CLAP, t0 + b * BEAT, 0.32, 0.05, 0.2); notes.push({ t: t0 + b * BEAT, part: 'clap' }); }
        for (let b = 0; b < 8; b++) put(drums, HAT, t0 + b * BEAT / 2, b % 2 ? 0.2 : 0.09, b % 2 ? 0.3 : -0.3);
      }
      if (bar === 19 || bar === 31) for (let k = 0; k < 4; k++) put(drums, CLAP, t0 + 3 * BEAT + k * BEAT / 4, 0.12 + 0.05 * k, 0, 0.3); // a fill
    }

    // the reverb: four combs (damped) and two allpasses per side (Schroeder)
    const wet = [new Float32Array(N), new Float32Array(N)];
    for (let c = 0; c < 2; c++) {
      const x = send[c], y = wet[c], spread = c ? 23 : 0;
      for (const d0 of [1557, 1617, 1491, 1422]) {
        const d = Math.round((d0 + spread) * sr / 44100), buf = new Float32Array(d); let j = 0, z = 0;
        for (let i = 0; i < N; i++) { const o = buf[j]; z = o * 0.72 + z * 0.28; buf[j] = x[i] + z * 0.82; y[i] += o * 0.25; j = j + 1 === d ? 0 : j + 1; }
      }
      for (const d0 of [556, 441, 225]) {
        const d = Math.round((d0 + spread) * sr / 44100), buf = new Float32Array(d); let j = 0;
        for (let i = 0; i < N; i++) { const b = buf[j], v = y[i]; buf[j] = v + b * 0.5; y[i] = b - v * 0.5; j = j + 1 === d ? 0 : j + 1; }
      }
    }
    // the mix: the music ducked under the kick, the drums, the reverb; then a soft limit and the level set to about -1 dBFS
    const left = new Float32Array(N), right = new Float32Array(N), out = [left, right];
    let peak = 0;
    for (let c = 0; c < 2; c++) for (let i = 0; i < N; i++) {
      let v = music[c][i] * duck[i] + drums[c][i] + wet[c][i] * 0.55;
      v *= 1.2; v = v > 3 ? 1 : v < -3 ? -1 : v * (27 + v * v) / (27 + 9 * v * v); v /= 1.2; // (a tanh-like soft limit)
      out[c][i] = v; if (v > peak) peak = v; else if (-v > peak) peak = -v;
    }
    const g = peak > 0 ? 0.89 / peak : 1, fadeIn = at(0.01);
    for (const ch of out) for (let i = 0; i < N; i++) ch[i] *= g * (i < fadeIn ? i / fadeIn : 1);
    notes.sort((a, b) => a.t - b.t);
    return { sampleRate: sr, left, right, duration: N / sr, bpm: BPM, bars: BARS, notes };
  }

  // ---------- the file: RIFF WAVE, 16-bit stereo, with the tags the player reads (LIST INFO and an ID3v2.4 'id3 ' chunk) ----------
  const utf8 = s => new TextEncoder().encode(String(s || ''));
  const syncsafe = n => [n >>> 21 & 127, n >>> 14 & 127, n >>> 7 & 127, n & 127];
  function concat(parts) { let n = 0; for (const p of parts) n += p.length; const o = new Uint8Array(n); let k = 0; for (const p of parts) { o.set(p, k); k += p.length; } return o; }
  function chunk(id, body) { // a RIFF chunk, padded to an even length
    const h = new Uint8Array(8); for (let i = 0; i < 4; i++) h[i] = id.charCodeAt(i);
    new DataView(h.buffer).setUint32(4, body.length, true);
    return concat(body.length & 1 ? [h, body, new Uint8Array(1)] : [h, body]);
  }
  function id3(meta) { // ID3v2.4: TIT2, TPE1, TALB in UTF-8, APIC (front cover)
    const frame = (id, body) => concat([utf8(id), new Uint8Array([...syncsafe(body.length), 0, 0]), body]);
    const frames = [];
    for (const [id, k] of [['TIT2', 'title'], ['TPE1', 'artist'], ['TALB', 'album']]) if (meta[k]) frames.push(frame(id, concat([new Uint8Array([3]), utf8(meta[k])])));
    if (meta.cover && meta.cover.length) frames.push(frame('APIC', concat([new Uint8Array([3]), utf8(meta.coverType || 'image/png'), new Uint8Array([0, 3, 0]), meta.cover])));
    const body = concat(frames);
    return concat([utf8('ID3'), new Uint8Array([4, 0, 0, ...syncsafe(body.length)]), body]);
  }
  function info(meta) { // LIST INFO: INAM (title), IART (artist), IPRD (album), ICMT
    const parts = [utf8('INFO')];
    for (const [id, k] of [['INAM', 'title'], ['IART', 'artist'], ['IPRD', 'album'], ['ICMT', 'comment']]) if (meta[k]) parts.push(chunk(id, concat([utf8(meta[k]), new Uint8Array(1)])));
    return chunk('LIST', concat(parts));
  }
  function wav(song, meta = {}) {
    const { sampleRate: sr, left, right } = song, n = left.length;
    const fmt = new Uint8Array(16), f = new DataView(fmt.buffer);
    f.setUint16(0, 1, true); f.setUint16(2, 2, true); f.setUint32(4, sr, true); f.setUint32(8, sr * 4, true); f.setUint16(12, 4, true); f.setUint16(14, 16, true);
    const pcm = new Uint8Array(n * 4), p = new DataView(pcm.buffer);
    for (let i = 0; i < n; i++) {
      p.setInt16(i * 4, Math.max(-32768, Math.min(32767, Math.round(left[i] * 32767))), true);
      p.setInt16(i * 4 + 2, Math.max(-32768, Math.min(32767, Math.round(right[i] * 32767))), true);
    }
    const body = concat([utf8('WAVE'), chunk('fmt ', fmt), info(meta), chunk('id3 ', id3(meta)), chunk('data', pcm)]);
    const head = new Uint8Array(8); head.set(utf8('RIFF')); new DataView(head.buffer).setUint32(4, body.length, true);
    return concat([head, body]);
  }

  const api = { render, wav, pluck, hz, BPM, BARS, CHORDS, SECTIONS, TUNE };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.LyraSong = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
