/* =====================================================================
   RITMO SPETTRALE – Giochi SAT
   Le note scendono lungo le corsie: si preme il pulsante della corsia
   (toccando lo schermo o con il tasto) quando la nota lo raggiunge.
   Le corsie sono le bande di un sensore da satellite, e il loro numero
   lo decide la difficoltà (assets/config.js → livelli):
     facile     1 banda   sensore termico
     media      3 bande   sensore multispettrale (rosso, verde, blu)
     difficile  6 bande   sensore iperspettrale (dal rosso al viola)
   Le note gravi della musica cadono a sinistra (rosso, frequenza della
   luce più bassa), le acute a destra (viola), come su un pianoforte.

   Dopo la difficoltà si sceglie il brano: anche i brani sono facili,
   medi o difficili, e questo cambia solo quanto valgono i punti
   (config.js → punti → "ritmo-spettrale" → brani). Si perde se le note
   mancate superano la soglia della difficoltà (livelli → mancateMassime).
   Le note mancate non si sentono: la melodia la suona chi gioca.
   Le note lunghe (con la coda) si tengono premute fino in fondo: la
   coda conta come una nota in più, e se si lascia prima è mancata.

   Collegamenti con il resto del sito: difficoltà (sezione 1),
   statistiche (sezione 6), fine della partita (sezione 10).

   INDICE
     1. Impostazioni
     2. Elementi della pagina e piccoli strumenti
     3. Stato
     4. Scelta del brano
     5. Il campo: corsie e pulsanti
     6. Inizio della partita
     7. Ogni fotogramma: note che scendono e note mancate
     8. Comandi: tastiera e tocchi
     9. Giudizio di una nota (e delle note lunghe)
    10. Fine della partita
    11. Avvio
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI
     ================================================================= */
  const ID = "ritmo-spettrale";
  const CFG = window.GIOCHISAT_CONFIG || {};

  /* difficoltà scelta: quante bande e quante note si possono mancare */
  const LIVELLO = GiochiSAT.difficolta.parametri(ID) || { bande: 3, mancateMassime: 0.5 };
  const LIVELLO_ID = GiochiSAT.difficolta.di(ID);

  /* le bande del sensore: colore, nome e tasti (KeyboardEvent.code) */
  const BANDE = {
    1: [{ etichetta: "Infrarosso termico · 10,9 µm", colore: "#FF6D00", tasti: ["Space", "KeyF", "KeyJ"], nomeTasto: "Spazio" }],
    3: [
      { etichetta: "R · 665 nm", colore: "#FF4D5E", tasti: ["KeyF"], nomeTasto: "F" },
      { etichetta: "G · 560 nm", colore: "#3DDC84", tasti: ["Space"], nomeTasto: "Spazio" },
      { etichetta: "B · 490 nm", colore: "#4F7DFF", tasti: ["KeyJ"], nomeTasto: "J" }
    ],
    6: [
      { etichetta: "660", colore: "#EF4444", tasti: ["KeyS"], nomeTasto: "S" },
      { etichetta: "600", colore: "#FB923C", tasti: ["KeyD"], nomeTasto: "D" },
      { etichetta: "570", colore: "#FACC15", tasti: ["KeyF"], nomeTasto: "F" },
      { etichetta: "530", colore: "#4ADE80", tasti: ["KeyJ"], nomeTasto: "J" },
      { etichetta: "490", colore: "#22D3EE", tasti: ["KeyK"], nomeTasto: "K" },
      { etichetta: "430 nm", colore: "#8B5CF6", tasti: ["KeyL"], nomeTasto: "L" }
    ]
  };
  const bande = BANDE[LIVELLO.bande] || BANDE[3];

  /* misure del campo per numero di bande: lato dei pulsanti, spazio tra le corsie, linea dal fondo (px) */
  const MISURE = { 1: { d: 92, gap: 0, base: 118 }, 3: { d: 68, gap: 10, base: 110 }, 6: { d: 46, gap: 5, base: 100 } };
  const misure = MISURE[bande.length];

  /* tempi (secondi) */
  const PERFETTO = 0.07;               // scarto massimo per "Perfetto"
  const BENE = 0.14;                   // scarto massimo per "Bene"; oltre è mancata
  const LASCIA_PRIMA = 0.2;            // nota lunga: si può lasciare fino a tanto prima della fine
  const CADUTA = 1.8;                  // tempo di una nota dall'alto alla linea
  const ATTESA = 2.4;                  // dal via alla prima battuta del brano

  /* volumi */
  const VOLUME_MELODIA = 1;
  const VOLUME_AUTOMATICHE = 0.9;      // note troppo veloci per essere premute: quasi come la melodia
  const VOLUME_ACCOMPAGNAMENTO = 0.5;

  /* brani: nomi dei gruppi e moltiplicatori dei punti (config.js) */
  const GRUPPI = [
    { id: "facile", nome: "Brani facili", colore: "var(--gs-verde)" },
    { id: "medio", nome: "Brani medi", colore: "var(--gs-giallo)" },
    { id: "difficile", nome: "Brani difficili", colore: "var(--gs-rosa)" }
  ];
  const MOLTIPLICATORI = ((CFG.punti || {}).giochi || {})[ID]?.brani || { facile: 0.7, medio: 1, difficile: 1.3 };


  /* =================================================================
     2. ELEMENTI DELLA PAGINA E PICCOLI STRUMENTI
     ================================================================= */
  const elemento = (id) => document.getElementById(id);
  const schermate = { scelta: elemento("scelta"), partita: elemento("partita"), fine: elemento("fine") };
  const campo = elemento("campo");
  const pulsanteSuona = elemento("suona");
  const S = window.GiochiSATSuono;

  function mostra(nome) {
    for (const [chiave, el] of Object.entries(schermate)) el.classList.toggle("gs-nascosto", chiave !== nome);
    document.body.classList.toggle("r-in-partita", nome === "partita");
  }

  /* 0,7 → "0,7" */
  const virgola = (n) => String(n).replace(".", ",");

  /* 74 secondi → "1:14" */
  const minuti = (s) => GiochiSAT.mmss(s * 1000);

  /* punti come nella Sfida: valore del gioco × note prese × brano × difficoltà */
  function punti(prese, totale, moltiplicatore) {
    const base = GiochiSAT.punti.gioco({ id: ID, esito: "completato", giuste: prese, totale, moltiplicatore });
    return Math.round(base * GiochiSAT.punti.moltiplicatore(LIVELLO_ID));
  }


  /* =================================================================
     3. STATO
     ================================================================= */
  let brani = [];                      // brani letti da brani/elenco.txt
  let scelto = null;                   // brano scelto
  let partita = null;                  // la partita in corso (vedi sezione 6)
  let chiTiene = [];                   // per ogni corsia: tasti e dita che la tengono premuta (sezione 8)


  /* =================================================================
     4. SCELTA DEL BRANO
     ================================================================= */
  function testiScelta() {
    elemento("regola").innerHTML =
      `Più è difficile il brano, più valgono i punti. Perdi se manchi <b>più del ${Math.round(LIVELLO.mancateMassime * 100)}%</b> delle note. ` +
      "Le note con la coda si tengono premute fino in fondo.";
    elemento("tasti").textContent = "Al computer: " + bande.map((b) => b.nomeTasto).join(" · ") +
      (bande.length === 1 ? " (oppure F o J)" : "") + ". Sul telefono: tocca la corsia.";
  }

  async function caricaBrani() {
    const contenitore = elemento("elenco-brani");
    try {
      const nomi = await GiochiSATBrani.elenco();
      brani = (await Promise.all(nomi.map((n) => GiochiSATBrani.carica(n).catch(() => null)))).filter((b) => b && !b.errori.length);
      if (!brani.length) throw new Error("nessun brano");
    } catch (_) {
      contenitore.innerHTML = '<p class="gs-errore">Non riesco a caricare i brani. Controlla la connessione e ricarica la pagina.</p>';
      return;
    }

    contenitore.innerHTML = GRUPPI.map((g) => {
      const delGruppo = brani.filter((b) => b.difficolta === g.id);
      if (!delGruppo.length) return "";
      return `<div class="r-gruppo" style="--c:${g.colore}">${g.nome} <span>punti ×${virgola(MOLTIPLICATORI[g.id] ?? 1)}</span></div>` +
        delGruppo.map((b) =>
          `<button type="button" class="r-voce" data-file="${GiochiSAT.testo(b.file)}" aria-pressed="false" style="--c:${g.colore}">` +
          `<span class="r-pixel" aria-hidden="true">${"<i></i>".repeat(9)}</span>` +
          `<span><b>${GiochiSAT.testo(b.titolo)}</b><small>${GiochiSAT.testo(b.autore)} · ${GiochiSAT.testo(b.strumento)}</small></span>` +
          `<span class="r-durata">${minuti(b.durata)}</span></button>`
        ).join("");
    }).join("");
  }

  function scegli(file) {
    scelto = brani.find((b) => b.file === file) || null;
    for (const voce of elemento("elenco-brani").querySelectorAll(".r-voce")) {
      voce.setAttribute("aria-pressed", String(voce.dataset.file === file));
    }
    pulsanteSuona.disabled = !scelto;
  }


  /* =================================================================
     5. IL CAMPO: CORSIE E PULSANTI
     ================================================================= */
  function preparaCampo() {
    campo.style.setProperty("--n", bande.length);
    campo.style.setProperty("--gap", misure.gap + "px");
    campo.style.setProperty("--d", misure.d + "px");
    campo.style.setProperty("--base", misure.base + "px");
    campo.classList.toggle("una-banda", bande.length === 1);
    campo.classList.toggle("termico", bande.length === 1);
    campo.classList.toggle("sei-bande", bande.length === 6);

    campo.innerHTML = bande.map((b, i) =>
      `<div class="r-corsia" data-corsia="${i}" style="--c:${b.colore}" role="button" aria-label="Banda ${GiochiSAT.testo(b.etichetta)}">` +
      `<span class="r-banda">${GiochiSAT.testo(b.etichetta)}</span>` +
      `<span class="r-tasto">${GiochiSAT.testo(b.nomeTasto)}</span>` +
      '<span class="r-onda"></span><span class="r-pulsante"></span><span class="r-giudizio"></span>' +
      "</div>"
    ).join("");
    return [...campo.querySelectorAll(".r-corsia")];
  }

  /* altezza (px) della linea dei pulsanti, misurata dall'alto della corsia */
  const altezzaLinea = (corsia) => corsia.clientHeight - misure.base;


  /* =================================================================
     6. INIZIO DELLA PARTITA
     partita = {
       brano, note (da premere, in ordine di tempo), totale (note più
       code delle note lunghe), inizio (tempo dell'audio della prima
       battuta), prossima (indice della prima nota non ancora sul campo),
       conteggi, combo, programmi dell'audio
     }
     Ogni nota: { t, durata, tenuta, corsia, altezze, giudizio, elemento }
     e, se è lunga, coda (l'elemento), inizioCoda (momento del brano in
     fondo alla coda), tenendo, esitoCoda ("tenuta" o "lasciata"), suono.
     ================================================================= */
  async function nuovaPartita() {
    if (!scelto) return;
    pulsanteSuona.disabled = true;
    pulsanteSuona.textContent = "Preparo gli strumenti…";
    try {
      await S.prepara();                             // va fatto subito dopo il tocco: lo chiedono i browser
      const altezzeMelodia = scelto.melodia.flatMap((e) => e.altezze);
      const altezzeSotto = scelto.sottofondo.flatMap((e) => e.altezze);
      await Promise.all([
        S.carica(scelto.strumento, altezzeMelodia),
        altezzeSotto.length ? S.carica(scelto.accompagnamento || scelto.strumento, altezzeSotto) : null
      ]);
    } catch (_) {
      pulsanteSuona.textContent = "Suona ▸";
      pulsanteSuona.disabled = false;
      GiochiSAT.dialogo({ titolo: "Qualcosa non va", testo: "Non riesco a preparare gli strumenti. Controlla la connessione e riprova." });
      return;
    }
    pulsanteSuona.textContent = "Suona ▸";
    pulsanteSuona.disabled = false;
    if (document.activeElement) document.activeElement.blur();      // lo Spazio non deve ripremere il pulsante

    window.GiochiSATStats?.recordPlay(ID);           // conteggio anonimo per la pagina Statistiche

    const { daSuonare, automatiche } = GiochiSATBrani.note(scelto, bande.length);
    mostra("partita");
    const corsie = preparaCampo();
    elemento("brano-titolo").textContent = scelto.titolo;
    elemento("brano-autore").textContent = scelto.autore;

    const inizio = S.ora() + ATTESA;
    const note = daSuonare.map((n) => ({
      ...n, giudizio: null, elemento: null,
      coda: null, inizioCoda: n.t, tenendo: false, esitoCoda: null, suono: null      // servono alle note lunghe
    }));
    const lunghe = note.filter((n) => n.tenuta).length;
    chiTiene = bande.map(() => new Set());
    partita = {
      brano: scelto,
      corsie,
      note,
      lunghe,
      totale: note.length + lunghe,
      inizio,
      prossima: 0,
      perfetti: 0,
      bene: 0,
      tenute: 0,
      mancati: 0,
      combo: 0,
      comboMigliore: 0,
      moltiplicatore: MOLTIPLICATORI[scelto.difficolta] ?? 1,
      finita: false,
      programmi: [
        S.programma(scelto.sottofondo, scelto.accompagnamento || scelto.strumento, inizio, VOLUME_ACCOMPAGNAMENTO),
        S.programma(automatiche, scelto.strumento, inizio, VOLUME_AUTOMATICHE)
      ]
    };
    elemento("conto-tenute").hidden = !lunghe;
    aggiornaConti();
    contoAllaRovescia();
    requestAnimationFrame(fotogramma);
  }

  /* 3, 2, 1 sopra il campo prima dell'inizio */
  function contoAllaRovescia() {
    const via = document.createElement("div");
    via.className = "r-via";
    campo.appendChild(via);
    const aggiorna = () => {
      if (!partita || partita.finita) { via.remove(); return; }
      const resto = partita.inizio - S.ora() - 0.4;
      if (resto <= 0) { via.remove(); return; }
      via.textContent = Math.ceil(resto / ((ATTESA - 0.4) / 3));
      requestAnimationFrame(aggiorna);
    };
    aggiorna();
  }


  /* =================================================================
     7. OGNI FOTOGRAMMA: NOTE CHE SCENDONO E NOTE MANCATE
     ================================================================= */
  function fotogramma() {
    if (!partita || partita.finita) return;
    const p = partita;
    const t = S.ora() - p.inizio;                    // tempo del brano (s)

    /* nuove note sul campo: quelle che arriveranno entro il tempo di caduta
       (le lunghe con la coda, che arriva dopo: si crea già tutta) */
    while (p.prossima < p.note.length && p.note[p.prossima].t - t < CADUTA + 0.1) {
      const nota = p.note[p.prossima];
      const corsia = p.corsie[nota.corsia];
      if (nota.tenuta) {
        nota.coda = document.createElement("span");
        nota.coda.className = "r-coda";
        corsia.appendChild(nota.coda);
      }
      const quadrato = document.createElement("span");
      quadrato.className = "r-nota";
      corsia.appendChild(quadrato);
      nota.elemento = quadrato;
      nota.lato = quadrato.offsetWidth;                 // lato del quadrato (px), per centrarlo sulla linea
      p.prossima += 1;
    }

    /* posizione delle note sul campo, e note passate senza essere premute */
    for (let i = 0; i < p.prossima; i++) {
      const nota = p.note[i];
      if (!nota.elemento && !nota.coda) continue;
      const corsia = p.corsie[nota.corsia];
      const linea = altezzaLinea(corsia);
      const y = (momento) => linea - (momento - t) / CADUTA * linea;   // dove si trova un momento del brano

      /* nota lunga tenuta: il quadrato resta nella cornice e la coda ci entra */
      if (nota.tenendo) {
        nota.inizioCoda = t;
        if (t >= nota.t + nota.tenuta) completaTenuta(nota);
      }
      if (nota.elemento) {
        const yNota = nota.tenendo ? linea : y(nota.t);
        nota.elemento.style.transform = `translateY(${(yNota - nota.lato / 2).toFixed(1)}px)`;
        if (yNota > corsia.clientHeight + 40) {           // uscita dal campo
          nota.elemento.remove();
          nota.elemento = null;
        }
      }
      if (nota.coda) {
        const sopra = y(nota.t + nota.tenuta);
        const sotto = y(nota.inizioCoda);
        nota.coda.style.transform = `translateY(${sopra.toFixed(1)}px)`;
        nota.coda.style.height = Math.max(0, sotto - sopra).toFixed(1) + "px";
        if (sopra > corsia.clientHeight + 40) {
          nota.coda.remove();
          nota.coda = null;
        }
      }

      if (!nota.giudizio && t - nota.t > BENE) giudica(nota, "mancato");
    }

    /* avanzamento del brano */
    elemento("avanzamento").style.width = Math.max(0, Math.min(100, t / p.brano.durata * 100)).toFixed(1) + "%";

    /* fine del brano: tutte le note giudicate (anche le code) e musica finita */
    if (p.note.every((n) => n.giudizio && (!n.tenuta || n.esitoCoda)) && t > p.brano.durata + 0.6) {
      finePartita(true);
      return;
    }
    requestAnimationFrame(fotogramma);
  }


  /* =================================================================
     8. COMANDI: TASTIERA E TOCCHI
     Più tasti e più dita insieme funzionano: ogni corsia è separata.
     chiTiene[corsia] raccoglie chi la tiene premuta ("tasto:Space",
     "dito:3"): la corsia si lascia quando non la tiene più nessuno.
     ================================================================= */
  function corsiaDelTasto(codice) {
    return bande.findIndex((b) => b.tasti.includes(codice));
  }

  function giu(corsia, chi, quando) {
    chiTiene[corsia].add(chi);
    premi(corsia, quando);
  }

  function su(corsia, chi, quando) {
    if (!chiTiene[corsia]?.delete(chi) || chiTiene[corsia].size) return;
    lascia(corsia, quando);
  }

  document.addEventListener("keydown", (e) => {
    if (!partita || partita.finita) return;
    const corsia = corsiaDelTasto(e.code);
    if (corsia < 0) return;
    e.preventDefault();                                   // lo Spazio non fa scorrere la pagina
    if (e.repeat) return;                                 // tasto tenuto giù: conta una volta
    giu(corsia, "tasto:" + e.code, S.momento(e));
  });
  document.addEventListener("keyup", (e) => {
    const corsia = corsiaDelTasto(e.code);
    if (partita && corsia >= 0) su(corsia, "tasto:" + e.code, S.momento(e));
  });

  campo.addEventListener("pointerdown", (e) => {
    const corsia = e.target.closest(".r-corsia");
    if (!corsia || !partita || partita.finita) return;
    e.preventDefault();
    try { corsia.setPointerCapture(e.pointerId); } catch (_) { /* il dito resta sulla sua corsia anche se scivola */ }
    giu(Number(corsia.dataset.corsia), "dito:" + e.pointerId, S.momento(e));
  });
  for (const tipo of ["pointerup", "pointercancel"]) {
    campo.addEventListener(tipo, (e) => {
      if (!partita) return;
      const corsia = chiTiene.findIndex((chi) => chi.has("dito:" + e.pointerId));
      if (corsia >= 0) su(corsia, "dito:" + e.pointerId, S.momento(e));
    });
  }
  campo.addEventListener("contextmenu", (e) => e.preventDefault());   // tocco lungo: niente menu

  /* la finestra perde il fuoco: i tasti lasciati non arriverebbero più */
  window.addEventListener("blur", () => {
    if (!partita || partita.finita) return;
    chiTiene.forEach((chi, corsia) => {
      if (!chi.size) return;
      chi.clear();
      lascia(corsia, S.adesso());
    });
  });

  /* corsia premuta nel momento "quando" (tempo dell'audio) */
  function premi(corsia, quando) {
    const p = partita;
    p.corsie[corsia].classList.add("premuta");
    const t = quando - p.inizio;

    /* la nota più vicina di quella corsia, non ancora giudicata, entro "Bene" */
    let migliore = null;
    for (let i = 0; i < p.prossima; i++) {
      const nota = p.note[i];
      if (nota.giudizio || nota.corsia !== corsia) continue;
      if (Math.abs(nota.t - t) <= BENE && (!migliore || Math.abs(nota.t - t) < Math.abs(migliore.t - t))) migliore = nota;
    }
    if (!migliore) {                                      // tocco a vuoto: non conta come mancata, ma interrompe la combo
      p.combo = 0;
      aggiornaConti();
      return;
    }
    const scarto = t - migliore.t;
    giudica(migliore, Math.abs(scarto) <= PERFETTO ? "perfetto" : "bene", scarto);
  }

  /* corsia lasciata nel momento "quando": conta solo se si teneva una nota lunga */
  function lascia(corsia, quando) {
    const p = partita;
    p.corsie[corsia].classList.remove("premuta");
    if (p.finita) return;
    const nota = p.note.slice(0, p.prossima).find((n) => n.tenendo && n.corsia === corsia);
    if (!nota) return;
    if (quando - p.inizio >= nota.t + nota.tenuta - LASCIA_PRIMA) completaTenuta(nota);
    else lasciataPresto(nota, quando - p.inizio);
  }


  /* =================================================================
     9. GIUDIZIO DI UNA NOTA (e delle note lunghe)
     ================================================================= */
  function giudica(nota, giudizio, scarto = 0) {
    const p = partita;
    if (p.finita) return;
    nota.giudizio = giudizio;
    const corsia = p.corsie[nota.corsia];
    const pulsante = corsia.querySelector(".r-pulsante");
    const scritta = corsia.querySelector(".r-giudizio");

    if (giudizio === "mancato") {
      p.mancati += 1;
      p.combo = 0;
      nota.elemento?.classList.add("mancata");
      if (nota.tenuta) {                                  // nota lunga: è persa anche la coda
        p.mancati += 1;
        nota.esitoCoda = "lasciata";
        nota.coda?.classList.add("mancata");
      }
      lampeggia(pulsante, "sbagliato");
      mostraGiudizio(scritta, "mancato", "Mancato");
    } else {
      p[giudizio === "perfetto" ? "perfetti" : "bene"] += 1;
      p.combo += 1;
      p.comboMigliore = Math.max(p.comboMigliore, p.combo);
      /* la nota si sente solo se presa; se premuta in anticipo suona nel
         suo momento esatto (come le note automatiche), così il ritmo resta giusto */
      const momentoEsatto = p.inizio + nota.t - (S.adesso() - S.ora());
      nota.suono = S.suona(p.brano.strumento, nota.altezze, Math.max(S.adesso(), momentoEsatto), nota.durata, VOLUME_MELODIA);
      if (nota.tenuta) {                                  // nota lunga: resta nella cornice finché la si tiene
        nota.tenendo = true;
        nota.elemento?.classList.add("tenuta");
        nota.coda?.classList.add("tenuta");
        pulsante.classList.add("tiene");
      } else {
        nota.elemento?.remove();
        nota.elemento = null;
      }
      lampeggia(pulsante, "colpito");
      const onda = corsia.querySelector(".r-onda");
      onda.classList.remove("via");
      void onda.offsetWidth;                              // fa ripartire l'animazione
      onda.classList.add("via");
      if (giudizio === "perfetto") mostraGiudizio(scritta, "perfetto", "Perfetto!");
      else mostraGiudizio(scritta, "bene", "Bene", scarto < 0 ? "un po' presto" : "un po' tardi");
    }
    aggiornaConti();
    controllaSconfitta();
  }

  /* nota lunga tenuta fino in fondo (o lasciata negli ultimi LASCIA_PRIMA secondi) */
  function completaTenuta(nota) {
    const p = partita;
    nota.tenendo = false;
    nota.esitoCoda = "tenuta";
    p.tenute += 1;
    p.combo += 1;
    p.comboMigliore = Math.max(p.comboMigliore, p.combo);
    nota.elemento?.remove();
    nota.elemento = null;
    nota.coda?.remove();
    nota.coda = null;
    const corsia = p.corsie[nota.corsia];
    const pulsante = corsia.querySelector(".r-pulsante");
    pulsante.classList.remove("tiene");
    lampeggia(pulsante, "colpito");
    mostraGiudizio(corsia.querySelector(".r-giudizio"), "tenuta", "Tenuta!");
    aggiornaConti();
  }

  /* nota lunga lasciata troppo presto: la nota smette di suonare e la coda è mancata */
  function lasciataPresto(nota, t) {
    const p = partita;
    nota.tenendo = false;
    nota.esitoCoda = "lasciata";
    nota.inizioCoda = t;                                  // la coda rimasta scende via
    nota.suono?.ferma(S.adesso());
    p.mancati += 1;
    p.combo = 0;
    nota.elemento?.remove();
    nota.elemento = null;
    nota.coda?.classList.replace("tenuta", "mancata");
    const corsia = p.corsie[nota.corsia];
    const pulsante = corsia.querySelector(".r-pulsante");
    pulsante.classList.remove("tiene");
    lampeggia(pulsante, "sbagliato");
    mostraGiudizio(corsia.querySelector(".r-giudizio"), "mancato", "Lasciata", "tienila fino in fondo");
    aggiornaConti();
    controllaSconfitta();
  }

  /* troppe note mancate: la partita è persa (non si potrebbe più rimontare) */
  function controllaSconfitta() {
    if (partita.mancati > LIVELLO.mancateMassime * partita.totale) finePartita(false);
  }

  function lampeggia(el, classe) {
    el.classList.add(classe);
    clearTimeout(el._spegni);
    el._spegni = setTimeout(() => el.classList.remove(classe), 160);
  }

  function mostraGiudizio(scritta, classe, testo, dettaglio = "") {
    scritta.className = "r-giudizio " + classe;
    scritta.innerHTML = testo + (dettaglio ? `<small>${dettaglio}</small>` : "");
    void scritta.offsetWidth;
    scritta.classList.add("via");
  }

  function aggiornaConti() {
    const p = partita;
    elemento("n-perfetti").textContent = p.perfetti;
    elemento("n-bene").textContent = p.bene;
    elemento("n-mancati").textContent = p.mancati;
    elemento("n-tenute").textContent = p.tenute;
    elemento("punti").textContent = GiochiSAT.punti.formato(punti(p.perfetti + p.bene + p.tenute, p.totale, p.moltiplicatore));
    elemento("combo").textContent = p.combo >= 2 ? `combo ×${p.combo}` : "";
    let combo = campo.querySelector(".r-combo");
    if (p.combo >= 10) {
      if (!combo) {
        combo = document.createElement("div");
        combo.className = "r-combo";
        campo.appendChild(combo);
      }
      combo.textContent = `Combo ×${p.combo}`;
    } else {
      combo?.remove();
    }
  }


  /* =================================================================
     10. FINE DELLA PARTITA
     ================================================================= */
  function finePartita(completato) {
    const p = partita;
    if (!p || p.finita) return;
    p.finita = true;
    for (const programma of p.programmi) programma.ferma();
    if (!completato) S.ferma();

    const prese = p.perfetti + p.bene + p.tenute;          // le code delle note lunghe contano come note
    const totale = p.totale;
    const percentuale = Math.round(prese / totale * 100);
    const lunghe = p.lunghe ? ` e ne hai tenute ${p.tenute} lunghe su ${p.lunghe}` : "";

    setTimeout(() => {
      mostra("fine");
      elemento("fine-titolo").textContent = completato ? (p.mancati === 0 ? "Perfetto, nessuna nota mancata!" : "Brano completato!") : "Troppe note mancate";
      elemento("fine-testo").textContent = completato
        ? `${p.brano.titolo}: hai preso ${p.perfetti + p.bene} note su ${p.note.length}${lunghe} (${percentuale}%).`
        : `Hai mancato più del ${Math.round(LIVELLO.mancateMassime * 100)}% delle note di ${p.brano.titolo}. Riprova!`;
      elemento("f-perfetti").textContent = p.perfetti;
      elemento("f-bene").textContent = p.bene;
      elemento("f-mancati").textContent = p.mancati;
      elemento("riga-tenute").hidden = !p.lunghe;
      elemento("f-tenute").textContent = `${p.tenute}/${p.lunghe}`;
      elemento("f-combo").textContent = p.comboMigliore;
      elemento("fine-punti").textContent = completato
        ? `${GiochiSAT.punti.formato(punti(prese, totale, p.moltiplicatore))} punti · brano ${p.brano.difficolta} ×${virgola(p.moltiplicatore)}`
        : "";
    }, completato ? 600 : 900);

    /* Avvisa il sito. Nella Sfida: completato = punti in proporzione alle
       note prese, per il moltiplicatore del brano; perso = 0 punti. */
    GiochiSAT.fineGioco(ID, completato
      ? { completato: true, giuste: prese, totale, moltiplicatore: p.moltiplicatore, ritardo: 900 }
      : { completato: false, ritardo: 1200 });
  }

  /* scheda in secondo piano: si ferma l'audio, e con lui il tempo del gioco */
  document.addEventListener("visibilitychange", () => {
    if (!partita || partita.finita) return;
    if (document.hidden) S.pausa(); else S.riprendi();
  });


  /* =================================================================
     11. AVVIO
     ================================================================= */
  elemento("elenco-brani").addEventListener("click", (e) => {
    const voce = e.target.closest(".r-voce");
    if (voce) scegli(voce.dataset.file);
  });
  pulsanteSuona.addEventListener("click", nuovaPartita);
  elemento("ancora").addEventListener("click", nuovaPartita);                    // stesso brano
  elemento("cambia").addEventListener("click", () => mostra("scelta"));

  testiScelta();
  caricaBrani();
})();
