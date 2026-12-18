"use strict";
/* Interfaccia per telefono: mappa disegnata dai dati salvati, posizione, uso senza rete. */
/* --- mappa --- */
const map = L.map("mappa", { zoomControl: false, minZoom: 11, maxZoom: 18, attributionControl: false, tap: false }).setView([38.1438, 15.2806], 13);
L.control.zoom({ position: "topleft" }).addTo(map); L.control.scale({ imperial: false }).addTo(map); map.createPane("sopra").style.zIndex = 420; map.createPane("ombra").style.zIndex = 150; map.createPane("nomi").style.zIndex = 450;
const vista = { modo: "geo", vincoli: false };
const Tessere = L.GridLayer.extend({ createTile(c) {
  const t = document.createElement("canvas"), n = 256, r = Math.min(window.devicePixelRatio || 1, 2.5); t.width = t.height = n * r; const x = t.getContext("2d"); x.scale(r, r); x.lineJoin = x.lineCap = "round";
  const s = 2 ** c.z, ox = c.x * n, oy = c.y * n, m = 6 / s, w = [ox / s - m, oy / s - m, (ox + n) / s + m, (oy + n) / s + m], qui = o => o.mb[0] < w[2] && o.mb[2] > w[0] && o.mb[1] < w[3] && o.mb[3] > w[1];
  const trac = a => { for (let i = 0; i < a.length; i += 2) { const X = a[i] * s - ox, Y = a[i + 1] * s - oy; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } };
  const poli = (f, col, al, bordo, sp, tr) => { x.beginPath(); for (const p of f.m) for (const a of p) { trac(a); x.closePath(); } if (col) { x.globalAlpha = al; x.fillStyle = col; x.fill("evenodd"); } if (bordo) { x.globalAlpha = .8; x.strokeStyle = bordo; x.lineWidth = sp; x.setLineDash(tr || []); x.stroke(); x.setLineDash([]); } x.globalAlpha = 1; };
  const vie = (o, col, sp, tr) => { x.beginPath(); for (const l of o) if (qui(l)) trac(l.m); x.strokeStyle = col; x.lineWidth = sp; x.setLineDash(tr || []); x.stroke(); x.setLineDash([]); };
  if (vista.modo === "geo") for (const u of D.unita) { if (qui(u.f)) poli(u.f, F[u.form]?.colore || "#eee", .62, "#17323a", .5); } else for (const a of D.aree) if (qui(a.f)) poli(a.f, CLASSI[a.classe], .75, "#fff", .4);
  if (c.z >= 14) for (const a of D.affioramenti) if (qui(a)) poli(a, "#19a3c7", .75, "#0b4f6c", 1);
  vie(D.torrenti, "#2f7fa6", c.z > 13 ? 2 : 1);
  if (c.z >= 14) vie(D.vie[2], "#6d4c2f", 1.6, [5, 4]);
  if (c.z >= 13) { vie(D.vie[1], "#7d8b8e", c.z > 15 ? 5 : 2.6); vie(D.vie[1], "#fff", c.z > 15 ? 3.4 : 1.4); }
  vie(D.vie[0], "#7a5a12", c.z > 13 ? 5 : 2.6); vie(D.vie[0], "#ffe9a8", c.z > 13 ? 3.4 : 1.5);
  for (const k of D.comuni) if (qui(k.f)) poli(k.f, null, 0, "#17323a", 1.1, [8, 3, 2, 3]);
  if (vista.vincoli) for (const v of D.vincoli) if (qui(v.f)) poli(v.f, "#2e7d46", .16, /marina/.test(v.tipo) ? "#1f6a8c" : /arche/i.test(v.tipo) ? "#6b4a9b" : "#2e7d46", 2.2, [7, 5]);
  return t;
} });
let tessere, legenda;
const etichette = L.layerGroup().addTo(map);
function luoghi() {
  etichette.clearLayers(); const z = map.getZoom(), b = map.getBounds().pad(.05), occ = [];
  for (const l of D.luoghi) { if (z < l[4] || !b.contains([l[1], l[2]])) continue; const p = map.latLngToContainerPoint([l[1], l[2]]), w = l[0].length * 3.6 + 8; if (occ.some(o => Math.abs(o[0] - p.x) < o[2] + w && Math.abs(o[1] - p.y) < 18)) continue; occ.push([p.x, p.y, w]);
    L.marker([l[1], l[2]], { pane: "nomi", interactive: false, keyboard: false, icon: L.divIcon({ className: "", iconSize: [0, 0], html: `<div class="luogo ${l[3]}">${esc(l[0])}</div>` }) }).addTo(etichette); }
}
function segna(lat, lon, g) { evid?.remove(); evid = L.layerGroup([L.circleMarker([lat, lon], { radius: 10, color: "#b3163c", weight: 3, fill: false })]).addTo(map); if (g) L.geoJSON(g, { pane: "sopra", interactive: false, style: { color: "#b3163c", weight: 3, fill: false } }).addTo(evid); }
function dimensiona(v) { document.body.dataset.vista = v; map.invalidateSize({ animate: false }); }
function tab(t) { $$("nav button").forEach(b => b.setAttribute("aria-selected", b.dataset.t === t)); $$(".p").forEach(p => p.hidden = p.id !== "t-" + t); $("#pannello").scrollTop = 0; if (document.body.dataset.vista === "mappa") dimensiona("meta"); }
$("nav").onclick = e => e.target.dataset.t && tab(e.target.dataset.t);
let trascinata = 0; $("#maniglia").onclick = () => Date.now() - trascinata > 350 && dimensiona({ mappa: "meta", meta: "testo", testo: "mappa" }[document.body.dataset.vista]);
let giu; $("#maniglia").onpointerdown = e => { giu = e.clientY; $("#maniglia").setPointerCapture(e.pointerId); };
$("#maniglia").onpointerup = e => { const d = e.clientY - giu; if (Math.abs(d) < 12) return; const o = ["mappa", "meta", "testo"], i = o.indexOf(document.body.dataset.vista); trascinata = Date.now(); dimensiona(o[Math.max(0, Math.min(2, i + (d < 0 ? 1 : -1)))]); };
$("#maniglia").style.touchAction = "none";
$("#modi").onclick = e => { const m = e.target.dataset.m; if (!m) return; if (m === "vincoli") vista.vincoli = !vista.vincoli; else vista.modo = m; $$("#modi button").forEach(b => b.setAttribute("aria-pressed", b.dataset.m === "vincoli" ? vista.vincoli : b.dataset.m === vista.modo)); if (vista.modo === "indice") legenda.addTo(map); else legenda.remove(); tessere.redraw(); };

/* --- posizione che si aggiorna mentre ti sposti --- */
campo.segue = true; let io, guarda;
function segui() {
  if (guarda != null || !navigator.geolocation) return;
  guarda = navigator.geolocation.watchPosition(p => { const q = [p.coords.latitude, p.coords.longitude], a = p.coords.accuracy; if (!io) io = { c: L.circle(q, { radius: a, color: "#1f6a8c", weight: 1, fillOpacity: .08, interactive: false }).addTo(map), p: L.circleMarker(q, { radius: 8, color: "#fff", weight: 3, fillColor: "#1f6a8c", fillOpacity: 1, interactive: false }).addTo(map) }; io.c.setLatLng(q).setRadius(a); io.p.setLatLng(q); }, e => { if (e.code === 1) { navigator.geolocation.clearWatch(guarda); guarda = null; } }, { enableHighAccuracy: true, maximumAge: 5000 });
}

/* --- uso senza rete --- */
async function senzaRete() {
  const o = $("#stato"); if (!("serviceWorker" in navigator)) { o.textContent = window.isSecureContext ? "Questo browser non può funzionare senza rete." : "Apri la pagina con un indirizzo https per usarla senza rete."; return; }
  try { await navigator.serviceWorker.register("sw.js"); await navigator.serviceWorker.ready; navigator.storage?.persist?.(); o.textContent = `Pronta senza rete. Dati del ${S.meta.creato.slice(0, 10).split("-").reverse().join("/")}.`; }
  catch (e) { o.textContent = "Salvataggio non riuscito: serve la rete per riaprirla. Ricarica la pagina per riprovare."; console.error(e); }
}

/* --- avvio --- */
(async () => {
  try {
    carica(await (await fetch("dati.json")).json());
    const b = JSON.parse(S.meta.bbox); L.imageOverlay("rilievo.webp", [[b[1], b[0]], [b[3], b[2]]], { pane: "ombra" }).addTo(map); map.setMaxBounds(L.latLngBounds([b[1], b[0]], [b[3], b[2]]).pad(.15));
    tessere = new Tessere({ updateWhenZooming: false }).addTo(map); legenda = L.control({ position: "bottomright" }); legenda.onAdd = () => { const d = L.DomUtil.create("div", "legenda"); d.innerHTML = Object.entries(CLASSI).map(([k, c]) => `<div><i class="q" style="background:${c}"></i>${k}</div>`).join("") + "<div>Non è una probabilità</div>"; return d; };
    L.layerGroup(siti.filter(s => s.lat).map(s => L.circleMarker([s.lat, s.lon], { radius: 7, color: "#17323a", weight: 1.3, fillColor: "#f5178a", fillOpacity: 1 }).on("click", e => { L.DomEvent.stop(e); sitoVicini(s); }))).addTo(map);
    map.on("moveend", luoghi).on("click", e => cerca(e.latlng.lat, e.latlng.lng)); luoghi(); normeUI(); campoUI(); $("#c-gps").addEventListener("click", segui); await senzaRete();
  } catch (e) { $("#t-campo").innerHTML = `<p class="nota">Avvio non riuscito: ${esc(e.message)}. Ricarica la pagina con la rete attiva.</p>`; console.error(e); }
})();
