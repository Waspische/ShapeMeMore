const CACHE_NAME = "shapememore-v14";
const APP_SHELL = [
  "./",
  "./index.html",
  "./style.css?v=14",
  "./manifest.json",
  "./icon.svg",
  "./src/app.js?v=14",
  "./src/catalog.js",
  "./src/engine.js",
  "./src/spotify-player.js",
  "./src/studio-audio.js",
  "./src/studio-fx.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Network-first pour same-origin : toujours la dernière version en ligne, cache en secours hors-ligne
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
  }
});
