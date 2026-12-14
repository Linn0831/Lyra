// smf-build.mjs - writes Standard MIDI File bytes for the tests and the example (just enough of RP-001: MThd, MTrk,
// variable-length delta-times, optional running status, meta events). Events are given at absolute ticks.

export function vlq(n) {
  const out = [n & 0x7F];
  while ((n >>>= 7)) out.unshift((n & 0x7F) | 0x80);
  return out;
}
export const ascii = s => Array.from(new TextEncoder().encode(s));
export const meta = (type, data) => [0xFF, type, ...vlq(data.length), ...data];
export const trackName = s => meta(0x03, ascii(s));
export const marker = s => meta(0x06, ascii(s));
export const textEv = s => meta(0x01, ascii(s));
export const cuePoint = s => meta(0x07, ascii(s));
export function tempo(bpm) { const us = Math.round(60e6 / bpm); return meta(0x51, [(us >> 16) & 255, (us >> 8) & 255, us & 255]); }
export function timeSig(num, den) { return meta(0x58, [num, Math.log2(den), 24, 8]); }
export const on = (ch, n, v) => [0x90 | (ch - 1), n, v];
export const off = (ch, n, v = 64) => [0x80 | (ch - 1), n, v];
export const cc = (ch, c, v) => [0xB0 | (ch - 1), c, v];
export const sysex = data => [0xF0, ...vlq(data.length + 1), ...data, 0xF7];

// events: [[tick, bytes], ...] (stable-sorted by tick); runningStatus drops repeated channel status bytes
export function track(events, { runningStatus = false, end = true, endTick = null } = {}) {
  const ev = events.map((e, i) => ({ tick: e[0], bytes: e[1], i })).sort((a, b) => a.tick - b.tick || a.i - b.i);
  const body = [];
  let now = 0, rs = 0;
  for (const e of ev) {
    body.push(...vlq(e.tick - now)); now = e.tick;
    const st = e.bytes[0];
    if (st >= 0x80 && st < 0xF0) { if (runningStatus && st === rs) body.push(...e.bytes.slice(1)); else body.push(...e.bytes); rs = st; }
    else { body.push(...e.bytes); rs = 0; }
  }
  if (end) { const t = endTick !== null ? Math.max(endTick, now) : now; body.push(...vlq(t - now), 0xFF, 0x2F, 0x00); }
  return body;
}
const u32 = n => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const u16 = n => [(n >> 8) & 255, n & 255];
export function chunk(type, body) { return [...ascii(type), ...u32(body.length), ...body]; }
// division: a number (ticks per quarter note) or { fps, tpf } (time code)
export function smf({ format = 1, division = 480, tracks = [], extraChunks = [] }) {
  const div = typeof division === 'number' ? division : (((256 - division.fps) & 0xFF) << 8) | division.tpf;
  const out = chunk('MThd', [...u16(format), ...u16(tracks.length), ...u16(div)]);
  for (const t of tracks) out.push(...chunk('MTrk', t));
  for (const c of extraChunks) out.push(...c);
  return new Uint8Array(out);
}
