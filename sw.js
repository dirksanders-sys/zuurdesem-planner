const CACHE_NAME = 'zuurdesem-planner-v3';
const ASSETS = [
  '/zuurdesem-planner/',
  '/zuurdesem-planner/index.html',
  '/zuurdesem-planner/manifest.json',
  '/zuurdesem-planner/css/style.css',
  '/zuurdesem-planner/js/app.js',
  '/zuurdesem-planner/js/calculator.js',
  '/zuurdesem-planner/js/scheduler.js',
  '/zuurdesem-planner/js/notifications.js',
  '/zuurdesem-planner/data/presets.json',
  '/zuurdesem-planner/assets/icons/icon-192.png',
  '/zuurdesem-planner/assets/icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
