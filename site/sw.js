// Makes the site open without a connection. Pages and code come from the network first, so a new version shows on the next visit
// with nothing to bump here. Pictures and fonts come from the cache first and refresh quietly behind.
const BOX = 'goleor', SHELL = ['./', 'app.css', 'fonts.css', 'config.js', 'store.js', 'sync.js', 'platform.js', 'count.js', 'cards.js', 'mega.js', 'intro.js', 'habits.js', 'shop.js', 'pay.js', 'invite.js', 'alive.js', 'app.js', 'manifest.webmanifest', 'privacy.html', 'icons/icon-192.png'];
const slow = (u) => /\/(art|fonts|icons|logo)\//.test(new URL(u).pathname);
const pull = async (req) => { const r = await fetch(req, { cache: 'no-cache' }); if (r.ok && r.type === 'basic' && !r.redirected) (await caches.open(BOX)).put(req, r.clone()).catch(() => {}); return r; };
self.addEventListener('install', (e) => e.waitUntil(caches.open(BOX).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('message', (e) => { if (e.data && Array.isArray(e.data.keep)) e.waitUntil(caches.open(BOX).then((c) => Promise.all(e.data.keep.filter(slow).map(async (u) => { if (!await c.match(u)) await c.add(u).catch(() => {}); })))); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const hit = await caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' });
    if (hit && slow(u)) { e.waitUntil(pull(e.request).catch(() => {})); return hit; }
    const net = pull(e.request.mode === 'navigate' ? new Request(e.request.url) : e.request); if (!hit) return net;
    return Promise.race([net.catch(() => hit), new Promise((r) => setTimeout(r, 3000, hit))]).then((r) => (r.status >= 500 ? hit : r));
  })());
});
