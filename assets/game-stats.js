/* =====================================================================
   GIOCHISAT – CONTEGGIO DELLE PARTITE (per la pagina Statistiche)
   Ogni gioco, quando inizia una partita, chiama
     window.GiochiSATStats.recordPlay("id-del-gioco")
   e il database (Supabase) aggiunge 1 ai contatori del gioco e del sito.

   Si conta al massimo una volta per giorno, per mese e in totale per
   ogni browser: chi rigioca dieci volte di fila conta una volta sola.
   Il browser ricorda cosa ha già contato in localStorage.
   Nessun dato personale: solo il nome del gioco e quali contatori
   aumentare.

   INDICE
     1. Impostazioni
     2. Giorno e mese (ora italiana)
     3. Conteggio di una partita
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI
     ================================================================= */
  const { supabaseUrl, supabaseKey } = GIOCHISAT_CONFIG;
  const PREFISSO = "giochisat_stats_v1";        // inizio delle chiavi in localStorage


  /* =================================================================
     2. GIORNO E MESE (ora italiana) → { giorno: "2026-12-11", mese: "2026-12" }
     ================================================================= */
  function oggi() {
    const parti = Object.fromEntries(
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Rome",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).formatToParts(new Date()).map((p) => [p.type, p.value])
    );
    return {
      giorno: `${parti.year}-${parti.month}-${parti.day}`,
      mese: `${parti.year}-${parti.month}`
    };
  }


  /* =================================================================
     3. CONTEGGIO DI UNA PARTITA → Promise(true se tutto a posto)
     ================================================================= */
  async function recordPlay(idGioco) {
    if (!idGioco || !/^[a-z0-9-]+$/.test(idGioco)) return false;

    /* per ogni contatore: chiave in localStorage e nome del campo per il database */
    const { giorno, mese } = oggi();
    const contatori = [
      [`${PREFISSO}:game:${idGioco}:day:${giorno}`, "p_count_game_day"],
      [`${PREFISSO}:game:${idGioco}:month:${mese}`, "p_count_game_month"],
      [`${PREFISSO}:game:${idGioco}:all`, "p_count_game_all"],
      [`${PREFISSO}:site:day:${giorno}`, "p_count_site_day"],
      [`${PREFISSO}:site:month:${mese}`, "p_count_site_month"],
      [`${PREFISSO}:site:all`, "p_count_site_all"]
    ];

    /* true = questo browser non l'ha ancora contato */
    const richiesta = { p_game_id: idGioco };
    for (const [chiave, campo] of contatori) richiesta[campo] = !localStorage.getItem(chiave);

    if (!contatori.some(([, campo]) => richiesta[campo])) return true;    // tutto già contato

    try {
      const risposta = await fetch(`${supabaseUrl}/rest/v1/rpc/game_record_play`, {
        method: "POST",
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(richiesta),
        keepalive: true                          // arriva anche se si cambia pagina subito
      });
      if (!risposta.ok) return false;
      for (const [chiave, campo] of contatori) {
        if (richiesta[campo]) localStorage.setItem(chiave, "1");
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  window.GiochiSATStats = { recordPlay };
})();
