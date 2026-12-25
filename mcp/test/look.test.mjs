// lyra_look (the looks, src/js/74-look.js) through lib/player.mjs, with the stand-in browser (the page's real code in a vm).
// The stand-in page reads no pictures, so a key visual itself is tried in a real browser (docs/LOOKS.md, "What has been tested").
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Folders } from '../lib/folders.mjs';
import { Player } from '../lib/player.mjs';
import { makeTools } from '../lib/tools.mjs';
import { fakeLaunch } from './fake-browser.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
async function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-look-')), music = path.join(dir, 'Music');
  fs.mkdirSync(music, { recursive: true });
  fs.writeFileSync(path.join(music, 'sky.gif'), 'GIF89a');
  const folders = new Folders([music]), fake = fakeLaunch(), player = new Player({ repo: REPO, folders, port: 0, launch: fake.launch });
  const { tools } = makeTools({ player, folders, repo: REPO });
  const call = async (name, args = {}) => tools.find(t => t.name === name).run(args, { signal: new AbortController().signal, progress: () => {} });
  return { music, call, done: async () => { await player.close(); fs.rmSync(dir, { recursive: true, force: true }); } };
}

test('lyra_look switches the look, and lyra_describe and lyra_set know its settings', async () => {
  const s = await setup();
  try {
    let r = await s.call('lyra_look', {});
    assert.equal(r.look, 'default'); assert.deepEqual(r.looks, ['default', 'cute', 'star', 'crystal']); assert.equal(r.keyVisual, null);
    r = await s.call('lyra_look', { look: 'cute' });
    assert.equal(r.look, 'cute'); assert.equal(r.palette, 'night'); assert.equal(r.spectrum, 'ring');
    const d = await s.call('lyra_describe');
    for (const k of ['look', 'kvfit', 'cspec', 'csparkle', 'cbubble', 'kvmove']) assert.ok(d.options[k] && d.options[k].about, k);
    const set = await s.call('lyra_set', { settings: { theme: 'light', kvfit: 'card', cspec: 'bars', csparkle: 0.3, cbubble: false } });
    assert.deepEqual(set.set, { theme: 'light', kvfit: 'card', cspec: 'bars', csparkle: 0.3, cbubble: 0 });
    r = await s.call('lyra_look', {}); assert.equal(r.palette, 'day'); assert.equal(r.spectrum, 'bars');
    r = await s.call('lyra_look', { look: 'star' }); assert.equal(r.palette, 'chart'); assert.equal(r.spectrum, 'astrolabe'); // (the star look, with the light theme: the star chart)
    for (const k of ['sspec', 'sstars', 'smeteor', 'sturn', 'smove', 'sbounce', 'slyre']) assert.ok(d.options[k] && d.options[k].about, k);
    r = await s.call('lyra_look', { look: 'default' }); assert.equal(r.look, 'default'); assert.equal(r.palette, null);
  } finally { await s.done(); }
});
test('lyra_look checks its input before the page sees it', async () => {
  const s = await setup();
  try {
    await assert.rejects(s.call('lyra_look', { file: 'sky.png', clear: true }), /file or clear, not both/);
    await assert.rejects(s.call('lyra_look', { file: 'sky.gif' }), /\.png|picture/);
    await assert.rejects(s.call('lyra_look', { file: path.join(os.tmpdir(), 'elsewhere.png') }), /outside|no file/);
    await assert.rejects(s.call('lyra_look', { look: 'loud' }), /look should be one of default, cute/);
  } finally { await s.done(); }
});
