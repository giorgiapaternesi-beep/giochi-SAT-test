/* =====================================================================
   CLASSIFICA MEMORY – logica
   Legge dal database (tabella memory_scores) i risultati di Memory Match
   per ogni difficoltà, tiene il risultato migliore di ogni soprannome e
   mostra i primi 10. Si aggiorna da sola ogni 5 secondi.

   INDICE
     1. Impostazioni
     2. Migliori risultati
     3. Una classifica
     4. Aggiornamento
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI
     ================================================================= */
  const { supabaseUrl, supabaseKey } = GIOCHISAT_CONFIG;
  const TABELLA = "memory_scores";
  const SECONDI = [30, 60, 90];                    // una classifica per tempo limite (Difficile, Media, Facile)
  const OGNI = 5000;                               // millisecondi tra un aggiornamento e l'altro

  const elemento = (id) => document.getElementById(id);

  /* 21340 ms → "21,34 s" */
  const tempo = (ms) => (ms / 1000).toFixed(2).replace(".", ",") + " s";


  /* =================================================================
     2. MIGLIORI RISULTATI
     Un solo risultato per soprannome (maiuscole e spazi non contano):
     il più veloce e, a parità di tempo, quello con meno tentativi.
     ================================================================= */
  function migliori(righe) {
    const migliore = new Map();
    for (const r of righe) {
      const chiave = r.nickname.trim().toLowerCase();
      const attuale = migliore.get(chiave);
      if (!attuale || r.elapsed_ms < attuale.elapsed_ms ||
          (r.elapsed_ms === attuale.elapsed_ms && r.moves < attuale.moves)) {
        migliore.set(chiave, r);
      }
    }
    return [...migliore.values()]
      .sort((a, b) => a.elapsed_ms - b.elapsed_ms || a.moves - b.moves)
      .slice(0, 10);
  }


  /* =================================================================
     3. UNA CLASSIFICA (tempo limite in secondi: 30, 60 o 90)
     ================================================================= */
  async function caricaClassifica(secondi) {
    const vuota = elemento(`empty-${secondi}`);
    const tabella = elemento(`table-${secondi}`);
    const corpo = elemento(`rows-${secondi}`);

    try {
      const parametri = new URLSearchParams({
        select: "nickname,elapsed_ms,moves,time_limit,created_at",
        time_limit: `eq.${secondi}`,
        order: "elapsed_ms.asc",
        limit: "200"
      });
      const risposta = await fetch(`${supabaseUrl}/rest/v1/${TABELLA}?${parametri.toString()}`, {
        headers: {
          "apikey": supabaseKey,
          "Authorization": `Bearer ${supabaseKey}`
        }
      });
      if (!risposta.ok) throw new Error(await risposta.text());
      const righe = migliori(await risposta.json());

      /* una riga per giocatore; textContent: i soprannomi restano testo */
      corpo.innerHTML = "";
      righe.forEach((r, i) => {
        const tr = document.createElement("tr");
        for (const valore of [i + 1, r.nickname, r.moves, tempo(r.elapsed_ms)]) {
          const td = document.createElement("td");
          td.textContent = valore;
          tr.appendChild(td);
        }
        corpo.appendChild(tr);
      });

      if (righe.length) {
        vuota.hidden = true;
        tabella.hidden = false;
      } else {
        vuota.hidden = false;
        vuota.textContent = "Nessun risultato ancora.";
        tabella.hidden = true;
      }
    } catch (errore) {
      console.error(errore);
      vuota.hidden = false;
      vuota.textContent = "Classifica non disponibile.";
      tabella.hidden = true;
    }
  }


  /* =================================================================
     4. AGGIORNAMENTO (subito e poi ogni 5 secondi)
     ================================================================= */
  async function aggiorna() {
    await Promise.all(SECONDI.map(caricaClassifica));
    elemento("updated").textContent = "Aggiornata alle " + new Date().toLocaleTimeString("it-IT");
  }

  aggiorna();
  setInterval(aggiorna, OGNI);
})();
