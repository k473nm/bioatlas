const CACHE_NAME = "bioatlas-shell-v16";
const CORE = [
  "./",
  "./index.html",
  "./anatomy.html",
  "./skeleton.html",
  "./atlas.html",
  "./manifest.webmanifest",
  "./assets/css/style.css?v=10",
  "./assets/css/ux.css",
  "./assets/css/home.css?v=1",
  "./assets/css/atlas.css?v=1",
  "./assets/js/app.js",
  "./assets/js/ux.js",
  "./assets/js/atlas-pro.js",
  "./assets/js/skeleton.js",
  "./assets/icons/icon.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE.map(url => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function save(request, response) {
  if (response.ok) {
    const copy = response.clone();
    caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
  }
  return response;
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  // Pages: network first, so updates show up; cache is the offline fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request.url, { cache: "no-cache" })
        .then(response => save(request, response))
        .catch(() => caches.match(request, { ignoreSearch: true })
          .then(cached => cached || caches.match("./index.html")))
    );
    return;
  }

  // Other files: cache first
  event.respondWith(
    caches.match(request, { ignoreSearch: true })
      .then(cached => cached || fetch(request).then(response => save(request, response)))
  );
});
