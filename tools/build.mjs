// Builds the player, lyra.html, from its sources: src/page.html (the page around the script) and src/js/*.js (the script, in
// parts, joined in file-name order into the page's one <script>). The parts share one scope, as the one script did: a part may use
// anything an earlier part declares. Edit the sources, then run
//   node tools/build.mjs           writes lyra.html (CRLF line ends, as before) and rebuilds wallpaper/
//   node tools/build.mjs --check   only checks that lyra.html is what the sources make (exit 1 if not)
// A part that is only the line "// @@INCLUDE cue/cue-midi.js" brings in that file whole (one copy of the cue-midi reader).
// test/build.test.mjs runs the check, so lyra.html and the sources cannot drift apart.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');

export function parts() { return fs.readdirSync(path.join(SRC, 'js')).filter(f => /^\d\d-[a-z0-9-]+\.js$/.test(f)).sort(); }

export function buildPlayer() {
  const page = fs.readFileSync(path.join(SRC, 'page.html'), 'utf8').replace(/\r\n/g, '\n');
  if (page.split('@@PARTS@@').length !== 2) throw new Error('src/page.html needs exactly one @@PARTS@@ line');
  const js = parts().map(f => {
    let text = fs.readFileSync(path.join(SRC, 'js', f), 'utf8').replace(/\r\n/g, '\n');
    const inc = /^\/\/ @@INCLUDE ([\w./-]+)\n$/.exec(text); // a part that is only "// @@INCLUDE <file>": that file of the repository, as it is
    if (inc) text = fs.readFileSync(path.join(ROOT, inc[1]), 'utf8').replace(/\r\n/g, '\n');
    if (!text.endsWith('\n')) throw new Error(`src/js/${f} should end with a line break`);
    if (/<\/script/i.test(text)) throw new Error(`src/js/${f} contains </script`);
    return text;
  }).join('');
  return page.replace('@@PARTS@@\n', () => js).replace(/\n/g, '\r\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = path.join(ROOT, 'lyra.html'), html = buildPlayer();
  if (process.argv.includes('--check')) {
    const same = fs.readFileSync(out, 'utf8') === html;
    console.log(same ? 'lyra.html is up to date' : 'lyra.html differs from src/: run node tools/build.mjs');
    process.exit(same ? 0 : 1);
  }
  fs.writeFileSync(out, html);
  console.log(`lyra.html: ${parts().length} parts, ${Buffer.byteLength(html)} bytes`);
  execFileSync(process.execPath, [path.join(ROOT, 'wallpaper', 'build.js')], { stdio: 'inherit' });
}
