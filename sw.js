/* 오프라인에서도 열리게 한다. index.html은 새 버전을 먼저 받고, 4초 안에 받지 못하면 저장해 둔 것을 연다 */
const PAGE = 'campus-page-1', FIXED = 'campus-fixed-1';
const FILES = ['myoeun-core.woff2', 'myoeun-rest.woff2', 'manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(Promise.all([caches.open(PAGE).then(c => c.add(new Request('./', { cache: 'no-cache' }))), caches.open(FIXED).then(c => c.addAll(FILES))])); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('campus-') && x !== PAGE && x !== FIXED).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), dir = new URL('./', location).pathname;
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(dir)) return;
  if (e.request.mode === 'navigate') {
    const net = fetch('./', { cache: 'no-cache' }).then(r => { if (!r.ok) throw r; const c = r.clone(); e.waitUntil(caches.open(PAGE).then(x => x.put('./', c))); return r; });
    const kept = () => caches.match('./', { cacheName: PAGE });
    e.waitUntil(net.catch(() => {}));
    e.respondWith(Promise.race([net, new Promise((_, no) => setTimeout(no, 4000))]).catch(async () => await kept() || net));
  } else if (FILES.includes(u.pathname.slice(dir.length))) {
    e.respondWith(caches.match(e.request, { cacheName: FIXED, ignoreVary: true }).then(m => m || fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(FIXED).then(x => x.put(e.request, c))); } return r; })));
  }
});
