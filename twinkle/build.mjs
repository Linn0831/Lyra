// Twinkle in one file: the player's cute look + src/ + the song -> OUT/twinkle.html.
//   TOOLS=<node_modules with acorn, eslint-scope, esbuild> node build.mjs SONGDIR OUTDIR      (SONGDIR: twinkle.mp3 and song.json, from song/make.sh)
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url'; import { join } from './join.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url)), [song, out] = process.argv.slice(2), src = f => fs.readFileSync(path.join(dir, 'src', f), 'utf8'), req = createRequire(import.meta.url), tool = n => req(path.join(process.env.TOOLS || path.join(dir, 'node_modules'), n)), esbuild = tool('esbuild');
const sky = join(path.join(dir, '..', 'src', 'js'), path.join(dir, 'src'), { acorn: tool('acorn'), scope: tool('eslint-scope'), esbuild });
const small = f => esbuild.transformSync(src(f), { minifyWhitespace: true, target: 'es2020', charset: 'utf8' }).code; // (the comments stay here, in the sources)
const js = small('kit.js') + sky.code + ['show.js', 'buttons.js', 'page.js'].map(small).join(''); if (/<\/script/i.test(js)) throw new Error('a closing script tag inside the script');
const parts = { '/*CSS*/': esbuild.transformSync(src('page.css') + src('buttons.css'), { loader: 'css', minifyWhitespace: true }).code, '/*FONT*/': fs.readFileSync(path.join(dir, 'src', 'rounded.woff2')).toString('base64'), '/*JS*/': js, '/*MAP*/': JSON.stringify(JSON.parse(fs.readFileSync(path.join(song, 'song.json'), 'utf8'))), '/*TUNE*/': fs.readFileSync(path.join(song, 'twinkle.mp3')).toString('base64') };
let html = src('page.html'); for (const [k, v] of Object.entries(parts)) { if (html.split(k).length !== 2) throw new Error('no place for ' + k); html = html.replace(k, () => v); }
const words = html.replace(parts['/*TUNE*/'], '').replace(parts['/*FONT*/'], '').match(/[一-鿿]|lyra|linn/gi); if (words) console.log('look at these:', [...new Set(words)].join(' '));
fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'twinkle.html'), html); console.log('twinkle.html', (html.length / 1048576).toFixed(2), 'MB, of it the script', Math.round(js.length / 1024), 'KB');
