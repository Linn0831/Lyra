// The demo page (index.html, demo/): the song it synthesises, the sky it draws, its text and the player links. No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const Song = require('../demo/song.js'), Sky = require('../demo/sky.js'), Page = require('../demo/page.js');
const html = read('index.html');
const song = Song.render();

test('the demo song: the same every time, about 70 s of finite stereo, not clipped', () => {
  assert.equal(song.sampleRate, 44100);
  assert.equal(song.left.length, song.right.length);
  const dur = song.left.length / song.sampleRate;
  assert.ok(dur > 65 && dur < 80, 'duration ' + dur);
  let peak = 0, sum = 0;
  for (const ch of [song.left, song.right]) for (const v of ch) { assert.ok(Number.isFinite(v)); peak = Math.max(peak, Math.abs(v)); sum += v * v; }
  assert.ok(peak > 0.5 && peak <= 0.95, 'peak ' + peak);
  assert.ok(Math.sqrt(sum / (2 * song.left.length)) > 0.05, 'not silent');
  const again = Song.render();
  for (let i = 0; i < song.left.length; i += 997) assert.equal(again.left[i], song.left[i]);
  assert.equal(Song.BPM, 120);
});

test('the demo song as a WAV the player can read: RIFF, 16-bit stereo, title, artist, album and a cover', () => {
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  const b = Song.wav(song, { title: 'Vega', artist: 'Lyra', album: 'Lyra demo', comment: 'test', cover: png });
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), str = (i, n) => String.fromCharCode(...b.subarray(i, i + n));
  assert.equal(str(0, 4), 'RIFF'); assert.equal(str(8, 4), 'WAVE');
  assert.equal(dv.getUint32(4, true), b.length - 8);
  const chunks = {};
  for (let i = 12; i + 8 <= b.length;) { const id = str(i, 4), n = dv.getUint32(i + 4, true); chunks[id] = { at: i + 8, n }; i += 8 + n + (n & 1); }
  assert.deepEqual(Object.keys(chunks).sort(), ['LIST', 'data', 'fmt ', 'id3 ']);
  const f = chunks['fmt '].at;
  assert.equal(dv.getUint16(f, true), 1); assert.equal(dv.getUint16(f + 2, true), 2);
  assert.equal(dv.getUint32(f + 4, true), 44100); assert.equal(dv.getUint16(f + 14, true), 16);
  assert.equal(chunks.data.n, song.left.length * 4);
  const list = new TextDecoder().decode(b.subarray(chunks.LIST.at, chunks.LIST.at + chunks.LIST.n));
  for (const s of ['INFO', 'INAM', 'Vega', 'IART', 'Lyra', 'IPRD', 'Lyra demo']) assert.ok(list.includes(s), s);
  const id3 = b.subarray(chunks['id3 '].at, chunks['id3 '].at + chunks['id3 '].n);
  assert.equal(str(chunks['id3 '].at, 3), 'ID3'); assert.equal(id3[3], 4);
  const text = new TextDecoder('latin1').decode(id3);
  for (const s of ['TIT2', 'TPE1', 'TALB', 'APIC', 'image/png']) assert.ok(text.includes(s), s);
  assert.ok(Buffer.from(id3).includes(Buffer.from(png)), 'the cover bytes');
});

test('the Lyre: six stars with Vega the brightest, every line between them, six strings inside the frame', () => {
  assert.equal(Sky.STARS.length, 6);
  const vega = Sky.STARS.reduce((a, s) => s.mag < a.mag ? s : a);
  assert.equal(vega.id, 'alpha');
  const ids = new Set(Sky.STARS.map(s => s.id));
  for (const [a, b] of Sky.LINES) assert.ok(ids.has(a) && ids.has(b), a + '-' + b);
  assert.equal(Sky.STRINGS.length, 6);
  for (const [w, h] of [[1440, 900], [390, 844], [640, 640]]) {
    const L = Sky.layout(w, h, w === h ? 'cover' : undefined);
    for (const p of Object.values(L.P)) assert.ok(p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h, `${w}x${h}`);
    for (const s of L.strings) assert.ok(Number.isFinite(s.a.x + s.a.y + s.b.x + s.b.y));
  }
  const phone = Sky.layout(390, 844); // on a phone it stays above the title
  assert.ok(Math.max(...Object.values(phone.P).map(p => p.y)) < 844 * 0.45);
});

test('every text on the page in both languages, and nothing else', () => {
  const keys = new Set([...html.matchAll(/data-t(?:-title|-label)?="(\w+)"/g)].map(m => m[1]));
  assert.ok(keys.size > 30);
  for (const lang of ['zh', 'en']) for (const k of keys) assert.ok(Page.TEXT[lang][k], `${lang}.${k}`);
  assert.deepEqual(Object.keys(Page.TEXT.zh).sort(), Object.keys(Page.TEXT.en).sort());
  assert.equal(Page.langOf('?lang=en', 'zh-CN'), 'en');
  assert.equal(Page.langOf('', 'zh-TW'), 'zh');
  assert.equal(Page.langOf('', 'fr'), 'en');
});

test('the embedded player keeps the visitor\'s own list out, and opens in the star look', () => {
  const base = 'https://example.org/Lyra/index.html';
  const u = new URL(Page.playerUrl(base, { lang: 'zh', src: 'blob:x', play: true }));
  assert.equal(u.pathname, '/Lyra/' + Page.PLAYER);
  assert.ok(existsSync(new URL('../' + Page.PLAYER, import.meta.url)));
  const q = u.searchParams;
  assert.equal(q.get('preview'), '1'); assert.equal(q.get('lang'), 'zh-Hans');
  assert.equal(q.get('src'), 'blob:x'); assert.equal(q.get('play'), '1');
  assert.equal(q.get('look'), 'star'); assert.equal(q.get('theme'), 'dark');
  assert.equal(new URL(Page.playerUrl(base, { lang: 'en' })).searchParams.get('src'), null);
  assert.equal(new URL(Page.playerUrl(base, { preset: 'chart' })).searchParams.get('theme'), 'light');
  assert.equal(new URL(Page.playerUrl(base, { preset: 'nope' })).searchParams.get('look'), 'star');
  const full = new URL(Page.fullUrl(base, { lang: 'en', preset: 'horizon' })).searchParams;
  assert.equal(full.get('preview'), null); assert.equal(full.get('sspec'), 'horizon');
});

test('every look button is a preset, and every preset is settings the player takes', () => {
  const buttons = [...html.matchAll(/data-look="(\w+)"/g)].map(m => m[1]);
  assert.deepEqual(buttons.sort(), Object.keys(Page.PRESETS).sort());
  const player = read(Page.PLAYER);
  const pdef = player.match(/const PDEF = \{([\s\S]*?)\};/)[1];
  const looks = new Set(['default', ...[...player.matchAll(/LOOKS(?:\.push\(|\s*=\s*\[)([^\])]*)/g)].flatMap(m => [...m[1].matchAll(/'(\w+)'/g)].map(x => x[1]))]);
  for (const look of ['default', 'cute', 'star']) assert.ok(looks.has(look), look);
  for (const [name, p] of Object.entries(Page.PRESETS)) {
    assert.ok(looks.has(p.look), name + ' look ' + p.look);
    assert.ok(p.theme === 'dark' || p.theme === 'light', name + ' theme');
    for (const k of Object.keys(p)) if (k !== 'theme' && k !== 'look') assert.ok(new RegExp('\\b' + k + ':').test(pdef) || player.includes(`${k}: `), name + ' ' + k);
    if (p.sspec) assert.ok(player.includes(`'${p.sspec}'`), p.sspec);
    for (const k of ['sstars', 'smeteor']) if (k in p) assert.ok(p[k] >= 0 && p[k] <= 1, name + ' ' + k);
  }
});

test('the page wears the star look\'s colours, not the default look\'s cyan and magenta, and the player has no frame', () => {
  for (const f of ['index.html', 'demo/sky.js', 'demo/page.js']) assert.doesNotMatch(read(f), /#12b6f0|#f2479f|#5b49e6|18,\s*182,\s*240|242,\s*71,\s*159/i, f);
  assert.match(html, /--gold: #F0D49C/);
  const stage = html.match(/\.stage \{[\s\S]*?\}/)[0];
  assert.doesNotMatch(stage, /box-shadow|border-radius|border:/);
  assert.match(html, /<div class="stage" id="stage"><iframe id="player"/);
  assert.match(html, /<canvas id="night"/);
  assert.equal(typeof Sky.backdrop, 'function');
});

test('the page links only to its own files and to the project on GitHub, and loads nothing from elsewhere', () => {
  for (const m of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
    const url = m[1];
    if (/^https?:/.test(url)) assert.ok(url.startsWith('https://github.com/Linn0831/Lyra'), url);
    else assert.ok(existsSync(new URL('../' + url.split('?')[0], import.meta.url)), url);
  }
  for (const f of ['demo/song.js', 'demo/sky.js', 'demo/page.js']) assert.doesNotMatch(read(f), /https?:\/\/(?!github\.com\/Linn0831\/Lyra)/, f);
});

test('the page wears Lyra\'s own logo, 星琴 (brand/star-lyre/): the tab icon, the bar on top, the title; 星星糖 beside the cute look', () => {
  assert.match(html, /<link rel="icon" type="image\/svg\+xml" href="brand\/star-lyre\/icon-dark-small\.svg">/);
  assert.match(html, /<a class="mark" href="#top" aria-label="Lyra"><img class="m" src="brand\/star-lyre\/mark-on-dark-small\.svg"/);
  assert.match(html, /<h1><img src="brand\/star-lyre\/wordmark-on-dark\.svg" alt="Lyra"/);
  assert.match(html, /data-look="cute"[^>]*><img class="lg" src="brand\/star-candy\/icon-day-small\.svg"/);
  assert.match(read('demo/sky.js'), /base = 'brand\/star-lyre\/'/); // (the demo song's cover)
});
