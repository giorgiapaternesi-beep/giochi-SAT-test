/* =====================================================================
   SAT-DOKU – Giochi SAT
   Metti un satellite in ogni riga, in ogni colonna e in ogni area
   colorata, senza che due satelliti si tocchino (nemmeno in diagonale).
   Ogni tocco su una casella: vuota → X → satellite → vuota.

   La difficoltà (griglia 4×4 o 5×5, suggerimenti sì o no) si sceglie
   con le parti comuni dei Giochi SAT: assets/config.js → livelli →
   "sat-doku".

   INDICE
     1. Impostazioni        schemi, colori delle aree, motivi d'errore
     2. Elementi della pagina e stato della partita
     3. Orologio
     4. Messaggi
     5. Disegnare la griglia e controllare le regole
     6. Nuova partita
     7. Suggerimento
     8. Vittoria
     9. Istruzioni
    10. Comandi e avvio
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI
     ================================================================= */

  /* Gli schemi. Per ognuno:
       aree     = una stringa per riga; ogni lettera è l'area colorata
                  della casella (A, B, C…);
       soluzione = per ogni riga, la colonna del satellite (0 = la prima).
     "base" = griglie 4×4, "advanced" = griglie 5×5. */
  const SCHEMI = {
    base: [
      { aree: ["AABB", "AABB", "CDDB", "DDDD"], soluzione: [1, 3, 0, 2] },
      { aree: ["CAAA", "CAAB", "CCCB", "CCDB"], soluzione: [1, 3, 0, 2] },
      { aree: ["AAAB", "ACCB", "CCCD", "CCDD"], soluzione: [1, 3, 0, 2] },
      { aree: ["BAAA", "BBCA", "BBCC", "DDDC"], soluzione: [2, 0, 3, 1] },
      { aree: ["BAAA", "BBAA", "BBCC", "BDCC"], soluzione: [2, 0, 3, 1] },
      { aree: ["AABB", "AABB", "CDBB", "CDDD"], soluzione: [1, 3, 0, 2] },
      { aree: ["AAAA", "BBCC", "DDCC", "DDDC"], soluzione: [2, 0, 3, 1] },
      { aree: ["BBAC", "BBBC", "BCCC", "BDCC"], soluzione: [2, 0, 3, 1] }
    ],
    advanced: [
      { aree: ["ACCBB", "CCBBB", "CCCBB", "ECEDD", "EEEED"], soluzione: [0, 3, 1, 4, 2] },
      { aree: ["AABBB", "AABBB", "CBBBB", "BBBBD", "EEEDD"], soluzione: [1, 3, 0, 4, 2] },
      { aree: ["CCABB", "CCBBB", "CCDDD", "CCDDD", "CEEED"], soluzione: [2, 4, 0, 3, 1] },
      { aree: ["CCAAA", "CCCBB", "ECDDD", "ECCDD", "EEDDD"], soluzione: [2, 4, 1, 3, 0] },
      { aree: ["AAABB", "AAAAB", "CCCBB", "DCCEB", "CCCEE"], soluzione: [1, 4, 2, 0, 3] },
      { aree: ["BBAAA", "BBCDD", "BBCDD", "EEEED", "EEEED"], soluzione: [3, 0, 2, 4, 1] },
      { aree: ["BBBAA", "BBBBA", "DBECA", "DBEEE", "DEEEE"], soluzione: [4, 1, 3, 0, 2] },
      { aree: ["BBAAC", "BBBBC", "BBBBC", "DEEBC", "EEEEC"], soluzione: [3, 1, 4, 0, 2] }
    ]
  };

  /* colore di ogni area */
  const COLORI_AREE = { A: "#fde68a", B: "#bfdbfe", C: "#bbf7d0", D: "#fecdd3", E: "#ddd6fe", F: "#fed7aa" };

  /* perché due satelliti sono in conflitto: una frase per ogni regola */
  const MOTIVI = {
    riga: "due satelliti sono sulla stessa riga",
    colonna: "due satelliti sono sulla stessa colonna",
    area: "due satelliti sono nella stessa area colorata",
    vicini: "due satelliti si toccano in diagonale: sono troppo vicini e si disturbano"
  };

  /* stato di una casella */
  const VUOTA = 0, X = 1, SATELLITE = 2;


  /* =================================================================
     2. ELEMENTI DELLA PAGINA E STATO DELLA PARTITA
     ================================================================= */
  const elemento = (id) => document.getElementById(id);
  const griglia = elemento("board");
  const messaggio = elemento("message");
  const contatore = elemento("count");          // satelliti messi
  const orologio = elemento("time");
  const finestraVittoria = elemento("win");
  const disegnoSatellite = elemento("satellite").innerHTML;   // modello <template> in index.html

  let tipo = "base";          // "base" (4×4) o "advanced" (5×5)
  let lato = 4;               // caselle per lato
  let schema;                 // lo schema di questa partita
  let stati = [];             // stato di ogni casella (VUOTA, X o SATELLITE), riga per riga
  let inizio = 0;             // quando è partito l'orologio (0 = non ancora)
  let intervallo = null;      // aggiornamento dell'orologio
  let finita = false;
  let suggerimentiUsati = 0;
  const ultimoSchema = { base: -1, advanced: -1 };   // per non riproporre subito lo stesso schema


  /* =================================================================
     3. OROLOGIO
     Parte al primo tocco sulla griglia (o al primo suggerimento).
     ================================================================= */

  /* millisecondi → "mm:ss" */
  function formatta(ms) {
    const secondi = Math.floor(ms / 1000);
    const minuti = Math.floor(secondi / 60);
    return String(minuti).padStart(2, "0") + ":" + String(secondi % 60).padStart(2, "0");
  }

  function avviaOrologio() {
    if (inizio || finita) return;
    inizio = Date.now();
    intervallo = setInterval(() => { orologio.textContent = formatta(Date.now() - inizio); }, 250);
    window.GiochiSATStats?.recordPlay("sat-doku");   // conteggio anonimo delle partite
  }

  /* ferma l'orologio e dice quanto tempo è passato */
  function fermaOrologio() {
    if (intervallo) clearInterval(intervallo);
    intervallo = null;
    return inizio ? Date.now() - inizio : 0;
  }


  /* =================================================================
     4. MESSAGGI (sotto i pulsanti: rosso, oppure verde se buono = true)
     ================================================================= */
  function scriviMessaggio(testo, buono = false) {
    messaggio.textContent = testo;
    messaggio.classList.toggle("good", buono);
  }

  function spiegaConflitto(motivi) {
    return "Attenzione: " + [...motivi].map((motivo) => MOTIVI[motivo]).join("; ") + ".";
  }


  /* =================================================================
     5. DISEGNARE LA GRIGLIA E CONTROLLARE LE REGOLE
     Chiamata dopo ogni cambiamento: mette X e satelliti nelle caselle,
     colora di rosso i satelliti in conflitto e, se tutti i satelliti
     sono al loro posto, chiama la vittoria.
     ================================================================= */
  function disegna() {
    const satelliti = [];
    stati.forEach((stato, i) => { if (stato === SATELLITE) satelliti.push(i); });

    /* confronta ogni coppia di satelliti */
    const inConflitto = new Set();
    const motivi = new Set();
    for (let a = 0; a < satelliti.length; a++) {
      for (let b = a + 1; b < satelliti.length; b++) {
        const i = satelliti[a], j = satelliti[b];
        const riga1 = Math.floor(i / lato), colonna1 = i % lato;
        const riga2 = Math.floor(j / lato), colonna2 = j % lato;
        let motivo = "";
        if (riga1 === riga2) motivo = "riga";
        else if (colonna1 === colonna2) motivo = "colonna";
        else if (schema.aree[riga1][colonna1] === schema.aree[riga2][colonna2]) motivo = "area";
        else if (Math.abs(riga1 - riga2) === 1 && Math.abs(colonna1 - colonna2) === 1) motivo = "vicini";
        if (motivo) {
          inConflitto.add(i);
          inConflitto.add(j);
          motivi.add(motivo);
        }
      }
    }

    /* aggiorna ogni casella */
    [...griglia.children].forEach((casella, i) => {
      casella.innerHTML = stati[i] === X ? '<span class="x">×</span>' : stati[i] === SATELLITE ? disegnoSatellite : "";
      casella.classList.toggle("conflict", inConflitto.has(i));
      const descrizione = stati[i] === X ? "esclusa" : stati[i] === SATELLITE ? "satellite" : "vuota";
      casella.setAttribute("aria-label", `Riga ${Math.floor(i / lato) + 1}, colonna ${i % lato + 1}: ${descrizione}`);
    });
    contatore.textContent = satelliti.length;

    if (inConflitto.size) scriviMessaggio(spiegaConflitto(motivi));
    else if (!finita) scriviMessaggio(satelliti.length === lato ? "Controllo della costellazione…" : "");

    if (satelliti.length === lato && !inConflitto.size && !finita) vittoria();
  }


  /* =================================================================
     6. NUOVA PARTITA
     ================================================================= */

  /* sceglie uno schema a caso, diverso dall'ultimo giocato */
  function scegliSchema() {
    const elenco = SCHEMI[tipo];
    let prossimo;
    do {
      prossimo = Math.floor(Math.random() * elenco.length);
    } while (elenco.length > 1 && prossimo === ultimoSchema[tipo]);
    ultimoSchema[tipo] = prossimo;
    schema = elenco[prossimo];
  }

  function nuovaPartita() {
    fermaOrologio();
    lato = tipo === "base" ? 4 : 5;
    scegliSchema();
    stati = Array(lato * lato).fill(VUOTA);
    inizio = 0;
    finita = false;
    suggerimentiUsati = 0;

    orologio.textContent = "00:00";
    contatore.textContent = "0";
    elemento("target").textContent = lato;
    elemento("levelLabel").textContent = tipo === "base" ? "Livello base · 4×4" : "Livello avanzato · 5×5";
    scriviMessaggio("");
    finestraVittoria.classList.remove("show");

    /* crea le caselle, ognuna con il colore della sua area */
    griglia.innerHTML = "";
    griglia.style.gridTemplateColumns = `repeat(${lato},1fr)`;
    griglia.setAttribute("aria-label", `Griglia SAT-Doku ${lato} per ${lato}`);
    for (let i = 0; i < lato * lato; i++) {
      const riga = Math.floor(i / lato), colonna = i % lato;
      const casella = document.createElement("button");
      casella.type = "button";
      casella.className = "cell" + (colonna === lato - 1 ? " last-col" : "") + (riga === lato - 1 ? " last-row" : "");
      casella.style.background = COLORI_AREE[schema.aree[riga][colonna]];
      casella.setAttribute("role", "gridcell");
      casella.addEventListener("click", () => toccaCasella(i));
      griglia.appendChild(casella);
    }
    disegna();
  }

  /* un tocco: vuota → X → satellite → vuota */
  function toccaCasella(i) {
    if (finita) return;
    avviaOrologio();
    stati[i] = (stati[i] + 1) % 3;
    disegna();
  }


  /* =================================================================
     7. SUGGERIMENTO
     Mette al posto giusto un satellite che manca, scelto a caso.
     ================================================================= */
  function suggerisci() {
    if (finita) return;
    avviaOrologio();

    const mancanti = [];
    for (let riga = 0; riga < lato; riga++) {
      const i = riga * lato + schema.soluzione[riga];
      if (stati[i] !== SATELLITE) mancanti.push(i);
    }
    if (!mancanti.length) return;

    const i = mancanti[Math.floor(Math.random() * mancanti.length)];
    stati[i] = SATELLITE;
    suggerimentiUsati++;
    disegna();

    /* fa pulsare la casella (togliere e rimettere la classe fa ripartire l'animazione) */
    const casella = griglia.children[i];
    casella.classList.remove("hinted");
    void casella.offsetWidth;
    casella.classList.add("hinted");
    scriviMessaggio("Il satellite suggerito è evidenziato.", true);
  }


  /* =================================================================
     8. VITTORIA
     ================================================================= */
  function vittoria() {
    finita = true;
    const tempo = fermaOrologio();
    orologio.textContent = formatta(tempo);
    scriviMessaggio("Schema completato correttamente!", true);

    const conSuggerimenti = suggerimentiUsati
      ? ` usando ${suggerimentiUsati} ${suggerimentiUsati === 1 ? "suggerimento" : "suggerimenti"}`
      : " senza suggerimenti";
    elemento("winText").textContent = `Hai posizionato tutti i satelliti in ${formatta(tempo)}${conSuggerimenti}.`;
    setTimeout(() => finestraVittoria.classList.add("show"), 250);

    /* avvisa le parti comuni: nella sfida conta il tempo e propone il gioco successivo */
    GiochiSAT.fineGioco("sat-doku", { punti: tempo });
  }


  /* =================================================================
     9. ISTRUZIONI (finestra che si chiude con "Ho capito" o toccando fuori)
     ================================================================= */
  const finestraIstruzioni = elemento("rulesDialog");
  elemento("rules").addEventListener("click", () => finestraIstruzioni.showModal());
  elemento("closeRules").addEventListener("click", () => finestraIstruzioni.close());
  finestraIstruzioni.addEventListener("click", (evento) => {
    if (evento.target === finestraIstruzioni) finestraIstruzioni.close();   // tocco sullo sfondo scuro
  });


  /* =================================================================
     10. COMANDI E AVVIO
     ================================================================= */
  elemento("newGame").addEventListener("click", nuovaPartita);   // "Nuova partita"
  elemento("again").addEventListener("click", nuovaPartita);     // "Gioca ancora"
  elemento("hint").addEventListener("click", suggerisci);        // "Suggerimento"

  /* difficoltà scelta (assets/config.js → livelli → "sat-doku") */
  const livello = GiochiSAT.difficolta.parametri("sat-doku") || { griglia: "base", suggerimenti: true };
  tipo = livello.griglia;
  if (!livello.suggerimenti) elemento("hint").hidden = true;
  nuovaPartita();
})();
