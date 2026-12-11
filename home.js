/* =====================================================================
   HOME DI GIOCHI SAT – logica
   Completa i testi con i numeri di assets/config.js, mostra la sfida
   lasciata a metà e avvia la Terra in basso.

   INDICE
     1. Testo della Modalità sfida
     2. Sfida in corso
     3. La Terra in basso
   ===================================================================== */

(() => {
  "use strict";

  const C = window.GIOCHISAT_CONFIG || {};
  const G = window.GiochiSAT;
  const elemento = (id) => document.getElementById(id);


  /* =================================================================
     1. TESTO DELLA MODALITÀ SFIDA
     Con il numero di giochi (il più alto tra le difficoltà) e, se
     servono, i punti minimi per l'attestato.
     ================================================================= */
  const difficolta = C.sfida && C.sfida.difficolta;
  const quantiGiochi = difficolta ? Math.max(...Object.values(difficolta).map((d) => d.giochi)) : 0;
  if (quantiGiochi) {
    const minimo = G.sfida.puntiMinimi();
    elemento("testo-sfida").textContent =
      `Scegli la difficoltà e gioca a ${quantiGiochi} giochi estratti a caso. ` +
      (minimo
        ? `Con almeno ${G.punti.formato(minimo)} punti costruisci il tuo satellite e ricevi l'attestato.`
        : "Alla fine costruisci il tuo satellite e ricevi l'attestato.");
  }


  /* =================================================================
     2. SFIDA IN CORSO (lasciata a metà): Riprendi / Abbandona
     ================================================================= */
  const sfida = G.sfida.stato();
  if (sfida && sfida.stato === "in_corso") {
    elemento("in-corso").classList.remove("gs-nascosto");
    elemento("in-corso-testo").textContent =
      `Hai una sfida in corso: gioco ${sfida.indice + 1} di ${sfida.giochi.length}, tempo rimasto ${G.mmss(sfida.scadenza - Date.now())}.` +
      (sfida.inizioGioco ? " Il gioco lasciato a metà vale 0 punti: riprendi dal successivo." : "");
    elemento("riprendi").addEventListener("click", G.sfida.riprendi);
    elemento("abbandona").addEventListener("click", G.sfida.abbandona);
  }


  /* =================================================================
     3. LA TERRA IN BASSO (assets/config.js → terraVideo)
     Il CSS la adatta allo spazio libero sotto i contenuti, misurato
     qui (anche quando cambiano la finestra o i contenuti).
     ================================================================= */
  const terra = elemento("terra");
  const contenuti = document.querySelector(".h-main");
  if (C.terraVideo && window.GiochiSATTerra && GiochiSATTerra.avvia(terra, C.terraVideo)) {
    const spazioLibero = () => {
      const fine = contenuti.getBoundingClientRect().bottom + window.scrollY - parseFloat(getComputedStyle(contenuti).paddingBottom);
      terra.style.setProperty("--tv-libero", Math.max(0, Math.round(window.innerHeight - fine)) + "px");
    };
    spazioLibero();
    window.addEventListener("resize", spazioLibero);
    if (window.ResizeObserver) new ResizeObserver(spazioLibero).observe(contenuti);
  }
})();
