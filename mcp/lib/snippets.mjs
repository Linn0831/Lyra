// Code that brings an export folder into Blender, After Effects or DaVinci Resolve through those programs' own MCP servers,
// using the tested scripts in bridge/. The script files and their entry points are read from bridge/ itself, so this keeps working
// if they are renamed.
import fs from 'node:fs';
import path from 'node:path';
import { ToolError } from './mcp.mjs';

const slash = p => p.split(path.sep).join('/');

function script(repo, dir, ext) {
  const d = path.join(repo, 'bridge', dir);
  const f = fs.existsSync(d) && fs.readdirSync(d).filter(n => n.endsWith(ext)).sort()[0];
  if (!f) throw new ToolError(`bridge/${dir}/ has no ${ext} script in this copy of the repository.`);
  return { file: path.join(d, f), text: fs.readFileSync(path.join(d, f), 'utf8') };
}
function entry(text, re, what) {
  const m = re.exec(text);
  if (!m) throw new ToolError(`The ${what} script in bridge/ has changed shape (its entry point was not found). Update the MCP server.`);
  return m[1];
}

// the names each script uses (exported for the tests)
export function bridgeScripts(repo) {
  const b = script(repo, 'blender', '.py'), r = script(repo, 'resolve', '.py'), a = script(repo, 'ae', '.jsx');
  return {
    blender: { file: b.file, fn: entry(b.text, /^def (\w+_import)\(/m, 'Blender') },
    resolve: { file: r.file, fn: entry(r.text, /^def (\w+_resolve)\(/m, 'Resolve') },
    after_effects: { file: a.file, cfg: entry(a.text, /\$\.global\.(\w+)\)\s*\?\s*\$\.global\.\1/, 'After Effects'), result: entry(a.text, /^var (\w+_RESULT)\s*=/m, 'After Effects') },
  };
}

export function importCode(repo, app, exportDir) {
  const s = bridgeScripts(repo), ex = slash(exportDir), py = v => JSON.stringify(slash(v)); // (forward slashes work on Windows too, in Python and in ExtendScript)
  if (app === 'blender') {
    const code = `import runpy\nlyra = runpy.run_path(${py(s.blender.file)})\nprint(lyra[${JSON.stringify(s.blender.fn)}](${JSON.stringify(ex)}))`;
    return { app, language: 'python', code,
      how: `Run this with the Blender MCP server's tool that runs Python (for example execute_blender_code). It makes an Empty with one animated property per channel, a plane showing the PNG frames, the sound strip and a marker per bar, and sets the scene's frame rate and range. The printed line says what was made. To make an object follow a channel afterwards, see bridge/FOR-AI.md (the drive function in the same script).` };
  }
  if (app === 'resolve') {
    const code = `import runpy\nlyra = runpy.run_path(${py(s.resolve.file)})\nprint(lyra[${JSON.stringify(s.resolve.fn)}](${JSON.stringify(ex)}, resolve=resolve))`;
    return { app, language: 'python', code,
      how: `Run this with a DaVinci Resolve MCP tool that runs Python with \`resolve\` already defined (for example execute_resolve_code). It makes a bin and a timeline with the frames and the sound, and a marker per bar. Without such a tool, follow the DaVinci Resolve section of bridge/FOR-AI.md step by step.` };
  }
  if (app === 'after_effects') {
    const cfg = s.after_effects.cfg, code = `$.global.${cfg} = { data: ${JSON.stringify(ex)}, quiet: true };\n$.evalFile(${JSON.stringify(slash(s.after_effects.file))});\n$.global.${s.after_effects.result}`;
    return { app, language: 'extendscript', code,
      how: `Run this with an After Effects MCP tool that runs ExtendScript (on @kumoproductions/mcp-aftereffects: ae_do, operation eval.run, which needs AE_MCP_ENABLE_EVAL=1). It makes a composition with a null layer holding one slider per channel, the frames and the sound; the last line is the result. Keep quiet: true, or a message box blocks After Effects until it is closed. If no tool can run ExtendScript, the person can run the script once by hand: File > Scripts > Run Script File, then choose the export folder.` };
  }
  throw new ToolError('app must be blender, after_effects or resolve.');
}
