// The tools end to end through lib/player.mjs, with the stand-in browser (the page's real code in a vm). Files go to a temp folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Folders } from '../lib/folders.mjs';
import { Player } from '../lib/player.mjs';
import { makeTools } from '../lib/tools.mjs';
import { fakeLaunch } from './fake-browser.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

async function setup(opts) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-tools-')), music = path.join(dir, 'Music');
  fs.mkdirSync(path.join(music, 'album'), { recursive: true });
  fs.writeFileSync(path.join(music, 'album', 'My Song.wav'), 'not really audio');
  fs.writeFileSync(path.join(music, 'album', 'My Song.lrc'), '[00:01.00]hello');
  const folders = new Folders([music]), fake = fakeLaunch(opts), player = new Player({ repo: REPO, folders, port: 0, launch: fake.launch });
  const { tools } = makeTools({ player, folders, repo: REPO });
  const progress = [];
  const call = async (name, args = {}) => tools.find(t => t.name === name).run(args, { signal: new AbortController().signal, progress: (...a) => progress.push(a) });
  return { dir, music, folders, player, fake, call, tools, progress, done: async () => { await player.close(); fs.rmSync(dir, { recursive: true, force: true }); } };
}

test('every tool has a name, a description and an input schema', async () => {
  const s = await setup();
  try {
    assert.equal(s.tools.length, 28);
    for (const t of s.tools) {
      assert.match(t.name, /^lyra_[a-z0-9_]+$/); assert.ok(t.description.length > 40, t.name);
      assert.equal(t.inputSchema.type, 'object'); assert.equal(typeof t.annotations.readOnlyHint, 'boolean', t.name);
      for (const r of t.inputSchema.required || []) assert.ok(t.inputSchema.properties[r], `${t.name}.${r}`);
    }
  } finally { await s.done(); }
});

test('files, open, song, describe and set', async () => {
  const s = await setup();
  try {
    const f = await s.call('lyra_files');
    assert.equal(f.total_songs, 1); assert.equal(f.songs[0].path, path.join(s.music, 'album', 'My Song.wav')); assert.equal(f.songs[0].lyrics, path.join(s.music, 'album', 'My Song.lrc'));
    await assert.rejects(s.call('lyra_song'), /No song is open/);
    await assert.rejects(s.call('lyra_open', { song: path.join(s.dir, 'elsewhere.wav') }), /outside the folders/);
    await assert.rejects(s.call('lyra_open', { song: 'album/missing.wav' }), /no file/);
    const o = await s.call('lyra_open', { song: 'album/My Song.wav' });
    assert.equal(o.song.file, 'My Song.wav'); assert.equal(o.lyrics, path.join(s.music, 'album', 'My Song.lrc'));
    assert.ok(s.fake.page());
    const sg = await s.call('lyra_song');
    assert.equal(sg.meter, '4/4'); assert.ok(sg.bar_count >= 2); assert.equal(sg.bars[0].length, 4); assert.ok(sg.sections.length >= 1);
    const d = await s.call('lyra_describe');
    assert.ok(d.options.sens.about && d.options.theme.choices.includes('light'));
    const r = await s.call('lyra_set', { settings: { theme: 'light', particles: false, wobble: 3 } });
    assert.deepEqual(r.set, { theme: 'light', particles: 0 }); assert.match(r.note, /wobble/);
  } finally { await s.done(); }
});

test('opening a file the page cannot read says so', async () => {
  const s = await setup({ failOpen: true });
  try { await assert.rejects(s.call('lyra_open', { song: 'album/My Song.wav' }), /could not open My Song\.wav: Unable to decode/); }
  finally { await s.done(); }
});

test('still, data, export and the code to import it', async () => {
  const s = await setup();
  try {
    await s.call('lyra_open', { song: 'album/My Song.wav' });
    const st = await s.call('lyra_still', { time: '0:02', save: 'stills/a.png', width: 1280 });
    assert.equal(st.images[0].mimeType, 'image/jpeg'); assert.match(Buffer.from(st.images[0].data, 'base64').toString(), /^image\/jpeg 960x540/);
    assert.equal(st.text.saved, path.join(s.music, 'stills', 'a.png')); assert.match(fs.readFileSync(st.text.saved, 'utf8'), /^image\/png 1280x720/);
    await assert.rejects(s.call('lyra_still', { time: 1, save: 'stills/a.png' }), /already exists/);
    const tall = await s.call('lyra_still', { time: 2, shape: 'tall', save: 'stills/tall.png' }); // (9:16: the middle of the picture, as wide as the frame)
    assert.match(Buffer.from(tall.images[0].data, 'base64').toString(), /^image\/jpeg 540x960/); assert.equal(tall.text.shape, 'tall');
    assert.match(fs.readFileSync(tall.text.saved, 'utf8'), /^image\/png 1080x1920/);
    const v = s.fake.page().run('(() => { const k = [VS, VOX, VOY, VX0, VY0, VX1, VY1]; frameView(1080, 1920, "tall"); const r = [VS, VX0, VX1, VY0, VY1]; frameView(1080, 1080, "square"); r.push(VX0, VX1, VY0, VY1); [VS, VOX, VOY, VX0, VY0, VX1, VY1] = k; return r; })()');
    assert.ok(Math.abs(v[0] - 1080 / 1480) < 1e-9 && Math.abs(v[1] - 540) < 1e-6 && Math.abs(v[2] - 2020) < 1e-6, String(v)); // x: the centre ± 740
    assert.ok(v[3] < -500 && v[4] > 1940 && Math.abs(v[3] + v[4] - 1440) < 1e-6, String(v)); // y: the composition in the middle, the backdrop above and below
    assert.ok(Math.abs(v[5] - 540) < 1e-6 && Math.abs(v[6] - 2020) < 1e-6 && Math.abs(v[7] + 20) < 1e-6 && Math.abs(v[8] - 1460) < 1e-6, String(v));

    const small = await s.call('lyra_data', { from: 1, to: 2, fps: 10 });
    assert.equal(small.channels.kick.length, 10);
    const big = await s.call('lyra_data', { fps: 240 });
    assert.ok(!big.channels && big.note && big.meta.frames === 1200);
    const saved = await s.call('lyra_data', { save: 'data.json', bands: 8 });
    assert.equal(JSON.parse(fs.readFileSync(saved.saved, 'utf8')).channels.kick.length, 150);
    s.fake.page().run(`opt.g3 = 'on'`); // the 3D layer's 2400 stars: in the file, only counted in the reply
    const s3 = await s.call('lyra_data', { save: 'data3d.json', bands: 8 }), small3 = await s.call('lyra_data', { from: 1, to: 2, fps: 10 });
    assert.equal(JSON.parse(fs.readFileSync(s3.saved, 'utf8')).meta.layer3d.stars.points.length, 2400);
    for (const [r, nb] of [[s3, 8], [small3, 16]]) { assert.match(r.meta.layer3d.stars.points, /^2400 points/); assert.equal(r.meta.layer3d.form, 'rings'); assert.equal(r.meta.layer3d.pillars, null);
      const rg = r.meta.layer3d.rings.rings; assert.equal(rg.length, 5); assert.equal(Math.max(...rg.flatMap(x => x.bands)), nb); assert.ok(JSON.stringify(r.meta).length < 12000); } // (the rings: every look's own spectrum)
    s.fake.page().run(`opt.look = 'star'; opt.g3form = 'strings'`); const p3 = await s.call('lyra_data', { from: 1, to: 2, fps: 10 }); assert.equal(p3.meta.layer3d.strings.strings.length, 7); assert.equal(p3.meta.layer3d.rings, null);
    s.fake.page().run(`opt.g3 = 'off'; opt.g3form = 'auto'; opt.look = 'default'`);

    const ex = await s.call('lyra_export', { from: 1, to: 2, fps: 12, size: 720, layers: 'logo', wait: 30 });
    assert.equal(ex.state, 'done', JSON.stringify(ex));
    const dir = ex.result.folder, files = fs.readdirSync(dir).sort();
    assert.equal(files.filter(n => n.endsWith('.png')).length, 12);
    const info = JSON.parse(fs.readFileSync(path.join(dir, ex.result.files.info), 'utf8'));
    assert.equal(info.meta.files.count, 12); assert.equal(info.meta.files.width, 1280); assert.equal(info.meta.files.layers, 'logo');
    const wav = fs.readFileSync(path.join(dir, ex.result.files.audio));
    assert.equal(wav.length, 44 + 48000 * 6); assert.equal(wav.readUInt32LE(40), 48000 * 6); assert.equal(wav.readUInt32LE(4), 36 + 48000 * 6);
    assert.match(fs.readFileSync(path.join(dir, files.find(n => n.endsWith('.png')))).toString(), /^image\/png 1280x720/);
    assert.equal(s.fake.page().run('xp'), null); // (the page is free again)
    const sq = await s.call('lyra_export', { from: 1, to: 1.5, fps: 12, size: 720, shape: 'square', wait: 30 });
    assert.equal(sq.state, 'done', JSON.stringify(sq)); assert.match(sq.result.folder, /_1x1$/); assert.equal(sq.result.size, '720x720');
    assert.match(fs.readFileSync(path.join(sq.result.folder, 'lyra_000001.png')).toString(), /^image\/png 720x720/);
    await assert.rejects(s.call('lyra_export', { folder: dir, from: 1, to: 2 }), /already has files/);
    const stat = await s.call('lyra_export_status');
    assert.equal(stat.state, 'done'); assert.equal(stat.percent, 100);

    for (const app of ['blender', 'after_effects', 'resolve']) {
      const c = await s.call('lyra_import_code', { app, export_folder: dir });
      assert.ok(c.code.includes(dir.split(path.sep).join('/')), app); assert.equal(c.export.frames, 12);
    }
    await assert.rejects(s.call('lyra_import_code', { app: 'blender', export_folder: s.music }), /does not look like an export/);
  } finally { await s.done(); }
});

test('a long export runs on, reports progress, and can be cancelled', async () => {
  const s = await setup();
  try {
    await s.call('lyra_open', { song: 'album/My Song.wav' });
    const ex = await s.call('lyra_export', { fps: 60, size: 720, wait: 0 });
    assert.equal(ex.state, 'running'); assert.match(ex.next, /lyra_export_status/);
    await assert.rejects(s.call('lyra_set', { settings: { sens: 2 } }), /export is running/);
    await assert.rejects(s.call('lyra_open', { song: 'album/My Song.wav' }), /export is running/);
    const c = await s.call('lyra_export_status', { cancel: true });
    assert.equal(c.state, 'cancelled'); assert.ok(c.frames_done < 300);
    assert.equal(s.fake.page().run('xRun'), null);
    const r = await s.call('lyra_set', { settings: { sens: 2 } });
    assert.equal(r.set.sens, 2);
  } finally { await s.done(); }
});

test('the video export reports the page\'s own reason when it cannot run', async () => {
  const s = await setup();
  try {
    await s.call('lyra_open', { song: 'album/My Song.wav' });
    const v = await s.call('lyra_video', { from: 0, to: 1, wait: 10 });
    assert.equal(v.state, 'failed'); assert.match(v.error, /H\.264/); // (no encoder in the stand-in)
    assert.ok(!fs.existsSync(v.output) || fs.statSync(v.output).size === 0);
  } finally { await s.done(); }
});

test('an XFD opens each song into the playlist and reports the page\'s own reason when it cannot encode', async () => {
  const s = await setup();
  try {
    fs.writeFileSync(path.join(s.music, 'album', 'Second.wav'), 'not really audio either');
    await assert.rejects(s.call('lyra_xfd', { songs: [{ song: 'album/My Song.wav' }] }), /two parts/);
    const v = await s.call('lyra_xfd', { songs: [{ song: 'album/My Song.wav', bars: 1 }, { song: 'album/Second.wav', from: 1, to: 3 }, { song: 'album/My Song.wav', from: '0:02' }], fade_bars: 1, shape: 'square', wait: 10 });
    assert.equal(v.state, 'failed', JSON.stringify(v)); assert.match(v.error, /H\.264/); // (no encoder in the stand-in)
    assert.match(v.output, /My Song_XFD_1080p60_1x1\.mp4$/);
    assert.deepEqual(JSON.parse(s.fake.page().run('JSON.stringify(PL.items.map(x => x.name))')), ['Second.wav', 'My Song.wav']); assert.equal(s.fake.page().run('song.name'), 'My Song.wav');
  } finally { await s.done(); }
});

test('the OBS source and the local web server', async () => {
  const s = await setup();
  try {
    const o = await s.call('lyra_obs_source', { song: 'album/My Song.wav', layers: 'logo', settings: { theme: 'light', sens: 1.5 } });
    const u = new URL(o.inputSettings.url);
    assert.equal(u.hostname, '127.0.0.1'); assert.equal(u.pathname, '/lyra.html');
    assert.equal(u.searchParams.get('src'), '/media/0/album/My%20Song.wav'); assert.equal(u.searchParams.get('lrc'), '/media/0/album/My%20Song.lrc');
    assert.equal(u.searchParams.get('only'), 'logo'); assert.equal(u.searchParams.get('bg'), 'clear'); assert.equal(u.searchParams.get('theme'), 'light');
    const get = p => fetch(new URL(p, u));
    assert.equal((await get(u.searchParams.get('src'))).status, 200);
    assert.equal(await (await get(u.searchParams.get('src'))).text(), 'not really audio');
    assert.equal((await get('/lyra.html')).status, 200);
    assert.equal((await get('/')).headers.get('content-type'), 'text/html; charset=utf-8');
    assert.equal((await get('/mcp/../../etc/passwd')).status, 404);
    assert.equal((await get('/%2e%2e/%2e%2e/etc/passwd')).status, 404);
    assert.equal((await get('/.git/config')).status, 404);
    assert.equal((await get('/media/0/album/My%20Song.txt')).status, 404);
    assert.equal((await get('/media/1/x.wav')).status, 404);
    assert.equal((await get('/media/0/..%2f..%2fMusic/album/My%20Song.wav')).status, 404);
    const status = (p, host) => new Promise((ok, no) => http.get({ host: '127.0.0.1', port: u.port, path: p, headers: { host } }, r => { r.resume(); ok(r.statusCode); }).on('error', no));
    assert.equal(await status('/lyra.html', 'evil.example'), 403); // (a web page elsewhere that points its own name at this computer)
    assert.equal(await status('/lyra.html', `localhost:${u.port}`), 200);
    assert.equal((await fetch(new URL('/lyra.html', u), { method: 'POST' })).status, 405);
  } finally { await s.done(); }
});

test('phrases: read, calibrate by MCP, import a phrase file, errors in words', async () => {
  const s = await setup();
  try {
    await s.call('lyra_open', { song: 'album/My Song.wav' });
    let v = await s.call('lyra_phrases');
    assert.equal(v.format, 'lyra-phrases'); assert.equal(v.boundaries[0].id, 'start'); assert.ok(v.bar_seconds > 0);
    v = await s.call('lyra_phrase_edit', { ops: [{ op: 'add', t: '2.1.1', kind: 'section', role: 'drop', label: 'Drop' }] });
    const b = v.boundaries.find(x => x.label === 'Drop'); assert.equal(b.source, 'mcp'); assert.equal(b.pos, '2.1.1');
    const at = await s.call('lyra_phrases', { at: '2.2.1' }); assert.equal(at.section, 'Drop'); assert.equal(at.pos, '2.2.1');
    fs.writeFileSync(path.join(s.music, 'album', 'My Song.phrases.json'), JSON.stringify(v));
    await s.call('lyra_phrase_edit', { ops: [{ op: 'reset' }] });
    v = await s.call('lyra_phrase_import', { file: 'album/My Song.phrases.json' });
    assert.ok(v.boundaries.some(x => x.label === 'Drop' && x.source === 'mcp'));
    await assert.rejects(s.call('lyra_phrase_edit', { ops: [{ op: 'delete', id: 'start' }] }), /song start stays/);
    await assert.rejects(s.call('lyra_phrase_import', { file: '../outside.json' }), /allowed|outside|not/i);
  } finally { await s.done(); }
});

test('lyrics: language files beside the song, read, add a translation, calibrate, export, and back on the next open', async () => {
  const s = await setup(), album = path.join(s.music, 'album');
  try {
    fs.writeFileSync(path.join(album, 'My Song.lrc'), '[00:01.00]星を見た\n[00:05.00]光を集めて\n');
    fs.writeFileSync(path.join(album, 'My Song.ja-Latn.srt'), '1\r\n00:00:01,000 --> 00:00:04,500\r\nhoshi wo mita\r\n\r\n2\r\n00:00:05,000 --> 00:00:08,000\r\nhikari wo atsumete\r\n');
    fs.writeFileSync(path.join(album, 'My Song.notes.lrc'), '[00:01.00]not a language'); // (not a tag: left alone)
    let f = await s.call('lyra_files');
    assert.deepEqual(f.songs[0].lyric_languages, ['ja-Latn']); assert.equal(f.songs[0].wanted, undefined);
    const o = await s.call('lyra_open', { song: 'album/My Song.wav' });
    assert.deepEqual(o.lyric_languages, ['ja-Latn'], JSON.stringify(o));
    let ly = await s.call('lyra_lyrics', { lines: true });
    assert.equal(ly.main.lines, 2); assert.equal(ly.tracks[0].lang, 'ja-Latn'); assert.deepEqual(ly.lines[0].shown.slice(0, 2), ['星を見た', 'hoshi wo mita']);
    ly = await s.call('lyra_lyrics_edit', { ops: [{ op: 'main_lang', value: 'ja' }, { op: 'wanted', langs: ['ja-Latn', 'zh_hans', 'en'] }] });
    assert.deepEqual(ly.missing, ['zh-Hans', 'en']); assert.ok(fs.existsSync(path.join(album, 'My Song.lyrics.json')));
    ly = await s.call('lyra_lyrics_import', { text: '[00:01.00]我看见了星星\n[00:05.00]把光聚在一起', lang: 'zh-hans', source: 'translated' });
    assert.equal(ly.saved, path.join(album, 'My Song.zh-Hans.lrc')); assert.deepEqual(ly.missing, ['en']);
    assert.equal(ly.tracks.find(t => t.lang === 'zh-Hans').source, 'translated');
    await assert.rejects(s.call('lyra_lyrics_import', { text: '[00:01.00]x', lang: 'zh-Hans' }), /already exists/);
    await assert.rejects(s.call('lyra_lyrics_import', { text: '[00:01.00]x', lang: 'klingon' }), /Not a language tag/);
    await assert.rejects(s.call('lyra_lyrics_import', {}), /file or text/);
    const d = await s.call('lyra_lyrics_import', { text: '星を見た\n\n光を集めて\n', draft: true }); // (words only: they wait for a person to tap the times; nothing saved)
    assert.deepEqual(d.draft, { lang: 'main', lines: 2, timed: 0 }); assert.match(d.how, /lyrics tab/);
    await assert.rejects(s.call('lyra_lyrics_import', { file: 'album/My Song.lrc', draft: true }), /draft takes text/);
    await assert.rejects(s.call('lyra_lyrics_import', { text: 'x', lang: 'ko', draft: true }), /no ko lyrics yet/);
    ly = await s.call('lyra_lyrics_edit', { ops: [{ op: 'shift', lang: 'ja-Latn', beats: 1 }, { op: 'checked', lang: 'zh-Hans', value: true }, { op: 'export', lang: 'zh-Hans', format: 'srt' }] });
    const bpm = (await s.call('lyra_song')).bpm;
    assert.equal(ly.tracks.find(t => t.lang === 'ja-Latn').shift_ms, Math.round(60000 / bpm));
    assert.equal(ly.written[0], path.join(s.music, 'lyra-exports', 'My Song.zh-Hans.srt'));
    assert.match(fs.readFileSync(ly.written[0], 'utf8'), /00:00:01,000 --> .*\r?\n我看见了星星/);
    const st = JSON.parse(fs.readFileSync(path.join(album, 'My Song.lyrics.json'), 'utf8'));
    assert.equal(st.format, 'lyra-lyrics'); assert.equal(st.main.lang, 'ja'); assert.equal(st.tracks['zh-Hans'].checked, true);
    await assert.rejects(s.call('lyra_lyrics_edit', { ops: [{ op: 'remove', lang: 'ko' }] }), /no ko lyrics/);
    f = await s.call('lyra_files');
    assert.deepEqual(f.songs[0].lyric_languages, ['ja-Latn', 'zh-Hans']); assert.deepEqual(f.songs[0].missing, ['en']);
    // a fresh player (another session, another day): the files and lyrics.json bring it all back
    await s.player.close();
    const again = await s.call('lyra_open', { song: 'album/My Song.wav' });
    assert.deepEqual(again.lyric_languages.sort(), ['ja-Latn', 'zh-Hans']); assert.deepEqual(again.missing_languages, ['en']);
    ly = await s.call('lyra_lyrics');
    assert.equal(ly.main.lang, 'ja'); assert.equal(ly.tracks.find(t => t.lang === 'ja-Latn').shift_ms, Math.round(60000 / bpm));
    const zh = ly.tracks.find(t => t.lang === 'zh-Hans'); assert.equal(zh.source, 'translated'); assert.equal(zh.checked, true);
  } finally { await s.done(); }
});

test('project: save settings, phrases, lyrics, subject and timeline cues in one file, open it again on a fresh player', async () => {
  const s = await setup(), album = path.join(s.music, 'album');
  try {
    await s.call('lyra_open', { song: 'album/My Song.wav' });
    await s.call('lyra_set', { settings: { theme: 'light', lshow: 2, lscale: 80 } });
    await s.call('lyra_phrase_edit', { ops: [{ op: 'add', t: '2.1.1', kind: 'section', role: 'drop', label: 'Drop' }] });
    await s.call('lyra_lyrics_import', { text: '[00:01.00]bonjour', lang: 'fr', source: 'translated', save: false });
    await s.call('lyra_lyrics_edit', { ops: [{ op: 'shift', lang: 'fr', by: 0.25 }, { op: 'wanted', langs: ['fr', 'en'] }] });
    await s.call('lyra_timeline', { add: [{ at: '2.1.1', set: { ring: 1, shatter: 1.6 }, ramp_bars: 1, label: 'Drop' }] });
    const tx0 = await s.call('lyra_text', { add: [{ at: '2.1.1', text: 'DROP', bars: 2, place: 'center', size: 'XL', anim: 'scramble' }] });
    assert.equal(tx0.texts[0].bar_beat, '2.1.1'); assert.equal(tx0.texts[0].size, 'XL');
    await assert.rejects(s.call('lyra_text', { add: [{ at: 1, text: 'x', place: 'nowhere' }] }), /place is one of|must be equal to one of|enum/);
    const sv = await s.call('lyra_project_save');
    assert.equal(sv.saved, path.join(album, 'My Song.lyra.json')); assert.deepEqual(sv.lyrics.tracks, ['fr']); assert.ok(sv.boundaries >= 2); assert.equal(sv.cues, 1); assert.equal(sv.texts, 1);
    const p = JSON.parse(fs.readFileSync(sv.saved, 'utf8'));
    assert.equal(p.format, 'lyra-project'); assert.equal(p.version, 2); assert.equal(p.timeline.cues[0].label, 'Drop'); assert.equal(p.timeline.texts[0].text, 'DROP'); assert.equal(p.song.name, 'My Song.wav'); assert.equal(p.settings.lshow, 2); assert.equal(p.settings.lang, undefined);
    assert.equal(p.lyrics.tracks.fr.shift_ms, 250); assert.match(p.lyrics.main.text, /hello/);
    await assert.rejects(s.call('lyra_project_save'), /already exists/);
    // another day: a fresh player; the project brings back its song and everything set on it
    await s.player.close();
    const r = await s.call('lyra_project_open', { file: 'album/My Song.lyra.json' });
    assert.equal(r.opened, path.join(album, 'My Song.wav')); assert.equal(r.same_song, true); assert.deepEqual(r.applied, ['settings', 'phrases', 'lyrics', 'timeline']); assert.deepEqual(r.left, []);
    const ly = await s.call('lyra_lyrics');
    const fr = ly.tracks.find(t => t.lang === 'fr'); assert.equal(fr.shift_ms, 250); assert.equal(fr.source, 'translated'); assert.deepEqual(ly.wanted, ['fr', 'en']);
    assert.equal(ly.show.lshow, 2); assert.equal(ly.show.lscale, 80);
    assert.ok((await s.call('lyra_phrases')).boundaries.some(b => b.label === 'Drop'));
    const tl = await s.call('lyra_timeline'); assert.equal(tl.cues.length, 1); assert.equal(tl.cues[0].bar_beat, '2.1.1'); assert.deepEqual(tl.cues[0].set, { ring: 1, shatter: 1.6 });
    await assert.rejects(s.call('lyra_timeline', { add: [{ at: 1, set: { bpm: 90 } }] }), /can't change on the timeline/);
    const tx = await s.call('lyra_text'); assert.equal(tx.texts.length, 1); assert.equal(tx.texts[0].anim, 'scramble'); assert.equal(tx.texts[0].place, 'center');
    fs.writeFileSync(path.join(album, 'newer.json'), JSON.stringify({ ...p, version: 3, scene: { layers: [] } }));
    const n = await s.call('lyra_project_open', { file: 'album/newer.json' });
    assert.deepEqual(n.left, ['scene']); assert.match(n.notes.join(' '), /newer Lyra/);
    fs.writeFileSync(path.join(album, 'list.json'), '{"format":"lyra-playlist"}');
    await assert.rejects(s.call('lyra_project_open', { file: 'album/list.json' }), /not a Lyra project/);
  } finally { await s.done(); }
});

test('scene: save the look, cues and texts as set now, use it again on the open song, inline or from the file, errors in words', async () => {
  const s = await setup(), album = path.join(s.music, 'album');
  try {
    await s.call('lyra_open', { song: 'album/My Song.wav' });
    await s.call('lyra_set', { settings: { shatter: 1.8, particles: 0 } });
    await s.call('lyra_timeline', { add: [{ at: '2.1.1', set: { ring: 1 } }] });
    await s.call('lyra_text', { add: [{ at: 0.5, text: 'Night', seconds: 1 }] });
    const sv = await s.call('lyra_scene', { save: true, name: 'Night' });
    assert.equal(sv.saved, path.join(album, 'Night.lyra-scene.json')); assert.equal(sv.cues, 1); assert.equal(sv.texts, 1);
    const sc = JSON.parse(fs.readFileSync(sv.saved, 'utf8')); assert.equal(sc.format, 'lyra-scene'); assert.equal(sc.look.shatter, 1.8); assert.equal(sc.look.bpm, undefined);
    await assert.rejects(s.call('lyra_scene', { save: true, name: 'Night' }), /already exists/);
    await s.call('lyra_set', { settings: { shatter: 1 } }); await s.call('lyra_timeline', { clear: true }); await s.call('lyra_text', { clear: true });
    const u = await s.call('lyra_scene', { open: 'album/Night.lyra-scene.json' });
    assert.deepEqual(u.applied, ['look', 'cues', 'texts']); assert.equal(u.cues, 1); assert.equal(u.texts, 1); assert.deepEqual(u.left, []);
    assert.equal((await s.call('lyra_timeline')).cues[0].bar_beat, '2.1.1');
    const i = await s.call('lyra_scene', { scene: { format: 'lyra-scene', version: 1, name: 'Drop words', cues: [], texts: [{ at: 'drop', text: 'DROP' }, { at: 120, text: 'late' }] }, parts: ['texts'] });
    assert.deepEqual(i.applied, ['texts']); assert.equal(i.left.length, 1); assert.match(i.left[0].why, /outside the song/);
    await assert.rejects(s.call('lyra_scene', {}), /one of save, open or scene/);
    await assert.rejects(s.call('lyra_scene', { scene: { format: 'lyra-project' } }), /Not a Lyra scene/);
  } finally { await s.done(); }
});

test('preset: save the look as a file, list it, put it back from the file or inline; the song\'s clock stays out; errors in words', async () => {
  const s = await setup(), album = path.join(s.music, 'album');
  try {
    await s.call('lyra_open', { song: 'album/My Song.wav' });
    await s.call('lyra_set', { settings: { shatter: 1.8, particles: 0 } });
    const sv = await s.call('lyra_preset', { save: '  Night  ' });
    assert.equal(sv.name, 'Night'); assert.equal(sv.saved, path.join(s.music, 'lyra-exports', 'presets', 'Night.lyra-preset.json')); assert.ok(sv.left_out.includes('bpm'));
    const pf = JSON.parse(fs.readFileSync(sv.saved, 'utf8'));
    assert.equal(pf.format, 'lyra-preset'); assert.equal(pf.version, 1); assert.equal(pf.settings.shatter, 1.8); assert.equal(pf.settings.particles, 0);
    assert.equal(pf.settings.bpm, undefined); assert.equal(pf.settings.lang, undefined); assert.equal(sv.settings, Object.keys(pf.settings).length);
    await assert.rejects(s.call('lyra_preset', { save: 'Night' }), /already exists/);
    fs.writeFileSync(path.join(album, 'Soft.lyra-preset.json'), JSON.stringify({ format: 'lyra-preset', version: 1, name: 'Soft', settings: { shatter: 0.6 } }));
    fs.writeFileSync(path.join(album, 'Broken.lyra-preset.json'), '{ nope');
    const ls = await s.call('lyra_preset', { list: true });
    assert.deepEqual(ls.presets.map(x => x.name).sort(), ['Night', 'Soft']); assert.equal(ls.not_read.length, 1); assert.match(ls.not_read[0].why, /not JSON/);
    await s.call('lyra_set', { settings: { shatter: 1, particles: 1 } });
    const u = await s.call('lyra_preset', { open: 'lyra-exports/presets/Night.lyra-preset.json' });
    assert.equal(u.name, 'Night'); assert.ok(u.used.includes('shatter')); assert.equal(u.left_out, undefined);
    const now = async () => JSON.parse(fs.readFileSync((await s.call('lyra_preset', { save: 'now', to: 'album/now.json', overwrite: true })).saved, 'utf8')).settings;
    assert.equal((await now()).shatter, 1.8); assert.equal((await now()).particles, 0); // (the look from the file is on the player)
    const i = await s.call('lyra_preset', { preset: { shatter: 0.4, bpm: 200, nonsense: 1 } });
    assert.equal(i.name, 'preset'); assert.deepEqual(i.used, ['shatter']); assert.deepEqual(i.left_out.sort(), ['bpm', 'nonsense']);
    assert.equal((await now()).shatter, 0.4);
    assert.equal((await s.call('lyra_preset', { preset: { shatter: 9 } })).name, 'preset'); assert.equal((await now()).shatter, 2); // (made valid)
    await assert.rejects(s.call('lyra_preset', {}), /one of save, open, preset or list/);
    await assert.rejects(s.call('lyra_preset', { preset: { format: 'lyra-scene' } }), /use lyra_scene/);
    await assert.rejects(s.call('lyra_preset', { open: 'album/Broken.lyra-preset.json' }), /not JSON/);
    await assert.rejects(s.call('lyra_preset', { preset: { bpm: 120 } }), /not a Lyra preset/i);
  } finally { await s.done(); }
});

test('a look\'s settings file: saved as .toml, read back onto its look, wrong lines named, reset and undo', async () => {
  const s = await setup(), album = path.join(s.music, 'album');
  try {
    await s.call('lyra_open', { song: 'album/My Song.wav' });
    await s.call('lyra_set', { settings: { smeteor: 0.9, look: 'star', disc: 'off' } });
    const sv = await s.call('lyra_preset', { save: 'Night', to: 'album/night.toml' });
    assert.equal(sv.look, 'star'); assert.deepEqual(sv.changed_from_default.sort(), ['disc', 'smeteor']); const text = fs.readFileSync(sv.saved, 'utf8'); assert.match(text, /^format = "lyra-look"$/m); assert.match(text, /^smeteor = 0\.9 /m); assert.match(text, /^name = "Night"$/m);
    await assert.rejects(s.call('lyra_preset', { save: 'Night', to: 'album/night.toml' }), /already exists/);
    const rs = await s.call('lyra_preset', { reset: true }); assert.equal(rs.did, 'reset'); assert.deepEqual(rs.changed_from_default, []);
    assert.deepEqual((await s.call('lyra_preset', { undo: true })).changed_from_default.sort(), ['disc', 'smeteor']);
    await s.call('lyra_look', { look: 'cute' }); assert.equal((await s.call('lyra_describe')).options.disc.value, 'corner'); // (each look has its own)
    fs.writeFileSync(path.join(album, 'hand.toml'), 'look = "star"\nsstars = 1\nsmeteor = lots\ncsparkle = 1\n');
    const r = await s.call('lyra_preset', { open: 'album/hand.toml' }); assert.equal(r.look, 'star'); assert.equal(r.settings, 1); assert.deepEqual(r.wrong_lines.map(e => e.line), [3, 4]); assert.match(r.wrong_lines[0].problem, /0 to 1/);
    const d = (await s.call('lyra_describe')).options; assert.equal(d.look.value, 'star'); assert.equal(d.sstars.value, 1); assert.equal(d.smeteor.value, 0.9); assert.equal(d.disc.value, 'corner'); assert.deepEqual(d.sstars.kept, ['star']);
    fs.writeFileSync(path.join(album, 'junk.toml'), 'hello'); await assert.rejects(s.call('lyra_preset', { open: 'album/junk.toml' }), /not used.*nothing was changed/);
    const def = fs.readFileSync(new URL('../../looks/cute.toml', import.meta.url), 'utf8'); fs.writeFileSync(path.join(album, 'cute.toml'), def); const c = await s.call('lyra_preset', { open: 'album/cute.toml' }); assert.equal(c.look, 'cute'); assert.equal(c.wrong_lines, undefined); assert.deepEqual(c.changed_from_default, []);
  } finally { await s.done(); }
});

test('3d: set a .glb as the model, read the layer and the camera, clear it, errors in words', async () => {
  const s = await setup(), album = path.join(s.music, 'album');
  try { // a .glb of one triangle
    const bin = Buffer.from(Float32Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0).buffer), j = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, nodes: [{ mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
      accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' }], bufferViews: [{ buffer: 0, byteLength: 36 }], buffers: [{ byteLength: 36 }] }).padEnd(220, ' '));
    const ch = (t, b) => { const h = Buffer.alloc(8); h.writeUInt32LE(b.length, 0); h.writeUInt32LE(t, 4); return Buffer.concat([h, b]); }, body = Buffer.concat([ch(0x4E4F534A, j), ch(0x004E4942, bin)]);
    const head = Buffer.alloc(12); head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + body.length, 8);
    fs.writeFileSync(path.join(album, 'Lyre.glb'), Buffer.concat([head, body]));
    assert.equal((await s.call('lyra_3d')).model, null);
    const r = await s.call('lyra_3d', { model: 'album/Lyre.glb' });
    assert.deepEqual(r.model, { name: 'Lyre.glb', triangles: 1, meshes: 1, pictures: 0, left_out: 0, animations: [], animation_now: null });
    await s.call('lyra_set', { settings: { g3: 'on', g3yaw: 45, g3dist: 6 } });
    const c = await s.call('lyra_3d', { at: 0 }); assert.equal(c.on, true); assert.equal(c.settings.g3yaw, 45); assert.equal(c.camera.distance, 6); assert.equal(c.camera.yaw_deg, 45);
    assert.equal((await s.call('lyra_3d', { clear: true })).model, null);
    await assert.rejects(s.call('lyra_3d', { model: 'album/Lyre.glb', clear: true }), /model or clear, not both/);
    await assert.rejects(s.call('lyra_3d', { model: 'album/My Song.lrc' }), /should be a \.glb or \.gltf file/);
    fs.writeFileSync(path.join(album, 'Bad.glb'), 'nope');
    await assert.rejects(s.call('lyra_3d', { model: 'album/Bad.glb' }), /Could not read Bad\.glb/);
  } finally { await s.done(); }
});
