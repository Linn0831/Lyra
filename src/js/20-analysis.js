// ---------- the song: decoded once, analysed into feature envelopes on a 10 ms grid ----------
// Everything below is a pure function of the song time: the envelopes are run once over the whole
// song (attack / release followers, onset picking, beat tracking), then only looked up per frame.
const HOP = 0.01, CLIPLVL = 10 ** (-0.3 / 20);
function biquad(sr, type, f0) { // RBJ low / high pass, Q = 1/sqrt 2, transposed direct form II
  const w = TAU * f0 / sr, c = Math.cos(w), al = Math.sin(w) * Math.SQRT1_2, a0 = 1 + al;
  const b0 = (type === 'lp' ? (1 - c) / 2 : (1 + c) / 2) / a0, b1 = (type === 'lp' ? 1 - c : -(1 + c)) / a0, b2 = b0, a1 = -2 * c / a0, a2 = (1 - al) / a0;
  let z1 = 0, z2 = 0;
  return x => { const y = b0 * x + z1; z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y; return y; };
}
const pct = (a, p) => { const s = Float32Array.from(a).sort(); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
function follow(x, att, rel) { // envelope follower; att = 0: instant attack
  const y = new Float32Array(x.length), ka = att > 0 ? 1 - Math.exp(-HOP / att) : 1, kr = 1 - Math.exp(-HOP / rel);
  let v = 0; for (let i = 0; i < x.length; i++) { v += (x[i] > v ? ka : kr) * (x[i] - v); y[i] = v; } return y;
}
function peaks(x, gap) { // onsets: local maxima over an adaptive floor (the mean of +-0.5 s) -> [{ t, s }]
  const n = x.length, cs = new Float64Array(n + 1), ev = [];
  for (let i = 0; i < n; i++) cs[i + 1] = cs[i] + x[i];
  for (let i = 1; i < n - 1; i++) {
    if (x[i] < x[i - 1] || x[i] < x[i + 1]) continue;
    const a = Math.max(0, i - 50), b = Math.min(n, i + 51);
    if (x[i] < 0.3 + 1.5 * (cs[b] - cs[a]) / (b - a)) continue;
    const e = { t: i * HOP, s: Math.min(1, x[i]) }, last = ev[ev.length - 1];
    if (last && e.t - last.t < gap) { if (e.s > last.s) ev[ev.length - 1] = e; } else ev.push(e);
  }
  return ev;
}
function tempo(o) { // autocorrelation of the onset curve, scored over four multiples of the period, a mild prior around 140 BPM
  const n = o.length, mean = o.reduce((a, b) => a + b, 0) / n, x = Float32Array.from(o, v => v - mean), acf = new Float32Array(422);
  for (let L = 1; L < 422; L++) { let s = 0; for (let i = 0; i + L < n; i++) s += x[i] * x[i + L]; acf[L] = s; }
  const ac = l => { const i = Math.floor(l), f = l - i; return acf[i] * (1 - f) + acf[i + 1] * f; };
  let best = 140, bs = -Infinity;
  for (let bpm = 70; bpm <= 190; bpm += 0.05) {
    const p = 60 / HOP / bpm; let s = 0; for (let k = 1; k <= 4; k++) s += ac(k * p);
    s *= Math.exp(-0.5 * (Math.log2(bpm / 140) / 0.9) ** 2); if (s > bs) { bs = s; best = bpm; }
  }
  return best;
}
function track(o, p) { // dynamic-programming beat tracker (Ellis 2007): the onsets that best fit a steady period of p hops -> times
  const n = o.length; let sd = 0; for (const v of o) sd += v * v; sd = Math.sqrt(sd / n) || 1;
  const C = new Float32Array(n), back = new Int32Array(n).fill(-1), lo = Math.round(p / 2), hi = Math.round(2 * p);
  for (let i = 0; i < n; i++) {
    let best = -Infinity, bj = -1;
    for (let j = Math.max(0, i - hi); j <= i - lo; j++) { const s = C[j] - 400 * Math.log((i - j) / p) ** 2; if (s > best) { best = s; bj = j; } }
    C[i] = o[i] / sd + (bj >= 0 && best > 0 ? best : 0); if (bj >= 0 && best > 0) back[i] = bj;
  }
  let i = n - 1; for (let k = Math.max(0, n - Math.round(p)); k < n; k++) if (C[k] > C[i]) i = k;
  const out = []; for (; i >= 0; i = back[i]) out.push(i * HOP);
  return out.reverse();
}
function* foldScan(o, lo, hi, dB, floor) { // fold the onsets (above floor) over each period, score the best phase (+-1 bin)
  const NB = 128, h = new Float64Array(NB), idx = [], val = []; for (let i = 0; i < o.length; i++) if (o[i] > floor) { idx.push(i); val.push(o[i]); }
  let best = null;
  for (let bpm = lo, st = 0; bpm <= hi; bpm += dB) {
    if ((++st & 3) === 0) yield;
    const iP = bpm * HOP / 60; h.fill(0);
    for (let k = 0; k < idx.length; k++) { const x = idx[k] * iP; h[((x - Math.floor(x)) * NB) | 0] += val[k]; }
    for (let j = 0; j < NB; j++) { const s = h[j] + 0.6 * (h[(j + 1) % NB] + h[(j + NB - 1) % NB]); if (!best || s > best.s) best = { s, bpm, P: 60 / HOP / bpm, ph: (j + 0.5) / NB }; }
  }
  return best;
}
function* fitGrid(o, bpm0) { // produced music mostly keeps one tempo: the period (bpm0 +-1 %) and phase that line all the onsets up best.
  // Taken when every 32-beat stretch sits on it (median onset within 20 ms of the nearest eighth in 85 % of them), else null
  // (the tracker then follows the drift). The tracker alone can slip a sixteenth for a whole section on off-beat bass stabs
  const scan = (lo, hi, dB, floor) => foldScan(o, lo, hi, dB, floor);
  const c = yield* scan(bpm0 * 0.99, bpm0 * 1.01, 0.01, 0.3), best = yield* scan(c.bpm - 0.012, c.bpm + 0.012, 0.0005, 0); // coarse on the strong onsets, then fine
  const P = best.P * HOP, t0 = best.ph * P, ev = peaks(o, 0.06).filter(e => e.s > 0.6);
  let wins = 0, ok = 0;
  for (let a = t0, k = 0; a < o.length * HOP; a += 32 * P) {
    const d = []; for (; k < ev.length && ev[k].t < a + 32 * P; k++) if (ev[k].t >= a) { const x = (ev[k].t - t0) / (P / 2); d.push((x - Math.round(x)) * P / 2); }
    if (d.length < 8) continue; wins++; d.sort((x, y) => x - y); if (Math.abs(d[d.length >> 1]) < 0.02) ok++;
  }
  return wins >= 4 && ok >= 0.85 * wins ? { P, t0 } : null;
}
function fftOf(n) { // an in-place radix-2 FFT of size n (bit-reversal and twiddle tables built once)
  const rev = new Uint32Array(n), cs = new Float64Array(n / 2), sn = new Float64Array(n / 2), bits = Math.log2(n);
  for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= (i >> b & 1) << (bits - 1 - b); rev[i] = r; }
  for (let k = 0; k < n / 2; k++) { cs[k] = Math.cos(TAU * k / n); sn[k] = -Math.sin(TAU * k / n); }
  return (re, im) => {
    for (let i = 0; i < n; i++) { const j = rev[i]; if (i < j) { let x = re[i]; re[i] = re[j]; re[j] = x; x = im[i]; im[i] = im[j]; im[j] = x; } }
    for (let len = 2, st = n >> 1; len <= n; len <<= 1, st >>= 1) {
      const hl = len >> 1;
      for (let i = 0; i < n; i += len) for (let k = 0; k < hl; k++) {
        const p = i + k, q2 = p + hl, cr = cs[k * st], ci = sn[k * st], tr = re[q2] * cr - im[q2] * ci, ti = re[q2] * ci + im[q2] * cr;
        re[q2] = re[p] - tr; im[q2] = im[p] - ti; re[p] += tr; im[p] += ti;
      }
    }
  };
}
function* bandsOf(chL, chR, sr) { // the stereo field's input, as Wallpaper Engine would give it: per 1/30 s frame, 64 log-spaced band
  // magnitudes (40 Hz - 16 kHz) for L then R (2048-point Hann FFT, both channels in one complex transform), scaled so the
  // song's 99th percentile is 1
  const N = 2048, hopB = sr / BRATE, nf = Math.floor(chL.length / hopB), out = new Float32Array(nf * 2 * NBAND), len = chL.length;
  const win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos(TAU * i / N)), re = new Float64Array(N), im = new Float64Array(N), fft = fftOf(N);
  const edge = Array.from({ length: NBAND + 1 }, (_, b) => 40 * 400 ** (b / NBAND) * N / sr);
  for (let f = 0; f < nf; f++) {
    if ((f & 31) === 31) yield; // (a slice: see analyseSliced)
    const c = Math.round(f * hopB) - N / 2;
    for (let i = 0; i < N; i++) { const s = c + i, ok = s >= 0 && s < len; re[i] = ok ? chL[s] * win[i] : 0; im[i] = ok ? chR[s] * win[i] : 0; }
    fft(re, im);
    for (let b = 0; b < NBAND; b++) {
      let k0 = Math.ceil(edge[b]), k1 = Math.ceil(edge[b + 1]); if (k1 <= k0) { k0 = Math.round((edge[b] + edge[b + 1]) / 2); k1 = k0 + 1; } // narrower than a bin: the nearest one
      let pl = 0, pr = 0;
      for (let k = k0; k < k1; k++) { const a = re[k], bb = im[k], ar = re[N - k], ai = im[N - k];
        pl += (a + ar) ** 2 + (bb - ai) ** 2; pr += (bb + ai) ** 2 + (a - ar) ** 2; } // |X_L|^2, |X_R|^2 (x4) from Z = L + iR
      out[f * 2 * NBAND + b] = Math.sqrt(pl / (k1 - k0)); out[f * 2 * NBAND + NBAND + b] = Math.sqrt(pr / (k1 - k0));
    }
  }
  const sc = 1 / (pct(out.filter((_, i) => i % 7 === 0), 0.99) || 1); for (let i = 0; i < out.length; i++) out[i] *= sc;
  return out;
}
function* loudness(chL, chR, sr, hop, n, pk) { // the loudness meter, all on the 10 ms grid (EBU R128 / ITU-R BS.1770-4, EBU Tech 3342):
  // momentary (400 ms) and short-term (3 s) loudness of the K-weighted channels; integrated (gated at -70 LUFS and 10 LU
  // under the mean of the 400 ms blocks every 100 ms) and loudness range (short-term every 100 ms, gated at -70 and 20 LU
  // under, 95th - 10th percentile) from the start up to each 100 ms; the true peak (4x oversampled) running max; L/R sums
  // K-weighting: a high shelf, then a high pass (b = 1, -2, 1), derived for the sample rate as libebur128 does; both
  // channels run inline (transposed direct form II, states z / w per channel)
  let K = Math.tan(Math.PI * 1681.974450955533 / sr), a0; const Q = 0.7071752369554196, Vh = 10 ** (3.999843853973347 / 20), Vb = Vh ** 0.4996667741545416;
  a0 = 1 + K / Q + K * K; const b0 = (Vh + Vb * K / Q + K * K) / a0, b1 = 2 * (K * K - Vh) / a0, b2 = (Vh - Vb * K / Q + K * K) / a0, a1 = 2 * (K * K - 1) / a0, a2 = (1 - K / Q + K * K) / a0;
  K = Math.tan(Math.PI * 38.13547087602444 / sr); const Q2 = 0.5003270373238773; a0 = 1 + K / Q2 + K * K; const c1 = 2 * (K * K - 1) / a0, c2 = (1 - K / Q2 + K * K) / a0;
  let zl1 = 0, zl2 = 0, wl1 = 0, wl2 = 0, zr1 = 0, zr2 = 0, wr1 = 0, wr2 = 0;
  const cK = new Float64Array(n + 1), cLR = new Float64Array(n + 1), cLL = new Float64Array(n + 1), cRR = new Float64Array(n + 1);
  for (let i = 0, s = 0; i < n; i++) {
    if ((i & 127) === 127) yield;
    let k = 0, lr = 0, ll = 0, rr = 0;
    for (const e = s + hop; s < e; s++) {
      const l = chL[s], r = chR[s];
      let y = b0 * l + zl1; zl1 = b1 * l - a1 * y + zl2; zl2 = b2 * l - a2 * y; const a = y + wl1; wl1 = -2 * y - c1 * a + wl2; wl2 = y - c2 * a;
      y = b0 * r + zr1; zr1 = b1 * r - a1 * y + zr2; zr2 = b2 * r - a2 * y; const b = y + wr1; wr1 = -2 * y - c1 * b + wr2; wr2 = y - c2 * b;
      k += a * a + b * b; lr += l * r; ll += l * l; rr += r * r;
    }
    cK[i + 1] = cK[i] + k; cLR[i + 1] = cLR[i] + lr; cLL[i + 1] = cLL[i] + ll; cRR[i + 1] = cRR[i] + rr;
  }
  const pw = (w, i) => (cK[i + 1] - cK[Math.max(0, i + 1 - w)]) / (w * hop), lu = p => -0.691 + 10 * Math.log10(p + 1e-15);
  const M = new Float32Array(n), Sh = new Float32Array(n); for (let i = 0; i < n; i++) { M[i] = lu(pw(40, i)); Sh[i] = lu(pw(300, i)); }
  const nb = Math.floor(n / 10), I = new Float32Array(nb).fill(NaN), LRA = new Float32Array(nb).fill(NaN), NBIN = 8000; // histograms: 0.01 LU bins from -70
  const hp = new Float64Array(NBIN), hc = new Float64Array(NBIN), sc = new Float64Array(NBIN), bin = l => Math.min(NBIN - 1, Math.floor((l + 70) * 100));
  let tp = 0, tc = 0, sp = 0, scn = 0;
  for (let j = 0; j < nb; j++) {
    if ((j & 3) === 3) yield;
    const i = 10 * j + 9;
    if (i >= 39) { const p = pw(40, i), l = lu(p); if (l > -70) { const b = bin(l); hp[b] += p; hc[b]++; tp += p; tc++; } }
    if (tc) { let ps = 0, cs = 0; for (let b = Math.max(0, Math.ceil((lu(tp / tc) - 10 + 70) * 100)); b < NBIN; b++) { ps += hp[b]; cs += hc[b]; } if (cs) I[j] = lu(ps / cs); }
    if (i >= 299) { const p = pw(300, i), l = lu(p); if (l > -70) { sc[bin(l)]++; sp += p; scn++; } }
    if (scn) {
      const g0 = Math.max(0, Math.ceil((lu(sp / scn) - 20 + 70) * 100)); let cnt = 0; for (let b = g0; b < NBIN; b++) cnt += sc[b];
      const lo = 0.1 * (cnt - 1), hi = 0.95 * (cnt - 1); let c = 0, vlo = -1;
      for (let b = g0; b < NBIN; b++) { if (!sc[b]) continue; if (vlo < 0 && c + sc[b] > lo) vlo = b; if (c + sc[b] > hi) { LRA[j] = (b - vlo) / 100; break; } c += sc[b]; }
    }
  }
  // the true peak: the samples and, between them, three 4x points by 12-tap windowed sinc; a hop is only interpolated when
  // its samples could lift the running max (gain bound G), and within it only around samples within 3.5 dB of it
  const PH = [0.25, 0.5, 0.75].map(d => { const h = []; for (let j = -5; j <= 6; j++) { const x = Math.PI * (d - j); h.push(Math.sin(x) / x * (0.5 + 0.5 * Math.cos(x / 7))); }
    const s = h.reduce((a, b) => a + b); return Float64Array.from(h, v => v / s); });
  const G = Math.max(...PH.map(h => h.reduce((a, b) => a + Math.abs(b), 0))), tpR = new Float32Array(n), ch = [chL, chR];
  let tpm = 0;
  for (let i = 0; i < n; i++) {
    if ((i & 31) === 31) yield;
    const lm = Math.max(pk[0][i], pk[1][i], i ? Math.max(pk[0][i - 1], pk[1][i - 1]) : 0, i < n - 1 ? Math.max(pk[0][i + 1], pk[1][i + 1]) : 0);
    tpm = Math.max(tpm, pk[0][i], pk[1][i]);
    if (G * lm > tpm) for (const c of ch) for (let m = Math.max(5, i * hop), e = Math.min(c.length - 7, (i + 1) * hop); m < e; m++) {
      if (Math.max(Math.abs(c[m]), Math.abs(c[m + 1])) * 1.5 < tpm) continue;
      for (const h of PH) { let y = 0; for (let j = 0; j < 12; j++) y += c[m - 5 + j] * h[j]; if (y < 0) y = -y; if (y > tpm) tpm = y; }
    }
    tpR[i] = 20 * Math.log10(tpm + 1e-9);
  }
  return { M, S: Sh, I, LRA, tp: tpR, cLR, cLL, cRR };
}
const dr = x => { const u = Math.min(1, Math.max(0, (x - 0.35) / 0.65)); return u * u * (3 - 2 * u); }; // a level -> drive: quiet 0, loud 1
// analysis in slices (round 8): a song is analysed while another plays (the next one, for the crossfade), so the work is a generator
// that yields every few milliseconds of work; analyse() runs it in one go (loading, stills), analyseSliced() a slice per task so
// the view keeps drawing. Same steps, same result
const runG = g => { let r; while (!(r = g.next()).done); return r.value; }; // a generator run in one go
function analyse(buf) { return runG(analyseG(buf)); }
const yieldTask = (() => { const ch = typeof MessageChannel === 'function' ? new MessageChannel() : null, q2 = [];
  if (ch) ch.port1.onmessage = () => { const f = q2.shift(); if (f) f(); };
  return () => new Promise(r => { if (ch) { q2.push(r); ch.port2.postMessage(0); } else setTimeout(r, 0); }); })(); // (no 4 ms timer clamp)
async function analyseSliced(buf, cancelled = () => false, budget = 6) {
  const g = analyseG(buf); let r, t0 = performance.now();
  while (!(r = g.next()).done) { if (performance.now() - t0 > budget) { await yieldTask(); if (cancelled()) return null; t0 = performance.now(); } }
  return r.value;
}
function* analyseG(buf) {
  const chL = buf.getChannelData(0), chR = buf.numberOfChannels > 1 ? buf.getChannelData(1) : chL;
  const r = yield* analyseCoreG(chL, chR, buf.sampleRate, buf.duration);
  yield; return analyseFrom(buf, r);
}
function analyseFrom(buf, r) { // the song: the core's numbers (here or from the worker: 23-analysis-worker.js) with the decoded sound and the amounts
  // that hang on the settings (react: the sensitivity; remap: the tempo setting and the meter)
  const chL = buf.getChannelData(0), s = Object.assign({ buf, sr: buf.sampleRate, chL, chR: buf.numberOfChannels > 1 ? buf.getChannelData(1) : chL, dur: buf.duration }, r);
  react(s); remap(s);
  return s;
}
// the whole-song analysis proper: a pure function of the samples (no page state, no settings), so the same text runs in a Web Worker
// (23-analysis-worker.js builds the worker from these functions' own source). Uses only HOP, CLIPLVL, TAU, BRATE, NBAND, pct, runG and
// the functions above it in this file; anything more it needs has to be added to the worker's list too (test/worker.test.mjs checks)
function* analyseCoreG(chL, chR, sr, dur) {
  const hop = Math.round(sr * HOP), n = Math.floor(chL.length / hop);
  const pk = [new Float32Array(n), new Float32Array(n)], E = [0, 1, 2, 3, 4, 5].map(() => new Float32Array(n)); // low, mid, high, all, left, right
  const lo1 = biquad(sr, 'lp', 110), lo2 = biquad(sr, 'lp', 110), mi1 = biquad(sr, 'hp', 300), mi2 = biquad(sr, 'lp', 2500), hi1 = biquad(sr, 'hp', 5000), hi2 = biquad(sr, 'hp', 5000);
  for (let i = 0, s = 0; i < n; i++) {
    if ((i & 127) === 127) yield;
    let pl = 0, pr = 0, el = 0, em = 0, eh = 0, ea = 0, eL = 0, eR = 0;
    for (const e = s + hop; s < e; s++) {
      const l = chL[s], r = chR[s], m = (l + r) * 0.5, lo = lo2(lo1(m)), mi = mi2(mi1(m)), hi = hi2(hi1(m));
      const al = l < 0 ? -l : l, ar = r < 0 ? -r : r; if (al > pl) pl = al; if (ar > pr) pr = ar;
      el += lo * lo; em += mi * mi; eh += hi * hi; ea += m * m; eL += l * l; eR += r * r;
    }
    pk[0][i] = pl; pk[1][i] = pr; E[0][i] = el / hop; E[1][i] = em / hop; E[2][i] = eh / hop; E[3][i] = ea / hop; E[4][i] = eL / hop; E[5][i] = eR / hop;
  }
  for (let i = n - 1; i > 0; i--) E[0][i] = (E[0][i] + E[0][i - 1]) / 2; // 20 ms for the low band: less ripple from the sub
  yield; const dbs = E.map(e => Float32Array.from(e, v => 10 * Math.log10(v + 1e-10))); yield;
  // a loose per-hop level (24 dB below the song's 95th percentile -> 0) that only gates the onsets
  const gate = dbs.map(d => { const top = pct(d, 0.95); return Float32Array.from(d, v => Math.min(1.2, Math.max(0, (v - top + 24) / 24))); });
  // section levels: the 10 ms levels smoothed in dB (attack / release, floored 40 dB down), against the song's 95th percentile:
  // range dB below it -> 0, at it -> 1. Smoothing in dB, not power, measures how full the sound is: a sparse drum intro
  // of a loud master has nearly the drop's RMS but sits well below it here
  // (kept in dB against that percentile; react() maps them, with the sensitivity's gain, to 0..1.2)
  const level = (b, att, rel) => { const top0 = pct(dbs[b], 0.95), d = follow(Float32Array.from(dbs[b], v => Math.max(top0 - 40, v) - top0 + 40), att, rel), top = pct(d, 0.95);
    return Float32Array.from(d, v => v - top); };
  const flux = b => { // rise in dB over the previous 30 ms, gated by the level, scaled so a typical onset is ~1
    const d = dbs[b], lv = gate[b], o = new Float32Array(n);
    for (let i = 3; i < n; i++) o[i] = Math.max(0, d[i] - (d[i - 1] + d[i - 2] + d[i - 3]) / 3) * Math.min(1, lv[i] * 1.6);
    const sc = pct(o.filter(v => v > 0.5), 0.95) || 1; return o.map(v => v / sc);
  };
  yield; const fl = [flux(0)]; yield; fl.push(flux(1)); yield; fl.push(flux(2)); yield;
  const kicks = peaks(fl[0], 0.1), hits = peaks(Float32Array.from(fl[2], (v, i) => v + 0.6 * fl[1][i]), 0.06);
  const pulse = (ev, rel) => { const x = new Float32Array(n); for (const e of ev) x[Math.round(e.t / HOP)] = e.s; return follow(x, 0, rel); };
  const f = { kick: pulse(kicks, 0.13), hi: pulse(hits, 0.16) }; yield; f.lowR = level(0, 0.03, 0.3); yield; f.midR = level(1, 0.08, 0.5); yield; f.enR = level(3, 0.1, 0.6); f.db = dbs[3]; yield;
  // meters: the bar is the channel's RMS (10 ms attack, 300 ms release, +3 dB so a full-scale sine reads 0 dBFS);
  // the true peak (instant attack, 24 dB/s fall) drives the held top segment
  const rms = e => Float32Array.from(follow(e, 0.01, 0.3), v => 10 * Math.log10(v + 1e-10) + 3);
  const peak = p => { const m = new Float32Array(n); let v = -90; for (let i = 0; i < n; i++) { v = Math.max(20 * Math.log10(p[i] + 1e-9), v - 24 * HOP); m[i] = v; } return m; };
  f.mL = rms(E[4]); f.mR = rms(E[5]); f.pL = peak(pk[0]); f.pR = peak(pk[1]);
  const clip0 = [Infinity, Infinity], lastClip = c => { const a = new Float32Array(n); let v = -1e9;
    for (let i = 0; i < n; i++) { if (pk[c][i] >= CLIPLVL) { v = i * HOP; if (clip0[c] === Infinity) clip0[c] = v; } a[i] = v; } return a; };
  f.lcL = lastClip(0); f.lcR = lastClip(1);
  const onset = Float32Array.from(fl[0], (v, i) => v + 0.7 * fl[1][i] + 0.5 * fl[2][i]);
  yield; const bpm0 = tempo(onset); yield; const grid = yield* fitGrid(onset, bpm0); yield;
  let beats;
  if (grid) { beats = []; for (let k = 0, b0 = grid.t0 % grid.P; b0 + k * grid.P < dur + grid.P; k++) beats.push(b0 + k * grid.P); }
  else {
    beats = track(onset, 60 / HOP / bpm0);
    // the tracker follows all onsets and can sit a fraction of a beat off the kicks: pull each beat onto the
    // strong kicks of the 8 beats around it (median offset of the kicks within 0.3 beat of the grid)
    const strong = kicks.filter(e => e.s >= 0.5).map(e => e.t), ib = 60 / bpm0, k0 = { i: 0 };
    const pulled = beats.map(b => {
      while (k0.i < strong.length && strong[k0.i] < b - 8 * ib) k0.i++;
      const d = [];
      for (let k = k0.i; k < strong.length && strong[k] <= b + 8 * ib; k++) { const x = (strong[k] - b) / ib, r = x - Math.round(x); if (Math.abs(r) < 0.3) d.push(r * ib); }
      return d.length >= 4 ? b + d.sort((a, c) => a - c)[d.length >> 1] : b;
    });
    for (let k = 0; k < beats.length; k++) beats[k] = k && pulled[k] <= beats[k - 1] + 0.5 * ib ? beats[k - 1] + 0.5 * ib : pulled[k];
  }
  const iv = beats.slice(1).map((b, k) => b - beats[k]).sort((a, b) => a - b), bands = yield* bandsOf(chL, chR, sr);
  // the beat clock's light: per 30 Hz band frame, the mean low (40 - 150 Hz) and high (2.5 - 16 kHz) band of both channels
  const nf = bands.length / (2 * NBAND), lowE = new Float32Array(nf), hiE = new Float32Array(nf);
  for (let k = 0; k < nf; k++) { const a = k * 2 * NBAND; let l = 0, h = 0;
    for (let b = 0; b < NBAND; b++) { const v = bands[a + b] + bands[a + NBAND + b]; if (b < 14) l += v; else if (b >= 44) h += v; }
    lowE[k] = l / 28; hiE[k] = h / 40; }
  return { f, kicks, hits, grid: !!grid, onset, fl0: fl[0], lowE, hiE,
    auto: { beats, bpm: iv.length > 8 ? 60 / iv[iv.length >> 1] : bpm0 }, bpm0, clip0, bands, loud: yield* loudness(chL, chR, sr, hop, n, pk) };
}
function react(s) { // the amounts that hang on the levels, rerun when the sensitivity changes. The levels are the song's own, in dB
  // against its 95th percentile; the sensitivity is one gain on them (x2 = +6 dB: less sound breaks the logo), the knob a live
  // input whose level follows the system volume (Wallpaper Engine) needs
  const f = s.f, g = 20 * Math.log10(opt.sens), n = f.enR.length;
  const lv = (r, range) => Float32Array.from(r, v => Math.min(1.2, Math.max(0, (v + g + range) / range)));
  f.low = lv(f.lowR, 15); f.mid = lv(f.midR, 12); f.en = lv(f.enR, 12);
  for (const e of s.hits) e.g = 0.25 + 0.75 * dr(f.en[Math.min(n - 1, Math.round(e.t / HOP))]); // a burst's size also follows the section's energy
  // the break: on while the section is full (on above 0.62, off below 0.5) or a kick / snare / hat lands hard;
  // the gate is eased by a slew limit (80 ms up, 150 ms down) and a smoothstep, so it never flickers per hop
  // (the section is the drive averaged over the last 1.5 s and the next 0.2 s: the envelopes swing with every drum hit)
  f.brk = new Float32Array(n);
  const cs = new Float64Array(n + 1); for (let i = 0; i < n; i++) cs[i + 1] = cs[i] + Math.max(dr(f.en[i]), 0.9 * dr(f.mid[i]));
  for (let i = 0, on = false, v = 0; i < n; i++) {
    const en = dr(f.en[i]), a = Math.max(0, i - 150), b = Math.min(n, i + 21), sec = (cs[b] - cs[a]) / (b - a);
    const kg = f.kick[i] * (0.1 + 0.9 * Math.max(en, dr(f.low[i])) ** 1.5), hg = f.hi[i] * (0.3 + 0.7 * en);
    on = on ? sec > 0.5 : sec > 0.62;
    const tg = on || kg > 0.3 || hg > 0.55 ? 1 : 0;
    v = tg > v ? Math.min(tg, v + HOP / 0.08) : Math.max(tg, v - HOP / 0.15); f.brk[i] = v * v * (3 - 2 * v);
  }
  f.P = new Float32Array(n); f.dial = new Float32Array(n); // the motion phase (v5's loop phase) and the dial's turns, running faster when loud
  for (let i = 1; i < n; i++) { const e = dr(f.en[i]); f.P[i] = f.P[i - 1] + HOP * (0.12 + 1.6 * e) / LOOP; f.dial[i] = f.dial[i - 1] + HOP * (0.01 + 0.3 * e + 0.25 * f.kick[i]); }
}
const at = (a, tt) => { const x = Math.min(a.length - 1, Math.max(0, tt / HOP)), i = Math.min(a.length - 2, Math.floor(x)), u = x - i; return a[i] * (1 - u) + a[i + 1] * u; };
const atI = (a, tt) => a[Math.min(a.length - 1, Math.max(0, Math.floor(tt / HOP)))];
const holdDb = (m, tt) => { let v = -90; for (let i = Math.max(0, Math.floor((tt - 1.5) / HOP)), e = Math.min(m.length - 1, Math.floor(tt / HOP)); i <= e; i++) if (m[i] > v) v = m[i]; return v; };
const dbF = db => { // the scale printed beside the meters: 0 / -6 / -12 / -24 / -48 dB at 1 / .8 / .62 / .4 / .12 of the height
  const p = [[-60, 0], [-48, 0.12], [-24, 0.4], [-12, 0.62], [-6, 0.8], [0, 1]];
  if (db <= -60) return 0; for (let i = 1; i < p.length; i++) if (db <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (db - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
  return 1;
};
function lowerBound(ev, x) { let lo = 0, hi = ev.length; while (lo < hi) { const m = (lo + hi) >> 1; if (ev[m].t < x) lo = m + 1; else hi = m; } return lo; }
// ---------- the beat clock's map, kept as data so a later cue import can replace it: { beats, bpm, first } = the times (s) of
// the quarter-note beats (the analysis' grid, or a steady one at the manual tempo; none: a steady bpm from 0 s), the tempo
// shown, and the quarter position of the first downbeat. meter() cuts it into bars and steps; opt.offset nudges it later ----------
const IDLE_BPM = 120; // no song: the clock's tempo unless a manual one is set
const idleMap = () => ({ beats: null, bpm: opt.bpm === 'auto' ? IDLE_BPM : opt.bpm, first: 0 });
const clockMap = () => songOn() ? song.map : idleMap();
function remap(s) { // the song's map for the tempo setting and the meter: the detected grid, or a steady one at the manual tempo
  // (phased on the onsets); the first downbeat where the bar starts carry the most low-band onset (whole beats, or eighths for 7/8)
  let beats = s.auto.beats, bpm = s.auto.bpm;
  if (opt.bpm !== 'auto') { bpm = opt.bpm; const pd = 60 / bpm, t0 = runG(foldScan(s.onset, bpm, bpm, 1, 0)).ph * pd; beats = []; for (let b = t0 % pd; b < s.dur + pd; b += pd) beats.push(b); }
  const map = { beats, bpm, first: 0 }, m = meter(), o = s.fl0, dq = Number.isInteger(m.qBar) ? 1 : 0.5;
  for (let c = 0, best = -1; c < m.qBar - 1e-6; c += dq) {
    let sum = 0; for (let qp = c, i; (i = Math.round(qTime(qp, map) / HOP)) < o.length; qp += m.qBar) sum += Math.max(o[i - 1] || 0, o[i] || 0, o[i + 1] || 0);
    if (sum > best) { best = sum; map.first = c; }
  }
  s.map = map; if (s.phrEd) phrDownbeat(s); // (a downbeat set by hand or by MCP: 70-phrases.js)
}
function qTime(qp, s) { // beatPos backwards: the time of quarter position qp
  const b = s.beats, nb = b ? b.length : 0;
  if (nb < 2) return qp * 60 / s.bpm;
  const k = Math.max(0, Math.min(nb - 2, Math.floor(qp)));
  return b[k] + (qp - k) * (b[k + 1] - b[k]);
}
function clockAt(tt, map) { // the bar and the step playing at time tt
  const m = meter(), qp = beatPos(tt - opt.offset / 1000, map) - map.first, bar = Math.floor(qp / m.qBar);
  return { m, bar, step: Math.min(m.steps - 1, Math.floor((qp - bar * m.qBar) / m.qStep)) };
}
// a step's light [low, high] (0..1): with a song the loudest band frame while the playhead was on it (the bands scaled by the
// song's 99th percentile, then by the sensitivity: 1 = a kick's low band / a snare's high band on the test song);
// with no song the beats, and the broken bars
const LREF = 0.9, HREF = 0.05;
function stepEnergy(map, bar, j) {
  if (WE && F) return live.step(bar, j); // the wallpaper: what the playhead saw on this step, this bar or the one before
  const m = meter(), q0 = map.first + bar * m.qBar + j * m.qStep, t0 = qTime(q0, map) + opt.offset / 1000, t1 = qTime(q0 + m.qStep, map) + opt.offset / 1000;
  if (!songOn()) return [0.2 + 0.25 * m.acc[j], 0.1 + 0.8 * idleBRK(t0 + 0.5 * (t1 - t0))];
  if (t1 <= 0 || t0 >= song.dur) return [0, 0];
  let lo = 0, hi = 0; const nf = song.lowE.length;
  for (let k = Math.max(0, Math.floor((t0 - 0.02) * BRATE)), e = Math.min(nf - 1, Math.ceil(t1 * BRATE) - 1); k <= e; k++) { lo = Math.max(lo, song.lowE[k]); hi = Math.max(hi, song.hiE[k]); }
  return [Math.min(1, opt.sens * lo / LREF), Math.min(1, opt.sens * hi / HREF)];
}
function beatPos(tt, s = song.map) { // fractional beat count on the map's grid, extrapolated before the first and after the last beat
  const b = s.beats, nb = b ? b.length : 0;
  if (nb < 2) return tt * s.bpm / 60;
  if (tt < b[0]) return (tt - b[0]) / (b[1] - b[0]);
  if (tt >= b[nb - 1]) return nb - 1 + (tt - b[nb - 1]) / (b[nb - 1] - b[nb - 2]);
  let lo = 0, hi = nb - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (b[m] <= tt) lo = m; else hi = m; }
  return lo + (tt - b[lo]) / (b[lo + 1] - b[lo]);
}
function loudAt(tt) { // the meter at song time tt: M / S / I in LUFS, LRA in LU, the true-peak max so far in dBTP, the L/R correlation of the last 300 ms
  const L = song.loud, i = Math.max(0, Math.min(L.M.length - 1, Math.floor(tt / HOP) - 1)), j = Math.min(L.I.length - 1, Math.floor(tt / 0.1) - 1), a = Math.max(0, i - 29);
  const lr = L.cLR[i + 1] - L.cLR[a], ll = L.cLL[i + 1] - L.cLL[a], rr = L.cRR[i + 1] - L.cRR[a];
  return { m: L.M[i], s: tt >= 3 ? L.S[i] : NaN, i: j >= 0 ? L.I[j] : NaN, lra: j >= 0 ? L.LRA[j] : NaN, tp: L.tp[i], corr: ll * rr > 1e-12 ? lr / Math.sqrt(ll * rr) : NaN };
}
function features(tt) { // the song at time tt, mapped onto the motion amounts the layers use
  const f = song.f;
  return featOf({}, tt, tt, dr(at(f.en, tt)), dr(at(f.mid, tt)), dr(at(f.low, tt)), at(f.hi, tt), at(f.kick, tt), at(f.brk, tt), at(f.P, tt), at(f.dial, tt),
    lowerBound(song.kicks, tt + 1e-6) - 1);
}
// the drives (en / mid / low 0..1), the onset pulses and the break -> the motion amounts, into o (the song's features and the
// wallpaper's live ones share it). tt: the time the layers read, ct: the beat clock's
function featOf(o, tt, ct, en, mid, low, hiP, kickP, brk, P, dial, kickN) {
  const hi = hiP * (0.3 + 0.7 * en), kick = kickP * (0.1 + 0.9 * Math.max(en, low) ** 1.5); // a kick in a sparse intro shoves less than one in the drop
  // Keep the envelopes independent of the drawing and export resolutions.
  o.tt = tt; o.ct = ct; o.brk = brk; o.P = P; o.dial = dial; o.kick = kick; o.hi = hi; o.kickN = kickN;
  o.push = 0.3 + 2.2 * kick; o.slide = Math.max(0.5, 0.04 + 1.15 * mid + 0.25 * en);
  // outer peak markers: only a clearly audible kick lights them. On this gated kick (its peak within 80 ms of the onset)
  // the test song's intro / outro kicks reach at most 0.68, the drops' sit at a median 0.72 - 0.90 (75th percentile
  // 0.78 - 0.96): off up to 0.68 (opt.frame), full 0.12 above it
  const u = Math.min(1, Math.max(0, (kick - opt.frame) / 0.12)); o.fr = u * u * (3 - 2 * u);
  return o;
}

