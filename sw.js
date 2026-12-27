/* ============================================================================
   فلوسي — Service Worker
   استراتيجية: cache-first لكل ملفات التطبيق + fallback للصفحة الرئيسية.
   أي ملف جديد لازم يتضاف في PRECACHE، وأي تعديل لازم يرفع CACHE_VERSION.
   ========================================================================== */

const CACHE_VERSION = 'floosy-v1.0.0';
const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './app.css',
  './js/accounts.js',
  './js/add.js',
  './js/app.js',
  './js/budget.js',
  './js/charts.js',
  './js/content.js',
  './js/debts.js',
  './js/dom.js',
  './js/goals.js',
  './js/history.js',
  './js/home.js',
  './js/learn.js',
  './js/onboarding.js',
  './js/parts.js',
  './js/reports.js',
  './js/roadmap-data.js',
  './js/roadmap.js',
  './js/router.js',
  './js/seed.js',
  './js/settings.js',
  './js/store.js',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE).catch(() => null))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => hit);
    })
  );
});
