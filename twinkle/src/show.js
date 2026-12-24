// Twinkle, the show: from the song's time to the state the picture is drawn from. The song's map (its sections, its drums, its tune) is written by
// song/song.py for the song of the page; for a song of the visitor's own, listen() below makes one from the sound itself.
//   star    close to the moon; every note of the tune lights the next bulbs, from the tip of the tree down
//   build   the camera draws back, the lights run down the tree; on the last beat they all go out
//   chorus  the whole tree at once, turning, the sky lit up; the drums only pass the brightness from one colour of bulb to the next
//   ride    down among the presents and the small houses, a sleigh crossing
//   hush    the lights out again, only the moon
const LOOKS = { //      zoom from, to, x from, to, y from, to, how long the camera takes to get there, lights, sky, spin, snow, its speed
  intro: { z: [2.12, 2.06], x: [0, 0], y: [-338, -334], go: 2.8, lit: 0, sky: 0, spin: 0.10, snow: 0.5, speed: 0.7 },
  star: { z: [2.06, 1.72], x: [0, 0], y: [-334, -248], go: 2.0, lit: 0.10, sky: 0, spin: 0.14, snow: 0.6, speed: 0.75 },
  build: { z: [1.72, 1.20], x: [0, 0], y: [-248, -70], go: 0.6, lit: 0.42, sky: 0.10, spin: 0.55, snow: 0.85, speed: 1.15 },
  chorus: { z: [1.0, 1.07], x: [0, 0], y: [0, -6], go: 0.62, lit: 1, sky: 1, spin: 0.42, snow: 1.1, speed: 1.2 },
  ride: { z: [1.62, 1.58], x: [-200, 200], y: [142, 128], go: 3.0, lit: 0.8, sky: 0.25, spin: 0.26, snow: 0.8, speed: 1.0 },
  hush: { z: [2.02, 1.90], x: [0, 0], y: [-334, -318], go: 3.4, lit: 0.02, sky: 0, spin: 0.06, snow: 0.8, speed: 0.32 },
  final: { z: [0.96, 1.05], x: [0, 0], y: [4, -8], go: 0.62, lit: 1, sky: 1, spin: 0.46, snow: 1.2, speed: 1.25 },
  outro: { z: [1.05, 1.0], x: [0, 0], y: [-8, 0], go: 3.0, lit: 0.86, sky: 0.45, spin: 0.14, snow: 0.8, speed: 0.6 },
};
LOOKS.build2 = LOOKS.build; const LIT_ALL = 168;
const lastAt = (a, t) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] <= t) lo = m + 1; else hi = m; } return lo; }; // how many of the times in a have passed

class Show {
  constructor(map) {
    this.map = map; this.sec = map.sections; this.kicks = map.kicks; this.claps = map.claps || []; this.notes = map.notes.map(n => n[0]);
    const n = Math.ceil(map.len / 0.05) + 40; this.spinT = new Float32Array(n); this.snowT = new Float32Array(n); let a = 0, b = 0, ra = 0.1, rb = 0.7; // how far the tree and the snow have got, 20 times a second
    for (let i = 0; i < n; i++) { const L = LOOKS[this.at(i * 0.05).k]; ra += (L.spin - ra) * 0.04; rb += (L.speed - rb) * 0.04; this.spinT[i] = a; this.snowT[i] = b; a += ra * 0.05; b += rb * 0.05; }
  }
  at(t) { let i = 0; while (i < this.sec.length - 1 && t >= this.sec[i][2]) i++; const [k, a, b] = this.sec[i]; return { i, k, a, b, u: clamp((t - a) / (b - a)) }; }
  tab(T, t) { const x = clamp(t / 0.05, 0, T.length - 1.001), i = Math.floor(x); return lerp(T[i], T[i + 1], x - i); }
  cam(t) { const s = this.at(t), L = LOOKS[s.k], e = k => lerp(L[k][0], L[k][1], smooth(s.u)), c = [e('z'), e('x'), e('y')]; if (!s.i) return c;
    const P = LOOKS[this.sec[s.i - 1][0]], q = (t - s.a) / L.go; if (q >= 1) return c; const v = L.go < 1 ? 1 - (1 - clamp(q)) ** 3 : smooth(q); return [lerp(P.z[1], c[0], v), lerp(P.x[1], c[1], v), lerp(P.y[1], c[2], v)]; }
  level(t, k) { const s = this.at(t), v = LOOKS[s.k][k]; if (!s.i) return v; const go = s.k === 'chorus' || s.k === 'final' ? 0.5 : 1.8; return lerp(LOOKS[this.sec[s.i - 1][0]][k], v, smooth((t - s.a) / go)); }
  // t: the song's time; poster 0..1: how far the view is the still poster of the start and the end; clock: seconds that always run
  state(t, { spec, poster = 0, clock = t, still = false, wide = true, aspect = wide ? 16 / 9 : 0.46 } = {}) {
    const s = this.at(t), p = poster, S = { poster: p, t: clock, still, spec, sparks: [], bursts: [], white: false, fade: 0 }, on = !p || p < 1;
    let [z, x, y] = still ? [1, 0, 0] : this.cam(t); const z0 = Math.min(1 / 1080, aspect / 760), zp = wide ? 1 : Math.min(1, 1 / 1731 / z0); S.zoom = lerp(z, zp, p); // (on a tall view the poster leaves room for the title above and the buttons below)
    S.x = lerp(x * (wide ? 1 : 0.42), 0, p); S.y = lerp(y, 0, p); S.shiftX = wide ? 0.215 * smooth(p) : 0; S.shiftY = wide ? 0 : lerp(0.02, 0.285 - 0.5 + 460 * z0 * zp, smooth(p));
    const wideness = clamp((1.9 - S.zoom) / 0.8); S.lit = lerp(this.level(t, 'lit'), 0.95, p); S.aurora = lerp(this.level(t, 'sky'), 0.8, p); S.snow = lerp(this.level(t, 'snow'), 0.9, p);
    S.spin = still ? 0.4 : this.tab(this.spinT, t) + clock * 0.02 + p * 0; S.snowT = still ? 40 : this.tab(this.snowT, t) + clock * 0.35;
    const m = spec.length, avg = (a, b) => { let q = 0; for (let i = a; i < b; i++) q += spec[i]; return q / (b - a); }; S.band = [avg(0, m * 0.25 | 0), avg(m * 0.25 | 0, m * 0.6 | 0), avg(m * 0.6 | 0, m)]; S.hi = S.band[2];
    // the drums: a kick lights two of the five colours, a clap the other three; each dies away before the next
    const nk = on ? lastAt(this.kicks, t) : 0, nc = lastAt(this.claps, t), dk = nk ? t - this.kicks[nk - 1] : 9, dc = nc ? t - this.claps[nc - 1] : 9; S.beat = still ? 0 : (1 - p) * Math.exp(-dk * 5);
    S.group = [0, 1, 2, 3, 4].map(i => { const idle = still ? 0.8 : 0.62 + 0.38 * Math.sin(clock * 1.3 + i * 1.257); if (still) return idle; const g = (i + nk) % 5 < 2 ? Math.exp(-dk * 3.2) : (i + nc) % 5 >= 2 ? Math.exp(-dc * 3.2) * 0.9 : 0; return lerp(clamp(0.22 + 0.9 * g), idle, Math.max(p, nk && dk < 3 ? 0 : clamp((dk - 1) / 2))); });
    S.wreath = 0.25 + 0.75 * S.lit; S.swirl = still ? 0 : (1 - p) * (s.k === 'final' ? smooth((t - s.a) / 1.6) : s.i && this.sec[s.i - 1][0] === 'final' ? 1 - smooth((t - s.a) / 5) : 0);
    // which bulbs of the tree are on
    const count = lastAt(this.notes, t), quiet = s.k === 'star' || s.k === 'intro' || s.k === 'hush', build = s.k === 'build' || s.k === 'build2', from = lastAt(this.notes, s.a - 0.02), here = count - from, total = Math.max(1, lastAt(this.notes, s.b - 0.02) - from), gap = this.map.gap || 0;
    const base = build && this.sec[s.i - 1] && this.sec[s.i - 1][0] !== 'hush' ? 0.5 : 0.12, far = quiet ? (here / total) * (s.k === 'hush' ? 0.3 : 0.5) * LIT_ALL : LIT_ALL * lerp(base, 1, s.u * 1.12), dark = build && t > s.b - gap;
    const since = here > 0 ? t - this.notes[count - 1] : 9, step = quiet ? LIT_ALL * (s.k === 'hush' ? 0.3 : 0.5) / total : 1; S.white = s.k === 'hush' && p < 0.5;
    const loud = b => { const open = s.k === 'chorus' || s.k === 'final' ? smooth((t - s.a - b.i / LIT_ALL * 0.55) / 0.12) : 1; return open * (0.52 + 0.6 * S.group[b.c]); };
    const song = b => { if (dark) return Math.max(0, 1 - (t - s.b + gap) * 9) * 0.6; if (quiet || build) { const q = (far - b.i) / step; return q <= 0 ? 0 : quiet ? (q < 1 ? smooth(since / 0.10) * (0.72 + 0.6 * Math.exp(-since * 2.5)) : 0.62 + 0.14 * Math.sin(clock * 1.5 + b.i)) : 0.35 + 0.65 * S.group[b.c]; } return loud(b) * (s.k === 'ride' ? 0.9 : 1); };
    const rest = b => 0.42 + 0.58 * S.group[b.c]; S.bulb = b => clamp(p <= 0 ? song(b) : p >= 1 ? rest(b) : lerp(song(b), rest(b), p), 0, 1.25);
    if (dark && p < 0.5) { S.lit *= 0.15; S.wreath *= 0.2; S.aurora = 0; }
    if (quiet && here > 0 && since < 0.7 && !still) S.sparks.push({ i: Math.min(LIT_ALL - 1, Math.floor(far - step * 0.5)), u: since / 0.7 });
    // the string along the top: a bulb a note, then a chase in threes
    S.string = 1; const beat = this.map.bpm ? t * this.map.bpm / 60 : clock * 2; S.stringOn = (id, n) => { const r = 0.45 + 0.55 * S.group[id % 5]; let v; if (dark) v = 0; else if (quiet) { const q = here - 1 - id * 1; v = here > id ? 0.55 : 0.08; if (q === 0) v = 1; } else if (build) v = (id + Math.floor(beat)) % 2 ? 0.9 : 0.25; else v = still ? 0.7 : (id + Math.floor(beat)) % 3 === 0 ? 1 : 0.38; void n; return lerp(v, r, p); };
    // once in a while: fireworks like snow crystals, and the sleigh
    if (!still && p < 0.9) {
      const bars = this.map.bursts || []; for (const [i, b] of bars.entries()) { const u = (t - b[0]) / 2.6; if (u > 0 && u < 1) for (const [j, q] of (b[1] ? [[-0.62, -250, 170], [0.62, -300, 190], [0.30, -120, 110]] : [[i % 2 ? 0.66 : -0.66, -240, 190]]).entries()) { const v = u - j * 0.09; if (v > 0) S.bursts.push({ x: q[0], y: q[1], r: q[2], u: v, c: [C.pink, C.ice, C.gold][(i + j) % 3], rot: 0.26 * (i + j) }); } }
      for (const [a, d, dir, back, y0, k] of this.map.sleighs || []) if (t > a && t < a + d) S.sleigh = { u: (t - a) / d, dir, back, y: y0, k };
    }
    void wideness; return S;
  }
}
function finish(map) { // what the page's own map adds to the song's: the dark beat before each chorus, the fireworks, the sleigh
  const B = 60 / map.bpm, bar = 4 * B, of = k => map.sections.find(s => s[0] === k); map.gap = B; map.bursts = []; map.sleighs = [];
  const c = of('chorus'), f = of('final'), r = of('ride'); if (c) map.bursts.push([c[1], 1], [c[1] + 8 * bar, 1]); if (f) for (let i = 0; i < 16; i += 4) map.bursts.push([f[1] + i * bar, i % 8 === 0 ? 1 : 0]);
  if (r) map.sleighs.push([r[1] + 1.2, 10, 1, true, 70, 0.62], [r[1] + 11.5, 11, -1, false, 110, 1.0]); if (f) map.sleighs.push([f[1] + 9, 13, 1, true, -110, 0.6]); return map;
}

// ---------- the spectrum for the ring: 32 bands from 70 Hz to 12 kHz, from an analyser's decibels
const BANDS = 32, bandEdge = i => 70 * Math.pow(12000 / 70, i / BANDS);
function bandsOf(db, rate, out) { // db: one value a bin (fftSize / 2 of them); out: the bands so far, eased towards the new ones
  const hzBin = rate / 2 / db.length; for (let i = 0; i < BANDS; i++) { const a = bandEdge(i) / hzBin, b = Math.max(a + 0.5, bandEdge(i + 1) / hzBin); let m = -160; for (let j = Math.floor(a); j <= Math.min(db.length - 1, Math.ceil(b)); j++) if (db[j] > m) m = db[j];
    const v = clamp((m + 74 + i * 0.75) / 58) ** 1.7; out[i] += (v - out[i]) * (v > out[i] ? 0.55 : 0.16); } return out;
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
