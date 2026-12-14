#!/usr/bin/env node
// Lyra's MCP server: lets an AI app (Claude Desktop, Claude Code, Cursor, VS Code, LM Studio ...) open songs in the Lyra
// visualizer, look at it, change its settings, and make videos, PNG sequences and data for other programs.
//
//   node server.mjs [folder ...]      the folders it may read songs from and write into (default: your Music folder)
//
// It runs the player page (../lyra.html) in your own Chrome or Edge, without a window, and talks to the AI app over
// stdin/stdout (the MCP stdio transport). Nothing to install besides Node.js 20 or newer. Setup: mcp/README.md.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from './lib/mcp.mjs';
import { Folders, folderList } from './lib/folders.mjs';
import { Player } from './lib/player.mjs';
import { killSync } from './lib/browser.mjs';
import { makeTools } from './lib/tools.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(HERE, 'package.json'), 'utf8'));
const log = m => process.stderr.write((String(m).startsWith('[lyra]') ? m : '[lyra] ' + m) + '\n');
const DEFAULT_PORT = 47731; // the local web server (OBS sources keep their address); LYRA_PORT changes it, 0: any free port

if (process.argv.includes('--version')) { console.log(pkg.version); process.exit(0); }
if (process.argv.includes('--help')) {
  console.log(`Lyra MCP server ${pkg.version}\n\nUsage: node ${path.relative(process.cwd(), fileURLToPath(import.meta.url)) || 'server.mjs'} [folder ...]\n\nStarted by an AI app, not by hand: see ${path.join(HERE, 'README.md')}`);
  process.exit(0);
}

const folders = new Folders(folderList(process.argv.slice(2), process.env, os.homedir()));
const port = process.env.LYRA_PORT !== undefined && process.env.LYRA_PORT !== '' ? Math.max(0, Math.min(65535, parseInt(process.env.LYRA_PORT, 10) || 0)) : DEFAULT_PORT;
const player = new Player({ repo: REPO, folders, log, port });
const { tools, resources, stopJob } = makeTools({ player, folders, repo: REPO, log });

const instructions = `Lyra is a music visualizer: a stereo spectrum that reacts to the song's beats and levels, with meters, particles, and an optional record disc and lyrics.
This server runs it without a window. Typical use: lyra_files to find a song, lyra_open to open it, lyra_song to see its structure,
lyra_still to look at a moment (you see the picture), lyra_describe and lyra_set to change the look, then lyra_video for an MP4,
or lyra_export for PNG frames with data and lyra_import_code to bring them into Blender, After Effects or DaVinci Resolve
through those programs' own MCP servers, or lyra_obs_source for a live OBS source.
Long jobs run on by themselves: check them with lyra_export_status instead of waiting.
Paths must be inside the allowed folders (${folders.list.join(' ; ')}). Do not overwrite the person's files without asking them.`;

const server = createServer({ name: 'lyra', title: 'Lyra visualizer', version: pkg.version, instructions, tools, resources, log });
log(`${pkg.version} ready · folders: ${folders.list.join(' ; ')}`);

let ending = false;
async function end(code = 0) {
  if (ending) return; ending = true;
  stopJob();
  server.close();
  await Promise.race([player.close(), new Promise(r => setTimeout(r, 5000))]).catch(() => {});
  process.exit(code);
}
server.onEnd(() => end(0)); // the AI app closed the connection
process.on('SIGINT', () => end(0));
process.on('SIGTERM', () => end(0));
process.on('exit', () => { if (player.b) killSync(player.b.proc); }); // (never leave a browser running)
process.on('uncaughtException', e => { log(`unexpected error: ${e && e.stack || e}`); end(1); });
