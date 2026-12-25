// The crystal look (86-look-crystal-gl.js, 87-look-crystal.js): the road is the song (a place on it is a moment), the camera flies forward at one speed, the loud
// sections are the open land, everything comes from the song's time alone, and the other looks and the shared parts stay as they were.
// The page runs in Node with stand-ins for the DOM (mcp/test/page-harness.mjs): no browser, no pixels. The shaders themselves are not compiled here.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPage, SR } from '../mcp/test/page-harness.mjs';

const page = (query = '', store = {}) => loadPage(query, undefined, store).then(p => Object.assign(p, { J: s => JSON.parse(p.run(`JSON.stringify(${s})`) ?? 'null') }));
const src = f => fs.readFileSync(new URL('../src/js/' + f, import.meta.url), 'utf8'), near = (a, b, d, msg) => assert.ok(Math.abs(a - b) <= d, `${msg}: ${a} is not ${b}`);
// 48 seconds at 120 BPM: 16 quiet (a kick on each bar), 16 loud (kick, bass and noise on each beat), 16 quiet
const tune = new Float32Array(SR * 48); { let r = 7; for (let i = 0; i < tune.length; i++) { const t = i / SR, loud = t >= 16 && t < 32, b = loud ? 0.5 : 2, u = t % b; r = (r * 1103515245 + 12345) & 0x7fffffff;
  tune[i] = (loud ? 0.8 : 0.35) * Math.exp(-u * 30) * Math.sin(u * 2 * Math.PI * 60) + (loud ? 0.25 : 0.01) * Math.sin(t * 2 * Math.PI * 110) + (loud ? 0.22 : 0.015) * (r / 0x3fffffff - 1) * Math.exp(-(t % 0.25) * 9); } }
async function played(query = '') { const p = await page('&look=crystal' + query); p.world.tune = { getChannelData: () => tune, sampleRate: SR, numberOfChannels: 1, duration: 48 }; p.run(`song = analyse(tune); song.name = 'tune.wav'; song.size = 1; playing = true; var NOWT = 0; songT = () => NOWT; const go = t => { NOWT = t; F = features(t); lookOn(); return tkScene(16 / 9); };`); return p; }

test('a place on the road is a moment of the song: the row that sounds now stands where the leading crystal is', async () => {
  const p = await played(), V = p.run('TKV'), lead = p.run('TKLEAD'), n = p.run('TKRN');
  for (const t of [3.2, 15.9, 24.03, 40]) { const rows = p.J(`Array.from(go(${t}).rows)`), z = i => rows[i * 36 + 30];
    for (let i = 1; i < n; i++) assert.ok(z(i) > z(i - 1), `row ${i} at ${t}`);
    const k = p.J(`(() => { const S = go(${t}), c = tkSound(); return [S.k0, tkRow(c, S.k0 + 12).t]; })()`); near(z(12), (k[1] - t) * V + lead, 1e-3, 'row 12 at ' + t);
    const beats = [...Array(n).keys()].filter(i => rows[i * 36 + 32] > 0).map(z); for (let i = 1; i < beats.length; i++) near(beats[i] - beats[i - 1], V / 2, 0.02, 'a beat to the next'); } // (120 BPM: 12 units)
});

test('the camera only flies forward, at one speed, over the road, and the walls keep clear of it', async () => {
  const p = await played(); let was = null; // (the picture's origin moves with the camera; a fixed beat's distance shows how far it went)
  for (let i = 0; i < 90; i++) { const t = 12 + i / 5, r = p.J(`(() => { const S = go(${t}), c = tkSound(), f = tkFrame(tkLand(TKV), TKV * ${t} - TKLEAD); return { z: S.rows[36 * 20 + 30], at: tkRow(c, S.k0 + 20).t, eye: S.view.eye, y: f.y, vp: Array.from(S.view.vp), day: S.day, open: S.path[3] }; })()`);
    near((r.at - t) * 24 + 17, r.z, 1e-3, 'one speed'); const h = Math.hypot(r.eye[0], r.eye[1] - r.y); assert.ok(h > 2.2 && h < 3.8, `over the road at ${t}: ${h}`); assert.ok(r.vp.every(Number.isFinite)); if (was) { near(r.y, was.y, 6, 'no jump up or down'); near(r.day, was.day, 0.75, 'the light turns, it does not cut'); } was = r; }
  const g = src('86-look-crystal-gl.js'); assert.match(g, /x = sg \* \(pil \? 20\.5 : 24\. \+ 32\. \* pow\(d, 1\.2\)\)/); assert.match(g, /x = sg \* rn\(85\., 380\.\)/); assert.match(g, /x = sg \* \(big \? 150\. : 98\.\)/);
});

test('the loud part is the open land, the quiet parts the valley; the setting overrules it, and a song loud all the way still has both', async () => {
  const p = await played(); const s = p.J('(go(20), tkSpans())'); assert.equal(s.length, 1); near(s[0][0], 16, 1.1, 'the way out'); near(s[0][1], 32, 1.1, 'the way back in');
  assert.equal(p.J('go(8).out'), 0); assert.equal(p.J('go(24).out'), 1); assert.equal(p.J('go(42).out'), 0);
  { const d = p.J('[2, 14, 20, 31, 36, 46].map(t => go(t).day)'); assert.ok(d[0] < 0.1 && d[0] < d[1] && d[1] < d[4] && d[4] < d[5] && d[5] < d[2] && d[2] < d[3] && d[3] <= 1, d.join(' ')); } // (day and night in one sky: each quiet part lighter than the one before, and the way out lighter still) assert.ok(p.J('go(24).path[3]') > 0.99); assert.equal(p.J('go(8).path[3]'), 0);
  p.run(`setOpt('tspace', 'open')`); assert.equal(p.J('go(8).out'), 1); p.run(`setOpt('tspace', 'valley')`); assert.equal(p.J('go(24).out'), 0); assert.equal(p.J('go(24).path[3]'), 0); p.run(`setOpt('tspace', 'auto')`);
  const idle = await page('&look=crystal'); assert.deepEqual(idle.J('(idleSec = 10, F = null, tkSpans())').slice(1, 2), [[26, 48]]);
});

test('everything comes from the song\'s time: the same moment gives the same picture, whatever was drawn before', async () => {
  const p = await played(), at = t => p.J(`(S => [S.path, S.rows, S.wake, S.view.vp, S.mir.vp, S.prev, S.hero.uHp, S.hero.uHs].map(a => Array.from(a)).concat([S.k0, S.c0, S.c1, S.c2, S.day, S.glow, S.post, S.lev]))(go(${t}))`);
  const a = at(21.37); at(3); at(40.2); assert.deepEqual(at(21.37), a); const q = await played(); q.run('go(47)'); assert.deepEqual(JSON.parse(q.run(`JSON.stringify((S => Array.from(S.rows))(go(21.37)))`)), a[1]); assert.notDeepEqual(at(21.4), a);
});

test('with reduced motion the camera stands still through a phrase', async () => {
  const p = await played(); p.run('RMQ.matches = true'); assert.equal(p.J('tkStill()'), true);
  const a = p.J('Array.from(go(20.1).view.vp)'), b = p.J('Array.from(go(20.9).view.vp)'); assert.deepEqual(a, b); assert.equal(p.J('go(20.1).blur'), 0); assert.equal(p.J('go(20.1).wake'), null);
});

test('without WebGL2 there is a plain sky and a word on why, and the words and numbers still draw', async () => {
  const p = await played(); p.run('NOW = { title: "A", artist: "B" }; NOWT = 20; hud = () => {}; render();'); assert.ok(p.J('TK.bad')); const n = p.draws.n; p.run('render();'); assert.ok(p.draws.n - n > 20);
});

test('the settings are ordinary ones: checked, kept with the look, in the window and the file', async () => {
  const p = (await page()).withSong(), B = p.world.lyraBridge, d = JSON.parse(JSON.stringify(B.describe())).options;
  assert.deepEqual(d.tspace.choices, ['auto', 'valley', 'open']); assert.deepEqual(d.tspeed.range, [0.5, 1.6]);
  B.set({ look: 'crystal', tspeed: 9, tspace: 'open', tcrystal: 0.4 }); assert.deepEqual([p.J('opt.look'), p.J('opt.tspeed'), p.J('opt.tspace'), p.J('opt.tcrystal')], ['crystal', 1.6, 'open', 0.4]);
  p.run(`setOpt('look', 'star')`); assert.equal(p.J('LC.looks.crystal.tcrystal'), 0.4); const store = { lyra: p.run(`localStorage.getItem('lyra')`), 'lyra.looks': p.run(`localStorage.getItem('lyra.looks')`) };
  const q = await page('', store); assert.equal(q.J('opt.look'), 'star'); q.run(`setOpt('look', 'crystal')`); assert.deepEqual([q.J('opt.tspace'), q.J('opt.tcrystal')], ['open', 0.4]);
  const r = await page('', { lyra: q.run(`localStorage.getItem('lyra')`), 'lyra.looks': q.run(`localStorage.getItem('lyra.looks')`) }); assert.deepEqual([r.J('opt.look'), r.J('opt.tspace'), r.J('opt.tcrystal'), r.J('opt.tspeed')], ['crystal', 'open', 0.4, 1.6]); // (opened again: the look last used, with its own settings)
  const u = await page('&look=crystal&tspace=valley'); assert.deepEqual([u.J('opt.look'), u.J('opt.tspace')], ['crystal', 'valley']); const l = await B.look({ look: 'crystal' }); assert.equal(l.palette, 'day and night'); assert.equal(l.settings.tspace, 'open');
});

test('the shaders keep to what every WebGL2 has: no power of a negative number, every setting the drawing gives is one they read', () => {
  const g = src('86-look-crystal-gl.js'), k = g.indexOf('// ---------- the drawing'), glsl = g.slice(0, k), js = g.slice(k); assert.doesNotMatch(glsl.replace(/pow\(c \* \(1/g, ''), /pow\([^()]*-[^()]*, 2\.\)/);
  const read = new Set([...glsl.replace(/\$\{mir \? ', (\w+)' : ''\}/g, ', $1').matchAll(/uniform (?:highp )?\w+ ([^;]+);/g)].flatMap(m => m[1].split(',').map(x => x.trim().replace(/\[\d+\]$/, '')))), given = new Set([...js.matchAll(/[{,(\s](u[A-Z]\w*|t[A-D]|px|thr|k|t): /g)].map(m => m[1])); given.add('uHp'); for (const x of ['uHp', 'uHa', 'uHs', 'uHt']) given.add(x);
  for (const x of given) assert.ok(read.has(x), `${x} is given but no shader reads it`); for (const x of read) assert.ok(given.has(x), `${x} is read but never given`);
});

test('a gate stands where each phrase begins, lit before the leading crystal comes and bright as it goes through; birds only in the loud part', async () => {
  const p = await played(), g = p.J('(go(20), tkGates(true, 20))'); assert.ok(g.length > 1 && g.every((t, i) => !i || t - g[i - 1] >= 6), g.join(' '));
  const at = t => p.J(`(S => Array.from(S.gt).slice(0, 4))(go(${t}))`), lead = p.J('TKLEAD'); near(at(g[0])[0], lead, 0.01, 'the gate is where the leading crystal is'); assert.ok(at(g[0] - 3)[1] < at(g[0] - 0.5)[1]); assert.ok(at(g[0] - 0.5)[2] === 0 && at(g[0] + 0.05)[2] > 0.8);
  assert.equal(p.J('go(8).flock'), null); assert.ok(p.J('Array.from(go(24).flock)')[3] > 0); p.run('RMQ.matches = true'); assert.equal(p.J('go(24).flock'), null); p.run('RMQ.matches = false');
});

test('the waterfall runs ahead along the road: a row is struck on the beat grid at the foot of the picture, keeps its shape, and a beat\'s row is at the leading crystal one beat later', async () => {
  const p = await played(), n = p.run('TKFN'), lead = p.run('TKLEAD'), rows = t => { const a = p.J(`Array.from(go(${t}).fall)`); return [...Array(n).keys()].filter(i => a[i * 36 + 31] > 0).map(i => ({ s: a[i * 36 + 30], beat: a[i * 36 + 32] > 0, lv: a.slice(i * 36, i * 36 + 30) })); };
  for (const t of [9.03, 24.4, 30.17]) { const a = rows(t), b = rows(t + 0.02); assert.ok(a.length > 12, 'rows ' + a.length); assert.ok(a.every((r, i) => r.s > 2 && (!i || r.s > a[i - 1].s)), 'in order, all ahead of the camera');
    const v = (lead - a[0].s) && (rows(t + 0.02).find(r => String(r.lv) === String(a[3].lv)).s - a[3].s) / 0.02; assert.ok(v > 15 && v < 45, 'forward, ' + v + ' units a second'); assert.ok(b.length >= a.length);
    const hit = a.find(r => r.beat && r.s < lead + 3), later = (lead - hit.s) / v; const c = rows(t + later).find(r => r.beat && Math.abs(r.s - lead) < 0.6); assert.ok(c, 'there a beat later'); }
  p.run("opt.tfall = 'off'"); assert.equal(p.J('go(24).fall'), null); p.run("opt.tfall = 'on'; RMQ.matches = true"); assert.equal(p.J('go(24).fall'), null); p.run('RMQ.matches = false');
});

test('one sky for day and night, so one dress: the light or dark choice changes nothing here and is kept for the other looks', async () => {
  const p = await played(), key = k => p.run(`onKey({ key: '${k}', target: {}, preventDefault() {} })`), seen = () => p.J(`(() => { let v = null; const was = tkBack; tkBack = () => { v = light; }; try { render(); } finally { tkBack = was; } return v; })()`);
  p.run('light = true'); const day = p.J('go(8).day'); p.run('playing = false'); assert.ok(day < 0.2, 'night in the first valley, ' + day); assert.equal(seen(), false, 'a frame is drawn dark'); assert.equal(p.J('light'), true, 'and the choice stands');
  key('t'); assert.equal(p.J('light'), true, 'T leaves it alone here'); p.run('pwSkin()'); assert.equal(p.J('light'), true); assert.doesNotMatch(String(p.J('panelEl.className')), /\blight\b/);
  p.world.lyraBridge.set({ theme: 'dark' }); assert.equal(p.J('light'), false); p.world.lyraBridge.set({ theme: 'light', look: 'star' }); assert.deepEqual([p.J('light'), p.J('opt.look')], [true, 'star']); key('t'); assert.equal(p.J('light'), false, 'in the other looks T works as before');
});
