/* =====================================================================
   GIOCHISAT – SCRIPT COMUNE A TUTTE LE PAGINE
   Da caricare nell'<head>, subito dopo assets/config.js:
     <script src="../assets/config.js"></script>
     <script src="../assets/js/giochisat.js"></script>

   Offre window.GiochiSAT con:
     .nome          soprannome del giocatore (vale finché non si ricarica la pagina)
     .sfida         modalità Sfida (giochi estratti a caso + tempo limite)
     .difficolta    difficoltà dei giochi (si sceglie solo prima di iniziare)
     .fineGioco(id, {completato, punti, giuste, totale})  da chiamare a fine partita
     .punti         punti della Sfida (regole in config.js → punti)
     .dialogo({…})  finestra di dialogo comune
     .contoAllaRovescia(secondi, contenitore, allaFine)  barra del tempo
     .giochi() / .gioco(id)   catalogo dei giochi preso da config.js
     .url(p)        indirizzo assoluto partendo dalla radice del sito
     .testo(t)      testo sicuro da mettere in innerHTML
     .mmss(ms)      tempo come "m:ss"
     .icona(id) / .elencoGiochi(ul, tipo)   per le pagine di Esercitazione
     .stella        la stella del sito (forma e colori)
     .movimentoRidotto  true se il dispositivo chiede meno animazioni

   Convenzione per i giochi: i pulsanti che servono solo in Esercitazione
   (Gioca ancora, Ricomincia, Menu…) hanno l'attributo data-gs-esercitazione
   e durante la Sfida vengono nascosti.

   INDICE
     1. Impostazioni, memoria e piccoli strumenti
     2. Soprannome
     3. Finestra di dialogo
     4. Cielo stellato
     5. Barra in alto
     6. Modalità Sfida: stato salvato
     7. Difficoltà dei giochi
     8. Conto alla rovescia (domande e anomalie)
     9. Sfida in corso: barra della sfida e fine di ogni gioco
    10. Punti della Sfida
    11. Icone ed elenco dei giochi
    12. Avvio e window.GiochiSAT
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI, MEMORIA E PICCOLI STRUMENTI
     ================================================================= */
  const CFG = window.GIOCHISAT_CONFIG || {};

  /* radice del sito: due cartelle sopra questo file (assets/js/) */
  const script = document.currentScript;
  const RADICE = script ? new URL("../../", script.src).href : location.origin + "/";

  /* chiavi della memoria di sessione */
  const CHIAVE_NOME = "giochisat:nome";
  const CHIAVE_SFIDA = "giochisat:sfida";
  const CHIAVE_LIVELLO = "giochisat:livello:";      // + id del gioco: ultima difficoltà scelta

  /* Memoria di sessione: sessionStorage se disponibile, altrimenti in RAM.
     sessionStorage resta nella scheda del browser e sparisce chiudendola. */
  const ram = {};
  const memoria = {
    leggi(chiave) {
      try {
        const valore = sessionStorage.getItem(chiave);
        return valore === null ? (ram[chiave] || null) : valore;
      } catch (_) {
        return ram[chiave] || null;
      }
    },
    scrivi(chiave, valore) {
      ram[chiave] = valore;
      try { sessionStorage.setItem(chiave, valore); } catch (_) { /* modalità privata o bloccata */ }
    },
    togli(chiave) {
      delete ram[chiave];
      try { sessionStorage.removeItem(chiave); } catch (_) { /* ignorato */ }
    }
  };

  /* true se la pagina è stata ricaricata (tasto "ricarica" o F5) */
  function eRicarica() {
    try {
      const navigazione = performance.getEntriesByType("navigation")[0];
      if (navigazione) return navigazione.type === "reload";
      return !!(performance.navigation && performance.navigation.type === 1);
    } catch (_) {
      return false;
    }
  }

  const url = (percorso) => new URL(percorso || "", RADICE).href;
  const giochi = () => (CFG.giochi || []).slice();
  const gioco = (id) => giochi().find((g) => g.id === id) || null;

  /* testo sicuro da mettere dentro innerHTML */
  function testo(t) {
    const d = document.createElement("div");
    d.textContent = t == null ? "" : String(t);
    return d.innerHTML;
  }

  /* copia mescolata di un elenco */
  function mescola(elenco) {
    const a = elenco.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* 83000 ms → "1:23" */
  function mmss(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }

  const movimentoRidotto = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* l'indirizzo dice che la pagina è aperta dalla Sfida (?sfida=1) */
  const apertaDallaSfida = () => /[?&]sfida=1\b/.test(location.search);


  /* =================================================================
     2. SOPRANNOME
     Nessuna registrazione: il soprannome resta in memoria mentre si
     passa da un gioco all'altro e viene dimenticato se si ricarica la
     pagina (utile sui monitor degli eventi, dove giocano persone
     diverse).
     ================================================================= */
  if (eRicarica()) memoria.togli(CHIAVE_NOME);

  const nome = {
    MIN: 2,
    MAX: 15,

    get() { return memoria.leggi(CHIAVE_NOME) || ""; },

    pulisci(v) { return String(v || "").replace(/\s+/g, " ").trim().slice(0, nome.MAX); },

    /* messaggio d'errore, oppure "" se il soprannome va bene */
    errore(v) {
      v = nome.pulisci(v);
      if (v.length < nome.MIN) return `Il soprannome deve avere almeno ${nome.MIN} caratteri.`;
      if (!/^[\p{L}\p{N} ._-]+$/u.test(v)) return "Usa solo lettere, numeri, spazi, punto, trattino o underscore.";
      if (/\d{6,}/.test(v)) return "Niente numeri di telefono: usa un nome di fantasia.";
      return "";
    },

    set(v) {
      v = nome.pulisci(v);
      if (nome.errore(v)) return false;
      memoria.scrivi(CHIAVE_NOME, v);
      /* cambiato durante la sfida: vale anche per l'attestato */
      const s = leggiSfida();
      if (s && (s.stato === "in_corso" || s.stato === "vinta") && s.nome !== v) {
        s.nome = v;
        scriviSfida(s);
      }
      aggiornaChipNome();
      document.dispatchEvent(new CustomEvent("giochisat:nome", { detail: { nome: v } }));
      return true;
    },

    dimentica() {
      memoria.togli(CHIAVE_NOME);
      aggiornaChipNome();
    },

    /* chiede il soprannome con una finestra → Promise(soprannome o null) */
    chiedi(opzioni) {
      opzioni = opzioni || {};
      return new Promise((risolvi) => {
        const d = creaDialogo();
        d.innerHTML =
          '<form method="dialog" novalidate>' +
            `<h2>${testo(opzioni.titolo || "Come ti chiami in orbita?")}</h2>` +
            `<p>${testo(opzioni.testo || "Scegli un soprannome di fantasia, non il tuo nome vero. Lo useremo nei giochi finché non ricarichi la pagina.")}</p>` +
            '<div class="gs-campo"><label for="gs-campo-nome">Soprannome</label>' +
            `<input id="gs-campo-nome" maxlength="${nome.MAX}" autocomplete="off" placeholder="Es. Stella23" value="${testo(nome.get())}"></div>` +
            '<p class="gs-errore" aria-live="polite"></p>' +
            '<div class="gs-azioni"><button type="button" class="gs-btn gs-secondario" value="annulla">Annulla</button>' +
            '<button type="submit" class="gs-btn" value="ok">Conferma</button></div>' +
          "</form>";
        const campo = d.querySelector("input");
        const errore = d.querySelector(".gs-errore");

        d.querySelector('[value="annulla"]').addEventListener("click", () => d.close());
        d.querySelector("form").addEventListener("submit", (ev) => {
          const problema = nome.errore(campo.value);
          if (problema) {
            ev.preventDefault();
            errore.textContent = problema;
            campo.focus();
            return;
          }
          nome.set(campo.value);
        });
        campo.addEventListener("input", () => { errore.textContent = ""; });
        d.addEventListener("close", () => {
          const v = nome.get();
          d.remove();
          risolvi(v || null);
        }, { once: true });

        d.showModal();
        campo.focus();
        campo.select();
      });
    },

    /* collega un campo di testo di un gioco al soprannome comune */
    collega(campo) {
      if (!campo) return;
      if (!campo.value) campo.value = nome.get();
      campo.addEventListener("change", () => { if (!nome.errore(campo.value)) nome.set(campo.value); });
    }
  };

  /* pulsante del soprannome nella barra in alto */
  function aggiornaChipNome() {
    const chip = document.querySelector(".gs-nome");
    const n = nome.get();
    if (!chip) return;
    chip.querySelector("span").textContent = n || "Soprannome";
    chip.classList.toggle("gs-vuoto", !n);
    chip.title = n ? `Soprannome: ${n} (tocca per cambiarlo)` : "Scegli un soprannome";
  }


  /* =================================================================
     3. FINESTRA DI DIALOGO
     GiochiSAT.dialogo({titolo, testo, html, azioni:[{id, etichetta,
     secondario}], annulla, bloccante}) → Promise(id del pulsante)
     ================================================================= */
  function creaDialogo() {
    const d = document.createElement("dialog");
    d.className = "gs-dialogo";
    document.body.appendChild(d);
    return d;
  }

  function dialogo(o) {
    return new Promise((risolvi) => {
      const d = creaDialogo();
      const azioni = o.azioni || [{ id: "ok", etichetta: "OK" }];
      d.innerHTML =
        `<h2>${testo(o.titolo)}</h2>` +
        (o.testo ? `<p>${testo(o.testo)}</p>` : "") +
        (o.html || "") +
        '<div class="gs-azioni">' +
          azioni.map((a) =>
            `<button type="button" class="gs-btn${a.secondario ? " gs-secondario" : ""}" data-id="${testo(a.id)}">${testo(a.etichetta)}</button>`
          ).join("") +
        "</div>";

      let scelta = o.annulla || null;                  // risposta se si chiude con Esc
      d.querySelectorAll("button[data-id]").forEach((b) => {
        b.addEventListener("click", () => {
          scelta = b.getAttribute("data-id");
          d.close();
        });
      });
      if (o.bloccante) d.addEventListener("cancel", (e) => e.preventDefault());   // Esc non chiude
      d.addEventListener("close", () => {
        d.remove();
        risolvi(scelta);
      }, { once: true });

      d.showModal();
      d.querySelector(".gs-azioni button:last-child")?.focus();
    });
  }


  /* =================================================================
     4. CIELO STELLATO
     Puntini fissi, stelle che brillano e, ogni tanto, una cometa.
     Il cielo è sempre uguale per la stessa pagina (numeri casuali con
     seme preso dall'indirizzo).
     ================================================================= */

  /* La stella del sito: la usano il cielo di sfondo e i giochi (es.
     Prato stellato) tramite GiochiSAT.stella. I colori sono in
     giochisat.css (--gs-stella-1/2/3). */
  const STELLA = Object.freeze({
    viewBox: "-12 -12 24 24",
    forma: '<circle r="9" fill="currentColor" opacity=".16"/>' +
      '<path d="M0-12C.9-3.4 3.4-.9 12 0 3.4.9.9 3.4 0 12-.9 3.4-3.4.9-12 0-3.4-.9-.9-3.4 0-12Z" fill="currentColor"/>',
    colori: Object.freeze(["var(--gs-stella-1)", "var(--gs-stella-2)", "var(--gs-stella-3)"])
  });
  const STELLA_SVG = `<svg viewBox="${STELLA.viewBox}">${STELLA.forma}</svg>`;

  /* numeri casuali ripetibili a partire da un seme */
  function casuale(seme) {
    let s = seme >>> 0 || 1;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  /* seme numerico da un testo */
  function semeDa(t) {
    let h = 2166136261;
    for (let i = 0; i < t.length; i++) {
      h ^= t.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function cielo() {
    if (document.querySelector(".gs-cielo") || document.body.hasAttribute("data-gs-senza-cielo")) return;
    const rnd = casuale(semeDa(location.pathname));
    const el = document.createElement("div");
    el.className = "gs-cielo";
    el.setAttribute("aria-hidden", "true");

    /* 140 puntini fissi */
    let puntini = "";
    for (let i = 0; i < 140; i++) {
      const r = [0.6, 0.8, 1, 1, 1.3, 1.7][Math.floor(rnd() * 6)];
      const cx = (rnd() * 100).toFixed(2);
      const cy = (rnd() * 100).toFixed(2);
      const opacita = (0.3 + rnd() * 0.6).toFixed(2);
      puntini += `<circle cx="${cx}%" cy="${cy}%" r="${r}" fill="#FFF6E0" opacity="${opacita}"/>`;
    }
    el.innerHTML = `<svg class="gs-puntini">${puntini}</svg>`;

    /* stelle che brillano (di più nella home) */
    const quante = document.body.classList.contains("gs-pagina-home") ? 10 : 7;
    for (let k = 0; k < quante; k++) {
      const stella = document.createElement("span");
      stella.className = "gs-stella";
      const sinistra = (3 + rnd() * 94).toFixed(1);
      const alto = (2 + rnd() * 70).toFixed(1);
      const misura = [8, 10, 12, 14, 18][Math.floor(rnd() * 5)];
      const colore = STELLA.colori[Math.floor(rnd() * 3)];
      const durata = (2.6 + rnd() * 2.4).toFixed(1);
      const ritardo = (rnd() * 4).toFixed(1);
      stella.style.cssText = `left:${sinistra}%;top:${alto}%;--d:${misura}px;--c:${colore};--t:${durata}s;--ritardo:-${ritardo}s`;
      stella.innerHTML = STELLA_SVG;
      el.appendChild(stella);
    }

    document.body.prepend(el);
    if (!movimentoRidotto) programmaCometa(el, 8000 + Math.random() * 12000);
  }

  function programmaCometa(el, attesa) {
    setTimeout(() => {
      if (!document.hidden) {
        const cometa = document.createElement("span");
        cometa.className = "gs-cometa";
        const dx = -(360 + Math.random() * 260);
        const dy = 160 + Math.random() * 140;
        const coda = Math.atan2(dy, dx) * 180 / Math.PI - 180;          // la coda punta all'indietro
        const x = (55 + Math.random() * 40).toFixed(0);
        const y = (4 + Math.random() * 30).toFixed(0);
        const durata = (1.3 + Math.random() * 0.8).toFixed(2);
        cometa.style.cssText = `--x:${x}%;--y:${y}%;--dx:${dx.toFixed(0)}px;--dy:${dy.toFixed(0)}px;--durata:${durata}s;transform:rotate(${coda.toFixed(1)}deg)`;
        el.appendChild(cometa);
        cometa.addEventListener("animationend", () => cometa.remove());
      }
      programmaCometa(el, 25000 + Math.random() * 35000);   // una ogni 25-60 secondi
    }, attesa);
  }


  /* =================================================================
     5. BARRA IN ALTO
     Pulsante del soprannome e altezza della barra (serve alla barra
     della Sfida, che le sta sotto).
     ================================================================= */
  function barra() {
    const b = document.querySelector(".gs-barra");
    if (!b) return;
    let chip = b.querySelector(".gs-nome");
    /* nei giochi singleplayer fuori dalla sfida il soprannome non serve: niente pulsante */
    const g = gioco(document.body.getAttribute("data-gioco"));
    if (chip && g && g.tipo === "single" && !sfida.attiva()) {
      chip.remove();
      chip = null;
    }
    if (chip) {
      aggiornaChipNome();
      chip.addEventListener("click", () => nome.chiedi());
    }
    const misura = () => document.documentElement.style.setProperty("--gs-alto-barra", b.offsetHeight + "px");
    misura();
    if (window.ResizeObserver) new ResizeObserver(misura).observe(b);
  }


  /* =================================================================
     6. MODALITÀ SFIDA: STATO SALVATO
     Lo stato è in sessionStorage: resta anche ricaricando, così un
     ricaricamento per sbaglio non fa perdere la sfida (il gioco in
     corso però vale 0 punti, vedi sezione 9).
     ================================================================= */
  function leggiSfida() {
    try { return JSON.parse(memoria.leggi(CHIAVE_SFIDA) || "null"); } catch (_) { return null; }
  }
  function scriviSfida(s) { memoria.scrivi(CHIAVE_SFIDA, JSON.stringify(s)); }
  const urlGiocoSfida = (id) => url(gioco(id).percorso) + "?sfida=1";

  /* chiude la sfida in corso con lo stato indicato ("abbandonata", "scaduta") */
  function chiudiSfida(stato) {
    const s = leggiSfida();
    if (!s || s.stato !== "in_corso") return s;
    s.stato = stato;
    s.fine = Date.now();
    scriviSfida(s);
    return s;
  }

  const sfida = {
    stato: leggiSfida,
    regole: () => (CFG.sfida && CFG.sfida.difficolta) || {},
    inCorso() { const s = leggiSfida(); return !!s && s.stato === "in_corso"; },
    tempoRimasto() { const s = leggiSfida(); return s ? s.scadenza - Date.now() : 0; },

    /* estrae i giochi, salva la sfida e apre il primo gioco */
    inizia(difficolta, nomeGiocatore) {
      const d = sfida.regole()[difficolta];
      if (!d) throw new Error("Difficoltà sconosciuta: " + difficolta);
      const singoli = giochi().filter((g) => g.tipo === "single").map((g) => g.id);
      const scelti = mescola(singoli).slice(0, Math.min(d.giochi, singoli.length));
      const ora = Date.now();
      scriviSfida({
        versione: 1, id: ora.toString(36), difficolta, nome: nomeGiocatore || nome.get(),
        giochi: scelti, indice: 0, inizio: ora, scadenza: ora + d.minuti * 60000,
        inizioGioco: null, risultati: [], stato: "in_corso", fine: null
      });
      location.href = urlGiocoSfida(scelti[0]);
    },

    /* true se questa pagina è il gioco di turno della sfida */
    attiva() {
      const s = leggiSfida();
      const id = document.body && document.body.getAttribute("data-gioco");
      return !!s && s.stato === "in_corso" && !!id && s.giochi[s.indice] === id && apertaDallaSfida();
    },
    riprendi() {
      const s = leggiSfida();
      if (s && s.stato === "in_corso") location.href = urlGiocoSfida(s.giochi[s.indice]);
    },
    abbandona() {
      chiudiSfida("abbandonata");
      location.href = url("sfida/risultato/");
    },
    /* chiude la sfida in corso senza cambiare pagina */
    annulla() { chiudiSfida("abbandonata"); },
    /* aggiunge dati alla sfida salvata (es. il satellite costruito) */
    annota(campi) {
      const s = leggiSfida();
      if (!s) return null;
      Object.assign(s, campi);
      scriviSfida(s);
      return s;
    },
    risultato: () => url("sfida/risultato/"),
    /* punti minimi per satellite e attestato (config.js → sfida.puntiMinimiAttestato) */
    puntiMinimi: () => Math.max(0, Number((CFG.sfida || {}).puntiMinimiAttestato) || 0),
    /* La ricompensa (satellite e attestato) arriva a fine sfida, finita o a
       tempo scaduto, con almeno i punti minimi; non se la sfida è abbandonata.
       → { ottenuta, punti, minimo, finita } */
    ricompensa(s) {
      s = s || leggiSfida();
      const minimo = sfida.puntiMinimi();
      const finita = !!s && s.stato !== "in_corso" && s.stato !== "abbandonata";
      const totale = s ? punti.conto(s).totale : 0;
      return { ottenuta: finita && totale >= minimo, punti: totale, minimo, finita };
    }
  };

  /* Nei giochi della sfida il soprannome è quello scelto all'inizio: i
     giochi e il pulsante in alto lo ritrovano anche se la pagina è stata
     ricaricata. */
  {
    const s = leggiSfida();
    if (s && s.stato === "in_corso" && s.nome && apertaDallaSfida() && nome.get() !== s.nome) memoria.scrivi(CHIAVE_NOME, s.nome);
  }


  /* =================================================================
     7. DIFFICOLTÀ DEI GIOCHI
     Si sceglie una sola volta, prima di iniziare, e non si cambia
     durante la partita:
       - Sfida: all'inizio della sfida, vale per tutti i giochi estratti;
       - Esercitazione: quando si apre un gioco dall'elenco, con una
         finestra; resta nell'indirizzo del gioco (?livello=...).
     Un gioco aperto senza difficoltà (es. da un QR code) rimanda
     all'elenco, che apre subito la finestra di scelta.
     ================================================================= */
  const LIVELLI = ["facile", "media", "difficile"];
  const ELENCO_SINGLE = "esercitazione/singleplayer/";

  const livelliDi = (id) => (CFG.livelli || {})[id] || null;
  function livelloNellIndirizzo() {
    const m = location.search.match(/[?&]livello=(facile|media|difficile)\b/);
    return m ? m[1] : null;
  }

  const difficolta = {
    elenco: LIVELLI.slice(),
    nome: (d) => ((CFG.difficolta || {})[d] || {}).nome || d,
    /* true se il gioco ha più difficoltà (voce in config.js → livelli) */
    ha: (id) => !!livelliDi(id),

    /* difficoltà della partita in corso per il gioco indicato */
    di(id) {
      if (sfida.attiva()) return leggiSfida().difficolta;
      const d = livelloNellIndirizzo() || memoria.leggi(CHIAVE_LIVELLO + id);
      return LIVELLI.includes(d) ? d : (CFG.difficoltaPredefinita || "media");
    },

    /* parametri del gioco per la difficoltà della partita (da config.js), o null */
    parametri(id) {
      const t = livelliDi(id);
      return t ? (t[difficolta.di(id)] || null) : null;
    },

    /* finestra "Scegli la difficoltà" → Promise(difficoltà scelta, oppure null se annullata) */
    scegli(id) {
      const t = livelliDi(id);
      const g = gioco(id);
      if (!t || !g) return Promise.resolve(null);
      const ultima = memoria.leggi(CHIAVE_LIVELLO + id);                 // evidenziata come "ultima scelta"
      const proposta = ultima || CFG.difficoltaPredefinita || "media";    // pulsante pronto per Invio
      return new Promise((risolvi) => {
        const d = creaDialogo();
        let scelta = null;
        d.classList.add("gs-dialogo-livello");
        d.style.setProperty("--gs-colore", g.colore);
        d.innerHTML =
          `<h2>${testo(g.nome)}</h2><p>Scegli la difficoltà: resterà la stessa per tutta la partita.</p>` +
          '<div class="gs-livelli">' +
            LIVELLI.map((l) =>
              `<button type="button" class="gs-livello-scelta" data-livello="${l}"${l === ultima ? ' aria-current="true"' : ""}>` +
              `<b>${testo(difficolta.nome(l))}</b><span>${testo((t[l] || {}).descrizione || "")}</span></button>`
            ).join("") +
          "</div>" +
          '<div class="gs-azioni"><button type="button" class="gs-btn gs-secondario" data-livello="">Annulla</button></div>';
        d.querySelectorAll("button[data-livello]").forEach((b) => {
          b.addEventListener("click", () => {
            scelta = b.getAttribute("data-livello") || null;
            d.close();
          });
        });
        d.addEventListener("close", () => {
          d.remove();
          if (scelta) memoria.scrivi(CHIAVE_LIVELLO + id, scelta);
          risolvi(scelta);
        }, { once: true });
        d.showModal();
        d.querySelector(`.gs-livello-scelta[data-livello="${proposta}"]`).focus();
      });
    },

    /* chiede la difficoltà e apre il gioco */
    apri(id) {
      return difficolta.scegli(id).then((l) => {
        if (l) location.href = url(gioco(id).percorso) + "?livello=" + l;
        return l;
      });
    }
  };

  /* Pagina di un gioco aperta senza difficoltà e fuori dalla sfida? Allora
     si ferma il caricamento (il gioco non parte) e si torna all'elenco. */
  function richiediDifficolta() {
    const pagina = location.href.split(/[?#]/)[0].replace(/index\.html$/, "");
    const g = giochi().find((x) => url(x.percorso) === pagina);
    if (!g || !livelliDi(g.id) || livelloNellIndirizzo()) return false;
    const s = leggiSfida();
    if (s && s.stato === "in_corso" && s.giochi[s.indice] === g.id && apertaDallaSfida()) return false;
    if (window.stop) window.stop();
    location.replace(url(ELENCO_SINGLE) + "?gioco=" + encodeURIComponent(g.id));
    return true;
  }

  /* etichetta sotto la barra (solo da leggere): difficoltà della partita */
  function etichettaLivello() {
    const id = document.body.getAttribute("data-gioco");
    const t = livelliDi(id);
    if (!t || sfida.attiva()) return;
    const d = difficolta.di(id);
    const el = document.createElement("p");
    el.className = "gs-livello";
    el.style.setProperty("--c", `var(--gs-livello-${d})`);
    el.innerHTML =
      `<span class="gs-livello-nome">Difficoltà</span><b>${testo(difficolta.nome(d))}</b>` +
      `<span class="gs-livello-descr">${testo((t[d] || {}).descrizione || "")}</span>`;
    const barraEl = document.querySelector(".gs-barra");
    if (barraEl) barraEl.after(el); else document.body.prepend(el);
  }


  /* =================================================================
     8. CONTO ALLA ROVESCIA (domande e anomalie)
     GiochiSAT.contoAllaRovescia(secondi, contenitore, allaFine) → {ferma()}
     ================================================================= */
  function contoAllaRovescia(secondi, contenitore, allaFine) {
    if (!secondi || !contenitore) return { ferma() {} };
    contenitore.innerHTML = '<div class="gs-tempo" role="timer" aria-live="off"><b><i></i></b><span></span></div>';
    const barraTempo = contenitore.querySelector("i");
    const numero = contenitore.querySelector("span");
    const fine = Date.now() + secondi * 1000;
    let finito = false;

    function batti() {
      const resto = Math.max(0, fine - Date.now());
      barraTempo.style.transform = `scaleX(${(resto / (secondi * 1000)).toFixed(4)})`;
      numero.textContent = Math.ceil(resto / 1000) + " s";
      contenitore.firstChild.classList.toggle("gs-poco", resto < 5000);
      if (resto <= 0 && !finito) {
        finito = true;
        clearInterval(intervallo);
        if (allaFine) allaFine();
      }
    }
    const intervallo = setInterval(batti, 100);
    batti();
    return {
      ferma() {
        finito = true;
        clearInterval(intervallo);
      }
    };
  }


  /* =================================================================
     9. SFIDA IN CORSO: BARRA DELLA SFIDA E FINE DI OGNI GIOCO
     ================================================================= */

  /* salva com'è finito il gioco di turno e passa al successivo */
  function registra(esito, info) {
    info = info || {};
    const s = leggiSfida();
    if (!s || s.stato !== "in_corso") return s;
    s.risultati.push({
      id: s.giochi[s.indice],
      esito,
      ms: s.inizioGioco ? Date.now() - s.inizioGioco : null,
      punti: info.punti ?? null,
      giuste: info.giuste ?? null,
      totale: info.totale ?? null
    });
    s.indice += 1;
    s.inizioGioco = null;
    if (s.indice >= s.giochi.length) {
      const tuttiCompletati = s.risultati.every((r) => r.esito === "completato");
      s.stato = tuttiCompletati && Date.now() <= s.scadenza ? "vinta" : "finita";
      s.fine = Date.now();
    }
    scriviSfida(s);
    return s;
  }

  /* prossimo gioco, oppure risultato se la sfida è finita */
  function vaiAvanti(s) {
    if (s.stato === "in_corso") location.href = urlGiocoSfida(s.giochi[s.indice]);
    else location.href = url("sfida/risultato/");
  }

  let orologio = null;                               // aggiorna il tempo della sfida ogni secondo

  /* barra della Sfida sotto la barra in alto: difficoltà, gioco N di M,
     tempo rimasto, pulsanti Salta / Abbandona */
  function hudSfida() {
    if (!sfida.attiva()) return;
    const s = leggiSfida();
    /* Nella sfida ogni gioco si gioca una volta sola: se era già iniziato
       (pagina ricaricata, oppure lasciato e ripreso) conta come non completato. */
    const giaIniziato = !!s.inizioGioco;
    if (!giaIniziato) {
      s.inizioGioco = Date.now();
      scriviSfida(s);
    }
    document.body.classList.add("gs-in-sfida");       // nasconde i pulsanti data-gs-esercitazione

    const h = document.createElement("div");
    h.className = "gs-hud";
    h.setAttribute("role", "status");
    h.innerHTML =
      `<span>Sfida <b>${testo((sfida.regole()[s.difficolta] || {}).nome || "")}</b></span>` +
      `<span>Gioco <b>${s.indice + 1}</b> di <b>${s.giochi.length}</b></span>` +
      `<span class="gs-hud-tempo" aria-label="Tempo rimasto">${mmss(s.scadenza - Date.now())}</span>` +
      '<span class="gs-spazio"></span>' +
      '<button type="button" data-azione="avanti" class="gs-nascosto">Prossimo gioco</button>' +
      '<button type="button" data-azione="salta">Salta</button><button type="button" data-azione="abbandona">Abbandona</button>';
    const barraEl = document.querySelector(".gs-barra");
    if (barraEl) barraEl.after(h); else document.body.prepend(h);

    const tempo = h.querySelector(".gs-hud-tempo");
    const pulsante = (azione) => h.querySelector(`[data-azione="${azione}"]`);

    pulsante("salta").addEventListener("click", () => {
      dialogo({
        titolo: "Saltare questo gioco?",
        testo: "Il gioco vale 0 punti e passi al prossimo.",
        azioni: [{ id: "no", etichetta: "Continua a giocare", secondario: true }, { id: "si", etichetta: "Salta" }]
      }).then((r) => { if (r === "si") vaiAvanti(registra("saltato")); });
    });
    pulsante("abbandona").addEventListener("click", () => {
      dialogo({
        titolo: "Abbandonare la sfida?",
        testo: "La sfida finisce qui e non potrai riprenderla.",
        azioni: [{ id: "no", etichetta: "Continua", secondario: true }, { id: "si", etichetta: "Abbandona" }]
      }).then((r) => { if (r === "si") sfida.abbandona(); });
    });
    pulsante("avanti").addEventListener("click", () => vaiAvanti(leggiSfida()));

    let scaduta = false;
    function batti() {
      const resto = leggiSfida() ? leggiSfida().scadenza - Date.now() : 0;
      tempo.textContent = mmss(resto);
      tempo.classList.toggle("gs-poco", resto < 60000);
      if (resto <= 0 && !scaduta) {
        scaduta = true;
        clearInterval(orologio);
        chiudiSfida("scaduta");
        dialogo({
          titolo: "Tempo scaduto!",
          testo: "Il tempo della sfida è finito. Vediamo com'è andata.",
          bloccante: true,
          azioni: [{ id: "ok", etichetta: "Vedi il risultato" }]
        }).then(() => { location.href = url("sfida/risultato/"); });
      }
    }
    batti();
    orologio = setInterval(batti, 1000);

    if (giaIniziato && !scaduta) {
      concludiGioco("perso", {}, "Questo gioco era già iniziato e nella sfida ogni gioco si fa una volta sola: vale 0 punti.");
    }
  }

  /* Da chiamare in ogni gioco quando la partita finisce.
     completato:false = partita persa (es. tempo del gioco scaduto): nella
     sfida vale 0 punti e si passa al gioco successivo, senza riprovare.
     Nella sfida compare la finestra per passare al gioco successivo
     (ritardo: millisecondi per lasciar vedere l'ultima mossa). */
  function fineGioco(id, info) {
    info = info || {};
    document.dispatchEvent(new CustomEvent("giochisat:fine", { detail: { id, completato: info.completato !== false, punti: info.punti } }));
    if (!sfida.attiva()) return;
    setTimeout(() => {
      concludiGioco(info.completato === false ? "perso" : "completato", info);
    }, info.ritardo ?? 400);
  }

  /* Registra com'è finito il gioco di turno ("completato" o "perso") e
     mostra la finestra per andare avanti. nota = frase in più (facoltativa). */
  function concludiGioco(esito, info, nota) {
    const dopo = registra(esito, info);
    if (!dopo) return;
    const perso = esito !== "completato";
    clearInterval(orologio);

    /* nella barra della sfida: via "Salta", compare "Prossimo gioco" */
    const hud = document.querySelector(".gs-hud");
    if (hud) {
      hud.querySelector('[data-azione="avanti"]').classList.remove("gs-nascosto");
      hud.querySelector('[data-azione="salta"]').classList.add("gs-nascosto");
    }

    const inizio = nota ? nota + " " : perso ? "Questo gioco vale 0 punti. " : "";

    /* era l'ultimo gioco */
    if (dopo.stato !== "in_corso") {
      dialogo({
        titolo: dopo.stato === "vinta" ? "Sfida completata!" : perso ? "Gioco non completato" : "Hai finito i giochi",
        testo: inizio + "Hai concluso l'ultimo gioco della sfida.",
        bloccante: true,
        azioni: [{ id: "ok", etichetta: "Vedi il risultato" }]
      }).then((r) => { if (r === "ok") location.href = url("sfida/risultato/"); });
      return;
    }

    const prossimo = gioco(dopo.giochi[dopo.indice]);
    const guadagnati = punti.conto(dopo).giochi[dopo.indice - 1];
    dialogo({
      titolo: perso ? "Gioco non completato" : "Gioco completato!",
      testo: (perso ? inizio : `+${punti.formato(guadagnati)} punti. `) +
        `Prossimo: ${prossimo.nome} (gioco ${dopo.indice + 1} di ${dopo.giochi.length}).`,
      bloccante: true,
      azioni: [{ id: "vai", etichetta: "Prossimo gioco" }]
    }).then(() => vaiAvanti(dopo));
  }

  /* se il tempo è scaduto mentre si era fuori da un gioco, chiude la sfida */
  function controllaScadenza() {
    const s = leggiSfida();
    if (s && s.stato === "in_corso" && Date.now() > s.scadenza) chiudiSfida("scaduta");
  }


  /* =================================================================
     10. PUNTI DELLA SFIDA (regole in config.js → punti)
       - ogni gioco completato vale il suo "valore"; nei giochi che
         contano le risposte (giuste/totale, o giuste/obiettivo) se ne
         prende la parte
       - sfida completata in tempo: punti per ogni minuto avanzato
       - tutto moltiplicato per la difficoltà
     I punti di ogni riga sono già moltiplicati: la somma fa il totale.
     ================================================================= */
  const punti = {
    regole: () => CFG.punti || {},
    moltiplicatore: (d) => (punti.regole().difficolta || {})[d] || 1,

    /* punti di un gioco (prima della difficoltà) */
    gioco(r) {
      if (!r || r.esito !== "completato") return 0;
      const g = (punti.regole().giochi || {})[r.id] || {};
      let valore = g.valore || 0;
      const su = g.obiettivo || r.totale;
      if (r.giuste != null && su) valore *= Math.min(1, Math.max(0, r.giuste / su));
      return valore;
    },

    /* conto di una sfida: {giochi:[punti per gioco], minuti, tempo, moltiplicatore, totale} */
    conto(s) {
      const m = punti.moltiplicatore(s.difficolta);
      const giochiPunti = s.giochi.map((id, i) => Math.round(punti.gioco(s.risultati[i]) * m));
      const minuti = s.stato === "vinta" && s.fine ? Math.max(0, Math.floor((s.scadenza - s.fine) / 60000)) : 0;
      const tempo = Math.round(minuti * (punti.regole().minutoAvanzato || 0) * m);
      const totale = giochiPunti.reduce((a, b) => a + b, 0) + tempo;
      return { giochi: giochiPunti, minuti, tempo, moltiplicatore: m, totale };
    },

    /* 1134 → "1.134" */
    formato: (n) => Number(n || 0).toLocaleString("it-IT")
  };


  /* =================================================================
     11. ICONE ED ELENCO DEI GIOCHI (pagine di Esercitazione)
     ================================================================= */
  const ICONE = {
    "memory": '<rect x="3" y="6" width="11" height="14" rx="2"/><rect x="10" y="3" width="11" height="14" rx="2"/>',
    "missione-satellite": '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M12 12l6-6"/>',
    "quiz-terra": '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1 1-1.1 1.8"/><path d="M12 17h.01"/>',
    "sensore-adatto": '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/>',
    "puzzle-satelliti": '<path d="M5 8h3a2 2 0 1 1 4 0h3v3a2 2 0 1 1 0 4v3h-3a2 2 0 1 0-4 0H5v-3a2 2 0 1 0 0-4z"/>',
    "sat-doku": '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
    "parole-in-orbita": '<path d="M5 19 12 5l7 14M8 14h8"/>',
    "prato-stellato": '<path d="M12 3c.7 4.6 3.9 7.8 8.5 8.5-4.6.7-7.8 3.9-8.5 8.5-.7-4.6-3.9-7.8-8.5-8.5C8.1 10.8 11.3 7.6 12 3z"/>',
    "quizzone": '<circle cx="12" cy="12" r="2"/><path d="M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>',
    "duello-orbitale": '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M3 19c.8-3 2.6-5 5-5s4.2 2 5 5M11 19c.8-3 2.6-5 5-5s4.2 2 5 5"/>',
    "sensore-sfida": '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'
  };
  const ICONA_GENERICA = '<circle cx="12" cy="12" r="8"/>';

  const icona = (id) =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (ICONE[id] || ICONA_GENERICA) + "</svg>";

  const FRECCIA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

  /* Riempie un <ul> con i giochi di un tipo ("single" o "multi").
     Per i giochi con più difficoltà, il clic apre prima la finestra di scelta;
     con ?gioco=<id> nell'indirizzo la finestra si apre subito per quel gioco. */
  function elencoGiochi(ul, tipo) {
    ul.innerHTML = giochi()
      .filter((g) => !tipo || g.tipo === tipo)
      .map((g) =>
        `<li><a class="gs-gioco" href="${url(g.percorso)}" data-id="${testo(g.id)}" style="--c:${testo(g.colore)}">` +
        `<span class="gs-pallino">${icona(g.id)}</span><span><h3>${testo(g.nome)}</h3><p>${testo(g.descrizione)}</p></span>` +
        `<span class="gs-freccia">${FRECCIA}</span></a></li>`
      ).join("");

    ul.addEventListener("click", (ev) => {
      const a = ev.target.closest("a.gs-gioco");
      /* clic con Ctrl/Cmd/Maiusc o tasto centrale: si apre normalmente */
      if (!a || !difficolta.ha(a.getAttribute("data-id")) || ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      ev.preventDefault();
      difficolta.apri(a.getAttribute("data-id"));
    });

    const richiesto = new URLSearchParams(location.search).get("gioco");
    if (richiesto && difficolta.ha(richiesto) && ul.querySelector(`[data-id="${richiesto}"]`)) {
      history.replaceState(null, "", location.pathname);    // tornando indietro la finestra non si riapre
      difficolta.apri(richiesto);
    }
  }


  /* =================================================================
     12. AVVIO E window.GiochiSAT
     ================================================================= */
  function avvia() {
    controllaScadenza();
    cielo();
    barra();
    etichettaLivello();
    hudSfida();
  }

  if (!richiediDifficolta()) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", avvia);
    else avvia();
  }

  window.GiochiSAT = {
    nome, sfida, fineGioco, dialogo,
    giochi, gioco, url, mmss, testo, movimentoRidotto,
    icona, elencoGiochi, difficolta, contoAllaRovescia,
    stella: STELLA, punti
  };
})();
