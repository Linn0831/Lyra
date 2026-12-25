// Each look's own settings (85-look-config.js) and the settings window's art (src/panel.css, src/fonts/): kept apart, moved over from the one set of before,
// written as a file and read back, wrong lines named, the defaults in looks/ up to date, every word in the window's faces, every colour pair readable.
// The page runs in Node with stand-ins for the DOM (mcp/test/page-harness.mjs): no browser, no pixels.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPage } from '../mcp/test/page-harness.mjs';
import { lookFiles } from '../tools/look-files.mjs';
import { windowChars } from '../tools/window-chars.mjs';

const page = (query = '', store = {}) => loadPage(query, undefined, store).then(p => Object.assign(p, { J: s => JSON.parse(p.run(`JSON.stringify(${s})`) ?? 'null'), kept: () => JSON.parse(p.run(`localStorage.getItem('lyra.looks')`)) }));
const LOOKS = ['default', 'cute', 'star', 'crystal'], DRESSED = LOOKS.slice(0, 3); // (the crystal look's window wears the standard look's dress for now: 87-look-crystal.js)

test('every setting is either shared or in the file of the looks that use it, with words for it in the three languages', async () => {
  const p = await page(), all = p.J('Object.keys(PDEF)'), shared = p.J('LCSHARED'), used = p.J('Object.fromEntries(LOOKS.map(l => [l, lcUsed(l)]))');
  assert.deepEqual(p.J('LOOKS'), LOOKS); assert.equal(shared.length, 16); assert.deepEqual(LOOKS.map(l => used[l].length), [51, 48, 45, 20]);
  assert.deepEqual([...new Set([...shared, ...Object.values(used).flat()])].sort(), all.slice().sort()); // (a new setting has to be put in a category, or among the shared)
  for (const l of LOOKS) { assert.equal(new Set(used[l]).size, used[l].length, l); assert.ok(!used[l].some(k => shared.includes(k)), l); }
  const off = p.J('LKOFF'); for (const l of ['cute', 'star']) for (const k of off[l]) assert.ok(!used[l].includes(k), `${l} ${k}`); // (what a look is said not to use is not in its file)
  for (const lang of ['en', 'zh-Hans', 'zh-Hant']) {
    p.run(`setOpt('lang', '${lang}')`);
    for (const l of LOOKS) for (const k of used[l]) { assert.ok(p.run(`I18N['${lang}'][(LCNAME['${l}'] || {})['${k}'] || (lcBool('${k}') ? 'c_' : 'l_') + '${k}'] !== undefined`), `${lang} ${l} ${k}`); assert.doesNotMatch(p.run(`lcHelp('${l}', '${k}', '${lang}')`), /\b[locx]_\w/, `${lang} ${k}`); }
    for (const l of LOOKS) for (const [title, groups] of p.J(`[...lcCats('${l}'), ...LCATS].map(c => [c[1], c[3].map(g => g[0])])`)) for (const k of [title, title + '_x', ...groups]) assert.ok(p.run(`I18N['${lang}']['${k}'] !== undefined`), `${lang} ${k}`);
  }
  for (const table of ['PWT', 'LCT']) for (const lang of ['zh-Hans', 'zh-Hant']) assert.deepEqual(p.J(`Object.keys(${table}['${lang}'])`).sort(), p.J(`Object.keys(${table}.en)`).sort(), `${table} ${lang}`);
});

test('the settings kept before move over to every look the first time, presets and all; nothing is lost', async () => {
  const before = { look: 'star', disc: 'off', shatter: 1.7, csparkle: 0.2, smeteor: 0.9, g3: 'on', sens: 2, meter: '3/4', lshow: 2, lorder: 'main,en', fx: 'blur@back:0.4', bpm: 128 };
  const p = await page('', { lyra: JSON.stringify(before), 'lyra.presets': JSON.stringify({ Mine: { look: 'cute', csparkle: 1, sens: 3 } }) });
  for (const [k, v] of Object.entries(before)) assert.equal(p.J(`opt.${k}`), v, k); // (in force as before)
  const k = p.kept(); assert.equal(k.v, 1);
  for (const l of LOOKS) { assert.equal(k.looks[l].disc, 'off', l); assert.equal(k.looks[l].g3, l === 'crystal' ? undefined : 'on', l); assert.equal(k.looks[l].fx, 'blur@back:0.4', l); assert.equal(k.looks[l].sens, undefined, l); }
  assert.equal(k.looks.default.shatter, 1.7); assert.equal(k.looks.cute.csparkle, 0.2); assert.equal(k.looks.star.smeteor, 0.9); assert.equal(k.looks.star.shatter, undefined);
  assert.deepEqual(p.J('presetAll()'), { Mine: { look: 'cute', csparkle: 1, sens: 3 } });
  p.run(`presetLoad('Mine')`); assert.deepEqual([p.J('opt.look'), p.J('opt.csparkle'), p.J('opt.sens')], ['cute', 1, 3]); // (an old preset still sets the sensitivity it held)
  // damaged or missing stores: the defaults, no stop
  for (const bad of ['', '{', '[]', '{"looks":7}', '{"looks":{"cute":{"csparkle":"x","disc":3}}}']) { const b = await page('', { 'lyra.looks': bad, lyra: bad }); assert.equal(b.J('opt.disc'), 'corner', bad); assert.equal(b.J('LC.looks.cute.csparkle'), 0.6, bad); }
});

test('each look keeps its own settings; the shared ones are one for all; a setting only another look has goes to that look', async () => {
  const p = (await page()).withSong();
  p.run(`setOpt('disc', 'dial'); setOpt('look', 'cute')`); assert.equal(p.J('opt.disc'), 'corner');
  p.run(`setOpt('disc', 'off'); setOpt('sens', 2); setOpt('lshow', 4); setOpt('look', 'star')`); assert.equal(p.J('opt.disc'), 'corner'); assert.equal(p.J('opt.sens'), 2); assert.equal(p.J('opt.lshow'), 4);
  p.run(`setOpt('csparkle', 0.1); setOpt('bar', 0)`); // (the cute look's; the standard and the cute look's)
  p.run(`setOpt('look', 'cute')`); assert.deepEqual([p.J('opt.disc'), p.J('opt.csparkle'), p.J('opt.bar')], ['off', 0.1, 0]);
  p.run(`setOpt('look', 'default')`); assert.deepEqual([p.J('opt.disc'), p.J('opt.bar')], ['dial', 0]);
  const again = await page('', { lyra: p.run(`localStorage.getItem('lyra')`), 'lyra.looks': p.run(`localStorage.getItem('lyra.looks')`) }); // (the next visit)
  assert.equal(again.J('opt.disc'), 'dial'); again.run(`setOpt('look', 'cute')`); assert.equal(again.J('opt.disc'), 'off');
});

test('a URL param is for the visit: over every look, kept only once that setting is changed by hand', async () => {
  const store = { 'lyra.looks': JSON.stringify({ v: 1, looks: { cute: { disc: 'off' }, star: { disc: 'dial' } } }) }, p = await page('look=cute&disc=behind&fx=invert', store);
  assert.equal(p.J('opt.disc'), 'behind'); p.run(`setOpt('csparkle', 0.3)`); assert.equal(p.kept().looks.cute.disc, 'off'); assert.equal(p.kept().looks.cute.fx, ''); assert.equal(p.kept().looks.cute.csparkle, 0.3);
  p.run(`setOpt('look', 'star')`); assert.equal(p.J('opt.disc'), 'behind'); assert.equal(p.J('opt.fx'), 'invert@all:1'); assert.equal(p.kept().looks.star.disc, 'dial');
  p.run(`setOpt('disc', 'corner')`); assert.equal(p.kept().looks.star.disc, 'corner'); p.run(`setOpt('look', 'cute')`); assert.equal(p.J('opt.disc'), 'off');
});

test('several settings at once (the bridge, a project, a scene, a preset): the look first, then the rest onto it, whatever their order', async () => {
  const p = (await page()).withSong(), B = p.world.lyraBridge;
  B.set({ disc: 'off', smeteor: 0.9, look: 'star' }); assert.deepEqual([p.J('opt.look'), p.J('opt.disc'), p.J('opt.smeteor')], ['star', 'off', 0.9]); p.run(`setOpt('look', 'default')`); assert.equal(p.J('opt.disc'), 'corner');
  p.run(`setOpt('look', 'cute'); setOpt('g3', 'on'); setOpt('cbubble', 0.2)`); const prj = await B.project({}), scene = B.scene({ name: 'S' });
  p.run(`lcReset(); setOpt('look', 'default')`); await B.projectLoad({ project: prj }); assert.deepEqual([p.J('opt.look'), p.J('opt.g3'), p.J('opt.cbubble')], ['cute', 'on', 0.2]);
  p.run(`lcReset(); setOpt('look', 'default')`); B.scene({ use: scene }); assert.deepEqual([p.J('opt.look'), p.J('opt.g3'), p.J('opt.cbubble')], ['cute', 'on', 0.2]);
  assert.equal(p.J('LC.looks.default.g3'), 'off'); assert.ok(p.run('lcUndo()')); assert.equal(p.J('opt.g3'), 'off'); // (what a project or a scene put on can be taken back)
  const d = JSON.parse(JSON.stringify(B.describe())).options; assert.equal(d.sens.kept, 'shared by every look'); assert.deepEqual(d.cbubble.kept, ['cute']); assert.deepEqual(d.disc.kept, LOOKS);
});

test('what the timeline sets for a moment never reaches a look\'s settings', async () => {
  const p = (await page()).withSong(), B = p.world.lyraBridge;
  B.timeline({ cues: [{ at: 0.1, set: { particles: 0, shatter: 2 } }] }); p.run('offset = 1; tlRender();'); assert.equal(p.J('opt.particles'), 1);
  p.run(`tlWith(tlAt(song, 1), () => { render(); }); setOpt('frame', 0.5)`); const k = p.kept().looks.default; assert.deepEqual([k.particles, k.shatter, k.frame], [1, 1, 0.5]);
});

test('a look\'s file: written, read back the same, for any values; a line left out is the default', async () => {
  const p = await page(); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const look of LOOKS) for (let round = 0; round < 6; round++) {
    const S = {}; for (const k of p.J(`lcUsed('${look}')`)) { const picks = p.J(`lcBool('${k}') ? ('${k}' === 'subj' || '${k}' === 'g3' ? ['on', 'off'] : [0, 1]) : lcPicks('${k}') || null`), n = p.J(`PNUM['${k}'] || null`);
      S[k] = k === 'fx' ? ['', 'blur@back:0.4;scan@all:0.25', 'glitch@logo:1'][round % 3] : picks ? picks[Math.floor(rnd() * picks.length)] : p.J(`pFix('${k}', ${n[0] + Math.round(rnd() * 100) / 100 * (n[1] - n[0])})`); if (typeof S[k] === 'number') S[k] = +S[k].toFixed(3); }
    for (const lang of ['en', 'zh-Hant']) { p.run(`setOpt('lang', '${lang}')`); const text = p.run(`lcWrite('${look}', ${JSON.stringify(S)}, { name: 'a "b" \\\\ 夏' })`), r = p.J(`lcParse(${JSON.stringify(text)})`);
      assert.deepEqual(r.errs, [], text); assert.equal(r.look, look); assert.equal(r.name, 'a "b" \\ 夏'); assert.deepEqual(r.set, S); }
    const crlf = p.J(`lcApply(${JSON.stringify('\uFEFF' + p.run(`lcWrite('${look}', ${JSON.stringify(S)})`).replace(/\n/g, '\r\n'))})`); assert.ok(crlf.done); assert.equal(p.J('opt.look'), look); assert.deepEqual(p.J('lcNow()'), S);
  }
  const r = p.J(`lcApply('look = "cute"\\ncsparkle = 0.9')`); assert.ok(r.done); assert.equal(p.J('opt.csparkle'), 0.9); assert.deepEqual(p.J('lcDiff()'), ['csparkle']);
});

test('a wrong line is named with its number and what it should be; its setting keeps its value, the other lines count', async () => {
  const p = await page('look=cute'); p.run(`setOpt('lang', 'en'); setOpt('csparkle', 0.3); setOpt('cspec', 'ring'); setOpt('waves', 0); setOpt('kvfit', 'card'); setOpt('lsize', 'l')`);
  const read = (lines, o) => p.J(`lcApply(${JSON.stringify(lines.join('\n'))}, ${JSON.stringify(o || {})})`), at = (r, n) => r.errs.filter(e => e.line === n).map(e => e.msg).join(' ');
  const r = read(['format = "lyra-look"', 'look = "cute"', '[sky]', 'csparkle = "a lot"', 'cbubble = 0.9 # fine', 'cspc = "both"', 'bpm = 120', 'smeteor = 1', 'nothing = 1', 'waves = maybe', 'kvfit ＝ "full"', 'lsize = "s', 'cbubble = 0.1', 'what is this', 'g3fov = 400', 'fx = "blur@back:0.4;sparkle"', 'disc = "off"']);
  assert.ok(r.done); assert.deepEqual([p.J('opt.cbubble'), p.J('opt.disc')], [0.9, 'off']);
  assert.deepEqual([p.J('opt.csparkle'), p.J('opt.cspec'), p.J('opt.waves'), p.J('opt.kvfit'), p.J('opt.lsize'), p.J('opt.g3fov')], [0.3, 'ring', 0, 'card', 'l', 45]);
  assert.match(at(r, 4), /csparkle takes a number from 0 to 1, not "a lot".*keeps 0\.3/); assert.match(at(r, 6), /is it cspec\?/); assert.match(at(r, 7), /shared by every look.*Beat and tempo/); assert.match(at(r, 8), /star look/); assert.match(at(r, 9), /no setting nothing/);
  assert.match(at(r, 10), /true or false, not maybe/); assert.match(at(r, 11), /full-width ＝/); assert.match(at(r, 12), /quote/); assert.match(at(r, 13), /already on line 5/); assert.match(at(r, 14), /name = value/); assert.match(at(r, 15), /15 to 110/); assert.match(at(r, 16), /sparkle/); assert.equal(at(r, 5) + at(r, 17), '');
  assert.deepEqual(r.errs.map(e => e.line), r.errs.map(e => e.line).slice().sort((a, b) => a - b));
  // nothing to use: nothing changes
  const now = p.J('lcNow()'); for (const junk of [['hello', 'there'], ['{"format":"lyra-scene"}'], [''], ['format = "other"', 'sens = 2']]) { const j = read(junk); assert.equal(j.done, false, junk[0]); assert.equal(j.errs[0].line, 0); } assert.deepEqual(p.J('lcNow()'), now);
  assert.match(at(read(['look = "star"', 'csparkle = 0.5'], { look: 'cute' }), 1), /cute look/); assert.equal(p.J('opt.look'), 'cute'); // (the window's text is for the look on screen)
  assert.match(at(read(['look = "moon"', 'csparkle = 0.5']), 1), /default, cute, star/);
  for (const lang of ['zh-Hans', 'zh-Hant']) { p.run(`setOpt('lang', '${lang}')`); assert.match(p.J(`lcParse('csparkle = 7')`).errs[0].msg, /csparkle 要填 0 到 1 的/); }
});

test('back to the defaults, one step back and forth again, each look by itself', async () => {
  const p = await page(); p.run(`setOpt('disc', 'off'); setOpt('sens', 2); setOpt('look', 'cute'); setOpt('disc', 'dial'); setOpt('fx', 'invert')`);
  p.run('lcReset()'); assert.deepEqual(p.J('lcDiff()'), []); assert.equal(p.J('opt.fx'), ''); assert.equal(p.kept().looks.cute.fx, ''); assert.equal(p.J('opt.sens'), 2); assert.equal(p.J('LC.looks.default.disc'), 'off');
  assert.ok(p.run('lcUndo()')); assert.deepEqual([p.J('opt.disc'), p.J('opt.fx')], ['dial', 'invert@all:1']); p.run('lcUndo()'); assert.equal(p.J('opt.disc'), 'corner');
  p.run(`setOpt('look', 'default')`); assert.equal(p.run('lcUndo()'), false);
  const again = await page('look=cute', { 'lyra.looks': p.run(`localStorage.getItem('lyra.looks')`) }); assert.ok(again.run('lcCanUndo()')); // (still there on the next visit)
  assert.equal((await page('', { 'lyra.looks': '{"v":1,"looks":{},"undo":{"default":{"disc":"nonsense"}}}' })).run('lcUndo(); opt.disc'), 'corner');
});

test('a preset is a copy of one look: only that look\'s settings, and loading it touches no other look', async () => {
  const p = await page('look=cute'); p.run(`setOpt('look', 'cute'); setOpt('csparkle', 0.2); setOpt('sens', 3); presetSave('A')`);
  const a = p.J('presetAll().A'); assert.equal(a.look, 'cute'); assert.deepEqual(Object.keys(a).sort(), ['look', ...p.J(`lcUsed('cute')`)].sort());
  p.run(`setOpt('sens', 1); setOpt('look', 'star'); setOpt('disc', 'off')`); const used = p.J(`presetUse(presetAll().A)`); assert.equal(used[0], 'look'); assert.deepEqual([p.J('opt.look'), p.J('opt.csparkle'), p.J('opt.sens')], ['cute', 0.2, 1]); assert.equal(p.J('LC.looks.star.disc'), 'off');
  assert.ok(p.run(`presetSame(presetAll().A)`)); p.run(`setOpt('waves', 0)`); assert.ok(!p.run(`presetSame(presetAll().A)`));
});

test('scripts and the MCP server: a look\'s file read and put on through the bridge', async () => {
  const p = await page(), B = p.world.lyraBridge, own = v => JSON.parse(JSON.stringify(v));
  const s = own(B.lookFile({ look: 'star' })); assert.equal(s.look, 'star'); assert.equal(s.on_screen, false); assert.match(s.text, /^# Settings of the star look/); assert.equal(p.J('opt.look'), 'default');
  const r = own(B.lookFile({ text: s.text.replace('smeteor = 0.5', 'smeteor = 9').replace('sstars = 0.7', 'sstars = 1'), name: 'Mine' })); assert.equal(r.did, 'read'); assert.equal(r.on_screen, true); assert.deepEqual(r.changed, ['sstars']); assert.equal(r.errors.length, 1); assert.equal(r.errors[0].setting, 'smeteor'); assert.ok(p.J('presetAll().Mine'));
  assert.equal(own(B.lookFile({ text: 'nonsense' })).did, null); assert.equal(own(B.lookFile({ reset: true })).changed.length, 0); assert.equal(own(B.lookFile({ undo: true })).did, 'undone'); assert.equal(p.J('opt.sstars'), 1); assert.throws(() => B.lookFile({ look: 'moon' }), /default, cute, star/);
});

test('looks/ holds each look\'s defaults as the player writes them, and they read back as the defaults', async () => {
  const files = await lookFiles(), p = await page();
  for (const [name, text] of Object.entries(files)) { assert.equal(fs.readFileSync(new URL('../looks/' + name, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), text, `looks/${name}: run node tools/look-files.mjs`);
    const r = p.J(`lcParse(${JSON.stringify(text)})`); assert.deepEqual(r.errs, []); assert.deepEqual(r.set, p.J(`lcDefaults('${r.look}')`)); }
});

test('the window\'s faces have every character it shows, and stay out of the wallpaper', async () => {
  const chars = await windowChars(), faces = JSON.parse(fs.readFileSync(new URL('../src/fonts/fonts.json', import.meta.url), 'utf8')), odd = new Set('⅓▴▾星糖'); // (not in the sources: the system's face draws these)
  assert.deepEqual(faces.map(f => f.family), ['Lyra Round', 'Lyra Round SC', 'Lyra Serif', 'Lyra Serif SC', 'Lyra Garamond']);
  for (const f of faces) { const miss = [...chars[f.lang]].filter(c => !f.chars.includes(c) && !(odd.has(c) && (f.lang === 'en' || !/[星糖]/.test(c)))); assert.deepEqual(miss, [], `${f.family}: run tools/window-fonts.py (src/fonts/README.md)`); assert.ok(fs.existsSync(new URL('../src/fonts/' + f.file, import.meta.url))); }
  assert.ok(fs.readFileSync(new URL('../lyra.html', import.meta.url), 'utf8').includes('font-family: "Lyra Round"')); assert.doesNotMatch(fs.readFileSync(new URL('../wallpaper/index.html', import.meta.url), 'utf8'), /data:font/);
});

test('the window reads well in every look, light and dark: text at 4.5 to 1 or better, marks and knobs at 3 to 1', () => {
  const css = fs.readFileSync(new URL('../src/panel.css', import.meta.url), 'utf8');
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), lum = c => rgb(c).map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  for (const look of DRESSED) for (const mode of ['light', 'dark']) {
    const block = new RegExp(`#panel\\.look-${look}\\.${mode} \\{([^}]*)\\}`).exec(css)[1], V = Object.fromEntries([...block.matchAll(/(--[\w-]+): ([^;]+);/g)].map(m => [m[1], m[2]])), v = k => /^#[0-9A-F]{6}$/i.test(V[k]) ? V[k] : V[k] === 'transparent' || V[k] === undefined ? V['--wb'] : assert.fail(`${look} ${mode} ${k} ${V[k]}`);
    const need = (a, b, min) => assert.ok(ratio(v(a), v(b)) >= min, `${look} ${mode}: ${a} on ${b} is ${ratio(v(a), v(b)).toFixed(2)}, needs ${min}`);
    for (const ground of ['--wb', '--fb', '--nb', '--wbs']) { need('--ink', ground, 7); need('--dim', ground, 4.5); need('--btc', ground, 4.5); }
    need('--h2c', '--wb', 4.5); need('--on', '--acc', 4.5); need('--on2', '--btc', 4.5); need('--sgo', '--sga', 4.5); need('--dim', '--sgb', 4.5); need('--badt', '--wb', 4.5); need('--ink', '--eb', 7); need('--dim', '--eb', 4.5); need('--acct', '--fb', 3); need('--foc', '--wb', 3); need('--off', '--wb', look === 'star' ? 4.5 : 1.2);
    if (look === 'cute') for (const c of V['--sky'].match(/#[0-9A-F]{6}/gi)) assert.ok(ratio(v('--ink'), c) >= 4.5, `${mode} ink on the sky ${c}: ${ratio(v('--ink'), c).toFixed(2)}`);
  }
});

test('the window\'s styles are whole: braces close, every variable used is there for every look', () => {
  const css = fs.readFileSync(new URL('../src/panel.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); let depth = 0; for (const c of css) { if (c === '{') depth++; if (c === '}') depth--; assert.ok(depth >= 0 && depth <= 2); } assert.equal(depth, 0);
  assert.doesNotMatch(css, /url\(/); // (no pictures: the page draws its own)
  const outside = new Set(['--dock', '--pwh', '--w', '--p', '--thstar']); // (written on the page or the element by 61-panel-window.js, each with a value to fall back on)
  for (const look of DRESSED) for (const mode of ['light', 'dark']) { const own = new Set(outside);
    for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (sel.split(',').some(s => { const m = /\.look-(\w+)(\.\w+)?/.exec(s); return !m || m[1] === look && (!m[2] || m[2] === '.' + mode); })) for (const d of body.matchAll(/(--[\w-]+)\s*:/g)) own.add(d[1]);
    for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) { const m = /\.look-(\w+)(\.\w+)?/.exec(sel); if (m && (m[1] !== look || m[2] && m[2] !== '.' + mode)) continue; for (const u of body.matchAll(/var\((--[\w-]+)(,)?/g)) assert.ok(own.has(u[1]) || u[2], `${look} ${mode}: ${u[1]} in ${sel.trim()}`); } }
});
