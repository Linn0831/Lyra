// Tries the installable player (docs/INSTALL.md) from this folder, before anything is published: serves the repository on this computer only
// (the MCP server's own small web server, nothing to install) and prints the address to open in Chrome or Edge.
//   node tools/try-app.mjs [port]     Ctrl+C stops it: with it stopped, the app still opens, from the copy it kept
// An app installed from here is a different one from the public page's: remove it afterwards (its window's ⋮ > Uninstall Lyra).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startWebServer } from '../mcp/lib/player.mjs';

const port = +process.argv[2] || 8765, repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
startWebServer({ repo, folders: { list: [], inside: () => false }, port }).then(
  () => console.log(`Open in Chrome or Edge: http://localhost:${port}/lyra.html?app\nCtrl+C stops it.`),
  e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is in use: node tools/try-app.mjs ${port + 1}` : e.message); process.exit(1); });
