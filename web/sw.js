// Whatsit service worker: makes the installed app open and work fully offline.
// Bump CACHE_VERSION whenever you want installed copies to drop old files immediately.
const CACHE_VERSION = "whatsit-v1";

const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./dsa.js",
  "./app.js",
  "./manifest.webmanifest",
  "./assets/whatsit-logo.png",
  "./assets/whatsit-wave.png",
  "./assets/whatsit-think.png",
  "./assets/whatsit-wink.png",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable-512.png",
  "./assets/apple-touch-icon.png",
  "./assets/fonts/TheWildeast.ttf",
  "./assets/fonts/JMHTypewriter-Thin.ttf",
  "./assets/fonts/JMHTypewriter-Regular.ttf",
  "./assets/fonts/JMHTypewriter-Bold.ttf"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Stale-while-revalidate: answer instantly from cache (works offline),
// then refresh the cache in the background so updates arrive on the next launch.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE_VERSION).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(network);
        return cached;
      }
      const fresh = await network;
      if (fresh) return fresh;
      if (req.mode === "navigate") return cache.match("./index.html");
      return Response.error();
    })
  );
});
