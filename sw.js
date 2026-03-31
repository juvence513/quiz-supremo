// Quiz Supremo v4 — Service Worker
const CACHE_NAME = 'quiz-supremo-v4.0.0';

const CORE_ASSETS = [
  './index.html',
  './manifest.json',
  './assets/css/style.css',
  './assets/js/main.js',
  './assets/data/data.json',
  './assets/images/icons/icon-72.png',
  './assets/images/icons/icon-96.png',
  './assets/images/icons/icon-128.png',
  './assets/images/icons/icon-144.png',
  './assets/images/icons/icon-152.png',
  './assets/images/icons/icon-192.png',
  './assets/images/icons/icon-384.png',
  './assets/images/icons/icon-512.png',
  'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800;900&family=Inter:wght@300;400;500;600&display=swap',
];

const MEDIA_ASSETS = [
  './assets/audio/menu.wav',
  './assets/audio/game.mp3',
  './assets/audio/winAns.wav',
  './assets/audio/loseAns.wav',
  './assets/audio/levelPas.wav',
  './assets/audio/loseGame.mp3',
  './assets/audio/excelent.wav',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(c => c.addAll(CORE_ASSETS).then(() => c.addAll(MEDIA_ASSETS).catch(()=>{})))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET') return;
  if (url.protocol === 'chrome-extension:') return;

  // data.json — network first (always fresh questions)
  if (url.pathname.endsWith('data.json')) {
    e.respondWith(
      fetch(request)
        .then(res => { const c=res.clone(); caches.open(CACHE_NAME).then(cache=>cache.put(request,c)); return res; })
        .catch(() => caches.match(request))
    );
    return;
  }

  e.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(res => {
        if (!res || res.status !== 200 || res.type === 'opaque') return res;
        const c = res.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, c));
        return res;
      }).catch(() => {
        if (request.destination === 'document') return caches.match('./index.html');
      });
    })
  );
});
