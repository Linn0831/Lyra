// A made-up song for the tests and the test page: no recording, so nothing in the repository is anyone's music. Plain drums, a bass,
// a pad and a noise riser, laid out in sections (intro, build, drop, break, drop, outro) at a steady tempo, the first downbeat at 0 s.
// structuredSong() returns the samples (mono) and the truth: the sections' bars and times
export const PLAN = [
  { role: 'intro', bars: 8, kick: 0, hat: 0.12, pad: 0.3 },
  { role: 'build', bars: 8, kick: 0.55, hat: 0.2, riser: 0.5, snare: 0.25 },
  { role: 'drop', bars: 16, kick: 1, bass: 0.55, hat: 0.3, clap: 0.45, pad: 0.15 },
  { role: 'break', bars: 8, pad: 0.45 },
  { role: 'drop', bars: 8, kick: 1, bass: 0.55, hat: 0.3, clap: 0.45, pad: 0.15 },
  { role: 'outro', bars: 8, kick: 0.6, hat: 0.18 },
];
export function structuredSong({ sr = 22050, bpm = 172, plan = PLAN } = {}) {
  const beat = 60 / bpm, bar = 4 * beat, nBars = plan.reduce((a, p) => a + p.bars, 0), n = Math.ceil((nBars * bar + 0.5) * sr), x = new Float32Array(n);
  let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296) * 2 - 1;
  const noise = new Float32Array(n); let prev = 0; for (let i = 0; i < n; i++) { const r = rnd(); noise[i] = r - prev; prev = r; } // (a rough high pass)
  const add = (t0, len, f) => { const i0 = Math.round(t0 * sr), i1 = Math.min(n, i0 + Math.round(len * sr)); for (let i = i0; i < i1; i++) x[i] += f((i - i0) / sr, i); };
  const truth = []; let b0 = 0;
  for (const p of plan) {
    truth.push({ role: p.role, bar: b0, t: b0 * bar });
    for (let b = 0; b < p.bars; b++) {
      const tb = (b0 + b) * bar, prog = (b + 0.5) / p.bars;
      for (let q = 0; q < 4; q++) {
        const tq = tb + q * beat;
        if (p.kick) { const a = p.kick * (q === 0 ? 1 : 0.8); add(tq, 0.3, u => a * Math.exp(-u * 14) * Math.sin(2 * Math.PI * (50 * u + 100 * (1 - Math.exp(-u * 30)) / 30))); }
        if (p.bass) add(tq + beat / 2, beat / 2, u => p.bass * Math.min(1, u * 200) * Math.exp(-u * 4) * (Math.sin(2 * Math.PI * 55 * u) + 0.4 * Math.sin(2 * Math.PI * 110 * u)));
        if (p.clap && q % 2) add(tq, 0.18, (u, i) => p.clap * Math.exp(-u * 22) * noise[i]);
        if (p.snare && (q % 2 || prog > 0.5)) add(tq + (prog > 0.75 ? beat / 2 : 0), 0.12, (u, i) => p.snare * prog * Math.exp(-u * 30) * noise[i]);
        if (p.hat) for (let h = 0; h < 4; h++) add(tq + h * beat / 4, 0.05, (u, i) => p.hat * (h === 2 ? 1 : 0.5) * Math.exp(-u * 90) * noise[i]);
      }
      if (p.pad) add(tb, bar, (u, i) => { const t = i / sr; return p.pad * 0.3 * Math.min(1, (u + 0.2) * 2) * (Math.sin(2 * Math.PI * 220 * t) + Math.sin(2 * Math.PI * 277.2 * t) + Math.sin(2 * Math.PI * 329.6 * t)); });
      if (p.riser) add(tb, bar, (u, i) => p.riser * (b + u / bar) / p.bars * 0.6 * noise[i]);
    }
    b0 += p.bars;
  }
  let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(x[i])); for (let i = 0; i < n; i++) x[i] *= 0.89 / pk;
  return { samples: x, sr, bpm, bar, nBars, duration: n / sr, truth };
}
export function wav(samples, sr) { // 16-bit mono PCM
  const n = samples.length, b = new ArrayBuffer(44 + 2 * n), v = new DataView(b), tag = (o, s) => { for (let i = 0; i < 4; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  tag(0, 'RIFF'); v.setUint32(4, 36 + 2 * n, true); tag(8, 'WAVE'); tag(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, 2 * sr, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); tag(36, 'data'); v.setUint32(40, 2 * n, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + 2 * i, Math.max(-32767, Math.min(32767, Math.round(samples[i] * 32767))), true);
  return b;
}
