// The player's cute look and this page's sky.js as one closed piece of script: from src/js/ of the player only what the picture calls for (followed from
// name to name), a name declared again in ties.js or sky.js taking the place of the player's. Comments and long names go, so the page stays small.
//   import { join } from './join.mjs';   join(PLAYER_SRC_JS, SRC, { acorn, scope, esbuild }) -> 'const Sky = ...'
import fs from 'fs'; import path from 'path';
const PARTS = ['02-core.js', '03-settings.js', '10-layers.js', '20-analysis.js', '74-look.js', '75-look-notes.js'];
const RUN = [/^Object\.assign\(PDEF,/, /^Object\.assign\(LN_KINDS,/, /^Object\.assign\(PCHO,/, /^NIGHT\./, /^let from = 0/, /^for \(const s of STRINGS\)/]; // statements that have to run (all others at the top level are the player's own start)
const ROOTS = ['view', 'draw', 'hear', 'use', 'outline', 'WARM', 'LAY'];
export function join(player, own, { acorn, scope, esbuild }) {
  const read = (d, f) => [f, fs.readFileSync(path.join(d, f), 'utf8')], files = [read(own, 'ties.js'), ...PARTS.map(f => read(player, f)), read(own, 'sky.js')];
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
    for (const it of mine) { it.i = items.length; items.push(it); if (file !== 'ties.js') for (const x of it.names) decl.set(x, it.i); }
  }
  for (const it of items) if (it.file === 'ties.js') for (const x of it.names) if (!decl.has(x) || items[decl.get(x)].file !== 'sky.js') decl.set(x, it.i); // (sky.js over ties.js over the player)
  const live = new Set(), todo = [...ROOTS.map(r => { if (!decl.has(r)) throw new Error('no ' + r); return decl.get(r); }), ...items.filter(x => x.pre === 'run').map(x => x.i)];
  while (todo.length) { const i = todo.pop(); if (live.has(i)) continue; live.add(i); for (const x of items[i].uses) if (decl.has(x)) todo.push(decl.get(x)); }
  const body = items.filter(x => live.has(x.i)).map(x => x.pre === 'run' ? x.text : x.pre + x.text + (x.pre ? ';' : '')).join('\n');
  const code = `const Sky = (function (cv0) {\nconst document = { createElement: n => globalThis.document.createElement(n), getElementById: () => cv0 };\n${body}\nreturn { view, draw, hear, use, outline, WARM, LAY };\n})(document.getElementById('view'));\n`;
  return { missing: [...new Set(items.filter(x => live.has(x.i)).flatMap(x => [...x.uses]))].filter(x => !decl.has(x)), code: esbuild.transformSync(code, { minifyWhitespace: true, minifySyntax: true, target: 'es2020', charset: 'utf8' }).code, plain: code, kept: items.filter(x => live.has(x.i)).flatMap(x => x.names) };
}
