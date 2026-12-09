/* =====================================================================
   PRATO STELLATO – interfaccia
   Disegna il campo e gestisce tocchi, clic, tastiera, aiuto, tempo ed
   esito. Le regole sono in campo.js; dimensioni del campo e satelliti
   per ogni difficoltà in assets/config.js (livelli → "prato-stellato").

   Comandi
     tocco / clic / Invio      scopre la casella (su un numero: scopre le
                               vicine se i suoi satelliti hanno già la stella)
     pressione lunga / clic destro / tasto F   mette o toglie una stella
     pulsante "Segnala"        il tocco mette stelle invece di scoprire
     pulsante "Aiuto"          indica una casella sicura
     frecce                    si muove tra le caselle

   INDICE
     1. Impostazioni
     2. Elementi della pagina e stato della partita
     3. Nuova partita e caselle
     4. Disegno di una casella
     5. Mosse: scoprire e mettere stelle
     6. Aiuto
     7. Tempo
     8. Fine partita
     9. Grandezza delle caselle
    10. Tocchi, clic e tastiera
    11. Pulsanti e avvio
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI
     ================================================================= */
  const ID = "prato-stellato";
  const { Campo, SCOPERTA, SEGNATA } = window.PratoStellato;   // regole (campo.js)
  const LIVELLO = GiochiSAT.difficolta.parametri(ID) || { colonne: 12, righe: 9, satelliti: 18 };

  const PRESSIONE_LUNGA = 400;          // millisecondi per mettere una stella tenendo premuto
  const CELLA_MIN = 30, CELLA_MAX = 44; // lato delle caselle in pixel (sotto i 30 il dito non ci sta)
  const BRILLANO = 0.12;                // quota di caselle coperte con una stellina che brilla (decorazione)
  const ONDA = 70, ONDA_MAX = 1400;     // vittoria: ritardo dell'animazione per casella di distanza (ms)

  /* icona dal disegno <symbol id="ps-icona-…"> di index.html */
  const ICONA = (nome, classe = "") => `<svg class="${classe}" viewBox="0 0 24 24" aria-hidden="true"><use href="#ps-icona-${nome}"/></svg>`;
  const BRILLIO = ICONA("stella", "ps-brillio");

  /* la stella è la stessa del cielo di sfondo (assets/js/giochisat.js) */
  document.getElementById("ps-icona-stella").innerHTML = GiochiSAT.stella.forma;


  /* =================================================================
     2. ELEMENTI DELLA PAGINA E STATO DELLA PARTITA
     ================================================================= */
  const elemento = (id) => document.getElementById(id);
  const griglia = elemento("campo");    // il campo nella pagina

  let campo = null;                     // partita in corso (regole di campo.js)
  let caselle = [];                     // pulsanti delle caselle
  let brillano = new Set();             // caselle coperte con la stellina decorativa
  let attiva = 0;                       // casella raggiungibile con il tasto Tab
  let ultima = 0;                       // ultima casella toccata (da lì parte l'onda finale)
  let modoSegna = false;                // pulsante "Segnala" attivo
  let aiuti = 0;                        // aiuti chiesti in questa partita
  let inizio = 0, orologio = null;


  /* =================================================================
     3. NUOVA PARTITA E CASELLE
     ================================================================= */
  function nuovaPartita() {
    fermaTempo();
    inizio = 0;
    aiuti = 0;
    /* sul telefono in verticale il campo si gira, così le caselle restano grandi */
    const verticale = innerHeight > innerWidth;
    const [colonne, righe] = verticale && LIVELLO.colonne > LIVELLO.righe
      ? [LIVELLO.righe, LIVELLO.colonne] : [LIVELLO.colonne, LIVELLO.righe];
    campo = new Campo(colonne, righe, LIVELLO.satelliti);
    creaCaselle();
    elemento("tempo").textContent = formatta(0);
    elemento("esito").hidden = true;
    elemento("aiuto").disabled = false;
    griglia.classList.remove("ps-finito");
    aggiornaContatore();
    dimensiona();
  }

  /* un pulsante per casella; alcune coperte hanno una stellina che brilla */
  function creaCaselle() {
    griglia.style.setProperty("--colonne", campo.colonne);
    griglia.setAttribute("aria-label", `Cielo da esplorare: ${campo.colonne} colonne per ${campo.righe} righe`);
    const frammento = document.createDocumentFragment();
    const colori = GiochiSAT.stella.colori;
    brillano = new Set();
    caselle = campo.celle.map((_, i) => {
      const casella = document.createElement("button");
      casella.type = "button";
      casella.className = "ps-cella";
      casella.dataset.i = i;
      casella.tabIndex = i === 0 ? 0 : -1;
      if (Math.random() < BRILLANO) {                        // non tutto quello che luccica è una stella
        brillano.add(i);
        casella.style.setProperty("--c", colori[Math.floor(Math.random() * colori.length)]);
        casella.style.setProperty("--t", (2.6 + Math.random() * 2.4).toFixed(1) + "s");      // come nel cielo di sfondo
        casella.style.setProperty("--ritardo", (-Math.random() * 4).toFixed(1) + "s");
      }
      frammento.appendChild(casella);
      return casella;
    });
    griglia.replaceChildren(frammento);
    attiva = 0;
    ultima = 0;
    caselle.forEach((_, i) => disegna(i));
  }


  /* =================================================================
     4. DISEGNO DI UNA CASELLA
     Coperta, scoperta (con il numero dei satelliti intorno), con la
     stella, o con il satellite (a partita persa si vedono tutti).
     ================================================================= */
  function disegna(i) {
    const dati = campo.celle[i], casella = caselle[i];
    const perso = campo.esito === "perso";
    const mostraSatellite = dati.satellite && (dati.stato === SCOPERTA || (perso && dati.stato !== SEGNATA));
    const sbagliata = perso && dati.stato === SEGNATA && !dati.satellite;   // stella dove non c'era un satellite
    casella.classList.toggle("ps-scoperta", dati.stato === SCOPERTA || mostraSatellite);
    casella.classList.toggle("ps-segnata", dati.stato === SEGNATA);
    casella.classList.toggle("ps-colpita", i === campo.colpita);
    casella.classList.toggle("ps-sbagliata", sbagliata);
    casella.dataset.n = dati.stato === SCOPERTA && !dati.satellite && dati.vicini ? dati.vicini : "";

    let descrizione;                     // per chi usa un lettore di schermo
    if (mostraSatellite) {
      casella.innerHTML = ICONA("satellite");
      descrizione = "satellite";
    } else if (dati.stato === SEGNATA) {
      casella.innerHTML = ICONA("stella");
      descrizione = sbagliata ? "stella, ma non c'era un satellite" : "stella";
    } else if (dati.stato === SCOPERTA) {
      casella.textContent = dati.vicini || "";
      descrizione = dati.vicini ? `${dati.vicini} ${dati.vicini === 1 ? "satellite" : "satelliti"} intorno` : "vuota";
    } else {
      casella.innerHTML = brillano.has(i) ? BRILLIO : "";
      descrizione = "coperta";
    }
    casella.setAttribute("aria-label", `Riga ${campo.riga(i) + 1}, colonna ${campo.colonna(i) + 1}: ${descrizione}`);
  }


  /* =================================================================
     5. MOSSE: SCOPRIRE E METTERE STELLE
     ================================================================= */

  /* tocco su una casella: su un numero scopre le vicine (accorda);
     altrimenti scopre, o mette la stella se "Segnala" è attivo */
  function azione(i) {
    ultima = i;
    const dati = campo.celle[i];
    if (dati.stato === SCOPERTA) applica(campo.accorda(i));
    else if (modoSegna) segna(i);
    else applica(campo.scopri(i));
  }

  function segna(i) {
    ultima = i;
    if (applica(campo.segna(i)).length && navigator.vibrate) navigator.vibrate(25);   // piccola vibrazione sul telefono
  }

  /* ridisegna le caselle cambiate e controlla se la partita è finita */
  function applica(cambiate) {
    if (!cambiate.length) return cambiate;
    if (!inizio && campo.piazzati) avviaTempo();
    cambiate.forEach(disegna);
    aggiornaContatore();
    if (campo.finito) fine();
    return cambiate;
  }

  function aggiornaContatore() { elemento("rimasti").textContent = campo.rimasti; }


  /* =================================================================
     6. AIUTO
     Se dai numeri si può capire una casella sicura, la indica (senza
     scoprirla); se si potrebbe solo tirare a indovinare, la scopre.
     ================================================================= */
  function chiediAiuto() {
    if (campo.finito) return;
    if (!campo.piazzati) { avvisa("Tocca una casella qualsiasi: la prima è sempre sicura."); return; }
    const consiglio = campo.suggerisci();
    if (!consiglio) return;
    aiuti++;
    const i = consiglio.i;
    evidenzia(i);
    if (consiglio.certa) {
      avvisa("Questa casella è sicura: guarda i numeri qui intorno per capire perché.");
      return;
    }
    if (campo.celle[i].stato === SEGNATA) applica(campo.segna(i));   // c'era una stella al posto sbagliato
    ultima = i;
    avvisa("Qui si poteva solo tirare a indovinare: ti scopro io una casella sicura.");
    applica(campo.scopri(i));
  }

  /* la casella indicata pulsa e diventa quella attiva */
  function evidenzia(i) {
    const casella = caselle[i];
    casella.classList.remove("ps-suggerita");
    void casella.offsetWidth;                                    // fa ripartire l'animazione
    casella.classList.add("ps-suggerita");
    casella.scrollIntoView({ block: "nearest", inline: "nearest" });
    sposta(i, false);
    setTimeout(() => casella.classList.remove("ps-suggerita"), 2600);
  }

  /* messaggio in basso che sparisce dopo 3,6 secondi */
  let timerAvviso = null;
  function avvisa(testo) {
    const avviso = elemento("avviso");
    avviso.textContent = testo;
    avviso.hidden = false;
    clearTimeout(timerAvviso);
    timerAvviso = setTimeout(() => { avviso.hidden = true; }, 3600);
  }


  /* =================================================================
     7. TEMPO (parte alla prima mossa)
     ================================================================= */

  /* millisecondi → "mm:ss" */
  function formatta(ms) {
    const secondi = Math.floor(ms / 1000);
    return String(Math.floor(secondi / 60)).padStart(2, "0") + ":" + String(secondi % 60).padStart(2, "0");
  }

  function avviaTempo() {
    inizio = Date.now();
    window.GiochiSATStats?.recordPlay(ID);   // conteggio anonimo delle partite
    orologio = setInterval(() => { elemento("tempo").textContent = formatta(Date.now() - inizio); }, 250);
  }

  /* ferma il tempo e dice quanto ne è passato */
  function fermaTempo() {
    clearInterval(orologio);
    orologio = null;
    return inizio ? Date.now() - inizio : 0;
  }


  /* =================================================================
     8. FINE PARTITA
     ================================================================= */
  function fine() {
    const ms = fermaTempo();
    const vinto = campo.esito === "vinto";
    elemento("tempo").textContent = formatta(ms);
    elemento("aiuto").disabled = true;
    griglia.classList.add("ps-finito");

    let durata = 0;
    if (vinto) durata = svelaSatelliti();
    else campo.celle.forEach((dati, i) => { if (dati.satellite || dati.stato === SEGNATA) disegna(i); });   // mostra dove erano

    const conAiuti = aiuti ? ` con ${aiuti} ${aiuti === 1 ? "aiuto" : "aiuti"}` : "";
    elemento("esito").className = "ps-scheda ps-esito " + (vinto ? "ps-vinto" : "ps-perso");
    elemento("esito-titolo").textContent = vinto ? "Cielo mappato!" : "Ops! Era un satellite";
    elemento("esito-testo").textContent = vinto
      ? `Hai trovato tutti i ${campo.satelliti} satelliti in ${formatta(ms)}${conAiuti}.`
      : GiochiSAT.sfida.attiva()
        ? "Quella luce non era una stella."                     // nella sfida non si riprova
        : "Quella luce non era una stella. Riprova: la prima casella che scopri è sempre sicura.";

    /* l'esito compare dopo l'animazione, così si vedono i satelliti spuntare */
    setTimeout(() => {
      elemento("esito").hidden = false;
      elemento("esito").scrollIntoView({ behavior: GiochiSAT.movimentoRidotto ? "auto" : "smooth", block: "nearest" });
    }, durata);

    /* nella sfida: vinto → punti e prossimo gioco; perso → 0 punti e prossimo gioco (dopo aver visto il campo) */
    GiochiSAT.fineGioco(ID, vinto ? { punti: ms, ritardo: durata + 400 } : { completato: false, ritardo: 900 });
  }

  /* Vittoria: le stelle volano via e al loro posto compaiono i satelliti,
     a onda a partire dall'ultima casella toccata. Restituisce la durata (ms). */
  function svelaSatelliti() {
    let massimo = 0;
    campo.celle.forEach((dati, i) => {
      if (!dati.satellite) return;
      const distanza = Math.hypot(campo.riga(i) - campo.riga(ultima), campo.colonna(i) - campo.colonna(ultima));
      const ritardo = GiochiSAT.movimentoRidotto ? 0 : Math.min(ONDA_MAX, Math.round(distanza * ONDA));
      massimo = Math.max(massimo, ritardo);
      const casella = caselle[i];
      casella.style.setProperty("--onda", ritardo + "ms");
      casella.innerHTML = ICONA("stella", "ps-se-ne-va") + ICONA("satellite", "ps-arriva");
      casella.classList.add("ps-svelata");
      casella.setAttribute("aria-label", `Riga ${campo.riga(i) + 1}, colonna ${campo.colonna(i) + 1}: satellite trovato`);
    });
    return GiochiSAT.movimentoRidotto ? 0 : massimo + 900;
  }


  /* =================================================================
     9. GRANDEZZA DELLE CASELLE
     Il campo deve stare nello schermo: si usa la larghezza della scheda
     e l'altezza libera sotto il campo (lasciando posto alla didascalia).
     Se lo schermo è troppo basso (telefono in orizzontale) si scorre.
     ================================================================= */
  function dimensiona() {
    if (!campo) return;
    const scheda = griglia.closest(".ps-scheda"), stile = getComputedStyle(scheda);
    const spazio = parseFloat(getComputedStyle(griglia).columnGap) || 0;
    const larghezza = scheda.clientWidth - parseFloat(stile.paddingLeft) - parseFloat(stile.paddingRight);
    const sotto = document.querySelector(".ps-didascalia").offsetHeight + 28;
    const altezza = innerHeight - (griglia.getBoundingClientRect().top + scrollY) - sotto;
    const perLarghezza = (larghezza - spazio * (campo.colonne - 1)) / campo.colonne;
    const perAltezza = (altezza - spazio * (campo.righe - 1)) / campo.righe;
    const lato = Math.floor(Math.min(perLarghezza, Math.max(perAltezza, CELLA_MIN), CELLA_MAX));
    griglia.style.setProperty("--cella", lato + "px");
  }


  /* =================================================================
     10. TOCCHI, CLIC E TASTIERA
     ================================================================= */
  let pressione = null;                 // pressione lunga in corso (dito o penna)
  let ignoraClic = false;               // il clic che segue una pressione lunga non scopre
  let ultimoPuntatore = "mouse";

  /* numero della casella toccata (-1 se fuori dalle caselle o a partita finita) */
  function casellaDa(evento) {
    const casella = evento.target.closest(".ps-cella");
    return casella && !campo.finito ? Number(casella.dataset.i) : -1;
  }
  function annullaPressione() {
    if (pressione) clearTimeout(pressione.timer);
    pressione = null;
  }

  /* dito o penna: tenendo premuto si mette la stella */
  griglia.addEventListener("pointerdown", (evento) => {
    ultimoPuntatore = evento.pointerType;
    ignoraClic = false;
    const i = casellaDa(evento);
    if (i < 0 || evento.pointerType === "mouse") return;        // col mouse le stelle si mettono con il tasto destro
    pressione = {
      x: evento.clientX, y: evento.clientY,
      timer: setTimeout(() => { pressione = null; ignoraClic = true; segna(i); }, PRESSIONE_LUNGA)
    };
  });
  /* se il dito si sposta di più di 10 pixel non è una pressione lunga */
  griglia.addEventListener("pointermove", (evento) => {
    if (pressione && Math.hypot(evento.clientX - pressione.x, evento.clientY - pressione.y) > 10) annullaPressione();
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach((tipo) => griglia.addEventListener(tipo, annullaPressione));

  griglia.addEventListener("click", (evento) => {
    const i = casellaDa(evento);
    if (i < 0) return;
    if (ignoraClic) { ignoraClic = false; return; }
    sposta(i, false);
    azione(i);
  });

  /* clic destro: stella (solo col mouse) */
  griglia.addEventListener("contextmenu", (evento) => {
    if (!evento.target.closest(".ps-cella")) return;
    evento.preventDefault();                                     // niente menu del browser sul campo
    const i = casellaDa(evento);
    if (i >= 0 && ultimoPuntatore === "mouse") segna(i);         // sul telefono ci pensa la pressione lunga
  });

  /* frecce per muoversi, F per la stella (Invio e spazio cliccano da soli) */
  const FRECCE = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
  griglia.addEventListener("keydown", (evento) => {
    const casella = evento.target.closest(".ps-cella");
    if (!casella) return;
    const i = Number(casella.dataset.i);
    if (FRECCE[evento.key]) {
      evento.preventDefault();
      const riga = Math.min(campo.righe - 1, Math.max(0, campo.riga(i) + FRECCE[evento.key][0]));
      const colonna = Math.min(campo.colonne - 1, Math.max(0, campo.colonna(i) + FRECCE[evento.key][1]));
      sposta(riga * campo.colonne + colonna, true);
    } else if ((evento.key === "f" || evento.key === "F") && !campo.finito) {
      evento.preventDefault();
      segna(i);
    }
  });

  /* la casella i diventa quella raggiungibile con Tab (fuoco = true: ci va subito) */
  function sposta(i, fuoco) {
    caselle[attiva].tabIndex = -1;
    attiva = i;
    caselle[i].tabIndex = 0;
    if (fuoco) caselle[i].focus();
  }


  /* =================================================================
     11. PULSANTI E AVVIO
     ================================================================= */
  elemento("modo").addEventListener("click", () => {          // "Segnala"
    modoSegna = !modoSegna;
    elemento("modo").setAttribute("aria-pressed", String(modoSegna));
    griglia.classList.toggle("ps-modo-segna", modoSegna);
  });
  elemento("aiuto").addEventListener("click", chiediAiuto);    // "Aiuto"
  elemento("nuova").addEventListener("click", nuovaPartita);   // "Nuova"
  elemento("ancora").addEventListener("click", () => { nuovaPartita(); window.scrollTo({ top: 0 }); });   // "Nuova partita" sotto l'esito
  addEventListener("resize", dimensiona);
  addEventListener("load", dimensiona);                        // dopo i font, le misure sono definitive

  nuovaPartita();
})();
