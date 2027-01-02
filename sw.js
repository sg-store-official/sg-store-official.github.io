/* SG STORE service worker: makes the shop installable and keeps the last copy
   of the pages and icons so it opens even on a bad connection.
   + Web push: بيستقبل إشعارات المتجر من الووركر ويفتح الموقع لما حد يدوس عليها. */
const CACHE = 'sg-store-v74';
const BUILD = '2026-12-29.1';
const SHELL = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png',
  '/assets/art/pubg.webp', '/assets/art/freefire.webp', '/assets/art/fifa.webp',
  '/assets/art/pes.webp', '/assets/art/growth.webp', '/assets/art/popularity.webp', '/assets/reviews.js', '/assets/support.js', '/reviews.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'sg-skip-waiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // النسخة القديمة في /classic/ مالهاش علاقة بالسيرفس ووركر بتاع الموقع الجديد
  if (url.pathname.indexOf('/classic/') === 0) return;
  // Always ask the network for a fresh copy: cache: 'no-store' skips the browser's
  // HTTP cache too, so a page that was cached before a release can never win.
  event.respondWith(
    fetch(req, { cache: 'no-store' })
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('/')))
  );
});

// ===== Web push: الإشعارات اللي بتيجي من الووركر =====
self.addEventListener('push', function (event) {
  var d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) {
    try { d = { body: event.data ? event.data.text() : '' }; } catch (e2) { d = {}; }
  }
  var title = d.title || 'SG STORE';
  var opts = {
    body: d.body || '',
    dir: 'rtl',
    lang: 'ar',
    icon: d.icon || 'https://sg-store-official.github.io/icons/apple-touch-icon-180.png',
    badge: d.icon || 'https://sg-store-official.github.io/icons/apple-touch-icon-180.png',
    tag: d.tag || 'sg-store',
    renotify: true,
    data: { url: d.url || 'https://sg-store-official.github.io/' }
  };
  event.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || 'https://sg-store-official.github.io/';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      try { if (list[i].url === url || list[i].url.indexOf(url) === 0) return list[i].focus(); } catch (e) {}
    }
    if (self.clients.openWindow) return self.clients.openWindow(url);
  }));
});
