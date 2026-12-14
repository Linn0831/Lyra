// The browser the player runs in: the Chrome or Edge already on this computer, started without a window and driven over the
// DevTools protocol through a pipe (--remote-debugging-pipe: no network port is opened). Nothing is downloaded or installed.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { ToolError } from './mcp.mjs';

export function browserCandidates(platform = process.platform, env = process.env) {
  if (platform === 'win32') {
    const roots = [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean);
    const rel = ['Google\\Chrome\\Application\\chrome.exe', 'Microsoft\\Edge\\Application\\msedge.exe', 'Chromium\\Application\\chrome.exe', 'BraveSoftware\\Brave-Browser\\Application\\brave.exe'];
    return rel.flatMap(r => roots.map(root => path.win32.join(root, r)));
  }
  if (platform === 'darwin') {
    const apps = ['Google Chrome.app/Contents/MacOS/Google Chrome', 'Microsoft Edge.app/Contents/MacOS/Microsoft Edge', 'Chromium.app/Contents/MacOS/Chromium', 'Brave Browser.app/Contents/MacOS/Brave Browser'];
    return apps.flatMap(a => ['/Applications/' + a, path.join(os.homedir(), 'Applications', a)]);
  }
  const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'microsoft-edge-stable', 'brave-browser'];
  const dirs = String(env.PATH || '').split(path.delimiter).filter(Boolean).concat(['/usr/bin', '/usr/local/bin', '/snap/bin']);
  return names.flatMap(n => dirs.map(d => path.join(d, n)));
}

export function findBrowser(env = process.env) {
  if (env.LYRA_BROWSER) {
    if (fs.existsSync(env.LYRA_BROWSER)) return env.LYRA_BROWSER;
    throw new ToolError(`LYRA_BROWSER is set to "${env.LYRA_BROWSER}", but there is no file there.`);
  }
  for (const p of browserCandidates(process.platform, env)) { try { if (fs.statSync(p).isFile()) return p; } catch (e) { /* not here */ } }
  throw new ToolError('No Chrome or Edge was found on this computer. Install Google Chrome or Microsoft Edge, or set LYRA_BROWSER in the server\'s config to the browser\'s program file (see mcp/README.md).');
}

// the DevTools protocol over the pipe: each message is JSON followed by a NUL byte
export class Cdp extends EventEmitter {
  constructor(write, read) {
    super(); this.write = write; this.nextId = 1; this.pending = new Map(); this.closed = false;
    read.setEncoding('utf8');
    let parts = []; // (a big message, a picture, comes in many pieces: they are joined once it is whole)
    read.on('data', d => {
      let z;
      while ((z = d.indexOf('\0')) >= 0) { parts.push(d.slice(0, z)); d = d.slice(z + 1); const m = parts.join(''); parts = []; if (m) this.onMessage(JSON.parse(m)); }
      if (d) parts.push(d);
    });
    read.on('close', () => this.close(new Error('The browser closed.')));
    write.on('error', e => this.close(e));
  }
  onMessage(m) {
    if (m.id !== undefined) {
      const p = this.pending.get(m.id); if (!p) return; this.pending.delete(m.id);
      if (m.error) p.reject(new Error(`${p.method}: ${m.error.message}${m.error.data ? ' (' + m.error.data + ')' : ''}`)); else p.resolve(m.result);
    } else this.emit(m.method, m.params, m.sessionId);
  }
  send(method, params = {}, sessionId) {
    if (this.closed) return Promise.reject(new Error('The browser is not running.'));
    const id = this.nextId++, msg = { id, method, params }; if (sessionId) msg.sessionId = sessionId;
    return new Promise((resolve, reject) => { this.pending.set(id, { resolve, reject, method }); this.write.write(JSON.stringify(msg) + '\0'); });
  }
  close(err) {
    if (this.closed) return; this.closed = true;
    for (const p of this.pending.values()) p.reject(err || new Error('The browser closed.'));
    this.pending.clear(); this.emit('closed');
  }
}

export async function launchBrowser({ exe = findBrowser(), log = () => {} } = {}) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-mcp-'));
  const args = ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-sync', '--disable-background-networking', '--disable-component-update', '--disable-default-apps',
    '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--window-size=1280,720', 'about:blank'];
  let proc;
  try { proc = spawn(exe, args, { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'], windowsHide: true }); }
  catch (e) { throw new ToolError(`Could not start the browser at ${exe}: ${e.message}`); }
  let stderr = ''; proc.stderr.setEncoding('utf8'); proc.stderr.on('data', d => { if (stderr.length < 4000) stderr += d; });
  const cdp = new Cdp(proc.stdio[3], proc.stdio[4]);
  const exited = new Promise(r => proc.once('exit', code => r(code)));
  proc.once('error', e => cdp.close(e));
  try {
    const v = await Promise.race([cdp.send('Browser.getVersion'), exited.then(code => { throw new Error(`it stopped at once (exit code ${code}). ${stderr.trim().slice(0, 600)}`); }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('it did not answer within 30 seconds')), 30000))]);
    log(`[lyra] browser: ${v.product} (${exe})`);
  } catch (e) { try { proc.kill(); } catch (x) { /* gone */ } rmQuiet(profile); throw new ToolError(`Could not start the browser at ${exe}: ${e.message}`); }
  let closing = null;
  const close = () => closing || (closing = (async () => {
    try { await Promise.race([cdp.send('Browser.close'), new Promise(r => setTimeout(r, 3000))]); } catch (e) { /* already gone */ }
    if (proc.exitCode === null) { try { proc.kill(); } catch (e) { /* gone */ } }
    await Promise.race([exited, new Promise(r => setTimeout(r, 3000))]);
    rmQuiet(profile);
  })());
  return { cdp, proc, profile, close, exited };
}

function rmQuiet(dir) { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) { /* a file still held: left in the temp folder */ } }

export function killSync(proc) { // at exit, when nothing async can run
  if (!proc || proc.exitCode !== null) return;
  try { if (process.platform === 'win32') execFileSync('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); else proc.kill('SIGKILL'); } catch (e) { /* gone */ }
}
