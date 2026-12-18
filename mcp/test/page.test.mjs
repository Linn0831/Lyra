// The player's script interface for the MCP server (window.lyraBridge: status ... videoPart), run on the page's own code.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPage, SR } from './page-harness.mjs';

const B = p => p.world.lyraBridge;
const plain = x => JSON.parse(JSON.stringify(x)); // (objects from the page's realm)

test('status, describe and set', async () => {
  const p = await loadPage(), b = B(p);
  for (const k of ['status', 'describe', 'set', 'pack', 'audio', 'pause', 'stop', 'still', 'begin', 'next', 'end', 'video', 'videoPart']) assert.equal(typeof b[k], 'function', k);
  let st = b.status();
  assert.equal(st.song, null); assert.equal(st.exporting, false); assert.equal(st.failed, ''); assert.equal(st.theme, 'dark');
  p.withSong();
  st = b.status();
  assert.equal(st.song.file, 'test-song.wav'); assert.equal(st.song.duration, 5); assert.equal(st.song.sample_rate, SR);
  assert.equal(st.song.meter, '4/4'); assert.ok(Math.abs(st.song.bpm - 120) < 3, `bpm ${st.song.bpm}`);
  const d = b.describe();
  for (const k of ['meter', 'bpm', 'sens', 'disc', 'lyr', 'fx', 'meters']) assert.ok(d.options[k] && 'value' in d.options[k] && 'default' in d.options[k], k);
  assert.deepEqual(plain(d.options.sens.range), [0.25, 4]); assert.deepEqual(plain(d.options.disc.choices), ['corner', 'dial', 'behind', 'off']);
  assert.deepEqual(plain(d.sizes), [1080, 1440, 2160]); assert.ok(d.channels.kick);
  const r = b.set({ theme: 'light', sens: 9, disc: 'behind', nope: 1, hist: 0 });
  assert.deepEqual(plain(r.set), { theme: 'light', sens: 4, disc: 'behind' }); assert.deepEqual(plain(r.skipped), ['nope', 'hist']);
  assert.equal(b.status().theme, 'light'); assert.equal(b.describe().options.sens.value, 4);
});

test('pack: the data, its companion and the names, as the PNG export writes them', async () => {
  const p = (await loadPage()).withSong(), b = B(p);
  const pk = b.pack({ fps: 30, from: 1, to: 3, w: 1920, h: 1080, only: 'logo', clear: true, bands: 8 });
  assert.equal(pk.frames, 60);
  assert.match(pk.folder, /^test-song_.*1080p30_logo$/);
  const data = JSON.parse(pk.data), info = JSON.parse(pk.info);
  assert.equal(data.meta.frames, 60); assert.equal(data.channels.kick.length, 60); assert.equal(data.meta.bands.count, 8);
  assert.deepEqual(info.meta, data.meta); assert.equal(info.meta.files.count, 60); assert.equal(info.meta.files.layers, 'logo');
  for (const k of ['data', 'info', 'audio', 'frames']) assert.equal(typeof pk.names[k], 'string', k);
  assert.match(pk.names.frames, /#{6}\.png$/);

  // the panel's PNG export writes the same files (through a .zip here: no folder picker in this stand-in)
  p.run(`brZip = (f => () => { const z = f(), add = z.add; window.__zip = {}; z.add = (n, d) => { window.__zip[n] = new TextDecoder().decode(d); add(n, d); }; return z; })(brZip);
    xo.res = '1080'; xo.fps = '30'; xo.range = 'inout'; xpIn = 1; xpOut = 3; brO.only = 'logo'; brO.bands = '8';`);
  await p.run('brFrames({ zip: true })');
  const zip = p.world.__zip, names = Object.keys(zip);
  assert.equal(p.world.__bridge.frames, 60);
  assert.equal(zip[pk.names.data], pk.data); assert.equal(zip[pk.names.info], pk.info);
  assert.ok(names.includes(pk.names.audio));
  assert.equal(names.filter(n => n.endsWith('.png')).length, 60);
  assert.ok(names.includes(pk.names.frames.replace('######', '000001')) && names.includes(pk.names.frames.replace('######', '000060')));
});

test('pictures: a sequence in order, a still, and the page is free again after', async () => {
  const p = (await loadPage()).withSong(), b = B(p);
  assert.deepEqual(plain(b.begin({ width: 1280, layers: 'around', background: 'clear' })), { width: 1280, height: 720, shape: 'wide' });
  assert.equal(b.status().exporting, true); assert.equal(b.status().sequence, true);
  assert.throws(() => b.begin({}), /busy/);
  const a = Buffer.from(b.next(1).split(',')[1], 'base64').toString(), c = Buffer.from(b.next(1.5, 'jpeg').split(',')[1], 'base64').toString();
  assert.match(a, /^image\/png 1280x720/); assert.match(c, /^image\/jpeg 1280x720/);
  b.end();
  assert.equal(b.status().exporting, false); assert.equal(p.run('xp'), null);
  const s = Buffer.from(b.still({ t: 2, width: 960, type: 'jpeg' }).split(',')[1], 'base64').toString();
  assert.match(s, /^image\/jpeg 960x540/);
  const draws = () => +/#(\d+)/.exec(Buffer.from(b.still({ t: 2, width: 540, shape: 'tall' }).split(',')[1], 'base64').toString())[1];
  p.run('NOW = null'); const bare = draws(); p.run("NOW = { title: 'A title', artist: 'Someone', album: '', cover: null }");
  assert.ok(draws() > bare + 8, 'a tall picture has the title and artist above'); // (tallHead)
  assert.equal(b.status().exporting, false);
  assert.throws(() => { p.run('song = null'); b.begin({}); }, /no song/);
});

test('sound, data and the video export without an encoder', async () => {
  const p = (await loadPage()).withSong(), b = B(p);
  const w = b.audio({ from: 1, to: 2 });
  assert.equal(w.length, 44 + SR * 6);
  assert.equal(String.fromCharCode(...w.slice(0, 4)), 'RIFF'); assert.equal(new DataView(w.buffer).getUint32(24, true), SR);
  const d = b.data({ fps: 10, from: 0, to: 5, bands: 8 });
  assert.equal(d.channels.energy.length, 50); assert.ok(d.events.bars.length >= 2);
  await assert.rejects(b.video({ size: 1080, fps: 30, from: 0, to: 1 }), /H\.264/); // (no VideoEncoder in this stand-in: the page's own message)
  assert.equal(b.status().exporting, false);
  await assert.rejects(b.video({ size: 2160, fps: 60, quality: 3, from: 0, to: 5 * 60 }), /./); // (5 s song: clamped, then no encoder)
  b.stop(); b.pause();
});

test('XFD: the parts, their fades, the mixed sound, the switch halfway through a fade, and the export without an encoder', async () => {
  const p = (await loadPage()).withSong(), b = B(p);
  const pl = plain(b.xfdPlan({ parts: [{ from: 0, to: 2 }, { from: 1, to: 3 }, { from: 2, to: 4 }], fade_bars: 1 })); // (120 BPM: a bar is 2 s; a fade at most a third of a part)
  assert.ok(Math.abs(pl.parts[0].fade - 2 / 3) < 1e-3 && Math.abs(pl.parts[1].at - 4 / 3) < 1e-3 && Math.abs(pl.parts[2].at - 8 / 3) < 1e-3, JSON.stringify(pl));
  assert.equal(pl.parts[2].fade, 0); assert.ok(Math.abs(pl.dur - 14 / 3) < 1e-3, JSON.stringify(pl));
  const hook = plain(b.xfdPlan({ parts: [{ bars: 1 }, { bars: 1 }] }));
  assert.ok(hook.parts[0].to - hook.parts[0].from > 1.9 && hook.parts[0].to - hook.parts[0].from < 2.1, JSON.stringify(hook)); // (the loudest bar)
  const m = plain(p.run(`(() => { const one = { ...song, chL: new Float32Array(song.chL.length).fill(1), chR: new Float32Array(song.chR.length).fill(1) };
    const plan = xfdPlan([{ s: one, from: 0, to: 2 }, { s: one, from: 1, to: 3 }], 1), [L] = xfdMix(plan, song.sr), sr = song.sr, f = plan.parts[0].fade;
    const at = x => L[Math.round(x * sr)]; return { n: L.length, dur: plan.dur, start: at(0), one: at(1), mid: at(2 - f / 2), end: at(plan.dur - 0.001) }; })()`));
  assert.equal(m.n, Math.round(m.dur * SR)); assert.ok(m.start < 0.01 && Math.abs(m.one - 1) < 1e-6 && Math.abs(m.mid - Math.SQRT2) < 0.01 && m.end < 0.05, JSON.stringify(m)); // (equal power: √2 for the same sound twice)
  const sw = plain(p.run(`(() => { const a = song, z = { ...song, name: 'other.wav', tg: null }, plan = xfdPlan([{ s: a, from: 0, to: 2 }, { s: z, from: 1, to: 3 }], 1), tl = xfdTimeline(plan, 'x.mp4'), f = plan.parts[0].fade;
    const r = [tl.at(0.5), song === a, tl.at(2 - f / 2 - 0.01), song === a, tl.at(2 - f / 2 + 0.01), song === z, NOW.title]; tl.done(); r.push(song === a); return r; })()`));
  assert.deepEqual([sw[1], sw[3], sw[5], sw[6], sw[7]], [true, true, true, 'other', true], JSON.stringify(sw)); // (the next song from the middle of the fade, at its own time)
  assert.ok(Math.abs(sw[0] - 0.5) < 1e-9 && Math.abs(sw[4] - (1 + 0.01 + 2 / 3 / 2)) < 1e-6, JSON.stringify(sw));
  await assert.rejects(b.xfd({ parts: [{ name: 'test-song.wav' }] }), /two parts/);
  await assert.rejects(b.xfd({ parts: [{ name: 'test-song.wav' }, { name: 'nope.wav' }] }), /part 2: no song "nope\.wav"/);
  const keep = p.run('song');
  await assert.rejects(b.xfd({ parts: [{ name: 'test-song.wav', bars: 1 }, { name: 'test-song.wav', from: 1, to: 3 }], size: 1080, shape: 'tall' }), /H\.264/); // (no VideoEncoder in this stand-in)
  assert.equal(p.run('song'), keep); assert.equal(b.status().exporting, false); assert.equal(p.run('xo.shape'), 'wide');
});

test('XFD for people: a part from a bar or a time, the parts it got, the list as lines, busy and errors', async () => {
  const p = (await loadPage()).withSong(), b = B(p);
  const r = plain(await p.run(`xfdMake({ parts: [{ name: 'test-song.wav', at: '2', bars: 1 }, { name: 'test-song.wav', at: '0:01', bars: 1 }, { name: 'test-song.wav', at: '1.3.1' }], fade_bars: 0 }, false)`));
  const bar2 = p.run(`songTime('2.1.1')`), b13 = p.run(`songTime('1.3.1')`); // (120 BPM in 4/4: a bar is 2 s)
  assert.ok(Math.abs(r.parts[0].from - bar2) < 1e-3 && Math.abs(r.parts[0].to - r.parts[0].from - 2) < 0.01, JSON.stringify(r));
  assert.ok(Math.abs(r.parts[1].from - 1) < 1e-3 && Math.abs(r.parts[1].to - 3) < 0.01, JSON.stringify(r));
  assert.ok(Math.abs(r.parts[2].from - b13) < 1e-3 && r.parts[2].to <= 5, JSON.stringify(r)); // (8 bars asked; the song ends first)
  assert.equal(r.parts[0].bar, '2.1.1'); assert.equal(r.parts[2].bar, '1.3.1');
  assert.equal(p.run('XD.busy'), false); assert.equal(p.run('xRun'), null);
  await assert.rejects(p.run(`xfdMake({ parts: [{ name: 'test-song.wav', at: 'soon' }, { name: 'test-song.wav' }] }, false)`), /part 1: a time is/);
  await assert.rejects(p.run(`xfdMake({ parts: [{ name: 'test-song.wav' }, { name: 'test-song.wav', at: '40' }] }, false)`), /part 2: 40 is outside/);
  p.run('XD.busy = true'); await assert.rejects(b.xfd({ parts: [{ name: 'test-song.wav' }, { name: 'test-song.wav' }] }), /busy/); p.run('XD.busy = false');
  p.run('XD.stop = true'); await assert.rejects(p.run(`xfdRun({ parts: [{ name: 'test-song.wav' }, { name: 'test-song.wav' }] }, false)`), /cancelled/); p.run('XD.stop = false');
  // the panel's list: songs new to it are ticked; the parts got, as lines in the list's order
  const lines = plain(p.run(`(() => { PL.items.push({ id: 901, name: 'a.wav', file: {} }, { id: 902, name: 'b.flac', file: {} }, { id: 903, name: 'c.mp3' });
    XD.on.set(902, false); const ticked = xdTicked().map(it => it.id);
    XD.got.set(903, { from: 61.25, to: 77.5, bar: '33.1.1' }); XD.got.set(901, { from: 2, to: 18, bar: '2.1.1' });
    const out = { ticked, lines: xdLines() }; PL.items.length = 0; XD.got.clear(); XD.on.clear(); return out; })()`));
  assert.deepEqual(lines.ticked, [901, 903]);
  assert.deepEqual(lines.lines, ['a.wav\t0:02.000\t0:18.000\t2.1.1', 'c.mp3\t1:01.250\t1:17.500\t33.1.1']);
  await assert.rejects(b.xfd({ parts: [{ name: 'test-song.wav', at: 2, bars: 1 }, { name: 'test-song.wav', from: 1, to: 3 }] }), /H\.264/); // (the bridge's: in memory, so no encoder is an error)
  assert.equal(p.run('XD.busy'), false);
});

test('texts: words on the picture by bar or by time, how long, the options checked, drawn into the frame, kept per song, errors in words', async () => {
  const p = (await loadPage()).withSong(), b = B(p);
  assert.deepEqual(plain(b.texts().texts), []);
  const r = plain(b.texts({ add: [{ at: { bar: 2 }, text: 'Hello', bars: 1, place: 'top', anim: 'type' }, { at: 0.5, text: 'A\nB', seconds: 1, size: 'l', color: '#12B6F0', style: 'glow' }] }));
  assert.equal(r.texts.length, 2); assert.equal(r.texts[0].index, 1); assert.equal(r.texts[0].t, 0.5); assert.equal(r.texts[0].end, 1.5);
  assert.equal(r.texts[0].size, 'L'); assert.equal(r.texts[0].color, '#12b6f0'); assert.equal(r.texts[0].text, 'A\nB');
  const h = r.texts[1]; assert.equal(h.bar_beat, '2.1.1'); assert.ok(Math.abs(h.t - p.run('barStart(1)')) < 1e-3, `${h.t}`); assert.ok(Math.abs(h.end - Math.min(5, p.run('barStart(2)'))) < 1e-3, `${h.end}`);
  assert.deepEqual(plain(r.choices.place), ['lower', 'center', 'upper', 'top', 'bottom', 'left', 'right']);
  const count = tt => +/#(\d+)/.exec(Buffer.from(b.still({ t: tt, width: 540 }).split(',')[1], 'base64').toString())[1];
  const draws = tt => { const a = count(tt); return count(tt) - a; }; // (the drawing calls of one frame)
  const shown = draws(1), none = draws(0.2);
  assert.equal(p.run('delete song.tx; txList(song).length'), 2); // (kept in the browser for this song)
  assert.throws(() => b.texts({ add: [{ at: 1, text: 'x', place: 'middle' }] }), /place is one of/);
  assert.throws(() => b.texts({ add: [{ at: 1, text: 'x', color: 'red' }] }), /color is one of/);
  assert.throws(() => b.texts({ add: [{ at: 99, text: 'x' }] }), /outside the song/);
  assert.throws(() => b.texts({ add: [{ at: 1, text: '  ' }] }), /needs text/);
  assert.throws(() => b.texts({ add: [{ at: 1, text: 'x', bars: 0 }] }), /bars is more than 0/);
  assert.throws(() => b.texts({ remove: [5] }), /no text 5/);
  assert.equal(b.texts().texts.length, 2); // (a refused change changes nothing)
  assert.equal(plain(b.texts({ remove: [1] })).texts[0].text, 'Hello');
  assert.deepEqual(plain(b.texts({ clear: true }).texts), []);
  assert.ok(draws(1) < shown, 'the frame at 1 s is drawn with fewer calls without the text');
  assert.equal(draws(0.2), none, 'nothing shows before a text comes in');
  assert.equal(p.run('localStorage.getItem(txStoreKey(song))'), null);
});

test('the timeline window (K): cues and texts as lines, written and read back, typed with tabs or " | ", option words in Chinese, a wrong line named', async () => {
  const p = (await loadPage()).withSong(), b = B(p);
  b.timeline({ add: [{ at: { bar: 2 }, set: { shatter: 2 }, ramp_bars: 1, label: 'Up' }, { at: 0.5, set: { particles: 0 } }] });
  b.texts({ add: [{ at: '2.1.1', text: 'Hello\nWorld', bars: 1, place: 'top', anim: 'type' }, { at: 0.5, text: 'A', seconds: 1, color: '#12b6f0' }] });
  assert.equal(p.run("tlpText('cues', song)").split('\n').slice(1).join('\n'), '2.1.1\tshatter=2\t1\tUp\n0:00.500\tparticles=0');
  assert.equal(p.run("tlpText('texts', song)").split('\n').slice(1).join('\n'), '2.1.1\t1\tHello\\nWorld\ttop type\n0:00.500\t1s\tA\t#12b6f0');
  const before = JSON.stringify(plain(b.texts().texts.map(x => [x.t, x.end, x.text, x.place || '', x.color || ''])));
  assert.equal(p.run("tlpApply('texts', song, tlpText('texts', song))"), 2); // (read back as written: the same texts)
  assert.equal(JSON.stringify(plain(b.texts().texts.map(x => [x.t, x.end, x.text, x.place || '', x.color || '']))), before);
  assert.equal(p.run("tlpApply('texts', song, '# a note\\n\\n1.2.1 | 2 | 你好 | 顶 大 打字 发光 品红\\n0:01.250\\t3s\\tB')"), 2);
  assert.deepEqual(plain(p.run('txList(song)')[0]), { at: '1.2.1', text: '你好', bars: 2, place: 'top', anim: 'type', style: 'glow', size: 'L', color: 'magenta' });
  assert.equal(p.run('txList(song)[1].seconds'), 3);
  const err = x => { try { p.run(`tlpApply(${x})`); return ''; } catch (e) { return e.message; } };
  assert.match(err("'texts', song, '1.1.1 | 2 | a\\n1.1.1 | 2 | b | huge'"), /^line 2: "huge" is not an option/);
  assert.match(err("'texts', song, '1.1.1 | two | a'"), /^line 1: length "two"/);
  assert.match(err("'cues', song, '1.1.1\\tfoo=1'"), /^line 1: foo can't change on the timeline/);
  assert.equal(p.run('txList(song).length'), 2); // (a wrong line changes nothing)
  assert.equal(p.run("tlpApply('cues', song, '1.1.1\\tparticles=0 shatter=1.5\\t2\\tIntro')"), 1);
  assert.deepEqual(plain(b.timeline().cues[0].set), { particles: 0, shatter: 1.5 }); assert.equal(b.timeline().cues[0].ramp_bars, 2);
  p.run("tlPanelEl.hidden = false; tlpBuild()");
  assert.match(p.run('tlPanelEl.innerHTML'), /<textarea id="tlpT"[^>]*># time/);
  assert.match(p.run("phSnap = 'beat'; tlpHerePos()"), /^0:00\.000$|^\d+\.\d+\.1$/); // (on the grid; before the first downbeat, as a clock time)
});

test('lyrics timing by hand (K, lyrics tab): lines pasted, Enter as each starts, undone, moved, applied as the song\'s lyrics; an AI\'s words wait as a draft', async () => {
  const p = (await loadPage()).withSong(), b = B(p), lines = () => p.run('lytDraft().text').split('\n').slice(1);
  const bar2 = p.run(`songTime('2.1.1')`), r3 = x => x === null ? null : Math.round(x * 1000) / 1000;
  // what a line can be: words not timed yet, time<Tab>words<Tab>sung with it, a bar, a gap, an .lrc line; a bare number is words
  let rows = plain(p.run(`lytParse('# a note\\nfirst line\\n0:01.500\\tsecond\\tsub a\\n2.1.1\\tthird\\n0:03\\n[00:04.00]fourth\\n1999')`));
  assert.deepEqual(rows.map(r => [r3(r.t), r.text, r.sub]), [[null, 'first line', ''], [1.5, 'second', 'sub a'], [r3(bar2), 'third', ''], [3, '', ''], [4, 'fourth', ''], [null, '1999', '']]);
  rows = plain(p.run(`lytParse('[ti:x]\\n[00:02.00][00:06.00]chorus\\n[00:01.00]verse\\n[00:03.00]')`)); // (a whole .lrc: its own order)
  assert.deepEqual(rows.map(r => [r.t, r.text]), [[1, 'verse'], [2, 'chorus'], [3, ''], [6, 'chorus']]);
  rows = plain(p.run(`lytParse('1\\n00:00:01,000 --> 00:00:02,000\\nfrom an srt\\n')`)); assert.deepEqual(rows.map(r => [r.t, r.text]).slice(0, 1), [[1, 'from an srt']]);
  assert.throws(() => p.run(`lytParse('a\\nnot a time\\tb')`), /line 2: a time is/);
  // tapping: each press times the next untimed line at the time heard; never before the line above
  p.run(`LYT.lang = ''; LYD.clear(); lytSetText('a\\nb\\nc'); lytStart()`);
  p.run(`offset = 0.5; lytPress(); offset = 1.25; lytPress()`);
  assert.deepEqual(lines(), ['0:00.500\ta', '0:01.250\tb', 'c']);
  p.run(`lytUndo(); offset = 1.3; lytKey({ key: 'Enter' }); offset = 2.0; lytKey({ key: 'Enter' }); lytKey({ key: ',' })`); // (the last line pressed, 0.05 s earlier)
  assert.deepEqual(lines(), ['0:00.500\ta', '0:01.300\tb', '0:01.950\tc']);
  assert.deepEqual(plain(p.run('lytSay()')), ['every line has a time', 'last: c at 0:01.950']);
  assert.equal(p.run(`lytKey({ key: 'x' })`), false);
  p.run(`LYT.cur = 0; offset = 1.5; lytPress()`); // (tapped again from the top: a line now behind it loses its time, to be tapped again)
  assert.deepEqual(lines(), ['0:01.500\ta', 'b', '0:01.950\tc']); assert.equal(p.run('LYT.cur'), 1);
  // the time a press stands for: a little earlier (lead), on the grid (snap), as the file's time (the lyrics' own offset taken off)
  p.run(`offset = 0.97; LYT.lead = 100`); assert.ok(Math.abs(p.run('lytNow()') - 0.87) < 1e-9);
  p.run(`LYT.lead = 0; LYT.snap = 'beat'`); assert.ok(Math.abs(p.run('lytNow()') - p.run(`phrSnapT(song, 0.97, 'beat')`)) < 1e-9); p.run(`LYT.snap = 'none'`);
  // applying: the timed lines become the song's main lyrics; the untimed one stays in the window
  assert.deepEqual(plain(p.run('lytApply()')), { applied: 2, left: 1 });
  assert.deepEqual(plain(p.run('LY.cur.lines.map(l => [l.t, l.text])')), [[1.5, 'a'], [1.95, 'c']]);
  assert.deepEqual(lines(), ['0:01.500\ta', 'b', '0:01.950\tc']);
  p.run('lyrOffset(200); offset = 1.0'); assert.ok(Math.abs(p.run('lytNow()') - 0.8) < 1e-9); // (heard 200 ms later: the file's time is earlier)
  assert.throws(() => p.run(`lytApply(song, '', '0:02\\tx\\n0:01\\ty')`), /line 2: y: starts before the line above/);
  assert.throws(() => p.run(`lytApply(song, '', 'only words')`), /no line has a time yet/);
  // an AI's words without times: a draft in the window's lyrics tab, opened
  const d = plain(await b.lyricsDraft({ text: 'one\ntwo\n\nthree' }));
  assert.deepEqual(d.draft, { lang: 'main', lines: 3, timed: 0 }); assert.equal(p.run('TLP.tab'), 'lyrics'); assert.equal(p.run('tlPanelEl.hidden'), false);
  const html = p.run('tlPanelEl.innerHTML'); assert.match(html, /<textarea id="tlpT"[^>]*>[^<]*\none\ntwo\nthree<\/textarea>/); assert.match(html, /waiting to be timed: 3 lines/);
  assert.deepEqual(plain(p.run('LY.cur.lines.map(l => l.text)')), ['a', 'c']); // (the lyrics stay as they were until it is applied)
  await assert.rejects(b.lyricsDraft({ text: 'x', lang: 'en' }), /no en lyrics yet/);
  await assert.rejects(b.lyricsDraft({ text: '\n \n' }), /no line/);
  p.run(`LYT.on = true; tlpBuild()`); assert.match(p.run('tlPanelEl.innerHTML'), /readonly class="tap"[\s\S]*next: one/);
});

test('scenes: cues and texts by section role follow the phrase strip; a scene saved from one song is used on the open song, what does not fit named', async () => {
  const p = (await loadPage()).withSong(), b = B(p);
  b.phraseEdit({ ops: [{ op: 'set', id: 'start', role: 'intro' }, { op: 'add', t: '2.1.1', kind: 'section', role: 'drop', label: 'Drop' }] });
  const r = plain(b.timeline({ add: [{ at: 'drop', set: { ring: 1 } }, { at: '高潮-1', set: { particles: 0 } }, { at: { role: 'outro', n: 3 }, set: { scope: 1 } }] }));
  assert.deepEqual(plain(p.run('tlCues(song).map(c => c.at)')), [{ role: 'drop' }, { role: 'drop', bars: -1 }, { role: 'outro', n: 3 }]);
  assert.equal(r.cues.length, 2); // (no third outro in this song: kept, and placed nowhere)
  assert.ok(Math.abs(r.cues[1].t - p.run('barStart(1)')) < 1e-3 && Math.abs(r.cues[0].t - p.run('barStart(0)')) < 1e-3, JSON.stringify(r.cues));
  assert.equal(p.run("tlpText('cues', song)").split('\n').slice(1).join('|'), 'drop\tring=1|drop-1\tparticles=0|outro#3\tscope=1');
  const tx = plain(b.texts({ add: [{ at: 'drop#1', text: 'DROP', bars: 1 }] })); assert.equal(tx.texts[0].bar_beat, '2.1.1');
  assert.throws(() => b.timeline({ add: [{ at: 'drop#0', set: { ring: 1 } }] }), /n is the 1st/);
  assert.throws(() => b.timeline({ add: [{ at: { role: 'chorus' }, set: { ring: 1 } }] }), /role is one of/);
  const id = plain(b.phrases()).boundaries.find(x => x.role === 'drop').id;
  b.phraseEdit({ ops: [{ op: 'delete', id }] }); // (the drop taken off the strip: the cues placed by it go with it)
  assert.equal(b.timeline().cues.length, 0); assert.equal(b.texts().texts.length, 0);
  b.phraseEdit({ ops: [{ op: 'add', t: '2.1.1', kind: 'section', role: 'drop' }] });
  assert.equal(b.timeline().cues.length, 2);
  // a scene: the look, the cues and the texts; the song's clock stays out of it
  p.run("setOpt('particles', 0); setOpt('shatter', 1.7)");
  const sc = plain(b.scene({ name: '  Night  ' }));
  assert.equal(sc.format, 'lyra-scene'); assert.equal(sc.name, 'Night'); assert.equal(sc.look.shatter, 1.7); assert.equal(sc.look.bpm, undefined); assert.equal(sc.cues.length, 3); assert.equal(sc.texts.length, 1);
  b.timeline({ clear: true }); b.texts({ clear: true }); p.run("setOpt('particles', 1); setOpt('shatter', 1)");
  sc.cues.push({ at: 99, set: { ring: 0 } });
  const u = plain(b.scene({ use: sc }));
  assert.deepEqual(u.applied, ['look', 'cues', 'texts']); assert.equal(u.cues, 3); assert.equal(u.texts, 1);
  assert.equal(u.left.length, 1); assert.equal(u.left[0].part, 'cues'); assert.equal(u.left[0].index, 3); assert.match(u.left[0].why, /outside the song/);
  assert.equal(p.run('opt.shatter'), 1.7); assert.equal(p.run('opt.particles'), 0);
  p.run("setOpt('shatter', 1)"); b.texts({ clear: true });
  const t2 = plain(b.scene({ use: sc, parts: ['texts'] })); assert.deepEqual(t2.applied, ['texts']); assert.equal(t2.cues, null); assert.equal(p.run('opt.shatter'), 1);
  assert.throws(() => b.scene({ use: { format: 'lyra-preset' } }), /not a Lyra scene/);
});

test('the phrase strip\'s lane: cues and texts shown under the sections, found under the pointer, dragged on the grid, a role-placed one marked', async () => {
  const p = (await loadPage()).withSong(), b = B(p);
  b.phraseEdit({ ops: [{ op: 'set', id: 'start', role: 'intro' }, { op: 'add', t: '2.1.1', kind: 'section', role: 'drop' }] });
  b.timeline({ add: [{ at: 'drop', set: { ring: 1 }, label: 'Drop' }, { at: 1, set: { particles: 0 } }] });
  b.texts({ add: [{ at: '1.3.1', text: 'Hello\nthere', bars: 1 }] });
  const marks = plain(p.run('phLaneMarks(800)'));
  assert.deepEqual(marks.map(m => [m.kind, m.i, m.name, m.role]), [['cues', 1, 'particles', false], ['cues', 0, 'Drop', true], ['texts', 0, 'Hello', false]]);
  const xt = p.run('phX(txResolved(song)[0].t, 800)'), xc = p.run('phX(1, 800)');
  assert.equal(p.run(`phLaneHit(${xt + 30}, 800).kind`), 'texts'); // (inside a text's span)
  assert.equal(p.run(`phLaneHit(${xc + 3}, 800).i`), 1);
  p.run(`phLaneMove(phLaneHit(${xc + 3}, 800), barStart(1) + (barStart(1) - barStart(0)) / 2, 'beat')`);
  assert.equal(p.run('tlCues(song)[1].at'), '2.3.1'); // (on the grid: written on the beat clock)
  p.run("phLaneMove({ kind: 'texts', i: 0 }, 1.234, 'none')"); assert.equal(p.run('txList(song)[0].at'), 1.234); // (free: seconds)
  p.run("phLaneMove({ kind: 'texts', i: 0 }, 99, 'none')"); assert.match(p.run('phMsg'), /outside the song/); assert.equal(p.run('txList(song)[0].at'), 1.234);
  p.run("tlpOpenAt('cues', 1)"); assert.equal(p.run('TLP.tab'), 'cues'); assert.equal(p.run('tlPanelEl.hidden'), false);
});

test('timeline: cues by bar or by time, a ramp, the frame drawn with the cues over the settings, kept per song, errors in words', async () => {
  const p = (await loadPage()).withSong(), b = B(p);
  assert.deepEqual(plain(b.timeline().cues), []);
  const r = plain(b.timeline({ add: [{ at: { bar: 2 }, set: { shatter: 2 }, ramp_bars: 1, label: 'Up' }, { at: 0.5, set: { particles: 0, waterfall: 'true' } }] }));
  assert.equal(r.cues.length, 2); assert.equal(r.cues[0].index, 1); assert.equal(r.cues[0].t, 0.5); // (in time order, each with its index as kept)
  assert.deepEqual(r.cues[0].set, { particles: 0, waterfall: 1 });
  const c = r.cues[1]; assert.equal(c.bar_beat, '2.1.1'); assert.equal(c.label, 'Up'); assert.ok(Math.abs(c.t - p.run('barStart(1)')) < 1e-3, `${c.t}`);
  assert.ok(c.ramp_end > c.t + 1, `${c.ramp_end}`);
  const at = tt => plain(p.run(`tlAt(song, ${tt})`));
  assert.equal(at(0.2), null);
  assert.deepEqual(at(1), { particles: 0, waterfall: 1 });
  const mid = at((c.t + c.ramp_end) / 2).shatter; assert.ok(mid > 1.4 && mid < 1.6, `${mid}`); // (from 1 to 2, half way)
  assert.equal(at(c.ramp_end + 0.01).shatter, 2);
  const draws = () => +/#(\d+)/.exec(Buffer.from(b.still({ t: 1, width: 540 }).split(',')[1], 'base64').toString())[1];
  const cued = draws();
  assert.equal(p.run('opt.particles'), 1); assert.equal(p.run('opt.waterfall'), 0); // (the settings stay as they were set)
  assert.equal(p.run('delete song.tl; tlCues(song).length'), 2); // (kept in the browser for this song)
  assert.throws(() => b.timeline({ add: [{ at: 1, set: { meter: '3/4' } }] }), /can't change on the timeline/);
  assert.throws(() => b.timeline({ add: [{ at: 99, set: { ring: 1 } }] }), /outside the song/);
  assert.throws(() => b.timeline({ add: [{ at: 'soon', set: { ring: 1 } }] }), /a time is/);
  assert.throws(() => b.timeline({ add: [{ at: 1, set: {} }] }), /needs set/);
  assert.throws(() => b.timeline({ remove: [5] }), /no cue 5/);
  assert.equal(b.timeline().cues.length, 2); // (a refused change changes nothing)
  assert.equal(plain(b.timeline({ remove: [0] })).cues[0].t, 0.5);
  assert.deepEqual(plain(b.timeline({ clear: true }).cues), []);
  assert.notEqual(draws(), cued, 'the frame at 1 s is drawn otherwise without the cues');
  assert.equal(p.run('localStorage.getItem(tlStoreKey(song))'), null);
});

test('my presets: the look kept by name, loaded back, removed, read from a file; the song\'s clock and the language stay out', async () => {
  const p = (await loadPage()).withSong(), b = B(p);
  p.run(`setOpt('ring', 1); setOpt('shatter', 1.6); setOpt('offset', 40)`);
  let r = plain(b.presets({ save: '  Night  ' })); assert.equal(r.did, 'Night');
  const night = r.presets.find(x => x.name === 'Night').settings;
  assert.equal(night.ring, 1); assert.equal(night.shatter, 1.6); assert.equal(night.offset, undefined); assert.equal(night.lang, undefined); assert.equal(night.bpm, undefined);
  p.run(`setOpt('ring', 0); setOpt('shatter', 1); setOpt('offset', -20)`);
  b.presets({ load: 'Night' });
  assert.equal(p.run('opt.ring'), 1); assert.equal(p.run('opt.shatter'), 1.6); assert.equal(p.run('opt.offset'), -20); // (the offset is the song's)
  r = plain(b.presets({ read: JSON.stringify({ format: 'lyra-preset', version: 1, name: 'Soft', settings: { particles: 0, shatter: 9, bpm: 200, nonsense: 1 } }) }));
  assert.deepEqual(r.presets.find(x => x.name === 'Soft').settings, { particles: 0, shatter: 2 }); // (made valid; the tempo and unknown names left out)
  assert.deepEqual(plain(p.run(`presetFile('Soft')`)), { format: 'lyra-preset', version: 1, name: 'Soft', settings: { particles: 0, shatter: 2 } });
  assert.throws(() => b.presets({ read: '{"format":"lyra-preset","settings":{"bpm":120}}' }), /not a Lyra preset/);
  assert.throws(() => b.presets({ save: '   ' }), /name/);
  assert.throws(() => b.presets({ load: 'Day' }), /no preset "Day"/);
  r = plain(b.presets({ remove: 'Night' })); assert.deepEqual(r.presets.map(x => x.name), ['Soft']);
  assert.equal(plain(b.presets()).presets.length, 1); // (kept in the browser)
});

test('my presets for scripts: a read put on the player at once, named from the file when it has no name; a preset file dropped onto the player is kept and used', async () => {
  const p = (await loadPage()).withSong(), b = B(p);
  let r = plain(b.presets({ read: { shatter: 0.3, ring: 1, bpm: 99 }, name: 'From file', use: true }));
  assert.equal(r.did, 'From file'); assert.deepEqual(r.used.sort(), ['ring', 'shatter']); assert.equal(p.run('opt.shatter'), 0.3);
  assert.deepEqual(r.preset, { format: 'lyra-preset', version: 1, name: 'From file', settings: { shatter: 0.3, ring: 1 } });
  r = plain(b.presets({ save: 'Again' })); assert.equal(r.preset.name, 'Again'); assert.equal(r.used, undefined);
  p.run(`setOpt('shatter', 1)`);
  p.run(`presetTake({ format: 'lyra-preset', version: 1, settings: { shatter: 1.9 } }, 'Dusk.lyra-preset.json')`);
  assert.equal(p.run('opt.shatter'), 1.9); assert.ok(plain(b.presets()).presets.some(x => x.name === 'Dusk'));
  assert.match(p.run(`document.getElementById('dropS').textContent`), /Dusk/);
  p.run(`presetTake({ format: 'lyra-preset', settings: { bpm: 1 } }, 'x.json')`); // (nothing to use: said, nothing kept)
  assert.match(p.run(`document.getElementById('dropS').textContent`), /not a Lyra preset/); assert.ok(!plain(b.presets()).presets.some(x => x.name === 'x'));
});
