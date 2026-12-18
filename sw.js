/* Salva tutta l'app sul telefono e la serve da li'. VERSIONE e FILE sono scritti da pipeline/10_telefono.py. */
const VERSIONE = "e54a6dbbcfaf", FILE = ["./", "avvio.js", "calcolo.js", "campo.js", "comune.js", "dati.json", "icona-192.png", "icona-512.png", "leaflet.css", "leaflet.js", "manifest.webmanifest", "rilievo.webp", "stile.css", "telefono.css", "telefono.js"], P = "fossil-scan-";
self.addEventListener("install", e => e.waitUntil(caches.open(P + VERSIONE).then(c => c.addAll(FILE.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith(P) && x !== P + VERSIONE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(P + VERSIONE).then(c => c.match(e.request.mode === "navigate" ? "./" : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
