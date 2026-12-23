// The player page, run in the browser: a small web server on 127.0.0.1 serves the repository (read only), the page opens with
// ?shot=1 (it draws only when asked and never plays sound by itself) and everything goes through the page's script interface,
// window.lyraBridge. No drawing or analysis is done here: the page does it, so a still or an export here looks exactly as in the player.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './browser.mjs';
import { ToolError } from './mcp.mjs';
import { AUDIO } from './folders.mjs';

export const PAGE = 'lyra.html';
const BRIDGE = 'window.lyraBridge';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.css': 'text/css; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.lrc': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.flac': 'audio/flac', '.ogg': 'audio/ogg', '.opus': 'audio/ogg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.aif': 'audio/aiff', '.aiff': 'audio/aiff', '.webm': 'audio/webm' };
const MEDIA = new Set([...AUDIO, '.lrc', '.png', '.jpg', '.jpeg', '.webp']);

// the local web server: the repository at /, and (for OBS) the songs of folder i at /media/i/...; only GET and HEAD, only from this computer
export function startWebServer({ repo, folders, port = 0 }) {
  return new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      const addr = srv.address(), host = String(req.headers.host || '');
      if (host !== `127.0.0.1:${addr.port}` && host !== `localhost:${addr.port}`) { res.writeHead(403).end(); return; } // (a page elsewhere that points a name at this computer)
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
      let rel; try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.writeHead(400).end(); return; }
      const parts = rel.split('/').filter(Boolean);
      if (parts.some(p => p.startsWith('.') || p.includes('\\') || p.includes(':'))) { res.writeHead(404).end(); return; }
      let file;
      if (parts[0] === 'media') {
        const root = folders.list[+parts[1]]; if (!root || !/^\d+$/.test(parts[1])) { res.writeHead(404).end(); return; }
        file = path.join(root, ...parts.slice(2));
        if (!MEDIA.has(path.extname(file).toLowerCase()) || !folders.inside(file)) { res.writeHead(404).end(); return; }
      } else {
        file = path.join(repo, ...(parts.length ? parts : [PAGE]));
        if (!file.startsWith(repo + path.sep)) { res.writeHead(404).end(); return; }
      }
      fs.stat(file, (err, st) => {
        if (err || !st.isFile()) { res.writeHead(404).end(); return; }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
        if (req.method === 'HEAD') res.end(); else fs.createReadStream(file).pipe(res);
      });
    });
    srv.on('error', reject);
    srv.listen(port, '127.0.0.1', () => resolve(srv));
  });
}

export class Player {
  constructor({ repo, folders, log = () => {}, port = 0, launch = launchBrowser }) {
    this.repo = repo; this.folders = folders; this.log = log; this.port = port; this.launch = launch; this.starting = null; this.b = null; this.web = null;
  }
  get origin() { return this.web ? `http://127.0.0.1:${this.web.address().port}` : null; }
  async web_() { // on the port asked for (OBS keeps the address), or on any free one if that is taken
    if (!this.web) {
      try { this.web = await startWebServer({ repo: this.repo, folders: this.folders, port: this.port }); }
      catch (e) { if (e.code !== 'EADDRINUSE' || !this.port) throw e; this.log(`port ${this.port} is in use; using another`); this.web = await startWebServer({ repo: this.repo, folders: this.folders, port: 0 }); }
    }
    return this.web;
  }
  start() { // the browser and the page, the first time a tool needs them (and again if the browser went away)
    if (this.b && !this.b.cdp.closed) return Promise.resolve();
    return this.starting || (this.starting = this.start_().finally(() => { this.starting = null; }));
  }
  async start_() {
    await this.web_();
    const b = await this.launch({ log: this.log }), cdp = b.cdp;
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    this.b = b; this.sid = sessionId;
    cdp.on('closed', () => { if (this.b === b) this.b = null; });
    await cdp.send('Browser.setDownloadBehavior', { behavior: 'deny' }).catch(() => {}); // (files come out through the tools, never as downloads)
    await this.cdp('Page.enable'); await this.cdp('Runtime.enable');
    const loaded = new Promise(r => { const on = (p, sid) => { if (sid === sessionId) { cdp.off('Page.loadEventFired', on); r(); } }; cdp.on('Page.loadEventFired', on); });
    await this.cdp('Page.navigate', { url: `${this.origin}/${PAGE}?shot=1&hud=0&lang=en` });
    await Promise.race([loaded, new Promise((_, rej) => setTimeout(() => rej(new ToolError('The player page did not load within 60 seconds.')), 60000))]);
    const ok = await this.evaluate(`!!${BRIDGE} && typeof ${BRIDGE}.status === 'function'`);
    if (!ok) throw new ToolError(`This copy of ${PAGE} has no script interface for the MCP server (window.lyraBridge.status). Update the repository to the newest version.`);
  }
  cdp(method, params) { return this.b.cdp.send(method, params, this.sid); }
  async evaluate(expression) {
    const r = await this.cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) {
      const e = r.exceptionDetails, msg = e.exception && (e.exception.description || e.exception.value) || e.text;
      throw new ToolError(String(msg).split('\n')[0].replace(/^Error: /, ''));
    }
    return r.result.value;
  }
  // the page's interface: B is the bridge, a the argument (plain data)
  async bridge(body, a = null) { await this.start(); return this.evaluate(`(async (B, a) => { ${body} })(${BRIDGE}, ${JSON.stringify(a)})`); }

  status() { return this.bridge('return B.status();'); }
  async needSong() { const s = await this.status(); if (!s.song) throw new ToolError('No song is open yet. Open one with lyra_open first.'); return s; }

  async open(song, lyrics, { signal } = {}) {
    await this.start();
    const before = await this.status(); if (before.exporting) throw new ToolError('The player is busy with an export.');
    const name = path.basename(song);
    await this.evaluate(`document.documentElement.dataset.ready = '0'; document.getElementById('drop').hidden = true;`); // (no message left from an earlier song)
    const { result } = await this.cdp('Runtime.evaluate', { expression: `document.getElementById('pick')` });
    await this.cdp('DOM.setFileInputFiles', { objectId: result.objectId, files: lyrics ? [song, lyrics] : [song] }); // as if the files were chosen in the page's own file chooser
    const t0 = Date.now();
    for (;;) {
      if (signal && signal.aborted) throw new ToolError('Cancelled.');
      await new Promise(r => setTimeout(r, 250));
      const [s, ready] = await Promise.all([this.status(), this.evaluate(`document.documentElement.dataset.ready`)]);
      const mine = s.song && s.song.file === name;
      if (!s.busy && mine && (ready === '1' || Date.now() - t0 > 1500)) { await this.bridge('B.pause();'); return this.status(); }
      if (!s.busy && s.failed && Date.now() - t0 > 500) throw new ToolError(`The player could not open ${name}: ${s.failed}`);
      if (Date.now() - t0 > 300000) throw new ToolError(`Opening ${name} took more than 5 minutes; it was given up.`);
    }
  }
  // the song's sound from..to as WAV bytes, fetched in pieces (the page builds each piece; the pieces join without a gap)
  async audio(from, to, file, sr) {
    const step = 20, fd = fs.openSync(file, 'w');
    try {
      fs.writeSync(fd, Buffer.alloc(44)); let bytes = 0;
      for (let a = from; a < to - 1e-9; a += step) {
        const b = Math.min(to, a + step);
        const b64 = await this.bridge(`const w = B.audio({ from: a.from, to: a.to }); return await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(r.error); r.readAsDataURL(new Blob([w])); });`, { from: a, to: b });
        const buf = Buffer.from(b64, 'base64').subarray(44); fs.writeSync(fd, buf); bytes += buf.length;
      }
      const h = Buffer.alloc(44); h.write('RIFF', 0, 'ascii'); h.writeUInt32LE(36 + bytes, 4); h.write('WAVEfmt ', 8, 'ascii'); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
      h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * 6, 28); h.writeUInt16LE(6, 32); h.writeUInt16LE(24, 34); h.write('data', 36, 'ascii'); h.writeUInt32LE(bytes, 40);
      fs.writeSync(fd, h, 0, 44, 0);
      return bytes;
    } finally { fs.closeSync(fd); }
  }
  async close() {
    if (this.b) { const b = this.b; this.b = null; await b.close(); }
    if (this.web) { const w = this.web; this.web = null; await new Promise(r => w.close(r)); }
  }
}
