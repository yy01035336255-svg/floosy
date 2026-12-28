/* ============================================================================
   فلوسي — Service Worker
   الاستراتيجية:
   - صفحات التنقّل: الشبكة أولًا (عشان أي تحديث يوصل فورًا) وكاش لما مفيش نت.
   - ملفات الكود (js/css/html/json): الشبكة أولًا مع كاش احتياطي.
   - الصور والأيقونات: الكاش أولًا (نادرًا ما بتتغيّر).
   أي تعديل في ملف لازم يرفع CACHE_VERSION عشان الكاش القديم يتمسح.
   ========================================================================== */

const CACHE_VERSION = 'floosy-v1.5.0';
const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './base.css',
  './layout.css',
  './screens.css',
  './details.css',
  './accounts.js',
  './add.js',
  './app.js',
  './budget.js',
  './charts.js',
  './content.js',
  './debts.js',
  './dom.js',
  './goals.js',
  './history.js',
  './home.js',
  './learn.js',
  './onboarding.js',
  './parts.js',
  './reports.js',
  './roadmap-data.js',
  './roadmap.js',
  './router.js',
  './seed.js',
  './settings.js',
  './store.js',
  './recurring.js',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' }))).catch(() => null))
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

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || './#/add?kind=expense';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) return c.focus();
      }
      return self.clients.openWindow(target);
    })
  );
});

const CODE_EXT = /\.(?:js|css|html|json|webmanifest)$/;

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // التنقّل: شبكة أولًا، ولو مفيش نت نرجّع الصفحة من الكاش
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    );
    return;
  }

  // الصور: كاش أولًا
  if (req.destination === 'image') {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => hit))
    );
    return;
  }

  // الكود: شبكة أولًا (تحديث فوري) مع كاش احتياطي للأوفلاين
  if (CODE_EXT.test(url.pathname)) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).catch(() => hit))
  );
});
