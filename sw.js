const CACHE_NAME = "bioatlas-shell-v19";
const RUNTIME_NAME = "bioatlas-runtime-v19";
const RUNTIME_MAX = 60;
const CORE = [
  "./",
  "./index.html",
  "./anatomy.html",
  "./skeleton.html",
  "./atlas.html",
  "./skin-histology.html",
  "./manifest.webmanifest",
  "./assets/css/style.css?v=10",
  "./assets/css/ux.css",
  "./assets/css/home.css?v=1",
  "./assets/css/atlas.css?v=1",
  "./assets/css/bio-enhance.css",
  "./assets/js/app-v2.js",
  "./assets/js/ux.js",
  "./assets/js/atlas-pro.js",
  "./assets/js/atlas-enhance.js",
  "./assets/js/atlas-organs-boot.js",
  "./assets/js/bio-data.js",
  "./assets/js/bio-data2.js",
  "./assets/js/bio-organs.js",
  "./assets/js/bio-enhance.js",
  "./assets/js/skeleton.js",
  "./assets/icons/icon.svg"
];
const RUNTIME_HOSTS = ["cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com", "raw.githubusercontent.com", "cdnjs.cloudflare.com"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.all(CORE.map(url => cache.add(new Request(url, { cache: "reload" })).catch(() => null))))
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME && key !== RUNTIME_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", event => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

function save(cacheName, request, response) {
  if (!response || (!response.ok && response.type !== "opaque")) return;
  if (response.status === 206) return;
  const copy = response.clone();
  caches.open(cacheName).then(async cache => {
    await cache.put(request, copy);
    if (cacheName === RUNTIME_NAME) {
      const keys = await cache.keys();
      if (keys.length > RUNTIME_MAX) {
        for (const key of keys.slice(0, keys.length - RUNTIME_MAX)) await cache.delete(key);
      }
    }
  }).catch(() => {});
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  // Pages: network first, so updates show up; cache is the offline fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request.url, { cache: "no-cache" })
        .then(response => { save(CACHE_NAME, request, response); return response; })
        .catch(() => caches.match(request, { ignoreSearch: true })
          .then(cached => cached || caches.match("./index.html", { ignoreSearch: true })))
    );
    return;
  }

  // CDN (three.js, fonts, 3D models): cache first, then network; store for offline use
  if (RUNTIME_HOSTS.includes(url.hostname)) {
    if (request.headers.has("range")) return;
    event.respondWith(
      caches.open(RUNTIME_NAME).then(cache => cache.match(request).then(cached => {
        const fresh = fetch(request).then(response => { save(RUNTIME_NAME, request, response); return response; }).catch(() => cached);
        return cached || fresh;
      }))
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Same-origin files: cache first
  event.respondWith(
    caches.match(request, { ignoreSearch: true })
      .then(cached => cached || fetch(request).then(response => { save(CACHE_NAME, request, response); return response; }))
  );
});
