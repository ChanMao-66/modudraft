const CACHE_NAME = "modudraft-pwa-v66-workshop-2-cover";
const CACHE_OPTIONS = { cacheName: CACHE_NAME };
// 首頁、圖鑑、動作展示及離線版材質必須來自同一版本。
const APP_ASSETS = [
  "./shared/brand.js",
  "./shared/kitchen-practice.js",
  "./shared/k3/controls.js",
  "./shared/k3/modudraft-core.js",
  "./shared/k3/product-suite.js",
  "./shared/k3/render-workflow.js",
  "./shared/k4/codec.js",
  "./shared/k4/fflate.js",
  "./shared/k4/qrcode.js",
  "./shared/k4/share.js",

  "./projects.html",
  "./motion.html",
  "./shared/k4/hub.css",
  "./shared/k4/hub.js",
  "./shared/k4/resources.js",
  "./shared/k4/swatch0.js",
  "./shared/k4/swatch1.js",
  "./shared/k4/swatch2.js",
  "./shared/k4/swatch3.js",
  "./shared/k4/swatch4.js",
  "./assets/k4/00.jpg",
  "./assets/k4/01.jpg",
  "./assets/k4/02.jpg",
  "./assets/k4/03.jpg",
  "./assets/k4/10.jpg",
  "./assets/k4/11.jpg",
  "./assets/k4/12.jpg",
  "./assets/k4/13.jpg",
  "./assets/k4/20.jpg",
  "./assets/k4/21.jpg",
  "./assets/k4/22.jpg",
  "./assets/k4/23.jpg",
  "./assets/k4/30.jpg",
  "./assets/k4/31.jpg",
  "./assets/k4/32.jpg",
  "./assets/k4/33.jpg",
  "./assets/k4/40.jpg",
  "./assets/k4/41.jpg",
  "./assets/k4/42.jpg",
  "./assets/k4/43.jpg",
  "./assets/k4/50.jpg",
  "./assets/k4/51.jpg",
  "./assets/k4/52.jpg",
  "./assets/k4/53.jpg",
  "./assets/k4/64.jpg",
  "./assets/k4/65.jpg",
  "./assets/k4/66.jpg",
  "./assets/k4/67.jpg",
  "./assets/k4/closet.svg",
  "./shared/kitchen-diagram.js",
  "./assets/k4/move.jpg",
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
  "./tools/vendor/lucide-0.468.0.min.js",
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
  "./shared/studio.css",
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
          .filter((key) => key.startsWith("modudraft-pwa-") && key !== CACHE_NAME)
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
      // 檔名的版本參數用於瀏覽器快取，安裝時已抓取同一版的無參數資產。
      const url = new URL(event.request.url);
      if (url.search === "?v=k3-v66" || url.search === "?v=k4-20261218" || (url.origin===self.location.origin && /\/(mobile-workbench|kitchen-mobile|mobile|app|render-workflow)\.(js|css)$/.test(url.pathname))) {
        const hit = matchPrecachedAsset(event.request);
        if (hit) return hit.then(response => response || fetch(event.request));
      }

      return fetch(event.request)
        .then((response) => cacheResponse(event, response))
        .catch(async () => (
          await matchPrecachedAsset(event.request) || new Response("", { status: 503, statusText: "Offline" })
        ));
    })
  );
});
