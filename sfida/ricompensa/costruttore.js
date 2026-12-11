/* =====================================================================
   RICOMPENSA – COSTRUTTORE DEL SATELLITE (interfaccia)
   Per ogni parte del satellite (corpo, decorazione, pannelli…) si sceglie
   il pezzo e il colore: uno dei colori proposti oppure il colore esatto,
   con il selettore HSV (selettore-colore.js) e i colori scelti prima.
   "Casuale" sceglie tutto a caso.

     GiochiSATCostruttore.avvia(contenitore, {
       scelte,                          // scelte di partenza (vedi satellite.js)
       usati,                           // colori scelti in precedenza ["#RRGGBB", …]
       alCambio(scelte, usati) {}
     })

   INDICE
     1. Impostazioni e piccoli strumenti
     2. Struttura
     3. Colori scelti prima
     4. Disegno delle parti dell'interfaccia
     5. Selettore del colore esatto
     6. Comandi
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI E PICCOLI STRUMENTI
     ================================================================= */
  const S = window.GiochiSATSatellite;
  const G = window.GiochiSAT;
  const MAX_USATI = 12;                            // colori scelti prima, al massimo
  const DADO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<g fill="currentColor"><circle cx="8" cy="8" r="1.6"/><circle cx="16" cy="8" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="8" cy="16" r="1.6"/><circle cx="16" cy="16" r="1.6"/></g></svg>';

  const copia = (x) => JSON.parse(JSON.stringify(x));
  const valido = (c) => /^#[0-9A-F]{6}$/.test(c);

  function avvia(contenitore, o) {
    let scelte = S.valide(o.scelte);
    let usati = (o.usati || []).filter(valido).slice(0, MAX_USATI);
    let attiva = S.catalogo.sezioni[0].id;         // sezione mostrata (scheda)
    let aperto = false;                            // selettore del colore esatto aperto
    let inModifica = false;                        // true mentre si regola un colore col selettore: conta solo l'ultimo


    /* =================================================================
       2. STRUTTURA
       anteprima con "Casuale" · schede delle sezioni · pezzi · colori
       ================================================================= */
    contenitore.innerHTML =
      '<div class="cs">' +
      '  <div class="cs-anteprima gs-scheda"><div class="cs-disegno" role="img" aria-label="Il tuo satellite"></div>' +
      `    <button type="button" class="gs-btn gs-secondario cs-casuale">${DADO}Casuale</button></div>` +
      '  <div class="cs-pannello gs-scheda">' +
      '    <div class="cs-schede" role="tablist" aria-label="Parti del satellite">' +
            S.catalogo.sezioni.map((s) => `<button type="button" role="tab" data-sezione="${s.id}">${G.testo(s.nome)}</button>`).join("") +
      "</div>" +
      '    <h3 class="cs-et">Pezzo</h3><div class="cs-pezzi"></div>' +
      '    <h3 class="cs-et">Colore</h3><div class="cs-colori"></div>' +
      '    <div class="cs-esatto" id="cs-esatto" hidden></div>' +
      "  </div></div>";

    const disegno = contenitore.querySelector(".cs-disegno");
    const schede = contenitore.querySelector(".cs-schede");
    const pezzi = contenitore.querySelector(".cs-pezzi");
    const colori = contenitore.querySelector(".cs-colori");
    const esatto = contenitore.querySelector(".cs-esatto");


    /* =================================================================
       3. COLORI SCELTI PRIMA
       ================================================================= */

    /* quelli scelti dalla persona, poi quelli già sul satellite */
    function elencoUsati() {
      const tutti = usati.slice();
      for (const s of S.catalogo.sezioni) {
        const c = scelte[s.id].colore;
        if (!tutti.includes(c)) tutti.push(c);
      }
      return tutti.slice(0, MAX_USATI);
    }

    /* mette il colore in cima; sostituisci = prende il posto del primo
       (mentre si regola lo stesso colore col selettore) */
    function ricorda(c, sostituisci) {
      const resto = sostituisci ? usati.slice(1) : usati;
      usati = [c, ...resto.filter((x) => x !== c)].slice(0, MAX_USATI);
      selettore.usati(elencoUsati());
    }

    function salva() {
      if (o.alCambio) o.alCambio(copia(scelte), usati.slice());
    }


    /* =================================================================
       4. DISEGNO DELLE PARTI DELL'INTERFACCIA
       ================================================================= */
    function disegnaSatellite() {
      disegno.innerHTML = S.svg(scelte);
    }

    function disegnaSchede() {
      schede.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(b.getAttribute("data-sezione") === attiva)));
    }

    /* anteprime dei pezzi: il satellite intero con quel pezzo, inquadrato sulla parte */
    function disegnaPezzi() {
      const sez = S.sezione(attiva);
      pezzi.innerHTML = sez.pezzi.map((p) => {
        const prova = copia(scelte);
        prova[attiva].pezzo = p.id;
        return `<button type="button" data-pezzo="${p.id}">${S.svg(prova, sez.riquadro)}<span>${G.testo(p.nome)}</span></button>`;
      }).join("");
      aggiornaPezzi();
    }

    function aggiornaPezzi() {
      pezzi.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-pezzo") === scelte[attiva].pezzo)));
    }

    /* colori proposti della sezione + "Colore esatto" */
    function disegnaColori() {
      colori.innerHTML =
        S.colori(S.sezione(attiva)).map((c) => `<button type="button" data-colore="${c}" style="--c:${c}" aria-label="Colore ${c}"></button>`).join("") +
        '<button type="button" class="cs-libero" aria-controls="cs-esatto"><span class="cs-ruota" aria-hidden="true"></span>Colore esatto</button>';
      aggiornaColori();
    }

    function aggiornaColori() {
      const c = scelte[attiva].colore;
      let proposto = false;                        // il colore è uno di quelli proposti
      colori.querySelectorAll("button[data-colore]").forEach((b) => {
        const questo = b.getAttribute("data-colore") === c;
        proposto = proposto || questo;
        b.setAttribute("aria-pressed", String(questo));
      });
      const libero = colori.querySelector(".cs-libero");
      libero.classList.toggle("cs-scelto", !proposto);
      libero.style.setProperty("--c", c);
      libero.setAttribute("aria-expanded", String(aperto));
    }

    function tutto() {
      disegnaSatellite();
      disegnaSchede();
      disegnaPezzi();
      disegnaColori();
      selettore.imposta(scelte[attiva].colore);
      selettore.usati(elencoUsati());
    }


    /* =================================================================
       5. SELETTORE DEL COLORE ESATTO (HSV)
       ================================================================= */
    const selettore = GiochiSATSelettoreColore.crea(esatto, {
      colore: scelte[attiva].colore,
      usati: [],
      alCambio(c, definitivo) {
        scelte[attiva].colore = c;
        disegnaSatellite();
        aggiornaColori();
        if (definitivo) {
          ricorda(c, inModifica);
          inModifica = true;
          disegnaPezzi();
          salva();
        }
      }
    });


    /* =================================================================
       6. COMANDI
       ================================================================= */

    /* scheda di una sezione */
    schede.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-sezione]");
      if (!b) return;
      attiva = b.getAttribute("data-sezione");
      inModifica = false;
      disegnaSchede();
      disegnaPezzi();
      disegnaColori();
      selettore.imposta(scelte[attiva].colore);
    });

    /* pezzo */
    pezzi.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-pezzo]");
      if (!b) return;
      scelte[attiva].pezzo = b.getAttribute("data-pezzo");
      disegnaSatellite();
      aggiornaPezzi();
      salva();
    });

    /* colore proposto, oppure "Colore esatto" che apre (o chiude) il selettore */
    colori.addEventListener("click", (e) => {
      if (e.target.closest(".cs-libero")) {
        aperto = !aperto;
        esatto.hidden = !aperto;
        inModifica = false;
        aggiornaColori();
        if (aperto) {
          selettore.imposta(scelte[attiva].colore);
          esatto.querySelector(".sc-campo").focus({ preventScroll: true });
        }
        return;
      }
      const b = e.target.closest("button[data-colore]");
      if (!b) return;
      const c = b.getAttribute("data-colore");
      scelte[attiva].colore = c;
      ricorda(c);
      inModifica = false;
      disegnaSatellite();
      aggiornaColori();
      disegnaPezzi();
      selettore.imposta(c);
      salva();
    });

    /* tutto a caso, con un piccolo giro del disegno */
    contenitore.querySelector(".cs-casuale").addEventListener("click", () => {
      scelte = S.casuali();
      inModifica = false;
      tutto();
      salva();
      if (!G.movimentoRidotto) {
        disegno.classList.remove("cs-gira");
        void disegno.offsetWidth;                  // fa ripartire l'animazione
        disegno.classList.add("cs-gira");
      }
    });

    tutto();
    return { scelte: () => copia(scelte) };
  }

  window.GiochiSATCostruttore = { avvia };
})();
