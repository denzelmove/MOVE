'use strict';

// Уникальное пространство имён: не затрагиваем кеши других сайтов на том же домене.
const CACHE_PREFIX = 'move-site-move-static-';
const CACHE_NAME = `${CACHE_PREFIX}v11`;
// Имена кешей, которые использовали предыдущие версии именно этого проекта.
const LEGACY_CACHE_NAMES = new Set([
  'move-static-v2',
  'move-static-v3',
  'move-static-v8',
  'move-static-v9',
  'move-static-v10'
]);
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './privacy.html',
  './favicon.svg',
  './earth-realistic.webp'
];
const STATIC_ASSETS = new Set([
  'styles.css',
  'app.js',
  'favicon.svg',
  'earth-realistic.webp'
]);

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          // Удаляем только предыдущие кеши этого проекта, не кеши всего домена.
          .filter(key => (key.startsWith(CACHE_PREFIX) || LEGACY_CACHE_NAMES.has(key)) && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  const scopeUrl = new URL(self.registration.scope);
  const indexUrl = new URL('index.html', scopeUrl).href;

  // Страницы: сначала сеть, при отсутствии соединения — сохранённая версия.
  if (request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname === scopeUrl.pathname) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch {
        return (await cache.match(request)) || (await cache.match(indexUrl)) || Response.error();
      }
    })());
    return;
  }

  // Статика: отдаём кеш сразу, обновление выполняем в фоне.
  if (STATIC_ASSETS.has(url.pathname.split('/').pop())) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      const update = fetch(request).then(async response => {
        if (response.ok && response.type === 'basic') {
          await cache.put(request, response.clone());
        }
        return response;
      });

      if (cached) {
        event.waitUntil(update.catch(() => undefined));
        return cached;
      }
      try {
        return await update;
      } catch {
        return Response.error();
      }
    })());
  }
});
