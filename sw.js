/* Panel de Elite Dangerous (PWA): guarda la app para abrirla sin conexión.
   Los datos de EDSM siempre se piden en vivo a la red. */
var CACHE = "panel-ed-v100";
var ARCHIVOS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.allSettled(
        ARCHIVOS.map(function (url) { return cache.add(url); })
      );
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE; })
            .map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(function (cached) {
      var red = fetch(event.request).then(function (res) {
        if (res.ok) {
          var copia = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(event.request, copia); });
        }
        return res;
      }).catch(function () {
        if (cached) return cached;
        if (event.request.mode === "navigate") return caches.match("./index.html");
        throw new Error("Sin conexión");
      });
      var esPagina = event.request.mode === "navigate" ||
        /\/(index\.html)?$/.test(url.pathname);
      return esPagina ? red : (cached || red);
    })
  );
});
