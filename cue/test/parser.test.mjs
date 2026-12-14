// Offline tests for cue-midi.js: SMF bytes are built here (smf-build.mjs), parsed, and checked.
// Run from the cue folder: node --test test/
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as B from './smf-build.mjs';

const require = createRequire(import.meta.url);
const CM = require('../cue-midi.js');
const near = (a, b, msg, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${msg}: ${a} != ${b}`);
const codes = m => m.warnings.map(w => w.code);
const warning = (m, code) => m.warnings.find(w => w.code === code);
// a conductor track and a CUE track (format 1)
function song({ ppq = 480, conductor = [], cue = [], cueName = 'CUE', rs = false, more = [] } = {}) {
  return B.smf({ format: 1, division: ppq, tracks: [B.track([[0, B.trackName('song')], ...conductor]), B.track([[0, B.trackName(cueName)], ...cue], { runningStatus: rs }), ...more] });
}
const LOGO = { // the manifest of the spectrum visualizer (SPEC.md section 9)
  name: 'linn-logo',
  targets: [{ note: 48, id: 'pulse' }, { note: 49, id: 'ring' }, { note: 50, id: 'spark' }],
  params: [{ cc: 24, id: 'shatter', min: 0, max: 2 }, { cc: 25, id: 'travel', min: 0, max: 1.2 }, { cc: 26, id: 'frame', min: 0.3, max: 1 }, { cc: 27, id: 'width', min: 0, max: 3 }],
};

for (const ppq of [96, 480, 960]) {
  test(`PPQ ${ppq}: tick -> seconds at 120 BPM, note length, velocity`, () => {
    const m = CM.parse(song({ ppq, conductor: [[0, B.tempo(120)], [0, B.timeSig(4, 4)]], cue: [[4 * ppq, B.on(1, 36, 127)], [4 * ppq + ppq / 2, B.off(1, 36)], [6 * ppq, B.on(1, 40, 64)], [8 * ppq, B.off(1, 40)]] }));
    assert.ok(m.ok);
    assert.deepEqual(m.source.division, { ppq });
    assert.equal(m.events.length, 2);
    near(m.events[0].t, 2.0, 'hit at beat 4'); near(m.events[0].dur, 0.25, 'hit length'); assert.equal(m.events[0].id, 'hit'); assert.equal(m.events[0].v, 1);
    near(m.events[1].t, 3.0, 'freeze at beat 6'); near(m.events[1].dur, 1.0, 'freeze length'); assert.equal(m.events[1].hold, true);
    near(m.events[1].v, 64 / 127, 'velocity 64', 1e-3);
    assert.equal(m.events[0].bar, 2); assert.equal(m.events[0].beat, 1);
  });
}

test('tempo change mid-song (on the conductor track) times later events through the map', () => {
  const ppq = 480;
  const m = CM.parse(song({ ppq, conductor: [[0, B.tempo(120)], [8 * ppq, B.tempo(60)], [12 * ppq, B.tempo(180)]], cue: [[10 * ppq, B.on(1, 36, 100)], [10 * ppq + 1, B.off(1, 36)], [15 * ppq, B.on(1, 37, 100)], [15 * ppq + 1, B.off(1, 37)]] }));
  assert.equal(m.tempo.length, 3);
  near(m.tempo[1].t, 4, 'tempo 60 starts at 4 s'); near(m.tempo[1].bpm, 60, 'bpm');
  near(m.tempo[2].t, 8, 'tempo 180 starts at 4 + 4 beats x 1 s');
  near(m.events[0].t, 6, 'beat 10 = 4 s + 2 beats at 60');
  near(m.events[1].t, 9, 'beat 15 = 8 s + 3 beats at 180');
  near(CM.barBeat(m, 9).bar, 4, 'bar at 9 s'); near(CM.barBeat(m, 9).beat, 4, 'beat at 9 s (180 BPM is 333333 us: SMF rounding)', 1e-4);
});

test('tempo on the CUE track only, and two tempos at one tick (the later wins)', () => {
  const m = CM.parse(song({ conductor: [], cue: [[0, B.tempo(100)], [0, B.tempo(150)], [480, B.on(1, 36, 1)], [481, B.off(1, 36)]] }));
  assert.equal(m.tempo.length, 1); near(m.tempo[0].bpm, 150, 'later tempo wins', 1e-3);
  near(m.events[0].t, 0.4, 'one beat at 150 BPM', 1e-6);
});

test('meter changes: bars follow 4/4 -> 3/4 -> 6/8; an off-bar change is warned', () => {
  const q = 480;
  const m = CM.parse(song({ conductor: [[0, B.timeSig(4, 4)], [8 * q, B.timeSig(3, 4)], [14 * q, B.timeSig(6, 8)]], cue: [[14 * q, B.on(1, 36, 90)], [14 * q + 10, B.off(1, 36)], [17 * q, B.on(1, 38, 90)], [17 * q + 10, B.off(1, 38)], [18.5 * q, B.on(1, 39, 90)], [18.5 * q + 10, B.off(1, 39)]] }));
  assert.deepEqual(m.meter.map(x => [x.bar, x.num, x.den]), [[1, 4, 4], [3, 3, 4], [5, 6, 8]]);
  assert.deepEqual([m.events[0].bar, m.events[0].beat], [5, 1]);
  assert.deepEqual([m.events[1].bar, m.events[1].beat], [6, 1]); // 6/8 = 3 quarter notes per bar
  assert.deepEqual([m.events[2].bar, m.events[2].beat], [6, 4]); // 1.5 quarters later = the 4th eighth
  assert.ok(!codes(m).includes('METER_OFF_BAR'));
  const off = CM.parse(song({ conductor: [[0, B.timeSig(4, 4)], [6 * q, B.timeSig(3, 4)]], cue: [[9 * q, B.on(1, 36, 90)], [9 * q + 1, B.off(1, 36)]] }));
  assert.ok(codes(off).includes('METER_OFF_BAR'));
  assert.deepEqual(off.meter.map(x => x.bar), [1, 3]); // the 3/4 starts a new bar (3) at beat 6
  assert.deepEqual([off.events[0].bar, off.events[0].beat], [4, 1]);
});

test('markers: sections with key=value overrides, index, // comments, # tags, cue points, END, unknown names', () => {
  const q = 480;
  const m = CM.parse(song({
    conductor: [[0, B.tempo(120)], [0, B.marker('#cue-midi=0.1')], [0, B.marker('intro')], [8 * q, B.marker('DROP sens=0.8 travel=0.5')], [16 * q, B.marker('Drop 2')],
      [20 * q, B.marker('// just a note')], [24 * q, B.cuePoint('#Verse')], [24 * q, B.marker('#Verse')], [28 * q, B.marker('BREAK shatter=x 7th')], [32 * q, B.marker('END')]],
    cue: [[1, B.on(1, 36, 64)], [2, B.off(1, 36)]],
  }), { manifest: LOGO });
  assert.equal(m.declared, true); assert.equal(m.version, '0.1');
  assert.deepEqual(m.sections.map(s => s.name), ['INTRO', 'DROP', 'DROP', 'VERSE', 'BREAK']);
  assert.deepEqual(m.sections[1].params, { reactivity: 0.8, travel: 0.5 });
  assert.equal(m.sections[2].index, 2);
  near(m.sections[0].end, 4, 'INTRO ends at the DROP'); near(m.sections[2].end, 12, 'the # comment is not a boundary');
  near(m.sections[4].end, 16, 'END closes BREAK');
  assert.equal(m.sections[3].known, false); assert.ok(warning(m, 'MARKER_UNKNOWN_NAME'));
  assert.ok(warning(m, 'KEY_BAD_VALUE')); assert.equal(warning(m, 'MARKER_TOKEN').data.token, '7th');
  assert.equal(CM.sectionAt(m, 5).name, 'DROP'); assert.equal(CM.sectionAt(m, 16.5), null);
  assert.equal(CM.paramAt(m, 'reactivity', 5, LOGO), 0.8);
});

test('held notes: freeze / clean active while sounding; overlapping same-pitch notes pair first-in first-out', () => {
  const q = 480;
  const m = CM.parse(song({ cue: [[0, B.on(1, 40, 127)], [q, B.on(1, 40, 64)], [2 * q, B.off(1, 40)], [3 * q, B.off(1, 40)], [4 * q, B.on(1, 41, 100)], [5 * q, B.off(1, 41)], [6 * q, B.on(1, 42, 50)], [6 * q, B.off(1, 42)]] }));
  const fr = m.events.filter(e => e.id === 'freeze');
  assert.deepEqual(fr.map(e => [e.t, e.dur]), [[0, 1], [0.5, 1]]);
  assert.deepEqual(CM.heldAt(m, 0.75), { freeze: 1 });
  near(CM.heldAt(m, 1.2).freeze, 64 / 127, 'second note alone', 1e-3);
  assert.deepEqual(CM.heldAt(m, 2.2), { clean: Math.round(100 / 127 * 1000) / 1000 });
  assert.deepEqual(CM.heldAt(m, 2.6), {});
  assert.ok(warning(m, 'HELD_ZERO_LENGTH'));
});

test('Note On velocity 0 is a Note Off, with running status across notes and controllers', () => {
  // 90 24 64 | (rs) 24 00 | B0 14 40 | (rs) 14 50 | 90 25 7F | (rs) 25 00
  const m = CM.parse(song({ rs: true, cue: [[0, B.on(1, 36, 100)], [240, B.on(1, 36, 0)], [240, B.cc(1, 20, 64)], [480, B.cc(1, 20, 96)], [960, B.on(1, 37, 127)], [1200, B.on(1, 37, 0)]] }));
  assert.ok(m.ok, JSON.stringify(m.warnings));
  assert.deepEqual(m.events.map(e => [e.id, e.t, e.dur]), [['hit', 0, 0.25], ['burst', 1, 0.25]]);
  assert.deepEqual(m.lanes[0].points.map(p => [p.t, p.v]), [[0.25, 64], [0.5, 96]]);
  // the builder really dropped the status bytes
  const bytes = song({ rs: true, cue: [[0, B.on(1, 36, 100)], [240, B.on(1, 36, 0)]] });
  const hex = Buffer.from(bytes).toString('hex');
  assert.ok(hex.includes('00902464' + '81702400'), hex);
});

test('running status is cancelled by a meta event: a bare data byte after it is reported, the rest of the track skipped', () => {
  const body = [0x00, 0x90, 0x24, 0x64, 0x00, 0xFF, 0x06, 0x01, 0x41, 0x10, 0x24, 0x00, 0x00, 0xFF, 0x2F, 0x00];
  const bytes = B.smf({ format: 0, division: 96, tracks: [body] });
  const m = CM.parse(bytes);
  assert.ok(warning(m, 'BAD_EVENT'));
  assert.ok(warning(m, 'NOTE_UNTERMINATED'));
});

test('format 0: one track, no CUE name -> the only busy track is used (info); named CUE -> used silently', () => {
  const ev = [[0, B.tempo(90)], [0, B.timeSig(4, 4)], [0, B.marker('INTRO')], [96, B.on(1, 36, 127)], [97, B.off(1, 36)], [192, B.cc(1, 21, 0)]];
  const m = CM.parse(B.smf({ format: 0, division: 96, tracks: [B.track([[0, B.trackName('My Song')], ...ev])] }));
  assert.equal(m.source.format, 0);
  assert.ok(warning(m, 'CUE_TRACK_FALLBACK')); assert.ok(m.ok);
  near(m.events[0].t, 60 / 90, 'one beat at 90');
  assert.equal(m.sections[0].name, 'INTRO');
  assert.equal(CM.paramAt(m, 'brightness', 2), 0);
  const n = CM.parse(B.smf({ format: 0, division: 96, tracks: [B.track([[0, B.trackName('cue')], ...ev])] }));
  assert.ok(!warning(n, 'CUE_TRACK_FALLBACK')); assert.equal(n.events.length, 1);
});

test('trigger track names: CUE, cues, "CUE 2", "Cue-Drums" match, "Cuenca" does not; several are merged; aliases', () => {
  const t = name => B.track([[0, B.trackName(name)], [0, B.on(1, 36, 100)], [1, B.off(1, 36)]]);
  const m = CM.parse(B.smf({ format: 1, division: 480, tracks: [t('song'), t('CUE'), t('cues'), t('CUE 2'), t('Cue-Drums'), t('Cuenca')] }));
  assert.deepEqual(m.source.tracks.map(x => x.cue), [false, true, true, true, true, false]);
  assert.equal(m.events.length, 4);
  const a = CM.parse(B.smf({ format: 1, division: 480, tracks: [t('song'), t('LINN')] }), { manifest: Object.assign({ triggerNames: ['LINN'] }, LOGO) });
  assert.deepEqual(a.source.tracks.map(x => x.cue), [false, true]);
  const none = CM.parse(B.smf({ format: 1, division: 480, tracks: [t('Bass'), t('Drums')] }));
  assert.equal(warning(none, 'NO_CUE_TRACK').data.names, '"Bass", "Drums"');
});

test('controllers: step lanes, mapping, precedence (lane over section key), reserved / undeclared / ignored CCs', () => {
  const q = 480;
  const m = CM.parse(song({
    conductor: [[0, B.marker('DROP shatter=1.5 sens=2')]],
    cue: [[2 * q, B.cc(1, 24, 127)], [4 * q, B.cc(1, 24, 0)], [0, B.cc(1, 20, 96)], [0, B.cc(1, 22, 5)], [0, B.cc(1, 7, 100)], [0, B.cc(1, 7, 90)], [0, B.cc(1, 30, 1)], [q, B.on(1, 48, 127)], [q + 1, B.off(1, 48)], [q, B.on(1, 52, 127)], [q + 1, B.off(1, 52)]],
  }), { manifest: LOGO });
  assert.equal(CM.paramAt(m, 'shatter', 0.5, LOGO), 1.5, 'before the lane: the section key');
  assert.equal(CM.paramAt(m, 'shatter', 1.0, LOGO), 2, 'lane 127 -> max');
  assert.equal(CM.paramAt(m, 'shatter', 1.9, LOGO), 2, 'step: holds');
  assert.equal(CM.paramAt(m, 'shatter', 2.0, LOGO), 0, 'next value');
  assert.equal(CM.paramAt(m, 'reactivity', 0, LOGO), 2, 'CC20 96 = x2 (lane beats sens=2 anyway)');
  near(CM.ccToValue(20, 64), 1, 'CC20 64 = x1'); near(CM.ccToValue(20, 0), 0.25, 'CC20 0 = x0.25'); near(CM.ccToValue(21, 127), 1, 'CC21 127');
  near(CM.ccToValue(26, 0, LOGO), 0.3, 'frame min');
  assert.equal(warning(m, 'CC_RESERVED').data.cc, 22);
  assert.equal(warning(m, 'CC_IGNORED').data.count, 2);
  assert.equal(warning(m, 'CC_UNDECLARED').data.cc, 30);
  assert.equal(warning(m, 'NOTE_TARGET_UNDECLARED').data.note, 52);
  assert.equal(m.events.find(e => e.note === 48).id, 'pulse');
  assert.equal(CM.paramAt(m, 'travel', 1, LOGO), null, 'nothing says anything: the visualizer decides');
});

test('alignment: offset, events before the song start, CC carried into the song, events after the end, lead-in', () => {
  const q = 480;
  const bytes = song({ conductor: [[0, B.tempo(120)], [0, B.marker('INTRO')], [8 * q, B.marker('DROP')]], cue: [[0, B.cc(1, 21, 10)], [q, B.cc(1, 21, 20)], [2 * q, B.on(1, 36, 127)], [2 * q + 1, B.off(1, 36)], [12 * q, B.on(1, 36, 127)], [12 * q + 1, B.off(1, 36)], [40 * q, B.on(1, 37, 127)], [40 * q + 1, B.off(1, 37)]] });
  const m = CM.parse(bytes, { offset: -2, duration: 10 });
  assert.equal(m.offset, -2);
  near(m.events[0].t, 4, 'beat 12 = 6 s - 2');
  assert.equal(m.events.length, 1);
  assert.equal(warning(m, 'EVENT_BEFORE_START').data.count, 3, 'the hit at 1 s - 2 and the two CCs');
  assert.equal(warning(m, 'EVENT_AFTER_END').data.count, 1);
  assert.deepEqual(m.lanes[0].points.map(p => [p.t, p.v]), [[0, 20]], 'the value in force at the song start carries');
  assert.deepEqual(m.sections.map(s => [s.name, s.t, s.end]), [['INTRO', 0, 2], ['DROP', 2, 10]]);
  const late = CM.parse(song({ cue: [[40 * q, B.on(1, 36, 127)], [40 * q + 1, B.off(1, 36)]] }));
  assert.ok(warning(late, 'LEAD_IN')); assert.equal(warning(late, 'LEAD_IN').data.where, '11:1');
  const fileOff = CM.parse(song({ conductor: [[0, B.textEv('cue-midi 0.1 offset=1.5')]], cue: [[0, B.on(1, 36, 127)], [1, B.off(1, 36)]] }));
  near(fileOff.events[0].t, 1.5, 'the file offset'); assert.equal(fileOff.declared, true);
  const userWins = CM.parse(song({ conductor: [[0, B.textEv('cue-midi 0.1 offset=1.5')]], cue: [[0, B.on(1, 36, 127)], [1, B.off(1, 36)]] }), { offset: 0 });
  near(userWins.events[0].t, 0, 'the reader option wins');
});

test('versions: newer minor (info), other major (warn), malformed', () => {
  const v = s => CM.parse(song({ conductor: [[0, B.marker(s)]], cue: [[0, B.on(1, 36, 1)], [1, B.off(1, 36)]] }));
  assert.equal(warning(v('#cue-midi=0.4'), 'VERSION_NEWER').level, 'info');
  assert.equal(warning(v('#cue-midi=1.0'), 'VERSION_MAJOR').level, 'warn');
  assert.ok(warning(v('#cue-midi=latest'), 'VERSION_BAD'));
  assert.equal(v('#cue-midi=0.4').sections.length, 0, 'the version line is not a section');
});

test('notes outside the map, reserved notes, unterminated notes, a cue point beside a marker, sysex and unknown chunks', () => {
  const m = CM.parse(B.smf({ format: 1, division: 480, extraChunks: [B.chunk('XTRA', [1, 2, 3])], tracks: [
    B.track([[0, B.cuePoint('car crash')], [0, B.marker('INTRO')], [0, B.sysex([0x43, 0x10, 0x4C])], [0, B.meta(0x21, [0])]]),
    B.track([[0, B.trackName('CUE')], [0, B.sysex([0x7E, 0x7F, 0x09, 0x01])], [0, B.on(1, 24, 100)], [1, B.off(1, 24)], [2, B.on(1, 24, 100)], [3, B.off(1, 24)], [3, B.on(1, 60, 100)], [4, B.off(1, 60)], [4, B.on(1, 45, 100)], [5, B.off(1, 45)], [480, B.on(1, 36, 100)], [500, [0xE0, 0, 64]], [600, [0xC0, 5]]], { endTick: 960 }),
  ] }));
  assert.equal(warning(m, 'NOTE_UNMAPPED').data.count, 2);
  assert.equal(warning(m, 'NOTE_UNMAPPED').data.name, 'C0 / C1');
  const slot = m.events.find(e => e.note === 60); assert.deepEqual([slot.kind, slot.slot, slot.id], ['target', 12, null], 'no manifest: a target slot, unchecked');
  assert.ok(warning(m, 'NOTE_RESERVED'));
  const un = warning(m, 'NOTE_UNTERMINATED'); assert.ok(un);
  near(m.events.find(e => e.id === 'hit').dur, 0.5, 'ended at the track end (tick 960)');
  assert.ok(warning(m, 'MARKER_SAME_TICK'), 'the cue point and the marker at tick 0 differ: the later wins');
  assert.ok(warning(m, 'CHUNK_UNKNOWN'));
  assert.equal(m.warnings.filter(w => w.code === 'MSG_IGNORED').length, 2);
  assert.equal(m.sections[0].name, 'INTRO');
});

test('time-code division (25 fps x 40 = milliseconds)', () => {
  const bytes = B.smf({ format: 1, division: { fps: 25, tpf: 40 }, tracks: [B.track([[0, B.tempo(120)], [2000, B.tempo(60)]]), B.track([[0, B.trackName('CUE')], [1500, B.on(1, 36, 127)], [1501, B.off(1, 36)], [3000, B.on(1, 37, 127)], [3001, B.off(1, 37)]])] });
  const m = CM.parse(bytes);
  assert.ok(warning(m, 'SMPTE_DIVISION')); assert.ok(m.ok);
  near(m.events[0].t, 1.5, 'tick 1500 = 1.5 s');
  near(m.events[1].t, 3.0, 'tempo does not change seconds');
  assert.deepEqual([m.events[1].bar, m.events[1].beat], [2, 2], '4 beats in 2 s at 120 + 1 beat at 60 = bar 2 beat 2');
});

test('broken input: not MIDI, JSON given as MIDI, format 2, truncated file', () => {
  assert.equal(CM.parse(new Uint8Array([1, 2, 3, 4, 5])).warnings[0].code, 'NOT_SMF');
  assert.equal(CM.parse(new TextEncoder().encode('  {"protocol":"cue-midi"}')).warnings[0].code, 'NOT_SMF_JSON');
  const f2 = CM.parse(B.smf({ format: 2, tracks: [B.track([])] })); assert.equal(f2.ok, false); assert.equal(f2.warnings[0].code, 'SMF_FORMAT2');
  const full = song({ cue: [[0, B.on(1, 36, 100)], [480, B.off(1, 36)], [960, B.on(1, 37, 100)], [1440, B.off(1, 37)]] });
  const cut = CM.parse(full.slice(0, full.length - 6));
  assert.ok(warning(cut, 'TRACK_TRUNCATED')); assert.ok(warning(cut, 'TRACK_COUNT') === undefined);
  assert.equal(cut.events[0].id, 'hit');
  assert.throws(() => CM.parse('nope'), TypeError);
});

test('JSON form: pos / beat / t, actions by name, lanes by param, null release; the parser output reloads unchanged', () => {
  const j = {
    protocol: 'cue-midi', version: '0.1', offset: 1,
    tempo: [{ beat: 0, bpm: 120 }, { pos: '3:1', bpm: 60 }], meter: [{ bar: 1, num: 4, den: 4 }, { bar: 3, num: 3, den: 4 }],
    sections: [{ pos: '1:1', name: 'INTRO' }, { pos: '3:1', name: 'DROP', params: { travel: 0.5 } }],
    events: [{ pos: '2:1', action: 'hit', v: 1 }, { t: 3, action: 'freeze', dur: 1 }, { pos: '3:2', action: 'pulse' }, { beat: 1, note: 37, vel: 64 }],
    lanes: [{ param: 'shatter', points: [{ pos: '1:1', v: 64 }, { pos: '3:1', v: null }] }, { cc: 21, points: [[2, 100]] }],
  };
  const m = CM.fromJSON(JSON.stringify(j), { manifest: LOGO });
  assert.ok(m.ok, JSON.stringify(m.warnings));
  assert.deepEqual(m.events.map(e => [e.id, +e.t.toFixed(6)]), [['burst', 1.5], ['hit', 3], ['freeze', 3], ['pulse', 6]]);
  assert.equal(m.meter[1].bar, 3); near(m.sections[1].t, 5, 'bar 3 = 1 + 8 beats at 120');
  near(CM.paramAt(m, 'shatter', 2, LOGO), 64 / 127 * 2, 'lane value'); assert.equal(CM.paramAt(m, 'shatter', 5.5, LOGO), null, 'released (no key either)');
  assert.equal(CM.paramAt(m, 'travel', 5.5, LOGO), 0.5);
  const again = CM.fromJSON(JSON.parse(JSON.stringify(m)), { manifest: LOGO });
  assert.deepEqual(again.events.map(e => [e.id, e.t]), m.events.map(e => [e.id, e.t]));
  assert.deepEqual(again.sections.map(s => [s.name, s.t]), m.sections.map(s => [s.name, s.t]));
  // and an SMF parse reloads with the same times (t is song time: the offset is not applied twice)
  const p = CM.parse(song({ conductor: [[0, B.tempo(100)], [0, B.marker('INTRO')]], cue: [[960, B.on(1, 36, 127)], [961, B.off(1, 36)]] }), { offset: 2 });
  const r = CM.fromJSON(JSON.stringify(p));
  assert.deepEqual(r.events.map(e => e.t), p.events.map(e => e.t)); near(r.events[0].t, 2 + 1.2, 'two beats at 100 + 2');
  const bad = CM.fromJSON('{"protocol":"x","events":[{"t":1,"action":"nope"}]}');
  assert.ok(warning(bad, 'JSON_PROTOCOL')); assert.ok(warning(bad, 'JSON_ENTRY'));
  assert.equal(CM.fromJSON('{oops').warnings[0].code, 'JSON_PARSE');
});

test('hitsIn returns the momentary triggers of one frame, not the held ones', () => {
  const m = CM.parse(song({ cue: [[480, B.on(1, 36, 127)], [481, B.off(1, 36)], [480, B.on(1, 40, 127)], [960, B.off(1, 40)], [960, B.on(1, 43, 127)], [961, B.off(1, 43)], [500, B.on(1, 38, 127)], [501, B.off(1, 38)]] }));
  assert.deepEqual(CM.hitsIn(m, 0.4, 0.5).map(e => e.id), ['hit']);
  assert.deepEqual(CM.hitsIn(m, 0.5, 0.6).map(e => e.id), ['flash']);
  assert.deepEqual(CM.hitsIn(m, 0.6, 2).map(e => e.id), [], 'note 43 is reserved: no id');
});

test('every warning code has an English message and the parser output is plain JSON', () => {
  const m = CM.parse(song({ cue: [[0, B.on(1, 99, 1)], [1, B.off(1, 99)]] }));
  for (const w of m.warnings) { assert.ok(w.msg && !w.msg.startsWith('undefined'), w.code); assert.ok(CM.MESSAGES[w.code], w.code); }
  assert.doesNotThrow(() => JSON.stringify(m));
  assert.equal(CM.noteName(36, 3), 'C1'); assert.equal(CM.noteName(36, 4), 'C2'); assert.equal(CM.noteName(60, 3), 'C3');
});

test('the example: the MIDI file and the JSON form describe the same show', async () => {
  const { readFileSync, existsSync } = await import('node:fs');
  const dir = new URL('../example/', import.meta.url);
  if (!existsSync(new URL('cue-example.mid', dir))) return; // node example/make-example.mjs writes them
  const m = CM.parse(readFileSync(new URL('cue-example.mid', dir)), { manifest: LOGO });
  const j = CM.fromJSON(readFileSync(new URL('cue-example.json', dir), 'utf8'), { manifest: LOGO });
  assert.ok(m.ok && j.ok);
  assert.deepEqual(m.warnings.map(w => w.code), [], JSON.stringify(m.warnings));
  assert.equal(m.events.length, j.events.length);
  for (const [note, id] of [[48, 'pulse'], [49, 'ring'], [50, 'spark']]) assert.equal(m.events.find(e => e.note === note)?.id, id);
  m.events.forEach((e, i) => { near(e.t, j.events[i].t, `event ${i}`, 1e-4); assert.equal(e.id, j.events[i].id); });
  assert.deepEqual(m.sections.map(s => s.name), ['INTRO', 'BUILD', 'DROP', 'BREAK', 'DROP', 'OUTRO']);
  assert.deepEqual(m.meter.map(x => x.bar), [1, 17, 21]);
  const b = CM.parse(readFileSync(new URL('broken-example.mid', dir)), { manifest: LOGO });
  for (const c of ['METER_OFF_BAR', 'NOTE_UNMAPPED', 'NOTE_RESERVED', 'HELD_ZERO_LENGTH', 'NOTE_TARGET_UNDECLARED', 'NOTE_UNTERMINATED', 'CC_RESERVED', 'MARKER_TOKEN', 'KEY_BAD_VALUE', 'LEAD_IN', 'NO_TEMPO', 'CC_IGNORED', 'MARKER_UNKNOWN_NAME']) assert.ok(warning(b, c), c);
});
