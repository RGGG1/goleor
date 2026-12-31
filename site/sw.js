// Makes the site open without a connection. Pages and code come from the network first, so a new version shows on the next visit
// with nothing to bump here. Pictures and fonts come from the cache first and refresh quietly behind.
const BOX = 'goleor', SHELL = ['./', 'app.css', 'fonts.css', 'config.js', 'store.js', 'sync.js', 'platform.js', 'cards.js', 'mega.js', 'intro.js', 'habits.js', 'shop.js', 'pay.js', 'invite.js', 'alive.js', 'app.js', 'manifest.webmanifest', 'privacy.html', 'icons/tab.svg', 'icons/icon-192.png'];
const slow = (u) => /\/(art|fonts|icons|logo)\//.test(new URL(u).pathname);
const pull = async (req) => { const r = await fetch(req, { cache: 'no-cache' }); if (r.ok && r.type === 'basic' && !r.redirected) (await caches.open(BOX)).put(req, r.clone()).catch(() => {}); return r; };
// When the site gets a new address, GitHub sends every visit to the old one there. Plans live with the address they were made at, so a device that
// already has Goleor here keeps opening it here, and app.js explains how to bring them along (a script fetched from elsewhere comes back 'opaque', with no address on it). A device without a copy is simply sent on.
const away = (r) => (r.type === 'opaque' ? 'elsewhere' : r.redirected && r.url && new URL(r.url).origin !== location.origin ? r.url : '');
self.addEventListener('install', (e) => e.waitUntil(caches.open(BOX).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('message', (e) => { if (e.data && Array.isArray(e.data.keep)) e.waitUntil(caches.open(BOX).then((c) => Promise.all(e.data.keep.filter(slow).map(async (u) => { if (!await c.match(u)) await c.add(u).catch(() => {}); })))); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.search === '?moved') { e.respondWith(fetch(new Request(u.origin + u.pathname), { cache: 'no-store' }).then((r) => Response.json({ to: away(r) })).catch(() => Response.json({ to: '' }))); return; }
  e.respondWith((async () => {
    const hit = await caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' });
    if (hit && slow(u)) { e.waitUntil(pull(e.request).catch(() => {})); return hit; }
    const net = pull(e.request.mode === 'navigate' ? new Request(e.request.url) : e.request); if (!hit) return net.then((r) => (away(r) && e.request.mode === 'navigate' ? Response.redirect(r.url) : r));
    return Promise.race([net.catch(() => hit), new Promise((r) => setTimeout(r, 3000, hit))]).then((r) => (r.status >= 500 || away(r) ? hit : r));
  })());
});
