"use strict";
/* Codice condiviso dalla versione per computer (app.js) e da quella per telefono (telefono.js): schede, norme, ricerca di un punto. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = (v, d = 0) => Number(v).toLocaleString("it-IT", { minimumFractionDigits: d, maximumFractionDigits: d });
const CLASSI = { "alto": "#7a0f3c", "medio": "#d0562f", "basso": "#f0b35c", "molto basso": "#dfe3d5" };
const PROVA = ["Nessun fossile: sterile, metamorfica o ignea", "Nessun dato paleontologico", "Solo microfossili documentati", "Macrofossili rari, o noti fuori dal foglio CARG", "Macrofossili documentati nel foglio CARG"];
const COMP = { litologia: ["Tipo di roccia", 20], eta: ["Età", 10], fossili_documentati: ["Fossili documentati nella formazione", 28], sito_vicino: ["Sito documentato vicino", 7], affioramento: ["Affioramento", 20], qualita_dati: ["Qualità dei dati", 8], accessibilita: ["Accesso da strada", 7] };
let S, F = {}, siti = [], sel = { form: null, comune: "", f: "tutte" }, L1 = {}, evid;

const ridis = () => JSON.parse(S.meta.ridisegnati || "[]").join(", ") || "nessuno";

/* --- schede --- */
const azioneAccesso = v => v.length ? `<div class="nota"><h3 style="margin:0">Vincoli nell'area</h3><p>${v.map(x => esc(x.tipo ? x.tipo + (x.nome === x.tipo ? "" : ": " + x.nome) : x)).join("<br>")}</p><p>Nessuna raccolta o scavo senza autorizzazione. Verifica il confine esatto con l'ente gestore: qui sono incluse le fasce di rispetto.</p></div>` : `<p class="info">Nessun vincolo tra quelli caricati. Il terreno può essere privato e la ricerca di fossili richiede comunque una concessione.</p>`;
const schedaForm = f => `<h2>${esc(f.nome)}</h2><dl><dt>Età</dt><dd>${esc(f.eta)}</dd><dt>Roccia</dt><dd>${esc(f.lito)}</dd><dt>Origine</dt><dd>${esc(f.genesi)}${f.ambiente ? ", ambiente " + esc(f.ambiente) : ""}</dd><dt>Evidenza</dt><dd>${PROVA[f.prova]}</dd><dt>Superficie</dt><dd>${num(f.km2, 1)} km² nell'area analizzata</dd></dl>
  <h3>Cosa è documentato</h3><p>${esc(f.fossili)}</p><h3>Affidabilità dell'attribuzione: ${esc(f.corr)}</h3><p>${f.nomi_100k ? `La carta 1:100.000 la indica come «${esc(f.nomi_100k)}». La corrispondenza con le formazioni CARG è stata ricostruita in questo progetto. ` : ""}I limiti sono ridisegnati dalla CARG 1:50.000 in questi comuni: ${esc(ridis())}.</p><p>Fonte: Note illustrative CARG, fogli 587-600${f.pag !== "—" ? ", pp. " + esc(f.pag) : " (nessuna descrizione puntuale)"}.</p>`;
const schedaArea = a => `<h3>Indice di interesse dell'area n. ${a.n}</h3><div class="indice"><b>${a.punteggio}</b><span>su 100, ${esc(a.classe)}. Affidabilità ${esc(a.affidabilita)}.</span></div>${a.carg_nota ? `<p>${esc(a.carg_nota)}</p>` : ""}
  <table>${Object.entries(a.componenti).map(([k, v]) => `<tr><td>${COMP[k][0]}</td><td><div class="barra"><i style="width:${100 * v / COMP[k][1]}%"></i></div></td><td class="n">${v}/${COMP[k][1]}</td></tr>`).join("")}</table>
  <p>L'indice ordina le aree per potenziale geologico. Non dice quanto è probabile trovare un fossile.${a.punteggio < Object.values(a.componenti).reduce((x, y) => x + y) ? " È limitato perché nella formazione non sono documentati macrofossili." : ""}</p>
  <dl><dt>Superficie</dt><dd>${num(a.ha, 1)} ha</dd><dt>Quota, pendenza</dt><dd>${a.quota} m, ${a.pendenza}°</dd><dt>Suolo nudo su pendio</dt><dd>${a.fraz_aff ? num(a.fraz_aff * 100, 1) + "% dell'area" : "assente; il più vicino a " + num(a.dist_aff) + " m"}</dd><dt>Strada o sentiero</dt><dd>${a.dist_strada == null ? "non valutato" : "a " + num(a.dist_strada) + " m"}</dd><dt>Sito nella stessa formazione</dt><dd>${a.dist_sito == null ? "nessuno schedato" : "a " + num(a.dist_sito / 1000, 1) + " km"}</dd></dl>`;
async function cerca(lat, lon, centra) {
  tab("scheda"); const b = $("#t-scheda"); let p;
  try { p = await api(`punto?lat=${lat}&lon=${lon}`); } catch (e) { b.innerHTML = `<p class="nota">${esc(e.message)}</p>`; return; }
  if (p.fuori) { b.innerHTML = `<p class="nota">${esc(p.messaggio)}</p>`; return; }
  segna(lat, lon, p.area?.geom); if (centra) map.setView([lat, lon], Math.max(map.getZoom(), 14));
  const f = p.formazione;
  b.innerHTML = `<dl><dt>Punto</dt><dd>${lat.toFixed(5)}, ${lon.toFixed(5)}</dd><dt>Comune</dt><dd>${esc(p.comune || "mare o fuori dai confini")}</dd>${p.quota == null ? "" : `<dt>Quota</dt><dd>${p.quota} m</dd>`}</dl>` + (f ? schedaForm(f) : `<p>${p.nome_100k ? "Unità della carta non classificata: " + esc(p.nome_100k) : "Nessuna unità geologica cartografata in questo punto."}</p>`)
    + (p.area ? schedaArea(p.area) : f ? `<p class="info">${f.genesi === "sedimentaria" ? "Lembo troppo piccolo per essere valutato." : "Roccia non sedimentaria: esclusa dall'indice di interesse."}</p>` : "") + azioneAccesso(p.vincoli)
    + `<h3>Siti fossiliferi documentati più vicini</h3><ul class="voci">${p.siti.map(s => `<li><button data-sito="${esc(s.id)}"><span>${esc(s.nome)}</span><span>${num(s.km, 1)} km</span><small>${esc(s.eta || "età non indicata")}</small></button></li>`).join("")}</ul>
    ${window.TELEFONO ? "" : `<div class="azioni"><button data-rep="${lat},${lon}">Stampa scheda del punto</button></div>`}`;
}
function sitoVicini(s) {
  if (s.lat) segna(s.lat, s.lon); const t = {}; s.taxa.forEach(x => (t[x.classe || x.phylum || "Altro"] ??= new Set).add(x.nome));
  $("#t-scheda").innerHTML = `<h2>${esc(s.nome)}</h2><dl><dt>Età</dt><dd>${esc(s.eta || "non indicata")}</dd><dt>Roccia</dt><dd>${esc(s.litologia || "non indicata")}</dd><dt>Coordinate</dt><dd>${s.lat ? `${s.lat}, ${s.lon}` : "assenti"}</dd></dl><p class="nota">Precisione: ${esc(s.precisione)}. Il punto non indica il luogo esatto del ritrovamento.</p><h3>Taxa registrati</h3>${Object.entries(t).map(([k, v]) => `<p><b>${esc(k)}</b>: <i>${[...v].map(esc).join(", ")}</i></p>`).join("")}<h3>Fonte</h3><p>${esc(s.riferimento || "")}</p><p><a href="${esc(s.url)}" target="_blank" rel="noopener">Apri la scheda in ${esc(s.fonte)}</a></p>`; tab("scheda");
}
$("#pannello").addEventListener("click", e => {
  const s = e.target.closest("[data-sito]"), a = e.target.closest("[data-area]"), r = e.target.closest("[data-rep]");
  if (s) { const x = siti.find(y => y.id === s.dataset.sito); if (x.lat) map.setView([x.lat, x.lon], Math.max(map.getZoom(), 13)); sitoVicini(x); }
  if (a) { const [la, lo] = a.dataset.area.split(",").map(Number); cerca(la, lo, true); }
  if (r) open("/api/esporta/report?punto=" + r.dataset.rep, "_blank");
});

/* --- norme e fonti --- */
function normeUI() {
  $("#t-norme").innerHTML = `<h2>Norme sui fossili</h2><p>Sintesi informativa, non parere legale. Per ogni attività contatta la Soprintendenza BB.CC.AA. di Messina.</p>
  <h3>Cercare o scavare</h3><p>Le opere per il ritrovamento di cose di interesse paleontologico sono riservate al Ministero, che può darle in concessione (D.Lgs. 42/2004, artt. 10 c. 4 lett. a, 88, 89). In Sicilia la tutela è esercitata dalla Regione tramite le Soprintendenze.</p>
  <h3>Se trovi un fossile per caso</h3><p>Lascialo dov'è, proteggilo e denuncialo entro 24 ore al soprintendente, al sindaco o alla pubblica sicurezza (art. 90). Puoi rimuoverlo solo se non c'è altro modo di custodirlo.</p>
  <h3>Di chi è</h3><p>Ciò che viene trovato nel sottosuolo o sui fondali appartiene allo Stato (art. 91). Può spettare un premio, ma non a chi è entrato in un fondo altrui senza consenso (art. 92).</p>
  <h3>Sanzioni</h3><p>Ricerca senza concessione o mancata denuncia: arresto fino a un anno e ammenda da 310 a 3.099 euro (art. 175). Impossessamento di beni culturali dello Stato: reclusione da 2 a 6 anni e multa da 927 a 1.500 euro (art. 518-bis c.p., introdotto dalla L. 22/2022 che ha abrogato l'art. 176).</p>
  <h3>Geositi siciliani</h3><p>Nei geositi istituiti è vietato asportare fossili anche se in frammenti sciolti in superficie (D.A. 289/2016, art. 4).</p>
  <p><a href="https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2004-01-22;42" target="_blank" rel="noopener">Testo vigente su Normattiva</a>. Gli importi dell'art. 175 derivano da una copia del Codice da ricontrollare sul testo vigente.</p>
  <h2>Come si calcola l'indice</h2><table>${Object.values(COMP).map(c => `<tr><td>${c[0]}</td><td class="n">fino a ${c[1]}</td></tr>`).join("")}</table><p>Le formazioni descritte come sterili non superano 15. Senza macrofossili documentati non si superano 45. I pesi sono una scelta esperta e trasparente, non una stima statistica.</p>
  <p>I probabili affioramenti derivano da Sentinel-2 (aprile e agosto 2026): suolo nudo su pendii oltre 12°. Possono includere frane, cave, incendi e scavi.</p>
  <h2>Limiti della carta</h2><p>Il vettoriale CARG 1:25.000 non è pubblicato per quest'area (0 elementi), quindi i poligoni vengono dalla carta 1:100.000. In questi comuni, fino a 15°20' di longitudine, sono invece ridisegnati dal foglio CARG 1:50.000: ${esc(ridis())}. Altrove ogni area è confrontata con i colori del foglio CARG 1:50.000: dove le due carte non concordano l'affidabilità è bassa e fa fede il foglio CARG${window.TELEFONO ? "" : ", attivabile da «Strati»"}. A est di 15°20' il confronto non è possibile.</p>
  <h2>Fonti dei dati</h2><table>${S.fonti.map(f => `<tr><td>${esc(f.ente)}<br><small>${esc(f.file)}. ${esc(f.licenza)}. ${esc(f.nota)}</small></td><td class="n">${esc(f.scaricato.slice(0, 10))}</td></tr>`).join("")}</table>
  <p>Carbone S., Messina A., Lentini F. (a cura di), <i>Note illustrative della Carta Geologica d'Italia alla scala 1:50.000, fogli 587-600 Milazzo-Barcellona P.G.</i>, ISPRA. <a href="https://www.iris.unict.it/handle/20.500.11769/103033" target="_blank" rel="noopener">Scheda IRIS Catania</a></p>`;
}

