/* =====================================================================
   QUIZZONE LIVE – PAGINA DEI PARTECIPANTI
   Durante l'evento ognuno entra dal telefono (QR code sul monitor),
   sceglie un soprannome e risponde alle 5 domande.

   Due modalità, scelte dalla regia:
     manuale     → la regia avvia, chiude le risposte e passa avanti;
                   il risultato si guarda sul monitor
     automatica  → la partita parte da sola quando ci sono abbastanza
                   partecipanti, con tempi fissi; il risultato compare
                   anche qui, e alla fine riparte un nuovo turno

   Lo stato arriva dal database (Supabase) ogni secondo. Ogni telefono
   ha un codice casuale (token) che vale finché la scheda resta aperta
   (sessionStorage). Codice della partita: assets/config.js →
   quizzoneLive.

   INDICE
     1. Impostazioni e collegamento
     2. Memoria della scheda (token, soprannome, risposte)
     3. Schede della pagina
     4. Domande e stato dal database
     5. Ingresso con il soprannome
     6. Domanda e invio della risposta
     7. Risultato (automatica) e classifica finale
     8. Aggiornamento ogni secondo
     9. Avvio
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI E COLLEGAMENTO
     ================================================================= */
  const SESSIONE = GIOCHISAT_CONFIG.quizzoneLive.sessione;
  const database = supabase.createClient(GIOCHISAT_CONFIG.supabaseUrl, GIOCHISAT_CONFIG.supabaseKey);

  const NUMERO_DOMANDE = 5;
  const ERRORE_CONNESSIONE = '<div class="msg err">Connessione non disponibile. Controlla Internet e ricarica la pagina.</div>';

  const elemento = (id) => document.getElementById(id);


  /* =================================================================
     2. MEMORIA DELLA SCHEDA (token, soprannome, risposte)
     Tutto in sessionStorage: se si ricarica la pagina si resta in
     partita; chiudendo la scheda si riparte da capo.
     ================================================================= */
  const MEMORIA = {
    token: "quizzone_token",
    soprannome: "quizzone_nickname",
    turno: "quizzone_joined_round",          // turno (automatica) in cui si è entrati
    risposte: "quizzone_answered"            // domande a cui si è già risposto
  };

  let token = sessionStorage.getItem(MEMORIA.token);
  if (!token) {
    token = crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random();
    sessionStorage.setItem(MEMORIA.token, token);
  }

  let soprannome = sessionStorage.getItem(MEMORIA.soprannome) || "";
  let turnoDiIngresso = Number(sessionStorage.getItem(MEMORIA.turno)) || null;
  const risposteDate = new Set(JSON.parse(sessionStorage.getItem(MEMORIA.risposte) || "[]"));

  let entrato = false;                        // ha scelto il soprannome ed è in partita
  let domande = [];
  let modalita = "manual";                    // "manual" o "auto"
  let ultimaDomanda = 0;                      // domanda già disegnata
  let ultimoRisultato = 0;                    // risultato già disegnato (automatica)
  let ultimoStato = "";                       // "waiting", "active" o "finished" al giro prima
  let aggiornamentoInCorso = false;

  function salvaTurno(turno) {
    turnoDiIngresso = turno;
    if (turno === null) sessionStorage.removeItem(MEMORIA.turno);
    else sessionStorage.setItem(MEMORIA.turno, String(turno));
  }

  function dimenticaRisposte() {
    risposteDate.clear();
    sessionStorage.removeItem(MEMORIA.risposte);
  }


  /* =================================================================
     3. SCHEDE DELLA PAGINA (se ne vede una alla volta)
     ================================================================= */
  const SCHEDE = ["loading", "joinCard", "waiting", "questionCard", "closed", "resultCard", "finished"];

  function mostra(id) {
    SCHEDE.forEach((scheda) => elemento(scheda).classList.toggle("hidden", scheda !== id));
  }

  function erroreConnessione() {
    elemento("loading").innerHTML = ERRORE_CONNESSIONE;
    mostra("loading");
  }

  /* testo della scheda "Risposte chiuse" */
  function mostraChiusa(testo) {
    mostra("closed");
    elemento("closed").querySelector(".lead").textContent = testo;
  }

  const secondiMancanti = (scadenza) =>
    scadenza ? Math.max(0, Math.ceil((new Date(scadenza).getTime() - Date.now()) / 1000)) : 0;

  /* le 4 risposte di una domanda, in ordine */
  const risposteDi = (domanda) => [domanda.option_1, domanda.option_2, domanda.option_3, domanda.option_4];

  /* messaggio verde dopo la risposta: in automatica il risultato compare qui */
  const testoRegistrata = (prima) => modalita === "auto"
    ? `✓ Risposta ${prima}registrata. Il risultato comparirà qui.`
    : `✓ Risposta ${prima}registrata. Guarda il monitor per scoprire il risultato!`;


  /* =================================================================
     4. DOMANDE E STATO DAL DATABASE
     ================================================================= */
  async function caricaDomande() {
    const { data, error } = await database.from("quiz_questions_public").select("*").order("position");
    if (error) throw error;
    domande = data || [];
  }

  async function leggiStato() {
    const { data, error } = await database.rpc("quiz_public_state_v2", { p_session_code: SESSIONE });
    if (error) throw error;
    return Array.isArray(data) ? data[0] : data;
  }

  /* "sono ancora qui": tiene il partecipante nel conteggio del monitor */
  async function segnalaPresenza() {
    if (!entrato) return;
    await database.rpc("quiz_ping", { p_session_code: SESSIONE, p_token: token });
  }


  /* =================================================================
     5. INGRESSO CON IL SOPRANNOME
     ================================================================= */
  async function entra() {
    const campo = elemento("nickname");
    const pulsante = elemento("joinBtn");
    const messaggio = elemento("joinMsg");
    const nome = (campo.value || "").trim();

    messaggio.classList.add("hidden");

    if (nome.length < 2 || nome.length > 15) {
      messaggio.textContent = "Il soprannome deve contenere da 2 a 15 caratteri.";
      messaggio.className = "msg err";
      return;
    }

    pulsante.disabled = true;
    pulsante.textContent = "COLLEGAMENTO...";

    try {
      const { error } = await database.rpc("quiz_join", { p_session_code: SESSIONE, p_token: token, p_nickname: nome });
      if (error) throw error;

      soprannome = nome;
      entrato = true;
      sessionStorage.setItem(MEMORIA.soprannome, soprannome);
      GiochiSAT.nome.set(soprannome);         // diventa il soprannome comune di GiochiSAT
      window.GiochiSATStats?.recordPlay("quizzone");

      const stato = await leggiStato();
      turnoDiIngresso = stato ? stato.auto_round : null;
      if (turnoDiIngresso !== null) sessionStorage.setItem(MEMORIA.turno, String(turnoDiIngresso));
      if (stato && stato.status === "waiting") {
        dimenticaRisposte();
        ultimaDomanda = 0;
      }

      elemento("helloNick").textContent = `Ciao ${soprannome}!`;
      await segnalaPresenza();
      await aggiorna();
    } catch (errore) {
      /* il database spiega il motivo: lo traduciamo in un messaggio chiaro */
      const motivo = (errore?.message || "").toLowerCase();
      if (motivo.includes("nickname") && motivo.includes("utilizz")) {
        messaggio.textContent = "Questo soprannome è già in uso. Scegline un altro.";
      } else if (motivo.includes("non valido")) {
        messaggio.textContent = "Usa solo lettere, numeri, spazi, punto, trattino o underscore.";
      } else if (motivo.includes("partita in corso")) {
        messaggio.textContent = "Una partita è già in corso. Attendi il prossimo turno.";
      } else {
        messaggio.textContent = "Non è stato possibile entrare nel Quizzone. Riprova.";
      }
      messaggio.className = "msg err";
    } finally {
      pulsante.disabled = false;
      pulsante.textContent = "ENTRA NEL QUIZZONE";
    }
  }


  /* =================================================================
     6. DOMANDA E INVIO DELLA RISPOSTA
     ================================================================= */
  function disegnaDomanda(numero) {
    const domanda = domande.find((d) => d.position === numero);
    if (!domanda) return;
    ultimaDomanda = numero;
    elemento("questionNo").textContent = `Domanda ${numero} di ${NUMERO_DOMANDE}`;
    elemento("questionText").textContent = domanda.question;

    const giaRisposto = risposteDate.has(numero);
    const contenitore = elemento("options");
    contenitore.innerHTML = "";
    risposteDi(domanda).forEach((testo, i) => {
      const pulsante = document.createElement("button");
      pulsante.className = "opt";
      pulsante.innerHTML = `<span class="n">${i + 1}</span><span>${testo}</span>`;
      pulsante.disabled = giaRisposto;
      pulsante.onclick = () => rispondi(numero, i + 1, pulsante);
      contenitore.appendChild(pulsante);
    });

    const messaggio = elemento("answerMsg");
    messaggio.classList.add("hidden");
    if (giaRisposto) {
      messaggio.textContent = testoRegistrata("già ");
      messaggio.className = "msg ok";
    }
  }

  async function rispondi(numero, scelta, pulsante) {
    [...elemento("options").children].forEach((b) => (b.disabled = true));
    pulsante.classList.add("selected");

    const messaggio = elemento("answerMsg");
    messaggio.textContent = "Invio della risposta...";
    messaggio.className = "msg info";
    try {
      const { data, error } = await database.rpc("quiz_submit_answer", {
        p_session_code: SESSIONE,
        p_question_position: numero,
        p_token: token,
        p_selected_option: scelta
      });
      if (error) throw error;
      if (data === false) {
        messaggio.textContent = "Hai già risposto a questa domanda.";
        messaggio.className = "msg warn";
      } else {
        risposteDate.add(numero);
        sessionStorage.setItem(MEMORIA.risposte, JSON.stringify([...risposteDate]));
        messaggio.textContent = testoRegistrata("");
        messaggio.className = "msg ok";
      }
    } catch (_) {
      messaggio.textContent = "Non è stato possibile registrare la risposta. La domanda potrebbe essere già chiusa.";
      messaggio.className = "msg err";
    }
  }


  /* =================================================================
     7. RISULTATO (automatica) E CLASSIFICA FINALE
     ================================================================= */
  async function disegnaRisultato(numero, stato) {
    elemento("resultTimer").textContent = `Prossima domanda tra ${secondiMancanti(stato.phase_deadline)} s`;
    if (ultimoRisultato === numero) return;          // già disegnato: si aggiorna solo il timer
    const domanda = domande.find((d) => d.position === numero);
    if (!domanda) return;

    const { data, error } = await database.rpc("quiz_public_results", { p_session_code: SESSIONE, p_question_position: numero });
    if (error || !data || !data.length) return;
    ultimoRisultato = numero;

    const risposte = risposteDi(domanda);
    const giusta = data[0].correct_option;
    elemento("resultNo").textContent = `Risultato · domanda ${numero} di ${NUMERO_DOMANDE}`;
    elemento("resultQuestion").textContent = domanda.question;
    elemento("resultOptions").innerHTML = data.map((r) =>
      `<div class="resultRow ${r.option_no === giusta ? "correct" : ""}">${r.option_no}. ${risposte[r.option_no - 1]} — ${r.percentage}% (${r.answer_count})</div>`
    ).join("");
    elemento("resultExplain").textContent = `Risposta corretta: ${risposte[giusta - 1]}. ${data[0].explanation || ""}`;
  }

  async function disegnaFinale(stato) {
    const automatica = stato.play_mode === "auto";
    elemento("finishedText").textContent = automatica ? "Nuova partita disponibile tra poco." : "Sul monitor trovi il riepilogo finale.";
    elemento("finalTimer").classList.toggle("hidden", !automatica);
    if (automatica) elemento("finalTimer").textContent = `Nuovo turno tra ${secondiMancanti(stato.phase_deadline)} s`;

    /* primi 10 tra chi ha risposto ad almeno una domanda
       (i soprannomi sono già controllati dal database: solo lettere,
       numeri, spazi, punto, trattino e underscore) */
    const { data } = await database.rpc("quiz_leaderboard", { p_session_code: SESSIONE });
    const classifica = (data || []).filter((r) => Number(r.answered_questions) > 0).slice(0, 10);
    elemento("ranking").innerHTML =
      classifica.map((r) => `<div><b>${r.rank_no}. ${r.nickname}</b><span>${r.correct_answers}/${NUMERO_DOMANDE}</span></div>`).join("")
      || "<p>Nessuna risposta registrata.</p>";
  }


  /* =================================================================
     8. AGGIORNAMENTO OGNI SECONDO
     Legge lo stato e mostra la scheda giusta.
     ================================================================= */
  async function aggiorna() {
    if (aggiornamentoInCorso) return;
    aggiornamentoInCorso = true;
    try {
      const stato = await leggiStato();
      if (!stato) {
        if (entrato) mostra("waiting");
        return;
      }
      modalita = stato.play_mode || "manual";
      const automatica = stato.play_mode === "auto";

      /* in automatica sono i telefoni a far avanzare la partita */
      if (automatica) await database.rpc("quiz_auto_tick");

      /* è cominciato un nuovo turno: bisogna rientrare con il soprannome */
      if (entrato && turnoDiIngresso !== null && stato.auto_round !== turnoDiIngresso) {
        entrato = false;
        salvaTurno(null);
        dimenticaRisposte();
        mostra("joinCard");
        ultimoStato = stato.status;
        return;
      }

      /* partita finita */
      if (stato.status === "finished") {
        mostra("finished");
        await disegnaFinale(stato);
        ultimoStato = "finished";
        return;
      }

      /* non ancora entrato: soprannome, oppure attesa se un turno automatico è già partito */
      if (!entrato) {
        if (automatica && stato.status === "active") {
          mostraChiusa("Una partita è in corso. Attendi il prossimo turno per partecipare.");
        } else {
          mostra("joinCard");
        }
        ultimoStato = stato.status;
        return;
      }

      /* in attesa dell'inizio */
      if (stato.status === "waiting") {
        // Una nuova partita è stata preparata dalla regia:
        // dimentica le risposte della partita precedente.
        dimenticaRisposte();
        ultimaDomanda = 0;
        ultimoRisultato = 0;
        if (ultimoStato === "finished") {
          entrato = false;
          mostra("joinCard");
          ultimoStato = "waiting";
          return;
        }
        mostra("waiting");
        if (automatica) {
          const partenza = stato.auto_stage === "countdown";
          elemento("waitingTitle").textContent = partenza ? "Si parte!" : "In attesa dei giocatori";
          elemento("waitingText").textContent = partenza
            ? `Soglia raggiunta: ${stato.participants} partecipanti.`
            : `Partecipanti collegati: ${stato.participants}/${stato.auto_min_participants}`;
          elemento("waitingTimer").classList.toggle("hidden", !partenza);
          if (partenza) elemento("waitingTimer").textContent = `Inizio tra ${secondiMancanti(stato.phase_deadline)} s`;
        } else {
          elemento("waitingTitle").textContent = "Tra poco si comincia!";
          elemento("waitingText").textContent = "Rimani su questa pagina. Quando la regia avvierà il Quizzone comparirà automaticamente la prima domanda.";
          elemento("waitingTimer").classList.add("hidden");
        }
        ultimoStato = "waiting";
        return;
      }

      /* partita in corso */
      if (stato.status === "active" && stato.current_question > 0) {
        if (stato.question_open) {
          mostra("questionCard");
          if (ultimaDomanda !== stato.current_question) disegnaDomanda(stato.current_question);
          elemento("questionTimer").classList.toggle("hidden", !automatica);
          if (automatica) elemento("questionTimer").textContent = `Tempo: ${secondiMancanti(stato.phase_deadline)} s`;
        } else if (automatica) {
          mostra("resultCard");
          await disegnaRisultato(stato.current_question, stato);
        } else {
          mostraChiusa("Guarda il monitor per scoprire la risposta corretta e vedere come hanno risposto i partecipanti.");
        }
      }
      ultimoStato = stato.status;
    } catch (_) {
      erroreConnessione();
    } finally {
      aggiornamentoInCorso = false;
    }
  }


  /* =================================================================
     9. AVVIO
     ================================================================= */
  elemento("joinBtn").addEventListener("click", entra);
  elemento("nickname").addEventListener("keydown", (e) => {
    if (e.key === "Enter") entra();
  });
  /* soprannome già scelto in questa scheda, altrimenti quello comune di GiochiSAT */
  elemento("nickname").value = soprannome || GiochiSAT.nome.get();

  (async () => {
    try {
      await caricaDomande();
      const stato = await leggiStato();

      if (soprannome && turnoDiIngresso !== null && stato && stato.auto_round === turnoDiIngresso) {
        /* pagina ricaricata durante lo stesso turno: si rientra da soli */
        const { error } = await database.rpc("quiz_join", { p_session_code: SESSIONE, p_token: token, p_nickname: soprannome });
        if (!error) {
          entrato = true;
          elemento("helloNick").textContent = `Ciao ${soprannome}!`;
          await segnalaPresenza();
        }
      } else if (stato && turnoDiIngresso !== null && stato.auto_round !== turnoDiIngresso) {
        salvaTurno(null);
      }

      if (stato && stato.status === "finished") {
        mostra("finished");
        setInterval(aggiorna, 1000);
        return;
      }

      mostra("joinCard");
      setInterval(aggiorna, 1000);
      setInterval(segnalaPresenza, 20000);
    } catch (_) {
      erroreConnessione();
    }
  })();
})();
