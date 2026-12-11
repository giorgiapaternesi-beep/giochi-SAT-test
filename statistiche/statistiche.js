/* =====================================================================
   STATISTICHE – logica
   Con la password della regia chiede al database (funzione
   game_admin_stats) quanti browser hanno iniziato ogni gioco, per
   giorno, per mese e in totale (vedi assets/game-stats.js), e li
   mostra in un riepilogo e in una tabella.

   INDICE
     1. Impostazioni
     2. Accesso e lettura dei dati
     3. Riepilogo e tabella
     4. Comandi
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI
     ================================================================= */
  const database = supabase.createClient(GIOCHISAT_CONFIG.supabaseUrl, GIOCHISAT_CONFIG.supabaseKey);

  /* giochi e nomi dal catalogo in assets/config.js, più il totale del sito */
  const GIOCHI = ["totale", ...GIOCHISAT_CONFIG.giochi.map((g) => g.id)];
  const NOMI = Object.fromEntries([["totale", "Totale GiochiSAT"], ...GIOCHISAT_CONFIG.giochi.map((g) => [g.id, g.nome])]);
  const TITOLI = { day: "Giocatori giornalieri", month: "Giocatori mensili", all: "Totali storici" };

  let righe = [];                                  // { period_type, period_key, game_id, player_count }
  let periodo = "day";                             // "day", "month" o "all"

  const elemento = (id) => document.getElementById(id);


  /* =================================================================
     2. ACCESSO E LETTURA DEI DATI
     ================================================================= */
  async function carica() {
    elemento("error").textContent = "";
    const { data, error } = await database.rpc("game_admin_stats", { p_password: elemento("pwd").value });
    if (error) {
      elemento("error").textContent = "Password non valida o statistiche non ancora configurate.";
      return;
    }
    righe = data || [];
    elemento("login").classList.add("hidden");
    elemento("dashboard").classList.remove("hidden");
    disegna();
  }


  /* =================================================================
     3. RIEPILOGO E TABELLA
     ================================================================= */
  function disegna() {
    document.querySelectorAll("[data-period]").forEach((b) => b.classList.toggle("on", b.dataset.period === periodo));

    const delPeriodo = righe.filter((r) => r.period_type === periodo);
    const chiavi = [...new Set(delPeriodo.map((r) => r.period_key))].sort().reverse();    // dal più recente
    const giocatori = (chiave, gioco) => {
      const r = delPeriodo.find((x) => x.period_key === chiave && x.game_id === gioco);
      return r ? r.player_count : 0;
    };

    elemento("title").textContent = TITOLI[periodo] || TITOLI.all;

    /* riepilogo: il periodo più recente */
    const recente = chiavi[0] || "";
    elemento("summary").innerHTML = GIOCHI.map((g) => `<div class="stat"><b>${giocatori(recente, g)}</b><span>${NOMI[g]}</span></div>`).join("");

    /* tabella: tutti i periodi */
    elemento("thead").innerHTML = "<tr><th>Periodo</th>" + GIOCHI.map((g) => `<th>${NOMI[g]}</th>`).join("") + "</tr>";
    elemento("tbody").innerHTML =
      chiavi.map((p) => `<tr><td>${p}</td>` + GIOCHI.map((g) => `<td>${giocatori(p, g)}</td>`).join("") + "</tr>").join("")
      || `<tr><td colspan="${GIOCHI.length + 1}">Nessun dato disponibile</td></tr>`;
  }


  /* =================================================================
     4. COMANDI
     ================================================================= */
  document.querySelectorAll("[data-period]").forEach((b) => {
    b.onclick = () => {
      periodo = b.dataset.period;
      disegna();
    };
  });
  elemento("load").onclick = carica;
  elemento("pwd").onkeydown = (e) => { if (e.key === "Enter") carica(); };
  elemento("refresh").onclick = carica;
})();
