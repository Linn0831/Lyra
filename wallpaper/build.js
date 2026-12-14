// Builds the Wallpaper Engine wallpaper from the HTML player, which stays the one source: node build.js (run it after every change
// to ../logo-v6-live.html). Writes, next to this file:
// - index.html: the player with window.LINN_WE = 1 set before its script (the page then runs on WE's audio and properties)
// - project.json: the web wallpaper's description, its user properties and their labels in WE's locales (en-us, de-de, zh-chs ...: LOC), all taken from the
//   page's own property list and string table (WEPROPS, I18N, between @@SHARED-BEGIN and @@SHARED-END)

'use strict';
const fs = require('fs'), path = require('path');
const here = __dirname, src = path.join(here, '..', 'logo-v6-live.html');
let html = fs.readFileSync(src, 'utf8');
const m = html.match(/\/\/ @@SHARED-BEGIN[\s\S]*?\/\/ @@SHARED-END/);
if (!m) throw new Error('no @@SHARED block in ' + src);
const { I18N, WEPROPS } = new Function(m[0] + '\nreturn { I18N, WEPROPS };')();

// index.html
const nl = html.includes('\r\n') ? '\r\n' : '\n';
if (html.split('<script>').length !== 2) throw new Error('expected one <script> in ' + src);
html = html.replace('<script>', `<script>window.LINN_WE = 1; // the Wallpaper Engine build, written by wallpaper/build.js from logo-v6-live.html: edit that, then rebuild</script>${nl}<script>`)
  .replace(/<title>[^<]*<\/title>/, '<title>Spectrum — Wallpaper Engine</title>');
fs.writeFileSync(path.join(here, 'index.html'), html);

// project.json: property labels are ui_ tokens, translated in general.localization (WE: Property Translation)
// the page's languages -> WE's locale codes (docs.wallpaperengine.io, Property Translation); Spanish and Portuguese serve both of WE's variants
const LOC = { en: ['en-us'], de: ['de-de'], es: ['es-es', 'es-419'], fr: ['fr-fr'], id: ['id-id'], it: ['it-it'], ja: ['ja-jp'], ko: ['ko-kr'], pl: ['pl-pl'],
  pt: ['pt-br', 'pt-pt'], ru: ['ru-ru'], th: ['th-th'], tr: ['tr-tr'], vi: ['vi-vn'], 'zh-Hans': ['zh-chs'], 'zh-Hant': ['zh-cht'] }, tok = (...p) => 'ui_' + p.join('_').toLowerCase().replace(/[^a-z0-9]+/g, '_');
const properties = {}, used = new Set();
WEPROPS.forEach((p, i) => {
  const o = { order: 100 + i, text: tok(p.key), type: p.type, value: p.value }; used.add(o.text);
  for (const k of ['min', 'max', 'fraction', 'precision', 'step']) if (p[k] !== undefined) o[k] = p[k];
  if (p.options) o.options = p.options.map(([value, label]) => { const l = label || tok(p.key, value); if (!label) used.add(l); return { label: l, value }; });
  properties[p.key] = o;
});
const localization = {};
for (const lang in LOC) {
  if (!I18N[lang]) throw new Error('no string table for ' + lang);
  const t = {}; for (const code of LOC[lang]) localization[code] = t;
  for (const k of used) { const v = I18N[lang][k] !== undefined ? I18N[lang][k] : I18N.en[k]; if (v === undefined) throw new Error('no text for ' + k); t[k] = v; }
}
const project = {
  description: 'Stereo spectrum. Reacts to whatever plays on the system (Wallpaper Engine audio). Built from logo-v6-live.html.',
  file: 'index.html',
  general: { localization, properties, supportsaudioprocessing: true },
  title: 'Spectrum',
  type: 'web',
};
fs.writeFileSync(path.join(here, 'project.json'), JSON.stringify(project, null, 2).replace(/\n/g, '\r\n') + '\r\n');
console.log(`index.html, project.json (${WEPROPS.length} properties, ${used.size} labels x ${Object.keys(LOC).length} languages, ${Object.keys(localization).length} WE locales)`);
