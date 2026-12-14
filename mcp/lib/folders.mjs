// The folders the server may read songs from and write into. They are given when the server starts (after server.mjs in the
// AI app's config, or in LYRA_FOLDERS); without any, the user's Music folder. Every path a tool takes must be inside one of them.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ToolError } from './mcp.mjs';

export const AUDIO = ['.mp3', '.wav', '.flac', '.ogg', '.opus', '.m4a', '.aac', '.aif', '.aiff', '.webm'];

export function folderList(argv, env = process.env, home = os.homedir()) {
  let list = argv.filter(a => a && !a.startsWith('--'));
  if (!list.length && env.LYRA_FOLDERS) list = env.LYRA_FOLDERS.split(path.delimiter).filter(Boolean);
  if (!list.length) list = [path.join(home, 'Music')];
  return list.map(p => path.resolve(p.replace(/^~(?=$|[\\/])/, home)));
}

export class Folders {
  constructor(list, platform = process.platform) {
    this.list = list; this.fold = platform === 'win32' || platform === 'darwin' ? s => s.toLowerCase() : s => s;
  }
  get first() { return this.list[0]; }
  describe() { return this.list.map(p => ({ folder: p, exists: fs.existsSync(p) })); }
  // the real location of p (links followed, as far as the path exists), checked against the real folders
  real(p) {
    let cur = path.resolve(p), rest = [];
    for (;;) {
      try { return path.join(fs.realpathSync.native(cur), ...rest.reverse()); } catch (e) {
        const up = path.dirname(cur); if (up === cur) return path.join(cur, ...rest.reverse()); rest.push(path.basename(cur)); cur = up;
      }
    }
  }
  inside(p) {
    const r = this.fold(this.real(p));
    return this.list.some(root => { const f = this.fold(this.real(root)); return r === f || r.startsWith(f.endsWith(path.sep) ? f : f + path.sep); });
  }
  // a path from a tool's input: absolute, or relative to the first folder; it must be inside a folder
  resolve(p, what = 'path') {
    if (typeof p !== 'string' || !p.trim()) throw new ToolError(`Give the ${what} as a file path.`);
    const s = p.trim().replace(/^~(?=$|[\\/])/, os.homedir()), abs = path.resolve(this.first, s);
    if (!this.inside(abs)) throw new ToolError(`${abs} is outside the folders this server may use. Allowed: ${this.list.join(' ; ')}. Move the file into one of them, or add its folder to the server's config (see mcp/README.md).`);
    return abs;
  }
  song(p) {
    const abs = this.resolve(p, 'song');
    let st; try { st = fs.statSync(abs); } catch (e) { throw new ToolError(`There is no file at ${abs}. Use lyra_files to see the songs in the allowed folders.`); }
    if (!st.isFile()) throw new ToolError(`${abs} is a folder, not a song file.`);
    if (!AUDIO.includes(path.extname(abs).toLowerCase())) throw new ToolError(`${path.basename(abs)} does not look like a song (expected one of ${AUDIO.join(' ')}).`);
    return abs;
  }
  file(p, ext, what) { // an existing file of a kind
    const abs = this.resolve(p, what);
    if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) throw new ToolError(`There is no file at ${abs}.`);
    if (ext && !ext.includes(path.extname(abs).toLowerCase())) throw new ToolError(`${path.basename(abs)} should be a ${ext.join(' or ')} file.`);
    return abs;
  }
  // a new file to write: refused where one exists, unless overwrite
  out(p, ext, overwrite, what = 'file') {
    const abs = this.resolve(p, what);
    if (ext && path.extname(abs).toLowerCase() !== ext) throw new ToolError(`The ${what} should end in ${ext}.`);
    if (fs.existsSync(abs) && !overwrite) throw new ToolError(`${abs} already exists. Choose another name, or pass overwrite: true to replace it.`);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    return abs;
  }
  // a folder to write into (made if missing): refused where it holds files already, unless overwrite
  outDir(p, overwrite) {
    const abs = this.resolve(p, 'folder');
    if (fs.existsSync(abs)) {
      if (!fs.statSync(abs).isDirectory()) throw new ToolError(`${abs} is a file, not a folder.`);
      if (fs.readdirSync(abs).length && !overwrite) throw new ToolError(`${abs} already has files in it. Choose another folder, or pass overwrite: true to write over the files of the same names.`);
    }
    fs.mkdirSync(abs, { recursive: true });
    return abs;
  }
  // which folder holds abs (its index in the list) and the path inside it, as URL parts (the web server's /media/<index>/...)
  rootOf(abs) {
    const r = this.real(abs), f = this.fold(r);
    for (let i = 0; i < this.list.length; i++) {
      const root = this.real(this.list[i]), fr = this.fold(root), pre = fr.endsWith(path.sep) ? fr : fr + path.sep;
      if (f.startsWith(pre)) return { index: i, parts: r.slice(pre.length).split(path.sep).filter(Boolean) };
    }
    throw new ToolError(`${abs} is outside the folders this server may use.`);
  }
  // the songs in the folders (or in one of them), a few levels deep, the newest first
  songs(sub, max = 200) {
    const roots = sub ? [this.resolve(sub, 'folder')] : this.list, out = [];
    const walk = (dir, depth) => {
      let es; try { es = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
      for (const e of es) {
        if (e.name.startsWith('.')) continue;
        const p = path.join(dir, e.name);
        if (e.isDirectory()) { if (depth < 3) walk(p, depth + 1); }
        else if (e.isFile() && AUDIO.includes(path.extname(e.name).toLowerCase())) { try { const st = fs.statSync(p); out.push({ path: p, mb: Math.round(st.size / 1048576 * 10) / 10, modified: st.mtime.toISOString().slice(0, 10), t: st.mtimeMs }); } catch (x) { /* gone */ } }
      }
    };
    for (const r of roots) walk(r, 0);
    out.sort((a, b) => b.t - a.t);
    return { total: out.length, songs: out.slice(0, max).map(({ t, ...x }) => x) };
  }
}
