/* =====================================================================
   TROVA IL SATELLITE – modello per un gioco nuovo
   Tra le stelle si nasconde un satellite: bisogna trovarlo e toccarlo.
   Cinque turni; con le difficoltà più alte le caselle sono di più e c'è
   un tempo per ogni turno.

   È un gioco piccolo ma completo, da copiare e trasformare nel proprio:
   mostra tutti i collegamenti con il resto del sito (le righe da
   cambiare sono segnate con ★):
     - difficoltà      GiochiSAT.difficolta.parametri(ID)   (sezione 1)
     - statistiche     GiochiSATStats.recordPlay(ID)        (sezione 4)
     - tempo           GiochiSAT.contoAllaRovescia(…)       (sezione 5)
     - fine partita    GiochiSAT.fineGioco(ID, {…})         (sezione 7)
       → nella Sfida conta i punti e porta al gioco successivo
   Tutto il resto (barra in alto, scelta della difficoltà, barra della
   Sfida, soprannome) lo fa da solo assets/js/giochisat.js.

   INDICE
     1. Impostazioni
     2. Elementi della pagina
     3. Stato della partita
     4. Inizio della partita
     5. Un turno
     6. La risposta
     7. Fine della partita
     8. Avvio
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI
     ================================================================= */

  /* ★ id del gioco: lo stesso di assets/config.js (giochi, livelli, punti)
       e di data-gioco in index.html */
  const ID = "modello-gioco";

  /* ★ parametri della difficoltà scelta, da assets/config.js → livelli.
       Se il gioco non ha ancora la sua voce in config.js si usano questi. */
  const LIVELLO = GiochiSAT.difficolta.parametri(ID) || { caselle: 9, secondi: 0, descrizione: "9 caselle, senza tempo" };

  const TURNI = 5;                       // ★ turni di una partita
  const PAUSA = 1200;                    // millisecondi per vedere com'è andato il turno

  /* disegni delle caselle: la stella del sito e un piccolo satellite */
  const STELLA = `<svg viewBox="${GiochiSAT.stella.viewBox}" aria-hidden="true">${GiochiSAT.stella.forma}</svg>`;
  const SATELLITE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="9" y="8" width="6" height="8" rx="1"/><rect x="1" y="9.5" width="6" height="5"/><rect x="17" y="9.5" width="6" height="5"/>' +
    '<path d="M7 12h2M15 12h2M12 8V4.5"/><circle cx="12" cy="3.5" r="1"/></svg>';


  /* =================================================================
     2. ELEMENTI DELLA PAGINA
     ================================================================= */
  const elemento = (id) => document.getElementById(id);
  const schermate = { inizio: elemento("inizio"), partita: elemento("partita"), fine: elemento("fine") };
  const cielo = elemento("cielo");
  const messaggio = elemento("messaggio");

  /* mostra una schermata e nasconde le altre */
  function mostra(nome) {
    for (const [chiave, el] of Object.entries(schermate)) el.classList.toggle("gs-nascosto", chiave !== nome);
  }

  /* sotto il titolo: "Facile: 9 caselle, senza tempo" */
  elemento("livello").textContent =
    `${GiochiSAT.difficolta.nome(GiochiSAT.difficolta.di(ID))}: ${LIVELLO.descrizione || ""}`;


  /* =================================================================
     3. STATO DELLA PARTITA
     ================================================================= */
  let turno = 0;                         // turno in corso (1…TURNI)
  let trovati = 0;                       // satelliti trovati
  let posizione = -1;                    // casella del satellite in questo turno
  let tempo = null;                      // conto alla rovescia del turno (se c'è)


  /* =================================================================
     4. INIZIO DELLA PARTITA
     ================================================================= */
  function nuovaPartita() {
    turno = 0;
    trovati = 0;
    window.GiochiSATStats?.recordPlay(ID);          // conteggio anonimo per la pagina Statistiche
    mostra("partita");
    prossimoTurno();
  }


  /* =================================================================
     5. UN TURNO: caselle nuove, satellite in una a caso
     ================================================================= */
  function prossimoTurno() {
    turno += 1;
    if (turno > TURNI) {
      finePartita();
      return;
    }
    elemento("turno").textContent = `Turno ${turno} di ${TURNI} · trovati ${trovati}`;
    messaggio.textContent = "";

    const lato = Math.round(Math.sqrt(LIVELLO.caselle));      // caselle per riga
    cielo.style.setProperty("--lato", lato);
    posizione = Math.floor(Math.random() * LIVELLO.caselle);
    cielo.innerHTML = "";
    for (let i = 0; i < LIVELLO.caselle; i++) {
      const casella = document.createElement("button");
      casella.type = "button";
      casella.className = "casella";
      casella.innerHTML = STELLA;
      casella.setAttribute("aria-label", `Casella ${i + 1}`);
      casella.addEventListener("click", () => rispondi(i));
      cielo.appendChild(casella);
    }

    /* tempo del turno (0 = senza tempo): barra comune del sito */
    tempo = GiochiSAT.contoAllaRovescia(LIVELLO.secondi, elemento("tempo"), () => rispondi(null));
  }


  /* =================================================================
     6. LA RISPOSTA (i = casella toccata, null = tempo scaduto)
     ================================================================= */
  function rispondi(i) {
    tempo.ferma();
    const caselle = [...cielo.children];
    caselle.forEach((c) => (c.disabled = true));

    /* il satellite si vede sempre, alla fine del turno */
    caselle[posizione].classList.add("satellite");
    caselle[posizione].innerHTML = SATELLITE;

    if (i === posizione) {
      trovati += 1;
      messaggio.textContent = "Trovato!";
    } else {
      if (i !== null) caselle[i].classList.add("sbagliata");
      messaggio.textContent = i === null ? "Tempo scaduto: era qui." : "No, era qui.";
    }
    setTimeout(prossimoTurno, PAUSA);
  }


  /* =================================================================
     7. FINE DELLA PARTITA
     ================================================================= */
  function finePartita() {
    mostra("fine");
    elemento("fine-titolo").textContent = trovati === TURNI ? "Perfetto!" : "Partita finita";
    elemento("fine-testo").textContent = `Hai trovato ${trovati} satelliti su ${TURNI}.`;

    /* Avvisa il sito che la partita è finita. Nella Sfida:
         completato: true  → il gioco vale punti (config.js → punti)
         giuste / totale   → i punti sono in proporzione (4 su 5 = 4/5)
       e compare la finestra "Prossimo gioco". In Esercitazione non fa
       nulla di visibile. ★ Un gioco che si può perdere (es. tempo
       scaduto) manda completato: false e vale 0 punti. */
    GiochiSAT.fineGioco(ID, { completato: true, giuste: trovati, totale: TURNI });
  }


  /* =================================================================
     8. AVVIO
     ================================================================= */
  elemento("via").addEventListener("click", nuovaPartita);
  elemento("ancora").addEventListener("click", nuovaPartita);     // "Gioca ancora" (solo Esercitazione)
})();
