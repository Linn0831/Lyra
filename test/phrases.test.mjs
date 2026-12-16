// Phrases and sections (src/js/70-phrases.js, 71-phrase-strip.js): the detection on a made-up song whose sections are known,
// calibration by hand / by MCP that survives a new detection, the downbeat, cue-midi markers, the phrase file in and out
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPage } from '../mcp/test/page-harness.mjs';
import { structuredSong } from '../tools/synth.mjs';

const S = structuredSong(), near = (a, b, tol) => Math.abs(a - b) <= tol;
let P = null;
async function page() { // one analysed page for the file (the analysis takes about a second)
  if (!P) { P = await loadPage(); P.world.sound = { getChannelData: () => S.samples, sampleRate: S.sr, numberOfChannels: 1, duration: S.duration }; P.withSong('made-up.wav'); }
  P.run(`phrApply(song, { op: 'reset' }, 'manual')`); return P;
}

test('the detection finds the made-up song\'s sections, their roles, the tempo and the phrase length', async () => {
  const p = await page(), v = p.run('B = window.lyraBridge; B.phrases()');
  assert.ok(near(v.bpm, S.bpm, 1), `tempo ${v.bpm}`); assert.equal(v.phrase_bars, 8); assert.equal(v.meter, '4/4');
  assert.equal(v.sections.length, S.truth.length, JSON.stringify(v.sections.map(c => c.t)));
  v.sections.forEach((c, i) => { assert.ok(near(c.t, S.truth[i].t, 0.5 * 60 / S.bpm), `section ${i} at ${c.t}, truth ${S.truth[i].t}`); assert.equal(c.role, S.truth[i].role); });
  assert.deepEqual(Array.from(v.sections, c => c.label), ['Intro', 'Build', 'Drop 1', 'Break', 'Drop 2', 'Outro']);
  assert.equal(v.sections[2].pos, '17.1.1');
  for (const b of v.boundaries) { assert.ok(b.confidence > 0 && b.confidence <= 1); assert.equal(b.source, 'auto'); }
  assert.ok(v.phrases.length >= 7 && v.phrases.every(ph => ph.end > ph.t));
});

test('edits by hand and by MCP survive a new detection; a deleted line stays deleted', async () => {
  const p = await page(), B = 'window.lyraBridge';
  const v0 = p.run(`${B}.phrases()`), drop1 = v0.sections[2];
  let v = p.run(`${B}.phraseEdit({ ops: [{ op: 'add', t: '13.1.1', kind: 'section', role: 'main', label: 'Hook' }, { op: 'set', at: ${drop1.t}, label: 'Big drop' }] })`);
  const hook = v.boundaries.find(b => b.label === 'Hook'); assert.equal(hook.source, 'mcp'); assert.equal(hook.pos, '13.1.1'); assert.equal(hook.kind, 'section');
  assert.equal(v.sections.find(c => c.t === drop1.t).label, 'Big drop');
  v = p.run(`phrApply(song, [{ op: 'move', at: '33.1.1', t: '35.1.1' }, { op: 'delete', at: '41.1.1' }], 'manual')`);
  assert.ok(v.boundaries.some(b => b.pos === '35.1.1' && b.source === 'manual' && b.kind === 'section'));
  assert.ok(!v.boundaries.some(b => b.pos === '41.1.1'), 'deleted');
  v = p.run(`${B}.phraseEdit({ ops: [{ op: 'redetect' }] })`);
  assert.ok(v.boundaries.some(b => b.label === 'Hook') && v.boundaries.some(b => b.pos === '35.1.1' && b.source === 'manual'));
  assert.ok(!v.boundaries.some(b => b.pos === '41.1.1') && !v.boundaries.some(b => b.pos === '33.1.1'), 'stays deleted, stays moved');
  assert.throws(() => p.run(`phrApply(song, { op: 'delete', id: 'start' })`), /stays/);
  assert.throws(() => p.run(`phrApply(song, { op: 'add', t: 'soon' })`), /a time is/);
});

test('the downbeat can be set, and the bar lines follow it', async () => {
  const p = await page(), beat = 60 / S.bpm;
  let v = p.run(`phrApply(song, { op: 'downbeat', t: ${beat} })`);
  assert.ok(near(v.downbeat.t % (4 * beat), beat, 0.02), `downbeat ${v.downbeat.t}`); assert.equal(v.downbeat.source, 'mcp');
  v = p.run(`phrApply(song, { op: 'downbeat', t: 'auto' })`); assert.ok(v.downbeat.t < 0.05); assert.equal(v.downbeat.source, 'auto');
  v = p.run(`phrApply(song, { op: 'phrase_bars', bars: 4 })`); assert.equal(v.phrase_bars, 4); assert.equal(v.phrase_bars_source, 'set');
});

test('cue-midi markers come in as sections, and the phrase file goes out and back in', async () => {
  const p = await page();
  let v = p.run(`phrImport(song, JSON.stringify({ protocol: 'cue-midi', version: '0.1', bpm: ${S.bpm}, sections: [{ t: 0, name: 'INTRO' }, { t: ${S.truth[2].t}, name: 'DROP' }, { t: ${S.truth[3].t + 4 * S.bar}, name: 'VERSE' }] })).view`);
  const cue = v.boundaries.filter(b => b.source === 'cue'); assert.ok(cue.length >= 2, JSON.stringify(cue));
  assert.ok(v.sections.some(c => c.label.startsWith('Verse') && c.role === 'main'));
  const file = p.run('JSON.stringify(phrView(song))');
  p.run(`phrApply(song, { op: 'reset' })`); assert.ok(!p.run('phrView(song)').boundaries.some(b => b.source === 'cue'));
  v = p.run(`phrImport(song, ${JSON.stringify(file)}).view`);
  assert.deepEqual(Array.from(v.boundaries.filter(b => b.source === 'cue'), b => b.t), Array.from(cue, b => b.t));
  assert.throws(() => p.run(`phrImport(song, '{"hello":1}')`), /not a phrase file/);
});

test('times as seconds, minutes:seconds or bar.beat.sixteenth, and where a moment sits', async () => {
  const p = await page(), bar = 240 / S.bpm;
  const [a, b, c] = p.run(`[songTime('3.1.1'), songTime({ bar: 3, beat: 3 }), songTime('1:05')]`);
  assert.ok(near(a, 2 * bar, 0.02)); assert.ok(near(b - a, bar / 2, 0.01)); assert.equal(c, 65);
  const at = p.run(`window.lyraBridge.at({ t: '18.3.1' })`);
  assert.equal(at.pos, '18.3.1'); assert.equal(at.section, 'Drop 1'); assert.equal(at.role, 'drop'); assert.equal(at.bar_in_phrase, 1);
});

test('the crossfade can be set in bars of the ending song, and its dip limited', async () => {
  const p = await page();
  assert.equal(p.run(`opt.xfunit`), 's'); assert.equal(p.run('xfLen(song)'), 8); assert.equal(p.run('xfFloor()'), 0); // (the defaults: 8 s, a full fade)
  const F = p.run(`opt.xfunit = 'bar'; opt.xfbars = 4; xfLen(song)`), k = p.run(`barOfT(song.dur - xfLen(song), song.map)`);
  assert.ok(F >= 3.5 * S.bar && F < 4.6 * S.bar, `fade ${F}`);
  assert.ok(Math.abs(k - Math.round(k)) < 0.01, `starts on a downbeat (bar ${k})`);
  assert.ok(Math.abs(p.run(`opt.xfdip = 6; xfFloor()`) - 0.501) < 0.01);
  assert.deepEqual(['xfunit', 'xfbars', 'xfdip'].map(k => p.run(`pFix('${k}', '${{ xfunit: 'bars?', xfbars: '40', xfdip: '-3' }[k]}')`)), ['s', 32, 0]);
  p.run(`opt.xfunit = 's'; opt.xfdip = 60`);
});

test('the subject sits in the middle with the logo layer, pushed by the kick and at each section start (a drop the most)', async () => {
  const p = await page(), bar = 240 / S.bpm, at = role => p.run(`phrView(song).sections.find(c => c.role === '${role}').t`);
  const dropT = at('drop'), breakT = at('break');
  assert.ok(p.run(`subjPush(${dropT + 0.01})`) > 0.08, 'a drop pushes it in');
  assert.ok(p.run(`subjPush(${breakT + 0.01})`) < 0, 'a break draws it back');
  assert.equal(p.run(`subjPush(${dropT + 1.2 * bar})`), 0, 'settled after a bar');
  assert.equal(p.run(`subjPush(0.01)`), 0, 'nothing at the song\'s start');
  p.run(`subjUse(mk(400, 200), 'logo.png', 'own'); opt.subjpulse = 1; opt.subjsize = 1000; T = themes.dark; F = features(${dropT + 0.01});
    globalThis.__s = []; globalThis.__d = []; ctx.scale = (a, b) => __s.push(a); ctx.drawImage = (im, ...a) => __d.push(a); subject();`);
  assert.deepEqual(Array.from(p.run('__d[0]')), [-500, -250, 1000, 500]);
  assert.ok(p.run('__s[0]') > 1.08, `scale ${p.run('__s[0]')}`);
  p.run(`opt.subj = 'off'; __d = []; subject()`); assert.equal(p.run('__d.length'), 0);
  const B = 'window.lyraBridge', info = await p.run(`${B}.subject({})`);
  assert.equal(info.name, 'logo.png'); assert.equal(info.shown, false); assert.equal(info.from, 'own');
  const gone = await p.run(`opt.subj = 'on'; ${B}.subject({ clear: true })`); assert.equal(gone.name, null); assert.equal(gone.shown, false);
});

test('the per-frame data carries the sections, phrases and lyric lines', async () => {
  const p = await page(), d = p.run(`brData({ fps: 10, from: 0, to: song.dur, bands: 8 })`);
  assert.deepEqual(Array.from(d.events.sections, e => e[2]), ['intro', 'build', 'drop', 'break', 'drop', 'outro']);
  assert.equal(d.meta.sections.length, 6); assert.equal(d.meta.phrase_bars, 8);
  const at = sec => Math.round(sec * 10), drop = d.events.sections[2][0];
  assert.equal(d.channels.section[at(drop) + 2], 3); assert.equal(d.channels.section[2], 1);
  assert.equal(d.channels.bar_in_phrase[at(drop) + 2], 1); assert.ok(d.channels.phrase_phase[at(drop) + 2] < 0.05);
  assert.ok(d.events.phrases.length >= 6); assert.deepEqual(Array.from(d.events.lyrics), []);
});

test('lyrics in several languages: the original, then its reading, then the translation; .srt in, .ass and .srt out', async () => {
  const p = await page(), B = 'window.lyraBridge';
  await p.run(`${B}.lyricsImport({ name: 'made-up.lrc', text: '[00:01.00]星を見た\\n[00:05.00]夜の歌\\n' })`);
  await p.run(`${B}.lyricsImport({ name: 'made-up.en.srt', lang: 'en', source: 'translated', text: '1\\n00:00:01,050 --> 00:00:03,000\\nThe star I saw\\n\\n2\\n00:00:05,000 --> 00:00:07,000\\nA song of night\\n' })`);
  await p.run(`${B}.lyricsImport({ name: 'made-up.ja-Latn.lrc', lang: 'ja-latn', source: 'transcribed', text: '[00:01.00]hoshi wo mita\\n[00:05.00]yoru no uta\\n' })`);
  let v = await p.run(`${B}.lyrics({ lines: true })`);
  assert.deepEqual(Array.from(v.lines[0].shown), ['星を見た', 'hoshi wo mita', 'The star I saw']); // (the reading in the middle though it came in last)
  assert.deepEqual(Array.from(v.tracks, t => [t.lang, t.source, t.lines]).sort(), [['en', 'translated', 2], ['ja-Latn', 'transcribed', 2]]);
  assert.equal(p.run('opt.lshow + " " + opt.lscale'), '3 65');
  p.run(`opt.lorder = 'main,en'; opt.lshow = 2`); v = await p.run(`${B}.lyrics({ lines: true })`);
  assert.deepEqual(Array.from(v.lines[1].shown), ['夜の歌', 'A song of night']);
  p.run(`opt.lorder = ''; opt.lshow = 3`);
  v = await p.run(`${B}.lyricsEdit({ ops: [{ op: 'wanted', langs: ['ja-Latn', 'en', 'zh-hans'] }, { op: 'shift', lang: 'en', beats: 1 }, { op: 'export', lang: 'en', format: 'ass' }, { op: 'export', format: 'srt' }] })`);
  assert.deepEqual(Array.from(v.missing), ['zh-Hans']);
  assert.equal(v.tracks.find(t => t.lang === 'en').shift_ms, Math.round(60000 / p.run('song.map.bpm')));
  assert.match(v.files['en.ass'], /Dialogue: 0,0:00:01\.05,[^\n]*The star I saw/);
  assert.match(v.files['main.srt'], /00:00:01,000 --> 00:00:05,000\r?\n星を見た/);
  const d = p.run(`brData({ fps: 10, from: 0, to: 8, bands: 8 })`);
  assert.deepEqual(Array.from(d.events.lyrics[0]).slice(2), ['星を見た', 'hoshi wo mita']); // (the English line now starts a beat later, on a line of its own)
  // the rows and the dimmed next line stay clear of the beat bar, which moves down for them (a 1920x1080 check found them on top of it)
  for (const [size, show] of [['m', 3], ['l', 4], ['s', 2]]) {
    p.run(`opt.lyr = 1; opt.lpos = 'low'; opt.lsize = '${size}'; opt.lshow = ${show}; LY.cur.blk = null; T = themes.dark; F = features(1.4); globalThis.__y = [];
      globalThis.__songT = songT; songT = () => 1.4; ctx.fillText = (s, x, y) => __y.push(y); lyrLayer(); songT = __songT;`);
    const bot = Math.max(...p.run('__y')) + 0.3 * p.run(`LYSZ[opt.lsize]`), barTop = p.run('lyrBlock().barY') - 34;
    assert.ok(bot < barTop, `${size}/${show}: lyrics end at ${bot.toFixed(0)}, the bar starts at ${barTop}`);
    assert.ok(p.run('lyrBlock().barY') + 74 <= 1440, 'the bar stays on screen');
  }
  p.run(`opt.lsize = 'm'; opt.lshow = 3; LY.cur.blk = null`);
  await p.run(`${B}.lyricsEdit({ ops: [{ op: 'remove', lang: 'en' }, { op: 'remove', lang: 'ja-Latn' }] })`);
  assert.equal(p.run(`LY.cur.blk = null; lyrBlock().barY`), 1206, 'one row: the bar where it always was');
});
