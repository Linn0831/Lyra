// A stand-in for Chrome as lib/player.mjs drives it: the DevTools calls it makes are answered here, and the page's code runs
// in the vm of page-harness.mjs. "Choosing" a song in the page's file chooser loads the generated test song under that name.
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { loadPage } from './page-harness.mjs';

export function fakeLaunch({ calls = [], failOpen = false } = {}) {
  let page = null;
  const launch = async () => {
    page = await loadPage();
    const cdp = new EventEmitter(); cdp.closed = false;
    cdp.send = async (method, params = {}, sid) => {
      calls.push(method);
      switch (method) {
        case 'Target.createTarget': return { targetId: 't1' };
        case 'Target.attachToTarget': return { sessionId: 's1' };
        case 'Page.navigate': assert(/\/lyra\.html\?shot=1&hud=0&lang=en$/.test(params.url), params.url); setTimeout(() => cdp.emit('Page.loadEventFired', {}, 's1'), 5); return {};
        case 'Runtime.evaluate': {
          if (params.expression === `document.getElementById('pick')`) return { result: { objectId: 'pick' } };
          try { const v = await page.run(params.expression); return { result: { value: v === undefined ? undefined : JSON.parse(JSON.stringify(v)) } }; }
          catch (e) { return { result: {}, exceptionDetails: { text: 'Uncaught', exception: { description: String(e && e.stack || e) } } }; }
        }
        case 'DOM.setFileInputFiles':
          if (failOpen) page.run(`document.getElementById('dropT').textContent = tr('d_fail'); document.getElementById('drop').hidden = false; document.getElementById('dropS').textContent = 'Unable to decode audio data';`);
          else setTimeout(async () => { // the song, then a lyrics file chosen with it (as the page's takeFiles does)
            page.withSong(path.basename(params.files[0]));
            page.run(`(() => { let it = PL.items.find(x => x.name === song.name); // (it joins the playlist, as the page's takeFiles does; its file read again gives the same test sound)
              if (!it) { it = { id: 'fake' + PL.items.length, name: song.name, file: {} }; PL.items.push(it); } song.it = it;
              if (!prepSong.fake) { prepSong = async (g, name, item) => ({ s: Object.assign(analyse(sound), { name, it: item, size: 1 }), item }); prepSong.fake = true; } })()`);
            for (const f of params.files.slice(1)) await page.run(`lyraBridge.lyricsImport(${JSON.stringify({ text: fs.readFileSync(f, 'utf8'), name: path.basename(f) })})`);
            page.doc.documentElement.dataset.ready = '1';
          }, 20);
          return {};
        default: return {};
      }
    };
    return { cdp, proc: { pid: 0, exitCode: 0 }, close: async () => { cdp.closed = true; cdp.emit('closed'); } };
  };
  return { launch, page: () => page };
}
function assert(ok, what) { if (!ok) throw new Error('unexpected: ' + what); }
