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
    assert.equal(s.tools.length, 15);
    for (const t of s.tools) {
      assert.match(t.name, /^lyra_[a-z_]+$/); assert.ok(t.description.length > 40, t.name);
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

    const small = await s.call('lyra_data', { from: 1, to: 2, fps: 10 });
    assert.equal(small.channels.kick.length, 10);
    const big = await s.call('lyra_data', { fps: 240 });
    assert.ok(!big.channels && big.note && big.meta.frames === 1200);
    const saved = await s.call('lyra_data', { save: 'data.json', bands: 8 });
    assert.equal(JSON.parse(fs.readFileSync(saved.saved, 'utf8')).channels.kick.length, 150);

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
