// Lyra's logos (brand/): the SVG files are what brand/gen.mjs makes, each is a plain self-contained picture, the player's copy of the
// marks (src/js/76-brand.js) puts the stars where the files do, and the licence note is there.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { files, HERE, STAR_LYRE_PTS, STAR_CANDY_PTS } from '../brand/gen.mjs';

test('brand/: the files are what brand/gen.mjs makes (run node brand/gen.mjs after changing it)', () => {
  const all = files(), names = Object.keys(all);
  assert.equal(names.length, 24);
  for (const n of names) assert.equal(fs.readFileSync(path.join(HERE, n), 'utf8'), all[n], n);
  for (const dir of ['star-lyre', 'star-candy']) assert.deepEqual(fs.readdirSync(path.join(HERE, dir)).sort(), names.filter(n => n.startsWith(dir + '/')).map(n => n.slice(dir.length + 1)).sort());
});

test('brand/: each SVG is a plain picture: no script, no links out, no fonts, no pictures of anything else, a title', () => {
  for (const [n, s] of Object.entries(files())) {
    assert.match(s, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="[-\d. ]+" width="[\d.]+" height="[\d.]+" role="img" aria-label="Lyra"><title>Lyra<\/title>/, n);
    assert.ok(!/<script|<image|<text|<foreignObject|href=|url\((?!#)|font-family|@import|on[a-z]+=/i.test(s), n);
    assert.equal((s.match(/<svg/g) || []).length, 1, n);
    for (const id of s.matchAll(/url\(#([\w-]+)\)/g)) assert.ok(s.includes(`id="${id[1]}"`), n + ' ' + id[1]);
  }
});

test('the player draws the same marks: its stars sit where the files put them', () => {
  const src = fs.readFileSync(new URL('../src/js/76-brand.js', import.meta.url), 'utf8');
  const m = /const BRAND = (\(\(\) => \{[\s\S]*?\n\}\)\(\));/.exec(src); assert.ok(m);
  const B = vm.runInNewContext(m[1], { Math, Object });
  const close = (a, b) => { for (const k in b) { assert.ok(Math.abs(a[k][0] - b[k][0]) < 1e-9 && Math.abs(a[k][1] - b[k][1]) < 1e-9, k); } };
  close(B.lyre, STAR_LYRE_PTS()); close(B.candy, STAR_CANDY_PTS());
  const svg = fs.readFileSync(path.join(HERE, 'star-candy/icon-day.svg'), 'utf8');
  for (const c of Object.values(B.candyPal.day)) assert.ok(svg.includes(c), c);
});

test('brand/README: the licence (MIT, as the code) and Linn\'s words, in both languages', () => {
  for (const f of ['README.md', 'README.zh-CN.md']) {
    const t = fs.readFileSync(path.join(HERE, f), 'utf8');
    assert.match(t, /MIT/, f); assert.ok(t.includes('除了linn art,其它的都是公开使用'), f);
    for (const n of Object.keys(files())) assert.ok(t.includes(n.split('/')[0]), f);
  }
});
