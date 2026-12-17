const CACHE_NAME = "modudraft-pwa-v59-kitchen-l-corner-v1";
const CACHE_OPTIONS = { cacheName: CACHE_NAME };
const APP_ASSETS = [
  "./",
  "./index.html",
  "./modudraft_fixed.html",
  "./system-cabinet-prototype/",
  "./system-cabinet-prototype/index.html",
  "./system-cabinet-prototype/styles.css",
  "./system-cabinet-prototype/mobile.css",
  "./system-cabinet-prototype/app.js",
  "./system-cabinet-prototype/mobile.js",
  "./tools/vendor/three-r128.min.js",
  "./shared/modudraft-core.js",
  "./shared/drafting-dimensions.js",
  "./shared/product-suite.js",
  "./shared/mobile-workbench.js",
  "./shared/design-system.css",
  "./shared/product-suite.css",
  "./shared/help-system.js",
  "./shared/help-system.css",
  "./shared/render-workflow.js",
  "./shared/render-workflow.css",
  "./shared/kitchen-assist.js",
  "./shared/kitchen-assist.css",
  "./shared/kitchen-mobile.js",
  "./shared/kitchen-mobile.css",
  "./shared/estimate.js",
  "./shared/estimate.css",
  "./shared/kitchen-workflow.js",
  "./shared/kitchen-workflow.css",
  "./shared/modudraft-ui-v2.css",
  "./assets/kitchen-workbench.png",
  "./assets/system-workbench.png",
  "./manifest.webmanifest",
  "./icons/modudraft-logo-refined.png",
  "./icons/modudraft-192-refined.png",
  "./icons/modudraft-512-refined.png",
  "./icons/mobile-access-qr.png",
  "./icons/tutorial-mobile.png",
  "./icons/tutorial-elevation.png",
  "./icons/tutorial-3d.png"
];
const APP_ASSET_URLS = new Set(APP_ASSETS.map((asset) => new URL(asset, self.registration.scope).href));

function matchPrecachedAsset(request) {
  const url = new URL(request.url);
  url.search = "";
  if (APP_ASSET_URLS.has(url.href)) return caches.match(url.href, CACHE_OPTIONS);
}

function cacheResponse(event, response) {
  if (response.status !== 200 || response.type === "opaque") return response;
  const copy = response.clone();
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)));
  return response;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_ASSETS.map((asset) => new Request(asset, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((response) => cacheResponse(event, response))
        .catch(async () => (
          await caches.match(event.request, CACHE_OPTIONS)
          || await matchPrecachedAsset(event.request)
          || await caches.match("./index.html", CACHE_OPTIONS)
          || await caches.match("./modudraft_fixed.html", CACHE_OPTIONS)
        ))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request, CACHE_OPTIONS).then((cached) => {
      if (cached) return cached;

      return fetch(event.request)
        .then((response) => cacheResponse(event, response))
        .catch(async () => (
          await matchPrecachedAsset(event.request) || new Response("", { status: 503, statusText: "Offline" })
        ));
    })
  );
});
