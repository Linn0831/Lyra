// Twinkle in one file: the player (../src: its page's styles and all its script but the parts in DROP), the edits of src/edits.mjs, and this folder's own
// parts -> OUT/twinkle.html, which asks for a song.  With --plain, OUT/plain.html: the same without Christmas, to hold against the player.
//   TOOLS=<node_modules with acorn, eslint-scope, esbuild> node build.mjs OUTDIR [SONGDIR] [--plain]
// A page can also carry one song: SONGDIR then holds song.json { file, len (seconds), bpm, name, about } with the file it names beside it, and, if wanted, credit.html, small print for the greeting.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url'; import { FIT, PAGE, SWAPS, DROP } from './src/edits.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url)), player = path.join(dir, '..', 'src'), plain = process.argv.includes('--plain'), [out, dirOfSong] = process.argv.slice(2).filter(a => a !== '--plain'), name = plain ? 'plain.html' : 'twinkle.html';
const read = (...p) => fs.readFileSync(path.join(...p), 'utf8').replace(/\r\n/g, '\n'), src = f => read(dir, 'src', f), req = createRequire(import.meta.url), tool = n => req(path.join(process.env.TOOLS || path.join(dir, 'node_modules'), n)), esbuild = tool('esbuild'), acorn = tool('acorn'), scope = tool('eslint-scope');

// ---------- the script: the player's parts in their order, ours among them
const parts = fs.readdirSync(path.join(player, 'js')).filter(f => /^\d\d-[a-z0-9-]+\.js$/.test(f)).sort().map(f => { if (f in DROP) return [f, DROP[f]]; const t = read(player, 'js', f), inc = /^\/\/ @@INCLUDE ([\w./-]+)\n$/.exec(t); return [f, inc ? read(dir, '..', inc[1]) : t]; });
for (const [file, from, to] of [...FIT, ...PAGE, ...(plain ? [] : SWAPS)]) { const f = parts.find(x => x[0] === file), n = f ? f[1].split(from).length - 1 : 0; if (n !== 1) throw new Error(`${file}: found ${n} times: ${from}`); f[1] = f[1].replace(from, () => to); }
const put = (before, ...files) => parts.splice(parts.findIndex(x => x[0] === before), 0, ...files.map(f => ['twinkle/' + f, src(f)])); put('03-settings.js', 'view.js'); put('99-start.js', ...(plain ? [] : ['swaps.js']), 'buttons.js', 'front.js');
// a function declared again takes the place of the player's (the last one counts); only these are meant to
const OURS = ['lkBubbles', 'lnNote', 'hud'], funs = t => [...t.matchAll(/^(?:async )?function\*? ([\w$]+)/gm)].map(m => m[1]), theirs = new Set(parts.filter(p => !p[0].startsWith('twinkle/')).flatMap(p => funs(p[1])));
for (const [f, t] of parts) if (f.startsWith('twinkle/')) for (const x of funs(t)) if (theirs.has(x) !== OURS.includes(x)) throw new Error(`${f}: ${x} ${theirs.has(x) ? 'is also a function of the player' : 'is no longer in the player'}`);
let js = parts.map(p => p[1]).join(''); const walk = (n, f) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { for (const x of n) walk(x, f); return; } if (n.type && f(n) === false) return; for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end' && k !== 'range') walk(n[k], f); };
{ // one language: of every table by language only the English stays
  const cut = []; walk(acorn.parse(js, { ecmaVersion: 'latest' }), n => { if (n.type !== 'ObjectExpression') return; const key = p => p.key && (p.key.name || p.key.value), ks = n.properties.map(key); if (!ks.includes('en') || !ks.includes('zh-Hans')) return; cut.push([n.start, n.end, '{ ' + n.properties.filter(p => key(p) === 'en').map(p => js.slice(p.start, p.end)).join(', ') + ' }']); return false; });
  for (const [a, b, t] of cut.sort((x, y) => y[0] - x[0])) js = js.slice(0, a) + t + js.slice(b);
}
js = esbuild.transformSync(js, { minifyWhitespace: true, minifySyntax: true, target: 'es2022', charset: 'utf8' }).code.replace(/lyra/g, 'twinkle').replace(/Lyra/g, 'Twinkle').replace(/LYRA/g, 'TWINKLE'); // (the comments stay in the sources; the page keeps its things under a name of its own)
if (/<\/script/i.test(js)) throw new Error('a closing script tag inside the script');
{ const ast = acorn.parse(js, { ecmaVersion: 'latest', ranges: true }), m = scope.analyze(ast, { ecmaVersion: 2022 }), known = new Set([...Object.getOwnPropertyNames(globalThis), ...src('browser.txt').split(/\s+/)]), sure = new Set(); walk(ast, n => { if (n.type === 'UnaryExpression' && n.operator === 'typeof' && n.argument.type === 'Identifier') sure.add(n.argument.name); });
  const miss = [...new Set(m.globalScope.through.map(r => r.identifier.name))].filter(x => !known.has(x) && !sure.has(x)); if (miss.length) throw new Error('names that nothing declares: ' + miss.join(' ')); }

// ---------- the page around it
const carried = f => path.join(dirOfSong, f), song = dirOfSong ? JSON.parse(fs.readFileSync(carried('song.json'), 'utf8')) : null, credit = song && fs.existsSync(carried('credit.html')) ? `<small>${fs.readFileSync(carried('credit.html'), 'utf8').trim()}</small>` : '';
const css = /<style>([\s\S]*?)<\/style>/.exec(read(player, 'page.html'))[1] + read(player, 'panel.css') + src('page.css') + src('buttons.css');
const fill = { '/*CSS*/': esbuild.transformSync(css, { loader: 'css', minifyWhitespace: true }).code.replace(/"Lyra Round"/g, '"M PLUS Rounded 1c"').replace(/Lyra/g, 'Twinkle').replace(/lyra/g, 'twinkle'), '/*FONT*/': fs.readFileSync(path.join(dir, 'src', 'rounded.woff2')).toString('base64'), '/*JS*/': js, '/*ABOUT*/': song ? song.about : 'It moves to a song of your own, which stays in the page.', '/*CREDIT*/': credit,
  '/*MAP*/': JSON.stringify(song && (({ len, bpm, name }) => ({ len, bpm, name }))(song)), '/*TUNE*/': song ? fs.readFileSync(carried(song.file)).toString('base64') : '' };
let html = src('page.html'); for (const [k, v] of Object.entries(fill)) { if (html.split(k).length !== 2) throw new Error('no place for ' + k); html = html.replace(k, () => v); }
const words = html.replace(fill['/*TUNE*/'], '').replace(fill['/*FONT*/'], '').match(/[一-鿿]+|lyra|linn/gi); if (words) console.log('look at these:', [...new Set(words)].join(' '));
fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, name), html); console.log(name, (html.length / 1048576).toFixed(2), 'MB, of it the script', Math.round(js.length / 1024), 'KB');
