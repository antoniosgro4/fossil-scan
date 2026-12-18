"use strict";
/* Versione per telefono: stessi dati e stesse schede del programma per computer, calcolati qui senza server e senza rete. */
let D;
const K = 1e5, mx = lon => (lon + 180) / 360 * 256, my = lat => { const s = Math.sin(lat * Math.PI / 180); return (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 256; };
/* --- geometrie: interi x 1e5, prima coppia assoluta e poi differenze --- */
function linea(a) { const g = new Float64Array(a.length); let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; g[i] = x / K; g[i + 1] = y / K; } return g; }
function forma(anelli) {           // anelli: [[anello esterno, buchi...], ...]
  const g = anelli.map(p => p.map(linea)), b = [1e9, 1e9, -1e9, -1e9];
  for (const p of g) for (let i = 0; i < p[0].length; i += 2) { const x = p[0][i], y = p[0][i + 1]; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
  return { g, b, m: g.map(p => p.map(merc)), mb: [mx(b[0]), my(b[3]), mx(b[2]), my(b[1])] };
}
function merc(a) { const r = new Float64Array(a.length); for (let i = 0; i < a.length; i += 2) { r[i] = mx(a[i]); r[i + 1] = my(a[i + 1]); } return r; }
function via(a) { const m = merc(linea(a)), b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < m.length; i += 2) { b[0] = Math.min(b[0], m[i]); b[1] = Math.min(b[1], m[i + 1]); b[2] = Math.max(b[2], m[i]); b[3] = Math.max(b[3], m[i + 1]); } return { m, mb: b }; }
function anello(a, lon, lat) { let s = false; for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) if ((a[i + 1] > lat) !== (a[j + 1] > lat) && lon < (a[j] - a[i]) * (lat - a[i + 1]) / (a[j + 1] - a[i + 1]) + a[i]) s = !s; return s; }
const dentro = (f, lon, lat) => lon >= f.b[0] && lon <= f.b[2] && lat >= f.b[1] && lat <= f.b[3] && f.g.some(p => anello(p[0], lon, lat) && !p.slice(1).some(b => anello(b, lon, lat)));
const geojson = f => ({ type: "MultiPolygon", coordinates: f.g.map(p => p.map(a => { const r = []; for (let i = 0; i < a.length; i += 2) r.push([a[i], a[i + 1]]); return r; })) });
const metri = (a, b, c, d) => Math.hypot((c - a) * 110990, (d - b) * 111320 * Math.cos((a + c) / 2 * Math.PI / 180));
const DIREZIONI = ["nord", "nord-est", "est", "sud-est", "sud", "sud-ovest", "ovest", "nord-ovest"];
const direzione = (la, lo, la2, lo2) => DIREZIONI[((Math.round(Math.atan2((lo2 - lo) * Math.cos(la * Math.PI / 180), la2 - la) * 180 / Math.PI / 45) % 8) + 8) % 8];

/* --- le stesse risposte di app/server.py (punto, vicino): il confronto e' nei test --- */
function punto(lat, lon) {
  const b = JSON.parse(S.meta.bbox), n2 = v => v.toFixed(2); if (!(lon >= b[0] && lon <= b[2] && lat >= b[1] && lat <= b[3])) return { fuori: true, messaggio: `Il punto è fuori dall'area analizzata (lon ${n2(b[0])}–${n2(b[2])}, lat ${n2(b[1])}–${n2(b[3])}).` };
  const u = D.unita.find(x => dentro(x.f, lon, lat)), a = D.aree.find(x => dentro(x.f, lon, lat));
  return { lat, lon, comune: D.comuni.find(x => dentro(x.f, lon, lat))?.nome ?? null, formazione: u?.form ? F[u.form] : null, nome_100k: u?.nome_100k, area: a ? { ...a, geom: geojson(a.f) } : null,
    vincoli: D.vincoli.filter(x => dentro(x.f, lon, lat)).map(({ tipo, nome }) => ({ tipo, nome })), quota: null,
    siti: siti.filter(s => s.lat != null).map(s => ({ id: s.id, nome: s.nome, eta: s.eta, km: +(metri(lat, lon, s.lat, s.lon) / 1000).toFixed(2) })).sort((x, y) => x.km - y.km).slice(0, 5) };
}
function vicinoA(lat, lon, km = 5, vinc = false, massimo = 8) {
  const qui = punto(lat, lon); if (qui.fuori) return qui; km = Math.min(Math.max(km, .5), 30);
  const r = D.aree.filter(a => (a.classe === "alto" || a.classe === "medio") && a.affidabilita !== "bassa" && F[a.form].prova >= 3 && (vinc || !a.vincoli.length)).map(a => ({ ...a, km: metri(lat, lon, a.lat, a.lon) / 1000 })).filter(a => a.km <= km).sort((x, y) => (x.classe !== "alto") - (y.classe !== "alto") || x.km - y.km), s = [];
  for (const x of r) { if (s.length === massimo) break; if (s.every(y => x.form !== y.form || metri(x.lat, x.lon, y.lat, y.lon) > 1200)) s.push({ ...x, km: +x.km.toFixed(2), direzione: direzione(lat, lon, x.lat, x.lon) }); }
  return { lat, lon, comune: qui.comune, formazione: qui.formazione, vincoli: qui.vincoli, aree: s, trovate: r.length, siti: qui.siti.filter(x => x.km <= km).slice(0, 3) };
}
async function api(u) { const [v, q] = u.split("?"), p = new URLSearchParams(q), n = k => Number(p.get(k)); if (v === "punto") return punto(n("lat"), n("lon")); if (v === "vicino") return vicinoA(n("lat"), n("lon"), n("km") || 5, p.has("con_vincoli")); throw Error("Funzione non disponibile sul telefono"); }

function carica(d) {
  D = d; S = d.stato; siti = d.siti; S.formazioni.forEach(f => F[f.id] = f);
  const ck = Object.keys(COMP), righe = (n, f = o => ({ ...o, f: forma(o.g) })) => d[n].map(r => f(Object.fromEntries(d.campi[n].map((k, i) => [k, r[i]]))));
  for (const n of ["unita", "comuni", "vincoli"]) D[n] = righe(n);
  D.affioramenti = d.affioramenti.map(forma); D.vie = d.vie.map(v => v.map(via)); D.torrenti = d.torrenti.map(via);
  D.aree = righe("aree", o => ({ ...o, componenti: Object.fromEntries(o.componenti.map((v, i) => [ck[i], v])), vincoli: o.vincoli.map(i => d.tipi_vincolo[i]), f: forma(o.g) }));
}
