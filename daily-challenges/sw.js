// Offline-Speicher: Mit Netz gilt immer die aktuelle Fassung, ohne Netz die zuletzt geladene.
// Nummer zusammen mit ?v=… in index.html erhöhen, dann werden alte Dateien gelöscht.
var NR = 5;
var SPEICHER = "daily-challenges-" + NR;
// Gleich beim ersten Besuch laden, damit die App danach sofort ohne Netz startet.
var DATEIEN = ["./", "index.html", "manifest.webmanifest", "img/icon.svg"].concat(
  ["app.css", "js/symbole.js", "js/deutsch.js", "js/sprache.js", "js/daten.js", "js/speicher.js", "js/ansichten.js", "js/einstellungen.js", "js/app.js"].map(function (d) { return d + "?v=" + NR; }));

self.addEventListener("install", function (ev) {
  self.skipWaiting();
  ev.waitUntil(caches.open(SPEICHER).then(function (c) { return c.addAll(DATEIEN); }).catch(function () { /* füllt sich dann beim Benutzen */ }));
});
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
