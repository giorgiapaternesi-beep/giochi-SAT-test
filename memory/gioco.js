/* =====================================================================
   MEMORY MATCH – Giochi SAT
   Trova tutte le coppie di carte prima che finisca il tempo.

   Usa le parti comuni dei Giochi SAT (assets/js/giochisat.js):
   difficoltà scelta, soprannome, sfida, fine del gioco. In Esercitazione
   c'è anche la classifica online dei tempi migliori (database Supabase).

   INDICE
     1. Impostazioni        immagini, difficoltà, retro, classifica
     2. Elementi della pagina
     3. Stato della partita
     4. Pulsanti e schermate
     5. Nuova partita
     6. Le carte            creazione e grandezza
     7. Girare una carta    il cuore del gioco
     8. Orologio
     9. Fine partita
    10. Classifica online   salvataggio e lettura dei tempi migliori
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI
     ================================================================= */

  /* Le immagini delle carte (formato 4:3) con la loro descrizione,
     letta da chi usa un lettore di schermo. */
  const IMMAGINI = [
    { src: "../immagini/1.jpg", alt: "Satellite in orbita che osserva la Terra" },
    { src: "../immagini/2.jpg", alt: "Antenna a terra che riceve i dati del satellite" },
    { src: "../immagini/3.jpg", alt: "Computer che mostra un'immagine satellitare del territorio" },
    { src: "../immagini/4.jpg", alt: "Satellite che individua un incendio in un bosco" },
    { src: "../immagini/5.jpg", alt: "Satellite che osserva un fiume in piena" },
    { src: "../immagini/6.jpg", alt: "Satellite che osserva le alghe in un lago" },
    { src: "../immagini/7.jpg", alt: "Satellite che misura l'inquinamento dell'aria sopra Roma" },
    { src: "../immagini/8.jpg", alt: "Satellite che controlla lo stato dei campi coltivati" }
  ];

  /* Difficoltà scelta dalla persona: quante coppie e quanti secondi
     (i valori stanno in "livelli" di assets/config.js). */
  const LIVELLO = GiochiSAT.difficolta.parametri("memory") || { coppie: 8, secondi: 60 };
  const NOME_LIVELLO = GiochiSAT.difficolta.nome(GiochiSAT.difficolta.di("memory"));

  /* Il retro delle carte: immagine indicata in assets/config.js (memory.retro). */
  const RETRO = GiochiSAT.url((GIOCHISAT_CONFIG.memory && GIOCHISAT_CONFIG.memory.retro) || "assets/memory/retro.svg");

  /* Classifica online: indirizzo e chiave pubblica del database stanno in
     assets/config.js; i tempi si salvano nella tabella "memory_scores". */
  const DATABASE_URL = GIOCHISAT_CONFIG.supabaseUrl;
  const DATABASE_CHIAVE = GIOCHISAT_CONFIG.supabaseKey;
  const TABELLA = "memory_scores";


  /* =================================================================
     2. ELEMENTI DELLA PAGINA
     ================================================================= */
  const elemento = (id) => document.getElementById(id);

  const schermoInizio   = elemento("home-screen");
  const schermoGioco    = elemento("game-screen");
  const griglia         = elemento("grid");
  const orologioTesto   = elemento("timer");
  const finestraEsito   = elemento("result-modal");
  const titoloEsito     = elemento("result-title");
  const testoEsito      = elemento("result-text");
  const statoInizio     = elemento("home-status");
  const statoClassifica = elemento("save-status");
  const elencoClassifica = elemento("leaderboard-list");
  const titoloClassifica = elemento("leaderboard-title");

  /* nella schermata iniziale: "Facile: 6 coppie da trovare in 90 secondi" */
  elemento("livello-info").textContent =
    `${NOME_LIVELLO}: ${LIVELLO.coppie} coppie da trovare in ${LIVELLO.secondi} secondi`;


  /* =================================================================
     3. STATO DELLA PARTITA
     Tutto ciò che il gioco deve ricordarsi mentre si gioca.
     ================================================================= */
  let secondiRimasti = LIVELLO.secondi;  // il conto alla rovescia
  let orologio = null;                   // il timer che toglie un secondo ogni secondo
  let primaCarta = null;                 // la prima carta girata del turno
  let secondaCarta = null;               // la seconda carta girata del turno
  let bloccato = false;                  // true mentre si guardano due carte: i clic vengono ignorati
  let coppieTrovate = 0;
  let tentativi = 0;                     // quante volte sono state girate due carte
  let momentoInizio = null;              // quando è iniziata la partita (in millisecondi)
  let tempoDaSalvare = null;             // risultato in attesa di entrare in classifica


  /* =================================================================
     4. PULSANTI E SCHERMATE
     ================================================================= */
  elemento("start-btn").addEventListener("click", nuovaPartita);       // "Inizia il gioco"
  elemento("restart-btn").addEventListener("click", nuovaPartita);     // "Ricomincia"
  elemento("play-again-btn").addEventListener("click", nuovaPartita);  // "Gioca ancora"
  elemento("home-btn").addEventListener("click", tornaAlMenu);         // "Menu" nella barra
  elemento("modal-home-btn").addEventListener("click", tornaAlMenu);   // "Menu" nella finestra di fine

  /* Mostra una schermata e nasconde l'altra. */
  function mostra(schermo) {
    schermoInizio.classList.remove("active");
    schermoGioco.classList.remove("active");
    schermo.classList.add("active");
  }

  function tornaAlMenu() {
    clearInterval(orologio);
    finestraEsito.classList.remove("active");
    mostra(schermoInizio);
  }


  /* =================================================================
     5. NUOVA PARTITA
     Azzera tutto, prepara le carte e fa partire il conto alla rovescia.
     ================================================================= */
  function nuovaPartita() {
    window.GiochiSATStats?.recordPlay("memory");   // conteggio anonimo delle partite
    statoInizio.textContent = "";
    statoClassifica.textContent = "";

    clearInterval(orologio);                       // ferma un eventuale conto alla rovescia precedente
    finestraEsito.classList.remove("active");
    secondiRimasti = LIVELLO.secondi;
    primaCarta = null;
    secondaCarta = null;
    bloccato = false;
    coppieTrovate = 0;
    tentativi = 0;
    momentoInizio = performance.now();

    preparaCarte();
    aggiornaOrologio();
    mostra(schermoGioco);
    adattaGriglia();

    /* ogni secondo: un secondo in meno; a zero la partita è persa */
    orologio = setInterval(() => {
      secondiRimasti -= 1;
      aggiornaOrologio();
      if (secondiRimasti <= 0) finePartita(false);
    }, 1000);
  }


  /* =================================================================
     6. LE CARTE
     ================================================================= */

  /* Sceglie a caso le immagini che servono, le mette due volte (le coppie),
     mescola il mazzo e crea un pulsante per ogni carta. Ogni carta ha due
     facce sovrapposte: il retro e il fronte con l'immagine (vedi stile.css). */
  function preparaCarte() {
    griglia.innerHTML = "";

    const immagini = GiochiSAT.mescola(IMMAGINI).slice(0, LIVELLO.coppie);
    const mazzo = GiochiSAT.mescola(immagini.flatMap((immagine, coppia) => [
      { ...immagine, coppia },
      { ...immagine, coppia }
    ]));

    for (const dati of mazzo) {
      const carta = document.createElement("button");
      carta.type = "button";
      carta.className = "memory-card";
      carta.dataset.pairId = dati.coppia;          // due carte con lo stesso numero formano una coppia
      carta.setAttribute("aria-label", "Carta coperta");
      carta.innerHTML = `
        <span class="card-inner">
          <span class="card-face card-back"><img src="${RETRO}" alt=""></span>
          <span class="card-face card-front"><img src="${dati.src}" alt="${dati.alt}"></span>
        </span>`;

      /* se un'immagine manca, al suo posto compare una scritta */
      const fronte = carta.querySelector(".card-front");
      fronte.querySelector("img").addEventListener("error", () => {
        fronte.textContent = "Immagine non trovata";
      });

      carta.addEventListener("click", () => giraCarta(carta));
      griglia.appendChild(carta);
    }
  }

  /* Grandezza delle carte: tutte visibili nello schermo, il più grandi
     possibile, sempre in formato 4:3. Si provano tutte le colonne possibili
     (2, 3, 4, …) e si sceglie quella che dà le carte più grandi. */
  function adattaGriglia() {
    if (!schermoGioco.classList.contains("active")) return;

    const numeroCarte = griglia.children.length;
    const spazio = window.innerWidth < 760 ? 10 : 14;                     // spazio tra le carte
    const larghezza = griglia.parentElement.clientWidth;
    const altezza = window.innerHeight - griglia.getBoundingClientRect().top - 16;

    let migliore = { lato: 0, colonne: 4 };
    for (let colonne = 2; colonne <= numeroCarte; colonne++) {
      const righe = Math.ceil(numeroCarte / colonne);
      const perLarghezza = (larghezza - spazio * (colonne - 1)) / colonne;
      const perAltezza = ((altezza - spazio * (righe - 1)) / righe) * 4 / 3;   // da altezza a larghezza (4:3)
      const lato = Math.min(perLarghezza, perAltezza);
      if (lato > migliore.lato) migliore = { lato, colonne };
    }

    const latoCarta = Math.max(60, Math.floor(migliore.lato));               // mai più piccole di 60 px
    griglia.style.gridTemplateColumns = `repeat(${migliore.colonne}, ${latoCarta}px)`;
    griglia.style.gap = spazio + "px";
    griglia.style.width = "auto";
  }
  window.addEventListener("resize", adattaGriglia);


  /* =================================================================
     7. GIRARE UNA CARTA – il cuore del memory
     1. se la carta non si può girare, non fa nulla;
     2. gira la carta;
     3. se è la prima del turno, aspetta la seconda;
     4. se è la seconda, confronta le due:
        - uguali: restano scoperte (coppia trovata);
        - diverse: dopo un attimo si rigirano.
     ================================================================= */
  function giraCarta(carta) {
    // 1. clic da ignorare: si stanno guardando due carte, o la carta è già scoperta
    if (bloccato || carta.classList.contains("flipped") || carta.classList.contains("matched")) return;

    // 2. gira
    carta.classList.add("flipped");
    carta.setAttribute("aria-label", "Carta scoperta");

    // 3. prima carta del turno
    if (!primaCarta) {
      primaCarta = carta;
      return;
    }

    // 4. seconda carta: confronto
    secondaCarta = carta;
    bloccato = true;
    tentativi += 1;

    if (primaCarta.dataset.pairId === secondaCarta.dataset.pairId) {
      setTimeout(coppiaTrovata, 350);            // breve pausa per vedere la seconda carta
    } else {
      setTimeout(coppiaSbagliata, 850);          // il tempo di memorizzarle
    }
  }

  function coppiaTrovata() {
    primaCarta.classList.add("matched");
    secondaCarta.classList.add("matched");
    coppieTrovate += 1;
    fineTurno();
    if (coppieTrovate === LIVELLO.coppie) finePartita(true);
  }

  function coppiaSbagliata() {
    for (const carta of [primaCarta, secondaCarta]) {
      carta.classList.remove("flipped");
      carta.setAttribute("aria-label", "Carta coperta");
    }
    fineTurno();
  }

  function fineTurno() {
    primaCarta = null;
    secondaCarta = null;
    bloccato = false;
  }


  /* =================================================================
     8. OROLOGIO
     ================================================================= */
  function aggiornaOrologio() {
    const minuti = Math.floor(secondiRimasti / 60);
    const secondi = String(secondiRimasti % 60).padStart(2, "0");
    orologioTesto.textContent = `${minuti}:${secondi}`;           // es. 75 → "1:15"
  }


  /* =================================================================
     9. FINE PARTITA
     vinto è true se sono state trovate tutte le coppie in tempo.
     ================================================================= */
  async function finePartita(vinto) {
    clearInterval(orologio);
    bloccato = true;

    const millisecondi = momentoInizio !== null ? Math.round(performance.now() - momentoInizio) : null;

    titoloEsito.textContent = vinto ? "Hai vinto!" : "Tempo scaduto";
    testoEsito.textContent = vinto
      ? `Hai completato il Memory in ${formattaTempo(millisecondi)} con ${tentativi} tentativi.`
      : `Hai trovato ${coppieTrovate} coppie su ${LIVELLO.coppie}.`;
    finestraEsito.classList.add("active");

    /* avvisa le parti comuni: nella sfida conta i punti e propone il gioco successivo */
    GiochiSAT.fineGioco("memory", { completato: vinto, punti: vinto ? millisecondi : null });

    if (vinto) {
      tempoDaSalvare = { elapsed_ms: millisecondi, moves: tentativi, time_limit: LIVELLO.secondi };
      if (GiochiSAT.nome.get()) await salvaInClassifica();   // soprannome già scelto (es. nella sfida)
      else invitaInClassifica();
    } else {
      tempoDaSalvare = null;
      statoClassifica.textContent = "Il risultato entra in classifica solo completando tutte le coppie.";
    }

    await caricaClassifica();
  }

  /* millisecondi → "12,34 s" */
  function formattaTempo(ms) {
    if (ms == null) return "—";
    return (ms / 1000).toFixed(2).replace(".", ",") + " s";
  }


  /* =================================================================
     10. CLASSIFICA ONLINE
     Facoltativa: il soprannome si chiede solo a fine partita, a chi vince
     e vuole entrare in classifica. Nella sfida è nascosta.
     ================================================================= */

  /* Il database è configurato? (in assets/config.js) */
  function databasePronto() {
    return DATABASE_URL.startsWith("https://") &&
           !DATABASE_URL.includes("INSERISCI_") &&
           !DATABASE_CHIAVE.includes("INSERISCI_");
  }

  /* Le intestazioni che il database chiede a ogni richiesta. */
  function intestazioni(altre = {}) {
    return { apikey: DATABASE_CHIAVE, Authorization: `Bearer ${DATABASE_CHIAVE}`, ...altre };
  }

  /* Pulsante "Entra in classifica" per chi non ha ancora un soprannome. */
  function invitaInClassifica() {
    const pulsante = document.createElement("button");
    pulsante.type = "button";
    pulsante.className = "secondary";
    pulsante.textContent = "Entra in classifica";
    pulsante.addEventListener("click", async () => {
      const soprannome = await GiochiSAT.nome.chiedi({
        titolo: "Entra in classifica",
        testo: "Scegli un soprannome di fantasia, non il tuo nome vero: comparirà nella classifica pubblica."
      });
      if (soprannome) {
        await salvaInClassifica();
        await caricaClassifica();
      }
    });
    statoClassifica.replaceChildren("Vuoi comparire in classifica? ", pulsante);
  }

  /* Salva il risultato in attesa, con il soprannome scelto. */
  async function salvaInClassifica() {
    const soprannome = GiochiSAT.nome.get();
    if (!tempoDaSalvare || !soprannome) return;
    const risultato = { nickname: soprannome, ...tempoDaSalvare };
    tempoDaSalvare = null;

    if (!databasePronto()) {
      statoClassifica.textContent = "Classifica non ancora collegata al database.";
      return;
    }
    statoClassifica.textContent = "Salvataggio del risultato…";
    try {
      const risposta = await fetch(`${DATABASE_URL}/rest/v1/${TABELLA}`, {
        method: "POST",
        headers: intestazioni({ "Content-Type": "application/json", Prefer: "return=minimal" }),
        body: JSON.stringify(risultato)
      });
      if (!risposta.ok) throw new Error(await risposta.text());
      statoClassifica.textContent = "Risultato salvato nella classifica.";
    } catch (errore) {
      console.error(errore);
      statoClassifica.textContent = "Non è stato possibile salvare il risultato. Verifica la connessione.";
    }
  }

  /* Legge i 10 tempi migliori per questa difficoltà e li mostra,
     tenendo solo il risultato migliore di ogni soprannome. */
  async function caricaClassifica() {
    if (!databasePronto()) {
      elencoClassifica.innerHTML = "<li>Database non ancora configurato.</li>";
      return;
    }

    titoloClassifica.textContent = `Classifica ${NOME_LIVELLO} — migliori tempi`;
    elencoClassifica.innerHTML = "<li>Caricamento…</li>";

    try {
      const parametri = new URLSearchParams({
        select: "nickname,elapsed_ms,moves,time_limit",
        time_limit: `eq.${LIVELLO.secondi}`,      // solo la difficoltà giocata (riconosciuta dai secondi)
        order: "elapsed_ms.asc",
        limit: "10"
      });
      const risposta = await fetch(`${DATABASE_URL}/rest/v1/${TABELLA}?${parametri}`, { headers: intestazioni() });
      if (!risposta.ok) throw new Error(await risposta.text());
      const righe = await risposta.json();

      if (!righe.length) {
        elencoClassifica.innerHTML = "<li>Nessun risultato ancora per questa modalità.</li>";
        return;
      }

      /* il risultato migliore di ogni soprannome (meno tempo, a pari tempo meno tentativi) */
      const migliori = new Map();
      for (const riga of righe) {
        const chiave = riga.nickname.trim().toLowerCase();
        const attuale = migliori.get(chiave);
        if (!attuale || riga.elapsed_ms < attuale.elapsed_ms ||
            (riga.elapsed_ms === attuale.elapsed_ms && riga.moves < attuale.moves)) {
          migliori.set(chiave, riga);
        }
      }
      const classifica = [...migliori.values()]
        .sort((a, b) => a.elapsed_ms - b.elapsed_ms || a.moves - b.moves)
        .slice(0, 10);

      elencoClassifica.innerHTML = "";
      for (const riga of classifica) {
        const voce = document.createElement("li");
        const nome = document.createElement("span");
        nome.textContent = `${riga.nickname} · ${riga.moves} tentativi`;
        const tempo = document.createElement("strong");
        tempo.textContent = formattaTempo(riga.elapsed_ms);
        voce.append(nome, tempo);
        elencoClassifica.appendChild(voce);
      }
    } catch (errore) {
      console.error(errore);
      elencoClassifica.innerHTML = "<li>Classifica temporaneamente non disponibile.</li>";
    }
  }
})();
