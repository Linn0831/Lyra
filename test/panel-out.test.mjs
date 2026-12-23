// The settings window taken out into a small window of its own (src/js/62-panel-out.js): what it asks the browser for, what moves, what it falls back
// on, what it remembers, and that every control is looked up in the window the settings are in. The page runs in Node with stand-ins for the DOM and for
// the small window: no browser, so how a real one opens, sizes and draws it is not covered here.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPage } from '../mcp/test/page-harness.mjs';

const STAGE = `
  var asked = [], mine = [], small = null, refuse = false, blocked = false;
  var makeSmall = () => { const on = {}, body = { got: [], append(e) { this.got.push(e); e.ownerDocument = w.document; } };
    const w = { on, closed: false, innerWidth: 900, innerHeight: 610, focus() {}, addEventListener(k, f) { (on[k] = on[k] || []).push(f); }, close() { if (w.closed) return; for (const f of on.pagehide || []) f(); w.closed = true; },
      document: { title: '', head: { got: [], append(e) { this.got.push(e); } }, body, documentElement: { lang: '' }, open() {}, write(t) { w.wrote = t; }, close() {}, importNode: e => ({ copy: e }), getElementById: id => id === 'o_there' ? { id } : null, createElement: n => ({ name: n, small: true, addEventListener() {}, click() { asked.push('chooser'); } }) } }; return small = w; };
  document.querySelectorAll = s => s === 'style' ? ['page styles'] : []; document.createComment = () => ({ replaceWith(e) { mine.push(e); e.ownerDocument = document; } });
  Object.assign(panelEl, { querySelector: () => null, before(c) { mine.push(c); }, offsetHeight: 320, className: '', firstChild: true, ownerDocument: document });
  var docked = null; document.documentElement.classList.toggle = (c, v) => { if (c === 'docked') docked = v; }; window.focus = () => {}; panelSync = () => { pwSkin(); };
  var state = () => ({ hidden: panelEl.hidden, out: !!PWO.w, there: panelEl.ownerDocument !== document, docked, kept: JSON.parse(localStorage.getItem('lyra.pwin') || '{}'), cls: panelEl.className });`;
const stage = async (how, store = {}) => { const p = await loadPage('', undefined, store); p.run(STAGE);
  if (how === 'pip') p.run(`window.documentPictureInPicture = { requestWindow: async o => { asked.push(o); if (refuse) throw new Error('not allowed'); return makeSmall(); } };`);
  else p.run(`window.documentPictureInPicture = undefined; window.open = (...a) => { asked.push(a); return blocked ? null : makeSmall(); };`);
  return Object.assign(p, { J: s => JSON.parse(p.run(`JSON.stringify(${s})`)), S: () => JSON.parse(p.run('JSON.stringify(state())')), out: () => p.run('pwOut()') }); };

test('docked at the foot until it is taken out; then the picture has its room back, the page\'s styles and keys go along, and closing brings it back', async () => {
  const p = await stage('pip'); p.run('pwToggle(); pwRoom()'); assert.deepEqual([p.S().hidden, p.S().out, p.S().docked], [false, false, true]);
  await p.out(); let s = p.S(); assert.deepEqual([s.hidden, s.out, s.there, s.docked, s.kept.out], [false, true, true, false, true]); assert.match(s.cls, /\bout\b/); assert.deepEqual(p.J('asked'), [{ width: 980, height: 660 }]);
  assert.deepEqual(p.J('small.document.head.got'), [{ copy: 'page styles' }]); assert.equal(p.run('small.document.title'), 'Settings · Lyra'); assert.equal(p.run('small.document.documentElement.lang'), 'en');
  assert.ok(p.run('small.on.keydown[0] === onKey && small.on.drop[0] === onDrop && small.on.dragover.length === 1')); // (the page's own keys and drops)
  p.run('small.close()'); s = p.S(); assert.deepEqual([s.hidden, s.out, s.there, s.docked, s.kept.out, s.kept.ow, s.kept.oh], [false, false, false, true, false, 900, 610]); assert.doesNotMatch(s.cls, /\bout\b/);
  await p.out(); assert.deepEqual(p.J('asked[1]'), { width: 900, height: 610 }); p.run('pwBack()'); assert.ok(p.run('small.closed')); assert.equal(p.S().kept.out, false);
});

test('P puts it away and brings it up the way it was last used; in full screen it comes up docked', async () => {
  const p = await stage('pip'); await p.out(); p.run('pwToggle()'); let s = p.S(); assert.deepEqual([s.hidden, s.out, s.docked, s.kept.out], [true, false, false, true]);
  p.run('document.fullscreenElement = document.documentElement; pwToggle()'); s = p.S(); assert.deepEqual([s.hidden, s.out], [false, false]); p.run('document.fullscreenElement = null; pwToggle(); pwToggle()'); await new Promise(r => setTimeout(r, 5)); assert.equal(p.S().out, true);
  p.run(`onKey({ key: 'Escape', target: {}, preventDefault() {} })`); assert.equal(p.S().out, true); // (Escape leaves the small window)
  p.run(`onKey({ key: 'p', target: {}, preventDefault() {} })`); assert.deepEqual([p.S().hidden, p.S().out], [true, false]);
  const q = await stage('pip', { 'lyra.pwin': JSON.stringify({ v: 2, cat: 'disc', fold: true, out: true, nav: true, ow: 700, oh: 500 }) }); assert.deepEqual(q.J('[PW.out, PW.nav, PW.ow, PW.oh, PW.cat, PW.fold]'), [true, true, 700, 500, 'disc', true]);
});

test('a browser without such a window gets a pop-up; one that allows neither keeps it docked and says so', async () => {
  const p = await stage('popup'); await p.out(); const a = p.J('asked[0]'); assert.equal(a[0], ''); assert.match(a[2], /popup=yes,width=980,height=660/); assert.match(p.run('small.wrote'), /^<!DOCTYPE html>/); assert.equal(p.S().there, true);
  p.run('pwBack(); blocked = true; var said = ""; pwSay = m => { said = m; }'); await p.out(); assert.deepEqual([p.S().hidden, p.S().out, p.S().kept.out], [false, false, false]); assert.equal(p.run('said'), p.run(`tr('pw_nout')`));
  const q = await stage('pip'); q.run('refuse = true; var said = ""; pwSay = m => { said = m; }'); await q.out(); assert.deepEqual([q.S().hidden, q.S().out], [false, false]); assert.equal(q.run('said'), q.run(`tr('pw_nout')`));
});

test('controls and the file chooser are found in the window the settings are in', async () => {
  const p = await stage('pip'); p.run(`document.getElementById = (f => id => /^o_there/.test(id) ? null : f(id))(document.getElementById)`); await p.out(); assert.equal(p.run(`pGet('o_there').id`), 'o_there'); assert.ok(p.run('pDoc() === small.document'));
  p.run(`navigator.userActivation = { isActive: false }`); assert.ok(p.run('pwAt() === small')); p.run(`navigator.userActivation.isActive = true`); assert.ok(p.run('pwAt() === window')); p.run(`navigator.userActivation.isActive = false; pickFiles('image')`); assert.ok(p.J('asked').includes('chooser'));
  p.run('pwBack()'); assert.ok(p.run('pDoc() === document && pwAt() === window'));
  for (const f of fs.readdirSync(new URL('../src/js/', import.meta.url))) { const s = fs.readFileSync(new URL('../src/js/' + f, import.meta.url), 'utf8'); assert.doesNotMatch(s, /document\.getElementById\(['"`][ov]_/, `${f}: a control of the settings window is looked up with pGet`);
    if (/pGet\(/.test(s)) assert.doesNotMatch(s, /[^)]\bdocument\.activeElement/, `${f}: pDoc().activeElement`); }
});
