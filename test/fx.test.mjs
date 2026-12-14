// Offline coverage of the player's inline script. The canvas records drawing operations, not pixels.
// Run at the repository root: node --test test/fx.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../logo-v6-live.html', import.meta.url), 'utf8');
const script = html.split('<script>')[1].split('</script>')[0];
function block(from, to) {
  const start = script.indexOf(from), end = script.indexOf(to, start + 1);
  assert.ok(start >= 0 && end > start, from);
  return script.slice(start, end);
}
const load = new Function('q', 'WE', 'localStorage', 'mk', 'log', 'RMQ', `
  const cv = mk(2560, 1440), VS = 1, VOX = 0, VOY = 0, themes = { dark: {} }, light = false;
  let ctx = cv.getContext('2d'), T, panelT = themes.dark, F, t, BRK, idleSec = 0, xp, reset, song = null;
  const on = (id, event, fn) => { reset = fn; }, applyLang = () => {}, panelSync = () => {};
  const QONLY = q.get('only'), solo = false, guides = true, LY = { cur: true }, xo = {}, live = { st: {} };
  const noop = () => {}, field = { advance: noop, draw: noop }, idleBands = noop, songBands = noop;
  const songOn = () => !!xp, songT = () => xp.t, features = tt => ({ tt, P: 0 }), idleBRK = noop;
  const paper = () => log.push('paper'), backdrop = () => log.push('back'), disc = noop, dial = noop, hardware = noop;
  const logo = () => log.push(ctx.canvas === cv ? 'direct' : 'isolated'), bursts = noop;
  const typeLayer = () => log.push('type'), lyrLayer = () => log.push('lyric'), scopeView = () => log.push('scope');
  const drawGuides = () => log.push('guides'), hud = () => log.push('hud');
  ${block('const FXDEF =', '// the meter: n beats')}
  ${block('function rng(seed)', 'function mk(')}
  ${block('const fxBuffers =', 'let last = null, idleSec =')}
  ${block('function setOpt(', 'function panelBuild(')}
  ${block("on('reset', 'click'", '\n}')}
  return { opt, setOpt, reset, fxStack, fxDescribe, draw(frame) { log.length = 0; xp = frame; render(); return log.slice(); } };
`);

function player(query = '', { we = false, stored = '', reduced = false, filters = true } = {}) {
  const log = [], storage = { getItem: () => JSON.stringify({ fx: stored }), setItem: (_, text) => { stored = JSON.parse(text).fx; } };
  function mk(width, height) {
    const canvas = { width, height, getContext: () => g };
    const g = {
      canvas, save() {}, restore() {}, setTransform() {}, clearRect() {}, scale() {}, translate(x, y) { log.push([x, y]); },
      createImageData(w, h) { return { data: new Uint8ClampedArray(w * h * 4) }; },
      putImageData(im) { canvas.sample = im.data.slice(0, 32); }, createPattern(tile) { return tile.sample; },
      fillRect() { log.push([g.globalCompositeOperation, g.globalAlpha, g.fillStyle]); },
      drawImage() { if (g.filter && g.filter !== 'none') log.push(g.filter); }
    };
    if (filters) g.filter = 'none';
    return canvas;
  }
  return { ...load(new URLSearchParams(query), we, storage, mk, log, { matches: reduced }), stored: () => stored };
}

test('empty, explicit off, settings reset and wallpaper keep the original path', () => {
  const plain = ['back', 'direct', 'type', 'guides', 'hud'];
  const p = player();
  assert.equal(p.fxStack(), null);
  assert.deepEqual(p.draw(), plain);
  p.setOpt('fx', 'invert@logo');
  assert.equal(p.stored(), 'invert@logo:1');
  assert.ok(p.draw().includes('isolated'));
  p.reset();
  assert.equal(p.stored(), '');
  assert.deepEqual(p.draw(), plain);
  assert.deepEqual(player('fx=', { stored: 'blur' }).draw(), plain);
  assert.deepEqual(player('fx=invert', { we: true }).draw(), plain);
});

test('normalization rejects malformed items and preserves order within scopes', () => {
  const p = player('fx=;bad; blur@back:.6;;static@bad;invert:7;invert:0;static:-1;blur:NaN;static@back:0.1;constructor');
  assert.equal(p.opt.fx, 'blur@back:0.6;invert@all:1;static@back:0.1');
  assert.deepEqual(p.fxStack().back.map(f => f.name), ['blur', 'static']);
  assert.equal(p.fxStack(), p.fxStack());
  p.setOpt('fx', 'blur:0;invert@around;static@logo:yes;invalid');
  assert.equal(p.fxStack(), null);
  const spec = p.fxDescribe();
  for (const [name, def] of Object.entries(spec.effects)) for (const scope of spec.scopes) {
    p.setOpt('fx', name + '@' + scope);
    assert.deepEqual(p.fxStack()[scope], [{ name, scope, strength: def.strength }]);
    p.draw();
  }
});

test('layer boundaries in the player and bridge keep guides and controls outside effects', () => {
  const query = 'fx=invert@all:1;invert@logo:0.7;invert@back:0.3&scope=1';
  const p = player(query);
  assert.deepEqual(p.draw({ t: 3 }), ['back', 'invert(0.3)', 'isolated', 'invert(0.7)', 'type', 'lyric', 'scope', 'invert(1)', 'guides', 'hud']);
  assert.deepEqual(p.draw({ t: 3, only: 'logo' }), ['paper', 'isolated', 'invert(0.7)', 'invert(1)', 'hud']);
  assert.deepEqual(player(query + '&only=around').draw(), ['back', 'invert(0.3)', 'type', 'scope', 'invert(1)', 'guides', 'hud']);
  assert.deepEqual(player('fx=blur@back:0.5').draw(), ['back', 'blur(6px)', 'direct', 'type', 'guides', 'hud']);
  assert.doesNotThrow(() => player('fx=blur;invert@logo', { filters: false }).draw());
});

test('noise is seeded by song time, masked to source pixels and frozen with reduced motion', () => {
  const p = player('fx=static@logo:0.25'), a = p.draw({ t: 3 });
  assert.deepEqual(a[3].slice(0, 2), ['source-atop', 0.25]);
  assert.notDeepEqual(a, p.draw({ t: 3.5 }));
  assert.deepEqual(a, p.draw({ t: 3 }));
  assert.deepEqual(a, player('fx=static@logo:0.25').draw({ t: 3 }));
  const still = player('fx=static', { reduced: true });
  assert.deepEqual(still.draw({ t: 3 }), still.draw({ t: 5 }));
});

test('URL effects stay temporary when an unrelated setting is saved', () => {
  const p = player('fx=static', { stored: 'blur' });
  p.setOpt('width', 1.5);
  assert.equal(p.stored(), 'blur@back:0.4');
  assert.equal(p.opt.fx, 'static@all:0.24');
  p.reset();
  assert.equal(p.stored(), '');
});
