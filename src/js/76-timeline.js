// ---------- the timeline (2026-12-16, the scene's first piece): cues that change the look at a place in the song. A cue's time is a
// place on the beat clock ("17.1.1" or { bar: 17 }: bar 1 = the bar of the first downbeat), minutes:seconds or seconds, kept as written,
// so a bar cue stays on its downbeat when the tempo or the offset is set again. A cue sets some of the look's settings (TLKEYS); the
// numbers among them can glide from the value before over ramp_bars bars, the switches and choices change at the cue. The settings the
// person set stay as they are (the panel shows them): the cues are laid over them for each frame drawn (playing, frames, video, XFD),
// and the last cue before a time holds until the next. Kept per song in the browser and in the project file (version 2); over the
// bridge: B.timeline, over MCP: lyra_timeline ----------
const TLKEYS = ['meters', 'waves', 'bar', 'loud', 'particles', 'marks', 'dcap', 'lyr', 'dhole', 'waterfall', 'ring', 'scope', 'shatter', 'travel',
  'frame', 'subjsize', 'subjy', 'subjpulse', 'lshow', 'lscale', 'lpos', 'lsize', 'disc', 'dstyle', 'subj', 'subjtint', 'fx'];
const TLMAX = 200, tlStoreKey = s => `lyra.tl:${s.name}|${s.size}`;
class TlError extends Error {}
function tlCues(s) { // the song's cues as written (from the browser's store the first time)
  if (!s) return [];
  if (!s.tl) { s.tl = []; if (!WE) try { const a = JSON.parse(localStorage.getItem(tlStoreKey(s))); if (Array.isArray(a)) s.tl = a.slice(0, TLMAX); } catch (e) { /* none, or storage off */ } }
  return s.tl;
}
function tlKeep(s) { s.tlR = null; if (!WE) try { if (s.tl.length) localStorage.setItem(tlStoreKey(s), JSON.stringify(s.tl)); else localStorage.removeItem(tlStoreKey(s)); } catch (e) { /* storage off */ } }
function tlCheck(c, s) { // a cue as given -> as kept: { at, set, ramp_bars?, label? }, with its settings made valid
  if (!c || typeof c !== 'object') throw new TlError('a cue is an object: { at, set, ramp_bars, label }');
  const at = c.at !== undefined ? c.at : c.bar !== undefined ? { bar: +c.bar, ...(c.beat !== undefined ? { beat: +c.beat } : {}) } : undefined;
  if (at === undefined) throw new TlError('a cue needs at: seconds (75.5), minutes:seconds ("1:15.5"), bar.beat.sixteenth ("17.1.1") or { bar: 17 }');
  let t; try { t = songTime(at, s); } catch (e) { throw new TlError(e.message); }
  if (!Number.isFinite(t) || t < 0 || t > s.dur) throw new TlError(`${JSON.stringify(at)} is ${Number.isFinite(t) ? r3(t) + ' s, outside the song' : 'not a time'} (0 to ${r3(s.dur)} s)`);
  if (!c.set || typeof c.set !== 'object' || !Object.keys(c.set).length) throw new TlError('a cue needs set: the settings it changes, such as { particles: 0, shatter: 1.6 }');
  const set = {};
  for (const [k, v] of Object.entries(c.set)) { if (!TLKEYS.includes(k)) throw new TlError(`${k} can't change on the timeline; these can: ${TLKEYS.join(', ')}`); set[k] = pFix(k, v); }
  const o = { at, set }, rb = c.ramp_bars === undefined ? 0 : +c.ramp_bars;
  if (!(rb >= 0 && rb <= 64)) throw new TlError('ramp_bars is 0 to 64 bars');
  if (rb) o.ramp_bars = rb;
  if (c.label !== undefined) o.label = String(c.label).slice(0, 60);
  return o;
}
function tlResolved(s) { // the cues with their times on the song as the beat map stands now, in time order
  const cues = tlCues(s), key = `${opt.meter}${opt.group}${opt.sub}${opt.bpm}${opt.offset}`;
  if (s.tlR && s.tlR.key === key && s.tlR.map === s.map && s.tlR.n === cues) return s.tlR.list;
  const list = [];
  cues.forEach((c, i) => { let t; try { t = songTime(c.at, s); } catch (e) { return; } if (!Number.isFinite(t)) return;
    const t1 = c.ramp_bars ? barStart(barOfT(t, s.map) + c.ramp_bars, s.map) : t; list.push({ i, t, t1: Math.max(t, t1), c }); });
  list.sort((a, b) => a.t - b.t || a.i - b.i);
  s.tlR = { key, map: s.map, n: cues, list };
  return list;
}
function tlAt(s, tt) { // the settings the cues hold at time tt (null: none yet)
  const list = s ? tlResolved(s) : []; if (!list.length || !(list[0].t <= tt)) return null;
  const o = {};
  for (const r of list) { if (r.t > tt) break;
    for (const [k, v] of Object.entries(r.c.set)) {
      if (r.t1 > r.t && tt < r.t1 && typeof v === 'number' && PNUM[k]) { const from = k in o ? o[k] : opt[k], u = (tt - r.t) / (r.t1 - r.t), e = u * u * (3 - 2 * u);
        o[k] = pFix(k, from + (v - from) * e); } else o[k] = v; } }
  return o;
}
function tlRender() { // render() with the cues laid over the settings for this frame
  const tt = !WE && song ? (xp ? xp.t : songOn() ? songT() : null) : null, o = tt === null ? null : tlAt(song, tt);
  if (!o) return render();
  const keep = {}; for (const k in o) { keep[k] = opt[k]; opt[k] = o[k]; }
  try { render(); } finally { Object.assign(opt, keep); }
}
function brTimeline(o = {}) { // read, set, add to, take from or clear the open song's cues; the answer lists them with their times
  if (!song) throw new Error('no song is open');
  const s = song;
  try {
    const cues = tlCues(s); let next = cues.slice();
    if (o.clear) next = [];
    if (Array.isArray(o.cues)) next = o.cues.map(c => tlCheck(c, s));
    if (Array.isArray(o.remove)) { const gone = new Set(o.remove.map(Number)); for (const i of gone) if (!(i >= 0 && i < next.length)) throw new TlError(`no cue ${i} (there are ${next.length})`); next = next.filter((_, i) => !gone.has(i)); }
    if (Array.isArray(o.add)) next = next.concat(o.add.map(c => tlCheck(c, s)));
    if (next.length > TLMAX) throw new TlError(`at most ${TLMAX} cues`);
    if (o.clear || o.cues || o.remove || o.add) { s.tl = next; tlKeep(s); }
  } catch (e) { if (e instanceof TlError) throw new Error(e.message); throw e; }
  return tlDescribe(s);
}
function tlDescribe(s) {
  return { song: s.name, cues: tlResolved(s).map(r => ({ index: r.i, at: r.c.at, t: r3(r.t), bar_beat: barBeatOf(r.t, s), set: r.c.set,
    ...(r.c.ramp_bars ? { ramp_bars: r.c.ramp_bars, ramp_end: r3(r.t1) } : {}), ...(r.c.label ? { label: r.c.label } : {}) })), keys: TLKEYS };
}
if (!WE) Object.assign(window.lyraBridge, { timeline: brTimeline });
