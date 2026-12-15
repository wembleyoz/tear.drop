// Teardrop's service worker. It keeps nothing of what people write: conversations, tears and
// account pages always come from the network. It stores only what is the same for everyone:
// - an offline page, shown when a page cannot be reached at all,
// - the deck page (/talia), so the cards can be looked through without a network,
// - the site's own build files (/_next/static), which never change once published.

// v2 (2026-12-15): the new drop icon, so the offline page stops showing the old one.
const OFFLINE_CACHE = "teardrop-offline-v2";
const DECK_CACHE = "teardrop-deck-v1";
const STATIC_CACHE = "teardrop-static-v1";
const OFFLINE = "/offline.html";
const DECK = "/talia";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(OFFLINE_CACHE).then((cache) => cache.addAll([OFFLINE, "/icons/icon-192.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  const keep = [OFFLINE_CACHE, DECK_CACHE, STATIC_CACHE];
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => !keep.includes(key)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Build files have their content hash in the name: once stored, always right.
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
    return;
  }

  if (request.mode !== "navigate") return; // everything else goes straight to the network

  // The deck: fresh when online, the last copy when not.
  if (url.pathname === DECK) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(DECK_CACHE).then((cache) => cache.put(DECK, copy));
          }
          return response;
        })
        .catch(() => caches.match(DECK).then((hit) => hit || caches.match(OFFLINE))),
    );
    return;
  }

  event.respondWith(fetch(request).catch(() => caches.match(OFFLINE)));
});
