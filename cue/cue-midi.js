/* cue-midi.js - reads cue scripts for audio-reactive visualizers from a Standard MIDI File (SMF 1.0) or from the
   equivalent JSON form, and answers "what does the script say at song time t". Protocol: cue-midi 0.1 (working
   name), specified in SPEC.md beside this file. No dependencies: a browser gets window.CueMidi (works from file://,
   hand it the ArrayBuffer from a FileReader / File.arrayBuffer()), node gets module.exports (require or import).
   The parser never throws on bad data: it returns a model whose `warnings` say what was wrong (`ok` is false when
   nothing usable came out). It only throws when handed something that is not bytes / JSON at all. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CueMidi = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const PROTOCOL = 'cue-midi', VERSION = '0.1', MAJOR = 0, MINOR = 1;

  // ---------- the protocol tables (SPEC.md sections 5 - 7) ----------
  // core trigger notes: every visualizer honours these (moment: note length ignored; hold: active while the note sounds)
  const CORE_NOTES = {
    36: { id: 'hit', hold: false }, 37: { id: 'burst', hold: false }, 38: { id: 'flash', hold: false }, 39: { id: 'invert', hold: false },
    40: { id: 'freeze', hold: true }, 41: { id: 'clean', hold: true }, 42: { id: 'blackout', hold: true },
  };
  const NOTE_CORE_LO = 36, NOTE_CORE_HI = 47, NOTE_TARGET_LO = 48, NOTE_TARGET_HI = 71;
  // core controllers (MIDI 1.0 "undefined" controllers 20 - 23); 24 - 31 and 102 - 119 are the visualizer's own
  const CORE_CCS = {
    20: { id: 'reactivity', min: 0.25, max: 4, curve: 'gain', default: 1 }, // 64 = x1, every 32 steps doubles / halves
    21: { id: 'brightness', min: 0, max: 1, curve: 'lin', default: 1 },
  };
  const CC_RESERVED = [22, 23];
  const isTargetCC = cc => (cc >= 24 && cc <= 31) || (cc >= 102 && cc <= 119);
  const SECTIONS = ['INTRO', 'BUILD', 'DROP', 'BREAK', 'OUTRO'];
  const CORE_KEYS = { reactivity: 'reactivity', sens: 'reactivity', brightness: 'brightness' }; // marker keys -> core param
  const TRIGGER_NAME = 'CUE';
  const LEAD_IN_WARN = 8; // seconds before the first cue that earn a LEAD_IN warning

  // ---------- warnings: a code, a level, data for translation, an English message ----------
  const MSG = {
    NOT_SMF: () => 'This is not a Standard MIDI File (it does not start with "MThd").',
    NOT_SMF_JSON: () => 'This looks like JSON, not a MIDI file: load it as JSON.',
    SMF_SHORT: () => 'The file ends inside the MIDI header.',
    SMF_FORMAT2: () => 'SMF format 2 (independent patterns) has no single timeline: export as format 1 (or 0).',
    SMF_FORMAT_UNKNOWN: d => `Unknown SMF format ${d.format}: read as format 1.`,
    DIVISION_ZERO: () => 'The header says 0 ticks per quarter note: the file cannot be timed.',
    SMPTE_DIVISION: d => `Time-code division (${d.fps} fps, ${d.tpf} ticks per frame): times are absolute seconds; bars come from the tempo events.`,
    CHUNK_UNKNOWN: d => `Skipped ${d.count} unknown chunk(s) (${d.types}).`,
    TRACK_COUNT: d => `The header announces ${d.declared} track(s), the file holds ${d.found}.`,
    TRACK_TRUNCATED: d => `Track ${d.track + 1} is cut short (the file ends inside it): read up to tick ${d.tick}.`,
    BAD_EVENT: d => `Track ${d.track + 1}: unreadable data at tick ${d.tick} (byte 0x${d.byte}); the rest of the track is skipped.`,
    TRACK_NO_END: d => `Track ${d.track + 1} has no End of Track event.`,
    NO_TEMPO: () => 'No tempo in the file: 120 BPM assumed (SMF default).',
    NO_METER: () => 'No time signature in the file: 4/4 assumed (SMF default).',
    METER_OFF_BAR: d => `The time signature ${d.num}/${d.den} at ${d.where} does not fall on a bar line: a new bar is counted from there.`,
    VERSION_NEWER: d => `The file declares ${PROTOCOL} ${d.version}; this reader knows ${VERSION}. Newer additions are ignored.`,
    VERSION_MAJOR: d => `The file declares ${PROTOCOL} ${d.version}, an incompatible major version: read on a best-effort basis.`,
    VERSION_BAD: d => `Cannot read the version in "${d.text}".`,
    NO_CUE_TRACK: d => `No trigger track: name a MIDI track "${TRIGGER_NAME}"${d.names ? ` (tracks with notes: ${d.names})` : ''}.`,
    CUE_TRACK_FALLBACK: d => `No track is named "${TRIGGER_NAME}": using the only track with notes / controllers${d.name ? ` ("${d.name}")` : ''}.`,
    NO_MARKERS: () => 'No markers: no sections (the visualizer keeps its own section detection).',
    MARKER_UNKNOWN_NAME: d => `Marker name "${d.name}" is not a known section (${d.count}x): kept as a section with the visualizer's defaults.`,
    MARKER_TOKEN: d => `Marker "${d.text}": "${d.token}" is not key=value; ignored.`,
    MARKER_SAME_TICK: d => `Two markers at ${d.where}: "${d.text}" wins.`,
    KEY_UNKNOWN: d => `Marker key "${d.key}" is not known to this visualizer (${d.count}x); ignored by it.`,
    KEY_RANGE: d => `Marker key ${d.key}=${d.value} is outside ${d.min} .. ${d.max}; the visualizer clamps it.`,
    KEY_BAD_VALUE: d => `Marker key ${d.key}="${d.value}" is not a number.`,
    NOTE_UNMAPPED: d => `Note ${d.note} (${d.name}) has no meaning (${d.count}x); cue notes are ${NOTE_CORE_LO} - ${NOTE_TARGET_HI}.`,
    NOTE_RESERVED: d => `Note ${d.note} (${d.name}) is reserved for a later version (${d.count}x); ignored.`,
    NOTE_TARGET_UNDECLARED: d => `Note ${d.note} (${d.name}) is a target slot this visualizer does not declare (${d.count}x); ignored by it.`,
    NOTE_UNTERMINATED: d => `Note ${d.note} (${d.name}) at ${d.where} never ends: ended at the end of its track.`,
    HELD_ZERO_LENGTH: d => `Held action "${d.id}" at ${d.where} has no length: it does nothing.`,
    CC_RESERVED: d => `CC ${d.cc} is reserved for a later version (${d.count} event(s)); ignored.`,
    CC_UNDECLARED: d => `CC ${d.cc} is a parameter slot this visualizer does not declare (${d.count} event(s)); ignored by it.`,
    CC_IGNORED: d => `CC ${d.cc} on the trigger track has no meaning here (${d.count} event(s)); ignored.`,
    MSG_IGNORED: d => `${d.count} ${d.what} message(s) on the trigger track ignored.`,
    EVENT_BEFORE_START: d => `${d.count} cue(s) fall before the song starts (first at ${d.t.toFixed(2)} s); dropped.`,
    EVENT_AFTER_END: d => `${d.count} cue(s) fall after the song ends (first at ${d.t.toFixed(2)} s); dropped.`,
    LEAD_IN: d => `The first cue is at ${d.t.toFixed(1)} s (${d.where}). If the audio starts later than bar 1, set the offset.`,
    EMPTY: () => 'The script holds no sections, triggers or controllers.',
    JSON_PARSE: d => `Not valid JSON: ${d.error}`,
    JSON_PROTOCOL: d => `The JSON does not say "protocol": "${PROTOCOL}"${d.found ? ` (found "${d.found}")` : ''}; read anyway.`,
    JSON_ENTRY: d => `${d.list}[${d.index}]: ${d.problem}; skipped.`,
  };
  function warner() {
    const list = [], agg = {};
    const make = (level, code, data, at) => {
      const w = { level, code, data: data || {}, msg: '' };
      if (at) for (const k of ['t', 'tick', 'track']) if (at[k] !== undefined && at[k] !== null) w[k] = at[k];
      return w;
    };
    return {
      add(level, code, data, at) { list.push(make(level, code, data, at)); },
      // the same problem many times: one warning with a count (and the first place it happened)
      count(level, code, key, data, at) {
        const k = code + '|' + key;
        if (agg[k]) { agg[k].data.count++; return; }
        const w = make(level, code, Object.assign({ count: 1 }, data), at);
        agg[k] = w; list.push(w);
      },
      done() {
        for (const w of list) w.msg = MSG[w.code] ? MSG[w.code](w.data) : w.code;
        const rank = { error: 0, warn: 1, info: 2 };
        return list.sort((a, b) => rank[a.level] - rank[b.level]);
      },
    };
  }

  // ---------- small helpers ----------
  const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  // both octave conventions: Cubase (and others) show note 60 as C3, scientific pitch notation calls it C4
  function noteName(n, middleC) { return NAMES[n % 12] + (Math.floor(n / 12) - (middleC === 4 ? 1 : 2)); }
  const noteNames = n => `${noteName(n, 3)} / ${noteName(n, 4)}`;
  function decodeText(u8) {
    try { if (typeof TextDecoder !== 'undefined') return new TextDecoder('utf-8', { fatal: true }).decode(u8); } catch (e) { /* not UTF-8: Latin-1 */ }
    let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return s;
  }
  function toBytes(x) {
    if (x instanceof Uint8Array) return x;
    if (typeof ArrayBuffer !== 'undefined' && x instanceof ArrayBuffer) return new Uint8Array(x);
    if (x && x.buffer instanceof ArrayBuffer) return new Uint8Array(x.buffer, x.byteOffset || 0, x.byteLength);
    throw new TypeError('CueMidi.parse expects an ArrayBuffer or Uint8Array');
  }
  function lowerBound(arr, t, key) { // last index with arr[i][key] <= t, or -1
    let lo = 0, hi = arr.length - 1, r = -1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m][key] <= t) { r = m; lo = m + 1; } else hi = m - 1; }
    return r;
  }
  const num = v => (typeof v === 'number' && isFinite(v));

  // a normalised visualizer manifest (SPEC.md section 9); null: no manifest, nothing visualizer-specific is checked
  function readManifest(m) {
    if (!m) return null;
    const out = { name: m.name || '', triggerNames: (m.triggerNames || []).map(String), targets: {}, params: {}, paramById: {}, sections: {}, keys: {} };
    for (const t of m.targets || []) if (t.note >= NOTE_TARGET_LO && t.note <= NOTE_TARGET_HI) out.targets[t.note] = { id: String(t.id), label: t.label || '', hold: !!t.hold };
    for (const p of m.params || []) if (isTargetCC(p.cc)) {
      const q = { cc: p.cc, id: String(p.id), label: p.label || '', min: num(p.min) ? p.min : 0, max: num(p.max) ? p.max : 1, curve: p.curve === 'log' ? 'log' : 'lin', default: p.default };
      out.params[p.cc] = q; out.paramById[q.id] = q; out.keys[q.id.toLowerCase()] = q;
    }
    for (const k of m.keys || []) if (!out.keys[String(k).toLowerCase()]) out.keys[String(k).toLowerCase()] = { id: String(k) };
    for (const s of m.sections || []) out.sections[String(s).toUpperCase()] = true;
    return out;
  }

  // ---------- the SMF reader (RP-001: chunks, variable-length quantities, running status, meta / sysex events) ----------
  function readChunks(b, W) {
    const ascii = (p) => String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]);
    const u32 = (p) => ((b[p] << 24) >>> 0) + (b[p + 1] << 16) + (b[p + 2] << 8) + b[p + 3];
    if (b.length < 4 || ascii(0) !== 'MThd') {
      let i = 0; while (i < b.length && i < 64 && (b[i] === 32 || b[i] === 9 || b[i] === 10 || b[i] === 13 || b[i] === 0xEF || b[i] === 0xBB || b[i] === 0xBF)) i++;
      W.add('error', b[i] === 0x7B ? 'NOT_SMF_JSON' : 'NOT_SMF'); return null;
    }
    if (b.length < 14) { W.add('error', 'SMF_SHORT'); return null; }
    const hlen = u32(4);
    const hdr = { format: (b[8] << 8) | b[9], ntrks: (b[10] << 8) | b[11], division: (b[12] << 8) | b[13], tracks: [] };
    let p = 8 + Math.max(6, hlen); // the header may grow: honour its length (RP-001)
    const alien = {};
    while (p + 8 <= b.length) {
      const type = ascii(p); let len = u32(p + 4); const start = p + 8;
      if (start + len > b.length) len = b.length - start;
      if (type === 'MTrk') hdr.tracks.push(readTrack(b, start, start + len, hdr.tracks.length, W, start + u32(p + 4) > b.length));
      else alien[type] = (alien[type] || 0) + 1;
      p = start + len;
    }
    const types = Object.keys(alien);
    if (types.length) W.add('info', 'CHUNK_UNKNOWN', { count: types.reduce((s, k) => s + alien[k], 0), types: types.join(', ') });
    if (hdr.tracks.length !== hdr.ntrks) W.add('warn', 'TRACK_COUNT', { declared: hdr.ntrks, found: hdr.tracks.length });
    return hdr;
  }

  function readTrack(b, p, end, ti, W, cut) {
    const tr = { index: ti, name: null, events: [], endTick: 0, hasEnd: false };
    let tick = 0, rs = 0, order = 0, bad = false;
    const vlq = () => { // up to 4 bytes (RP-001: the largest value is 0FFFFFFF)
      let v = 0;
      for (let i = 0; i < 4; i++) { if (p >= end) return null; const c = b[p++]; v = (v << 7) | (c & 0x7F); if (!(c & 0x80)) return v >>> 0; }
      return null;
    };
    const fail = (byte) => { W.add('warn', 'BAD_EVENT', { track: ti, tick, byte: (byte === undefined ? 0 : byte).toString(16).toUpperCase().padStart(2, '0') }, { tick, track: ti }); bad = true; };
    while (p < end) {
      const d = vlq(); if (d === null) { cut = true; break; }
      tick += d;
      if (p >= end) { cut = true; break; }
      let st = b[p];
      if (st < 0x80) { if (!rs) { fail(st); break; } st = rs; } else p++;
      if (st < 0xF0) { // channel message; running status applies (and carries across delta-times)
        rs = st;
        const hi = st & 0xF0, n = (hi === 0xC0 || hi === 0xD0) ? 1 : 2;
        if (p + n > end) { cut = true; break; }
        const a = b[p], c = n === 2 ? b[p + 1] : 0;
        if (a > 127 || c > 127) { fail(a > 127 ? a : c); break; }
        p += n;
        tr.events.push({ tick, order: order++, type: hi, ch: (st & 15) + 1, a, c });
      } else if (st === 0xFF) { // meta event: cancels running status
        rs = 0;
        if (p >= end) { cut = true; break; }
        const type = b[p++], len = vlq();
        if (len === null || p + len > end) { cut = true; break; }
        const data = b.subarray(p, p + len); p += len;
        if (type === 0x2F) { tr.hasEnd = true; break; }
        if (type === 0x03 && tr.name === null) tr.name = decodeText(data);
        tr.events.push({ tick, order: order++, type: 'meta', meta: type, data });
      } else if (st === 0xF0 || st === 0xF7) { // sysex packet or escape: skipped, cancels running status
        rs = 0;
        const len = vlq();
        if (len === null || p + len > end) { cut = true; break; }
        p += len;
      } else { fail(st); break; }
    }
    tr.endTick = tick;
    if (cut && !bad) W.add('warn', 'TRACK_TRUNCATED', { track: ti, tick }, { tick, track: ti });
    else if (!tr.hasEnd && !bad) W.add('info', 'TRACK_NO_END', { track: ti }, { track: ti });
    return tr;
  }

  // ---------- time: tempo map (seconds <-> quarter notes) and meter map (quarter notes <-> bars) ----------
  // tempo: [{ beat (quarter notes from the map origin), us (microseconds per quarter), sec (file seconds) }], sorted, from 0
  function buildTempo(list) {
    list.sort((a, b) => a.beat - b.beat);
    const out = [];
    for (const e of list) { if (out.length && Math.abs(out[out.length - 1].beat - e.beat) < 1e-9) out[out.length - 1] = e; else out.push(e); }
    if (!out.length || out[0].beat > 0) out.unshift({ beat: 0, us: 500000, implicit: true });
    let sec = 0;
    for (let i = 0; i < out.length; i++) { if (i) sec += (out[i].beat - out[i - 1].beat) * out[i - 1].us / 1e6; out[i].sec = sec; }
    return out;
  }
  function beatToSec(tempo, q) { const i = Math.max(0, lowerBound(tempo, q, 'beat')), s = tempo[i]; return s.sec + (q - s.beat) * s.us / 1e6; }
  function secToBeat(tempo, sec) { const i = Math.max(0, lowerBound(tempo, sec, 'sec')), s = tempo[i]; return s.beat + (sec - s.sec) * 1e6 / s.us; }
  // meter: [{ beat, bar, num, den }] from events [{ beat, num, den }]; a change off a bar line starts a new bar there
  function buildMeter(list, W) {
    list.sort((a, b) => a.beat - b.beat);
    const ev = [];
    for (const e of list) { if (ev.length && Math.abs(ev[ev.length - 1].beat - e.beat) < 1e-9) ev[ev.length - 1] = e; else ev.push(e); }
    if (!ev.length || ev[0].beat > 1e-9) ev.unshift({ beat: 0, num: 4, den: 4, implicit: true });
    const out = [];
    for (const e of ev) {
      const m = { beat: e.beat, num: e.num, den: e.den, bar: 1 };
      if (out.length) {
        const pv = out[out.length - 1], bars = (e.beat - pv.beat) / (pv.num * 4 / pv.den), whole = Math.round(bars);
        if (Math.abs(bars - whole) < 1e-6) m.bar = pv.bar + whole;
        else { m.bar = pv.bar + Math.floor(bars) + 1; if (W) W.add('warn', 'METER_OFF_BAR', { num: e.num, den: e.den, where: fmtPos(beatToBar(out, e.beat)) }, e.at); }
      }
      if (e.implicit) m.implicit = true;
      out.push(m);
    }
    return out;
  }
  function beatToBar(meter, q) {
    const i = Math.max(0, lowerBound(meter, q, 'beat')), m = meter[i], qpb = m.num * 4 / m.den;
    const bars = (q - m.beat) / qpb, fb = Math.floor(bars + 1e-9);
    return { bar: m.bar + fb, beat: 1 + (bars - fb) * m.num, num: m.num, den: m.den };
  }
  function posToBeat(meter, pos) { // "BAR:BEAT" (beat 1-based, in the meter's own note value, fractions allowed)
    const mt = /^\s*(-?\d+)\s*(?::\s*(\d+(?:\.\d+)?))?\s*$/.exec(String(pos));
    if (!mt) return null;
    const bar = +mt[1], beat = mt[2] === undefined ? 1 : +mt[2];
    let i = meter.length - 1; while (i > 0 && meter[i].bar > bar) i--;
    const m = meter[i];
    return m.beat + (bar - m.bar) * m.num * 4 / m.den + (beat - 1) * 4 / m.den;
  }
  const fmtPos = (bb) => `${bb.bar}:${(Math.round(bb.beat * 100) / 100).toFixed(2).replace(/\.00$/, '')}`;

  // ---------- marker text: NAME [index] [key=value ...]; '#' starts a comment / the version line ----------
  const VERSION_RE = /^#?\s*cue-midi\s*[=:/ ]\s*v?(\d+)\.(\d+)(?:\.\d+)?\b(.*)$/i, VERSION_LINE = /^\s*#?\s*cue-midi\b/i;
  const isComment = text => /^\s*\/\//.test(text) || !text.trim();
  function parseValue(s) { return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s) ? parseFloat(s) : s; }
  function parseMarker(text) {
    const toks = text.trim().replace(/^#\s*/, '').split(/\s+/).filter(Boolean); // a leading # is an optional cue tag
    if (!toks.length) return null;
    const out = { name: '', index: null, params: {}, bad: [] };
    const nm = /^([A-Za-z][A-Za-z_]*?)(?:[-_]?(\d+))?$/.exec(toks[0]);
    if (nm) { out.name = nm[1].toUpperCase(); if (nm[2] !== undefined) out.index = +nm[2]; } else out.name = toks[0].toUpperCase();
    let i = 1;
    if (out.index === null && toks[1] && /^\d+$/.test(toks[1])) { out.index = +toks[1]; i = 2; }
    for (; i < toks.length; i++) {
      const kv = /^([A-Za-z][\w.-]*)=(.+)$/.exec(toks[i]);
      if (kv) out.params[kv[1].toLowerCase()] = parseValue(kv[2]); else out.bad.push(toks[i]);
    }
    return out;
  }
  function parseVersionLine(text) {
    const m = VERSION_RE.exec(text.trim());
    if (!m) return null;
    const out = { major: +m[1], minor: +m[2], params: {} };
    for (const t of m[3].trim().split(/\s+/).filter(Boolean)) { const kv = /^([A-Za-z][\w.-]*)=(.+)$/.exec(t); if (kv) out.params[kv[1].toLowerCase()] = parseValue(kv[2]); }
    return out;
  }

  // ---------- parse(SMF bytes) ----------
  function parse(input, opts) {
    opts = opts || {};
    const W = warner(), b = toBytes(input), man = readManifest(opts.manifest);
    const hdr = readChunks(b, W);
    const model = emptyModel('smf');
    if (!hdr) return finishEmpty(model, W);
    model.source.format = hdr.format;
    if (hdr.format === 2) { W.add('error', 'SMF_FORMAT2'); return finishEmpty(model, W); }
    if (hdr.format > 2) W.add('warn', 'SMF_FORMAT_UNKNOWN', { format: hdr.format });
    // division: ticks per quarter note, or time code (bit 15: -fps in the high byte, ticks per frame in the low byte)
    let ppq = 0, secPerTick = 0;
    if (hdr.division & 0x8000) {
      const fps = 256 - (hdr.division >> 8), tpf = hdr.division & 0xFF;
      const rate = fps === 29 ? 30000 / 1001 : fps;
      if (![24, 25, 29, 30].includes(fps) || !tpf) { W.add('error', 'DIVISION_ZERO'); return finishEmpty(model, W); }
      secPerTick = 1 / (rate * tpf);
      model.source.division = { smpte: { fps, tpf } };
      W.add('info', 'SMPTE_DIVISION', { fps: fps === 29 ? '29.97 drop' : fps, tpf });
    } else {
      ppq = hdr.division;
      if (!ppq) { W.add('error', 'DIVISION_ZERO'); return finishEmpty(model, W); }
      model.source.division = { ppq };
    }
    // tempo (FF 51) and meter (FF 58) from any track; the same tick twice: the later one in file order wins
    const tempoEv = [], meterEv = [], markerEv = [], textEv = [];
    for (const tr of hdr.tracks) for (const e of tr.events) {
      if (e.type !== 'meta') continue;
      if (e.meta === 0x51 && e.data.length >= 3) tempoEv.push({ tick: e.tick, us: (e.data[0] << 16) | (e.data[1] << 8) | e.data[2], track: tr.index });
      else if (e.meta === 0x58 && e.data.length >= 2) meterEv.push({ tick: e.tick, num: e.data[0], den: Math.pow(2, e.data[1]), track: tr.index });
      else if (e.meta === 0x06 || e.meta === 0x07) markerEv.push({ tick: e.tick, text: decodeText(e.data), track: tr.index }); // Marker, or Cue Point (same syntax)
      else if (e.meta === 0x01) textEv.push({ tick: e.tick, text: decodeText(e.data), track: tr.index });
    }
    const byTick = (a, b2) => a.tick - b2.tick || a.track - b2.track;
    tempoEv.sort(byTick); meterEv.sort(byTick); markerEv.sort(byTick);
    if (!tempoEv.length) W.add('info', 'NO_TEMPO');
    if (!meterEv.length) W.add('info', 'NO_METER');
    // tick -> file seconds and quarter notes
    let tempo, tickSec, tickBeat;
    if (ppq) {
      tempo = buildTempo(tempoEv.map(e => ({ beat: e.tick / ppq, us: e.us || 500000, tick: e.tick })));
      tickBeat = tk => tk / ppq; tickSec = tk => beatToSec(tempo, tk / ppq);
    } else { // time code: seconds are exact, quarter notes come from integrating the tempo over seconds
      const segs = tempoEv.map(e => ({ sec: e.tick * secPerTick, us: e.us || 500000, tick: e.tick }));
      const dd = []; for (const s of segs) { if (dd.length && Math.abs(dd[dd.length - 1].sec - s.sec) < 1e-12) dd[dd.length - 1] = s; else dd.push(s); }
      if (!dd.length || dd[0].sec > 0) dd.unshift({ sec: 0, us: 500000, implicit: true, tick: 0 });
      let q = 0; for (let i = 0; i < dd.length; i++) { if (i) q += (dd[i].sec - dd[i - 1].sec) * 1e6 / dd[i - 1].us; dd[i].beat = q; }
      tempo = dd; tickSec = tk => tk * secPerTick; tickBeat = tk => secToBeat(tempo, tk * secPerTick);
    }
    // the version line (FF 01 text or FF 06 marker "#cue-midi=0.1 offset=..."): version and file-level keys
    let fileOffset = null;
    for (const e of textEv.concat(markerEv)) {
      const v = VERSION_LINE.test(e.text) ? parseVersionLine(e.text) : null;
      if (VERSION_LINE.test(e.text) && !v) { W.add('warn', 'VERSION_BAD', { text: e.text }); continue; }
      if (!v) continue;
      noteVersion(model, v, W);
      if (num(v.params.offset)) fileOffset = v.params.offset;
    }
    const offset = num(opts.offset) ? opts.offset : (fileOffset !== null ? fileOffset : 0);
    // the trigger track(s): named CUE (or an alias the visualizer declares); channels carry no meaning in 0.1
    const aliases = [TRIGGER_NAME].concat(opts.triggerNames || [], man ? man.triggerNames : []);
    const isCue = name => name !== null && aliases.some(a => new RegExp('^\\s*' + a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(S)?(?![A-Za-z])', 'i').test(name));
    const busy = hdr.tracks.filter(tr => tr.events.some(e => e.type === 0x90 || e.type === 0xB0));
    let cueTracks = hdr.tracks.filter(tr => isCue(tr.name));
    if (!cueTracks.length) {
      if (busy.length === 1) { cueTracks = busy; W.add('info', 'CUE_TRACK_FALLBACK', { name: busy[0].name || '' }); }
      else W.add('warn', 'NO_CUE_TRACK', { names: busy.map(tr => tr.name ? `"${tr.name}"` : `#${tr.index + 1}`).join(', ') });
    }
    model.source.tracks = hdr.tracks.map(tr => ({ index: tr.index, name: tr.name, events: tr.events.length, cue: cueTracks.includes(tr) }));
    const lastTick = hdr.tracks.reduce((m, tr) => Math.max(m, tr.endTick), 0);
    model.source.length = tickSec(lastTick);
    // notes: Note On velocity 0 is a Note Off (MIDI 1.0); a Note Off ends the oldest sounding note of that pitch / channel
    const rawNotes = [], rawCC = [], ignoredMsg = {};
    const chOk = ch => !num(opts.channel) || ch === opts.channel;
    for (const tr of cueTracks) {
      const open = {};
      for (const e of tr.events) {
        if (typeof e.type !== 'number' || !chOk(e.ch)) continue;
        if (e.type === 0x90 && e.c > 0) (open[e.ch * 128 + e.a] = open[e.ch * 128 + e.a] || []).push(e);
        else if (e.type === 0x80 || e.type === 0x90) { const q = open[e.ch * 128 + e.a]; const on = q && q.shift(); if (on) rawNotes.push({ tick: on.tick, endTick: e.tick, note: e.a, vel: on.c, ch: e.ch, track: tr.index }); }
        else if (e.type === 0xB0) rawCC.push({ tick: e.tick, cc: e.a, v: e.c, ch: e.ch, track: tr.index, order: e.order });
        else { const what = { 0xA0: 'poly pressure', 0xC0: 'program change', 0xD0: 'channel pressure', 0xE0: 'pitch bend' }[e.type]; ignoredMsg[what] = (ignoredMsg[what] || 0) + 1; }
      }
      for (const k in open) for (const on of open[k]) {
        rawNotes.push({ tick: on.tick, endTick: tr.endTick, note: on.a, vel: on.c, ch: on.ch, track: tr.index, unterminated: true });
      }
    }
    for (const what in ignoredMsg) W.add('info', 'MSG_IGNORED', { what, count: ignoredMsg[what] });
    // all into the common form: song time t = file seconds + offset
    const T = tk => tickSec(tk) + offset;
    const I = {
      offset, tempo: tempo.map(s => ({ t: s.sec + offset, tick: s.tick !== undefined ? s.tick : (ppq ? Math.round(s.beat * ppq) : 0), beat: s.beat, bpm: 60e6 / s.us, us: s.us, implicit: !!s.implicit })),
      meterEv: meterEv.map(e => ({ beat: tickBeat(e.tick), tick: e.tick, num: e.num, den: e.den, at: { tick: e.tick, track: e.track } })),
      notes: rawNotes.map(n => ({ t: T(n.tick), dur: T(n.endTick) - T(n.tick), tick: n.tick, note: n.note, vel: n.vel, ch: n.ch, track: n.track, unterminated: n.unterminated })),
      cc: rawCC.sort((a, c) => a.tick - c.tick || a.track - c.track || a.order - c.order).map(c => ({ t: T(c.tick), tick: c.tick, cc: c.cc, v: c.v, ch: c.ch, track: c.track })),
      sections: [],
      ppq,
    };
    for (const e of markerEv) {
      if (isComment(e.text) || VERSION_LINE.test(e.text)) continue; // comments and the version line are not sections
      const m = parseMarker(e.text);
      I.sections.push({ t: T(e.tick), tick: e.tick, name: m.name, index: m.index, params: m.params, bad: m.bad, raw: e.text, track: e.track });
    }
    return finish(model, I, opts, man, W);
  }

  function noteVersion(model, v, W) {
    model.version = `${v.major}.${v.minor}`; model.declared = true;
    if (v.major !== MAJOR) W.add('warn', 'VERSION_MAJOR', { version: model.version });
    else if (v.minor > MINOR) W.add('info', 'VERSION_NEWER', { version: model.version });
  }

  function emptyModel(type) {
    return { protocol: PROTOCOL, version: VERSION, declared: false, ok: true, source: { type }, offset: 0, duration: null, tempo: [], meter: [], sections: [], events: [], lanes: [], warnings: [] };
  }
  function finishEmpty(model, W) {
    model.tempo = [{ t: 0, tick: 0, beat: 0, bpm: 120, us: 500000, implicit: true }];
    model.meter = [{ t: 0, tick: 0, beat: 0, bar: 1, num: 4, den: 4, implicit: true }];
    model.warnings = W.done(); model.ok = false; return model;
  }

  // ---------- the shared second half: classify notes / controllers / sections, check times ----------
  function finish(model, I, opts, man, W) {
    const duration = num(opts.duration) ? opts.duration : (num(I.duration) ? I.duration : null);
    model.offset = I.offset; model.duration = duration;
    model.tempo = I.tempo;
    const tempoSecs = model.tempo.map(s => ({ beat: s.beat, us: s.us, sec: s.t })); // song-time tempo map
    const tToBeat = t => secToBeat(tempoSecs, t), beatToT = q => beatToSec(tempoSecs, q);
    const meter = buildMeter(I.meterEv, W);
    model.meter = meter.map(m => ({ t: beatToT(m.beat), tick: m.tick, beat: m.beat, bar: m.bar, num: m.num, den: m.den, implicit: !!m.implicit }));
    // ticks only exist for SMF input; carry them through where we have them
    for (let i = 0; i < model.meter.length; i++) { const src = I.meterEv.find(e => Math.abs(e.beat - model.meter[i].beat) < 1e-9); model.meter[i].tick = src && src.tick !== undefined ? src.tick : (I.ppq ? Math.round(model.meter[i].beat * I.ppq) : (model.meter[i].beat === 0 && model.source.type === 'smf' ? 0 : undefined)); if (model.meter[i].tick === undefined) delete model.meter[i].tick; }
    const where = t => fmtPos(beatToBar(model.meter, tToBeat(t)));
    const stamp = (o, t) => { const bb = beatToBar(model.meter, tToBeat(t)); o.bar = bb.bar; o.beat = Math.round(bb.beat * 1000) / 1000; return o; };
    const outside = (t, tick, track) => { // counted: one warning per kind with the number of cues and the first time
      if (t < -1e-9) { W.count('warn', 'EVENT_BEFORE_START', 'x', { t }, { t, tick, track }); return true; }
      if (duration !== null && t >= duration) { W.count('warn', 'EVENT_AFTER_END', 'x', { t }, { t, tick, track }); return true; }
      return false;
    };

    // notes -> events
    const events = [];
    I.notes.sort((a, c) => a.t - c.t || a.note - c.note);
    for (const n of I.notes) {
      const e = { t: n.t, dur: Math.max(0, n.dur || 0), note: n.note, vel: n.vel, v: Math.round(n.vel / 127 * 1000) / 1000, kind: 'unmapped', id: null, hold: false };
      if (n.tick !== undefined) e.tick = n.tick;
      if (n.ch !== undefined) e.ch = n.ch;
      if (n.track !== undefined) e.track = n.track;
      const at = { t: n.t, tick: n.tick, track: n.track }, nd = { note: n.note, name: noteNames(n.note) };
      if (CORE_NOTES[n.note]) { e.kind = 'core'; e.id = CORE_NOTES[n.note].id; e.hold = CORE_NOTES[n.note].hold; }
      else if (n.note >= NOTE_CORE_LO && n.note <= NOTE_CORE_HI) { e.kind = 'reserved'; W.count('warn', 'NOTE_RESERVED', n.note, nd, at); }
      else if (n.note >= NOTE_TARGET_LO && n.note <= NOTE_TARGET_HI) {
        e.kind = 'target'; e.slot = n.note - NOTE_TARGET_LO;
        if (man) { const tg = man.targets[n.note]; if (tg) { e.id = tg.id; e.hold = tg.hold; } else W.count('warn', 'NOTE_TARGET_UNDECLARED', n.note, nd, at); }
      } else W.count('warn', 'NOTE_UNMAPPED', n.note, nd, at);
      if (n.unterminated) W.add('warn', 'NOTE_UNTERMINATED', Object.assign({ where: where(n.t) }, nd), at);
      if (outside(e.t, n.tick, n.track)) continue;
      if (duration !== null && e.t + e.dur > duration) e.dur = duration - e.t;
      if (e.hold && e.dur <= 0) W.add('warn', 'HELD_ZERO_LENGTH', { id: e.id, where: where(e.t) }, at);
      events.push(stamp(e, e.t));
    }
    model.events = events;

    // controllers -> lanes (a value holds until the next one; null = back to the visualizer's own value, JSON only)
    const lanes = {};
    for (const c of I.cc) {
      const at = { t: c.t, tick: c.tick, track: c.track };
      let kind = null, param = null;
      if (CORE_CCS[c.cc]) { kind = 'core'; param = CORE_CCS[c.cc].id; }
      else if (CC_RESERVED.includes(c.cc)) { W.count('warn', 'CC_RESERVED', c.cc, { cc: c.cc }, at); continue; }
      else if (isTargetCC(c.cc)) { kind = 'target'; if (man) { if (man.params[c.cc]) param = man.params[c.cc].id; else { W.count('warn', 'CC_UNDECLARED', c.cc, { cc: c.cc }, at); continue; } } }
      else { W.count('info', 'CC_IGNORED', c.cc, { cc: c.cc }, at); continue; }
      const L = lanes[c.cc] = lanes[c.cc] || { cc: c.cc, kind, param, points: [], pre: null };
      if (c.t < -1e-9) { L.pre = c; W.count('warn', 'EVENT_BEFORE_START', 'x', { t: c.t }, at); continue; } // the last value before the song carries into it
      if (duration !== null && c.t >= duration) { W.count('warn', 'EVENT_AFTER_END', 'x', { t: c.t }, at); continue; }
      const p = { t: c.t, v: c.v }; if (c.tick !== undefined) p.tick = c.tick;
      const last = L.points[L.points.length - 1];
      if (last && Math.abs(last.t - p.t) < 1e-9) L.points[L.points.length - 1] = p; else L.points.push(p);
    }
    model.lanes = Object.keys(lanes).map(Number).sort((a, c) => a - c).map(k => {
      const L = lanes[k];
      if (L.pre && !(L.points.length && L.points[0].t <= 1e-9)) L.points.unshift({ t: 0, v: L.pre.v });
      const out = { cc: L.cc, kind: L.kind, param: L.param, points: L.points.map(p => stamp(p, p.t)) };
      return out;
    }).filter(L => L.points.length);

    // sections
    I.sections.sort((a, c) => a.t - c.t);
    const secs = [];
    for (const s of I.sections) {
      const at = { t: s.t, tick: s.tick, track: s.track };
      if (secs.length && Math.abs(secs[secs.length - 1].t - s.t) < 1e-9) {
        if (secs[secs.length - 1].raw.trim() === s.raw.trim()) continue; // the same text twice (a Marker and a Cue Point): one section
        W.add('warn', 'MARKER_SAME_TICK', { where: where(s.t), text: s.raw }, at); secs.pop();
      }
      for (const tok of s.bad || []) W.add('warn', 'MARKER_TOKEN', { text: s.raw, token: tok }, at);
      const known = s.name === 'END' || SECTIONS.includes(s.name) || !!(man && man.sections[s.name]);
      if (!known) W.count('info', 'MARKER_UNKNOWN_NAME', s.name, { name: s.name }, at);
      const params = {};
      for (const k in s.params) {
        const v = s.params[k], core = CORE_KEYS[k];
        if (core) {
          const spec = core === 'reactivity' ? CORE_CCS[20] : CORE_CCS[21];
          if (typeof v !== 'number') W.add('warn', 'KEY_BAD_VALUE', { key: k, value: v }, at);
          else if (v < spec.min || v > spec.max) W.add('warn', 'KEY_RANGE', { key: k, value: v, min: spec.min, max: spec.max }, at);
          params[core] = v;
        } else {
          params[k] = v;
          if (man) {
            const spec = man.keys[k];
            if (!spec) W.count('warn', 'KEY_UNKNOWN', k, { key: k }, at);
            else if (spec.cc !== undefined && typeof v !== 'number') W.add('warn', 'KEY_BAD_VALUE', { key: k, value: v }, at);
            else if (spec.cc !== undefined && (v < Math.min(spec.min, spec.max) || v > Math.max(spec.min, spec.max))) W.add('warn', 'KEY_RANGE', { key: k, value: v, min: spec.min, max: spec.max }, at);
          }
        }
      }
      const sec = { t: s.t, end: null, name: s.name, index: s.index, known, params, raw: s.raw };
      if (s.tick !== undefined) sec.tick = s.tick;
      secs.push(sec);
    }
    for (let i = 0; i < secs.length; i++) secs[i].end = i + 1 < secs.length ? secs[i + 1].t : duration;
    const sections = [];
    for (const s of secs) {
      if (s.name === 'END') continue;
      if (s.end !== null && s.end <= 1e-9) { W.count('warn', 'EVENT_BEFORE_START', 'x', { t: s.t }, { t: s.t, tick: s.tick }); continue; }
      if (s.t < -1e-9) s.t = 0; // a section that began before the song is in force at its start
      if (duration !== null && s.t >= duration) { W.count('warn', 'EVENT_AFTER_END', 'x', { t: s.t }, { t: s.t, tick: s.tick }); continue; }
      sections.push(stamp(s, s.t));
    }
    model.sections = sections;
    if (!I.sections.length && model.source.type === 'smf') W.add('info', 'NO_MARKERS');

    // a long silence before the first cue usually means the audio does not start at bar 1
    const firsts = [events.length ? events[0].t : Infinity, sections.length ? sections[0].t : Infinity].concat(model.lanes.map(L => L.points[0].t));
    const first = Math.min.apply(null, firsts);
    if (first === Infinity) W.add('warn', 'EMPTY');
    else if (first > LEAD_IN_WARN) W.add('warn', 'LEAD_IN', { t: first, where: where(first) }, { t: first });
    model.warnings = W.done();
    model.ok = !model.warnings.some(w => w.level === 'error');
    return model;
  }

  // ---------- fromJSON(the hand-written / saved JSON form) ----------
  function fromJSON(input, opts) {
    opts = opts || {};
    const W = warner(), man = readManifest(opts.manifest);
    const model = emptyModel('json');
    let o = input;
    if (typeof input === 'string' || (input && (input instanceof Uint8Array || (typeof ArrayBuffer !== 'undefined' && input instanceof ArrayBuffer)))) {
      const s = typeof input === 'string' ? input : decodeText(toBytes(input));
      try { o = JSON.parse(s.replace(/^﻿/, '')); } catch (e) { W.add('error', 'JSON_PARSE', { error: e.message }); return finishEmpty(model, W); }
    }
    if (!o || typeof o !== 'object' || Array.isArray(o)) { W.add('error', 'JSON_PARSE', { error: 'the top level is not an object' }); return finishEmpty(model, W); }
    if (o.protocol !== PROTOCOL) W.add('warn', 'JSON_PROTOCOL', { found: o.protocol || '' });
    if (o.version !== undefined) {
      const m = /^(\d+)\.(\d+)/.exec(String(o.version));
      if (m) noteVersion(model, { major: +m[1], minor: +m[2] }, W); else W.add('warn', 'VERSION_BAD', { text: String(o.version) });
    }
    const offset = num(opts.offset) ? opts.offset : (num(o.offset) ? o.offset : 0);
    const bad = (list, index, problem) => W.add('warn', 'JSON_ENTRY', { list, index, problem });
    const arr = k => Array.isArray(o[k]) ? o[k] : [];
    // meter first (bars -> quarter notes need nothing else), then tempo, then everything else through both
    const meterEv = [];
    let mq = 0, prev = null;
    const mIn = arr('meter').map((m, i) => ({ m, i })).filter(({ m, i }) => {
      if (!m || !(m.num > 0) || !(m.den > 0) || (m.den & (m.den - 1))) { bad('meter', i, 'needs num and a power-of-two den'); return false; }
      if (!num(m.bar) && !num(m.beat)) { bad('meter', i, 'needs bar (or beat)'); return false; }
      return true;
    }).sort((a, c) => (num(a.m.bar) ? a.m.bar : 0) - (num(c.m.bar) ? c.m.bar : 0));
    for (const { m } of mIn) { // a meter entry starts at its bar; the quarter-note position follows from the meters before it
      if (num(m.beat)) mq = m.beat; else if (prev) mq = prev.q + (m.bar - prev.bar) * prev.num * 4 / prev.den; else mq = (m.bar - 1) * 4;
      prev = { q: mq, bar: num(m.bar) ? m.bar : 1, num: m.num, den: m.den };
      meterEv.push({ beat: mq, num: m.num, den: m.den });
    }
    const meterTmp = buildMeter(meterEv.slice(), null);
    const tempoEv = [];
    arr('tempo').forEach((s, i) => {
      if (!s || !(s.bpm > 0)) return bad('tempo', i, 'needs bpm > 0');
      const q = num(s.beat) ? s.beat : (s.pos !== undefined ? posToBeat(meterTmp, s.pos) : (s.t === 0 ? 0 : null));
      if (q === null || !num(q)) return bad('tempo', i, 'needs beat or pos');
      tempoEv.push({ beat: q, us: 60e6 / s.bpm });
    });
    if (!tempoEv.length) W.add('info', 'NO_TEMPO');
    if (!meterEv.length) W.add('info', 'NO_METER');
    const tempo = buildTempo(tempoEv);
    const timeOf = (x, list, i) => {
      if (num(x.t)) return x.t;
      if (x.pos !== undefined) { const q = posToBeat(meterTmp, x.pos); if (q !== null) return offset + beatToSec(tempo, q); }
      if (num(x.beat)) return offset + beatToSec(tempo, x.beat);
      bad(list, i, 'needs t, pos or beat'); return null;
    };
    const I = { offset, duration: o.duration, tempo: tempo.map(s => ({ t: s.sec + offset, beat: s.beat, bpm: 60e6 / s.us, us: s.us, implicit: !!s.implicit })), meterEv, notes: [], cc: [], sections: [] };
    const coreByAction = {}; for (const n in CORE_NOTES) coreByAction[CORE_NOTES[n].id] = +n;
    arr('events').forEach((e, i) => {
      if (!e) return bad('events', i, 'empty');
      const t = timeOf(e, 'events', i); if (t === null) return;
      let note = num(e.note) ? e.note : null;
      if (note === null && e.action) {
        if (coreByAction[e.action] !== undefined) note = coreByAction[e.action];
        else if (man) for (const k in man.targets) if (man.targets[k].id === e.action) note = +k;
      }
      if (note === null && num(e.slot)) note = NOTE_TARGET_LO + e.slot;
      if (note === null || note < 0 || note > 127) return bad('events', i, `unknown note / action "${e.action !== undefined ? e.action : e.note}"`);
      const vel = num(e.vel) ? e.vel : (num(e.v) ? Math.round(e.v * 127) : 127);
      let dur = num(e.dur) ? e.dur : 0;
      if (e.endPos !== undefined) { const q = posToBeat(meterTmp, e.endPos); if (q !== null) dur = offset + beatToSec(tempo, q) - t; }
      I.notes.push({ t, dur, note, vel: Math.max(1, Math.min(127, vel)) });
    });
    const ccById = {}; for (const c in CORE_CCS) ccById[CORE_CCS[c].id] = +c; if (man) for (const id in man.paramById) ccById[id] = man.paramById[id].cc;
    arr('lanes').forEach((L, i) => {
      const cc = num(L && L.cc) ? L.cc : (L && ccById[L.param] !== undefined ? ccById[L.param] : null);
      if (cc === null) return bad('lanes', i, `needs cc (or a known param, got "${L && L.param}")`);
      (Array.isArray(L.points) ? L.points : []).forEach((p, j) => {
        const pt = Array.isArray(p) ? { t: p[0], v: p[1] } : p;
        const t = timeOf(pt || {}, `lanes[${i}].points`, j); if (t === null) return;
        if (pt.v !== null && !(num(pt.v) && pt.v >= 0 && pt.v <= 127)) return bad(`lanes[${i}].points`, j, 'v must be 0 - 127 or null');
        I.cc.push({ t, cc, v: pt.v });
      });
    });
    I.cc.sort((a, c) => a.t - c.t);
    arr('sections').forEach((s, i) => {
      if (!s || !s.name) return bad('sections', i, 'needs name');
      const t = timeOf(s, 'sections', i); if (t === null) return;
      const m = parseMarker(String(s.name));
      const params = Object.assign({}, m ? m.params : {});
      for (const k in (s.params || {})) params[k.toLowerCase()] = s.params[k];
      I.sections.push({ t, name: m ? m.name : String(s.name).toUpperCase(), index: num(s.index) ? s.index : (m ? m.index : null), params, bad: m ? m.bad : [], raw: s.raw || String(s.name) });
    });
    return finish(model, I, opts, man, W);
  }

  // ---------- playback helpers: what the script says at song time t ----------
  function sectionAt(model, t) {
    const i = lowerBound(model.sections, t, 't');
    if (i < 0) return null;
    const s = model.sections[i];
    return (s.end === null || t < s.end) ? s : null;
  }
  function laneValueAt(lane, t) { // the raw 0 - 127 value in force at t, null before the first point or after a release
    if (!lane) return null;
    const i = lowerBound(lane.points, t, 't');
    return i < 0 ? null : lane.points[i].v;
  }
  function ccToValue(cc, v, manifest) { // a raw controller value in the parameter's own unit
    if (v === null || v === undefined) return null;
    const x = Math.max(0, Math.min(127, v));
    if (CORE_CCS[cc]) return CORE_CCS[cc].curve === 'gain' ? Math.pow(2, (x - 64) / 32) : x / 127;
    const man = manifest && manifest.paramById ? manifest : readManifest(manifest);
    const p = man && man.params[cc];
    if (!p) return x / 127;
    if (p.curve === 'log' && p.min > 0 && p.max > 0) return p.min * Math.pow(p.max / p.min, x / 127);
    return p.min + (p.max - p.min) * x / 127;
  }
  // a parameter at t, by precedence: controller lane > section key > null (the visualizer then uses its own preset / setting)
  function paramAt(model, id, t, manifest) {
    const man = manifest && manifest.paramById ? manifest : readManifest(manifest);
    let cc = null;
    for (const c in CORE_CCS) if (CORE_CCS[c].id === id) cc = +c;
    if (cc === null && man && man.paramById[id]) cc = man.paramById[id].cc;
    if (cc !== null) {
      const v = laneValueAt(model.lanes.find(L => L.cc === cc), t);
      if (v !== null) return ccToValue(cc, v, man);
    }
    const s = sectionAt(model, t);
    if (s && s.params[id] !== undefined) return s.params[id];
    return null;
  }
  function heldAt(model, t) { // { actionId: strength } for every held action sounding at t (strongest note wins)
    const out = {};
    for (const e of model.events) {
      if (e.t > t) break;
      if (!e.hold || !e.id || t >= e.t + e.dur) continue;
      out[e.id] = Math.max(out[e.id] || 0, e.v);
    }
    return out;
  }
  function hitsIn(model, t0, t1) { // the momentary triggers with t0 < t <= t1 (call once per frame with the previous and current time)
    const out = [];
    let i = lowerBound(model.events, t0, 't') + 1;
    for (; i < model.events.length && model.events[i].t <= t1; i++) { const e = model.events[i]; if (!e.hold && e.id) out.push(e); }
    return out;
  }
  function barBeat(model, t) {
    const tempoSecs = model.tempo.map(s => ({ beat: s.beat, us: s.us, sec: s.t }));
    return beatToBar(model.meter, secToBeat(tempoSecs, t));
  }

  return {
    PROTOCOL, VERSION, TRIGGER_NAME, SECTIONS: SECTIONS.slice(), CORE_NOTES, CORE_CCS, CC_RESERVED: CC_RESERVED.slice(),
    NOTE_CORE: [NOTE_CORE_LO, NOTE_CORE_HI], NOTE_TARGET: [NOTE_TARGET_LO, NOTE_TARGET_HI], isTargetCC,
    parse, fromJSON, sectionAt, laneValueAt, ccToValue, paramAt, heldAt, hitsIn, barBeat, noteName, readManifest,
    parseMarker, MESSAGES: MSG,
  };
});
