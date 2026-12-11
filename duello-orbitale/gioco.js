/* =====================================================================
   DUELLO ORBITALE – Giochi SAT
   Due giocatori sullo stesso schermo. Per ogni evento ambientale si
   sceglie il sensore giusto e si punta il raggio sull'evento, che si
   muove sul pianeta (ogni evento un po' più veloce del precedente).
   Contano conoscenza, velocità e precisione.

   Due modalità:
     "sim"   Duello simultaneo: tutti e due insieme (monitor multitouch)
     "turn"  Tocchi alternati: prima il blu, poi l'arancione

   Punti per un evento inquadrato: 100 + 2 per ogni secondo rimasto
   + precisione (fino a 20) + 25 a chi arriva primo nel duello simultaneo.

   INDICE
     1. Impostazioni        sensori ed eventi
     2. Stato della partita
     3. Sensori dei giocatori
     4. Inizio partita
     5. L'evento che si muove sul pianeta
     6. Inizio di un evento e cartello del turno
     7. Tempo
     8. Puntare il raggio
     9. Turno successivo e fine dell'evento
    10. Raggio e mirino sul pianeta
    11. Trascinare il raggio (dito o mouse)
    12. Risultato finale
    13. Pulsanti e avvio
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI
     ================================================================= */
  const SENSORI = [
    { id: "termico", nome: "Termico IR" },
    { id: "radar",   nome: "Radar" },
    { id: "multi",   nome: "Multispettrale" },
    { id: "ottico",  nome: "Ottico HR" }
  ];

  /* gli eventi, in ordine; x, y = punto di partenza sull'arena (in %) */
  const EVENTI = [
    { nome: "Incendio boschivo",         sensore: "termico", icona: "🔥", x: 39, y: 49, perche: "Il calore dell’incendio viene rilevato dal sensore termico." },
    { nome: "Alluvione sotto le nuvole", sensore: "radar",   icona: "🌊", x: 61, y: 56, perche: "Il radar attraversa le nuvole e distingue le aree allagate." },
    { nome: "Deforestazione",            sensore: "multi",   icona: "🌳", x: 42, y: 66, perche: "Il multispettrale rileva i cambiamenti della vegetazione." },
    { nome: "Nuovi edifici e strade",    sensore: "ottico",  icona: "🏙️", x: 61, y: 68, perche: "L’ottico ad alta risoluzione mostra i dettagli urbani." },
    { nome: "Movimento di una frana",    sensore: "radar",   icona: "⛰️", x: 52, y: 43, perche: "Il radar misura piccoli spostamenti del terreno." },
    { nome: "Fioritura algale",          sensore: "multi",   icona: "🟢", x: 50, y: 73, perche: "Il multispettrale riconosce la clorofilla nell’acqua." }
  ];

  const SECONDI = 15;           // tempo per ogni evento (o per ogni turno)
  const BLOCCO = 2000;          // sensore sbagliato: satellite bloccato per 2 secondi
  const DISTANZA_MASSIMA = 13;  // quanto vicino all'evento bisogna puntare (in % dell'arena)

  const elemento = (id) => document.getElementById(id);
  const nomeSensore = (id) => SENSORI.find((s) => s.id === id)?.nome || id;


  /* =================================================================
     2. STATO DELLA PARTITA
     ================================================================= */
  let modalita = "sim";         // "sim" o "turn"
  let indice = 0;               // l'evento di adesso (0 = il primo)
  let tempo = SECONDI;          // secondi rimasti
  let orologio = null;
  let fase = "idle";            // "ready" (cartello del turno) → "play" → "transition" / "result" → "final"
  let turno = 1;                // tocchi alternati: 1 = blu, 2 = arancione
  let giocatori = [];           // { name, score, sensor, done, locked }
  const trascinamenti = new Map();   // dito (pointerId) → giocatore che sta trascinando il raggio

  /* l'evento in movimento: posizione e velocità in % dell'arena */
  const bersaglio = { x: 50, y: 55, vx: 0, vy: 0, fotogramma: null, ultimo: 0 };

  const giocatore = (n) => giocatori[n - 1];


  /* =================================================================
     3. SENSORI DEI GIOCATORI
     Quattro pulsanti per pannello, più "Punta e trascina".
     ================================================================= */
  function creaSensori() {
    document.querySelectorAll(".sensors").forEach((riquadro) => {
      const n = Number(riquadro.dataset.player);
      riquadro.innerHTML = SENSORI.map((s) => `<button class="sensor" data-id="${s.id}">${s.nome}</button>`).join("");
      riquadro.querySelectorAll("button").forEach((pulsante) =>
        pulsante.addEventListener("pointerdown", (evento) => {
          evento.preventDefault();
          scegliSensore(n, pulsante.dataset.id);
        }));
      const punta = document.createElement("button");
      punta.className = "aimpad";
      punta.dataset.player = n;
      punta.textContent = "PUNTA E TRASCINA";
      riquadro.after(punta);
    });
  }

  function pulsantiSensori(n) {
    return document.querySelector(`.sensors[data-player="${n}"]`).querySelectorAll("button");
  }

  function scegliSensore(n, id) {
    const g = giocatore(n);
    const puoScegliere = fase === "play" || (modalita === "turn" && fase === "ready" && turno === n);
    if (!puoScegliere || g.done || Date.now() < g.locked || (modalita === "turn" && turno !== n)) return;
    g.sensor = id;
    pulsantiSensori(n).forEach((pulsante) => pulsante.classList.toggle("selected", pulsante.dataset.id === id));
    if (modalita === "turn" && fase === "ready") {
      elemento(`msg${n}`).textContent = `${nomeSensore(id)} selezionato. Ora premi “Inizia turno”.`;
      elemento("turnStart").disabled = false;
    } else {
      elemento(`msg${n}`).textContent = `${nomeSensore(id)} selezionato: punta l’evento.`;
    }
  }


  /* =================================================================
     4. INIZIO PARTITA
     ================================================================= */
  function inizia(scelta) {
    modalita = scelta;
    giocatori = [
      { name: elemento("name1").value.trim() || "Blu",       score: 0, sensor: null, done: false, locked: 0 },
      { name: elemento("name2").value.trim() || "Arancione", score: 0, sensor: null, done: false, locked: 0 }
    ];
    elemento("p1name").textContent = giocatori[0].name;
    elemento("p2name").textContent = giocatori[1].name;
    elemento("score1").textContent = "0";          // in una rivincita i punti ripartono da zero
    elemento("score2").textContent = "0";
    elemento("setup").classList.add("hidden");
    elemento("game").classList.remove("hidden");
    window.GiochiSATStats?.recordPlay("duello-orbitale");   // conteggio anonimo delle partite
    indice = 0;
    iniziaEvento();
  }


  /* =================================================================
     5. L'EVENTO CHE SI MUOVE SUL PIANETA
     Va dritto e rimbalza sul bordo del pianeta; a ogni evento è un po'
     più veloce. Le posizioni sono in % dell'arena, i calcoli in pixel.
     ================================================================= */
  function preparaMovimento() {
    fermaMovimento();
    const e = EVENTI[indice], velocita = 5.2 + indice * .9, angolo = .58 + indice * .43;
    bersaglio.x = e.x;
    bersaglio.y = e.y;
    bersaglio.vx = Math.cos(angolo) * velocita * (indice % 2 ? -1 : 1);
    bersaglio.vy = Math.sin(angolo) * velocita;
    elemento("target").style.left = bersaglio.x + "%";
    elemento("target").style.top = bersaglio.y + "%";
  }

  function avviaMovimento() {
    fermaMovimento();
    bersaglio.ultimo = performance.now();
    bersaglio.fotogramma = requestAnimationFrame(muovi);
  }

  function fermaMovimento() {
    if (bersaglio.fotogramma !== null) cancelAnimationFrame(bersaglio.fotogramma);
    bersaglio.fotogramma = null;
    bersaglio.ultimo = 0;
  }

  function muovi(ora) {
    if (fase !== "play") { bersaglio.fotogramma = null; return; }
    const arena = elemento("arena"), pianeta = arena.querySelector(".earth"), cerchio = elemento("target");
    const ra = arena.getBoundingClientRect(), rp = pianeta.getBoundingClientRect();
    const dt = Math.min(.05, (ora - bersaglio.ultimo) / 1000);   // secondi dall'ultimo fotogramma (al massimo 0,05)
    bersaglio.ultimo = ora;

    /* da % a pixel, e un passo avanti */
    let x = bersaglio.x / 100 * ra.width, y = bersaglio.y / 100 * ra.height;
    let vx = bersaglio.vx / 100 * ra.width, vy = bersaglio.vy / 100 * ra.height;
    x += vx * dt;
    y += vy * dt;

    /* se esce dal pianeta torna sul bordo e rimbalza */
    const cx = rp.left - ra.left + rp.width / 2, cy = rp.top - ra.top + rp.height / 2;
    const raggio = Math.max(12, Math.min(rp.width, rp.height) / 2 - Math.max(cerchio.offsetWidth, cerchio.offsetHeight) / 2 - 8);
    const dx = x - cx, dy = y - cy, distanza = Math.hypot(dx, dy);
    if (distanza > raggio) {
      const nx = dx / distanza, ny = dy / distanza;
      x = cx + nx * raggio;
      y = cy + ny * raggio;
      const prodotto = vx * nx + vy * ny;
      vx -= 2 * prodotto * nx;
      vy -= 2 * prodotto * ny;
    }

    /* da pixel a % */
    bersaglio.x = x / Math.max(1, ra.width) * 100;
    bersaglio.y = y / Math.max(1, ra.height) * 100;
    bersaglio.vx = vx / Math.max(1, ra.width) * 100;
    bersaglio.vy = vy / Math.max(1, ra.height) * 100;
    cerchio.style.left = bersaglio.x + "%";
    cerchio.style.top = bersaglio.y + "%";
    bersaglio.fotogramma = requestAnimationFrame(muovi);
  }


  /* =================================================================
     6. INIZIO DI UN EVENTO E CARTELLO DEL TURNO
     ================================================================= */
  function iniziaEvento() {
    if (indice >= EVENTI.length) { fine(); return; }
    fase = modalita === "turn" ? "ready" : "play";
    tempo = SECONDI;
    turno = 1;
    const e = EVENTI[indice];
    elemento("round").textContent = `Evento ${indice + 1} di ${EVENTI.length} · velocità ${indice + 1}`;
    elemento("eventName").textContent = e.nome;
    elemento("eventIcon").textContent = e.icona;
    preparaMovimento();
    elemento("centerMsg").textContent = modalita === "sim"
      ? "Scegliete il sensore e puntate l’evento"
      : `Prima ${giocatori[0].name}, poi ${giocatori[1].name}`;

    giocatori.forEach((g, i) => {
      g.sensor = null;
      g.done = false;
      g.locked = 0;
      elemento(`msg${i + 1}`).textContent = "Scegli un sensore.";
      elemento(`p${i + 1}`).classList.remove("winner", "locked");
      pulsantiSensori(i + 1).forEach((pulsante) => {
        pulsante.classList.remove("selected");
        pulsante.disabled = modalita === "turn" && i !== 0;   // a turni comincia il blu
      });
    });
    togliMirini();

    if (modalita === "turn") {
      mostraTurno();
    } else {
      avviaOrologio();
      avviaMovimento();
    }
  }

  /* tocchi alternati: cartello con evento, giocatore di turno e istruzioni */
  function mostraTurno() {
    const g = giocatori[turno - 1], e = EVENTI[indice];
    elemento("turnEvent").textContent = `${e.icona} Evento: ${e.nome}`;
    elemento("turnName").textContent = `Turno di ${g.name}`;
    elemento("turnInstructions").textContent =
      `1. Scegli il sensore adatto all’evento nel pannello ${turno === 1 ? "blu" : "arancione"}. 2. Premi “Inizia turno”. 3. Hai 15 secondi per centrarlo.`;
    elemento("turnBanner").style.setProperty("--tc", turno === 1 ? "var(--p1)" : "var(--p2)");
    elemento("turnStart").disabled = !g.sensor;
    elemento("turnBanner").classList.remove("hidden");
    elemento(`msg${turno}`).textContent = g.sensor ? "Sensore scelto. Premi “Inizia turno”." : "Scegli un sensore, poi avvia il turno.";
    fase = "ready";
  }

  /* "Inizia turno" */
  elemento("turnStart").addEventListener("pointerdown", (evento) => {
    evento.preventDefault();
    if (fase !== "ready") return;
    if (!giocatore(turno).sensor) {
      elemento(`msg${turno}`).textContent = "Prima scegli un sensore nel tuo pannello.";
      return;
    }
    elemento("turnBanner").classList.add("hidden");
    fase = "play";
    tempo = SECONDI;
    elemento(`msg${turno}`).textContent = "Punta e centra l’evento in movimento.";
    avviaOrologio();
    avviaMovimento();
  });


  /* =================================================================
     7. TEMPO (15 secondi per evento, o per turno)
     ================================================================= */
  function avviaOrologio() {
    clearInterval(orologio);
    elemento("timer").textContent = tempo;
    const partenza = Date.now();
    orologio = setInterval(() => {
      tempo = Math.max(0, SECONDI - Math.floor((Date.now() - partenza) / 1000));
      elemento("timer").textContent = tempo;
      if (tempo <= 0) {
        clearInterval(orologio);
        if (modalita === "turn") tempoDelTurnoScaduto();
        else fineEvento();
      }
    }, 200);
  }

  function tempoDelTurnoScaduto() {
    if (fase !== "play") return;
    fase = "transition";
    fermaMovimento();
    elemento(`msg${turno}`).textContent = "Tempo scaduto: nessun punto in questo turno.";
    elemento(`p${turno}`).classList.remove("winner");
    setTimeout(turnoSuccessivo, 900);
  }


  /* =================================================================
     8. PUNTARE IL RAGGIO
     n = giocatore; x, y = punto scelto (in % dell'arena)
     ================================================================= */
  function punta(n, x, y) {
    const g = giocatore(n), e = EVENTI[indice];
    if (fase !== "play" || g.done || Date.now() < g.locked || (modalita === "turn" && turno !== n)) return;
    if (!g.sensor) { elemento(`msg${n}`).textContent = "Prima scegli un sensore."; return; }

    disegnaMirino(n, x, y);
    const distanza = Math.hypot(x - bersaglio.x, y - bersaglio.y);

    if (g.sensor !== e.sensore) {                      // sensore sbagliato: bloccato
      g.locked = Date.now() + BLOCCO;
      elemento(`p${n}`).classList.add("locked");
      elemento(`msg${n}`).textContent = "Sensore errato: satellite bloccato 2 secondi.";
      setTimeout(() => elemento(`p${n}`).classList.remove("locked"), BLOCCO);
      return;
    }
    if (distanza > DISTANZA_MASSIMA) {
      elemento(`msg${n}`).textContent = "Sensore giusto, ma devi centrare meglio l’evento.";
      return;
    }

    /* inquadrato! */
    g.done = true;
    const precisione = Math.max(0, Math.round(20 - distanza));
    const primo = modalita === "sim" && !giocatori.some((altro, i) => i !== n - 1 && altro.done);
    const punti = 100 + Math.max(0, tempo * 2) + precisione + (primo ? 25 : 0);
    g.score += punti;
    elemento(`score${n}`).textContent = g.score;
    elemento(`msg${n}`).textContent = `Evento inquadrato: +${punti} punti!`;
    elemento(`p${n}`).classList.add("winner");

    if (modalita === "turn") {
      clearInterval(orologio);
      fermaMovimento();
      setTimeout(turnoSuccessivo, 1100);
    } else if (giocatori.every((altro) => altro.done)) {
      clearInterval(orologio);
      fermaMovimento();
      setTimeout(fineEvento, 1300);
    }
  }


  /* =================================================================
     9. TURNO SUCCESSIVO E FINE DELL'EVENTO
     ================================================================= */
  function turnoSuccessivo() {
    if (turno !== 1) { fineEvento(); return; }
    elemento("p1").classList.remove("winner", "locked");
    turno = 2;
    giocatori[1].sensor = null;
    giocatori[1].done = false;
    document.querySelectorAll(".sensor").forEach((pulsante) => {
      pulsante.disabled = pulsante.closest(".sensors").dataset.player !== "2";
    });
    togliMirini();
    preparaMovimento();
    elemento("centerMsg").textContent = `Ora tocca a ${giocatori[1].name}`;
    mostraTurno();
  }

  /* mostra il sensore giusto e perché; dopo 3,5 secondi l'evento successivo */
  function fineEvento() {
    if (fase === "result") return;
    fase = "result";
    clearInterval(orologio);
    fermaMovimento();
    document.querySelectorAll(".sensor").forEach((pulsante) => { pulsante.disabled = true; });
    const e = EVENTI[indice];
    elemento("centerMsg").textContent = `${nomeSensore(e.sensore)} — ${e.perche}`;
    setTimeout(() => { indice++; iniziaEvento(); }, 3500);
  }


  /* =================================================================
     10. RAGGIO E MIRINO SUL PIANETA
     Il raggio parte dal lato del giocatore (blu a sinistra, arancione
     a destra) e arriva al mirino.
     ================================================================= */
  function togliMirini() {
    document.querySelectorAll(".beam,.cross").forEach((x) => x.remove());
  }

  function disegnaMirino(n, x, y) {
    const arena = elemento("arena");
    arena.querySelectorAll(`.mark${n}`).forEach((vecchio) => vecchio.remove());
    const partenzaX = n === 1 ? 0 : 100, partenzaY = 58;
    const dx = x - partenzaX, dy = y - partenzaY;
    const lunghezza = Math.hypot(dx, dy), angolo = Math.atan2(dy, dx) * 180 / Math.PI;

    const raggio = document.createElement("i");
    raggio.className = `beam p${n} mark${n}`;
    raggio.style.cssText = `left:${partenzaX}%;top:${partenzaY}%;width:${lunghezza}%;transform:rotate(${angolo}deg)`;

    const mirino = document.createElement("i");
    mirino.className = `cross mark${n}`;
    mirino.style.setProperty("--pc", n === 1 ? "var(--p1)" : "var(--p2)");
    mirino.style.left = x + "%";
    mirino.style.top = y + "%";
    arena.append(raggio, mirino);
  }


  /* =================================================================
     11. TRASCINARE IL RAGGIO (dito o mouse)
     Si preme "Punta e trascina" e si porta il raggio sull'evento:
     due dita possono trascinare insieme (duello simultaneo).
     A tocchi alternati si può anche toccare direttamente l'arena.
     ================================================================= */

  /* punto del puntatore in % dell'arena (inside = dentro l'arena) */
  function coordinate(evento) {
    const r = elemento("arena").getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(100, (evento.clientX - r.left) / r.width * 100)),
      y: Math.max(0, Math.min(100, (evento.clientY - r.top) / r.height * 100)),
      inside: evento.clientX >= r.left && evento.clientX <= r.right && evento.clientY >= r.top && evento.clientY <= r.bottom
    };
  }

  function preparaTrascinamento() {
    document.querySelectorAll(".aimpad").forEach((pulsante) =>
      pulsante.addEventListener("pointerdown", (evento) => {
        evento.preventDefault();
        const n = Number(pulsante.dataset.player), g = giocatore(n);
        if (!g || fase !== "play" || (modalita === "turn" && turno !== n)) return;
        if (!g.sensor) { elemento(`msg${n}`).textContent = "Prima scegli un sensore."; return; }
        trascinamenti.set(evento.pointerId, n);
        pulsante.setPointerCapture?.(evento.pointerId);
        elemento(`msg${n}`).textContent = "Trascina il raggio fino all’evento.";
      }));
  }

  document.addEventListener("pointermove", (evento) => {
    const n = trascinamenti.get(evento.pointerId);
    if (!n) return;
    const q = coordinate(evento);
    disegnaMirino(n, q.x, q.y);
  });

  document.addEventListener("pointerup", (evento) => {
    const n = trascinamenti.get(evento.pointerId);
    if (!n) return;
    trascinamenti.delete(evento.pointerId);
    const q = coordinate(evento);
    if (q.inside) punta(n, q.x, q.y);
    else elemento(`msg${n}`).textContent = "Rilascia il raggio sopra il pianeta.";
  });

  elemento("arena").addEventListener("pointerdown", (evento) => {
    if (modalita !== "turn" || evento.target.closest("#turnBanner")) return;
    const q = coordinate(evento);
    punta(turno, q.x, q.y);
  });


  /* =================================================================
     12. RISULTATO FINALE
     ================================================================= */
  function fine() {
    fase = "final";
    clearInterval(orologio);
    fermaMovimento();
    elemento("game").classList.add("hidden");
    elemento("final").classList.remove("hidden");
    const [blu, arancione] = giocatori;
    elemento("winner").textContent = blu.score === arancione.score
      ? "Pareggio orbitale!"
      : `${blu.score > arancione.score ? blu.name : arancione.name} vince il duello!`;
    elemento("finalText").textContent = "Avete completato i sei eventi ambientali scegliendo e orientando i sensori.";
    elemento("f1name").textContent = blu.name;
    elemento("f2name").textContent = arancione.name;
    elemento("f1score").textContent = blu.score;
    elemento("f2score").textContent = arancione.score;
  }


  /* =================================================================
     13. PULSANTI E AVVIO
     ================================================================= */
  document.querySelectorAll(".mode").forEach((pulsante) =>
    pulsante.addEventListener("click", () => inizia(pulsante.dataset.mode)));   // "Duello simultaneo" / "Tocchi alternati"

  elemento("again").addEventListener("click", () => {          // "Rivincita"
    elemento("final").classList.add("hidden");
    elemento("setup").classList.remove("hidden");
  });

  elemento("full").addEventListener("click", async () => {     // "Schermo intero"
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch (_) { /* il browser non lo permette */ }
  });

  creaSensori();
  preparaTrascinamento();

  /* il giocatore blu usa il soprannome comune, se c'è */
  const soprannome = GiochiSAT.nome.get();
  if (soprannome) elemento("name1").value = soprannome.slice(0, 12);
})();
