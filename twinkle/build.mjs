// Twinkle in one file: src/ + the song -> OUT/twinkle.html.   node build.mjs SONGDIR OUTDIR   (SONGDIR: twinkle.mp3 and song.json, from song/make.sh)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const dir = path.dirname(fileURLToPath(import.meta.url)), [song, out] = process.argv.slice(2), src = f => fs.readFileSync(path.join(dir, 'src', f), 'utf8');
const js = ['scene.js', 'show.js', 'buttons.js', 'page.js'].map(f => `// ===== ${f}\n` + src(f)).join('\n'); if (/<\/script/i.test(js)) throw new Error('a closing script tag inside the script');
const parts = { '/*CSS*/': src('page.css') + src('buttons.css'), '/*JS*/': js, '/*MAP*/': fs.readFileSync(path.join(song, 'song.json'), 'utf8'), '/*TUNE*/': fs.readFileSync(path.join(song, 'twinkle.mp3')).toString('base64') };
let html = src('page.html'); for (const [k, v] of Object.entries(parts)) { if (html.split(k).length !== 2) throw new Error('no place for ' + k); html = html.replace(k, () => v); }
fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'twinkle.html'), html); console.log('twinkle.html', (html.length / 1048576).toFixed(2), 'MB');
