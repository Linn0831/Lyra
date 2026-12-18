// server.mjs as an AI app starts it: a child process spoken to over stdin and stdout (newline-delimited JSON-RPC).
// No browser is needed for these calls; LYRA_BROWSER points at a file that does not exist, so a tool that needs one says so.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SERVER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../server.mjs');

function start(folder, env = {}) {
  const p = spawn(process.execPath, [SERVER, folder], { env: { ...process.env, LYRA_BROWSER: path.join(folder, 'no-browser-here'), LYRA_PORT: '0', ...env }, stdio: ['pipe', 'pipe', 'pipe'] });
  let buf = '', err = ''; const waiting = new Map(), notes = [];
  p.stdout.setEncoding('utf8'); p.stderr.setEncoding('utf8'); p.stderr.on('data', d => { err += d; });
  p.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); const m = JSON.parse(line);
    if (m.id !== undefined && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } else notes.push(m); } });
  let id = 0;
  const raw = line => p.stdin.write(line + '\n');
  const req = (method, params) => new Promise(r => { const i = ++id; waiting.set(i, r); raw(JSON.stringify({ jsonrpc: '2.0', id: i, method, params })); });
  const exited = new Promise(r => p.on('exit', code => r(code)));
  return { p, req, raw, notes, exited, stderr: () => err, call: async (name, args) => (await req('tools/call', { name, arguments: args })).result };
}
const text = r => r.content.map(c => c.text).join('\n');

test('initialize, list, call, resources, errors; stdout carries nothing but protocol', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-proto-'));
  fs.writeFileSync(path.join(dir, 'a.mp3'), 'x'); fs.mkdirSync(path.join(dir, 'sub')); fs.writeFileSync(path.join(dir, 'sub', 'b.flac'), 'x');
  const s = start(dir);
  try {
    const init = await s.req('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '0' } });
    assert.equal(init.result.protocolVersion, '2025-06-18'); assert.equal(init.result.serverInfo.name, 'lyra'); assert.ok(init.result.capabilities.tools);
    assert.match(init.result.instructions, /lyra_open/);
    s.raw(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }));
    const old = await s.req('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'old', version: '0' } });
    assert.equal(old.result.protocolVersion, '2024-11-05');
    const future = await s.req('initialize', { protocolVersion: '2099-01-01', capabilities: {}, clientInfo: { name: 'new', version: '0' } });
    assert.equal(future.result.protocolVersion, '2025-11-25');
    assert.deepEqual((await s.req('ping')).result, {});

    const list = (await s.req('tools/list')).result.tools;
    assert.deepEqual(list.map(t => t.name).sort(), ['lyra_3d', 'lyra_data', 'lyra_describe', 'lyra_export', 'lyra_export_status', 'lyra_files', 'lyra_import_code', 'lyra_look', 'lyra_lyrics', 'lyra_lyrics_edit', 'lyra_lyrics_import', 'lyra_obs_source', 'lyra_open', 'lyra_phrase_edit', 'lyra_phrase_import', 'lyra_phrases', 'lyra_preset', 'lyra_project_open', 'lyra_project_save', 'lyra_scene', 'lyra_set', 'lyra_song', 'lyra_still', 'lyra_subject', 'lyra_text', 'lyra_timeline', 'lyra_video', 'lyra_xfd']);

    const files = JSON.parse(text(await s.call('lyra_files', {})));
    assert.equal(files.total_songs, 2); assert.deepEqual(files.allowed_folders, [{ folder: dir, exists: true }]);
    const out = await s.call('lyra_open', { song: '/etc/passwd' });
    assert.equal(out.isError, true); assert.match(text(out), /outside the folders/);
    const nob = await s.call('lyra_open', { song: 'a.mp3' });
    assert.equal(nob.isError, true); assert.match(text(nob), /LYRA_BROWSER/);
    const st = JSON.parse(text(await s.call('lyra_export_status', {})));
    assert.equal(st.state, 'none');

    const unknown = await s.req('tools/call', { name: 'nope', arguments: {} });
    assert.equal(unknown.error.code, -32602);
    assert.equal((await s.req('no/such/method')).error.code, -32601);
    const res = (await s.req('resources/list')).result.resources;
    assert.deepEqual(res.map(r => r.uri), ['lyra://docs/for-ai', 'lyra://docs/data-format', 'lyra://docs/lyrics']);
    const doc = (await s.req('resources/read', { uri: 'lyra://docs/data-format' })).result.contents[0];
    assert.equal(doc.mimeType, 'text/markdown'); assert.ok(doc.text.length > 500);
    assert.equal((await s.req('resources/read', { uri: 'lyra://docs/nope' })).error.code, -32002);

    s.raw('this is not json');
    s.raw(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 99 } }));
    assert.equal((await s.req('ping')).result !== undefined, true);
    assert.ok(s.notes.some(m => m.error && m.error.code === -32700));
    assert.ok(s.notes.every(m => m.jsonrpc === '2.0'));
    assert.match(s.stderr(), /ready/);
  } finally { s.p.stdin.end(); }
  assert.equal(await s.exited, 0); // (the app closing the connection ends the server)
  fs.rmSync(dir, { recursive: true, force: true });
});

test('--version and --help answer without starting', async () => {
  const run = arg => new Promise(r => { const p = spawn(process.execPath, [SERVER, arg]); let o = ''; p.stdout.on('data', d => { o += d; }); p.on('exit', c => r([c, o])); });
  const [c1, v] = await run('--version'); assert.equal(c1, 0); assert.match(v, /^\d+\.\d+\.\d+/);
  const [c2, h] = await run('--help'); assert.equal(c2, 0); assert.match(h, /README/);
});
