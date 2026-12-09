/* =====================================================================
   MISSIONE SATELLITE – Giochi SAT
   Il satellite non "vede" i problemi: ne rileva le tracce. A ogni
   scansione mostra un dato (un'anomalia) e bisogna capire quale
   problema c'è dietro, scegliendo tra le risposte.

   La difficoltà (quante risposte tra cui scegliere, secondi per
   anomalia) si sceglie con le parti comuni dei Giochi SAT:
   assets/config.js → livelli → "missione-satellite".

   INDICE
     1. Impostazioni        le anomalie, difficoltà
     2. Stato della partita
     3. Punti sul globo e nuova missione
     4. Scansione
     5. Il dato e le risposte
     6. Rispondere
     7. Spiegazione e diario di bordo
     8. Resoconto finale e coriandoli
     9. Avvio
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI
     ================================================================= */

  /* Le anomalie, in ordine. Per ognuna:
       nome, ecosistema, colore = come compare nel diario e nel resoconto;
       x, y    = posizione del punto sul globo (disegno 600×300);
       dato    = immagine mostrata dal satellite (cartella immagini/);
       domanda, opzioni, corretta = la domanda e le risposte possibili;
       righe   = spiegazione che compare dopo la risposta giusta. */
  const ANOMALIE = [
    {
      nome: "Incendio boschivo", ecosistema: "Foreste", colore: "#f97316", x: 238, y: 110,
      dato: "immagini/incendio.svg",
      domanda: "Il satellite ha rilevato un'anomalia termica intensa e molto localizzata. Che cosa potrebbe esserci?",
      opzioni: ["Un incendio", "Un'isola di calore", "Un ghiacciaio"],
      corretta: "Un incendio",
      righe: [
        "Un punto molto caldo e piccolo di solito è un incendio.",
        "I sensori a infrarossi colgono il calore anche tra il fumo.",
        "L'isola di calore, invece, è più ampia e meno intensa."
      ]
    },
    {
      nome: "Aria inquinata", ecosistema: "Atmosfera", colore: "#7c3aed", x: 362, y: 110,
      dato: "immagini/aria-inquinata.svg",
      domanda: "Sopra una città il satellite misura tanto biossido di azoto (NO₂). Da cosa dipende di solito?",
      opzioni: ["Traffico e attività della città", "Un incendio", "Un'alluvione"],
      corretta: "Traffico e attività della città",
      righe: [
        "Tanto NO₂ segnala traffico e attività umane intense.",
        "Il satellite lo misura da come i gas assorbono la luce.",
        "Così si capisce dove l'aria è più inquinata."
      ]
    },
    {
      nome: "Isola di calore", ecosistema: "Città", colore: "#ef4444", x: 300, y: 168,
      dato: "immagini/isola-di-calore.svg",
      domanda: "La mappa della temperatura mostra una zona ampia, grande come una città, più calda dell'intorno. Che cos'è?",
      opzioni: ["Un'isola di calore urbana", "Un incendio", "Una deforestazione"],
      corretta: "Un'isola di calore urbana",
      righe: [
        "Un'area grande e più calda dell'intorno è un'isola di calore.",
        "Asfalto e cemento trattengono il calore del sole.",
        "Più alberi e parchi aiuterebbero a rinfrescarla."
      ]
    },
    {
      nome: "Deforestazione", ecosistema: "Foreste", colore: "#b45309", x: 250, y: 190,
      dato: "immagini/deforestazione.svg",
      domanda: "In una zona verde l'indice di vegetazione è crollato di colpo in un riquadro netto. Cosa può essere successo?",
      opzioni: ["Una deforestazione", "Un'alluvione", "Aria inquinata"],
      corretta: "Una deforestazione",
      righe: [
        "Se il verde sparisce di colpo, spesso è deforestazione.",
        "Il satellite confronta l'indice di vegetazione nel tempo.",
        "Anche un'alluvione può abbassarlo, ma solo per poco."
      ]
    },
    {
      nome: "Alluvione", ecosistema: "Fiumi", colore: "#2563eb", x: 350, y: 190,
      dato: "immagini/alluvione.svg",
      domanda: "Il radar vede una superficie liscia e scura (acqua) dove prima c'era terra asciutta. Che cosa sta succedendo?",
      opzioni: ["Un'alluvione", "Una deforestazione", "Un'isola di calore"],
      corretta: "Un'alluvione",
      righe: [
        "Acqua dove prima c'era terra significa allagamento.",
        "Il radar la vede anche di notte e tra le nuvole.",
        "Le mappe dell'acqua guidano chi presta soccorso."
      ]
    },
    {
      nome: "Ghiacci che si sciolgono", ecosistema: "Poli", colore: "#38bdf8", x: 300, y: 64,
      dato: "immagini/ghiacci.svg",
      domanda: "Ai poli la superficie bianca e riflettente si riduce anno dopo anno. Perché?",
      opzioni: ["I ghiacci si stanno sciogliendo", "Un incendio", "Aria inquinata"],
      corretta: "I ghiacci si stanno sciogliendo",
      righe: [
        "Meno superficie bianca vuol dire meno ghiaccio.",
        "Ogni anno il satellite misura quanto ne resta.",
        "È un segnale importante del riscaldamento del clima."
      ]
    }
  ];

  /* difficoltà: quante risposte mostrare (la giusta + sbagliate a caso)
     e secondi per anomalia (0 = senza tempo) */
  const LIVELLO = GiochiSAT.difficolta.parametri("missione-satellite") || { opzioni: 3, secondi: 0 };

  const trova = (selettore) => document.querySelector(selettore);
  const elemento = (id) => document.getElementById(id);

  /* mescola una copia dell'elenco (mescolamento di Fisher-Yates) */
  function mescola(elenco) {
    const copia = elenco.slice();
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  }


  /* =================================================================
     2. STATO DELLA PARTITA
     ================================================================= */
  let indice = 0;             // l'anomalia di adesso (0 = la prima)
  let trovate = 0;            // anomalie identificate
  let alPrimoColpo = 0;       // identificate senza sbagliare
  let sbagliato = false;      // in questa anomalia si è già sbagliato (o è scaduto il tempo)
  let finita = false;         // tutte identificate: il pulsante porta al resoconto
  let inAttesa = false;       // si aspetta una risposta
  let tempo = { ferma() {} }; // conto alla rovescia dell'anomalia (se c'è)


  /* =================================================================
     3. PUNTI SUL GLOBO E NUOVA MISSIONE
     ================================================================= */

  /* un punto per anomalia: alone, anello, centro, "?" e spunta (nascosta) */
  function preparaScena() {
    elemento("spots").innerHTML = ANOMALIE.map((a, i) => `
    <g class="spot" id="spot${i}" transform="translate(${a.x},${a.y})" style="--spot:${a.colore}">
      <circle class="halo" r="9"/><circle class="ring" r="9"/><circle class="core" r="5.5"/>
      <text class="qm" y="3" text-anchor="middle">?</text>
      <path class="chk" d="M-3 0 L-1 2.6 L4 -3.2"/>
    </g>`).join("");
    trova("#dots").innerHTML = ANOMALIE.map(() => "<i></i>").join("");   // un pallino per anomalia
    trova("#total").textContent = ANOMALIE.length;
  }

  function avviaMissione() {
    window.GiochiSATStats?.recordPlay("missione-satellite");   // conteggio anonimo delle partite
    indice = 0;
    trovate = 0;
    alPrimoColpo = 0;
    finita = false;
    inAttesa = false;
    trova("#count").textContent = "0";
    trova("#diario").innerHTML = "";
    trova("#detectBody").classList.add("hidden");
    trova("#detectEmpty").classList.remove("hidden");
    preparaScena();
    trova("#start").classList.add("hidden");
    trova("#end").classList.add("hidden");
    trova("#game").classList.remove("hidden");
    const pulsante = trova("#scanBtn");
    pulsante.disabled = false;
    pulsante.textContent = "Scansiona";
    trova("#scanhint").textContent = "Il satellite sorvola il pianeta…";
  }


  /* =================================================================
     4. SCANSIONE
     Il radar gira sul globo, il punto lampeggia; dopo 1,35 secondi
     compare il dato.
     ================================================================= */
  function scansiona() {
    if (finita) { resoconto(); return; }
    if (inAttesa) return;
    const pulsante = trova("#scanBtn");
    pulsante.disabled = true;
    pulsante.textContent = "Scansione…";
    trova("#scanhint").textContent = "Scansione dell'area in corso…";
    elemento("sweep").classList.add("on");
    elemento("spot" + indice).classList.add("scanning");
    setTimeout(() => {
      elemento("sweep").classList.remove("on");
      mostraDato(indice);
    }, 1350);
  }


  /* =================================================================
     5. IL DATO E LE RISPOSTE
     ================================================================= */

  /* le risposte da mostrare: la giusta più alcune sbagliate, in ordine casuale */
  function risposteDaMostrare(anomalia) {
    const sbagliate = mescola(anomalia.opzioni.filter((o) => o !== anomalia.corretta))
      .slice(0, Math.max(1, LIVELLO.opzioni - 1));
    return mescola([anomalia.corretta, ...sbagliate]);
  }

  function mostraDato(i) {
    const anomalia = ANOMALIE[i];
    trova("#detectEmpty").classList.add("hidden");
    trova("#detectBody").classList.remove("hidden");
    trova("#dimg").src = anomalia.dato;
    trova("#dimg").alt = "";
    trova("#dquestion").textContent = anomalia.domanda;
    trova("#reveal").classList.add("hidden");
    trova("#fb").className = "feedback";

    /* un pulsante per risposta: lettera (A, B, C) e testo */
    const contenitore = trova("#opts");
    contenitore.innerHTML = "";
    const lettere = ["A", "B", "C", "D"];
    risposteDaMostrare(anomalia).forEach((risposta, j) => {
      const pulsante = document.createElement("button");
      pulsante.className = "opt";
      pulsante.dataset.val = risposta;
      pulsante.innerHTML = `<span class="k">${lettere[j]}</span><span>${risposta}</span>`;
      pulsante.addEventListener("click", () => rispondi(risposta, pulsante));
      contenitore.appendChild(pulsante);
    });

    sbagliato = false;
    inAttesa = true;
    trova("#scanhint").textContent = "Anomalia rilevata: leggi il dato e scegli la causa.";

    /* conto alla rovescia (se la difficoltà lo prevede):
       a zero si mostra la risposta giusta, che non vale "al primo colpo" */
    tempo.ferma();
    tempo = GiochiSAT.contoAllaRovescia(LIVELLO.secondi, trova("#tempo-anomalia"), () => {
      if (!inAttesa) return;
      sbagliato = true;
      const giusta = [...trova("#opts").children].find((x) => x.dataset.val === anomalia.corretta);
      rispondi(anomalia.corretta, giusta);
    });
  }


  /* =================================================================
     6. RISPONDERE
     ================================================================= */
  function rispondi(risposta, pulsante) {
    if (!inAttesa) return;
    const anomalia = ANOMALIE[indice];

    if (risposta !== anomalia.corretta) {       // sbagliata: si può riprovare
      sbagliato = true;
      pulsante.classList.add("sbagliata");
      pulsante.disabled = true;
      scriviMessaggio("no", "Non proprio… guarda meglio il dato e riprova.");
      return;
    }

    /* giusta */
    inAttesa = false;
    tempo.ferma();
    trova("#tempo-anomalia").innerHTML = "";
    [...trova("#opts").children].forEach((x) => {
      x.disabled = true;
      x.classList.add(x.dataset.val === anomalia.corretta ? "giusta" : "dim");
    });
    scriviMessaggio("ok", sbagliato ? "Esatto, ci sei arrivato!" : "Esatto, al primo colpo!");

    /* il punto sul globo diventa del colore del problema, con un'onda */
    const punto = elemento("spot" + indice);
    punto.classList.remove("scanning");
    punto.classList.add("found", "pop");
    setTimeout(() => punto.classList.remove("pop"), 600);

    trova("#dots").children[indice].classList.add("on");
    trovate++;
    if (!sbagliato) alPrimoColpo++;
    trova("#count").textContent = trovate;
    aggiungiAlDiario(anomalia);
    mostraSpiegazione(anomalia);

    /* il pulsante passa all'anomalia successiva, o al resoconto */
    indice++;
    const pulsanteScansione = trova("#scanBtn");
    if (indice >= ANOMALIE.length) {
      finita = true;
      pulsanteScansione.textContent = "Vedi il resoconto";
      trova("#scanhint").textContent = "Tutte le anomalie sono state identificate.";
    } else {
      pulsanteScansione.textContent = "Scansiona la prossima area";
      trova("#scanhint").textContent = "Il satellite sorvola il pianeta…";
    }
    pulsanteScansione.disabled = false;
  }

  /* messaggio sotto le risposte: tipo "ok" (verde) o "no" (rosa) */
  function scriviMessaggio(tipo, testo) {
    const messaggio = trova("#fb");
    messaggio.className = "feedback show " + tipo;
    messaggio.textContent = testo;
  }


  /* =================================================================
     7. SPIEGAZIONE E DIARIO DI BORDO
     ================================================================= */
  function mostraSpiegazione(anomalia) {
    const riquadro = trova("#reveal");
    riquadro.classList.remove("hidden");
    riquadro.style.setProperty("--spot", anomalia.colore);
    const titolo = trova("#dtitle");
    titolo.textContent = anomalia.nome;
    titolo.style.color = anomalia.colore;
    mostraRighe(anomalia.righe);
  }

  /* le righe compaiono una ogni 0,9 secondi */
  function mostraRighe(righe) {
    const contenitore = trova("#dlines");
    contenitore.innerHTML = "";
    let i = 0;
    (function prossimaRiga() {
      if (i >= righe.length) return;
      const riga = document.createElement("div");
      riga.className = "line";
      riga.innerHTML = righe[i];
      contenitore.appendChild(riga);
      requestAnimationFrame(() => riga.classList.add("show"));   // fa partire la comparsa
      i++;
      setTimeout(prossimaRiga, 900);
    })();
  }

  function aggiungiAlDiario(anomalia) {
    const voce = document.createElement("span");
    voce.className = "chip";
    voce.innerHTML = `<span class="dot" style="background:${anomalia.colore}"></span>${anomalia.nome}`;
    trova("#diario").appendChild(voce);
  }


  /* =================================================================
     8. RESOCONTO FINALE E CORIANDOLI
     ================================================================= */
  function resoconto() {
    trova("#game").classList.add("hidden");
    trova("#end").classList.remove("hidden");
    trova("#punteggio").textContent = `Indovinate al primo colpo: ${alPrimoColpo}/${ANOMALIE.length}`;
    trova("#recap").innerHTML = ANOMALIE.map((a) => `
    <div class="r"><span class="d" style="background:${a.colore}"></span><b>${a.nome}</b><span>${a.ecosistema}</span></div>`).join("");
    coriandoli();
    window.scrollTo({ top: 0, behavior: "smooth" });

    /* avvisa le parti comuni: nella sfida conta i punti e propone il gioco successivo */
    GiochiSAT.fineGioco("missione-satellite", { punti: alPrimoColpo, giuste: alPrimoColpo, totale: ANOMALIE.length });
  }

  /* 90 coriandoli con colore, posizione, velocità e rotazione a caso */
  function coriandoli() {
    const scatola = trova("#confetti");
    scatola.innerHTML = "";
    const colori = ["#2f6bff", "#22c55e", "#facc15", "#fb7185", "#38bdf8"];
    for (let k = 0; k < 90; k++) {
      const coriandolo = document.createElement("i");
      coriandolo.style.left = Math.random() * 100 + "vw";
      coriandolo.style.background = colori[k % colori.length];
      coriandolo.style.animationDuration = (2.4 + Math.random() * 1.8) + "s";
      coriandolo.style.animationDelay = (Math.random() * .5) + "s";
      coriandolo.style.transform = "rotate(" + (Math.random() * 360) + "deg)";
      scatola.appendChild(coriandolo);
    }
    setTimeout(() => { scatola.innerHTML = ""; }, 4800);   // finita la caduta, si tolgono
  }


  /* =================================================================
     9. AVVIO
     ================================================================= */
  trova("#go").addEventListener("click", avviaMissione);      // "Avvia la missione"
  trova("#scanBtn").addEventListener("click", scansiona);     // "Scansiona" / "Vedi il resoconto"
  trova("#again").addEventListener("click", avviaMissione);   // "Rigioca"
})();
