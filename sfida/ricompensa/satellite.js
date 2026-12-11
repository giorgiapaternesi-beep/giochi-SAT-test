/* =====================================================================
   RICOMPENSA – IL SATELLITE DA COSTRUIRE: pezzi, scelte, disegno
   Usa il catalogo di assets/satellite/catalogo.js (GIOCHISAT_SATELLITE).

   Le scelte sono un oggetto { idSezione: { pezzo: "id", colore: "#rrggbb" } }.

     GiochiSATSatellite.carica()        → Promise: legge le immagini dei pezzi
     GiochiSATSatellite.predefinite()   → scelte di partenza
     GiochiSATSatellite.casuali()       → pezzi e colori a caso
     GiochiSATSatellite.valide(scelte)  → completa/corregge scelte salvate
     GiochiSATSatellite.svg(scelte, riquadro?) → disegno SVG (testo)

   INDICE
     1. Catalogo e piccoli strumenti
     2. Lettura delle immagini dei pezzi
     3. Scelte (di partenza, a caso, controllate)
     4. Disegno
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. CATALOGO E PICCOLI STRUMENTI
     ================================================================= */
  const C = window.GIOCHISAT_SATELLITE;
  const immagini = {};                              // file → contenuto SVG (senza il tag <svg> esterno)

  const sezione = (id) => C.sezioni.find((s) => s.id === id);
  const pezzo = (sez, id) => sez.pezzi.find((p) => p.id === id);
  const coloriDi = (sez) => sez.colori || C.colori;
  const aCaso = (elenco) => elenco[Math.floor(Math.random() * elenco.length)];
  const coloreValido = (c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);


  /* =================================================================
     2. LETTURA DELLE IMMAGINI DEI PEZZI
     ================================================================= */

  /* legge un'immagine e ne tiene solo il contenuto, da mettere in un <g> */
  async function leggi(file) {
    const risposta = await fetch(GiochiSAT.url(C.cartella + file));
    if (!risposta.ok) throw new Error("Pezzo mancante: " + file);
    const testo = await risposta.text();
    const radice = new DOMParser().parseFromString(testo, "image/svg+xml").documentElement;
    if (radice.nodeName !== "svg") throw new Error("Pezzo non valido: " + file);
    const serializzatore = new XMLSerializer();
    let contenuto = "";
    for (const nodo of radice.childNodes) {
      if (nodo.nodeType === 1) contenuto += serializzatore.serializeToString(nodo);
    }
    immagini[file] = contenuto;
  }

  /* tutti i file del catalogo, una volta sola ciascuno */
  function carica() {
    const file = [];
    for (const s of C.sezioni) {
      for (const p of s.pezzi) if (p.file && !file.includes(p.file)) file.push(p.file);
    }
    return Promise.all(file.map(leggi));
  }


  /* =================================================================
     3. SCELTE (di partenza, a caso, controllate)
     ================================================================= */

  /* il primo pezzo di ogni sezione, con il colore di partenza */
  function predefinite() {
    const scelte = {};
    for (const s of C.sezioni) scelte[s.id] = { pezzo: s.pezzi[0].id, colore: s.colore };
    return scelte;
  }

  /* a caso, ma il corpo non ha mai lo stesso colore della decorazione */
  function casuali() {
    const scelte = {};
    for (const s of C.sezioni) scelte[s.id] = { pezzo: aCaso(s.pezzi).id, colore: aCaso(coloriDi(s)) };
    if (scelte.corpo && scelte.decoro) {
      while (scelte.decoro.colore === scelte.corpo.colore) scelte.decoro.colore = aCaso(coloriDi(sezione("decoro")));
    }
    return scelte;
  }

  /* scelte salvate controllate una per una: quello che non va torna come all'inizio */
  function valide(salvate) {
    const scelte = predefinite();
    if (!salvate || typeof salvate !== "object") return scelte;
    for (const s of C.sezioni) {
      const x = salvate[s.id];
      if (!x) continue;
      if (pezzo(s, x.pezzo)) scelte[s.id].pezzo = x.pezzo;
      if (coloreValido(x.colore)) scelte[s.id].colore = x.colore.toUpperCase();
    }
    return scelte;
  }


  /* =================================================================
     4. DISEGNO
     I pezzi sovrapposti nell'ordine del catalogo, ognuno con il suo
     colore (le immagini usano currentColor).
     ================================================================= */
  function svg(scelte, riquadro) {
    const r = riquadro || C.riquadro;
    let livelli = "";
    for (const id of C.ordine) {
      const s = sezione(id);
      const x = scelte[id];
      const p = s && x && pezzo(s, x.pezzo);
      if (!p || !p.file || immagini[p.file] == null) continue;
      livelli += `<g color="${x.colore}">${immagini[p.file]}</g>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r.join(" ")}" width="${r[2] * 2}" height="${r[3] * 2}">${livelli}</svg>`;
  }

  window.GiochiSATSatellite = {
    catalogo: C, sezione, pezzo, colori: coloriDi,
    carica, predefinite, casuali, valide, svg
  };
})();
