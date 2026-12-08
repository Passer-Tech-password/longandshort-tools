/* eslint-disable no-undef */
/**
 * LONG & SHORT TOOL service worker.
 *
 * Scope of caching is deliberately narrow and honest:
 *  - Static build assets (Next.js hashed chunks, icons, fonts) are cached so the
 *    app shell can load quickly and survive a flaky connection.
 *  - Live data is NEVER cached. Market quotes, candles, AI analysis, auth and
 *    payment requests always go to the network so the UI can never present a
 *    stale price as if it were live.
 *
 * If the network is unavailable for a navigation request, the offline page is
 * served with a clear "no connection" state rather than fabricated content.
 */

const CACHE_VERSION = 'lst-v1';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const OFFLINE_URL = '/offline.html';

/** Requests that must always hit the network (never cached, never served offline). */
const NETWORK_ONLY_PREFIXES = [
  '/api/',
  'https://firestore.googleapis.com',
  'https://identitytoolkit.googleapis.com',
  'https://securetoken.googleapis.com',
];

const PRECACHE_ASSETS = [
  OFFLINE_URL,
  '/icons/icon.svg',
  '/icons/icon-maskable.svg',
  '/branding/logo.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      await cache.addAll(PRECACHE_ASSETS);
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => !key.startsWith(CACHE_VERSION)).map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

function isNetworkOnly(url) {
  return NETWORK_ONLY_PREFIXES.some((prefix) => url.href.startsWith(prefix));
}

function isStaticAsset(url, request) {
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.startsWith('/_next/static/')) return true;
  return ['style', 'script', 'font', 'image'].includes(request.destination);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (isNetworkOnly(url)) {
    // Straight to the network — no cache read, no cache write.
    event.respondWith(fetch(request));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          return await fetch(request);
        } catch {
          const cache = await caches.open(STATIC_CACHE);
          const offline = await cache.match(OFFLINE_URL);
          return (
            offline ||
            new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } })
          );
        }
      })()
    );
    return;
  }

  if (isStaticAsset(url, request)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(STATIC_CACHE);
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok) cache.put(request, response.clone());
          return response;
        } catch {
          return cached || Response.error();
        }
      })()
    );
  }
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
