const CACHE = 'solitaire-v4';
const FACES = ['J', 'Q', 'K'].flatMap(rank => ['clubs', 'diamonds', 'hearts', 'spades'].map(suit => `./${rank}_${suit}.webp`));
const CARDS = ['back', ...[...'A234567890JQK'].flatMap(rank => [...'SHDC'].map(suit => rank + suit))].map(name => `./cards/${name}.png`);
const ASSETS = ['./', './icon.png', './manifest.json', ...FACES, ...CARDS];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('solitaire-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function newest(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request, request.mode === 'navigate' ? {} : { cache: 'no-cache' });
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const saved = await cache.match(request, { ignoreSearch: true });
    if (saved) return saved;
    throw error;
  }
}

async function savedFirst(request) {
  const cache = await caches.open(CACHE);
  return await cache.match(request, { ignoreSearch: true }) || newest(request);
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'GET' && url.origin === location.origin) e.respondWith(/\.webp$|\/cards\//.test(url.pathname) ? savedFirst(e.request) : newest(e.request));
});
