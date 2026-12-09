/* =====================================================================
   IL SENSORE GIUSTO – Giochi SAT
   Attorno al globo girano quattro satelliti, ognuno con un sensore
   diverso. Per ogni problema (incendio, alluvione…) si tocca il
   satellite con il sensore adatto, poi si trascina il suo footprint
   (l'area che osserva) proprio sopra al problema.

   La difficoltà (quanto bisogna essere precisi, aiuto sì o no) si
   sceglie con le parti comuni dei Giochi SAT: assets/config.js →
   livelli → "sensore-adatto".

   INDICE
     1. Impostazioni        sensori, problemi, centro del globo
     2. Stato della partita
     3. Orbite: i satelliti girano attorno al globo
     4. Disegni             emblemi, icone, riquadri dei problemi
     5. Legenda e satelliti
     6. Nuova partita e nuovo problema
     7. Scegliere il satellite
     8. Puntare il footprint
     9. Problema rilevato: spiegazione e diario
    10. Trascinare il footprint
    11. Problema successivo, resoconto e coriandoli
    12. Avvio
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI
     ================================================================= */

  /* I quattro sensori. rx, ry, tilt = forma e inclinazione dell'orbita;
     period = secondi per un giro; dir = verso (1 o -1); phase = punto di
     partenza sull'orbita. */
  const SENSORI = [
    { id: "termico", nome: "Termico IR",     desc: "vede il calore",        colore: "#ef4444", rx: 245, ry: 198, tilt: 0,   period: 19, dir: 1,  phase: 0.3 },
    { id: "radar",   nome: "Radar",          desc: "attraversa le nuvole",  colore: "#10b981", rx: 250, ry: 186, tilt: 18,  period: 23, dir: -1, phase: 1.8 },
    { id: "multi",   nome: "Multispettrale", desc: "legge la vegetazione",  colore: "#a855f7", rx: 232, ry: 210, tilt: -14, period: 17, dir: 1,  phase: 3.2 },
    { id: "ottico",  nome: "Ottico HR",      desc: "dettagli alta ris.",    colore: "#3b82f6", rx: 250, ry: 184, tilt: 8,   period: 21, dir: -1, phase: 4.7 }
  ];

  /* I problemi, in ordine. tipo = disegno del riquadro; sensore = quello
     giusto; hx, hy = posizione sul globo; righe = spiegazione finale. */
  const PROBLEMI = [
    {
      problema: "Incendio boschivo", tipo: "fuoco", colore: "#f97316", sensore: "termico", hx: 255, hy: 205,
      domanda: "Sul globo è scoppiato un incendio. Con quale sensore lo rilevi meglio?",
      righe: ["Il fuoco è caldissimo: il sensore termico a infrarossi lo vede dal calore.", "Funziona anche tra il fumo e persino di notte."]
    },
    {
      problema: "Alluvione", tipo: "acqua", colore: "#2563eb", sensore: "radar", hx: 395, hy: 210,
      domanda: "Un fiume ha allagato i campi, ma è tutto nuvoloso. Quale sensore usi?",
      righe: ["Il radar attraversa le nuvole e distingue bene l'acqua.", "Perfetto per le alluvioni, anche col brutto tempo e di notte."]
    },
    {
      problema: "Deforestazione", tipo: "albero", colore: "#b45309", sensore: "multi", hx: 250, hy: 300,
      domanda: "Una foresta è stata tagliata. Quale sensore se ne accorge?",
      righe: ["Il multispettrale misura la luce che le piante riflettono.", "Vede il verde sparire confrontando le immagini nel tempo."]
    },
    {
      problema: "Nuova urbanizzazione", tipo: "edifici", colore: "#e11d48", sensore: "ottico", hx: 400, hy: 300,
      domanda: "Sono comparsi nuovi edifici e strade. Quale sensore mostra i dettagli?",
      righe: ["L'ottico ad alta risoluzione mostra case e strade con grande nitidezza.", "Ideale per seguire la crescita delle città."]
    },
    {
      problema: "Frana / terreno che si muove", tipo: "frana", colore: "#a16207", sensore: "radar", hx: 320, hy: 175,
      domanda: "Un versante si sta muovendo di pochi millimetri. Quale sensore lo misura?",
      righe: ["Il radar riesce a misurare spostamenti minuscoli del suolo.", "Serve a tenere d'occhio frane e cedimenti prima che diventino pericolosi."]
    },
    {
      problema: "Alghe nel lago", tipo: "alghe", colore: "#16a34a", sensore: "multi", hx: 320, hy: 330,
      domanda: "Un lago è diventato verde. Quale sensore capisce che sono alghe?",
      righe: ["Il multispettrale legge il colore dell'acqua e rivela le alghe (clorofilla).", "Aiuta a controllare la qualità dell'acqua."]
    }
  ];

  /* centro e raggio del globo nel disegno (coordinate del viewBox 640×520) */
  const GLOBO = { x: 320, y: 250, r: 132 };

  /* difficoltà: tolleranza = distanza entro cui il footprint si aggancia;
     aiuto = il bordo del footprint diventa continuo quando si è vicini */
  const LIVELLO = GiochiSAT.difficolta.parametri("sensore-adatto") || { tolleranza: 30, aiuto: true };

  const trova = (selettore) => document.querySelector(selettore);
  const scena = trova("#scene");


  /* =================================================================
     2. STATO DELLA PARTITA
     ================================================================= */
  let indice = 0;             // il problema di adesso (0 = il primo)
  let monitorati = 0;         // problemi rilevati
  let alPrimoColpo = 0;       // problemi risolti senza sbagliare sensore
  let sbagliato = false;      // in questo problema si è già scelto un sensore sbagliato
  let fase = "scegli";        // "scegli" il satellite → "punta" il footprint → "fatto"
  let footprint = { x: 320, y: 250 };   // posizione del footprint
  let trascinando = false;
  let sensoreScelto = null;
  let orbitaScelta = null;


  /* =================================================================
     3. ORBITE: I SATELLITI GIRANO ATTORNO AL GLOBO
     Ogni orbita è un'ellisse inclinata; a ogni fotogramma si calcola
     dove si trova ogni satellite e lo si sposta lì.
     ================================================================= */
  const GIRO = Math.PI * 2;
  const INIZIO = performance.now();
  const ORBITE = SENSORI.map((s) => ({
    id: s.id,
    rx: s.rx,
    ry: s.ry,
    tilt: (s.tilt || 0) * Math.PI / 180,      // gradi → radianti
    w: (s.dir || 1) * GIRO / s.period,        // velocità (radianti al secondo)
    phase: s.phase || 0,
    x: GLOBO.x,                               // posizione attuale (aggiornata a ogni fotogramma)
    y: GLOBO.y
  }));

  /* posizione sull'orbita dopo t secondi */
  function posizioneSuOrbita(orbita, t) {
    const angolo = orbita.phase + orbita.w * t;
    const bx = orbita.rx * Math.cos(angolo), by = orbita.ry * Math.sin(angolo);
    const c = Math.cos(orbita.tilt), s = Math.sin(orbita.tilt);
    return { x: GLOBO.x + bx * c - by * s, y: GLOBO.y + bx * s + by * c };
  }

  /* sposta i satelliti nella posizione del momento t */
  function posizionaSatelliti(t, aggiornaOrbite) {
    ORBITE.forEach((orbita, i) => {
      const p = posizioneSuOrbita(orbita, t);
      if (aggiornaOrbite) { orbita.x = p.x; orbita.y = p.y; }
      const satellite = document.getElementById("sat" + i);
      if (satellite) satellite.setAttribute("transform", `translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`);
    });
  }

  /* le orbite tratteggiate, una per sensore */
  function disegnaOrbite() {
    document.getElementById("orbits").innerHTML = SENSORI.map((o) =>
      `<ellipse cx="${GLOBO.x}" cy="${GLOBO.y}" rx="${o.rx}" ry="${o.ry}" fill="none" stroke="${o.colore}" stroke-width="1.2" stroke-dasharray="2 9" opacity=".32" transform="rotate(${o.tilt || 0} ${GLOBO.x} ${GLOBO.y})"/>`
    ).join("");
  }

  /* animazione continua: muove i satelliti e, se serve, il raggio */
  function fotogramma(ora) {
    posizionaSatelliti((ora - INIZIO) / 1000, true);
    if ((fase === "punta" || fase === "fatto") && orbitaScelta) disegnaRaggio();
    requestAnimationFrame(fotogramma);
  }
  requestAnimationFrame(fotogramma);


  /* =================================================================
     4. DISEGNI (SVG)
     ================================================================= */

  /* simbolo del sensore sul corpo del satellite */
  function emblema(id) {
    if (id === "termico") return '<path d="M0 -6 C3 -2 5 0 3 4 C2 2 1 2 0 3 C-1 2 -2 2 -3 4 C-5 0 -3 -2 0 -6Z" fill="var(--c)"/>';
    if (id === "radar") return '<g fill="none" stroke="var(--c)" stroke-width="2"><path d="M-6 3 A7 7 0 0 1 6 3"/><path d="M-3 3 A4 4 0 0 1 3 3"/></g><circle cy="3" r="1.6" fill="var(--c)"/>';
    if (id === "multi") return '<rect x="-6" y="-5" width="12" height="3.1" fill="#ef4444"/><rect x="-6" y="-1.4" width="12" height="3.1" fill="#22c55e"/><rect x="-6" y="2.2" width="12" height="3.1" fill="#3b82f6"/>';
    return '<circle r="6" fill="none" stroke="var(--c)" stroke-width="2"/><circle r="2.4" fill="var(--c)"/>';   // ottico
  }

  /* tetti delle case per il riquadro "edifici": 3×3, due colori alternati */
  let TETTI = "";
  {
    const colori = ["#c8705a", "#8f99a8"];
    let k = 0;
    for (const gy of [-13, -2, 9]) {
      for (const gx of [-16, -5, 6]) {
        TETTI += `<rect x="${gx}" y="${gy}" width="9" height="9" rx="1.5" fill="${colori[k % 2]}"/>`;
        k++;
      }
    }
  }

  /* il paesaggio dentro il cerchio del problema */
  const PAESAGGI = {
    fuoco: '<rect x="-28" y="-28" width="56" height="56" fill="#5aa84e"/><rect x="-28" y="6" width="56" height="22" fill="#4c9a44"/><circle cx="-15" cy="12" r="5.5" fill="#3f8f46"/><circle cx="15" cy="15" r="5" fill="#3f8f46"/><path d="M0 -18 C7 -9 11 -3 5 6 C3 2 1 2 0 5 C-1 2 -3 2 -5 6 C-11 -3 -7 -9 0 -18Z" fill="#ff7a1a"/><path d="M0 -12 C4 -6 7 -2 3 5 C2 2 1 2 0 4 C-1 2 -2 2 -3 5 C-7 -2 -4 -6 0 -12Z" fill="#ffd23e"/><g fill="#aab2be" opacity=".85"><circle cx="9" cy="-16" r="5"/><circle cx="16" cy="-21" r="6"/><circle cx="4" cy="-20" r="4"/></g>',
    acqua: '<rect x="-28" y="-28" width="56" height="56" fill="#79b356"/><path d="M-28 -6 Q-10 -14 6 -8 Q20 -3 28 -10 L28 28 L-28 28Z" fill="#3f9fe0"/><g fill="#c85a3c"><path d="M-15 0 l5 -7 5 7z"/><path d="M6 4 l5 -7 5 7z"/></g><g stroke="#dff2ff" stroke-width="1.4" fill="none" opacity=".7"><path d="M-16 13 q6 3 12 0"/><path d="M2 18 q6 3 12 0"/></g>',
    albero: '<rect x="-28" y="-28" width="56" height="56" fill="#3f8f42"/><g fill="#48a24c"><circle cx="-18" cy="-10" r="5"/><circle cx="-9" cy="-16" r="5"/><circle cx="-20" cy="5" r="5"/><circle cx="-8" cy="9" r="6"/><circle cx="-16" cy="17" r="5"/></g><rect x="2" y="-16" width="24" height="34" fill="#a9824f"/><g stroke="#8a6a3c" stroke-width="1.5"><line x1="2" y1="-2" x2="26" y2="-2"/><line x1="14" y1="-16" x2="14" y2="18"/></g><g fill="#7a5a34"><circle cx="8" cy="6" r="2.2"/><circle cx="20" cy="10" r="2.2"/></g>',
    edifici: '<rect x="-28" y="-28" width="56" height="56" fill="#a9c86e"/><rect x="-20" y="-16" width="40" height="34" fill="#cfd2d6"/>' + TETTI + '<g stroke="#aeb3bb" stroke-width="2"><line x1="-20" y1="0" x2="20" y2="0"/><line x1="0" y1="-16" x2="0" y2="18"/></g>',
    frana: '<rect x="-28" y="-28" width="56" height="56" fill="#6cae4c"/><path d="M-20 -18 L2 16 L14 16 L-8 -18Z" fill="#a9824f"/><path d="M-8 16 L14 16 L20 26 L-14 26Z" fill="#8a6a44"/><g fill="#7a746c"><circle cx="0" cy="10" r="3"/><circle cx="8" cy="16" r="2.5"/><circle cx="-4" cy="18" r="2.5"/></g>',
    alghe: '<rect x="-28" y="-28" width="56" height="56" fill="#2f8fd6"/><path d="M-24 6 Q-10 -6 4 2 Q16 8 24 -2 L24 28 L-24 28Z" fill="#2f7fb0" opacity=".5"/><g fill="#3fae4a" opacity=".92"><ellipse cx="-8" cy="-4" rx="12" ry="7"/><ellipse cx="10" cy="6" rx="10" ry="6"/><ellipse cx="0" cy="12" rx="8" ry="5"/></g><g fill="#63c46a"><circle cx="-6" cy="-4" r="2"/><circle cx="8" cy="6" r="2"/></g>'
  };

  /* paesaggio ritagliato a cerchio (clipPath "patchClip" in index.html) */
  function disegnoProblema(tipo) {
    return '<g clip-path="url(#patchClip)"><g transform="scale(1.2)">' + (PAESAGGI[tipo] || "") + "</g></g>";
  }


  /* =================================================================
     5. LEGENDA E SATELLITI
     ================================================================= */

  /* legenda della schermata iniziale: colore, nome e cosa fa ogni sensore */
  function preparaLegenda() {
    trova("#legenda").innerHTML = SENSORI.map((s) =>
      `<div class="s"><span class="d" style="background:${s.colore}"></span><span><b>${s.nome}</b> — ${s.desc}</span></div>`
    ).join("");
  }

  /* i quattro satelliti: pannelli, corpo con l'emblema, etichetta col nome */
  function creaSatelliti() {
    trova("#sats").innerHTML = SENSORI.map((s, i) => `
    <g class="sat" id="sat${i}" data-id="${s.id}" style="--c:${s.colore}">
      <rect class="hit" x="-52" y="-30" width="104" height="86" rx="10" fill="transparent"/>
      <circle class="ring" r="30"/>
      <g class="body">
        <rect x="-40" y="-11" width="22" height="22" rx="3" fill="url(#panelG)" stroke="#0f356f" stroke-width="1.5"/>
        <rect x="18" y="-11" width="22" height="22" rx="3" fill="url(#panelG)" stroke="#0f356f" stroke-width="1.5"/>
        <line x1="-18" y1="0" x2="-14" y2="0" stroke="#8b97a8" stroke-width="3"/><line x1="14" y1="0" x2="18" y2="0" stroke="#8b97a8" stroke-width="3"/>
        <rect x="-15" y="-15" width="30" height="32" rx="8" fill="#eef3fb" stroke="#b7c1d0" stroke-width="1.5"/>
        <g transform="translate(0,1)">${emblema(s.id)}</g>
        <rect x="-7" y="17" width="14" height="6" rx="2" fill="var(--c)"/>
      </g>
      <g class="lab"><rect x="-48" y="30" width="96" height="22" rx="8" fill="#0e1936" stroke="var(--c)" stroke-width="1.5"/>
        <text x="0" y="45" text-anchor="middle" font-family="Poppins, sans-serif" font-weight="600" font-size="12" fill="#eaf2ff">${s.nome}</text></g>
    </g>`).join("");

    posizionaSatelliti((performance.now() - INIZIO) / 1000, false);   // subito al loro posto
    trova("#sats").querySelectorAll(".sat").forEach((satellite) =>
      satellite.addEventListener("click", () => scegliSatellite(satellite.dataset.id, satellite)));
    disegnaOrbite();
  }


  /* =================================================================
     6. NUOVA PARTITA E NUOVO PROBLEMA
     ================================================================= */
  function nuovaPartita() {
    window.GiochiSATStats?.recordPlay("sensore-adatto");   // conteggio anonimo delle partite
    indice = 0;
    monitorati = 0;
    alPrimoColpo = 0;
    trova("#count").textContent = "0";
    trova("#total").textContent = PROBLEMI.length;
    trova("#diario").innerHTML = "";
    trova("#dots").innerHTML = PROBLEMI.map(() => "<i></i>").join("");   // un pallino per problema
    creaSatelliti();
    trova("#start").classList.add("hidden");
    trova("#end").classList.add("hidden");
    trova("#game").classList.remove("hidden");
    mostraProblema(0);
  }

  /* prepara il problema numero i: bersaglio sul globo, scheda, pulsante */
  function mostraProblema(i) {
    const p = PROBLEMI[i];
    fase = "scegli";
    sbagliato = false;
    sensoreScelto = null;
    orbitaScelta = null;

    /* bersaglio: cerchio che pulsa, paesaggio, bordo bianco e colorato, spunta (nascosta) */
    const bersaglio = trova("#hotspot");
    bersaglio.setAttribute("class", "hs");
    bersaglio.style.setProperty("--c", p.colore);
    bersaglio.setAttribute("transform", `translate(${p.hx},${p.hy})`);
    bersaglio.innerHTML = `<circle class="pr" r="34"/>${disegnoProblema(p.tipo)}`
      + `<circle r="32" fill="none" stroke="#ffffff" stroke-width="2.5" opacity=".55"/>`
      + `<circle r="32" fill="none" stroke="${p.colore}" stroke-width="2.5" opacity=".95"/>`
      + `<g class="tick"><circle cx="23" cy="-23" r="10" fill="#22c55e"/><path d="M18.5 -23 l3.4 3.4 6.6 -6.6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g>`;

    /* satelliti tutti uguali, raggio e footprint spenti */
    trova("#sats").querySelectorAll(".sat").forEach((satellite) => satellite.classList.remove("dim", "active", "shake"));
    trova("#beam").classList.remove("on");
    trova("#beam").innerHTML = "";
    trova("#foot").classList.remove("on", "near", "lock");
    trova("#globeCatch").style.pointerEvents = "none";

    /* scheda del problema */
    trova("#probtag").textContent = p.problema;
    trova("#probtag").style.background = p.colore;
    trova("#dquestion").textContent = p.domanda;
    scriviMessaggio("info", "Tocca il satellite con il sensore giusto.");
    trova("#reveal").classList.add("hidden");

    const pulsante = trova("#nextBtn");
    pulsante.disabled = true;
    pulsante.textContent = i === PROBLEMI.length - 1 ? "Vedi il resoconto" : "Prossimo problema";
    trova("#scanhint").textContent = "Scegli il sensore adatto al problema.";
  }

  /* messaggio sotto la domanda: tipo "ok" (verde), "no" (rosa) o "info" (azzurro) */
  function scriviMessaggio(tipo, testo) {
    const messaggio = trova("#fb");
    messaggio.className = "feedback " + tipo;
    messaggio.textContent = testo;
  }


  /* =================================================================
     7. SCEGLIERE IL SATELLITE
     ================================================================= */
  function scegliSatellite(id, satellite) {
    if (fase !== "scegli") return;
    const p = PROBLEMI[indice];

    if (id !== p.sensore) {                     // sbagliato: trema e si riprova
      sbagliato = true;
      satellite.classList.add("shake");
      setTimeout(() => satellite.classList.remove("shake"), 450);
      scriviMessaggio("no", "Questo sensore non è il più adatto. Riprova!");
      return;
    }

    /* giusto: gli altri si spengono, compaiono footprint e raggio */
    sensoreScelto = SENSORI.find((s) => s.id === id);
    orbitaScelta = ORBITE[SENSORI.findIndex((s) => s.id === id)];
    fase = "punta";
    trova("#sats").querySelectorAll(".sat").forEach((altro) => { if (altro !== satellite) altro.classList.add("dim"); });
    satellite.classList.add("active");

    footprint = { x: 2 * GLOBO.x - p.hx, y: 2 * GLOBO.y - p.hy };   // parte dal lato opposto al problema
    restaSulGlobo();
    const foot = trova("#foot");
    foot.style.setProperty("--c", sensoreScelto.colore);
    foot.classList.add("on");
    trova("#beam").style.setProperty("--c", sensoreScelto.colore);
    trova("#beam").classList.add("on");
    aggiornaFootprint();
    trova("#globeCatch").style.pointerEvents = "all";   // ora il globo risponde al dito
    scriviMessaggio("ok", "Sensore giusto! Ora trascina il footprint sul problema.");
    trova("#scanhint").textContent = "Trascina il raggio sul punto esatto.";
  }


  /* =================================================================
     8. PUNTARE IL FOOTPRINT
     ================================================================= */

  /* il footprint non può uscire dal globo (resta 20 unità dentro il bordo) */
  function restaSulGlobo() {
    const dx = footprint.x - GLOBO.x, dy = footprint.y - GLOBO.y;
    const distanza = Math.hypot(dx, dy), massimo = GLOBO.r - 20;
    if (distanza > massimo) {
      footprint.x = GLOBO.x + dx / distanza * massimo;
      footprint.y = GLOBO.y + dy / distanza * massimo;
    }
  }

  /* raggio a forma di trapezio: stretto sul satellite, largo sul footprint */
  function disegnaRaggio() {
    if (!orbitaScelta) return;
    const sx = orbitaScelta.x, sy = orbitaScelta.y;
    const dx = footprint.x - sx, dy = footprint.y - sy, d = Math.hypot(dx, dy) || 1;
    const px = -dy / d, py = dx / d;              // direzione perpendicolare al raggio
    const strettoSat = 5, largoFoot = 34;
    const p1 = [sx + px * strettoSat, sy + py * strettoSat];
    const p2 = [footprint.x + px * largoFoot, footprint.y + py * largoFoot];
    const p3 = [footprint.x - px * largoFoot, footprint.y - py * largoFoot];
    const p4 = [sx - px * strettoSat, sy - py * strettoSat];
    trova("#beam").innerHTML = `<polygon points="${p1} ${p2} ${p3} ${p4}"/><line x1="${sx}" y1="${sy}" x2="${footprint.x}" y2="${footprint.y}"/>`;
  }

  /* sposta il footprint e controlla se è abbastanza vicino al problema */
  function aggiornaFootprint() {
    trova("#foot").setAttribute("transform", `translate(${footprint.x},${footprint.y})`);
    disegnaRaggio();
    const p = PROBLEMI[indice];
    const distanza = Math.hypot(footprint.x - p.hx, footprint.y - p.hy);
    trova("#foot").classList.toggle("near", LIVELLO.aiuto && distanza < LIVELLO.tolleranza * 1.5 && fase === "punta");
    if (fase === "punta" && distanza < LIVELLO.tolleranza) aggancia();
  }


  /* =================================================================
     9. PROBLEMA RILEVATO: SPIEGAZIONE E DIARIO
     ================================================================= */
  function aggancia() {
    fase = "fatto";
    const p = PROBLEMI[indice];

    /* il footprint si centra sul problema e diventa verde */
    footprint = { x: p.hx, y: p.hy };
    trova("#foot").setAttribute("transform", `translate(${footprint.x},${footprint.y})`);
    disegnaRaggio();
    trova("#foot").classList.add("lock");
    trova("#globeCatch").style.pointerEvents = "none";
    trascinando = false;
    trova("#hotspot").classList.add("found");

    /* conteggi */
    trova("#dots").children[indice].classList.add("on");
    monitorati++;
    if (!sbagliato) alPrimoColpo++;
    trova("#count").textContent = monitorati;

    aggiungiAlDiario(p);
    scriviMessaggio("ok", "Rilevato! Problema monitorato.");
    trova("#scanhint").textContent = "Ottimo lavoro.";
    mostraSpiegazione(p);
    trova("#nextBtn").disabled = false;
  }

  /* titolo e righe della spiegazione, che compaiono una ogni 0,9 secondi */
  function mostraSpiegazione(p) {
    const riquadro = trova("#reveal");
    riquadro.classList.remove("hidden");
    riquadro.style.setProperty("--spot", p.colore);
    const titolo = trova("#dtitle");
    titolo.textContent = p.problema;
    titolo.style.color = p.colore;

    const contenitore = trova("#dlines");
    contenitore.innerHTML = "";
    const righe = p.righe.slice();
    let i = 0;
    (function prossimaRiga() {
      if (i >= righe.length) return;
      const riga = document.createElement("div");
      riga.className = "line";
      riga.textContent = righe[i];
      contenitore.appendChild(riga);
      requestAnimationFrame(() => riga.classList.add("show"));   // fa partire la comparsa
      i++;
      setTimeout(prossimaRiga, 900);
    })();
  }

  /* diario di bordo: "problema · sensore" */
  function aggiungiAlDiario(p) {
    const voce = document.createElement("span");
    voce.className = "chip";
    const sensore = SENSORI.find((s) => s.id === p.sensore);
    voce.innerHTML = `<span class="d" style="background:${p.colore}"></span>${p.problema} · ${sensore.nome}`;
    trova("#diario").appendChild(voce);
  }


  /* =================================================================
     10. TRASCINARE IL FOOTPRINT
     Si può prendere il footprint oppure toccare un punto del globo:
     il footprint salta lì e segue il dito.
     ================================================================= */

  /* punto dello schermo → coordinate del disegno */
  function puntoNelDisegno(evento) {
    const p = scena.createSVGPoint();
    p.x = evento.clientX;
    p.y = evento.clientY;
    const q = p.matrixTransform(scena.getScreenCTM().inverse());
    return { x: q.x, y: q.y };
  }

  function seguiPuntatore(evento) {
    const q = puntoNelDisegno(evento);
    footprint.x = q.x;
    footprint.y = q.y;
    restaSulGlobo();
    aggiornaFootprint();
  }

  trova("#globeCatch").addEventListener("pointerdown", (evento) => {
    if (fase !== "punta") return;
    trascinando = true;
    scena.setPointerCapture(evento.pointerId);
    seguiPuntatore(evento);
  });
  trova("#foot").addEventListener("pointerdown", (evento) => {
    if (fase !== "punta") return;
    trascinando = true;
    scena.setPointerCapture(evento.pointerId);
  });
  scena.addEventListener("pointermove", (evento) => {
    if (!trascinando || fase !== "punta") return;
    seguiPuntatore(evento);
  });
  scena.addEventListener("pointerup", () => { trascinando = false; });
  scena.addEventListener("pointercancel", () => { trascinando = false; });


  /* =================================================================
     11. PROBLEMA SUCCESSIVO, RESOCONTO E CORIANDOLI
     ================================================================= */
  function problemaSuccessivo() {
    if (indice >= PROBLEMI.length - 1) { resoconto(); return; }
    indice++;
    mostraProblema(indice);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resoconto() {
    trova("#game").classList.add("hidden");
    trova("#end").classList.remove("hidden");
    trova("#punteggio").textContent = `Al primo colpo: ${alPrimoColpo}/${PROBLEMI.length}`;
    trova("#recap").innerHTML = PROBLEMI.map((p) => {
      const sensore = SENSORI.find((s) => s.id === p.sensore);
      return `<div class="r"><span class="d" style="background:${p.colore}"></span><b>${p.problema}</b><span>${sensore.nome}</span></div>`;
    }).join("");
    coriandoli();
    window.scrollTo({ top: 0, behavior: "smooth" });

    /* avvisa le parti comuni: nella sfida conta i punti e propone il gioco successivo */
    GiochiSAT.fineGioco("sensore-adatto", { punti: alPrimoColpo, giuste: alPrimoColpo, totale: PROBLEMI.length });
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
     12. AVVIO
     ================================================================= */
  preparaLegenda();
  trova("#go").addEventListener("click", nuovaPartita);          // "Inizia"
  trova("#nextBtn").addEventListener("click", problemaSuccessivo);   // "Prossimo problema" / "Vedi il resoconto"
  trova("#again").addEventListener("click", nuovaPartita);       // "Rigioca"
})();
