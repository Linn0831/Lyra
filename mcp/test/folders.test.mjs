// The folders the tools may use: paths outside them are refused, files are not overwritten unless asked.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Folders, folderList } from '../lib/folders.mjs';
import { seconds } from '../lib/tools.mjs';

test('the folder list: arguments, then LYRA_FOLDERS, then Music', () => {
  const home = path.resolve('/home/someone');
  assert.deepEqual(folderList(['~/a', '--x', 'b'], {}, home), [path.join(home, 'a'), path.resolve('b')]);
  assert.deepEqual(folderList([], { LYRA_FOLDERS: ['/x', '/y'].join(path.delimiter) }, home), [path.resolve('/x'), path.resolve('/y')]);
  assert.deepEqual(folderList([], {}, home), [path.join(home, 'Music')]);
});

test('inside, outside, links, overwrite', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-folders-')), root = path.join(dir, 'music'), other = path.join(dir, 'other');
  fs.mkdirSync(path.join(root, 'a', 'b', 'c', 'd'), { recursive: true }); fs.mkdirSync(other);
  fs.writeFileSync(path.join(root, 'song.mp3'), 'x'); fs.writeFileSync(path.join(root, 'a', 'b', 'c', 'deep.wav'), 'x'); fs.writeFileSync(path.join(root, 'a', 'b', 'c', 'd', 'deeper.wav'), 'x');
  fs.writeFileSync(path.join(root, 'notes.txt'), 'x'); fs.writeFileSync(path.join(other, 'secret.mp3'), 'x');
  const f = new Folders([root]);
  try {
    assert.equal(f.song('song.mp3'), path.join(root, 'song.mp3'));
    assert.throws(() => f.song('../other/secret.mp3'), /outside the folders/);
    assert.throws(() => f.song(path.join(other, 'secret.mp3')), /outside the folders/);
    assert.throws(() => f.song('notes.txt'), /does not look like a song/);
    assert.throws(() => f.song('a'), /is a folder/);
    assert.throws(() => f.resolve(root + '-evil/x'), /outside the folders/); // (a sibling whose name starts the same)
    let linked = false;
    try { fs.symlinkSync(other, path.join(root, 'link'), 'dir'); linked = true; } catch (e) { /* no links here (Windows without the right) */ }
    if (linked) assert.throws(() => f.song('link/secret.mp3'), /outside the folders/);
    assert.throws(() => f.out('song.mp3', '.mp3', false), /already exists/);
    assert.equal(f.out('song.mp3', '.mp3', true), path.join(root, 'song.mp3'));
    assert.throws(() => f.out('new.png', '.mp4', false, 'video file'), /should end in \.mp4/);
    assert.equal(f.out('x/y/new.png', '.png', false), path.join(root, 'x', 'y', 'new.png')); assert.ok(fs.existsSync(path.join(root, 'x', 'y')));
    assert.throws(() => f.outDir('a', false), /already has files/);
    assert.equal(f.outDir('fresh', false), path.join(root, 'fresh'));
    assert.throws(() => f.outDir('song.mp3', true), /is a file/);
    const s = f.songs();
    assert.deepEqual(s.songs.map(x => path.basename(x.path)).sort(), ['deep.wav', 'song.mp3']); // (three levels down at most)
    assert.deepEqual(f.rootOf(path.join(root, 'a', 'b', 'c', 'deep.wav')), { index: 0, parts: ['a', 'b', 'c', 'deep.wav'] });
    assert.throws(() => f.rootOf(path.join(other, 'secret.mp3')), /outside/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('times: seconds or minutes:seconds', () => {
  assert.equal(seconds(75.5), 75.5); assert.equal(seconds('75.5'), 75.5); assert.equal(seconds('1:15.5'), 75.5); assert.equal(seconds('1:00:01'), 3601);
  assert.equal(seconds(undefined), undefined); assert.throws(() => seconds('soon'), /minutes:seconds/);
});
