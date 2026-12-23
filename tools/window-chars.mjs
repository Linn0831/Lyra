// The characters the settings window (P) shows, in each language: node tools/window-chars.mjs prints them as JSON, for
// tools/window-fonts.py, which cuts the window's faces down to them. test/look-config.test.mjs checks that src/fonts/ still has them all:
// a new word in the window with a character of its own means running tools/window-fonts.py again (src/fonts/README.md).
import { pathToFileURL } from 'node:url';
import { loadPage } from '../mcp/test/page-harness.mjs';

const KEYS = /^(pw_|lw_|lc_|l_|c_|o_|b_|di_|kv_|sj_|g3_|ph_|x_(disc|lyr|fx|shared)$|ly_(on|none|nosong|langs)$)/; // (the string table's keys the window uses)
export async function windowChars() {
  const p = await loadPage(), out = {};
  for (const lang of ['zh-Hant', 'zh-Hans', 'en']) {
    const all = JSON.parse(p.run(`JSON.stringify(Object.entries(I18N['en']).map(([k, v]) => [k, I18N[${JSON.stringify(lang)}][k] === undefined ? v : I18N[${JSON.stringify(lang)}][k]]))`));
    const set = new Set(' 0123456789.,:;+-−×/%°()[]…·▾▴«»ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz');
    for (const [k, v] of all) if (KEYS.test(k)) for (const c of String(v)) if (c >= ' ') set.add(c);
    out[lang] = [...set].sort().join('');
  }
  return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { console.log(JSON.stringify(await windowChars())); process.exit(0); }
