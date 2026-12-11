/* =====================================================================
   ESERCITAZIONE – elenchi dei giochi
   Riempie ogni <ul data-tipo="single|multi"> della pagina con i giochi
   di assets/config.js → giochi (GiochiSAT.elencoGiochi). Toccando un
   gioco singleplayer si sceglie prima la difficoltà; con ?gioco=<id>
   nell'indirizzo la scelta si apre subito (es. da un QR code).
   ===================================================================== */

(() => {
  "use strict";

  document.querySelectorAll("ul[data-tipo]").forEach((elenco) => {
    GiochiSAT.elencoGiochi(elenco, elenco.dataset.tipo);
  });
})();
