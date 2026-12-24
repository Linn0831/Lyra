// The player's cute look and this page's sky.js as one closed piece of script: from src/js/ of the player only what the picture calls for (followed from
// name to name), with the edits of src/swaps.mjs, a name declared again in ties.js, sky.js or swaps.js taking the place of the player's. Comments go.
//   import { join } from './join.mjs';   join(PLAYER_SRC_JS, SRC, { acorn, scope, esbuild }, plain) -> 'const Sky = ...'     (plain: without Christmas, to compare with the player)
import fs from 'fs'; import path from 'path'; import { FIT, SWAPS } from './src/swaps.mjs';
const PARTS = ['02-core.js', '03-settings.js', '10-layers.js', '20-analysis.js', '23-analysis-worker.js', '70-phrases.js', '72-subject.js', '74-look.js', '75-look-notes.js', '80-gl3d.js', '83-gl3d-forms.js', '84-gl3d-more.js'];
const RUN = [/^Object\.assign\(PDEF,/, /^Object\.assign\(LN_KINDS,/, /^Object\.assign\(PCHO,/]; // statements that have to run (all others at the top level are the player's own start)
const ROOTS = ['view', 'draw', 'hear', 'use', 'forget', 'outline', 'WARM', 'star'];
export function join(player, own, { acorn, scope, esbuild }, plain) {
  const read = (d, f) => [f, fs.readFileSync(path.join(d, f), 'utf8')], files = [read(own, 'ties.js'), ...PARTS.map(f => read(player, f)), read(own, 'sky.js'), ...(plain ? [] : [read(own, 'swaps.js')])], rank = f => ['ties.js', 'sky.js', 'swaps.js'].indexOf(f);
  for (const [file, from, to] of [...FIT, ...(plain ? [] : SWAPS)]) { const f = files.find(x => x[0] === file), n = f[1].split(from).length - 1; if (n !== 1) throw new Error(`${file}: found ${n} times: ${from}`); f[1] = f[1].replace(from, () => to); }
  const names = p => p.type === 'Identifier' ? [p.name] : p.type === 'ArrayPattern' ? p.elements.filter(Boolean).flatMap(names) : p.type === 'ObjectPattern' ? p.properties.flatMap(x => names(x.value || x.argument)) : p.type === 'AssignmentPattern' ? names(p.left) : [];
  const decl = new Map(), items = []; // each declaration of the top level on its own, so that one name of a line can be replaced
  for (const [file, text] of files) {
    const ast = acorn.parse(text, { ecmaVersion: 2024, ranges: true }), mine = [], add = (n, ids, pre) => mine.push({ names: ids, a: n.start, b: n.end, pre, text: text.slice(n.start, n.end), uses: new Set(), file });
    for (const n of ast.body) {
      if (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') add(n, [n.id.name], '');
      else if (n.type === 'VariableDeclaration') for (const d of n.declarations) add(d, names(d.id), n.kind + ' ');
      else if (RUN.some(r => r.test(text.slice(n.start, n.end)))) add(n, [], 'run');
    }
    const sm = scope.analyze(ast, { ecmaVersion: 2024 }), gs = sm.globalScope, walk = s => { for (const r of s.references) if (!r.resolved || r.resolved.scope === gs) { const at = r.identifier.start, it = mine.find(x => x.a <= at && at < x.b); if (it) it.uses.add(r.identifier.name); } s.childScopes.forEach(walk); }; walk(gs);
    for (const it of mine) { it.i = items.length; items.push(it); }
  }
  for (const it of items) for (const x of it.names) if (!decl.has(x) || rank(it.file) >= rank(items[decl.get(x)].file)) decl.set(x, it.i); // (swaps.js over sky.js over ties.js over the player)
  const live = new Set(), todo = [...ROOTS.map(r => { if (!decl.has(r)) throw new Error('no ' + r); return decl.get(r); }), ...items.filter(x => x.pre === 'run').map(x => x.i)];
  while (todo.length) { const i = todo.pop(); if (live.has(i)) continue; live.add(i); for (const x of items[i].uses) if (decl.has(x)) todo.push(decl.get(x)); }
  const body = items.filter(x => live.has(x.i)).map(x => x.pre === 'run' ? x.text : x.pre + x.text + (x.pre ? ';' : '')).join('\n');
  const code = `const Sky = (function (cv0) {\nconst document = { createElement: n => globalThis.document.createElement(n), getElementById: () => cv0 };\n${body.replaceAll('lyra-phrases', 'phrases')}\nreturn { view, draw, hear, use, forget, outline, WARM, star };\n})(document.getElementById('view'));\n`;
  return { missing: [...new Set(items.filter(x => live.has(x.i)).flatMap(x => [...x.uses]))].filter(x => !decl.has(x)), code: esbuild.transformSync(code, { minifyWhitespace: true, minifySyntax: true, target: 'es2020', charset: 'utf8' }).code, plain: code, kept: items.filter(x => live.has(x.i)).flatMap(x => x.names) };
}
