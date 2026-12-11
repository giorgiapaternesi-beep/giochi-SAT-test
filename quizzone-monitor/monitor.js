/* =====================================================================
   QUIZZONE LIVE – MONITOR (schermo grande per il pubblico)
   Mostra il QR code per partecipare, la domanda aperta con chi ha già
   risposto, i risultati di ogni domanda e la classifica finale.
   Non comanda nulla: segue la partita, che la regia guida
   (quizzone-regia/) o che va da sola in modalità automatica.

   Ogni secondo chiede al database (Supabase) lo stato della partita e
   l'elenco dei partecipanti. Codice della partita e indirizzo per i
   giocatori: assets/config.js → quizzoneLive.

   INDICE
     1. Impostazioni e collegamento
     2. Strumenti
     3. Domanda aperta e conto alla rovescia
     4. Risultati della domanda
     5. Partecipanti
     6. Classifica finale
     7. Aggiornamento dallo stato della partita
     8. Avvio
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI E COLLEGAMENTO
     ================================================================= */
  const { sessione: SESSIONE, indirizzoGiocatori: INDIRIZZO_GIOCATORI } = GIOCHISAT_CONFIG.quizzoneLive;
  const SECONDI_MANUALE = 20;   // modalità manuale: conto alla rovescia mostrato sul monitor
  const database = supabase.createClient(GIOCHISAT_CONFIG.supabaseUrl, GIOCHISAT_CONFIG.supabaseKey);

  const elemento = (id) => document.getElementById(id);

  let domande = [];
  let ultimaVista = "";         // stato già disegnato (per non ridisegnare a ogni secondo)
  let inizioDomanda = null;     // modalità manuale: quando si è aperta la domanda
  let scadenza = null;          // modalità automatica: quando si chiude la domanda (dal database)


  /* =================================================================
     2. STRUMENTI
     ================================================================= */

  /* mostra una schermata: "waiting", "questionCard", "resultCard" o "finalCard" */
  function mostra(id) {
    for (const schermata of ["waiting", "questionCard", "resultCard", "finalCard"]) {
      elemento(schermata).classList.toggle("hidden", schermata !== id);
    }
  }

  async function caricaDomande() {
    const { data, error } = await database.from("quiz_questions_public").select("*").order("position");
    if (error) throw error;
    domande = data || [];
  }

  const domanda = (posizione) => domande.find((d) => d.position === posizione);
  const risposteDi = (d) => [d.option_1, d.option_2, d.option_3, d.option_4];

  /* i soprannomi li scrivono i giocatori: si mostrano come testo, mai come HTML */
  function testoSicuro(testo) {
    return String(testo).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  /* millisecondi → "41,2 s" */
  function secondi(ms) {
    return (Number(ms || 0) / 1000).toFixed(1).replace(".", ",") + " s";
  }


  /* =================================================================
     3. DOMANDA APERTA E CONTO ALLA ROVESCIA
     ================================================================= */
  function mostraDomanda(posizione) {
    const d = domanda(posizione);
    if (!d) return;
    elemento("qno").textContent = `Domanda ${posizione} di 5`;
    elemento("qtext").textContent = d.question;
    elemento("opts").innerHTML = risposteDi(d)
      .map((testo, i) => `<div class="opt"><span class="n">${i + 1}</span><span>${testo}</span></div>`)
      .join("");
    inizioDomanda = Date.now();
  }

  /* 4 volte al secondo: in automatico conta fino alla scadenza del
     database, in manuale 20 secondi dall'apertura della domanda */
  function aggiornaConto() {
    if ((!inizioDomanda && !scadenza) || elemento("questionCard").classList.contains("hidden")) {
      elemento("timer").textContent = "";
      return;
    }
    const rimasti = scadenza
      ? Math.max(0, Math.ceil((new Date(scadenza) - Date.now()) / 1000))
      : Math.max(0, SECONDI_MANUALE - Math.floor((Date.now() - inizioDomanda) / 1000));
    elemento("timer").textContent = rimasti > 0 ? `${rimasti} s` : "Tempo scaduto — ultime risposte...";
  }


  /* =================================================================
     4. RISULTATI DELLA DOMANDA
     Una barra per risposta con percentuale e numero di risposte.
     ================================================================= */
  async function mostraRisultati(posizione) {
    const d = domanda(posizione);
    elemento("rqno").textContent = `Domanda ${posizione} di 5`;
    elemento("rqtext").textContent = d.question;
    const { data, error } = await database.rpc("quiz_public_results", { p_session_code: SESSIONE, p_question_position: posizione });
    if (error || !data || !data.length) return;
    const risposte = risposteDi(d);
    const giusta = data[0].correct_option;
    elemento("bars").innerHTML = data.map((r) => `
      <div class="barrow ${r.option_no === giusta ? "correct" : ""}">
        <div class="n">${r.option_no}</div>
        <div><div class="testo">${risposte[r.option_no - 1]}</div><div class="track"><div class="fill" style="width:${r.percentage}%"></div></div></div>
        <div class="pct">${r.percentage}% · ${r.answer_count}</div>
      </div>`).join("");
    elemento("explain").textContent = `Risposta corretta: ${giusta} — ${risposte[giusta - 1]}. ${data[0].explanation || ""}`;
  }


  /* =================================================================
     5. PARTECIPANTI
     Un'etichetta per soprannome (verde con ✓ chi ha già risposto),
     sia nella schermata di attesa sia sotto la domanda.
     ================================================================= */
  async function mostraPartecipanti() {
    const { data, error } = await database.rpc("quiz_participant_status", { p_session_code: SESSIONE });
    if (error) return;
    const giocatori = data || [];

    /* il contatore in alto usa lo stesso elenco mostrato sul monitor */
    elemento("participants").textContent = giocatori.length;

    const etichette = giocatori.map((g) =>
      `<span class="playerChip ${g.answered ? "answered" : ""}">${testoSicuro(g.nickname || "")}${g.answered ? " ✓" : ""}</span>`
    ).join("");
    elemento("waitingPlayers").innerHTML = etichette;
    elemento("questionPlayers").innerHTML = etichette;

    elemento("waitingPlayersNote").textContent = giocatori.length
      ? `${giocatori.length} ${giocatori.length === 1 ? "partecipante collegato" : "partecipanti collegati"}`
      : "In attesa dei primi partecipanti...";

    const hannoRisposto = giocatori.filter((g) => g.answered).length;
    elemento("questionPlayersNote").textContent = giocatori.length
      ? `${hannoRisposto} su ${giocatori.length} hanno risposto`
      : "In attesa delle risposte...";

    /* con una domanda aperta il contatore delle risposte segue le etichette con ✓ */
    if (!elemento("questionCard").classList.contains("hidden")) elemento("answers").textContent = hannoRisposto;
  }


  /* =================================================================
     6. CLASSIFICA FINALE
     Vincitore, podio, posti dal 4° al 10°, percentuale di risposte
     giuste di tutti e domanda più facile e più difficile.
     ================================================================= */
  async function mostraClassifica() {
    const { data, error } = await database.rpc("quiz_leaderboard", { p_session_code: SESSIONE });
    if (error || !data) return;
    const classificati = data.filter((r) => Number(r.answered_questions) > 0);   // chi ha risposto ad almeno una domanda

    const svuotaPodio = () => {
      for (let i = 1; i <= 3; i++) {
        elemento(`podium${i}Name`).textContent = "—";
        elemento(`podium${i}Score`).textContent = "—";
        elemento(`podium${i}Time`).textContent = "—";
      }
    };

    if (!classificati.length) {
      svuotaPodio();
      elemento("winnerName").textContent = "—";
      elemento("winnerScore").textContent = "Nessuna risposta registrata";
      elemento("leaderboardRows").innerHTML = '<div class="playersNote">Nessun altro giocatore classificato.</div>';
      return;
    }

    const vincitore = classificati[0];
    elemento("winnerName").textContent = vincitore.nickname;
    elemento("winnerScore").textContent = `${vincitore.correct_answers}/5 risposte esatte · tempo totale ${secondi(vincitore.total_response_ms)}`;

    svuotaPodio();
    classificati.slice(0, 3).forEach((r, i) => {
      const posto = i + 1;
      elemento(`podium${posto}Name`).textContent = r.nickname;
      elemento(`podium${posto}Score`).textContent = `${r.correct_answers}/5 risposte esatte`;
      elemento(`podium${posto}Time`).textContent = `Tempo totale: ${secondi(r.total_response_ms)}`;
    });

    const altri = classificati.slice(3, 10);
    elemento("leaderboardRows").innerHTML = altri.length
      ? altri.map((r, i) => `<div class="lbrow">
          <div class="lbpos">${i + 4}°</div>
          <div class="lbname">${testoSicuro(r.nickname)}</div>
          <div class="lbscore">${r.correct_answers}/5</div>
          <div class="lbtime">${secondi(r.total_response_ms)}</div>
        </div>`).join("")
      : '<div class="playersNote">Nessun altro giocatore classificato.</div>';
  }

  async function mostraFinale() {
    /* per ogni domanda: quante risposte in tutto e quante giuste */
    let totale = 0, giuste = 0;
    const righe = [];
    for (let posizione = 1; posizione <= 5; posizione++) {
      const { data } = await database.rpc("quiz_public_results", { p_session_code: SESSIONE, p_question_position: posizione });
      if (!data || !data.length) continue;
      const giusta = data[0].correct_option;
      const risposte = data.reduce((somma, r) => somma + Number(r.answer_count), 0);
      const corrette = Number((data.find((r) => r.option_no === giusta) || {}).answer_count || 0);
      totale += risposte;
      giuste += corrette;
      const d = domanda(posizione);
      righe.push({ posizione, percentuale: risposte ? 100 * corrette / risposte : 0, testo: d ? d.question : `Domanda ${posizione}` });
    }

    elemento("overall").textContent = (totale ? Math.round(100 * giuste / totale) : 0) + "%";

    if (righe.length) {
      const facile = [...righe].sort((a, b) => b.percentuale - a.percentuale || a.posizione - b.posizione)[0];
      const difficile = [...righe].sort((a, b) => a.percentuale - b.percentuale || a.posizione - b.posizione)[0];
      elemento("best").textContent = `Domanda ${facile.posizione}: ${facile.testo}`;
      elemento("bestPct").textContent = `${Math.round(facile.percentuale)}% di risposte corrette`;
      elemento("hardest").textContent = `Domanda ${difficile.posizione}: ${difficile.testo}`;
      elemento("hardestPct").textContent = `${Math.round(difficile.percentuale)}% di risposte corrette`;
    } else {
      elemento("best").textContent = "—";
      elemento("hardest").textContent = "—";
      elemento("bestPct").textContent = "";
      elemento("hardestPct").textContent = "";
    }

    await mostraClassifica();
  }


  /* =================================================================
     7. AGGIORNAMENTO DALLO STATO DELLA PARTITA (ogni secondo)
     stato.status: "waiting" → "active" (domanda aperta o chiusa) → "finished"
     ================================================================= */
  async function aggiorna() {
    const { data, error } = await database.rpc("quiz_public_state_v2", { p_session_code: SESSIONE });
    if (error) return;
    const stato = Array.isArray(data) ? data[0] : data;
    if (!stato) return;

    elemento("participants").textContent = stato.participants || 0;
    elemento("answers").textContent = stato.answers_received || 0;
    scadenza = stato.play_mode === "auto" ? stato.phase_deadline : null;

    /* si ridisegna solo quando cambia qualcosa */
    const vista = `${stato.status}-${stato.current_question}-${stato.question_open}-${stato.auto_stage}`;
    if (vista === ultimaVista) return;
    ultimaVista = vista;

    if (stato.status === "waiting") {
      mostra("waiting");
      elemento("answers").textContent = "0";
      inizioDomanda = null;
    } else if (stato.status === "finished") {
      mostra("finalCard");
      inizioDomanda = null;
      await mostraFinale();
    } else if (stato.status === "active") {
      if (stato.question_open) {
        mostra("questionCard");
        mostraDomanda(stato.current_question);
      } else {
        mostra("resultCard");
        inizioDomanda = null;
        await mostraRisultati(stato.current_question);
      }
    }
  }


  /* =================================================================
     8. AVVIO
     ================================================================= */
  new QRCode(elemento("qrcode"), { text: INDIRIZZO_GIOCATORI, width: 280, height: 280, correctLevel: QRCode.CorrectLevel.M });
  elemento("url").textContent = INDIRIZZO_GIOCATORI;

  (async () => {
    await caricaDomande();
    await aggiorna();
    await mostraPartecipanti();
    setInterval(aggiorna, 1000);
    setInterval(mostraPartecipanti, 1000);
    setInterval(aggiornaConto, 250);
  })();
})();
