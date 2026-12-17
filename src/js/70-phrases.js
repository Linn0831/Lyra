// ---------- phrases and sections (the groundwork, part 1): the song cut into sections (intro, build, drop, break, main, outro)
// and phrases (4 or 8 bars). Found from the analysis with a confidence per boundary, then corrected by hand (the phrase strip, M),
// by an AI through the MCP server (lyra_phrases, lyra_phrase_edit) or from a DAW's markers (a cue-midi file). All of it is one
// phrase file per song (format lyra-phrases), kept in the browser and exported as JSON. A new detection only replaces what it
// found itself: boundaries set by hand, by MCP or from cue markers stay, and a deleted one stays deleted ----------
const PHR_ROLES = ['intro', 'build', 'drop', 'break', 'main', 'outro'], PHR_SRC = ['manual', 'mcp', 'cue'];
const barStart = (k, map = song.map) => qTime(map.first + k * meter().qBar, map) + opt.offset / 1000; // the time bar k starts
const barOfT = (tt, map = song.map) => (beatPos(tt - opt.offset / 1000, map) - map.first) / meter().qBar; // fractional bar at time tt
function phrBarTimes(s) { // bar 0 = the first downbeat; the bars that start in the song (the last one at least half a bar long)
  const k0 = Math.max(0, Math.ceil(barOfT(0, s.map) - 1e-6)), T = [];
  for (let k = k0; ; k++) { const a = barStart(k, s.map), b = barStart(k + 1, s.map); if (a > s.dur - 0.5 * (b - a)) break; T.push(a); if (T.length > 4000) break; }
  if (T.length) T.push(Math.min(s.dur, barStart(k0 + T.length, s.map)));
  return { k0, T }; // bar k0 + i runs from T[i] to T[i + 1]
}
// one vector per bar: its level, bass and mids (dB against the song's 95th percentile), its kicks and hits, and its spectrum in
// 8 groups; each dimension scaled to the song's spread, so a change counts the same whatever the mix
function phrVectors(s, B) {
  const f = s.f, n = B.T.length - 1, nf = s.bands.length / (2 * NBAND), dims = [], W = [1, 0.8, 0.8, 1, 0.7, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45];
  const mean = (a, t0, t1) => { const i0 = Math.max(0, Math.round(t0 / HOP)), i1 = Math.max(i0 + 1, Math.min(a.length, Math.round(t1 / HOP))); let v = 0; for (let i = i0; i < i1; i++) v += a[i]; return v / (i1 - i0); };
  const evSum = (ev, t0, t1) => { let v = 0; for (let i = lowerBound(ev, t0); i < ev.length && ev[i].t < t1; i++) v += ev[i].s; return v; };
  for (let i = 0; i < n; i++) {
    const t0 = B.T[i], t1 = B.T[i + 1], len = Math.max(0.1, t1 - t0), v = [mean(f.enR, t0, t1), mean(f.lowR, t0, t1), mean(f.midR, t0, t1), evSum(s.kicks, t0, t1) / len, evSum(s.hits, t0, t1) / len];
    const j0 = Math.max(0, Math.floor(t0 * BRATE)), j1 = Math.max(j0 + 1, Math.min(nf, Math.ceil(t1 * BRATE)));
    for (let g = 0; g < 8; g++) { let a = 0; for (let j = j0; j < j1; j++) for (let b = g * 8; b < g * 8 + 8; b++) a += s.bands[j * 2 * NBAND + b] + s.bands[j * 2 * NBAND + NBAND + b]; v.push(Math.log10(1e-3 + a / (16 * (j1 - j0)))); }
    dims.push(v);
  }
  const floor = [1.5, 1.5, 1.5, 0.4, 0.4, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05], D = W.length;
  for (let d = 0; d < D; d++) { let m = 0, q = 0; for (const v of dims) m += v[d]; m /= n || 1; for (const v of dims) q += (v[d] - m) ** 2;
    const sd = Math.max(floor[d], Math.sqrt(q / (n || 1))); for (const v of dims) v[d] = W[d] * (v[d] - m) / sd; }
  return dims;
}
const vdist = (a, b) => { let q = 0; for (let d = 0; d < a.length; d++) q += (a[d] - b[d]) ** 2; return Math.sqrt(q / a.length); };
const vmean = (V, i0, i1) => { const m = new Float64Array(V[0].length); for (let i = i0; i < i1; i++) for (let d = 0; d < m.length; d++) m[d] += V[i][d] / (i1 - i0); return m; };
const median = a => { const s = Float64Array.from(a).sort(); return s.length ? s[s.length >> 1] : 0; };
// the detection: how much the music changes at each bar line (novelty: the 4 bars before against the 4 after, and the bar before
// against the bar after), the phrase length (4 or 8 bars) and phase whose bar lines change most, and the section boundaries
// (clear peaks of novelty, at least 4 bars apart, nudged onto the phrase grid when one is near). A pure function of the song,
// its beat map, the meter and the offset
function phrDetect(s, P0 = null) {
  const B = phrBarTimes(s), n = B.T.length - 1, nov = new Float64Array(Math.max(0, n));
  if (n < 4) return { B, nov, P: P0 || 8, phase: 0, sections: [], z: nov };
  const V = phrVectors(s, B);
  for (let k = 1; k < n; k++) { const w = Math.min(4, k, n - k), win = vdist(vmean(V, k - w, k), vmean(V, k, k + w)); nov[k] = 0.65 * win * (0.6 + 0.1 * w) + 0.35 * vdist(V[k - 1], V[k]); }
  const ks = Array.from({ length: n - 1 }, (_, i) => i + 1), med = median(ks.map(k => nov[k])), mad = Math.max(0.05, 1.4826 * median(ks.map(k => Math.abs(nov[k] - med))));
  const z = Float64Array.from(nov, v => (v - med) / mad); z[0] = 0;
  const best = P => { let r = { P, phase: 0, score: -1e9 }; for (let ph = 0; ph < P; ph++) { let a = 0, c = 0; for (let k = 1; k < n; k++) if ((k - ph) % P === 0) { a += z[k]; c++; } if (c && a / c > r.score) r = { P, phase: ph, score: a / c }; } return r; };
  const b4 = best(4), b8 = best(8), g = P0 ? best(P0) : b8.score >= 0.9 * b4.score ? b8 : b4, onGrid = k => (k - g.phase) % g.P === 0;
  const cand = [];
  for (let k = 1; k < n; k++) {
    if (z[k] < 1) continue;
    let peak = true; for (let j = Math.max(1, k - 2); j <= Math.min(n - 1, k + 2); j++) if (j !== k && nov[j] > nov[k]) peak = false;
    if (!peak) continue;
    let lo = Infinity, hi = Infinity; for (let j = Math.max(1, k - 4); j < k; j++) lo = Math.min(lo, nov[j]); for (let j = k + 1; j <= Math.min(n - 1, k + 4); j++) hi = Math.min(hi, nov[j]);
    const prom = (nov[k] - Math.max(lo === Infinity ? 0 : lo, hi === Infinity ? 0 : hi)) / nov[k]; // how far it stands above the bars around it
    if (prom < 0.4) continue;
    let kk = k; // nudged onto the 4-bar grid of the phrase phase when that bar line changes nearly as much
    if ((k - g.phase) % 4) for (const j of [k - 1, k + 1]) if (j > 0 && j < n && (j - g.phase) % 4 === 0 && nov[j] >= 0.7 * nov[k]) kk = j;
    cand.push({ k: kk, z: z[k], prom });
  }
  cand.sort((a, b) => b.z - a.z);
  const sections = [];
  for (const c of cand) if (sections.every(o => Math.abs(o.k - c.k) >= 4)) sections.push(c);
  sections.sort((a, b) => a.k - b.k);
  return { B, nov, z, P: g.P, phase: g.phase, grid: g.score, sections: sections.map(c => ({ k: c.k, t: B.T[c.k], conf: Math.min(0.99, Math.max(0.05, 0.2 + 0.5 * c.prom + 0.1 * Math.min(2, c.z - 1) + (onGrid(c.k) ? 0.08 : 0))) })) };
}
const r3 = x => Math.round(x * 1000) / 1000, r2 = x => Math.round(x * 100) / 100;
// the edits kept per song: the boundaries set by hand, by MCP or from cue markers, the deleted ones, the downbeat and phrase length if set
const phrBlank = () => ({ format: 'lyra-phrases', version: 1, boundaries: [], removed: [], downbeat: null, phrase_bars: null, n: 0 });
const phrKey = s => `phr:${s.name}|${s.size}`;
function phrEd(s) { if (!s.phrEd) s.phrEd = phrBlank(); return s.phrEd; }
function phrAuto(s) { // the detection, redone when the map, the meter, the offset or the phrase length change
  const e = phrEd(s), key = [s.map.first, s.map.bpm, meter().key, opt.offset, e.phrase_bars].join('|');
  if (!s.phrAutoC || s.phrAutoC.key !== key) s.phrAutoC = { key, d: phrDetect(s, e.phrase_bars) };
  return s.phrAutoC.d;
}
function phrTol(s, tt) { const k = barOfT(tt, s.map); return Math.max(0.15, 0.45 * (barStart(Math.floor(k) + 1, s.map) - barStart(Math.floor(k), s.map))); }
// the merged view: the song's start, the kept boundaries, the detected sections no kept or deleted one sits near, then phrases every
// P bars from each section start (or kept phrase boundary) up to the next; roles and labels filled in where none was set
function phrView(s = song) {
  if (!s) return null;
  const e = phrEd(s), A = phrAuto(s), P = e.phrase_bars || A.P, near = (L, tt) => L.some(o => Math.abs(o.t - tt) < phrTol(s, tt));
  const kept = e.boundaries.filter(b => b.t > 0.05 && b.t < s.dur);
  const out = [{ id: 'start', t: 0, kind: 'section', role: null, label: '', confidence: 1, source: 'auto' }];
  const startEd = e.boundaries.find(b => b.t <= 0.05); if (startEd) Object.assign(out[0], { role: startEd.role || null, label: startEd.label || '', source: startEd.source });
  for (const b of kept) out.push({ ...b, confidence: 1 });
  for (const c of A.sections) if (c.t > 0.05 && !near(kept, c.t) && !near(e.removed, c.t)) out.push({ id: `a${A.B.k0 + c.k}`, t: c.t, kind: 'section', role: null, label: '', confidence: r2(c.conf), source: 'auto' });
  out.sort((a, b) => a.t - b.t);
  const gen = [];
  for (let i = 0; i < out.length; i++) {
    const a = Math.round(barOfT(out[i].t, s.map)), end = i + 1 < out.length ? barOfT(out[i + 1].t, s.map) : barOfT(s.dur, s.map) + 0.5;
    for (let k = a + P; k <= end - 2; k += P) {
      const tt = barStart(k, s.map); if (tt >= s.dur || near(e.removed, tt) || near(out, tt)) continue;
      const zi = k - A.B.k0, zz = zi > 0 && zi < A.z.length ? A.z[zi] : 0;
      gen.push({ id: `p${k}`, t: tt, kind: 'phrase', role: null, label: '', confidence: r2(Math.min(0.9, Math.max(0.15, 0.45 + 0.07 * zz))), source: 'auto' });
    }
  }
  const all = out.concat(gen).sort((a, b) => a.t - b.t).map(b => ({ ...b, t: r3(b.t), bar: r2(barOfT(b.t, s.map)) }));
  // sections and their roles: drop = near the loudest level with most of the kicks; first / last = intro / outro unless a drop;
  // a section that rises into a drop = build; quiet or kickless = break; before a drop = build; else main
  const secs = [], phrases = [];
  for (let i = 0; i < all.length; i++) { const b = all[i], end = i + 1 < all.length ? all[i + 1].t : r3(s.dur);
    if (b.kind === 'section' || !secs.length) secs.push({ index: secs.length, id: b.id, t: b.t, end, role: b.role, label: b.label, confidence: b.confidence, source: b.source, phrases: 0 });
    else secs[secs.length - 1].end = end;
    phrases.push({ index: phrases.length, id: b.id, t: b.t, end, section: secs.length - 1 }); secs[secs.length - 1].phrases++; }
  for (const c of secs) c.end = c === secs[secs.length - 1] ? r3(s.dur) : secs[c.index + 1].t;
  const lvl = (a, t0, t1) => { const i0 = Math.min(a.length - 1, Math.round(t0 / HOP)), i1 = Math.max(i0 + 1, Math.min(a.length, Math.round(t1 / HOP))); let v = 0; for (let i = i0; i < i1; i++) v += a[i]; return v / (i1 - i0); };
  const st = secs.map(c => ({ E: lvl(s.f.enR, c.t, c.end), L: lvl(s.f.lowR, c.t, c.end), rise: lvl(s.f.enR, (c.t + c.end) / 2, c.end) - lvl(s.f.enR, c.t, (c.t + c.end) / 2) }));
  const long = i => secs[i].end - secs[i].t > 2, Em = Math.max(...st.map((x, i) => long(i) ? x.E : -99)), Lm = Math.max(...st.map((x, i) => long(i) ? x.L : -99)), last = secs.length - 1;
  const isDrop = i => st[i].E >= Em - 2.5 && st[i].L >= Lm - 4; // (level and bass in dB against the song's own 95th percentile)
  secs.forEach((c, i) => { c.auto_role = isDrop(i) ? 'drop' : i === 0 ? 'intro' : i === last ? 'outro' : i < last && isDrop(i + 1) && st[i].rise > 1.5 ? 'build'
    : st[i].E <= Em - 6 || st[i].L <= Lm - 10 ? 'break' : i < last && isDrop(i + 1) ? 'build' : 'main'; c.role = c.role || c.auto_role; });
  const count = {}, seen = {}; for (const c of secs) count[c.role] = (count[c.role] || 0) + 1;
  for (const c of secs) { seen[c.role] = (seen[c.role] || 0) + 1; if (!c.label) c.label = c.role[0].toUpperCase() + c.role.slice(1) + (count[c.role] > 1 ? ` ${seen[c.role]}` : ''); }
  const m = meter(), bd = barStart(1, s.map) - barStart(0, s.map);
  return { format: 'lyra-phrases', version: 1, song: { name: s.name || '', size: s.size || 0, duration: r3(s.dur) },
    bpm: r2(s.map.bpm), meter: m.label, bar_seconds: r3(bd), offset_ms: opt.offset,
    downbeat: { t: r3(barStart(0, s.map)), source: e.downbeat ? e.downbeat.source : 'auto' }, phrase_bars: P, phrase_bars_source: e.phrase_bars ? 'set' : 'auto',
    boundaries: all.map(b => ({ id: b.id, t: b.t, pos: barBeatOf(b.t, s), bar: b.bar, kind: b.kind, role: b.role || null, label: b.label || '', confidence: b.confidence, source: b.source })),
    sections: secs.map(c => ({ index: c.index, id: c.id, t: c.t, pos: barBeatOf(c.t, s), end: c.end, bars: r2(barOfT(c.end, s.map) - barOfT(c.t, s.map)), role: c.role, auto_role: c.auto_role, label: c.label, confidence: c.confidence, source: c.source, phrases: c.phrases })),
    phrases, removed: e.removed.map(o => ({ t: o.t, source: o.source })) };
}
// where song time tt sits: the section and phrase, their phases (0..1), the bar within the phrase. The scenes, the timeline and the
// camera read it each frame, so the view is kept until the edits or the map change
let PHV = null;
function phrNow(tt, s = song) {
  if (!s) return null;
  const key = s.phrAutoC && s.phrEd ? s.phrAutoC.key + '#' + s.phrEd.n : '';
  if (!PHV || PHV.s !== s || PHV.key !== key || !key) { const v = phrView(s); PHV = { s, key: s.phrAutoC.key + '#' + s.phrEd.n, v }; }
  const v = PHV.v, ph = v.phrases; let i = ph.length - 1; while (i > 0 && ph[i].t > tt) i--;
  const p = ph[i], c = v.sections[p.section], bar = barOfT(tt, s.map), pb = bar - barOfT(p.t, s.map);
  return { section: c.index, role: c.role, label: c.label, sectionPhase: Math.min(1, Math.max(0, (tt - c.t) / Math.max(1e-3, c.end - c.t))),
    phrase: p.index, phraseInSection: p.index - v.phrases.findIndex(x => x.section === c.index), phrasePhase: Math.min(1, Math.max(0, (tt - p.t) / Math.max(1e-3, p.end - p.t))),
    barInPhrase: Math.floor(pb), bar: Math.floor(bar), view: v };
}
function phrChanged(s) { const e = phrEd(s); e.n++; PHV = null; phrSave(s); if (typeof phStripDirty !== 'undefined') phStripDirty = true; }
function phrSave(s) { if (!WE && s && s.name) DB.set(phrKey(s), { ...s.phrEd, song: { name: s.name, size: s.size, duration: r3(s.dur) } }).catch(() => {}); }
async function phrLoad(s) { // the song's kept edits (from an earlier visit), then its downbeat
  if (WE || !s || !s.name) return;
  const o = await DB.get(phrKey(s)).catch(() => null);
  if (o && o.format === 'lyra-phrases' && Array.isArray(o.boundaries) && song === s) { s.phrEd = { ...phrBlank(), ...o }; PHV = null; if (s.phrEd.downbeat) phrDownbeat(s); }
}
function phrDownbeat(s) { // a downbeat set by hand / MCP moves the bar lines so that a bar starts on the beat nearest to it
  const e = s.phrEd; if (!e || !e.downbeat) return;
  const m = meter(), dq = Number.isInteger(m.qBar) ? 1 : 0.5, qp = Math.round(beatPos(e.downbeat.t - opt.offset / 1000, s.map) / dq) * dq;
  s.map.first = ((qp % m.qBar) + m.qBar) % m.qBar;
}
// an edit, from the phrase strip ('manual'), the bridge / MCP ('mcp') or a cue import ('cue'). A boundary is named by id or by
// time (at: the nearest one within a bar). Times snap to the nearest bar line unless snap is 'beat' or 'none'
class PhrError extends Error {}
function phrFind(s, v, o) {
  if (o.id !== undefined) { const b = v.boundaries.find(x => x.id === o.id); if (!b) throw new PhrError(`no boundary with id ${o.id}`); return b; }
  if (o.at === undefined) throw new PhrError('name the boundary by id or at (a time)'); o = { ...o, at: songTime(o.at, s) };
  let b = null; for (const x of v.boundaries) if (!b || Math.abs(x.t - o.at) < Math.abs(b.t - o.at)) b = x;
  if (!b || Math.abs(b.t - o.at) > 2 * phrTol(s, o.at)) throw new PhrError(`no boundary near ${o.at} s`);
  return b;
}
// a time on the song: seconds (12.5), minutes:seconds ("1:05.5"), or a place on the beat clock, as a DAW writes it: "17.1.1" =
// bar 17, beat 1, sixteenth 1 (bar 1 = the bar of the first downbeat, beats in the meter's unit), or { bar: 17, beat: 2.5 }
function songTime(x, s = song) {
  if (typeof x === 'number') return x;
  let B, b = 1; const mt = meter();
  if (x && typeof x === 'object') { B = +x.bar; b = x.beat === undefined ? 1 : +x.beat; }
  else { const str = String(x).trim(), d3 = /^(-?\d+)\.(\d+)\.(\d+(?:\.\d+)?)$/.exec(str);
    if (d3) { B = +d3[1]; b = +d3[2] + (+d3[3] - 1) / (16 / mt.d); }
    else { const p = str.split(':').map(Number); if (!str || p.length > 3 || p.some(v => !Number.isFinite(v))) throw new PhrError(`a time is seconds (75.5), minutes:seconds (1:15.5) or bar.beat.sixteenth (17.1.1), not ${JSON.stringify(x)}`); return p.reduce((a, v) => a * 60 + v, 0); } }
  if (!Number.isFinite(B) || !Number.isFinite(b)) throw new PhrError(`bar and beat are numbers (got ${JSON.stringify(x)})`);
  return qTime(s.map.first + (B - 1) * mt.qBar + (b - 1) * 4 / mt.d, s.map) + opt.offset / 1000;
}
function barBeatOf(tt, s = song) { // seconds -> "bar.beat.sixteenth" (1-based, as above)
  const mt = meter(), qp = beatPos(tt - opt.offset / 1000, s.map) - s.map.first + 0.02, bar = Math.floor(qp / mt.qBar), bf = (qp - bar * mt.qBar) / (4 / mt.d), bt = Math.floor(bf);
  return `${bar + 1}.${bt + 1}.${Math.floor((bf - bt) * 16 / mt.d) + 1}`;
}
// a time put on the beat clock's grid: 'bar', 'beat' (the meter's beat), 'step' (a sixteenth) or 'none'
const PHR_SNAPS = ['bar', 'beat', 'step', 'none'];
const phrUnit = u => u === 'bar' ? meter().qBar : u === 'step' ? 0.25 : 4 / meter().d; // (in quarters)
function phrSnapT(s, tt, snap) {
  if (snap === 'bar') return barStart(Math.round(barOfT(tt, s.map)), s.map);
  if (snap !== 'beat' && snap !== 'step') return tt;
  const u = phrUnit(snap), f = s.map.first, off = opt.offset / 1000;
  return qTime(f + Math.round((beatPos(tt - off, s.map) - f) / u) * u, s.map) + off;
}
function phrStepT(s, tt, dir, unit, keep = false) { // one grid line on from tt (dir 1) or back (dir -1); unit 'none' moves 10 ms;
  if (!PHR_SNAPS.includes(unit) || unit === 'none') return r3(tt + dir * 0.01); // keep: one unit on from where it is, off the grid or not
  const u = phrUnit(unit), f = s.map.first, off = opt.offset / 1000, tol = 0.002 / (u * 60 / (s.map.bpm || 120));
  const x = (beatPos(tt - off, s.map) - f) / u, n = keep ? x + dir : Math.abs(x - Math.round(x)) < tol ? Math.round(x) + dir : dir > 0 ? Math.ceil(x) : Math.floor(x);
  return r3(qTime(f + n * u, s.map) + off);
}
function phrTime(s, o) {
  let tt = o.bar !== undefined ? barStart(+o.bar, s.map) : songTime(o.t, s);
  if (!Number.isFinite(tt)) throw new PhrError('give t (seconds) or bar');
  const snap = o.snap || 'bar'; if (!PHR_SNAPS.includes(snap)) throw new PhrError(`snap is one of ${PHR_SNAPS.join(', ')}`);
  tt = phrSnapT(s, tt, snap);
  if (tt <= 0.05 || tt >= s.dur) throw new PhrError(`${r3(tt)} s is outside the song (0 to ${r3(s.dur)} s)`);
  return r3(tt);
}
function phrApply(s, ops, source = 'mcp') {
  if (!s) throw new PhrError('no song is loaded');
  const e = phrEd(s); ops = Array.isArray(ops) ? ops : [ops];
  const keep = (b, ch) => { // an auto boundary that is edited becomes a kept one (a deleted mark where it was, if it moved)
    let k = e.boundaries.find(x => x.id === b.id);
    if (!k) { k = { id: b.id === 'start' ? 'start' : `m${++e.n}`, t: b.t, kind: b.kind, role: b.role, label: b.source === 'auto' ? '' : b.label, source }; e.boundaries.push(k); }
    Object.assign(k, ch, { source }); if (k.role && !PHR_ROLES.includes(k.role)) throw new PhrError(`role is one of ${PHR_ROLES.join(', ')}`);
    return k; };
  const unmark = tt => { e.removed = e.removed.filter(o => Math.abs(o.t - tt) >= phrTol(s, tt)); };
  for (const o of ops) {
    const v = phrView(s);
    switch (o.op) {
      case 'add': { const tt = phrTime(s, o), kind = o.kind === 'section' ? 'section' : 'phrase';
        if (o.role && !PHR_ROLES.includes(o.role)) throw new PhrError(`role is one of ${PHR_ROLES.join(', ')}`);
        unmark(tt); e.boundaries = e.boundaries.filter(x => Math.abs(x.t - tt) >= phrTol(s, tt));
        e.boundaries.push({ id: `m${++e.n}`, t: tt, kind, role: o.role || null, label: o.label || '', source }); break; }
      case 'move': { const b = phrFind(s, v, o); if (b.id === 'start') throw new PhrError('the song start does not move');
        const tt = phrTime(s, o), old = b.t; if (b.source === 'auto') e.removed.push({ t: old, source }); unmark(tt);
        keep(b, { t: tt }); break; }
      case 'delete': { const b = phrFind(s, v, o); if (b.id === 'start') throw new PhrError('the song start stays');
        e.boundaries = e.boundaries.filter(x => x.id !== b.id); e.removed.push({ t: b.t, source }); break; }
      case 'set': { const b = phrFind(s, v, o), ch = {};
        if (o.kind !== undefined) { if (b.id === 'start') throw new PhrError('the song start is always a section'); ch.kind = o.kind === 'section' ? 'section' : 'phrase'; }
        if (o.role !== undefined) ch.role = o.role || null; if (o.label !== undefined) ch.label = String(o.label).slice(0, 60);
        keep(b, ch); break; }
      case 'downbeat': if (o.t === null || o.t === 'auto') { e.downbeat = null; remap(s); } else { const tt = songTime(o.t, s); if (!(tt >= 0 && tt < s.dur)) throw new PhrError('downbeat t is a time in the song'); e.downbeat = { t: r3(tt), source }; phrDownbeat(s); } break;
      case 'phrase_bars': if (o.bars === null || o.bars === 'auto') e.phrase_bars = null; else { if (![2, 4, 8, 16].includes(+o.bars)) throw new PhrError('phrase_bars is 2, 4, 8 or 16 (or auto)'); e.phrase_bars = +o.bars; } break;
      case 'reset': Object.assign(e, phrBlank(), { n: e.n }); remap(s); break;
      case 'redetect': s.phrAutoC = null; break;
      default: throw new PhrError(`op is one of add, move, delete, set, downbeat, phrase_bars, reset, redetect (got ${o.op})`);
    }
  }
  phrChanged(s);
  return phrView(s);
}
// the boundaries as text, one a line, tab-separated: bar.beat.sixteenth, m:ss.mmm, kind, role, name. A person copies it into a
// spreadsheet or a note, changes it and pastes it back; phrTextApply makes the song's phrases match it (a line with an unchanged
// detected boundary leaves it as detected). Reading back: the time is the column with a colon (else the bar position or seconds);
// kind and role in any language the player speaks, or as the keys (section / phrase, intro ... outro); '-' or nothing = as detected
const fmtClock = tt => { const ms = Math.round(Math.max(0, tt) * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sx = (ms % 60000 / 1000).toFixed(3).padStart(6, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sx}` : `${m}:${sx}`; };
const phrCell = x => String(x == null ? '' : x).replace(/[\t\r\n]+/g, ' ').trim();
function phrText(s = song) {
  const v = phrView(s), sec = new Map(v.sections.map(c => [c.id, c]));
  return [`# ${tr('ph_cols')}`].concat(v.boundaries.map(b => { const c = b.kind === 'section' ? sec.get(b.id) : null;
    return [b.pos, fmtClock(b.t), tr(b.kind === 'section' ? 'ph_section' : 'ph_phrase'), c ? tr('ph_r_' + c.role) : '-', phrCell(c ? c.label : b.label)].join('\t'); })).join('\n') + '\n';
}
function phrWord(w, what) { // a kind or role word in any language -> its key (null: none given; undefined: not a known word)
  w = String(w || '').trim().toLowerCase(); if (!w || w === '-') return null;
  const keys = what === 'kind' ? [['section', 'ph_section'], ['phrase', 'ph_phrase']] : PHR_ROLES.map(r => [r, 'ph_r_' + r]);
  for (const [k, id] of keys) if (w === k || Object.values(I18N).some(L => L[id] && L[id].toLowerCase() === w)) return k;
  return undefined;
}
function phrTextRows(s, text) {
  const rows = [], isT = x => { try { return x !== undefined && x !== '' && Number.isFinite(songTime(x, s)); } catch (_) { return false; } };
  String(text).split(/\r?\n/).forEach((line, i) => {
    const L = line.trim(), at = `line ${i + 1}`; if (!L || L[0] === '#') return;
    let c = (line.includes('\t') ? line.split('\t') : L.split(/\s+/)).map(x => x.trim());
    let j = [0, 1].find(k => c[k] && c[k].includes(':')); if (j === undefined) j = isT(c[0]) ? 0 : -1;
    if (j < 0) throw new PhrError(`${at}: no time (m:ss.mmm, seconds or bar.beat.sixteenth) in "${L.slice(0, 40)}"`);
    let tt; try { tt = songTime(c[j], s); } catch (err) { throw new PhrError(`${at}: ${err.message}`); }
    const rest = c.slice(j === 0 && isT(c[1]) && phrWord(c[1], 'kind') === undefined ? 2 : j + 1);
    let kind = phrWord(rest[0], 'kind'), role = phrWord(rest[1], 'role');
    if (kind === undefined) throw new PhrError(`${at}: kind is ${tr('ph_section')} / ${tr('ph_phrase')} (or section / phrase), not "${rest[0]}"`);
    if (role === undefined) throw new PhrError(`${at}: role is one of ${PHR_ROLES.map(r => tr('ph_r_' + r)).join(' / ')} (or ${PHR_ROLES.join(' / ')}), not "${rest[1]}"`);
    if (!(tt > -0.0005 && tt < s.dur)) throw new PhrError(`${at}: ${r3(tt)} s is outside the song (0 to ${r3(s.dur)} s)`);
    rows.push({ t: r3(Math.max(0, tt)), kind: kind || (role ? 'section' : 'phrase'), role, label: phrCell(rest.slice(2).join(' ')).slice(0, 60), at });
  });
  rows.sort((a, b) => a.t - b.t);
  for (let i = 1; i < rows.length; i++) if (rows[i].t > 0.05 && rows[i].t - rows[i - 1].t < phrTol(s, rows[i].t))
    throw new PhrError(`${rows[i - 1].at} and ${rows[i].at} are closer than ${r2(phrTol(s, rows[i].t))} s; keep one`);
  return rows;
}
function phrTextApply(s, text, source = 'manual') {
  if (!s) throw new PhrError('no song is loaded');
  const rows = phrTextRows(s, text); let changes = 0;
  const run = o => { try { phrApply(s, o, source); changes++; return true; } catch (err) { if (/no boundary/.test(err.message)) return false; throw err; } };
  for (let pass = 0; pass < 4; pass++) { // (moving or removing a section moves the detected phrase lines after it: look again)
    const v = phrView(s), sec = new Map(v.sections.map(c => [c.id, c])), free = v.boundaries.slice(), plan = []; let n = 0;
    for (const r of rows) { let best = null;
      if (r.t <= 0.05) best = { b: free.find(b => b.id === 'start') };
      else for (const b of free) { const d = Math.abs(b.t - r.t); if (b.id !== 'start' && d < phrTol(s, r.t) && (!best || d < best.d)) best = { d, b }; }
      if (best && best.b) free.splice(free.indexOf(best.b), 1); plan.push({ r, b: best && best.b }); }
    for (const { r, b } of plan) { if (!b) continue;
      const c = sec.get(b.id), ch = {}, sect = r.kind === 'section';
      if (b.id !== 'start' && r.kind !== b.kind) ch.kind = r.kind;
      if (sect && (r.role ? r.role !== (c ? c.role : null) : !!b.role)) ch.role = r.role;
      if (sect || r.kind === b.kind) { const shown = c ? c.label : b.label; if (r.label ? r.label !== shown : !!b.label) ch.label = r.label; }
      if (Object.keys(ch).length && run({ op: 'set', id: b.id, ...ch })) n++;
      if (b.id !== 'start' && Math.abs(r.t - b.t) > 0.0015) { const now = phrView(s).boundaries.find(x => Math.abs(x.t - b.t) < 0.002);
        if (now && run({ op: 'move', id: now.id, t: r.t, snap: 'none' })) n++; } }
    for (const b of free) if (b.id !== 'start' && run({ op: 'delete', id: b.id })) n++;
    for (const { r, b } of plan) if (!b && r.t > 0.05) { run({ op: 'add', t: r.t, kind: r.kind, role: r.role || undefined, label: r.label, snap: 'none' }); n++; }
    if (!n) break;
  }
  return { view: phrView(s), changes };
}
// a phrase file or a cue-midi script (a .mid / .json from the DAW) -> kept boundaries. A phrase file brings its kept boundaries,
// deleted marks, downbeat and phrase length (its detected ones are found again here); cue markers become sections from 'cue'
function phrImport(s, data, name = '') {
  if (!s) throw new PhrError('no song is loaded');
  const e = phrEd(s); let o = data, added = 0;
  if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
    const b = new Uint8Array(data.buffer || data, data.byteOffset || 0, data.byteLength);
    if (b[0] === 0x4D && b[1] === 0x54 && b[2] === 0x68 && b[3] === 0x64) o = null; else o = JSON.parse(new TextDecoder().decode(b).replace(/^﻿/, ''));
    if (!o) { const cm = CueMidi.parse(b); return phrCue(s, cm); }
  } else if (typeof data === 'string') o = JSON.parse(data.replace(/^﻿/, ''));
  if (o && o.protocol === 'cue-midi') return phrCue(s, CueMidi.fromJSON(o));
  if (!o || o.format !== 'lyra-phrases') throw new PhrError('not a phrase file (format lyra-phrases) or a cue-midi script');
  const st = (o.boundaries || []).find(b => b.t <= 0.05 && b.source && b.source !== 'auto');
  if (st) { e.boundaries = e.boundaries.filter(x => x.id !== 'start'); e.boundaries.push({ id: 'start', t: 0, kind: 'section', role: PHR_ROLES.includes(st.role) ? st.role : null, label: String(st.label || '').slice(0, 60), source: PHR_SRC.includes(st.source) ? st.source : 'manual' }); added++; }
  for (const b of o.boundaries || []) if (b.source && b.source !== 'auto' && b.t > 0.05 && b.t < s.dur) {
    e.boundaries = e.boundaries.filter(x => Math.abs(x.t - b.t) >= phrTol(s, b.t));
    e.boundaries.push({ id: `m${++e.n}`, t: r3(+b.t), kind: b.kind === 'section' ? 'section' : 'phrase', role: PHR_ROLES.includes(b.role) ? b.role : null, label: String(b.label || '').slice(0, 60), source: PHR_SRC.includes(b.source) ? b.source : 'manual' }); added++; }
  for (const r of o.removed || []) if (r.t > 0) e.removed.push({ t: r3(+r.t), source: r.source || 'manual' });
  if (o.downbeat && o.downbeat.source && o.downbeat.source !== 'auto') { e.downbeat = { t: r3(+o.downbeat.t), source: o.downbeat.source }; phrDownbeat(s); }
  if (o.phrase_bars_source === 'set' && [2, 4, 8, 16].includes(+o.phrase_bars)) e.phrase_bars = +o.phrase_bars;
  phrChanged(s); return { added, view: phrView(s) };
}
function phrCue(s, cm) { // cue-midi sections (INTRO / BUILD / DROP / BREAK / OUTRO, or any other name) -> section boundaries from 'cue'
  if (!cm || !cm.ok && !(cm.sections || []).length) throw new PhrError('the cue-midi script has no usable sections' + (cm && cm.warnings && cm.warnings.length ? `: ${cm.warnings.map(w => w.code).join(', ')}` : ''));
  const e = phrEd(s), role = n => ({ INTRO: 'intro', BUILD: 'build', DROP: 'drop', BREAK: 'break', OUTRO: 'outro' })[n] || 'main'; let added = 0;
  for (const c of cm.sections) {
    const label = c.name[0] + c.name.slice(1).toLowerCase() + (c.index ? ` ${c.index}` : '');
    if (c.t <= 0.05) { const k = e.boundaries.find(x => x.id === 'start'); if (k) Object.assign(k, { role: role(c.name), label, source: 'cue' }); else e.boundaries.push({ id: 'start', t: 0, kind: 'section', role: role(c.name), label, source: 'cue' }); added++; continue; }
    if (c.t >= s.dur) continue;
    e.boundaries = e.boundaries.filter(x => Math.abs(x.t - c.t) >= phrTol(s, c.t));
    e.boundaries.push({ id: `m${++e.n}`, t: r3(c.t), kind: 'section', role: role(c.name), label, source: 'cue' }); added++;
  }
  phrChanged(s); return { added, view: phrView(s) };
}
