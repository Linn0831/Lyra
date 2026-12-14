// build-guide.mjs - copies cue-midi.js and the example files into guide.html, so the guide is one self-contained
// file that works from file://. Rerun after changing cue-midi.js or the examples: node build-guide.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const read = f => readFileSync(here + f);
const lf = s => s.replace(/\r\n/g, '\n');
let html = lf(read('guide.html').toString('utf8'));
const lib = lf(read('cue-midi.js').toString('utf8')).trimEnd();
if (/<\/script/i.test(lib)) throw new Error('cue-midi.js contains </script>: cannot inline');
const examples = `const EXAMPLES = {\n  mid: '${read('example/cue-example.mid').toString('base64')}',\n  broken: '${read('example/broken-example.mid').toString('base64')}',\n  json: '${read('example/cue-example.json').toString('base64')}',\n};`;
function region(src, begin, end, body) {
  const a = src.indexOf(begin), b = src.indexOf(end);
  if (a < 0 || b < a) throw new Error('marker not found: ' + begin);
  const lineEnd = src.indexOf('\n', a) + 1;
  return src.slice(0, lineEnd) + body + '\n' + src.slice(b);
}
html = region(html, '// BEGIN cue-midi.js', '// END cue-midi.js', lib);
html = region(html, '// BEGIN examples', '// END examples', examples);
writeFileSync(here + 'guide.html', html.replace(/\n/g, '\r\n'));
console.log(`guide.html: ${html.length} chars (cue-midi.js ${lib.length}, examples ${examples.length})`);
