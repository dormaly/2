// Only cache the static study app. User work is stored in the browser separately.
const prefix = 'sdm-study:' + self.registration.scope + ':';
const release = prefix + '1';
const assets = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const base = new URL(self.registration.scope);
const urls = assets.map(file => new URL(file, base).href);
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(release);
  await Promise.all(urls.map(async url => {
    const res = await fetch(url, {cache:'reload'});
    if (!res.ok || res.redirected) throw Error('Could not cache study files');
    await cache.put(url, res);
  }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && key !== release) await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  u.search = '';u.hash = '';
  const key = u.href === base.href ? urls[0] : u.href;
  if (!urls.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(release);
    try {
      const response = await fetch(req);
      if (response.ok && !response.redirected) await cache.put(key, response.clone()).catch(()=>{});
      return response;
    } catch (error) {
      const cached = await cache.match(key);
      if (cached) return cached;
      throw error;
    }
  })());
});
