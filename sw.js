// Lyra without a network: the service worker of the player page (src/js/90-app.js registers it, for lyra.html alone; the project page,
// the effects preview and the guides never go through it). The player is one file, so one copy of it is all there is to keep.
//   online:  the page comes from the site, as without this file, and the copy is renewed with it: a new version shows at the next opening
//   offline, or the site answers with an error, or not within WAIT: the copy, whatever the address asks for after the ?
// There is no version number to raise. To take this away again, ship a sw.js that only unregisters itself (docs/INSTALL.md).
const PAGE = new URL('lyra.html', self.location).href, KEEP = 'lyra-player', WAIT = 3000;
const whole = r => r.status === 200 && /text\/html/i.test(r.headers.get('content-type') || ''); // (the player itself, not an error page or a redirect)

self.addEventListener('install', e => {
  self.skipWaiting(); // (nothing here depends on the worker before it)
  e.waitUntil(caches.open(KEEP).then(async c => { const r = await fetch(PAGE, { cache: 'no-cache' }); if (!whole(r)) throw new Error('lyra.html: HTTP ' + r.status); await c.put(PAGE, r); }));
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.mode !== 'navigate' || e.request.method !== 'GET' || u.origin + u.pathname !== PAGE) return; // (everything else: the browser's own way)
  const live = fetch(e.request), kept = caches.open(KEEP);
  e.waitUntil(live.then(async r => { if (!whole(r)) return; const c = r.clone(); await (await kept).put(PAGE, c); }).catch(() => {})); // (cloned before the page reads it; cut off half-way: the old copy stays)
  e.respondWith((async () => {
    const copy = await kept.then(c => c.match(PAGE, { ignoreVary: true })).catch(() => undefined); if (!copy) return live;
    const r = await Promise.race([live.catch(() => null), new Promise(done => setTimeout(done, WAIT, null))]);
    return r && r.status < 400 ? r : copy; // (a redirect passes through: its status reads 0)
  })());
});
