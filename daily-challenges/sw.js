// Offline-Speicher: Mit Netz gilt immer die aktuelle Fassung, ohne Netz die zuletzt geladene.
// Nummer zusammen mit ?v=… in index.html erhöhen, dann werden alte Dateien gelöscht.
var SPEICHER = "daily-challenges-2";

self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (ev) {
  ev.waitUntil(caches.keys().then(function (namen) {
    // Nur eigene alte Speicher löschen, auf der Adresse liegt auch das Portfolio.
    return Promise.all(namen.filter(function (n) { return n.indexOf("daily-challenges-") === 0 && n !== SPEICHER; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (ev) {
  if (ev.request.method !== "GET" || !/^https?:/.test(ev.request.url)) return;
  ev.respondWith(fetch(ev.request).then(function (antwort) {
    if (antwort.ok || antwort.type === "opaque") {
      var kopie = antwort.clone();
      ev.waitUntil(caches.open(SPEICHER).then(function (c) { return c.put(ev.request, kopie); }));
    }
    return antwort;
  }).catch(function () {
    return caches.match(ev.request).then(function (treffer) { return treffer || Response.error(); });
  }));
});
