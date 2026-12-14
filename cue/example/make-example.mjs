// make-example.mjs - writes the example show twice, as a MIDI file and in the JSON form (same cues), plus a
// deliberately broken MIDI file for the checker. Run from the cue folder: node example/make-example.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as B from '../test/smf-build.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const PPQ = 480;
// the meter map: [bar, num, den]; bars -> ticks walks it
const METER = [[1, 4, 4], [17, 3, 4], [21, 4, 4]];
const TEMPO = [['1:1', 120], ['9:1', 140]];
function tickOf(pos) { // "BAR:BEAT" (beat 1-based, fractions allowed) -> ticks
  const [bar, beat = 1] = String(pos).split(':').map(Number);
  let tick = 0;
  for (let i = 0; i < METER.length; i++) {
    const [b0, num, den] = METER[i], b1 = i + 1 < METER.length ? METER[i + 1][0] : Infinity, perBar = num * PPQ * 4 / den;
    if (bar < b1) return Math.round(tick + (bar - b0) * perBar + (beat - 1) * PPQ * 4 / den);
    tick += (b1 - b0) * perBar;
  }
}
const MARKERS = [['1:1', 'INTRO'], ['5:1', 'BUILD'], ['9:1', 'DROP sens=1.4'], ['17:1', 'BREAK'], ['21:1', 'DROP 2 shatter=1.6'], ['29:1', 'OUTRO'], ['33:1', 'END']];
// notes: [pos, note, velocity, length in beats]
const NOTES = [['9:1', 36, 127, 0.25], ['9:1', 37, 127, 0.25], ['9:1', 38, 100, 0.25], ['16:3', 40, 127, 2], ['17:1', 41, 100, 4], ['20:3', 39, 110, 0.25], ['21:1', 36, 127, 0.25], ['21:1', 38, 90, 0.25], ['32:1', 42, 127, 4]];
for (let bar = 10; bar <= 16; bar++) { NOTES.push([`${bar}:1`, 36, 100 + (bar % 2) * 20, 0.25]); NOTES.push([`${bar}:3`, bar % 2 ? 48 : 49, 110, 0.25]); if (bar % 2 === 0) NOTES.push([`${bar}:2.5`, 50, 90, 0.25]); }
for (let bar = 22; bar <= 28; bar++) { NOTES.push([`${bar}:1`, 36, 115, 0.25]); NOTES.push([`${bar}:3`, 37, 100, 0.25]); NOTES.push([`${bar}:3`, bar % 2 ? 49 : 48, 120, 0.25]); }
// controller lanes: [cc, [[pos, value], ...]]
const ramp = (from, to, v0, v1, stepBeats) => { // a line drawn as discrete steps, as a DAW's line tool writes it
  const out = [], t0 = tickOf(from), t1 = tickOf(to), step = stepBeats * PPQ;
  for (let t = t0; t <= t1; t += step) out.push([t, Math.round(v0 + (v1 - v0) * (t - t0) / (t1 - t0))]);
  return out;
};
const LANES = [
  [20, [[tickOf('1:1'), 64]]],
  [24, [[tickOf('1:1'), 40], ...ramp('5:1', '9:1', 40, 127, 0.25), [tickOf('9:2'), 80], [tickOf('17:1'), 30], [tickOf('21:1'), 100]]],
  [21, [[tickOf('1:1'), 127], ...ramp('29:1', '33:1', 127, 0, 0.5)]],
];

// ---------- the MIDI file: a conductor track (tempo, meter, markers) and the CUE track ----------
const conductor = [[0, B.trackName('Example song')], [0, B.marker('#cue-midi=0.1')]];
for (const [pos, bpm] of TEMPO) conductor.push([tickOf(pos), B.tempo(bpm)]);
for (const [bar, num, den] of METER) conductor.push([tickOf(`${bar}:1`), B.timeSig(num, den)]);
for (const [pos, text] of MARKERS) conductor.push([tickOf(pos), B.marker(text)]);
const cue = [[0, B.trackName('CUE')]];
for (const [pos, note, vel, beats] of NOTES) { const t = tickOf(pos); cue.push([t, B.on(1, note, vel)], [t + Math.round(beats * PPQ), B.off(1, note)]); }
for (const [n, pts] of LANES) for (const [t, v] of pts) cue.push([t, B.cc(1, n, v)]);
const end = tickOf('33:1');
const mid = B.smf({ format: 1, division: PPQ, tracks: [B.track(conductor, { endTick: end }), B.track(cue, { runningStatus: true, endTick: end })] });
writeFileSync(here + 'cue-example.mid', mid);

// ---------- the same show in the JSON form (musical positions; times follow from the tempo map) ----------
const posOfTick = tick => { // ticks -> "BAR:BEAT"
  let t0 = 0;
  for (let i = 0; i < METER.length; i++) {
    const [b0, num, den] = METER[i], b1 = i + 1 < METER.length ? METER[i + 1][0] : Infinity, perBar = num * PPQ * 4 / den;
    if (tick < t0 + (b1 - b0) * perBar) { const bars = Math.floor((tick - t0) / perBar); const beat = 1 + ((tick - t0) - bars * perBar) / (PPQ * 4 / den); return `${b0 + bars}:${+beat.toFixed(4)}`; }
    t0 += (b1 - b0) * perBar;
  }
};
const json = {
  protocol: 'cue-midi', version: '0.1', title: 'cue-midi example',
  offset: 0,
  tempo: TEMPO.map(([pos, bpm]) => ({ pos, bpm })),
  meter: METER.map(([bar, num, den]) => ({ bar, num, den })),
  sections: MARKERS.map(([pos, text]) => ({ pos, name: text })),
  events: NOTES.map(([pos, note, vel, beats]) => {
    const t = tickOf(pos), e = { pos, note, vel };
    if ([40, 41, 42].includes(note)) e.endPos = posOfTick(t + Math.round(beats * PPQ));
    return e;
  }).sort((a, c) => tickOf(a.pos) - tickOf(c.pos) || a.note - c.note),
  lanes: LANES.map(([n, pts]) => ({ cc: n, points: pts.map(([t, v]) => [posOfTick(t), v]).map(([pos, v]) => ({ pos, v })) })),
};
writeFileSync(here + 'cue-example.json', JSON.stringify(json, null, 1).replace(/\n/g, '\r\n') + '\r\n');

// ---------- a broken file: the usual mistakes, for the checker ----------
const bq = PPQ;
const broken = B.smf({ format: 1, division: bq, tracks: [
  B.track([[0, B.trackName('Broken example')], [0, B.timeSig(4, 4)], [tickOf('9:1'), B.marker('Chorus')], [tickOf('11:1'), B.marker('Drop 2 sens=loud 4th')], [tickOf('11:3'), B.timeSig(3, 4)]]),
  B.track([[0, B.trackName('CUE')], [0, B.cc(1, 7, 100)], [0, B.cc(1, 10, 64)],
    [tickOf('9:1'), B.on(1, 30, 100)], [tickOf('9:1') + 120, B.off(1, 30)],
    [tickOf('9:3'), B.on(1, 45, 100)], [tickOf('9:3') + 120, B.off(1, 45)],
    [tickOf('10:1'), B.on(1, 40, 100)], [tickOf('10:1'), B.off(1, 40)],
    [tickOf('10:1'), B.cc(1, 22, 90)], [tickOf('10:2'), B.on(1, 61, 100)], [tickOf('10:2') + 100, B.off(1, 61)],
    [tickOf('12:1'), B.on(1, 36, 120)]], { endTick: tickOf('13:1') }),
  B.track([[0, B.trackName('Bass')], [0, B.on(2, 40, 100)], [bq, B.off(2, 40)]]),
] });
writeFileSync(here + 'broken-example.mid', broken);
console.log(`wrote cue-example.mid (${mid.length} bytes), cue-example.json, broken-example.mid (${broken.length} bytes)`);
