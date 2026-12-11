/* =====================================================================
   RICOMPENSA – SELETTORE DI COLORE HSV
   Un quadrato per saturazione e luminosità, una barra per la tinta, il
   codice del colore e, sotto, i colori scelti in precedenza.

     const sel = GiochiSATSelettoreColore.crea(contenitore, {
       colore: "#RRGGBB",
       usati: ["#RRGGBB", …],
       alCambio(colore, definitivo) {}   // definitivo: false mentre si trascina
     });
     sel.imposta("#RRGGBB")      cambia il colore mostrato (senza avvisare)
     sel.usati(["#RRGGBB", …])   aggiorna i colori scelti in precedenza

   INDICE
     1. Conversioni tra colori
     2. Selettore: struttura
     3. Selettore: aggiornamento
     4. Comandi (puntatore, tastiera, tinta, codice, colori usati)
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. CONVERSIONI TRA COLORI
     h: tinta 0-360; s, v: saturazione e luminosità 0-1
     ================================================================= */
  function hsvInHex(h, s, v) {
    const canale = (n) => {
      const k = (n + h / 60) % 6;
      return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    };
    return "#" + [canale(5), canale(3), canale(1)]
      .map((x) => ("0" + Math.round(x * 255).toString(16)).slice(-2))
      .join("").toUpperCase();
  }

  function hexInHsv(hex) {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    let h = 0;
    if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: (h * 60 + 360) % 360, s: max ? d / max : 0, v: max };
  }

  const valido = (hex) => /^#[0-9a-f]{6}$/i.test(hex);
  const limita = (x) => Math.max(0, Math.min(1, x));


  /* =================================================================
     2. SELETTORE: STRUTTURA
     ================================================================= */
  function crea(contenitore, o) {
    let hsv = hexInHsv(valido(o.colore) ? o.colore : "#FFFFFF");
    contenitore.innerHTML =
      '<div class="sc">' +
      '  <div class="sc-campo" tabindex="0" role="slider" aria-label="Saturazione e luminosità (frecce per cambiarle)"><span class="sc-pomo"></span></div>' +
      '  <input class="sc-tinta" type="range" min="0" max="359" step="1" aria-label="Tinta">' +
      '  <div class="sc-riga"><span class="sc-anteprima"></span>' +
      '    <label class="sc-codice"><span>Codice</span><input type="text" maxlength="7" spellcheck="false" autocomplete="off" aria-label="Codice del colore"></label></div>' +
      '  <p class="sc-et">Colori scelti prima</p><div class="sc-usati"></div>' +
      "</div>";
    const campo = contenitore.querySelector(".sc-campo");
    const pomo = contenitore.querySelector(".sc-pomo");
    const tinta = contenitore.querySelector(".sc-tinta");
    const anteprima = contenitore.querySelector(".sc-anteprima");
    const codice = contenitore.querySelector(".sc-codice input");
    const riquadroUsati = contenitore.querySelector(".sc-usati");     // colori scelti prima


    /* =================================================================
       3. SELETTORE: AGGIORNAMENTO
       ================================================================= */
    const hex = () => hsvInHex(hsv.h, hsv.s, hsv.v);

    function mostra() {
      const c = hex();
      campo.style.setProperty("--tinta", `hsl(${Math.round(hsv.h)} 100% 50%)`);
      pomo.style.left = hsv.s * 100 + "%";
      pomo.style.top = (1 - hsv.v) * 100 + "%";
      pomo.style.background = c;
      campo.setAttribute("aria-valuetext", `saturazione ${Math.round(hsv.s * 100)}%, luminosità ${Math.round(hsv.v * 100)}%`);
      tinta.value = Math.round(hsv.h);
      anteprima.style.background = c;
      if (document.activeElement !== codice) codice.value = c;        // non si cambia mentre si scrive
      riquadroUsati.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-colore") === c)));
    }

    function avvisa(definitivo) {
      mostra();
      if (o.alCambio) o.alCambio(hex(), definitivo);
    }


    /* =================================================================
       4. COMANDI
       ================================================================= */

    /* quadrato: trascinare con dito o mouse */
    function daPuntatore(e) {
      const r = campo.getBoundingClientRect();
      hsv.s = limita((e.clientX - r.left) / r.width);
      hsv.v = 1 - limita((e.clientY - r.top) / r.height);
      avvisa(false);
    }
    let trascino = false;
    campo.addEventListener("pointerdown", (e) => {
      trascino = true;
      campo.setPointerCapture(e.pointerId);
      campo.focus();
      daPuntatore(e);
      e.preventDefault();
    });
    campo.addEventListener("pointermove", (e) => { if (trascino) daPuntatore(e); });
    function fineTrascino() {
      if (!trascino) return;
      trascino = false;
      avvisa(true);
    }
    campo.addEventListener("pointerup", fineTrascino);
    campo.addEventListener("pointercancel", fineTrascino);

    /* …o con la tastiera: frecce (con Maiusc passi più lunghi) */
    campo.addEventListener("keydown", (e) => {
      const passo = e.shiftKey ? 0.1 : 0.02;
      const direzione = { ArrowLeft: [-passo, 0], ArrowRight: [passo, 0], ArrowUp: [0, passo], ArrowDown: [0, -passo] }[e.key];
      if (!direzione) return;
      e.preventDefault();
      hsv.s = limita(hsv.s + direzione[0]);
      hsv.v = limita(hsv.v + direzione[1]);
      avvisa(true);
    });

    /* barra della tinta */
    tinta.addEventListener("input", () => {
      hsv.h = Number(tinta.value);
      avvisa(false);
    });
    tinta.addEventListener("change", () => avvisa(true));

    /* codice scritto a mano (anche senza #); se non va bene torna quello di prima */
    codice.addEventListener("change", () => {
      let v = codice.value.trim();
      if (v[0] !== "#") v = "#" + v;
      if (valido(v)) {
        hsv = hexInHsv(v);
        avvisa(true);
      } else {
        codice.value = hex();
      }
    });

    /* colori scelti prima */
    riquadroUsati.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-colore]");
      if (!b) return;
      hsv = hexInHsv(b.getAttribute("data-colore"));
      avvisa(true);
    });

    const api = {
      imposta(c) {
        if (!valido(c)) return;
        hsv = hexInHsv(c);
        mostra();
      },
      usati(elenco) {
        riquadroUsati.innerHTML = elenco.length
          ? elenco.map((c) => `<button type="button" data-colore="${c}" style="--c:${c}" aria-label="Colore ${c}"></button>`).join("")
          : '<span class="sc-vuoto">Qui compaiono i colori che scegli.</span>';
        mostra();
      }
    };
    api.usati(o.usati || []);
    return api;
  }

  window.GiochiSATSelettoreColore = { crea, hsvInHex, hexInHsv };
})();
