/* =====================================================================
   GIOCHISAT – DOMANDE DEL QUIZZONE
   Legge assets/quiz/domande.txt (il formato è spiegato in cima al file)
   e pesca le domande di una partita. Lo usano:
     quiz-terra/            il gioco
     quiz-terra/controllo/  la pagina che controlla il file
   Da caricare dopo assets/js/giochisat.js.

     GiochiSATDomande.carica()                → Promise({ domande, errori })
     GiochiSATDomande.leggi(testo)            → { domande, errori }
     GiochiSATDomande.pesca(domande, quante)  → domande della partita
        quante = { facile: 3, normale: 2, difficile: 0 }

   INDICE
     1. Impostazioni e piccoli strumenti
     2. Lettura del file
     3. Domande di una partita
     4. Caricamento del file
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI E PICCOLI STRUMENTI
     ================================================================= */
  const FILE = "assets/quiz/domande.txt";
  const LIVELLI = ["facile", "normale", "difficile"];
  const NOMI = { facile: "Facile", normale: "Normale", difficile: "Difficile" };
  /* se una difficoltà non ha abbastanza domande, si pesca da queste, in ordine */
  const VICINE = {
    facile: ["normale", "difficile"],
    normale: ["facile", "difficile"],
    difficile: ["normale", "facile"]
  };

  const nome = (livello) => NOMI[livello] || livello;

  /* "facile" → "facili" quando n è diverso da 1 */
  const plurale = (livello, n) => Number(n) === 1 ? livello : livello.replace(/e$/, "i");

  /* copia mescolata di un elenco */
  function mescola(elenco) {
    const a = elenco.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }


  /* =================================================================
     2. LETTURA DEL FILE
       [facile] Testo della domanda      ← inizio di una domanda
       + risposta giusta
       - risposta sbagliata
       > spiegazione (facoltativa)
     Le domande scritte male vengono saltate e finiscono in "errori"
     con il numero di riga, così il gioco funziona comunque.
     ================================================================= */
  function leggi(testo) {
    const domande = [];
    const errori = [];
    let d = null;                                 // domanda che si sta leggendo

    const errore = (riga, messaggio) => errori.push({ riga, testo: messaggio });

    /* fine di una domanda: si controlla e si aggiunge all'elenco */
    function chiudi() {
      if (!d) return;
      const n = d.risposte.length;
      const giuste = d.risposte.filter((r) => r.giusta).length;
      if (d.scarta) { /* errore già segnalato */ }
      else if (!d.testo) errore(d.riga, "manca il testo della domanda");
      else if (n < 2) errore(d.riga, "servono almeno 2 risposte");
      else if (n > 4) errore(d.riga, `al massimo 4 risposte (ce ne sono ${n})`);
      else if (giuste === 0) errore(d.riga, "manca la risposta giusta: mettere + davanti");
      else if (giuste > 1) errore(d.riga, "c'è più di una risposta giusta (+)");
      else domande.push(d);
      d = null;
    }

    String(testo).replace(/^﻿/, "").split(/\r\n|\r|\n/).forEach((grezza, i) => {
      const riga = i + 1;
      const t = grezza.trim();
      if (!t || t.charAt(0) === "#") return;                              // righe vuote e note

      /* nuova domanda: [livello] testo */
      const inizio = t.match(/^\[([^\]]*)\]\s*(.*)$/);
      if (inizio) {
        chiudi();
        let livello = inizio[1].trim().toLowerCase();
        if (livello === "media") livello = "normale";
        d = { riga, livello, testo: inizio[2].trim(), risposte: [], spiegazione: "" };
        if (!LIVELLI.includes(livello)) {
          d.scarta = true;
          errore(riga, `difficoltà "${inizio[1].trim()}" sconosciuta: usare facile, normale o difficile`);
        }
        return;
      }
      if (!d) {
        errore(riga, "riga fuori da una domanda: ogni domanda inizia con [facile], [normale] o [difficile]");
        return;
      }

      const segno = t.charAt(0);
      const resto = t.slice(1).trim();
      if (segno === "+" || segno === "-" || segno === "–") {               // risposta (anche col trattino lungo)
        if (resto) d.risposte.push({ testo: resto, giusta: segno === "+" });
        else errore(riga, "risposta vuota");
      } else if (segno === ">") {                                           // spiegazione
        d.spiegazione += (d.spiegazione ? " " : "") + resto;
      } else if (!d.risposte.length && !d.spiegazione) {
        d.testo += (d.testo ? " " : "") + t;                                // domanda scritta su più righe
      } else {
        errore(riga, "riga non riconosciuta: le risposte iniziano con + o -, la spiegazione con >");
      }
    });
    chiudi();
    return { domande, errori };
  }


  /* =================================================================
     3. DOMANDE DI UNA PARTITA
     Prima quelle della difficoltà richiesta, poi (se non bastano)
     quelle della difficoltà più vicina. Restituite dalla più facile
     alla più difficile; l'ordine delle risposte lo mescola il gioco.
     ================================================================= */
  function pesca(domande, quante) {
    const gruppi = {};
    LIVELLI.forEach((l) => { gruppi[l] = mescola(domande.filter((d) => d.livello === l)); });

    let scelte = [];
    LIVELLI.forEach((l) => {
      const n = Number((quante || {})[l]) || 0;
      let prese = gruppi[l].splice(0, n);
      VICINE[l].forEach((v) => {
        if (prese.length < n) prese = prese.concat(gruppi[v].splice(0, n - prese.length));
      });
      scelte = scelte.concat(prese);
    });
    return scelte.sort((a, b) => LIVELLI.indexOf(a.livello) - LIVELLI.indexOf(b.livello));
  }


  /* =================================================================
     4. CARICAMENTO DEL FILE
     no-cache: dopo una modifica su GitHub le domande nuove arrivano
     subito (il browser chiede comunque al sito se il file è cambiato).
     ================================================================= */
  async function carica() {
    const risposta = await fetch(GiochiSAT.url(FILE), { cache: "no-cache" });
    if (!risposta.ok) throw new Error("HTTP " + risposta.status);
    return leggi(await risposta.text());
  }

  window.GiochiSATDomande = { FILE, LIVELLI, nome, plurale, leggi, pesca, mescola, carica };
})();
