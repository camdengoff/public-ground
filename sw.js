/* Service worker: app shell is cached on install; map tiles are cached as you view them
   (and by "Save this area for offline"). Live data queries always go to the network. */
const SHELL = "pg-shell-v2";
const TILES = "pg-tiles";
const SHELL_FILES = [
  "./", "index.html", "styles.css", "app.js", "ok-rules.js", "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png",
  "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css",
  "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js",
  "https://unpkg.com/esri-leaflet@3.0.12/dist/esri-leaflet.js",
];
const MAX_TILES = 20000;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("pg-shell") && k !== SHELL).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const isTile = (u) => /\/tile\/\d+\/\d+\/\d+$/.test(u.pathname) || /tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/.test(u.href);

self.addEventListener("fetch", (e) => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (isTile(url)) {
    e.respondWith((async () => {
      const cache = await caches.open(TILES);
      const hit = await cache.match(req.url);
      if (hit) return hit;
      try {
        const res = await fetch(req.url, { mode: "cors" });
        if (res.ok) { cache.put(req.url, res.clone()); trim(cache); }
        return res;
      } catch (err) { return new Response("", { status: 504 }); }
    })());
    return;
  }
  if (url.pathname.includes("/api/")) return;
  if (url.origin === location.origin || SHELL_FILES.includes(req.url)) {
    // Network first for the app itself so updates show up; cache when offline.
    e.respondWith(fetch(req).then((res) => { if (res.ok) caches.open(SHELL).then((c) => c.put(req, res.clone())); return res; })
      .catch(() => caches.match(req).then((r) => r || caches.match("index.html"))));
  }
});

let trimming = false;
async function trim(cache) {
  if (trimming) return; trimming = true;
  try { const keys = await cache.keys(); if (keys.length > MAX_TILES) for (const k of keys.slice(0, keys.length - MAX_TILES)) await cache.delete(k); }
  finally { trimming = false; }
}
