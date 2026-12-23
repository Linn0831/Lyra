// lyra.html is built from src/ (node tools/build.mjs): the file in the repository must be exactly what the sources make,
// and the wallpaper must be the one built from it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildPlayer, parts, ROOT } from '../tools/build.mjs';

test('lyra.html is what src/ builds', () => {
  assert.ok(parts().length >= 20);
  assert.equal(fs.readFileSync(path.join(ROOT, 'lyra.html'), 'utf8'), buildPlayer(), 'run node tools/build.mjs');
});
test('the wallpaper is built from the current lyra.html', () => {
  const html = fs.readFileSync(path.join(ROOT, 'lyra.html'), 'utf8'), we = fs.readFileSync(path.join(ROOT, 'wallpaper', 'index.html'), 'utf8');
  const strip = s => s.replace(/<script>window\.LYRA_WE = 1;[^<]*<\/script>\r?\n/, '').replace(/<title>[^<]*<\/title>/, '').replace(/<style id="lyra-fonts">[\s\S]*?<\/style>\r?\n/, ''); // (the settings window's faces stay out of the wallpaper)
  assert.equal(strip(we), strip(html), 'run node tools/build.mjs (it rebuilds wallpaper/ too)');
});
