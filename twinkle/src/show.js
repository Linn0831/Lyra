// Twinkle, the show: from the song's time to how the lights stand. The song's map (its sections, its drums, its tune) is written by song/song.py for
// the song of the page; for a song of the visitor's own, listen() below makes one from the sound itself.
//   star    every note of the tune lights the next bulbs of the strings round the moon
//   build   the lights run on along the strings; on the last beat they all go out
//   chorus  all of them at once, the sky lit up; the drums only pass the brightness from one colour of bulb to the next
//   ride    a sleigh crossing
//   hush    the lights out again, only the moon
const LOOKS = { // how many of the lights, the aurora, how much snow, how fast it falls
  intro: { lit: 0.05, sky: 0.1, snow: 0.6, speed: 0.7 }, star: { lit: 0.25, sky: 0.12, snow: 0.7, speed: 0.75 }, build: { lit: 0.5, sky: 0.2, snow: 0.85, speed: 1.1 }, chorus: { lit: 1, sky: 1, snow: 1.1, speed: 1.2 },
  ride: { lit: 0.85, sky: 0.35, snow: 0.8, speed: 1.0 }, hush: { lit: 0.05, sky: 0.05, snow: 0.9, speed: 0.4 }, final: { lit: 1, sky: 1, snow: 1.25, speed: 1.25 }, outro: { lit: 0.86, sky: 0.5, snow: 0.8, speed: 0.6 },
};
LOOKS.build2 = LOOKS.build; const LIT_ALL = 168;
const lastAt = (a, t) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] <= t) lo = m + 1; else hi = m; } return lo; }; // how many of the times in a have passed

class Show {
  constructor(map) {
    this.map = map; this.sec = map.sections; this.kicks = map.kicks; this.claps = map.claps || []; this.notes = map.notes.map(n => n[0]);
    const n = Math.ceil(map.len / 0.05) + 40; this.snowT = new Float32Array(n); let b = 0, r = 0.7; // how far the snow has fallen, 20 times a second
    for (let i = 0; i < n; i++) { r += (LOOKS[this.at(i * 0.05).k].speed - r) * 0.04; this.snowT[i] = b; b += r * 0.05; }
  }
  at(t) { let i = 0; while (i < this.sec.length - 1 && t >= this.sec[i][2]) i++; const [k, a, b] = this.sec[i]; return { i, k, a, b, u: clamp((t - a) / (b - a)) }; }
  tab(T, t) { const x = clamp(t / 0.05, 0, T.length - 1.001), i = Math.floor(x); return lerp(T[i], T[i + 1], x - i); }
  level(t, k) { const s = this.at(t), v = LOOKS[s.k][k]; if (!s.i) return v; const go = s.k === 'chorus' || s.k === 'final' ? 0.5 : 1.8; return lerp(LOOKS[this.sec[s.i - 1][0]][k], v, smooth((t - s.a) / go)); }
  // t: the song's time; poster 0..1: how far the lights stand as at the start and the end, all on and at rest; clock: seconds that always run
  state(t, { poster = 0, clock = t, still = false } = {}) {
    const s = this.at(t), p = poster, S = { poster: p, bursts: [], sleigh: null }, on = p < 1;
    S.lit = lerp(this.level(t, 'lit'), 0.95, p); S.aurora = lerp(this.level(t, 'sky'), 0.7, p); S.snow = lerp(this.level(t, 'snow'), 0.85, p); S.snowT = still ? 40 : this.tab(this.snowT, t) + clock * 0.35; S.town = lerp(0.55 + 0.45 * S.lit, 1, p);
    // the drums: a kick lights two of the five colours, a clap the other three; each dies away before the next
    const nk = on ? lastAt(this.kicks, t) : 0, nc = lastAt(this.claps, t), dk = nk ? t - this.kicks[nk - 1] : 9, dc = nc ? t - this.claps[nc - 1] : 9;
    S.group = [0, 1, 2, 3, 4].map(i => { const idle = still ? 0.8 : 0.62 + 0.38 * Math.sin(clock * 1.3 + i * 1.257); if (still) return idle; const g = (i + nk) % 5 < 2 ? Math.exp(-dk * 3.2) : (i + nc) % 5 >= 2 ? Math.exp(-dc * 3.2) * 0.9 : 0; return lerp(clamp(0.22 + 0.9 * g), idle, Math.max(p, nk && dk < 3 ? 0 : clamp((dk - 1) / 2))); });
    S.wreath = 0.25 + 0.75 * S.lit;
    // which bulbs of the strings are on
    const count = lastAt(this.notes, t), quiet = s.k === 'star' || s.k === 'intro' || s.k === 'hush', build = s.k === 'build' || s.k === 'build2', from = lastAt(this.notes, s.a - 0.02), here = count - from, total = Math.max(1, lastAt(this.notes, s.b - 0.02) - from), gap = this.map.gap || 0;
    const base = build && this.sec[s.i - 1] && this.sec[s.i - 1][0] !== 'hush' ? 0.5 : 0.12, far = quiet ? (here / total) * (s.k === 'hush' ? 0.3 : 0.5) * LIT_ALL : LIT_ALL * lerp(base, 1, s.u * 1.12), dark = build && t > s.b - gap;
    const since = here > 0 ? t - this.notes[count - 1] : 9, step = quiet ? LIT_ALL * (s.k === 'hush' ? 0.3 : 0.5) / total : 1;
    const loud = b => { const open = s.k === 'chorus' || s.k === 'final' ? smooth((t - s.a - b.i / LIT_ALL * 0.55) / 0.12) : 1; return open * (0.52 + 0.6 * S.group[b.c]); };
    const song = b => { if (dark) return Math.max(0, 1 - (t - s.b + gap) * 9) * 0.6; if (quiet || build) { const q = (far - b.i) / step; return q <= 0 ? 0 : quiet ? (q < 1 ? smooth(since / 0.10) * (0.72 + 0.6 * Math.exp(-since * 2.5)) : 0.62 + 0.14 * Math.sin(clock * 1.5 + b.i)) : 0.35 + 0.65 * S.group[b.c]; } return loud(b) * (s.k === 'ride' ? 0.9 : 1); };
    const rest = b => 0.42 + 0.58 * S.group[b.c]; S.bulb = b => clamp(p <= 0 ? song(b) : p >= 1 ? rest(b) : lerp(song(b), rest(b), p), 0, 1.25);
    S.dusk = (1 - p) * Math.max(0.34 * (1 - S.lit), dark ? 0.46 * smooth((t - s.b + gap) / 0.12) : 0); if (dark && p < 0.5) { S.wreath *= 0.2; S.town *= 0.2; S.aurora = 0; } // (dusk: how dark the quiet parts are; the choruses come up out of it)
    // the string along the top: a bulb a note, then a chase in threes
    const beat = this.map.bpm ? t * this.map.bpm / 60 : clock * 2; S.stringOn = id => { const r = 0.45 + 0.55 * S.group[id % 5]; let v; if (dark) v = 0; else if (quiet) { const q = here - 1 - id * 1; v = here > id ? 0.55 : 0.08; if (q === 0) v = 1; } else if (build) v = (id + Math.floor(beat)) % 2 ? 0.9 : 0.25; else v = still ? 0.7 : (id + Math.floor(beat)) % 3 === 0 ? 1 : 0.38; return lerp(v, r, p); };
    // once in a while: fireworks like snow crystals, and the sleigh
    if (!still && p < 0.9) {
      const bars = this.map.bursts || []; for (const [i, b] of bars.entries()) { const u = (t - b[0]) / 2.6; if (u > 0 && u < 1) for (const [j, q] of (b[1] ? [[-0.62, -250, 170], [0.62, -300, 190], [0.30, -120, 110]] : [[i % 2 ? 0.66 : -0.66, -240, 190]]).entries()) { const v = u - j * 0.09; if (v > 0) S.bursts.push({ x: q[0], y: q[1], r: q[2], u: v, c: [C.pink, C.ice, C.gold][(i + j) % 3], rot: 0.26 * (i + j) }); } }
      for (const [a, d, dir, back, y0, k] of this.map.sleighs || []) if (t > a && t < a + d) S.sleigh = { u: (t - a) / d, dir, back, y: y0, k };
    }
    return S;
  }
}
function finish(map) { // what the page's own map adds to the song's: the dark beat before each chorus, the fireworks, the sleigh
  const B = 60 / map.bpm, bar = 4 * B, of = k => map.sections.find(s => s[0] === k); map.gap = B; map.bursts = []; map.sleighs = [];
  const c = of('chorus'), f = of('final'), r = of('ride'); if (c) map.bursts.push([c[1], 1], [c[1] + 8 * bar, 1]); if (f) for (let i = 0; i < 16; i += 4) map.bursts.push([f[1] + i * bar, i % 8 === 0 ? 1 : 0]);
  if (r) map.sleighs.push([r[1] + 1.2, 10, 1, true, 70, 0.62], [r[1] + 11.5, 11, -1, false, 110, 1.0]); if (f) map.sleighs.push([f[1] + 9, 13, 1, true, -110, 0.6]); return map;
}

// ---------- a song of the visitor's own: its drums, its notes and its loud and quiet parts, from the sound (run a slice at a time, so the page stays awake)
async function listen(pcm, rate, wait = () => new Promise(r => setTimeout(r))) { // pcm: one channel
  const hop = Math.round(rate / 100), n = Math.floor(pcm.length / hop), low = new Float32Array(n), mid = new Float32Array(n), all = new Float32Array(n); let a = 0, a2 = 0, b = 0, c = 0; const ka = 1 - Math.exp(-TAU * 130 / rate), kb = 1 - Math.exp(-TAU * 500 / rate), kc = 1 - Math.exp(-TAU * 3500 / rate);
  for (let i = 0; i < n; i++) { let l = 0, m = 0, w = 0; for (let j = i * hop, e = j + hop; j < e; j++) { const v = pcm[j]; a += (v - a) * ka; a2 += (a - a2) * ka; b += (v - b) * kb; c += (v - c) * kc; l += a2 * a2; const q = c - b; m += q * q; w += v * v; } low[i] = Math.sqrt(l / hop); mid[i] = Math.sqrt(m / hop); all[i] = Math.sqrt(w / hop); if (i % 3000 === 2999) await wait(); }
  const hits = (x, gap, k) => { const out = [], d = new Float32Array(n); for (let i = 2; i < n; i++) d[i] = Math.max(0, Math.log(1e-4 + x[i]) - Math.log(1e-4 + x[i - 2])) * x[i]; let run = 0; const w = 150; for (let i = 0; i < Math.min(w, n); i++) run += d[i]; let last = -1e9;
    for (let i = 1; i < n - 1; i++) { if (i > w / 2 && i + w / 2 < n) run += d[i + w / 2 | 0] - d[i - w / 2 | 0]; const mean = run / w; if (d[i] > mean * k + 1e-4 && d[i] >= d[i - 1] && d[i] > d[i + 1] && i - last > gap) { out.push(i / 100); last = i; } } return out; };
  const kicks = hits(low, 24, 3.2), notes = hits(mid, 14, 2.8), len = pcm.length / rate, step = 2, E = []; for (let s = 0; s < len; s += step) { let q = 0, m = 0; for (let i = s * 100; i < Math.min(n, (s + step) * 100); i++) { q += all[i] ** 2; m++; } E.push(m ? Math.sqrt(q / m) : 0); }
  const soft = E.map((_, i) => { let q = 0, m = 0; for (let j = Math.max(0, i - 3); j <= Math.min(E.length - 1, i + 3); j++) { q += E[j]; m++; } return q / m; }), sorted = [...soft].sort((p, q) => p - q), at = u => sorted[Math.floor(u * (sorted.length - 1))], hiAt = Math.max(at(0.62), at(0.95) * 0.8), loAt = Math.min(at(0.25), at(0.95) * 0.55);
  let secs = []; soft.forEach((v, i) => { const k = v >= hiAt ? 'chorus' : v <= loAt ? 'hush' : 'ride', q = secs[secs.length - 1]; if (q && q[0] === k) q[2] = Math.min(len, (i + 1) * step); else secs.push([k, i * step, Math.min(len, (i + 1) * step)]); });
  for (let again = true; again && secs.length > 1;) { again = false; for (let i = 0; i < secs.length; i++) if (secs[i][2] - secs[i][1] < 9) { const j = i ? i - 1 : i + 1; secs[j] = [secs[j][0], Math.min(secs[j][1], secs[i][1]), Math.max(secs[j][2], secs[i][2])]; secs.splice(i, 1); again = true; break; } for (let i = 1; i < secs.length; i++) if (secs[i][0] === secs[i - 1][0]) { secs[i - 1][2] = secs[i][2]; secs.splice(i, 1); again = true; break; } }
  if (secs[0][0] !== 'chorus') secs[0][0] = 'star'; else if (secs[0][2] > 14) secs.splice(0, 1, ['star', 0, 6], ['chorus', 6, secs[0][2]]); // it always opens on the moon
  let first = secs.findIndex(s => s[0] === 'chorus'); if (first > 0 && secs[first - 1][2] - secs[first - 1][1] > 10) { const p = secs[first - 1], cut = p[2] - 5; secs.splice(first, 0, ['build', cut, p[2]]); p[2] = cut; }
  const loud = secs.filter(s => s[0] === 'chorus'); if (loud.length > 1) loud[loud.length - 1][0] = 'final';
  const map = { len, bpm: 0, gap: 0, sections: secs, kicks, claps: [], notes: notes.map(t => [t]), bursts: [], sleighs: [] }; for (const s of secs) { if (s[0] === 'chorus' || s[0] === 'final') for (let t = s[1], i = 0; t < s[2] - 3; t += 12, i++) map.bursts.push([t, i % 2 === 0 ? 1 : 0]); if (s[0] === 'ride' && s[2] - s[1] > 12) map.sleighs.push([s[1] + 1, 10, map.sleighs.length % 2 ? -1 : 1, map.sleighs.length % 2 === 0, 30, map.sleighs.length % 2 ? 1 : 0.62]); }
  return map;
}
