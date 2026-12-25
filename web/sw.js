// Lets the app open without internet. It keeps the app's own files only, never API requests:
// their addresses hold the WAQI token, and old conditions must not look new.
const CACHE = "lapcast-files-v1";
const NETWORK_TIMEOUT_MS = 4_000;
const STALLED_MS = 15_000;

const APP_FILES = [
  "./",
  "./calendar.html",
  "./fonts/barlow-condensed-700.woff2",
  "./fonts/barlow-condensed-800.woff2",
  "./fonts/barlow-condensed-OFL.txt",
  "./fonts/ibm-plex-sans-400.woff2",
  "./fonts/ibm-plex-sans-500.woff2",
  "./fonts/ibm-plex-sans-600.woff2",
  "./fonts/ibm-plex-sans-700.woff2",
  "./fonts/ibm-plex-sans-OFL.txt",
  "./icons/app-192.png",
  "./icons/app-512.png",
  "./icons/app.svg",
  "./manifest.webmanifest",
  "./settings.html",
  "./src/accuracy-view.js",
  "./src/app.css",
  "./src/calendar-page.js",
  "./src/calendar-view.js",
  "./src/core/accuracy.js",
  "./src/core/air.js",
  "./src/core/calendar-hours.js",
  "./src/core/checked-snapshot.js",
  "./src/core/hour-list.js",
  "./src/core/hours.js",
  "./src/core/limits.js",
  "./src/core/missing.js",
  "./src/core/now.js",
  "./src/core/parse.js",
  "./src/core/run-factors.js",
  "./src/core/settings.js",
  "./src/core/snapshot.js",
  "./src/core/station.js",
  "./src/core/status.js",
  "./src/core/time.js",
  "./src/core/verdict.js",
  "./src/core/windows.js",
  "./src/dom.js",
  "./src/format.js",
  "./src/icons.js",
  "./src/location.js",
  "./src/nav.js",
  "./src/network.js",
  "./src/now-page.js",
  "./src/now-view.js",
  "./src/offline.js",
  "./src/refresh.js",
  "./src/refresher.js",
  "./src/settings-form.js",
  "./src/settings-page.js",
  "./src/storage.js",
  "./src/tokens.css",
  "./src/widget-preview-page.js",
  "./src/widget-samples.js",
  "./src/widget.js",
  "./src/words.js",
  "./widget-preview.html",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(APP_FILES.map((file) => new Request(file, { cache: "no-cache" }))),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))),
      )
      .then(() => self.clients.claim()),
  );
});

let stalledUntil = 0;

// The network goes first, so a new version is never hidden by an old copy. After one timeout the
// saved copies go first for a while: files load in layers, and each layer would wait again.
async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  if (Date.now() < stalledUntil) {
    const saved = await cache.match(request, { ignoreSearch: true });
    if (saved) return saved;
  }
  try {
    const response = await fetch(request, { signal: AbortSignal.timeout(NETWORK_TIMEOUT_MS) });
    if (!response.ok) throw new Error("Unusable response");
    await cache.put(request, response.clone());
    return response;
  } catch (error) {
    if (error.name === "TimeoutError") stalledUntil = Date.now() + STALLED_MS;
    const saved = await cache.match(request, { ignoreSearch: true });
    return saved ?? fetch(request);
  }
}

self.addEventListener("fetch", (event) => {
  const { method, url } = event.request;
  const isOwnFile = new URL(url).origin === self.location.origin;
  if (method === "GET" && isOwnFile) event.respondWith(networkFirst(event.request));
});
