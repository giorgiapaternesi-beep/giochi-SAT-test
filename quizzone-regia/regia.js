/* =====================================================================
   QUIZZONE LIVE – REGIA (pannello di chi conduce l'evento)
   Da qui si sceglie la modalità (manuale o automatica) e i tempi, e
   in modalità manuale si guida la partita: avvia, chiudi le risposte,
   prossima domanda, termina, reset.

   Ogni comando va al database (Supabase) con la password della regia:
   la password non è scritta nel codice, la controlla il database.
   Lo stato si aggiorna ogni secondo. Codice della partita:
   assets/config.js → quizzoneLive.

   INDICE
     1. Impostazioni e collegamento
     2. Password
     3. Stato della partita
     4. Comandi
     5. Configurazione (modalità e tempi)
     6. Pulsanti e avvio
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI E COLLEGAMENTO
     ================================================================= */
  const SESSIONE = GIOCHISAT_CONFIG.quizzoneLive.sessione;
  const database = supabase.createClient(GIOCHISAT_CONFIG.supabaseUrl, GIOCHISAT_CONFIG.supabaseKey);

  const elemento = (id) => document.getElementById(id);

  let domande = [];
  let stato = null;
  let impostazioniLette = false;   // i menu della configurazione si riempiono una volta sola (o dopo un salvataggio)


  /* =================================================================
     2. PASSWORD ("Mostra" / "Nascondi")
     ================================================================= */
  elemento("toggle").onclick = () => {
    const campo = elemento("pwd");
    campo.type = campo.type === "password" ? "text" : "password";
    elemento("toggle").textContent = campo.type === "password" ? "Mostra" : "Nascondi";
  };


  /* =================================================================
     3. STATO DELLA PARTITA
     ================================================================= */
  async function caricaDomande() {
    const { data } = await database.from("quiz_questions_public").select("*").order("position");
    domande = data || [];
  }

  const secondiMancanti = (scadenza) => scadenza ? Math.max(0, Math.ceil((new Date(scadenza) - Date.now()) / 1000)) : 0;

  /* riquadri dello stato, domanda in corso e pulsanti attivi */
  function disegna() {
    if (!stato) return;
    elemento("mode").textContent = stato.play_mode === "auto" ? "Automatica" : "Manuale";
    elemento("st").textContent = stato.auto_stage || stato.status;
    elemento("cq").textContent = stato.current_question || 0;
    elemento("pp").textContent = stato.participants || 0;
    elemento("aa").textContent = stato.answers_received || 0;

    const domanda = domande.find((d) => d.position === stato.current_question);
    const finito = stato.status === "finished";
    elemento("qtitle").textContent = domanda ? `Domanda ${domanda.position} di 5` : finito ? "Quizzone terminato" : "In attesa";
    const tempo = stato.phase_deadline ? ` · ${secondiMancanti(stato.phase_deadline)} s` : "";
    elemento("qtext").textContent = (domanda ? domanda.question : finito ? "Riepilogo finale." : "In attesa dei partecipanti.") + tempo;

    /* ogni comando è attivo solo quando ha senso */
    const attivo = stato.status === "active";
    elemento("start").disabled = stato.status !== "waiting";
    elemento("close").disabled = !(attivo && stato.question_open);
    elemento("next").disabled = !(attivo && !stato.question_open && stato.current_question < 5);
    elemento("finish").disabled = !attivo;
  }

  async function aggiorna() {
    const { data } = await database.rpc("quiz_public_state_v2", { p_session_code: SESSIONE });
    stato = Array.isArray(data) ? data[0] : data;
    if (stato && !impostazioniLette) {
      elemento("playMode").value = stato.play_mode;
      elemento("threshold").value = String(stato.auto_min_participants);
      elemento("questionSeconds").value = String(stato.auto_question_seconds);
      elemento("resultSeconds").value = String(stato.auto_result_seconds);
      impostazioniLette = true;
    }
    disegna();
  }


  /* =================================================================
     4. COMANDI
     comando: "start", "close", "next", "finish" o "reset"
     ================================================================= */
  async function comanda(comando) {
    const password = elemento("pwd").value;
    if (!password) {
      elemento("msg").innerHTML = '<div class="msg warn">Inserisci la password della regia.</div>';
      return;
    }
    try {
      const { error } = await database.rpc("quiz_admin_command", { p_password: password, p_command: comando });
      if (error) throw error;
      elemento("msg").innerHTML = '<div class="msg">Comando eseguito.</div>';
      await aggiorna();
    } catch (_) {
      elemento("msg").innerHTML = '<div class="msg danger">Comando non eseguito. Controlla la password o lo stato del Quizzone.</div>';
    }
  }


  /* =================================================================
     5. CONFIGURAZIONE (modalità e tempi)
     ================================================================= */
  async function salvaImpostazioni() {
    const password = elemento("pwd").value;
    if (!password) {
      elemento("settingsMsg").innerHTML = '<div class="msg warn">Inserisci la password della regia.</div>';
      return;
    }
    try {
      const { error } = await database.rpc("quiz_admin_settings", {
        p_password: password,
        p_play_mode: elemento("playMode").value,
        p_min_participants: Number(elemento("threshold").value),
        p_question_seconds: Number(elemento("questionSeconds").value),
        p_result_seconds: Number(elemento("resultSeconds").value),
        p_final_seconds: 30                       // secondi della classifica prima del turno successivo (automatica)
      });
      if (error) throw error;
      elemento("settingsMsg").innerHTML = '<div class="msg">Configurazione salvata.</div>';
      impostazioniLette = false;
      await aggiorna();
    } catch (_) {
      elemento("settingsMsg").innerHTML = '<div class="msg danger">Configurazione non salvata. Controlla la password.</div>';
    }
  }


  /* =================================================================
     6. PULSANTI E AVVIO
     ================================================================= */
  elemento("saveSettings").onclick = salvaImpostazioni;
  elemento("start").onclick = () => comanda("start");
  elemento("close").onclick = () => comanda("close");
  elemento("next").onclick = () => comanda("next");
  elemento("finish").onclick = () => comanda("finish");
  elemento("reset").onclick = () => {
    if (confirm("Il reset cancellerà partecipanti e risposte della partita corrente. Continuare?")) comanda("reset");
  };

  (async () => {
    await caricaDomande();
    await aggiorna();
    setInterval(aggiorna, 1000);
  })();
})();
