/* =====================================================================
   CONTROLLO DOMANDE DEL QUIZZONE – logica
   Legge assets/quiz/domande.txt con GiochiSATDomande (assets/js/domande.js)
   e mostra:
     - quante domande valide ci sono per ogni difficoltà;
     - le righe scritte male, da correggere (il gioco per ora le salta);
     - se per ogni difficoltà della partita le domande bastano
       (assets/config.js → livelli → "quiz-terra");
     - tutte le domande valide, con la risposta giusta.

   INDICE
     1. Impostazioni
     2. Le parti del resoconto
     3. Controllo
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI
     ================================================================= */
  const D = window.GiochiSATDomande;
  const t = GiochiSAT.testo;                       // testo sicuro dentro innerHTML
  const livelliPartita = (GIOCHISAT_CONFIG.livelli || {})["quiz-terra"] || {};
  const esitoEl = document.getElementById("esito");

  const quanteDi = (domande, livello) => domande.filter((d) => d.livello === livello).length;

  /* { facile: 3, normale: 2 } → "3 facili, 2 normali" */
  const elencoQuante = (q) => D.LIVELLI.filter((l) => q[l]).map((l) => `${q[l]} ${D.plurale(l, q[l])}`).join(", ");


  /* =================================================================
     2. LE PARTI DEL RESOCONTO
     ================================================================= */

  /* quante domande valide ci sono per ogni difficoltà */
  function riepilogo(esito, conta) {
    return `<p><b>${esito.domande.length} domande valide</b>: ` +
      D.LIVELLI.map((l) => `${conta[l]} ${D.plurale(l, conta[l])}`).join(", ") + ".</p>";
  }

  /* righe scritte male (il gioco le salta) */
  function errori(esito) {
    if (!esito.errori.length) return '<p class="ck-ok">Nessun errore: tutte le domande sono scritte bene.</p>';
    return `<div class="ck-sezione"><p class="ck-ko">${esito.errori.length} da correggere (il gioco per ora le salta):</p>` +
      '<ul class="ck-errori">' + esito.errori.map((e) => `<li>Riga ${e.riga}: ${t(e.testo)}</li>`).join("") + "</ul></div>";
  }

  /* per ogni difficoltà della partita: le domande nel file bastano? */
  function bastano(conta) {
    const righe = GiochiSAT.difficolta.elenco.map((g) => {
      const q = (livelliPartita[g] || {}).domande || {};
      const ok = D.LIVELLI.every((l) => (Number(q[l]) || 0) <= conta[l]);
      const esito = ok
        ? '<td class="ck-ok">Bastano</td>'
        : '<td class="ck-ko">Non bastano: il gioco ne prende da altre difficoltà</td>';
      return `<tr><td>${t(GiochiSAT.difficolta.nome(g))}</td><td>${t(elencoQuante(q))}</td>${esito}</tr>`;
    }).join("");
    return '<div class="ck-sezione"><table><thead><tr><th>Partita</th><th>Domande pescate</th><th>Nel file</th></tr></thead>' +
      `<tbody>${righe}</tbody></table></div>`;
  }

  /* tutte le domande valide, divise per difficoltà, con la risposta giusta */
  function elenco(esito, conta) {
    return '<div class="ck-sezione">' + D.LIVELLI.map((l) => {
      const domande = esito.domande.filter((d) => d.livello === l).map((d) => {
        const giusta = d.risposte.find((r) => r.giusta);
        return `<li>${t(d.testo)}<br><small>Giusta: ${t(giusta.testo)} · riga ${d.riga}</small></li>`;
      }).join("");
      return `<details><summary>${D.nome(l)} (${conta[l]})</summary><ol>${domande}</ol></details>`;
    }).join("") + "</div>";
  }


  /* =================================================================
     3. CONTROLLO (all'apertura e con "Controlla di nuovo")
     ================================================================= */
  async function controlla() {
    try {
      const esito = await D.carica();
      const conta = {};
      for (const l of D.LIVELLI) conta[l] = quanteDi(esito.domande, l);
      esitoEl.innerHTML = "<h2>Domande del Quizzone</h2>" + riepilogo(esito, conta) + errori(esito) + bastano(conta) + elenco(esito, conta);
    } catch (_) {
      esitoEl.innerHTML = '<h2>Domande del Quizzone</h2><p class="ck-ko">Non riesco a leggere <code>assets/quiz/domande.txt</code>. Controlla che il file esista con questo nome.</p>';
    }
  }

  document.getElementById("ricarica").addEventListener("click", controlla);
  controlla();
})();
