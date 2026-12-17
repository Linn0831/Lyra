// ---------- the text layer (2026-12-17): words on the picture at a place in the song, for titles, credits, a line between the lyrics.
// Each text: { at, text, bars (how long; or seconds), place, size, anim, style, color }. at is a place on the beat clock ("17.1.1"),
// minutes:seconds or seconds, kept as written (like the timeline's cues), so it stays on its bar when the tempo is set again. Drawn
// with the picture (after the title marks, before the lyrics and the effects), in the part of the picture an export shows (wide,
// tall or square), frame-exact in a video: the reveal and the fade are worked out from the song's time. Kept per song in the
// browser and in the project file (in timeline.texts); bridge B.texts, MCP lyra_text; by hand in the timeline window (K) ----------
const TX = {
  place: ['lower', 'center', 'upper', 'top', 'bottom', 'left', 'right'], size: { S: 44, M: 72, L: 120, XL: 190 },
  anim: ['fade', 'rise', 'type', 'scramble'], style: ['plain', 'wide', 'outline', 'glow'], color: ['fg', 'cyan', 'magenta', 'violet'],
};
const TXMAX = 200, txStoreKey = s => `lyra.tx:${s.name}|${s.size}`;
function txList(s) { // the song's texts as written (from the browser's store the first time)
  if (!s) return [];
  if (!s.tx) { s.tx = []; if (!WE) try { const a = JSON.parse(localStorage.getItem(txStoreKey(s))); if (Array.isArray(a)) s.tx = a.slice(0, TXMAX); } catch (e) { /* none, or storage off */ } }
  return s.tx;
}
function txKeep(s) { s.txR = null; if (!WE) try { if (s.tx.length) localStorage.setItem(txStoreKey(s), JSON.stringify(s.tx)); else localStorage.removeItem(txStoreKey(s)); } catch (e) { /* storage off */ } }
function txCheck(c, s) { // a text as given -> as kept, its choices made valid (a wrong one is an error in words)
  if (!c || typeof c !== 'object') throw new TlError('a text is an object: { at, text, bars, place, size, anim, style, color }');
  const at = c.at !== undefined ? c.at : c.bar !== undefined ? { bar: +c.bar } : undefined;
  if (at === undefined) throw new TlError('a text needs at: seconds (75.5), minutes:seconds ("1:15.5"), bar.beat.sixteenth ("17.1.1") or { bar: 17 }');
  const ro = tlRoleAt(at);
  if (!ro) { let t; try { t = songTime(at, s); } catch (e) { throw new TlError(e.message); }
    if (!Number.isFinite(t) || t < 0 || t >= s.dur) throw new TlError(`${JSON.stringify(at)} is ${Number.isFinite(t) ? r3(t) + ' s, outside the song' : 'not a time'} (0 to ${r3(s.dur)} s)`); }
  const text = String(c.text == null ? '' : c.text).replace(/\r/g, '').split('\n').slice(0, 4).map(l => l.slice(0, 120)).join('\n');
  if (!text.trim()) throw new TlError('a text needs text: the words to show');
  const o = { at: ro || at, text };
  if (c.seconds !== undefined) { const v = +c.seconds; if (!(v > 0 && v <= 600)) throw new TlError('seconds is more than 0 and at most 600'); o.seconds = v; }
  else { const v = c.bars === undefined ? 4 : +c.bars; if (!(v > 0 && v <= 64)) throw new TlError('bars is more than 0 and at most 64'); o.bars = v; }
  for (const k of ['place', 'anim', 'style']) if (c[k] !== undefined) { const v = String(c[k]).toLowerCase(); if (!TX[k].includes(v)) throw new TlError(`${k} is one of ${TX[k].join(', ')}`); o[k] = v; }
  if (c.size !== undefined) { const v = String(c.size).toUpperCase(); if (!TX.size[v]) throw new TlError(`size is one of ${Object.keys(TX.size).join(', ')}`); o.size = v; }
  if (c.color !== undefined) { const v = String(c.color).toLowerCase(); if (!TX.color.includes(v) && !/^#[0-9a-f]{6}$/.test(v)) throw new TlError(`color is one of ${TX.color.join(', ')} or #rrggbb`); o.color = v; }
  return o;
}
function txResolved(s) { // the texts with their times as the beat map stands now: { i, t, t1, c }, in time order
  const list0 = txList(s), key = `${opt.meter}${opt.group}${opt.sub}${opt.bpm}${opt.offset}${tlRoleKey(list0, s)}`;
  if (s.txR && s.txR.key === key && s.txR.map === s.map && s.txR.n === list0) return s.txR.list;
  const list = [];
  list0.forEach((c, i) => { let ts; try { ts = tlTimes(c.at, s); } catch (e) { return; }
    for (const t of ts) { if (!Number.isFinite(t)) continue;
      const t1 = c.seconds ? t + c.seconds : barStart(barOfT(t, s.map) + (c.bars || 4), s.map); list.push({ i, t, t1: Math.min(s.dur, Math.max(t + 0.1, t1)), c }); } });
  list.sort((a, b) => a.t - b.t || a.i - b.i);
  s.txR = { key, map: s.map, n: list0, list };
  return list;
}
const txHash = n => { n = (n ^ 61) ^ (n >>> 16); n = Math.imul(n, 0x27d4eb2d); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
function txLayer() { // each frame: the texts showing now (called from typeLayer, so the effects and the export see them)
  if (WE || !song || (xp && xp.apart)) return; // (apart: a bridge export that leaves the words to AE or Blender)
  const tt = xp ? xp.t : songOn() ? songT() : null; if (tt === null) return;
  const list = txResolved(song); if (!list.length) return;
  const w = VX1 - VX0, h = VY1 - VY0, cx = (VX0 + VX1) / 2, GL = '#%&$@*+=<>/\\?ABCDEFGHJKLMNPRSTUVWXYZ0123456789';
  for (const r of list) {
    if (r.t > tt) break; if (tt >= r.t1) continue;
    const c = r.c, dur = r.t1 - r.t, fin = Math.min(0.6, dur / 4), u = (tt - r.t) / fin, out = Math.min(1, (r.t1 - tt) / fin);
    const ein = Math.min(1, u), e = ein * ein * (3 - 2 * ein), anim = c.anim || 'fade', place = c.place || 'lower', style = c.style || 'plain';
    const reveal = anim === 'type' || anim === 'scramble' ? Math.min(1, (tt - r.t) / Math.min(1.6, dur * 0.4)) : 1;
    const alpha = (anim === 'type' || anim === 'scramble' ? Math.min(1, u * 2) : e) * Math.min(1, out);
    if (alpha <= 0.002) continue;
    const col = c.color && c.color[0] === '#' ? c.color : c.color && c.color !== 'fg' ? A[c.color] : T.fg;
    const lines = c.text.split('\n'), px0 = TX.size[c.size || 'M'], maxW = (place === 'left' || place === 'right' ? 0.42 : 0.86) * w;
    const y0 = place === 'center' || place === 'left' || place === 'right' ? VY0 + 0.5 * h : place === 'upper' ? VY0 + 0.3 * h : place === 'top' ? VY0 + 0.12 * h : place === 'bottom' ? VY0 + 0.88 * h : VY0 + 0.72 * h;
    const x = place === 'left' ? VX0 + 0.07 * w : place === 'right' ? VX1 - 0.07 * w : cx, lh = px0 * 1.25;
    ctx.save(); ctx.globalAlpha = alpha; ctx.textAlign = place === 'left' ? 'left' : place === 'right' ? 'right' : 'center'; ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = style === 'wide' ? `${Math.round(px0 * 0.32)}px` : '0px';
    if (style === 'glow') { ctx.shadowColor = col; ctx.shadowBlur = px0 * 0.45; }
    const total = lines.reduce((a, l) => a + Array.from(l).length, 0); let seen = 0;
    lines.forEach((line, li) => {
      const ch = Array.from(line), n = ch.length, shown = Math.max(0, Math.min(n, Math.floor(reveal * total + 1e-6) - seen)); seen += n;
      let str = line;
      if (anim === 'type') str = ch.slice(0, shown).join('');
      else if (anim === 'scramble' && reveal < 1) { const tick = Math.floor(tt * 24); str = ch.map((g, k) => k < shown || /\s/.test(g) ? g : GL[Math.floor(txHash(tick * 131 + k * 17 + r.i) * GL.length)]).join(''); }
      const [p, fit] = lyrFit(str || ' ', px0, maxW); ctx.font = lyrFont(p, fit);
      const y = y0 + (li - (lines.length - 1) / 2) * lh + (anim === 'rise' ? (1 - e) * px0 * 0.6 : 0);
      if (style === 'outline') { ctx.lineWidth = Math.max(2, p * 0.05); ctx.strokeStyle = col; ctx.strokeText(fit, x, y); }
      else { ctx.fillStyle = col; ctx.fillText(fit, x, y); }
    });
    ctx.restore();
  }
}
function brTexts(o = {}) { // read, set, add to, take from or clear the open song's texts; the answer lists them with their times
  if (!song) throw new Error('no song is open');
  const s = song;
  try {
    let next = txList(s).slice();
    if (o.clear) next = [];
    if (Array.isArray(o.texts)) next = o.texts.map(c => txCheck(c, s));
    if (Array.isArray(o.remove)) { const gone = new Set(o.remove.map(Number)); for (const i of gone) if (!(i >= 0 && i < next.length)) throw new TlError(`no text ${i} (there are ${next.length})`); next = next.filter((_, i) => !gone.has(i)); }
    if (Array.isArray(o.add)) next = next.concat(o.add.map(c => txCheck(c, s)));
    if (next.length > TXMAX) throw new TlError(`at most ${TXMAX} texts`);
    if (o.clear || o.texts || o.remove || o.add) { s.tx = next; txKeep(s); }
  } catch (e) { if (e instanceof TlError) throw new Error(e.message); throw e; }
  return txDescribe(s);
}
function txDescribe(s) {
  return { song: s.name, texts: txResolved(s).map(r => ({ index: r.i, ...r.c, t: r3(r.t), end: r3(r.t1), bar_beat: barBeatOf(r.t, s) })),
    choices: { place: TX.place, size: Object.keys(TX.size), anim: TX.anim, style: TX.style, color: TX.color.concat('#rrggbb') } };
}
if (!WE) Object.assign(window.lyraBridge, { texts: brTexts });
