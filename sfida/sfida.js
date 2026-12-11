/* =====================================================================
   MODALITÀ SFIDA – pagina di partenza: logica
   Costruisce le schede delle difficoltà e i testi con i numeri di
   assets/config.js, mostra la sfida lasciata a metà e, con "Inizia la
   sfida", controlla il soprannome e fa partire la sfida
   (GiochiSAT.sfida.inizia estrae i giochi e apre il primo).

   INDICE
     1. Schede delle difficoltà
     2. Testi con i numeri di config.js
     3. Soprannome
     4. Sfida in corso
     5. Inizio della sfida
   ===================================================================== */

(() => {
  "use strict";

  const G = GiochiSAT;
  const regole = G.sfida.regole();               // difficoltà della sfida (config.js → sfida.difficolta)
  const chiavi = Object.keys(regole);
  const elemento = (id) => document.getElementById(id);


  /* =================================================================
     1. SCHEDE DELLE DIFFICOLTÀ (la prima è già scelta)
     ================================================================= */
  elemento("scelte").innerHTML = chiavi.map((k, i) => {
    const r = regole[k];
    return `<label class="opz"><input type="radio" name="difficolta" value="${G.testo(k)}"${i === 0 ? " checked" : ""}>` +
      `<b>${G.testo(r.nome)}</b><span class="dati">${r.giochi} giochi, ${r.minuti} minuti</span>` +
      `<span class="descr">${G.testo(r.descrizione || "")}</span></label>`;
  }).join("");


  /* =================================================================
     2. TESTI CON I NUMERI DI CONFIG.JS
     ================================================================= */

  /* punti minimi per l'attestato (config.js → sfida.puntiMinimiAttestato) */
  const minimo = G.sfida.puntiMinimi();
  if (minimo) {
    const punti = G.punti.formato(minimo);
    elemento("testo-premio").textContent = `Se alla fine hai almeno ${punti} punti, costruisci il tuo satellite e ricevi un attestato da condividere.`;
    elemento("regola-premio").textContent = `Con almeno ${punti} punti a fine sfida costruisci il tuo satellite e ricevi l'attestato.`;
  }

  /* minuti avanzati e moltiplicatori delle difficoltà (config.js → punti) */
  const P = G.punti.regole();
  const moltiplicatori = P.difficolta || {};
  if (P.minutoAvanzato) {
    const elenco = chiavi.map((k) => `${regole[k].nome} ×${String(moltiplicatori[k] || 1).replace(".", ",")}`).join(", ");
    elemento("regola-punti").textContent =
      `Se finisci in tempo, ogni minuto avanzato vale ${P.minutoAvanzato} punti; alla fine la difficoltà moltiplica tutto (${elenco}).`;
  }


  /* =================================================================
     3. SOPRANNOME (quello comune di GiochiSAT, se c'è già)
     ================================================================= */
  const campo = elemento("nome");
  const errore = elemento("errore");
  campo.value = G.nome.get();
  campo.addEventListener("input", () => { errore.textContent = ""; });


  /* =================================================================
     4. SFIDA IN CORSO: Riprendi / Abbandona e ricomincia
     ================================================================= */
  const sfida = G.sfida.stato();
  if (sfida && sfida.stato === "in_corso") {
    elemento("in-corso").classList.remove("gs-nascosto");
    elemento("in-corso-testo").textContent =
      `Gioco ${sfida.indice + 1} di ${sfida.giochi.length}, tempo rimasto ${G.mmss(sfida.scadenza - Date.now())}.` +
      (sfida.inizioGioco ? " Il gioco lasciato a metà vale 0 punti: riprendi dal successivo." : "");
    elemento("riprendi").addEventListener("click", G.sfida.riprendi);
    elemento("abbandona").addEventListener("click", () => {
      G.sfida.annulla();
      elemento("in-corso").classList.add("gs-nascosto");
    });
  }


  /* =================================================================
     5. INIZIO DELLA SFIDA
     ================================================================= */
  elemento("modulo").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const problema = G.nome.errore(campo.value);
    if (problema) {
      errore.textContent = problema;
      campo.focus();
      return;
    }
    G.nome.set(campo.value);
    const scelta = document.querySelector('input[name="difficolta"]:checked');
    G.sfida.inizia(scelta ? scelta.value : chiavi[0], G.nome.get());
  });
})();
