/* =====================================================================
   RISULTATO DELLA SFIDA – logica
   Legge la sfida finita (GiochiSAT.sfida.stato) e mostra esito, punti,
   numeri e una riga per ogni gioco. Con abbastanza punti compare
   "Costruisci il tuo satellite" (config.js → sfida.puntiMinimiAttestato).
   Se la sfida è ancora in corso si torna alla pagina della Sfida.

   INDICE
     1. Esito e frase
     2. Punti e numeri
     3. Un gioco per riga
     4. Nota sulla difficoltà e pulsanti
   ===================================================================== */

(() => {
  "use strict";

  const G = GiochiSAT;
  const s = G.sfida.stato();
  const elemento = (id) => document.getElementById(id);

  if (!s) return;                                  // nessuna sfida: resta il testo della pagina
  if (s.stato === "in_corso") {
    location.replace("../");
    return;
  }


  /* =================================================================
     1. ESITO E FRASE
     ================================================================= */
  const TITOLI = {
    vinta: "Sfida completata!",
    finita: "Sfida finita",
    scaduta: "Tempo scaduto",
    abbandonata: "Sfida abbandonata"
  };
  const TESTI = {
    vinta: `Bravissimo${s.nome ? ", " + s.nome : ""}! Hai completato tutti i giochi in tempo.`,
    finita: "Hai finito i giochi, ma qualcuno è stato saltato o non completato.",
    scaduta: "Il tempo è finito prima dell'ultimo gioco.",
    abbandonata: "Hai lasciato la sfida a metà. Quando vuoi, puoi ricominciare."
  };

  /* satellite e attestato: servono i punti minimi (config.js → sfida.puntiMinimiAttestato) */
  const premio = G.sfida.ricompensa(s);
  let frasePremio = "";
  if (premio.finita) {
    frasePremio = premio.ottenuta
      ? " Ora costruisci il tuo satellite e ritira l'attestato."
      : ` Non hai accumulato abbastanza punti per ricevere l'attestato: ne servivano almeno ${G.punti.formato(premio.minimo)}.`;
  }
  elemento("titolo").textContent = TITOLI[s.stato] || "Sfida";
  elemento("sottotitolo").textContent = (TESTI[s.stato] || "") + frasePremio;


  /* =================================================================
     2. PUNTI E NUMERI
     ================================================================= */
  const conto = G.punti.conto(s);
  const nomeDifficolta = (G.sfida.regole()[s.difficolta] || {}).nome || s.difficolta;
  const completati = s.risultati.filter((r) => r.esito === "completato").length;

  elemento("totale").classList.remove("gs-nascosto");
  elemento("n-punti").textContent = G.punti.formato(conto.totale);
  elemento("numeri").classList.remove("gs-nascosto");
  elemento("n-completati").textContent = `${completati} su ${s.giochi.length}`;
  elemento("n-tempo").textContent = G.mmss((s.fine || Date.now()) - s.inizio);
  elemento("n-difficolta").textContent = nomeDifficolta;


  /* =================================================================
     3. UN GIOCO PER RIGA, con i suoi punti; in fondo i minuti avanzati
     ================================================================= */
  const ETICHETTE = { completato: "Completato", saltato: "Saltato", perso: "Non completato" };
  const righe = s.giochi.map((id, i) => {
    const r = s.risultati[i];
    const gioco = G.gioco(id) || { nome: id };
    const esito = r ? r.esito : "mancante";
    /* nei giochi a risposte: quante giuste; e il moltiplicatore del gioco, se c'è (es. brano difficile ×1,3) */
    const completato = r && r.esito === "completato";
    const parti = [];
    if (completato && r.giuste != null && r.totale) parti.push(`${r.giuste}/${r.totale}`);
    if (completato && r.moltiplicatore && r.moltiplicatore !== 1) parti.push(`×${String(r.moltiplicatore).replace(".", ",")}`);
    const dettaglio = parti.length ? ` (${parti.join(", ")})` : "";
    return `<li class="tappa ${esito}"><span class="n">${i + 1}</span><span>${G.testo(gioco.nome + dettaglio)}</span>` +
      `<span class="stato">${ETICHETTE[esito] || "Non giocato"}</span><span class="pt">+${G.punti.formato(conto.giochi[i])}</span></li>`;
  });
  if (conto.tempo) {
    righe.push(`<li class="tappa bonus"><span class="n">✦</span><span>Minuti avanzati: ${conto.minuti}</span>` +
      `<span class="stato">Bonus</span><span class="pt">+${G.punti.formato(conto.tempo)}</span></li>`);
  }
  elemento("tappe").innerHTML = righe.join("");


  /* =================================================================
     4. NOTA SULLA DIFFICOLTÀ E PULSANTI
     ================================================================= */
  if (conto.moltiplicatore !== 1) {
    const nota = elemento("nota");
    nota.textContent = `Difficoltà ${nomeDifficolta.toLowerCase()}: i punti sono moltiplicati per ${String(conto.moltiplicatore).replace(".", ",")}.`;
    nota.classList.remove("gs-nascosto");
  }

  /* punti sufficienti: si va a costruire il satellite (dopo una sfida completata, solo quello) */
  if (premio.ottenuta) elemento("ricompensa").classList.remove("gs-nascosto");
  if (premio.ottenuta && s.stato === "vinta") elemento("nuova").classList.add("gs-nascosto");
})();
