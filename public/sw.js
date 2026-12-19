// NaijaPlate service worker: kept small on purpose.
// - Pages come from the network (data must be fresh).
// - Public pages you opened are kept (the last 6) so they still open offline.
// - Hashed build files (/_next/static) are kept so those pages, and the
//   offline page, still have their styles offline.
// - Anything else offline gets the offline page, at the URL you asked for,
//   so it can say the right thing.
// API calls are never cached or touched.
const VERSION = "v3";
const SHELL = `naijaplate-shell-${VERSION}`;
const PAGES = "naijaplate-pages"; // read by the offline page to list what's saved
const OFFLINE = "/offline";
const PUBLIC = ["/", "/about", "/how-it-works", "/for-eaters", "/for-vendors", "/for-suppliers", "/guide", "/privacy", "/terms", "/market", "/signin", "/signup"];
const KEEP = 6;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll([OFFLINE, "/icons/icon-192.png"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== PAGES).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function keepPage(req, res) {
  const cache = await caches.open(PAGES);
  await cache.put(new URL(req.url).pathname, res);
  const keys = await cache.keys();
  for (const old of keys.slice(0, Math.max(0, keys.length - KEEP))) await cache.delete(old);
}

async function page(req) {
  const path = new URL(req.url).pathname;
  try {
    const res = await fetch(req);
    if (res.ok && PUBLIC.includes(path)) keepPage(req, res.clone()).catch(() => {});
    return res;
  } catch {
    const saved = PUBLIC.includes(path) ? await caches.match(path, { cacheName: PAGES }) : null;
    return saved || (await caches.match(OFFLINE, { cacheName: SHELL })) || Response.error();
  }
}

async function asset(req) {
  const hit = await caches.match(req, { cacheName: SHELL });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) caches.open(SHELL).then((c) => c.put(req, res.clone())).catch(() => {});
  return res;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (req.mode === "navigate") event.respondWith(page(req));
  else if (url.pathname.startsWith("/_next/static/")) event.respondWith(asset(req));
});
