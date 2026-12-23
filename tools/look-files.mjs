// Writes looks/default.toml, cute.toml and star.toml: each look's settings file with every setting at its default, straight from the
// player's own code (lyra.html, so run tools/build.mjs first). node tools/look-files.mjs ; --check only says whether they are up to date
// (test/look-config.test.mjs does the same check). Notes in English and Simplified Chinese.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './build.mjs';
import { loadPage } from '../mcp/test/page-harness.mjs';

export async function lookFiles() {
  const p = await loadPage(), out = {};
  for (const look of JSON.parse(p.run('JSON.stringify(LOOKS)'))) out[`${look}.toml`] = p.run(`lcWrite('${look}', lcDefaults('${look}'), { langs: ['en', 'zh-Hans'] })`);
  return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let stale = 0; const files = await lookFiles();
  for (const [name, text] of Object.entries(files)) { const f = path.join(ROOT, 'looks', name), old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n') : '';
    if (process.argv.includes('--check')) { if (old !== text) { stale++; console.log(`looks/${name} differs from the player: run node tools/look-files.mjs`); } } else { fs.writeFileSync(f, text); console.log(`looks/${name}`); } }
  if (process.argv.includes('--check') && !stale) console.log('looks/ is up to date');
  process.exit(stale ? 1 : 0);
}
