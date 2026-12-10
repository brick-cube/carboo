const CACHE_NAME = "mfly-shell-v1";
const SHELL_ASSETS = ["/offline.html", "/logo.png"];

self.addEventListener("install", (event) => {
    event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)));
    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys().then((keys) => Promise.all(
            keys.filter((key) => key.startsWith("mfly-shell-") && key !== CACHE_NAME)
                .map((key) => caches.delete(key)),
        )).then(() => self.clients.claim()),
    );
});

self.addEventListener("fetch", (event) => {
    const request = event.request;
    const url = new URL(request.url);
    if (request.method !== "GET" || url.origin !== self.location.origin) return;

    if (request.mode === "navigate") {
        event.respondWith(fetch(request).catch(async () =>
            (await caches.match("/offline.html")) || Response.error(),
        ));
        return;
    }

    const isStaticAsset = url.pathname.startsWith("/_next/static/") ||
        url.pathname === "/logo.png" || url.pathname === "/favicon.ico";
    if (!isStaticAsset) return;

    event.respondWith(caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
    }));
});
