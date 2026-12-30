/**
 * Çetinkaya Pano Saha Takip - Service Worker
 * Strateji:
 *  - Google Apps Script API istekleri (google.com / googleusercontent.com) ve GET dışı istekler:
 *    Service Worker hiç müdahale etmez (doğrudan tarayıcı ağına gider, CORS/302 çakışması yaşanmaz).
 *  - Uygulama arayüz dosyaları: Network-First (önce ağ, çevrimdışıysa önbellek)
 */

const CACHE_NAME = 'cp-saha-v2';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

// Kurulum: Temel arayüz dosyalarını önbelleğe al
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(CORE_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// Aktifleştirme: Eski sürüme ait önbellekleri temizle ve istemcileri devral
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// Ağ isteklerini yakala
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = req.url || '';

  // Google Apps Script API isteklerine ve GET dışındaki isteklerine hiç müdahale etme
  if (
    req.method !== 'GET' ||
    url.includes('google.com') ||
    url.includes('googleusercontent.com')
  ) {
    return;
  }

  // Uygulama dosyaları için Network-First stratejisi
  event.respondWith(
    fetch(req)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(req, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(req).then((cachedResponse) => {
          return cachedResponse || caches.match('./index.html');
        });
      })
  );
});
