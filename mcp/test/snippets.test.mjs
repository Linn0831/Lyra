// The import code points at scripts and functions that exist in bridge/ (so a rename there cannot break it unnoticed).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { bridgeScripts, importCode } from '../lib/snippets.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('the scripts and their entry points are found', () => {
  const s = bridgeScripts(REPO);
  for (const k of ['blender', 'resolve', 'after_effects']) assert.ok(fs.existsSync(s[k].file), k);
  const py = fs.readFileSync(s.blender.file, 'utf8'), rs = fs.readFileSync(s.resolve.file, 'utf8'), ae = fs.readFileSync(s.after_effects.file, 'utf8');
  assert.match(py, new RegExp(`^def ${s.blender.fn}\\(path`, 'm')); assert.match(rs, new RegExp(`^def ${s.resolve.fn}\\(path, resolve=`, 'm'));
  assert.ok(ae.includes(`$.global.${s.after_effects.cfg}`) && ae.includes(`var ${s.after_effects.result}`));
});

test('the code for each program', () => {
  const ex = path.join(REPO, 'some export');
  const b = importCode(REPO, 'blender', ex), r = importCode(REPO, 'resolve', ex), a = importCode(REPO, 'after_effects', ex);
  const fwd = ex.split(path.sep).join('/');
  for (const c of [b, r, a]) { assert.ok(c.code.includes(JSON.stringify(fwd)), c.app); assert.ok(!c.code.includes('\\\\'), c.app); assert.ok(c.how.length > 50); }
  assert.match(a.code, /quiet: true/); assert.match(r.code, /resolve=resolve/);
  assert.throws(() => importCode(REPO, 'premiere', ex), /blender, after_effects or resolve/);
  let python = null; for (const p of ['python3', 'python']) { try { execFileSync(p, ['--version'], { stdio: 'ignore' }); python = p; break; } catch (e) { /* not this one */ } }
  if (python) for (const c of [b, r]) execFileSync(python, ['-c', `import ast; ast.parse(${JSON.stringify(c.code)})`]); // (the Python is valid)
});
