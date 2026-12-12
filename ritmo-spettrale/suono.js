/* =====================================================================
   RITMO SPETTRALE – STRUMENTI E AUDIO
   I suoni sono note registrate dalla raccolta Fluid R3 di Frank Wen
   (licenza MIT, vedi suoni/LEGGIMI.md): un file per nota, in
   suoni/<strumento>/<altezza MIDI>.mp3; suoni/strumenti.json dice quali
   note ci sono. Una nota che manca si ottiene dalla più vicina,
   alzandola o abbassandola.

   L'orologio di tutto il gioco è quello dell'audio (AudioContext):
   la musica e le note che scendono non si sfasano mai, e quando la
   scheda va in secondo piano l'audio si ferma e con lui il gioco.

     GiochiSATSuono.prepara()                       crea l'audio (va chiamato toccando un pulsante)
     GiochiSATSuono.carica(strumento, altezze)      → Promise
     GiochiSATSuono.suona(strumento, altezze, quando, durata, volume) → { ferma(quando) }
     GiochiSATSuono.programma(eventi, strumento, inizio, volume) → { ferma() }
     GiochiSATSuono.ora()                           tempo dell'audio come lo si sente (s)
     GiochiSATSuono.momento(evento)                 tempo dell'audio di un tocco o di un tasto
     GiochiSATSuono.adesso()                        tempo dell'audio per far partire un suono subito
     GiochiSATSuono.pausa() / .riprendi() / .ferma()

   INDICE
     1. Impostazioni
     2. Audio e orologio
     3. Caricamento delle note
     4. Suonare una nota
     5. Sequenze programmate (accompagnamento)
     6. Pausa e fine
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI
     ================================================================= */
  const CARTELLA = "ritmo-spettrale/suoni/";
  const ANTICIPO_PROGRAMMA = 0.25;       // secondi: si programmano le note che arrivano entro questo tempo
  const OGNI = 40;                       // millisecondi tra un controllo e l'altro del programma

  /* quanto dura lo spegnimento della nota (secondi): pianoforte, archi
     pizzicati e violino spiccato si spengono dolcemente, gli altri si
     fermano prima */
  const RILASCIO = { pianoforte: 0.35, pizzicato: 0.3, spiccato: 0.2, organo: 0.08 };
  const RILASCIO_NORMALE = 0.14;

  /* volume generale e limitatore: interviene solo sui picchi più forti
     (per esempio un accordo che cade insieme a una nota della melodia),
     senza alzare e abbassare il resto della musica */
  /* note brevi: alcuni strumenti hanno un'altra registrazione per le note
     corte, che suona meglio di una nota lunga interrotta: il violino usa
     l'arcata breve (spiccato) per le note sotto NOTA_BREVE secondi */
  const PER_LE_BREVI = { violino: "spiccato" };
  const NOTA_BREVE = 0.3;

  const VOLUME_GENERALE = 0.8;      // le note acute del pianoforte restano sotto la soglia del limitatore
  const LIMITATORE = { threshold: -3, knee: 0, ratio: 20, attack: 0.002, release: 0.12 };


  /* =================================================================
     2. AUDIO E OROLOGIO
     ================================================================= */
  let contesto = null;                   // AudioContext
  let uscita = null;                     // volume generale
  const attivi = new Set();              // suoni in corso (per fermarli tutti)
  const programmi = new Set();           // sequenze programmate in corso

  /* crea l'audio: i browser lo permettono solo dopo un tocco o un clic */
  function prepara() {
    if (!contesto) {
      contesto = new (window.AudioContext || window.webkitAudioContext)();
      const limitatore = contesto.createDynamicsCompressor();
      for (const [nome, valore] of Object.entries(LIMITATORE)) limitatore[nome].value = valore;
      uscita = contesto.createGain();
      uscita.gain.value = VOLUME_GENERALE;
      uscita.connect(limitatore).connect(contesto.destination);
    }
    return contesto.resume();
  }

  /* ritardo tra quando un suono parte e quando arriva alle orecchie */
  const latenza = () => (contesto && (contesto.outputLatency || contesto.baseLatency)) || 0;

  /* tempo del brano "come lo si sente": lo usano le note che scendono e il giudizio */
  const ora = () => (contesto ? contesto.currentTime - latenza() : 0);

  /* tempo (sentito) in cui è avvenuto un tocco o un tasto: il gestore
     dell'evento può partire qualche millisecondo dopo */
  const momento = (evento) => ora() - Math.max(0, (performance.now() - evento.timeStamp) / 1000);

  const adesso = () => (contesto ? contesto.currentTime : 0);


  /* =================================================================
     3. CARICAMENTO DELLE NOTE
     ================================================================= */
  const campioni = new Map();            // "strumento/altezza" → AudioBuffer
  let disponibili = null;                // { strumento: [altezze] } da strumenti.json

  async function elencoDisponibili() {
    if (!disponibili) {
      const risposta = await fetch(GiochiSAT.url(CARTELLA + "strumenti.json"));
      if (!risposta.ok) throw new Error("strumenti.json: HTTP " + risposta.status);
      disponibili = await risposta.json();
    }
    return disponibili;
  }

  /* la nota registrata più vicina a quella richiesta */
  function piuVicina(strumento, altezza) {
    const elenco = (disponibili && disponibili[strumento]) || [];
    let migliore = null;
    for (const a of elenco) if (migliore === null || Math.abs(a - altezza) < Math.abs(migliore - altezza)) migliore = a;
    return migliore;
  }

  async function caricaUna(strumento, altezza) {
    const chiave = `${strumento}/${altezza}`;
    if (campioni.has(chiave)) return;
    const risposta = await fetch(GiochiSAT.url(`${CARTELLA}${strumento}/${altezza}.mp3`));
    if (!risposta.ok) throw new Error(`${chiave}.mp3: HTTP ${risposta.status}`);
    campioni.set(chiave, await contesto.decodeAudioData(await risposta.arrayBuffer()));
  }

  /* carica le note che servono (o le più vicine) di uno strumento */
  async function carica(strumento, altezze) {
    await elencoDisponibili();
    const daCaricare = new Set();
    for (const a of altezze) {
      const vicina = piuVicina(strumento, a);
      if (vicina !== null) daCaricare.add(vicina);
    }
    if (!daCaricare.size) throw new Error("strumento senza note: " + strumento);
    await Promise.all([...daCaricare].map((a) => caricaUna(strumento, a)));
    if (PER_LE_BREVI[strumento]) await carica(PER_LE_BREVI[strumento], altezze);   // anche le note brevi
  }


  /* =================================================================
     4. SUONARE UNA NOTA (o un accordo)
     quando: tempo dell'audio (adesso() = subito); durata in secondi.
     In un accordo ogni nota è più piano, così l'accordo intero non
     copre la melodia.
     Restituisce { ferma(quando) } per spegnere la nota prima della fine
     (una nota lunga lasciata presto).
     ================================================================= */
  function suona(strumento, altezze, quando, durata, volume = 1) {
    if (durata < NOTA_BREVE && PER_LE_BREVI[strumento]) strumento = PER_LE_BREVI[strumento];
    const rilascio = RILASCIO[strumento] ?? RILASCIO_NORMALE;
    const volumeNota = volume / Math.sqrt(altezze.length);
    const voci = [];                                        // { sorgente, inviluppo, fine } per ogni nota
    const suono = {
      ferma(adesso) {
        for (const { sorgente, inviluppo, fine } of voci) {
          if (adesso >= fine) continue;                     // si sta già spegnendo da sola
          inviluppo.gain.cancelScheduledValues(adesso);
          inviluppo.gain.setValueAtTime(volumeNota, adesso);
          inviluppo.gain.linearRampToValueAtTime(0.0001, adesso + rilascio);
          try { sorgente.stop(adesso + rilascio + 0.05); } catch (_) { /* già fermo */ }
        }
      }
    };
    if (!contesto) return suono;
    for (const altezza of altezze) {
      const vicina = piuVicina(strumento, altezza);
      const campione = campioni.get(`${strumento}/${vicina}`);
      if (!campione) continue;

      const sorgente = contesto.createBufferSource();
      sorgente.buffer = campione;
      sorgente.playbackRate.value = 2 ** ((altezza - vicina) / 12);   // nota mancante: dalla più vicina

      const inviluppo = contesto.createGain();
      const fine = quando + Math.min(durata, campione.duration);
      inviluppo.gain.setValueAtTime(volumeNota, quando);
      inviluppo.gain.setValueAtTime(volumeNota, fine);
      inviluppo.gain.linearRampToValueAtTime(0.0001, fine + rilascio);

      sorgente.connect(inviluppo).connect(uscita);
      sorgente.start(quando);
      sorgente.stop(fine + rilascio + 0.05);
      attivi.add(sorgente);
      sorgente.onended = () => attivi.delete(sorgente);
      voci.push({ sorgente, inviluppo, fine });
    }
    return suono;
  }


  /* =================================================================
     5. SEQUENZE PROGRAMMATE (accompagnamento e note automatiche)
     eventi: [{ t, durata, altezze }] con t dall'inizio del brano;
     inizio: tempo dell'audio in cui il brano comincia.
     ================================================================= */
  function programma(eventi, strumento, inizio, volume) {
    const ordinati = [...eventi].sort((a, b) => a.t - b.t);
    let prossimo = 0;
    const differenza = latenza();          // inizio è in tempo "sentito": l'audio parte prima della latenza

    function controlla() {
      const limite = contesto.currentTime + ANTICIPO_PROGRAMMA;
      while (prossimo < ordinati.length && inizio - differenza + ordinati[prossimo].t < limite) {
        const e = ordinati[prossimo];
        suona(strumento, e.altezze, Math.max(contesto.currentTime, inizio - differenza + e.t), e.durata, volume);
        prossimo += 1;
      }
    }

    controlla();
    const intervallo = setInterval(controlla, OGNI);
    const sequenza = {
      ferma() {
        clearInterval(intervallo);
        programmi.delete(sequenza);
      }
    };
    programmi.add(sequenza);
    return sequenza;
  }


  /* =================================================================
     6. PAUSA E FINE
     ================================================================= */
  const pausa = () => contesto && contesto.suspend();
  const riprendi = () => contesto && contesto.resume();

  /* ferma tutto: programmi e suoni in corso, con uno spegnimento breve */
  function ferma() {
    for (const p of [...programmi]) p.ferma();
    if (!contesto) return;
    const t = contesto.currentTime;
    for (const s of attivi) {
      try { s.stop(t + 0.15); } catch (_) { /* già fermo */ }
    }
  }

  window.GiochiSATSuono = { prepara, carica, suona, programma, ora, momento, adesso, pausa, riprendi, ferma };
})();
