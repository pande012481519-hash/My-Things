const CACHE_NAME = "my-things-shell-v3";
const APP_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./fonts/dm-sans-latin.woff2",
  "./fonts/dm-sans-latin-ext.woff2",
  "./fonts/manrope-latin.woff2",
  "./fonts/manrope-latin-ext.woff2"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const requests = APP_ASSETS.map((asset) =>
      new Request(new URL(asset, self.registration.scope), { cache: "reload" })
    );
    await cache.addAll(requests);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames
      .filter((name) => name.startsWith("my-things-shell-") && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request, { cache: "no-cache" });
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request)
      || await cache.match(new URL("./", self.registration.scope).href)
      || await cache.match(new URL("./index.html", self.registration.scope).href);
    if (cached) return cached;
    return new Response("My Things has not been cached for offline use yet. Open it once while connected.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const requestUrl = new URL(request.url);
  const appScope = new URL(self.registration.scope);
  if (requestUrl.origin !== appScope.origin || !requestUrl.pathname.startsWith(appScope.pathname)) return;
  event.respondWith(networkFirst(request));
});
