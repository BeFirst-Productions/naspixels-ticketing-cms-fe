// NAS Pixels service worker (SCAFFOLD §10). Pages and the API always go to the network, so nobody sees stale tickets; when
// the network is gone, a page opens offline.html instead. Built files (/_next/static, named by their content) are kept
// after first use, so the app shell opens fast. Bump VERSION when this file or offline.html changes.
const VERSION = "nas-v3";
const DEV = location.search === "?dev"; // `next dev`: notifications only, nothing cached
const OFFLINE = "/offline.html";
const KEEP = 200; // built files kept at most

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll([OFFLINE, "/icons/icon-192.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// an alert from the API (Backend/api/src/push.ts): { id, title, body, url }; sent again, the same id replaces itself
self.addEventListener("push", (e) => {
  const { id, title, body, url } = e.data.json();
  e.waitUntil(self.registration.showNotification(title, { body: body ?? "", icon: "/icons/icon-192.png", tag: id, data: { url } }));
});

// a tap opens the ticket, in the app's window when one is open
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data.url, location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(async ([open]) => {
    // a window this worker doesn't control refuses to navigate: open another
    const shown = await open?.navigate(url).catch(() => null);
    return shown ? shown.focus() : self.clients.openWindow(url);
  }));
});

self.addEventListener("fetch", (e) => {
  if (DEV) return;
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match(OFFLINE)));
    return;
  }
  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(caches.open(VERSION).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) {
        await c.put(req, res.clone());
        const keys = await c.keys();
        if (keys.length > KEEP) await c.delete(keys.find((k) => k.url.includes("/_next/static/")));
      }
      return res;
    }));
  }
});
