/* =====================================================================
   PUZZLE DELLA TERRA – Giochi SAT
   Ricomponi l'immagine trascinando i pezzi dalla zona in basso alla
   cornice in alto: un pezzo vicino al suo posto si incastra da solo.

   Le immagini tra cui scegliere sono in assets/config.js → puzzle
   (file: null = il disegno della Terra che sta in index.html).
   Il numero di pezzi (colonne × righe) si sceglie con le parti comuni
   dei Giochi SAT: assets/config.js → livelli → "puzzle-satelliti".

   INDICE
     1. Impostazioni        pezzi, misure del tavolo
     2. Orologio
     3. La forma dei pezzi  linguette e incavi
     4. Costruire il puzzle immagine, posti vuoti, pezzi
     5. Mescolare
     6. Trascinare un pezzo
     7. Lasciare il pezzo: si incastra?
     8. Vittoria e coriandoli
     9. Comandi e avvio
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI
     ================================================================= */

  /* difficoltà: quante colonne e righe di pezzi */
  const LIVELLO = GiochiSAT.difficolta.parametri("puzzle-satelliti") || { colonne: 4, righe: 4 };
  const COLONNE = LIVELLO.colonne, RIGHE = LIVELLO.righe;

  /* misure nel disegno (viewBox 560×860): la cornice parte da (40, 24)
     ed è grande come l'immagine, 480×384 */
  const CORNICE_X = 40, CORNICE_Y = 24;
  const LARGHEZZA_IMMAGINE = 480, ALTEZZA_IMMAGINE = 384;
  const LARGHEZZA_PEZZO = LARGHEZZA_IMMAGINE / COLONNE;
  const ALTEZZA_PEZZO = ALTEZZA_IMMAGINE / RIGHE;

  const SVG_NS = "http://www.w3.org/2000/svg";
  const tavolo = document.getElementById("board");
  const elemento = (id) => document.getElementById(id);

  /* linguette: per ogni bordo interno, +1 o -1 dice da che parte sporge */
  let linguetteOrizzontali = [];   // [colonna][riga]: bordo in alto del pezzo
  let linguetteVerticali = [];     // [colonna][riga]: bordo a sinistra del pezzo
  let pezzi = [];                  // { g, i, j, cxCasa, cyCasa, tx, ty, locked }
  let incastrati = 0;


  /* =================================================================
     2. OROLOGIO (parte al primo pezzo toccato)
     ================================================================= */
  let inizio = null;          // quando è partito (null = non ancora)
  let intervallo = null;
  let record = null;          // tempo migliore da quando è aperta la pagina

  /* millisecondi → "mm:ss" */
  function formatta(ms) {
    const secondi = Math.floor(ms / 1000);
    const minuti = (secondi / 60) | 0;
    return String(minuti).padStart(2, "0") + ":" + String(secondi % 60).padStart(2, "0");
  }

  function aggiornaOrologio() {
    if (inizio) elemento("time").textContent = formatta(Date.now() - inizio);
  }

  function avviaOrologio() {
    if (inizio) return;
    inizio = Date.now();
    intervallo = setInterval(aggiornaOrologio, 250);
    window.GiochiSATStats?.recordPlay("puzzle-satelliti");   // conteggio anonimo delle partite
  }

  /* ferma l'orologio e dice quanto tempo è passato */
  function fermaOrologio() {
    if (intervallo) { clearInterval(intervallo); intervallo = null; }
    return inizio ? Date.now() - inizio : 0;
  }

  function azzeraOrologio() {
    if (intervallo) { clearInterval(intervallo); intervallo = null; }
    inizio = null;
    elemento("time").textContent = "00:00";
  }


  /* =================================================================
     3. LA FORMA DEI PEZZI
     Ogni lato interno ha una linguetta: verso fuori (+1) o verso dentro
     (-1). Le quattro funzioni disegnano un lato con la sua linguetta,
     percorso in avanti o all'indietro (per chiudere il contorno).
       ax, ay = punto di partenza; L = lunghezza del lato; s = verso
     ================================================================= */
  function casualeVerso() { return Math.random() < 0.5 ? -1 : 1; }

  function latoOrizzontaleAvanti(ax, ay, L, s) {
    if (!s) return `L ${ax + L} ${ay}`;
    const r = 0.15 * L, n = 0.5 * L - r, cx = ax + 0.5 * L, b = ay + s * 2 * r;
    return `L ${ax + n} ${ay} C ${ax + n} ${ay + s * 0.8 * r} ${cx - r} ${b} ${cx} ${b} C ${cx + r} ${b} ${ax + L - n} ${ay + s * 0.8 * r} ${ax + L - n} ${ay} L ${ax + L} ${ay}`;
  }
  function latoOrizzontaleIndietro(ax, ay, L, s) {
    if (!s) return `L ${ax} ${ay}`;
    const r = 0.15 * L, n = 0.5 * L - r, cx = ax + 0.5 * L, b = ay + s * 2 * r;
    return `L ${ax + L - n} ${ay} C ${ax + L - n} ${ay + s * 0.8 * r} ${cx + r} ${b} ${cx} ${b} C ${cx - r} ${b} ${ax + n} ${ay + s * 0.8 * r} ${ax + n} ${ay} L ${ax} ${ay}`;
  }
  function latoVerticaleAvanti(ax, ay, L, s) {
    if (!s) return `L ${ax} ${ay + L}`;
    const r = 0.15 * L, n = 0.5 * L - r, cy = ay + 0.5 * L, b = ax + s * 2 * r;
    return `L ${ax} ${ay + n} C ${ax + s * 0.8 * r} ${ay + n} ${b} ${cy - r} ${b} ${cy} C ${b} ${cy + r} ${ax + s * 0.8 * r} ${ay + L - n} ${ax} ${ay + L - n} L ${ax} ${ay + L}`;
  }
  function latoVerticaleIndietro(ax, ay, L, s) {
    if (!s) return `L ${ax} ${ay}`;
    const r = 0.15 * L, n = 0.5 * L - r, cy = ay + 0.5 * L, b = ax + s * 2 * r;
    return `L ${ax} ${ay + L - n} C ${ax + s * 0.8 * r} ${ay + L - n} ${b} ${cy + r} ${b} ${cy} C ${b} ${cy - r} ${ax + s * 0.8 * r} ${ay + n} ${ax} ${ay + n} L ${ax} ${ay}`;
  }

  /* contorno del pezzo in colonna i, riga j: sopra, destra, sotto, sinistra
     (i lati sul bordo dell'immagine sono dritti) */
  function contornoPezzo(i, j) {
    const ox = CORNICE_X + i * LARGHEZZA_PEZZO, oy = CORNICE_Y + j * ALTEZZA_PEZZO;
    const w = LARGHEZZA_PEZZO, h = ALTEZZA_PEZZO;
    let d = `M ${ox} ${oy} `;
    d += j > 0           ? latoOrizzontaleAvanti(ox, oy, w, linguetteOrizzontali[i][j])        : `L ${ox + w} ${oy}`;
    d += i < COLONNE - 1 ? latoVerticaleAvanti(ox + w, oy, h, linguetteVerticali[i + 1][j])    : `L ${ox + w} ${oy + h}`;
    d += j < RIGHE - 1   ? latoOrizzontaleIndietro(ox, oy + h, w, linguetteOrizzontali[i][j + 1]) : `L ${ox} ${oy + h}`;
    d += i > 0           ? latoVerticaleIndietro(ox, oy, h, linguetteVerticali[i][j])          : `L ${ox} ${oy}`;
    return d + " Z";
  }

  /* punto dello schermo → coordinate del disegno */
  function puntoNelDisegno(evento) {
    const matrice = tavolo.getScreenCTM();
    if (!matrice) return null;
    const p = tavolo.createSVGPoint();
    p.x = evento.clientX;
    p.y = evento.clientY;
    return p.matrixTransform(matrice.inverse());
  }


  /* =================================================================
     4. COSTRUIRE IL PUZZLE
     ================================================================= */
  let disegnoOriginale = null;   // il disegno della Terra di index.html
  let ultimaImmagine = -1;

  /* sceglie a caso un'immagine (diversa dall'ultima) e la mette nella scena */
  function scegliImmagine() {
    const scena = elemento("scene");
    if (disegnoOriginale === null) disegnoOriginale = scena.innerHTML;
    const elenco = (GIOCHISAT_CONFIG.puzzle && GIOCHISAT_CONFIG.puzzle.immagini) ||
      [{ file: null, titolo: "la Terra vista dai satelliti Sentinel-2" }];
    let k;
    do {
      k = Math.floor(Math.random() * elenco.length);
    } while (elenco.length > 1 && k === ultimaImmagine);
    ultimaImmagine = k;
    const immagine = elenco[k];
    scena.innerHTML = immagine.file
      ? `<image href="${GiochiSAT.url(immagine.file)}" x="0" y="0" width="${LARGHEZZA_IMMAGINE}" height="${ALTEZZA_IMMAGINE}" preserveAspectRatio="xMidYMid slice"/>`
      : disegnoOriginale;
    elemento("wintitolo").textContent = "Hai ricomposto " + (immagine.titolo || "l'immagine") + ".";
  }

  function costruisci() {
    scegliImmagine();

    /* linguette a caso */
    linguetteOrizzontali = [];
    linguetteVerticali = [];
    for (let i = 0; i < COLONNE; i++) {
      linguetteOrizzontali[i] = [];
      linguetteVerticali[i] = [];
      for (let j = 0; j < RIGHE; j++) {
        linguetteOrizzontali[i][j] = casualeVerso();
        linguetteVerticali[i][j] = casualeVerso();
      }
    }

    /* i posti vuoti tratteggiati nella cornice */
    const posti = elemento("slots");
    posti.innerHTML = "";
    for (let i = 0; i < COLONNE; i++) {
      for (let j = 0; j < RIGHE; j++) {
        const posto = document.createElementNS(SVG_NS, "rect");
        posto.setAttribute("x", CORNICE_X + i * LARGHEZZA_PEZZO);
        posto.setAttribute("y", CORNICE_Y + j * ALTEZZA_PEZZO);
        posto.setAttribute("width", LARGHEZZA_PEZZO);
        posto.setAttribute("height", ALTEZZA_PEZZO);
        posto.setAttribute("class", "slot");
        posti.appendChild(posto);
      }
    }

    /* i pezzi: ognuno mostra tutta l'immagine (<use> della scena),
       ritagliata con la forma del pezzo (clipPath), e il contorno */
    const ritagli = elemento("clips");
    ritagli.innerHTML = "";
    const strato = elemento("pieces");
    strato.innerHTML = "";
    pezzi = [];
    incastrati = 0;
    aggiornaConteggio();

    for (let i = 0; i < COLONNE; i++) {
      for (let j = 0; j < RIGHE; j++) {
        const contorno = contornoPezzo(i, j), id = "cp" + i + "_" + j;

        const ritaglio = document.createElementNS(SVG_NS, "clipPath");
        ritaglio.setAttribute("id", id);
        const forma = document.createElementNS(SVG_NS, "path");
        forma.setAttribute("d", contorno);
        ritaglio.appendChild(forma);
        ritagli.appendChild(ritaglio);

        const g = document.createElementNS(SVG_NS, "g");
        g.setAttribute("class", "pc");
        g.setAttribute("clip-path", "url(#" + id + ")");
        g.setAttribute("filter", "url(#psh)");                      // ombra
        const copia = document.createElementNS(SVG_NS, "use");
        copia.setAttribute("href", "#scene");
        copia.setAttribute("x", CORNICE_X);
        copia.setAttribute("y", CORNICE_Y);
        const bordo = document.createElementNS(SVG_NS, "path");
        bordo.setAttribute("d", contorno);
        bordo.setAttribute("class", "edge");
        g.appendChild(copia);
        g.appendChild(bordo);

        /* centro del pezzo quando è al suo posto */
        const cxCasa = CORNICE_X + i * LARGHEZZA_PEZZO + LARGHEZZA_PEZZO / 2;
        const cyCasa = CORNICE_Y + j * ALTEZZA_PEZZO + ALTEZZA_PEZZO / 2;
        const pezzo = { g, i, j, cxCasa, cyCasa, tx: 0, ty: 0, locked: false };
        sposta(pezzo, 0, 0);
        g.addEventListener("pointerdown", (evento) => prendiPezzo(evento, pezzo));
        strato.appendChild(g);
        pezzi.push(pezzo);
      }
    }
    aggiornaConteggio();
    mescola();
  }

  /* sposta un pezzo di (tx, ty) rispetto al suo posto giusto */
  function sposta(pezzo, tx, ty) {
    pezzo.tx = tx;
    pezzo.ty = ty;
    pezzo.g.setAttribute("transform", `translate(${tx.toFixed(1)},${ty.toFixed(1)})`);
  }

  function aggiornaConteggio() {
    elemento("count").textContent = incastrati;
    elemento("total").textContent = pezzi.length;
  }


  /* =================================================================
     5. MESCOLARE
     I pezzi non incastrati vanno in ordine casuale nella zona in basso,
     su una griglia, ognuno un po' spostato a caso.
     ================================================================= */
  function mescola() {
    const ordine = [...pezzi.keys()];
    for (let i = ordine.length - 1; i > 0; i--) {             // mescolamento di Fisher-Yates
      const j = (Math.random() * (i + 1)) | 0;
      [ordine[i], ordine[j]] = [ordine[j], ordine[i]];
    }
    const colonne = COLONNE, righe = Math.ceil(pezzi.length / colonne);
    const x0 = 40, y0 = 452, larghezzaCasella = (500 - 40) / colonne, altezzaCasella = 360 / righe;
    ordine.forEach((indice, k) => {
      const pezzo = pezzi[indice];
      if (pezzo.locked) return;
      const c = k % colonne, r = (k / colonne) | 0;
      const x = x0 + c * larghezzaCasella + larghezzaCasella / 2 + (Math.random() - .5) * 18;
      const y = y0 + r * altezzaCasella + altezzaCasella / 2 + (Math.random() - .5) * 14;
      sposta(pezzo, x - pezzo.cxCasa, y - pezzo.cyCasa);
      pezzo.g.parentNode.appendChild(pezzo.g);                 // in primo piano
    });
  }


  /* =================================================================
     6. TRASCINARE UN PEZZO
     Si muove un pezzo alla volta. Gli spostamenti del dito vengono
     applicati una volta per fotogramma, per non appesantire il telefono.
     ================================================================= */
  let inMano = null;                     // il pezzo che si sta trascinando
  const presa = { x: 0, y: 0 };          // dove lo si è preso, rispetto al suo spostamento
  let puntatoreAttivo = null;
  let ultimoMovimento = null;            // ultimo spostamento del dito non ancora applicato
  let fotogramma = null;

  function applicaMovimento() {
    fotogramma = null;
    if (!inMano || !ultimoMovimento) return;
    const evento = ultimoMovimento;
    ultimoMovimento = null;
    const q = puntoNelDisegno(evento);
    if (!q) return;
    sposta(inMano, q.x - presa.x, q.y - presa.y);
  }

  function prendiPezzo(evento, pezzo) {
    if (pezzo.locked) return;
    if (inMano !== null) return;                 // uno alla volta
    if (evento.isPrimary === false) return;      // un secondo dito non conta

    avviaOrologio();
    const q = puntoNelDisegno(evento);
    if (!q) return;

    inMano = pezzo;
    puntatoreAttivo = evento.pointerId;
    ultimoMovimento = null;

    pezzo.g.classList.add("drag");
    pezzo.g.parentNode.appendChild(pezzo.g);     // in primo piano
    pezzo.g.setAttribute("filter", "none");      // senza ombra mentre si muove: più leggero

    try { tavolo.setPointerCapture(evento.pointerId); } catch (_) { /* non tutti i dispositivi lo permettono */ }

    presa.x = q.x - pezzo.tx;
    presa.y = q.y - pezzo.ty;
    evento.preventDefault();
  }

  tavolo.addEventListener("pointermove", (evento) => {
    if (!inMano) return;
    if (evento.pointerId !== puntatoreAttivo) return;
    ultimoMovimento = evento;
    if (fotogramma === null) fotogramma = requestAnimationFrame(applicaMovimento);
    evento.preventDefault();
  }, { passive: false });


  /* =================================================================
     7. LASCIARE IL PEZZO: SI INCASTRA?
     Se è abbastanza vicino al suo posto (34% del lato più corto) va al
     posto giusto e non si muove più. incastra = false quando il
     trascinamento è stato interrotto dal dispositivo.
     ================================================================= */
  function lasciaPezzo(evento, incastra = true) {
    if (!inMano) return;
    if (evento && puntatoreAttivo !== null && evento.pointerId !== puntatoreAttivo) return;

    /* applica subito l'ultimo movimento rimasto in sospeso */
    if (fotogramma !== null) {
      cancelAnimationFrame(fotogramma);
      fotogramma = null;
    }
    if (ultimoMovimento) {
      const q = puntoNelDisegno(ultimoMovimento);
      if (q) sposta(inMano, q.x - presa.x, q.y - presa.y);
      ultimoMovimento = null;
    }

    const pezzo = inMano;
    inMano = null;
    pezzo.g.classList.remove("drag");
    pezzo.g.setAttribute("filter", "url(#psh)");

    if (evento && puntatoreAttivo !== null) {
      try {
        if (tavolo.hasPointerCapture && tavolo.hasPointerCapture(puntatoreAttivo)) tavolo.releasePointerCapture(puntatoreAttivo);
      } catch (_) { /* come sopra */ }
    }
    puntatoreAttivo = null;

    if (!incastra) return;

    const tolleranza = 0.34 * Math.min(LARGHEZZA_PEZZO, ALTEZZA_PEZZO);
    if (Math.hypot(pezzo.tx, pezzo.ty) < tolleranza) {
      sposta(pezzo, 0, 0);
      pezzo.locked = true;
      pezzo.g.classList.add("locked");
      const strato = elemento("pieces");
      strato.insertBefore(pezzo.g, strato.firstChild);    // sotto quelli ancora da sistemare
      incastrati++;
      aggiornaConteggio();
      illumina(pezzo);
      if (incastrati === pezzi.length) vittoria();
    }
  }

  tavolo.addEventListener("pointerup", (evento) => lasciaPezzo(evento, true));
  tavolo.addEventListener("pointercancel", (evento) => lasciaPezzo(evento, false));
  tavolo.addEventListener("lostpointercapture", (evento) => {
    if (inMano && evento.pointerId === puntatoreAttivo) lasciaPezzo(evento, false);
  });

  /* contorno verde per mezzo secondo sul pezzo appena incastrato */
  function illumina(pezzo) {
    const bordo = pezzo.g.querySelector(".edge");
    bordo.style.transition = "none";
    bordo.setAttribute("stroke", "#6ee7b7");
    bordo.setAttribute("stroke-width", "2.4");
    setTimeout(() => {
      bordo.setAttribute("stroke", "rgba(255,255,255,.6)");
      bordo.setAttribute("stroke-width", "1.2");
    }, 500);
  }


  /* =================================================================
     8. VITTORIA E CORIANDOLI
     ================================================================= */
  function vittoria() {
    const tempo = fermaOrologio();
    let messaggio = "Completato in " + formatta(tempo);
    if (record === null || tempo < record) {
      record = tempo;
      messaggio += " — nuovo record!";
    } else {
      messaggio += " — record " + formatta(record);
    }
    elemento("wintime").textContent = messaggio;

    /* l'immagine finita si vede intera: niente contorni né posti vuoti */
    document.querySelectorAll(".pc .edge").forEach((bordo) => bordo.setAttribute("stroke", "rgba(255,255,255,0)"));
    elemento("slots").style.display = "none";
    setTimeout(() => { elemento("win").classList.add("show"); coriandoli(); }, 350);

    /* avvisa le parti comuni: nella sfida conta il tempo e propone il gioco successivo */
    GiochiSAT.fineGioco("puzzle-satelliti", { punti: tempo });
  }

  /* 100 coriandoli con colore, posizione, velocità e rotazione a caso */
  function coriandoli() {
    const scatola = elemento("confetti");
    scatola.innerHTML = "";
    const colori = ["#2f6bff", "#22c55e", "#facc15", "#fb7185", "#38bdf8"];
    for (let k = 0; k < 100; k++) {
      const coriandolo = document.createElement("i");
      coriandolo.style.left = Math.random() * 100 + "vw";
      coriandolo.style.background = colori[k % colori.length];
      coriandolo.style.animationDuration = (2.4 + Math.random() * 1.8) + "s";
      coriandolo.style.animationDelay = (Math.random() * .5) + "s";
      coriandolo.style.transform = "rotate(" + (Math.random() * 360) + "deg)";
      scatola.appendChild(coriandolo);
    }
    setTimeout(() => { scatola.innerHTML = ""; }, 5000);   // finita la caduta, si tolgono
  }


  /* =================================================================
     9. COMANDI E AVVIO
     ================================================================= */

  /* "Rimescola": tutti i pezzi tornano in basso e l'orologio si azzera */
  elemento("shuffle").addEventListener("click", () => {
    elemento("slots").style.display = "";
    pezzi.forEach((pezzo) => { pezzo.locked = false; pezzo.g.classList.remove("locked"); });
    incastrati = 0;
    aggiornaConteggio();
    azzeraOrologio();
    mescola();
  });

  /* "Gioca ancora": nuova immagine e nuovi pezzi */
  elemento("again").addEventListener("click", () => {
    elemento("win").classList.remove("show");
    elemento("slots").style.display = "";
    azzeraOrologio();
    costruisci();
  });

  /* niente menu del tasto destro e niente trascinamento "fantasma" del browser */
  tavolo.addEventListener("contextmenu", (evento) => evento.preventDefault());
  tavolo.addEventListener("dragstart", (evento) => evento.preventDefault());

  costruisci();
})();
