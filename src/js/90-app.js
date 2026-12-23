// ---------- Lyra as an app (docs/INSTALL.md): opened from its site, the player can be installed from Chrome or Edge, with its own icon and
// window. lyra.webmanifest says what the app is, sw.js keeps a copy of the page for when there is no network. The page asks for the two itself,
// so the downloaded file (file://), the wallpaper, a frame in another page and the renders never look for them; on this computer's own
// addresses (the MCP server, OBS) they stay off too, unless the address has ?app (to try it: node tools/try-app.mjs) ----------
const appWin = !!window.matchMedia && matchMedia('(display-mode: standalone)').matches; // opened from its icon, in its own window
const APP = !WE && !shot && window.top === window && (location.protocol === 'https:' || (/^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(location.origin) && (appWin || q.has('app'))));
let queueBack = Promise.resolve(); // the list kept from last time, once it is back (99-start.js)
function appHead(tag, o) { const e = document.createElement(tag); Object.assign(e, o); document.head.appendChild(e); return e; }
function appStart() {
  if (!APP) return;
  appHead('link', { rel: 'icon', type: 'image/svg+xml', href: 'brand/star-lyre/icon-dark-small.svg' });
  appHead('link', { rel: 'manifest', href: 'lyra.webmanifest' });
  if (navigator.serviceWorker) navigator.serviceWorker.register('sw.js', { scope: 'lyra.html' }).catch(() => {}); // (refused, or a copy of the site without it: the page works as before)
  // the window's title bar in the colour of the view's paper: --bg changes with the look and the theme (render, 53-effects-render-keys.js)
  const bar = appHead('meta', { name: 'theme-color', content: T ? T.bg : themes.dark.bg });
  if (window.MutationObserver) new MutationObserver(() => { const c = document.documentElement.style.getPropertyValue('--bg'); if (c && c !== bar.content) bar.content = c; }).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
  if (appWin) document.title = 'Lyra'; // (the window's title: the name alone)
  if (window.launchQueue) launchQueue.setConsumer(p => { if (p.files && p.files.length) appTake(p.files); }); // songs opened with Lyra from the system's files
}
async function appTake(handles) { // -> the end of the list, the first one playing; a song already in the list is played there, not added again
  await queueBack;
  const es = (await Promise.all([...handles].map(async handle => { try { return { file: await handle.getFile(), handle }; } catch (e) { return null; } }))).filter(e => e && isAudio(e.file)); // (not allowed, or gone)
  if (!es.length) { note(() => [tr('d_fail'), tr('d_fail_s')]); return; }
  const row = e => PL.items.find(it => it.name === e.file.name && it.size === e.file.size);
  for (const e of es) { const it = row(e); if (it) Object.assign(it, e); else plAdd([e], false); }
  if (!xp && !xRun) await plPlay(row(es[0]).id); // (while a video is being made they only wait in the list)
}
