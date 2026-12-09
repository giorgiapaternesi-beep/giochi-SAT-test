/* =====================================================================
   PAROLE IN ORBITA – Giochi SAT
   Trascina il dito su lettere vicine (anche in diagonale) per formare
   parole italiane di almeno 3 lettere, prima che finisca il tempo.
   Le parole su ambiente e satelliti hanno la fogliolina 🌿.

   Il vocabolario italiano è in assets/parole-italiane-giochisat.js.
   La difficoltà (griglia 4×4 o 5×5, secondi) si sceglie con le parti
   comuni dei Giochi SAT: assets/config.js → livelli → "parole-in-orbita".

   INDICE
     1. Impostazioni        parole ambientali, griglie, punti
     2. Elementi della pagina e stato della partita
     3. Orologio
     4. Il percorso sulle lettere
     5. Controllare la parola
     6. Parole trovate e punti
     7. Trascinare il dito (o il mouse)
     8. Nuova partita
     9. Fine partita
    10. Comandi e avvio
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI
     ================================================================= */

  /* Parole su ambiente, satelliti e ARPA: valgono anche se mancano nel
     vocabolario e hanno la fogliolina. A fine partita il gioco suggerisce
     quelle che si potevano formare nella griglia. */
  const PAROLE_AMBIENTALI = `SATELLITE ORBITA SENSORE RADAR LASER OTTICO BANDA SPETTRO PIXEL SCENA IMMAGINE SEGNALE RADIANZA RIFLETTANZA RISOLUZIONE CALIBRAZIONE PASSAGGIO TELEMETRIA ANTENNA PIANETA SPAZIO POSIZIONE VOLO MISSIONE SENTINEL COPERNICUS LANDSAT MODIS METEOSAT PRISMA SAR ESA ASI NASA COSTELLAZIONE MOSAICO MAPPA CARTA RASTER VETTORE GEODATO GIS ALGORITMO MODELLO INDICE ARCHIVIO OPENDATA CLASSIFICAZIONE SEGMENTAZIONE GEOREFERENZA COORDINATA LATITUDINE LONGITUDINE QUOTA SCALA TERRA SUOLO BOSCO FORESTA PRATO COLTURA CAMPO CITTA COSTA SPIAGGIA ISOLA VALLE MONTE HABITAT PAESAGGIO TERRITORIO VEGETAZIONE URBANO AGRICOLO ACQUA FIUME LAGO MARE FALDA SORGENTE TORRENTE FOCE ESTUARIO LAGUNA INVASO DIGA BACINO PORTATA PIOGGIA TORBIDITA CLOROFILLA BALNEAZIONE SCARICO REFLUO ARIA ATMOSFERA SMOG OZONO POLVERE AEROSOL EMISSIONE CAMINO TRAFFICO VENTO BREZZA NUBE METEO INQUINANTE DISPERSIONE CENTRALINA PREVISIONE QUALITA DEPOSIZIONE CLIMA CALORE GELO NEVE SICCITA ALLUVIONE INCENDIO FRANA EROSIONE RISCHIO PERICOLO EMERGENZA TEMPESTA GRANDINE ONDATA SECCO MITIGAZIONE ADATTAMENTO RESILIENZA VULCANO RIFIUTO DISCARICA RICICLO IMPIANTO INDUSTRIA BONIFICA AMIANTO FANGO PERCOLATO COMPOST RUMORE ODORE PRESSIONE IMPATTO CONTROLLO ISPEZIONE PRELIEVO CAMPIONE CONTAMINANTE DEPURATORE RADIAZIONE RADIOATTIVITA ONDA FREQUENZA DECIBEL SUONO LUCE ENERGIA MAGNETICO ELETTRICO RAGGIO MICROONDA TERMICO MISURATORE NATURA SPECIE FAUNA FLORA ALBERO ECOSISTEMA BIODIVERSITA SALUTE TUTELA PREVENZIONE PROTEZIONE SOSTENIBILE AMBIENTE CONSERVAZIONE BIOLOGICO ECOLOGIA RISORSA EQUILIBRIO VERDE VITA ARPA LAZIO MONITORAGGIO ANALISI MISURA DATO RETE STAZIONE LABORATORIO TECNICO RICERCA RAPPORTO INDICATORE CAMPAGNA VERIFICA PARERE NORMA CARTOGRAFIA SORVEGLIANZA`.split(" ");

  /* Le griglie: una stringa per riga di lettere.
     "base" = griglie 4×4, "advanced" = griglie 5×5. */
  const GRIGLIE = {
    base: [
      ["AREO", "ESIN", "TRAS", "ULOC"], ["OSEC", "ETAM", "RRPT", "FOAP"], ["LCTT", "OAIO", "RSRM", "UETA"], ["ORAT", "ISEU", "AOTV", "LNEM"],
      ["ONEL", "IGAR", "GSEP", "ORSA"], ["ORAR", "ISER", "ATOC", "CLFC"], ["PEAC", "CRSU", "IOTO", "FALV"], ["ENAS", "OREL", "ISOF", "ZATC"]
    ],
    advanced: [
      ["TPRRC", "CAEOE", "PMSTF", "RIISA", "VEONE"], ["NTEAS", "EULRC", "RATOR", "ROSTE", "PIEPM"], ["ONIOT", "CMPAN", "IARES", "LSRTO", "FOMEA"], ["MPRTA", "IEOAT", "VSIDC", "ISNOI", "ATECN"],
      ["EPSID", "RSIOP", "OANMI", "ETEAE", "RTRVC"], ["ETOPI", "ANIMS", "EGASE", "TROCA", "ICFLO"], ["OLACA", "EDOTI", "MGNRT", "AIAEP", "NLCSO"], ["ATERR", "RSATE", "PLDNR", "OAIAO", "TSZIP"]
    ]
  };

  const AMBIENTALI = new Set(PAROLE_AMBIENTALI);
  const PAROLE_VALIDE = new Set([...(window.GIOCHISAT_ITALIAN_WORDS || []), ...PAROLE_AMBIENTALI]);

  /* difficoltà scelta (assets/config.js → livelli → "parole-in-orbita") */
  const LIVELLO = GiochiSAT.difficolta.parametri("parole-in-orbita") || { griglia: "base", secondi: 90 };
  const secondiDiGioco = () => LIVELLO.secondi || (tipo === "base" ? 90 : 120);

  /* punti per lunghezza: 3 lettere 1, 4 → 2, 5 → 3, 6 → 5, 7 → 8, 8 → 12, poi +2 per ogni lettera */
  function puntiParola(parola) {
    const l = parola.length;
    if (l === 3) return 1;
    if (l === 4) return 2;
    if (l === 5) return 3;
    if (l === 6) return 5;
    if (l === 7) return 8;
    return 12 + (l - 8) * 2;
  }


  /* =================================================================
     2. ELEMENTI DELLA PAGINA E STATO DELLA PARTITA
     ================================================================= */
  const elemento = (id) => document.getElementById(id);
  const griglia = elemento("board");
  const parolaInCorso = elemento("current");
  const messaggio = elemento("feedback");

  let tipo = "base";          // "base" (4×4) o "advanced" (5×5)
  let lettere = [];           // le lettere della griglia, riga per riga
  let lato = 4;               // lettere per lato
  let suggerite = [];         // parole ambientali che si possono formare in questa griglia
  let trovate = new Set();
  let percorso = [];          // le caselle toccate finora (numeri da 0)
  let trascinando = false;
  let partita = false;        // true dopo il primo tocco (parte l'orologio)
  let finita = false;
  let scadenza = 0;           // quando finisce il tempo
  let intervallo = null;      // aggiornamento dell'orologio
  const ultimaGriglia = { base: -1, advanced: -1 };   // per non riproporre subito la stessa griglia


  /* =================================================================
     3. OROLOGIO
     Parte al primo tocco sulla griglia e va all'indietro.
     ================================================================= */

  /* secondi → "mm:ss" */
  function formatta(secondi) {
    return String(Math.floor(secondi / 60)).padStart(2, "0") + ":" + String(secondi % 60).padStart(2, "0");
  }

  function avviaOrologio() {
    if (partita || finita) return;
    partita = true;
    scadenza = Date.now() + secondiDiGioco() * 1000;
    window.GiochiSATStats?.recordPlay("parole-in-orbita");   // conteggio anonimo delle partite
    intervallo = setInterval(aggiornaOrologio, 200);
  }

  function aggiornaOrologio() {
    const rimasti = Math.max(0, Math.ceil((scadenza - Date.now()) / 1000));
    elemento("time").textContent = formatta(rimasti);
    if (!rimasti) finePartita();
  }


  /* =================================================================
     4. IL PERCORSO SULLE LETTERE
     ================================================================= */

  /* colora le lettere scelte, scrive la parola e disegna la linea */
  function disegnaPercorso() {
    [...griglia.children].forEach((casella, i) => casella.classList.toggle("selected", percorso.includes(i)));

    const parola = percorso.map((i) => lettere[i]).join("");
    parolaInCorso.textContent = parola || "Trascina sulle lettere";
    parolaInCorso.classList.toggle("placeholder", !parola);

    /* la linea passa per il centro di ogni casella (coordinate da 0 a 100) */
    const punti = percorso.map((i) => {
      const riga = Math.floor(i / lato), colonna = i % lato;
      return `${(colonna + .5) * 100 / lato},${(riga + .5) * 100 / lato}`;
    });
    elemento("line").setAttribute("points", punti.join(" "));
  }

  /* aggiunge una casella al percorso, se è vicina all'ultima e non è già usata;
     tornare sulla penultima casella toglie l'ultima (ripensamento) */
  function aggiungiCasella(i) {
    if (percorso.length) {
      const ultima = percorso[percorso.length - 1];
      const riga1 = Math.floor(ultima / lato), colonna1 = ultima % lato;
      const riga2 = Math.floor(i / lato), colonna2 = i % lato;
      if (percorso.length > 1 && i === percorso[percorso.length - 2]) {
        percorso.pop();
        disegnaPercorso();
        return;
      }
      const lontana = Math.abs(riga1 - riga2) > 1 || Math.abs(colonna1 - colonna2) > 1;
      if (percorso.includes(i) || lontana) return;
    }
    percorso.push(i);
    disegnaPercorso();
  }

  /* la parola si può formare nella griglia? (prova tutti i percorsi) */
  function siPuoFormare(parola) {
    const usata = Array(lato * lato).fill(false);
    function prova(i, k) {                       // la casella i va bene come k-esima lettera?
      if (lettere[i] !== parola[k]) return false;
      if (k === parola.length - 1) return true;
      usata[i] = true;
      const riga = Math.floor(i / lato), colonna = i % lato;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const r = riga + dr, c = colonna + dc, j = r * lato + c;
          if (r >= 0 && r < lato && c >= 0 && c < lato && !usata[j] && prova(j, k + 1)) {
            usata[i] = false;
            return true;
          }
        }
      }
      usata[i] = false;
      return false;
    }
    for (let i = 0; i < lettere.length; i++) if (prova(i, 0)) return true;
    return false;
  }


  /* =================================================================
     5. CONTROLLARE LA PAROLA (quando si alza il dito)
     ================================================================= */
  function scriviMessaggio(testo, buono = false) {
    messaggio.textContent = testo;
    messaggio.classList.toggle("ok", buono);
  }

  function controllaParola() {
    if (!percorso.length) return;
    const parola = percorso.map((i) => lettere[i]).join("");
    percorso = [];
    disegnaPercorso();

    if (parola.length < 3) { scriviMessaggio("Le parole devono avere almeno 3 lettere."); return; }
    if (!PAROLE_VALIDE.has(parola)) { scriviMessaggio(`${parola} non è riconosciuta come parola italiana.`); return; }
    if (trovate.has(parola)) { scriviMessaggio(`${parola} è già stata trovata.`); return; }

    trovate.add(parola);
    const ambientale = AMBIENTALI.has(parola);
    scriviMessaggio(`Ottimo! ${parola}: +${puntiParola(parola)} punti${ambientale ? " · parola ambientale 🌿" : ""}`, true);
    mostraTrovate();
  }


  /* =================================================================
     6. PAROLE TROVATE E PUNTI
     ================================================================= */
  function puntiTotali() {
    return [...trovate].reduce((somma, parola) => somma + puntiParola(parola), 0);
  }

  /* elenco delle parole trovate (le più lunghe prima) e punteggio */
  function mostraTrovate() {
    const elenco = [...trovate].sort((a, b) => b.length - a.length || a.localeCompare(b));
    elemento("foundCount").textContent = `${elenco.length} ${elenco.length === 1 ? "parola" : "parole"}`;
    elemento("found").innerHTML = elenco.length
      ? elenco.map((parola) => {
          const ambientale = AMBIENTALI.has(parola);
          return `<span class="chip${ambientale ? " env" : ""}">${ambientale ? "🌿 " : ""}${parola}</span>`;
        }).join("")
      : '<span class="empty">Nessuna parola trovata</span>';
    elemento("score").textContent = puntiTotali();
  }


  /* =================================================================
     7. TRASCINARE IL DITO (o il mouse)
     Si preme su una lettera, si trascina sulle altre, si alza il dito.
     Durante il trascinamento la griglia "cattura" il puntatore, così
     si sa sempre su quale lettera si trova.
     ================================================================= */
  function casellaNelPunto(x, y) {
    const sotto = document.elementFromPoint(x, y);
    return sotto && sotto.closest && sotto.closest(".cell");
  }

  function iniziaTrascinamento(i, evento) {
    if (finita) return;
    avviaOrologio();
    trascinando = true;
    percorso = [];
    aggiungiCasella(i);
    try { griglia.setPointerCapture(evento.pointerId); } catch (_) { /* non tutti i dispositivi lo permettono */ }
  }

  griglia.addEventListener("pointermove", (evento) => {
    if (!trascinando) return;
    const casella = casellaNelPunto(evento.clientX, evento.clientY);
    if (casella && casella.parentElement === griglia) aggiungiCasella(Number(casella.dataset.i));
    evento.preventDefault();                     // niente scorrimento della pagina
  }, { passive: false });

  griglia.addEventListener("pointerup", (evento) => {
    if (!trascinando) return;
    trascinando = false;
    try { griglia.releasePointerCapture(evento.pointerId); } catch (_) { /* come sopra */ }
    controllaParola();
  });

  /* trascinamento interrotto dal dispositivo (es. una chiamata): si annulla */
  griglia.addEventListener("pointercancel", () => {
    trascinando = false;
    percorso = [];
    disegnaPercorso();
  });


  /* =================================================================
     8. NUOVA PARTITA
     ================================================================= */

  /* sceglie una griglia a caso, diversa dall'ultima giocata */
  function scegliGriglia() {
    const elenco = GRIGLIE[tipo];
    let k;
    do {
      k = Math.floor(Math.random() * elenco.length);
    } while (elenco.length > 1 && k === ultimaGriglia[tipo]);
    ultimaGriglia[tipo] = k;
    lettere = elenco[k].join("").split("");
    lato = elenco[k].length;
    suggerite = PAROLE_AMBIENTALI.filter(siPuoFormare).sort((a, b) => b.length - a.length || a.localeCompare(b));
  }

  function nuovaPartita() {
    if (intervallo) clearInterval(intervallo);
    intervallo = null;
    trovate = new Set();
    percorso = [];
    partita = false;
    finita = false;
    scegliGriglia();

    /* crea una casella per lettera */
    griglia.innerHTML = "";
    griglia.style.gridTemplateColumns = `repeat(${lato},1fr)`;
    griglia.setAttribute("aria-label", `Griglia di lettere ${lato} per ${lato}`);
    lettere.forEach((lettera, i) => {
      const casella = document.createElement("button");
      casella.type = "button";
      casella.className = "cell";
      casella.dataset.i = i;
      casella.textContent = lettera;
      casella.setAttribute("role", "gridcell");
      casella.setAttribute("aria-label", lettera);
      casella.addEventListener("pointerdown", (evento) => {
        evento.preventDefault();
        iniziaTrascinamento(i, evento);
      });
      griglia.appendChild(casella);
    });

    elemento("levelLabel").textContent = tipo === "base" ? "Livello base · 4×4" : "Livello avanzato · 5×5";
    elemento("time").textContent = formatta(secondiDiGioco());
    elemento("score").textContent = "0";
    scriviMessaggio("");
    mostraTrovate();
    disegnaPercorso();
    elemento("result").classList.add("hidden");
  }


  /* =================================================================
     9. FINE PARTITA (tempo scaduto)
     ================================================================= */
  function finePartita() {
    if (finita) return;
    finita = true;
    if (intervallo) clearInterval(intervallo);
    intervallo = null;
    trascinando = false;
    percorso = [];
    disegnaPercorso();

    const punti = puntiTotali();
    const elencoTrovate = [...trovate].sort();
    const mancate = suggerite.filter((parola) => !trovate.has(parola));
    const nome = elencoTrovate.length === 1 ? "parola" : "parole";
    elemento("resultText").textContent = `Hai ottenuto ${punti} punti trovando ${elencoTrovate.length} ${nome}.`;
    elemento("resultFound").textContent = elencoTrovate.length ? elencoTrovate.join(" · ") : "Nessuna";
    elemento("resultMissed").textContent = mancate.length ? mancate.join(" · ") : "Le hai trovate tutte!";
    elemento("result").classList.remove("hidden");

    /* avvisa le parti comuni: nella sfida conta i punti e propone il gioco successivo */
    GiochiSAT.fineGioco("parole-in-orbita", { punti: punti, giuste: trovate.size });
  }


  /* =================================================================
     10. COMANDI E AVVIO
     ================================================================= */
  elemento("rules").addEventListener("click", () => elemento("rulesPanel").classList.remove("hidden"));     // "Istruzioni"
  elemento("closeRules").addEventListener("click", () => elemento("rulesPanel").classList.add("hidden"));   // "Ho capito"
  elemento("again").addEventListener("click", nuovaPartita);                                                // "Gioca ancora"

  tipo = LIVELLO.griglia;
  nuovaPartita();
})();
