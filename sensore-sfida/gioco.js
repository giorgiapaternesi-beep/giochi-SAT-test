/* =====================================================================
   SFIDA DEL SENSORE – Giochi SAT (multiplayer online, in due)
   Due persone, ognuna sul proprio dispositivo, rispondono alle stesse
   sei domande: per ogni problema ambientale si sceglie il sensore più
   adatto. Conta la correttezza più della velocità.

   La partita sta nel database (Supabase): questa pagina chiama le
   funzioni sensor_duel_* (vedi docs/) e ogni 0,8 secondi chiede lo
   stato aggiornato. Domande, tempi e punti li decide il database;
   qui ci sono i testi da mostrare e la spiegazione di ogni risposta.

   Indirizzi della pagina
     ?invite=ID   invito ricevuto: si accetta la sfida
     ?duel=ID     sfida in corso (si riprende dopo aver ricaricato)

   INDICE
     1. Impostazioni        sensori e domande
     2. Collegamento al database
     3. Stato e schermate
     4. Iniziare una sfida (cerca, invita, accetta)
     5. Aggiornamento continuo dello stato
     6. Disegnare la partita
     7. Rispondere
     8. Risultato finale e annullamento
     9. Pulsanti e avvio
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI
     ================================================================= */
  const SENSORI = [
    { id: "termico", nome: "Termico IR" },
    { id: "radar",   nome: "Radar" },
    { id: "multi",   nome: "Multispettrale" },
    { id: "ottico",  nome: "Ottico HR" }
  ];

  /* le domande, nello stesso ordine del database:
     problema, testo della domanda, sensore giusto, spiegazione */
  const DOMANDE = [
    { problema: "Incendio boschivo",    testo: "Sul globo è scoppiato un incendio. Con quale sensore lo rilevi meglio?",       giusta: "termico", spiegazione: "Il sensore termico a infrarossi individua il calore del fuoco, anche di notte." },
    { problema: "Alluvione",            testo: "Un fiume ha allagato i campi, ma è tutto nuvoloso. Quale sensore usi?",       giusta: "radar",   spiegazione: "Il radar attraversa le nuvole e distingue bene le superfici allagate." },
    { problema: "Deforestazione",       testo: "Una foresta è stata tagliata. Quale sensore se ne accorge?",                  giusta: "multi",   spiegazione: "Il multispettrale misura la luce riflessa dalla vegetazione e permette confronti nel tempo." },
    { problema: "Nuova urbanizzazione", testo: "Sono comparsi nuovi edifici e strade. Quale sensore mostra i dettagli?",     giusta: "ottico",  spiegazione: "L’ottico ad alta risoluzione mostra con nitidezza edifici e infrastrutture." },
    { problema: "Frana",                testo: "Un versante si sta muovendo di pochi millimetri. Quale sensore lo misura?", giusta: "radar",   spiegazione: "Il radar interferometrico può misurare spostamenti molto piccoli del terreno." },
    { problema: "Alghe nel lago",       testo: "Un lago è diventato verde. Quale sensore può rilevare le alghe?",           giusta: "multi",   spiegazione: "Il multispettrale analizza il colore dell’acqua e può rilevare la clorofilla." }
  ];

  const ATTESA_LUNGA = 30000;   // dopo 30 secondi senza avversario si propone di giocare da soli

  const elemento = (id) => document.getElementById(id);


  /* =================================================================
     2. COLLEGAMENTO AL DATABASE
     ================================================================= */
  const INDIRIZZO = GIOCHISAT_CONFIG.supabaseUrl;
  const CHIAVE = GIOCHISAT_CONFIG.supabaseKey;     // chiave pubblica (publishable)

  /* chiama una funzione del database e restituisce la risposta */
  async function chiama(funzione, argomenti = {}) {
    const risposta = await fetch(`${INDIRIZZO}/rest/v1/rpc/${funzione}`, {
      method: "POST",
      headers: { apikey: CHIAVE, Authorization: `Bearer ${CHIAVE}`, "Content-Type": "application/json" },
      body: JSON.stringify(argomenti)
    });
    const corpo = await risposta.json().catch(() => null);
    if (!risposta.ok) throw new Error(corpo?.message || "Collegamento non riuscito");
    return corpo;
  }

  /* codice anonimo di questo dispositivo: dice al database chi sono io nella sfida */
  let codice = localStorage.getItem("giochisat_duel_token");
  if (!codice) {
    codice = crypto.randomUUID();
    localStorage.setItem("giochisat_duel_token", codice);
  }


  /* =================================================================
     3. STATO E SCHERMATE
     ================================================================= */
  let idSfida = null;           // la sfida in corso
  let stato = null;             // ultimo stato ricevuto dal database
  let aggiornamento = null;     // richiesta periodica dello stato
  let vistaAttuale = "";        // fase + domanda già disegnate (per non ridisegnarle)
  let inizioAttesa = 0;

  /* mostra una schermata: "setup", "waiting", "play" o "final" */
  function mostra(id) {
    for (const schermata of ["setup", "waiting", "play", "final"]) elemento(schermata).classList.toggle("hidden", schermata !== id);
  }

  /* legge il nome e lo salva come soprannome comune (almeno 2 caratteri) */
  function leggiNome() {
    const nome = elemento("nickname").value.trim();
    if (nome.length < 2) {
      elemento("setupError").textContent = "Inserisci almeno due caratteri.";
      return null;
    }
    GiochiSAT.nome.set(nome);
    return nome;
  }


  /* =================================================================
     4. INIZIARE UNA SFIDA (cerca, invita, accetta)
     ================================================================= */

  /* tipo: "random" = cerca uno sfidante; "invite" = crea una sfida con link */
  async function avvia(tipo) {
    const nome = leggiNome();
    if (!nome) return;
    elemento("setupError").textContent = "";
    try {
      const risposta = tipo === "random"
        ? await chiama("sensor_duel_match", { p_token: codice, p_name: nome })
        : await chiama("sensor_duel_create", { p_token: codice, p_name: nome, p_access_mode: "invite" });
      idSfida = risposta.duel_id;
      history.replaceState(null, "", `?duel=${idSfida}`);
      window.GiochiSATStats?.recordPlay("sensore-adatto");   // conteggio anonimo delle partite
      mostra("waiting");
      inizioAttesa = Date.now();
      if (tipo === "invite") {
        elemento("shareLink").textContent = `${location.origin}${location.pathname}?invite=${idSfida}`;
        elemento("shareArea").classList.remove("hidden");
        elemento("waitingText").textContent = "Invia questo collegamento alla persona che vuoi sfidare.";
      }
      avviaAggiornamento();
    } catch (errore) {
      elemento("setupError").textContent = errore.message;
    }
  }

  /* accetta un invito ricevuto */
  async function accetta(id) {
    const nome = leggiNome();
    if (!nome) return;
    try {
      await chiama("sensor_duel_join", { p_duel_id: id, p_token: codice, p_name: nome });
      idSfida = id;
      history.replaceState(null, "", `?duel=${id}`);
      window.GiochiSATStats?.recordPlay("sensore-adatto");
      mostra("play");
      avviaAggiornamento();
    } catch (errore) {
      elemento("setupError").textContent = errore.message;
    }
  }


  /* =================================================================
     5. AGGIORNAMENTO CONTINUO DELLO STATO (ogni 0,8 secondi)
     ================================================================= */
  function avviaAggiornamento() {
    if (aggiornamento) clearInterval(aggiornamento);
    aggiorna();
    aggiornamento = setInterval(aggiorna, 800);
  }

  async function aggiorna() {
    if (!idSfida) return;
    try {
      stato = await chiama("sensor_duel_state", { p_duel_id: idSfida, p_token: codice });
      disegna();
    } catch (errore) {
      elemento("waitNote").textContent = errore.message;
    }
  }


  /* =================================================================
     6. DISEGNARE LA PARTITA
     stato.status: "waiting" → "playing" → "finished" (o "cancelled")
     stato.phase durante la partita: "countdown" → "question" → "result"
     stato.slot: 1 o 2, cioè quale dei due giocatori sono io
     ================================================================= */
  const secondiMancanti = (scadenza) => Math.max(0, Math.ceil((new Date(scadenza) - Date.now()) / 1000));
  const io = (campo) => stato[(stato.slot === 1 ? "player1_" : "player2_") + campo];   // es. io("answer")

  function disegna() {
    if (stato.status === "waiting") {
      mostra("waiting");
      if (Date.now() - inizioAttesa > ATTESA_LUNGA) {
        elemento("waitNote").textContent = "Non è ancora disponibile uno sfidante. Puoi continuare ad aspettare oppure giocare da solo.";
      }
      return;
    }
    if (stato.status === "cancelled") {
      mostra("final");
      elemento("winner").textContent = "Sfida terminata";
      elemento("finalText").textContent = "La sfida non è più disponibile.";
      return;
    }
    if (stato.status === "finished") { risultatoFinale(); return; }

    /* partita in corso: nomi e punteggi */
    mostra("play");
    elemento("p1name").textContent = stato.player1_name;
    elemento("p2name").textContent = stato.player2_name || "In attesa";
    elemento("p1score").textContent = stato.player1_score;
    elemento("p2score").textContent = stato.player2_score;

    if (stato.phase === "countdown") {             // pochi secondi prima della prima domanda
      elemento("roundLabel").textContent = "Avversario trovato";
      elemento("timer").textContent = secondiMancanti(stato.started_at);
      elemento("question").textContent = "La sfida sta per iniziare";
      elemento("answers").innerHTML = "";
      elemento("playMessage").textContent = "Preparatevi: riceverete le stesse sei domande.";
      elemento("explain").classList.add("hidden");
      return;
    }

    /* nuova domanda: testo e i quattro pulsanti */
    const domanda = DOMANDE[stato.question_index];
    const vista = stato.phase + stato.question_index;
    if (vista !== vistaAttuale) {
      vistaAttuale = vista;
      elemento("roundLabel").textContent = `Domanda ${stato.question_index + 1} di ${DOMANDE.length} · ${domanda.problema}`;
      elemento("question").textContent = domanda.testo;
      elemento("answers").innerHTML = SENSORI.map((s) => `<button class="answer" data-id="${s.id}">${s.nome}</button>`).join("");
      elemento("answers").querySelectorAll("button").forEach((pulsante) => {
        pulsante.onclick = () => rispondi(pulsante.dataset.id);
      });
      elemento("explain").classList.add("hidden");
    }

    const pulsanti = elemento("answers").querySelectorAll("button");
    elemento("timer").textContent = stato.phase === "question" ? secondiMancanti(stato.phase_deadline) : "Soluzione";

    if (stato.phase === "question") {
      const risposto = io("answered");
      pulsanti.forEach((pulsante) => { pulsante.disabled = risposto; });
      elemento("playMessage").textContent = risposto ? "Risposta registrata. Attendi l’avversario…" : "Scegli il sensore più adatto.";
    } else if (stato.phase === "result") {         // soluzione: verde la giusta, rossa la mia se sbagliata
      const mia = io("answer"), punti = io("points");
      pulsanti.forEach((pulsante) => {
        pulsante.disabled = true;
        pulsante.classList.toggle("correct", pulsante.dataset.id === domanda.giusta);
        pulsante.classList.toggle("wrong", pulsante.dataset.id === mia && mia !== domanda.giusta);
      });
      elemento("playMessage").textContent = mia ? `Hai ottenuto ${punti} punti.` : "Tempo scaduto: nessuna risposta.";
      elemento("explain").textContent = domanda.spiegazione;
      elemento("explain").classList.remove("hidden");
    }
  }


  /* =================================================================
     7. RISPONDERE
     ================================================================= */
  async function rispondi(id) {
    try {
      const esito = await chiama("sensor_duel_answer", { p_duel_id: idSfida, p_token: codice, p_sensor_id: id });
      elemento("answers").querySelectorAll("button").forEach((pulsante) => {
        pulsante.disabled = true;
        pulsante.classList.toggle("chosen", pulsante.dataset.id === id);
      });
      elemento("playMessage").textContent = `Risposta registrata${esito.correct ? ` · +${esito.points} punti` : ""}. Attendi l’avversario…`;
      aggiorna();
    } catch (errore) {
      elemento("playMessage").textContent = errore.message;
    }
  }


  /* =================================================================
     8. RISULTATO FINALE E ANNULLAMENTO
     ================================================================= */
  function risultatoFinale() {
    mostra("final");
    if (aggiornamento) clearInterval(aggiornamento);
    const punti1 = stato.player1_score, punti2 = stato.player2_score;
    elemento("winner").textContent = punti1 === punti2
      ? "Pareggio!"
      : `${punti1 > punti2 ? stato.player1_name : stato.player2_name} vince!`;
    elemento("finalText").textContent = "Sfida completata. La correttezza vale più della velocità.";
    elemento("finalScores").innerHTML =
      `<div class="resultline"><span>${stato.player1_name}</span><span>${punti1} punti</span></div>` +
      `<div class="resultline"><span>${stato.player2_name}</span><span>${punti2} punti</span></div>`;
  }

  /* "Annulla e gioca da solo": chiude la sfida e porta a Il sensore giusto */
  async function annulla() {
    if (idSfida) await chiama("sensor_duel_cancel", { p_duel_id: idSfida, p_token: codice }).catch(() => {});
    location.href = "../sensore-adatto/";
  }


  /* =================================================================
     9. PULSANTI E AVVIO
     ================================================================= */
  elemento("nickname").value = GiochiSAT.nome.get();
  elemento("random").onclick = () => avvia("random");     // "Cerca uno sfidante"
  elemento("invite").onclick = () => avvia("invite");     // "Invita con un link"
  elemento("cancel").onclick = annulla;
  elemento("waitMore").onclick = () => {                  // "Continua ad aspettare"
    elemento("waitNote").textContent = "Continuiamo a cercare…";
    inizioAttesa = Date.now();
  };
  elemento("copy").onclick = async () => {                // "Copia il link"
    await navigator.clipboard.writeText(elemento("shareLink").textContent);
    elemento("copy").textContent = "Link copiato";
  };
  elemento("newChallenge").onclick = () => {              // "Nuova sfida"
    history.replaceState(null, "", location.pathname);
    idSfida = null;
    stato = null;
    vistaAttuale = "";
    mostra("setup");
  };

  const parametri = new URLSearchParams(location.search);
  const invito = parametri.get("invite"), sfidaInCorso = parametri.get("duel");
  if (invito) {                                           // invito ricevuto
    elemento("setupTitle").textContent = "Hai ricevuto una sfida";
    elemento("setupText").textContent = "Inserisci un nome e accetta per giocare.";
    elemento("setupActions").innerHTML =
      '<button class="btn" id="acceptInvite">Accetta la sfida</button><a class="btn secondary" href="../sensore-adatto/">Gioca da solo</a>';
    elemento("acceptInvite").onclick = () => accetta(invito);
  } else if (sfidaInCorso) {                              // pagina ricaricata durante una sfida
    idSfida = sfidaInCorso;
    mostra("waiting");
    inizioAttesa = Date.now();
    avviaAggiornamento();
  }

  /* ridisegna 4 volte al secondo, così i secondi scorrono anche tra un
     aggiornamento e l'altro */
  setInterval(() => {
    if (stato && stato.phase !== "waiting" && stato.phase !== "finished") disegna();
  }, 250);
})();
