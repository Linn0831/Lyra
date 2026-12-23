// Offline coverage of the player's inline script. The canvas records drawing operations, not pixels.
// Run at the repository root: node --test test/fx.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../lyra.html', import.meta.url), 'utf8');
const script = html.split('<script>')[1].split('</script>')[0];
function block(from, to) {
  const start = script.indexOf(from), end = script.indexOf(to, start + 1);
  assert.ok(start >= 0 && end > start, from);
  return script.slice(start, end);
}
const load = new Function('q', 'WE', 'localStorage', 'mk', 'log', 'RMQ', `
  const cv = mk(2560, 1440), VS = 1, VOX = 0, VOY = 0, themes = { dark: {} }, light = false;
  let ctx = cv.getContext('2d'), T, panelT = themes.dark, F, t, BRK, idleSec = 0, xp, reset, song = null;
  const on = (id, event, fn) => { reset = fn; }, applyLang = () => {}, panelSync = () => {}, pwSkin = () => {};
  const lcReset = () => setOpt('fx', PDEF.fx); // (the whole reset, one look's settings: look-config.test.mjs)
  const QONLY = q.get('only'), solo = false, guides = true, LY = { cur: true }, xo = {}, live = { st: {} };
  const noop = () => {}, field = { advance: noop, draw: noop }, idleBands = noop, songBands = noop;
  const songOn = () => !!xp, songT = () => xp.t, features = tt => ({ tt, P: 0, kickN: Math.floor(2 * tt) }), idleBRK = noop;
  const paper = () => log.push('paper'), backdrop = () => log.push('back'), disc = noop, dial = noop, hardware = noop;
  const logo = () => log.push(ctx.canvas === cv ? 'direct' : 'isolated'), bursts = noop, subject = noop;
  const typeLayer = () => log.push('type'), lyrLayer = () => log.push('lyric'), scopeView = () => log.push('scope');
  const drawGuides = () => log.push('guides'), hud = () => log.push('hud');
  ${block('const FXDEF =', '// the meter: n beats')}
  ${block('function rng(seed)', 'function mk(')}
  ${block('const fxBuffers =', 'let last = null, idleSec =')}
  ${block('function setOpt(', 'function panelBuild(')}
  ${block("on('reset', 'click'", '\n}')}
  return { opt, setOpt, reset, fxStack, fxDescribe, draw(frame) { log.length = 0; xp = frame; render(); return log.slice(); } };
`);

const stop = () => {};
function player(query = '', { we = false, stored = '', reduced = false, filters = true } = {}) {
  const log = [], storage = { getItem: () => JSON.stringify({ fx: stored }), setItem: (_, text) => { stored = JSON.parse(text).fx; } };
  function mk(width, height) {
    const canvas = { width, height, getContext: () => g };
    const g = {
      canvas, save() {}, restore() {}, setTransform() {}, clearRect() {}, scale() {}, translate(x, y) { log.push([x, y]); },
      createImageData(w, h) { return { data: new Uint8ClampedArray(w * h * 4) }; },
      putImageData(im) { canvas.sample = im.data.slice(0, 32); }, createPattern(tile) { return tile.sample; },
      fillRect() { const f = g.fillStyle; log.push([g.globalCompositeOperation, g.globalAlpha, f && f.lin ? ['gradient', ...f.lin] : f]); },
      createLinearGradient(...lin) { return { lin, addColorStop: stop }; },
      drawImage(...a) {
        if (g.filter && g.filter !== 'none') log.push(g.filter);
        else if (a.length === 9 && g.globalCompositeOperation === 'source-over') log.push(['slice', ...a.slice(1)]);
      }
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

test('scanlines darken only the pixels of their scope and the band rolls with song time', () => {
  const p = player('fx=scan@logo:0.5'), a = p.draw({ t: 3 });
  const fills = a.filter(x => Array.isArray(x) && x[0] === 'source-atop');
  assert.equal(fills.length, 2);
  assert.equal(fills[0][1], 0.35);
  assert.equal(fills[1][1], 0.06);
  assert.deepEqual(a, p.draw({ t: 3 }));
  assert.equal(fills[1][2][0], 'gradient');
  assert.notDeepEqual(fills[1][2], p.draw({ t: 5 }).filter(x => Array.isArray(x) && x[0] === 'source-atop')[1][2]);
  const still = player('fx=scan', { reduced: true });
  assert.deepEqual(still.draw({ t: 3 }), still.draw({ t: 5 }));
});

test('glitch slices wrap round the full width and change only on a new kick', () => {
  const p = player('fx=glitch:1'), a = p.draw({ t: 3 }), slices = a.filter(x => Array.isArray(x) && x[0] === 'slice');
  assert.ok(slices.length >= 2 && slices.length % 2 === 0);
  for (let i = 0; i < slices.length; i += 2) {
    const [, , y, w, h, dx] = slices[i], [, , y2, , , dx2] = slices[i + 1];
    assert.equal(w, 2560); assert.equal(y, y2); assert.ok(h >= 8);
    assert.ok(dx !== 0 && Math.abs(dx) <= 0.12 * 2560 && Math.abs(dx - dx2) === 2560);
  }
  assert.deepEqual(a, p.draw({ t: 3.2 }));
  assert.notDeepEqual(a, p.draw({ t: 3.6 }));
  const weak = player('fx=glitch:0.25').draw({ t: 3 }).filter(x => Array.isArray(x) && x[0] === 'slice');
  for (const x of weak) assert.ok(Math.abs(x[5]) <= 0.03 * 2560 || Math.abs(x[5]) >= 2560 - 0.03 * 2560);
  const still = player('fx=glitch', { reduced: true });
  assert.deepEqual(still.draw({ t: 3 }), still.draw({ t: 5 }));
});

test('every effect in the schema has a renderer and runs on every scope with no song', () => {
  const spec = player().fxDescribe();
  assert.deepEqual(Object.keys(spec.effects), ['static', 'invert', 'blur', 'scan', 'glitch']);
  for (const name of Object.keys(spec.effects)) for (const scope of spec.scopes) {
    const p = player('fx=' + name + '@' + scope + ':0.8');
    assert.doesNotThrow(() => p.draw(), name + '@' + scope);
    assert.doesNotThrow(() => player('fx=' + name + '@' + scope, { filters: false }).draw(), name + '@' + scope);
  }
});
