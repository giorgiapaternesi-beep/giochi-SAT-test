/* =====================================================================
   QUIZZONE – Giochi SAT
   Cinque domande pescate a sorpresa; dopo ogni risposta compare la
   spiegazione.

   Le domande NON stanno qui: sono in assets/quiz/domande.txt (istruzioni
   in cima a quel file) e le legge assets/js/domande.js. Quante domande
   facili, normali e difficili pescare per ogni difficoltà si decide in
   assets/config.js → livelli → "quiz-terra". Per controllare il file
   delle domande: quiz-terra/controllo/

   INDICE
     1. Impostazioni
     2. Strumenti
     3. Schermata iniziale
     4. Partita: pescare le domande e mostrarle
     5. Rispondere
     6. Risultato e coriandoli
     7. Comandi e avvio
   ===================================================================== */

(function () {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI
     ================================================================= */
  const ID = "quiz-terra";
  const Domande = window.GiochiSATDomande;      // lettura del file e scelta delle domande (assets/js/domande.js)

  /* colore dell'etichetta per ogni difficoltà di domanda */
  const COLORI = { facile: "var(--gs-verde)", normale: "var(--gs-giallo)", difficile: "var(--gs-rosa)" };

  /* Difficoltà della partita (assets/config.js → livelli → "quiz-terra"):
     domande = quante domande pescare per ogni difficoltà;
     secondi = tempo per ogni domanda (0 = senza tempo). */
  const LIVELLO = GiochiSAT.difficolta.parametri(ID) || { domande: { facile: 1, normale: 3, difficile: 1 }, secondi: 0 };
  const QUANTE = LIVELLO.domande || {};

  /* coriandoli: colori dei Giochi SAT */
  const COLORI_CORIANDOLI = ["#FFC93C", "#2ED3A0", "#4F7DFF", "#FF5C8A", "#5CC8FF"];


  /* =================================================================
     2. STRUMENTI E STATO DELLA PARTITA
     ================================================================= */
  const elemento = (id) => document.getElementById(id);

  let tutteLeDomande = [];   // tutte le domande valide lette dal file
  let partita = [];          // le domande di questa partita: { domanda, risposte (mescolate), scelta }
  let indice = 0;            // la domanda di adesso (0 = la prima)
  let giuste = 0;            // risposte giuste finora
  let risposto = false;      // true dopo aver risposto alla domanda di adesso
  let tempo = { ferma() {} };// il conto alla rovescia della domanda (se c'è)

  /* testo sicuro da mettere nella pagina, con **parole** in grassetto */
  function testoConGrassetto(testo) {
    return GiochiSAT.testo(testo).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  }

  /* quante domande in tutto, sommando le difficoltà */
  function quanteInTutto() {
    return Domande.LIVELLI.reduce((somma, livello) => somma + (Number(QUANTE[livello]) || 0), 0);
  }

  /* mostra una schermata ("inizio", "gioco" o "fine") e nasconde le altre */
  function mostraSolo(id) {
    for (const schermata of ["inizio", "gioco", "fine"]) elemento(schermata).hidden = schermata !== id;
    window.scrollTo({ top: 0 });
  }


  /* =================================================================
     3. SCHERMATA INIZIALE
     Le "pastiglie" dicono quante domande, di che tipo e quanto tempo:
     es. "5 domande", "1 facile · 3 normali · 1 difficile", "Senza tempo".
     ================================================================= */
  function preparaInizio() {
    const miscela = Domande.LIVELLI
      .filter((livello) => QUANTE[livello])
      .map((livello) => QUANTE[livello] + " " + Domande.plurale(livello, QUANTE[livello]));
    const voci = [
      Math.min(quanteInTutto(), tutteLeDomande.length) + " domande",
      miscela.join(" · "),
      LIVELLO.secondi ? LIVELLO.secondi + " secondi a domanda" : "Senza tempo"
    ];
    elemento("chips").innerHTML = voci.map((voce) => "<li>" + GiochiSAT.testo(voce) + "</li>").join("");

    elemento("via").disabled = false;
    elemento("via").textContent = "Inizia il quiz";
  }


  /* =================================================================
     4. PARTITA
     ================================================================= */

  /* Pesca le domande, azzera il punteggio e mostra la prima. */
  function inizia() {
    window.GiochiSATStats?.recordPlay(ID);       // conteggio anonimo delle partite
    partita = Domande.pesca(tutteLeDomande, QUANTE).map((domanda) => ({
      domanda,
      risposte: Domande.mescola(domanda.risposte),
      scelta: null
    }));
    indice = 0;
    giuste = 0;
    elemento("passi").innerHTML = partita.map(() => "<li></li>").join("");   // un trattino per domanda
    mostraSolo("gioco");
    mostraDomanda();
  }

  /* Scrive la domanda di adesso e crea un pulsante per ogni risposta. */
  function mostraDomanda() {
    risposto = false;
    const turno = partita[indice];
    const domanda = turno.domanda;

    [...elemento("passi").children].forEach((trattino, i) => trattino.classList.toggle("qz-ora", i === indice));
    elemento("tag").textContent = Domande.nome(domanda.livello);
    elemento("tag").style.setProperty("--c", COLORI[domanda.livello]);
    elemento("numero").textContent = "Domanda " + (indice + 1) + " di " + partita.length;
    elemento("domanda").textContent = domanda.testo;

    const contenitore = elemento("risposte");
    contenitore.innerHTML = "";
    turno.risposte.forEach((risposta, i) => {
      const pulsante = document.createElement("button");
      pulsante.type = "button";
      pulsante.className = "qz-risposta";
      /* numero · testo della risposta · spazio per ✓ o ✕ */
      pulsante.innerHTML = '<span class="qz-n">' + (i + 1) + '</span><span></span><span class="qz-segno" aria-hidden="true"></span>';
      pulsante.children[1].textContent = risposta.testo;
      pulsante.addEventListener("click", () => rispondi(i));
      contenitore.appendChild(pulsante);
    });

    elemento("esito").hidden = true;
    elemento("avanti").hidden = true;
    elemento("avanti").textContent = indice === partita.length - 1 ? "Vedi il risultato" : "Avanti";

    /* conto alla rovescia (se la difficoltà lo prevede): a zero conta come risposta sbagliata */
    tempo.ferma();
    tempo = GiochiSAT.contoAllaRovescia(LIVELLO.secondi, elemento("tempo"), () => rispondi(-1));
  }

  function avanti() {
    if (indice < partita.length - 1) {
      indice++;
      mostraDomanda();
      elemento("domanda").scrollIntoView({ block: "nearest" });
    } else {
      fine();
    }
  }


  /* =================================================================
     5. RISPONDERE
     i = numero della risposta scelta (0 = la prima); -1 = tempo scaduto.
     Colora le risposte, segna il trattino e mostra la spiegazione.
     ================================================================= */
  function rispondi(i) {
    if (risposto) return;                        // si risponde una volta sola
    risposto = true;
    tempo.ferma();

    const turno = partita[indice];
    const giusto = i >= 0 && turno.risposte[i].giusta;
    turno.scelta = i;
    if (giusto) giuste++;

    [...elemento("risposte").children].forEach((pulsante, k) => {
      pulsante.disabled = true;
      if (turno.risposte[k].giusta) {
        pulsante.classList.add("qz-giusta");
        pulsante.lastChild.textContent = "✓";
      } else if (k === i) {
        pulsante.classList.add("qz-sbagliata");
        pulsante.lastChild.textContent = "✕";
      } else {
        pulsante.classList.add("qz-spenta");
      }
    });

    elemento("passi").children[indice].classList.add(giusto ? "qz-si" : "qz-no");
    elemento("esito").className = "qz-esito " + (giusto ? "qz-si" : "qz-no");
    elemento("esito-titolo").textContent = giusto ? "Giusto!" : (i < 0 ? "Tempo scaduto!" : "Non proprio…");
    elemento("esito-testo").innerHTML = turno.domanda.spiegazione ? testoConGrassetto(turno.domanda.spiegazione) : "";
    elemento("esito").hidden = false;
    elemento("avanti").hidden = false;
    elemento("avanti").focus({ preventScroll: true });
  }


  /* =================================================================
     6. RISULTATO E CORIANDOLI
     ================================================================= */
  function fine() {
    tempo.ferma();
    const quante = partita.length;
    const percentuale = quante ? giuste / quante : 0;

    /* titolo e messaggio in base a quante risposte giuste */
    let titolo, messaggio;
    if (percentuale === 1) {
      titolo = "Perfetto!";
      messaggio = "Hai risposto giusto a tutto: conosci i satelliti meglio di molti grandi!";
    } else if (percentuale >= 0.6) {
      titolo = "Bravo! Ne sai parecchio";
      messaggio = "Ottimo lavoro. Ancora un piccolo sforzo e fai il pieno!";
    } else if (percentuale >= 0.3) {
      titolo = "Buon inizio!";
      messaggio = "Hai imparato qualcosa di nuovo. Rigioca: le domande cambiano ogni volta.";
    } else {
      titolo = "Continua a provare!";
      messaggio = "Lo spazio è pieno di sorprese: rigioca e scoprirai come i satelliti aiutano la Terra.";
    }

    elemento("punti").textContent = giuste;
    elemento("totale").textContent = quante;
    elemento("fine-titolo").textContent = titolo;
    elemento("fine-testo").textContent = messaggio;

    /* riepilogo: ogni domanda con ✓ o ✕ e la risposta giusta */
    elemento("riepilogo").innerHTML = partita.map((turno) => {
      const giusto = turno.scelta >= 0 && turno.risposte[turno.scelta].giusta;
      const rispostaGiusta = turno.risposte.find((r) => r.giusta);
      return '<li><b class="qz-v ' + (giusto ? "qz-si" : "qz-no") + '" aria-label="' + (giusto ? "Giusta" : "Sbagliata") + '">' +
        (giusto ? "✓" : "✕") + "</b>" +
        "<span>" + GiochiSAT.testo(turno.domanda.testo) + "</span>" +
        "<small>Risposta giusta: " + GiochiSAT.testo(rispostaGiusta.testo) + "</small></li>";
    }).join("");

    mostraSolo("fine");
    if (percentuale >= 0.6) coriandoli();

    /* avvisa le parti comuni: nella sfida conta i punti e propone il gioco successivo */
    GiochiSAT.fineGioco(ID, { punti: giuste, giuste: giuste, totale: partita.length });
  }

  /* 80 coriandoli che cadono dall'alto con colore, posizione e velocità a caso */
  function coriandoli() {
    if (GiochiSAT.movimentoRidotto) return;
    const scatola = elemento("coriandoli");
    scatola.innerHTML = "";
    for (let k = 0; k < 80; k++) {
      const coriandolo = document.createElement("i");
      coriandolo.style.left = Math.random() * 100 + "vw";
      coriandolo.style.background = COLORI_CORIANDOLI[k % COLORI_CORIANDOLI.length];
      coriandolo.style.animationDuration = (2.2 + Math.random() * 1.8) + "s";
      coriandolo.style.animationDelay = Math.random() * 0.5 + "s";
      scatola.appendChild(coriandolo);
    }
    setTimeout(() => { scatola.innerHTML = ""; }, 4800);   // finita la caduta, si tolgono
  }


  /* =================================================================
     7. COMANDI E AVVIO
     ================================================================= */
  elemento("via").addEventListener("click", inizia);        // "Inizia il quiz"
  elemento("avanti").addEventListener("click", avanti);     // "Avanti" / "Vedi il risultato"
  elemento("ancora").addEventListener("click", inizia);     // "Gioca ancora"

  /* da tastiera: i numeri 1, 2, 3… scelgono la risposta */
  document.addEventListener("keydown", (evento) => {
    if (elemento("gioco").hidden || evento.altKey || evento.ctrlKey || evento.metaKey) return;
    const numero = parseInt(evento.key, 10);
    if (!risposto && numero >= 1 && numero <= partita[indice].risposte.length) rispondi(numero - 1);
  });

  /* legge il file delle domande; finché non è pronto il pulsante dice "Caricamento…" */
  Domande.carica()
    .then((esito) => {
      tutteLeDomande = esito.domande;
      if (esito.errori.length) console.warn("Quizzone – domande ignorate (dettagli in quiz-terra/controllo/):", esito.errori);
      if (!tutteLeDomande.length) throw new Error("nessuna domanda valida");
      preparaInizio();
    })
    .catch(() => {
      elemento("via").textContent = "Inizia il quiz";
      elemento("errore").textContent = "Non riesco a caricare le domande. Controlla la connessione e ricarica la pagina.";
    });
})();
