/* =====================================================================
   RITMO SPETTRALE – LETTURA DEI BRANI
   Ogni brano è un file di testo in brani/ (il formato è spiegato in
   brani/LEGGIMI.md). Questo modulo:
     - legge il file e controlla ogni battuta (gli errori di trascrizione
       si vedono subito, con il numero della battuta);
     - divide le note della melodia tra le corsie (1, 3 o 6 bande):
       le note gravi a sinistra (rosso), le acute a destra (viola);
     - lascia suonare da sole le note troppo vicine per essere premute;
     - segna le note lunghe, da tenere premute.

     GiochiSATBrani.leggi(testo)            → brano
     GiochiSATBrani.carica(nomeFile)        → Promise(brano)
     GiochiSATBrani.note(brano, corsie)     → { daSuonare, automatiche }
   Tempi in secondi dall'inizio del brano; altezze come numeri MIDI
   (60 = do centrale, do4).

   INDICE
     1. Impostazioni
     2. Note e durate
     3. Frasi ripetute (@nome)
     4. Lettura di una voce
     5. Lettura del file
     6. Note da suonare per corsia
     7. Caricamento
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. IMPOSTAZIONI
     ================================================================= */
  const CARTELLA = "ritmo-spettrale/brani/";

  /* distanza minima tra due note da premere (secondi): sotto questi
     valori la nota suona da sola, così il brano resta suonabile */
  const STESSA_CORSIA = 0.17;          // stessa corsia: lo stesso dito
  const QUALSIASI = 0.09;              // corsie diverse (tranne gli accordi)
  const MAX_ACCORDO = 2;               // note insieme da premere: una per mano

  /* note lunghe: una nota da premere che dura almeno NOTA_LUNGA secondi
     si tiene premuta. Si può lasciare STACCO secondi prima della sua
     fine, così resta il tempo di ripremere la corsia per la nota dopo. */
  const NOTA_LUNGA = 0.7;
  const STACCO = 0.25;

  const NOTE = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 };


  /* =================================================================
     2. NOTE E DURATE
     Nota: nome italiano, # o b, ottava (do4 = do centrale = MIDI 60).
     Durata: 1 2 4 8 16 32 64 (semibreve … semibiscroma), "." o ".." per
     i punti, "t" per le terzine; più durate legate con "_" (es. 4_16).
     Una nota che finisce con "~" continua nella nota uguale che segue,
     anche oltre la stanghetta (legatura: si suona una volta sola).
     Durate in semiminime (1 = un quarto).
     ================================================================= */
  function altezza(testo) {
    const m = /^(do|re|mi|fa|sol|la|si)(#|b)?(-?\d)$/.exec(testo);
    if (!m) return null;
    const alterazione = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0;
    return (Number(m[3]) + 1) * 12 + NOTE[m[1]] + alterazione;
  }

  function durata(testo) {
    let totale = 0;
    for (const parte of testo.split("_")) {
      const m = /^(1|2|4|8|16|32|64)(\.{0,2})(t?)$/.exec(parte);
      if (!m) return null;
      let d = 4 / Number(m[1]);
      if (m[2].length >= 1) d += d / 2;
      if (m[2].length === 2) d += d / 4;
      if (m[3]) d *= 2 / 3;
      totale += d;
    }
    return totale;
  }


  /* =================================================================
     3. FRASI RIPETUTE
     "@tema = …" su una riga definisce una frase; "@tema" la usa,
     "@tema^12" la usa un'ottava sopra (^-5: cinque semitoni sotto).
     ================================================================= */
  function espandi(testo, frasi, errori, profondita = 0) {
    if (profondita > 20) {
      errori.push("frasi che si richiamano all'infinito");
      return "";
    }
    return testo.replace(/@([\w-]+)(?:\^(-?\d+))?/g, (intero, nome, salto) => {
      if (!(nome in frasi)) {
        errori.push(`frase @${nome} non definita`);
        return "";
      }
      const dentro = espandi(frasi[nome], frasi, errori, profondita + 1);
      return salto ? trasponi(dentro, Number(salto)) : dentro;
    });
  }

  /* sposta di "salto" semitoni ogni nota del testo (scrivendola in numeri MIDI tra parentesi) */
  function trasponi(testo, salto) {
    return testo.replace(/(?:(do|re|mi|fa|sol|la|si)(#|b)?(-?\d)|\[(\d+)\])/g, (nota) => {
      const midi = nota.startsWith("[") ? Number(nota.slice(1, -1)) : altezza(nota);
      return `[${midi + salto}]`;
    });
  }


  /* =================================================================
     4. LETTURA DI UNA VOCE (melodia o accompagnamento)
     → { eventi: [{ inizio, durata, altezze }], battute, errori }
     inizio e durata in semiminime. "|" chiude una battuta: tranne la
     prima (l'anacrusi) e l'ultima, che possono essere più corte, ogni
     battuta deve durare quanto la misura.
     ================================================================= */
  function leggiVoce(testo, lunghezzaBattuta, nomeVoce) {
    const eventi = [];
    const errori = [];
    let tempo = 0;
    let ultimaDurata = 1;
    let inizioBattuta = 0;
    let battuta = 1;
    let legata = null;                                      // evento che continua nella nota uguale che segue (~)

    const lunghezze = [];                                   // durata di ogni battuta, per il controllo finale
    for (const pezzo of testo.split(/\s+/).filter(Boolean)) {
      if (pezzo === "|") {
        lunghezze.push(tempo - inizioBattuta);
        inizioBattuta = tempo;
        battuta += 1;
        continue;
      }
      const lega = pezzo.endsWith("~");
      const [note, valore] = (lega ? pezzo.slice(0, -1) : pezzo).split(":");
      let d = ultimaDurata;
      if (valore !== undefined) {
        d = durata(valore);
        if (d === null) {
          errori.push(`${nomeVoce}, battuta ${battuta}: durata "${valore}" non valida`);
          continue;
        }
      }
      ultimaDurata = d;
      if (note !== "-") {                                   // "-" = pausa
        const altezze = note.split("+").map((n) => n.startsWith("[") ? Number(n.slice(1, -1)) : altezza(n));
        if (altezze.some((a) => a === null || Number.isNaN(a))) {
          errori.push(`${nomeVoce}, battuta ${battuta}: nota "${note}" non valida`);
        } else if (legata && legata.altezze.join() === altezze.join()) {
          legata.durata += d;                               // legatura: la nota continua
          legata = lega ? legata : null;
        } else {
          const evento = { inizio: tempo, durata: d, altezze };
          eventi.push(evento);
          legata = lega ? evento : null;
        }
      } else {
        legata = null;
      }
      tempo += d;
    }
    if (tempo > inizioBattuta) lunghezze.push(tempo - inizioBattuta);   // ultima battuta senza "|"

    /* ogni battuta dura quanto la misura; la prima (anacrusi) e l'ultima possono essere più corte */
    lunghezze.forEach((lunga, i) => {
      const estremo = i === 0 || i === lunghezze.length - 1;
      const sbagliata = estremo ? lunga > lunghezzaBattuta + 1e-6 : Math.abs(lunga - lunghezzaBattuta) > 1e-6;
      if (sbagliata) errori.push(`${nomeVoce}, battuta ${i + 1}: dura ${+lunga.toFixed(3)} quarti invece di ${lunghezzaBattuta}`);
    });
    const levare = lunghezze.length > 1 && lunghezze[0] < lunghezzaBattuta - 1e-9 ? lunghezze[0] : 0;
    return { eventi, lunghezza: tempo, battute: lunghezze.length, levare, errori };
  }


  /* =================================================================
     5. LETTURA DEL FILE
     ================================================================= */
  function leggi(testo) {
    const brano = { titolo: "", autore: "", opera: "", difficolta: "medio", strumento: "pianoforte",
                    accompagnamento: "", tempo: 100, misura: "4/4", errori: [] };
    const frasi = {};
    const voci = { melodia: "", accompagnamento: "" };
    let voce = null;

    for (const grezza of String(testo).replace(/^﻿/, "").split(/\r\n|\r|\n/)) {
      /* commento: "#" a inizio riga o dopo uno spazio, seguito da uno spazio
         (il # delle note, come fa#4, è attaccato alla nota) */
      const riga = grezza.replace(/(^|\s)#(\s.*)?$/, "").trim();
      if (!riga) continue;
      const sezione = /^\[(melodia|accompagnamento)\]$/.exec(riga);
      if (sezione) { voce = sezione[1]; continue; }
      const frase = /^@([\w-]+)\s*=\s*(.*)$/.exec(riga);
      if (frase) { frasi[frase[1]] = frase[2]; continue; }
      const campo = /^([a-zà]+)\s*:\s*(.*)$/.exec(riga);
      if (!voce && campo) { brano[campo[1]] = campo[2].trim(); continue; }
      if (voce) voci[voce] += " " + riga;
      else brano.errori.push(`riga non riconosciuta: "${riga}"`);
    }

    brano.tempo = Number(brano.tempo) || 100;
    const [sopra, sotto] = brano.misura.split("/").map(Number);
    const lunghezzaBattuta = sopra * 4 / sotto;              // in semiminime
    const secondi = 60 / brano.tempo;                        // una semiminima

    const errori = brano.errori;
    const melodia = leggiVoce(espandi(voci.melodia, frasi, errori), lunghezzaBattuta, "melodia");
    const accomp = leggiVoce(espandi(voci.accompagnamento, frasi, errori), lunghezzaBattuta, "accompagnamento");
    errori.push(...melodia.errori, ...accomp.errori);
    if (!melodia.eventi.length) errori.push("la melodia è vuota");
    if (voci.accompagnamento.trim() && Math.abs(melodia.lunghezza - accomp.lunghezza) > 1e-6) {
      errori.push(`melodia e accompagnamento hanno lunghezze diverse (${melodia.battute} e ${accomp.battute} battute)`);
    }

    /* pedale del pianoforte (facoltativo, "pedale: 4." = ogni semiminima
       puntata): ogni nota dell'accompagnamento suona fino al cambio di
       pedale, contato dall'inizio della prima battuta intera */
    if (brano.pedale) {
      const tratto = durata(brano.pedale);
      if (!tratto) errori.push(`pedale: durata non valida "${brano.pedale}"`);
      else {
        for (const e of accomp.eventi) {
          const fine = accomp.levare + (Math.floor((e.inizio - accomp.levare) / tratto + 1e-9) + 1) * tratto;
          e.durata = Math.max(e.durata, fine - e.inizio);
        }
      }
    }

    /* da semiminime a secondi */
    const inSecondi = (e) => ({ t: e.inizio * secondi, durata: e.durata * secondi, altezze: e.altezze });
    brano.melodia = melodia.eventi.map(inSecondi);
    brano.sottofondo = accomp.eventi.map(inSecondi);
    brano.durata = Math.max(melodia.lunghezza, accomp.lunghezza) * secondi;
    return brano;
  }


  /* =================================================================
     6. NOTE DA SUONARE PER CORSIA
     ================================================================= */

  /* Divide le altezze usate dalla melodia in gruppi consecutivi (dal
     grave all'acuto), uno per corsia, con circa lo stesso numero di
     note ciascuno e mai vuoti (se le altezze bastano).
     → funzione altezza → corsia */
  function divisione(melodia, corsie) {
    const conteggio = new Map();
    for (const e of melodia) for (const a of e.altezze) conteggio.set(a, (conteggio.get(a) || 0) + 1);
    const altezze = [...conteggio.keys()].sort((a, b) => a - b);
    const corsiaDiIndice = new Map();

    if (altezze.length <= corsie) {
      /* poche altezze: una per corsia, distribuite su tutta la larghezza */
      altezze.forEach((a, i) => corsiaDiIndice.set(a, Math.round(i * (corsie - 1) / Math.max(1, altezze.length - 1))));
    } else {
      /* inizio di ogni corsia: dove il totale delle note supera k/corsie */
      const totale = melodia.reduce((s, e) => s + e.altezze.length, 0);
      const inizi = [0];
      let cumulato = 0;
      let i = 0;
      for (let k = 1; k < corsie; k++) {
        const obiettivo = totale * k / corsie;
        let b = Math.max(i, inizi[k - 1] + 1);
        for (let j = i; j < b; j++) cumulato += conteggio.get(altezze[j]);
        const massimo = altezze.length - (corsie - k);          // almeno un'altezza per le corsie dopo
        while (b < massimo && cumulato + conteggio.get(altezze[b]) / 2 < obiettivo) {
          cumulato += conteggio.get(altezze[b]);
          b += 1;
        }
        inizi.push(b);
        i = b;
      }
      altezze.forEach((a, j) => corsiaDiIndice.set(a, inizi.filter((x) => j >= x).length - 1));
    }
    return (alt) => corsiaDiIndice.get(alt) ?? 0;
  }

  /* Note da premere e note che suonano da sole.
     Le altezze della melodia si dividono in "corsie" parti con lo
     stesso numero di note ciascuna: le più gravi nella prima corsia
     (rosso), le più acute nell'ultima (viola).
     tenuta: per quanti secondi si tiene premuta la nota (0 = nota breve).
     → { daSuonare: [{ t, durata, tenuta, corsia, altezze }], automatiche: [{ t, durata, altezze }] }
  */
  function note(brano, corsie) {
    const corsiaDi = divisione(brano.melodia, corsie);

    const daSuonare = [];
    const automatiche = [];
    const ultimaPerCorsia = new Array(corsie).fill(-Infinity);
    let ultima = -Infinity;

    for (const evento of brano.melodia) {
      /* note dell'accordo divise per corsia (al massimo una per corsia, al massimo MAX_ACCORDO) */
      const perCorsia = new Map();
      for (const alt of [...evento.altezze].sort((a, b) => b - a)) {
        const c = corsiaDi(alt);
        if (!perCorsia.has(c)) perCorsia.set(c, []);
        perCorsia.get(c).push(alt);
      }
      const gruppi = [...perCorsia.entries()].slice(0, MAX_ACCORDO);
      const avanzate = [...perCorsia.entries()].slice(MAX_ACCORDO).flatMap(([, a]) => a);

      let presa = false;
      for (const [corsia, altezze] of gruppi) {
        const libera = evento.t - ultimaPerCorsia[corsia] >= STESSA_CORSIA &&
                       (evento.t - ultima >= QUALSIASI || evento.t === ultima);
        if (libera) {
          daSuonare.push({ t: evento.t, durata: evento.durata, corsia, altezze });
          ultimaPerCorsia[corsia] = evento.t;
          presa = true;
        } else {
          automatiche.push({ t: evento.t, durata: evento.durata, altezze });
        }
      }
      if (presa) ultima = evento.t;
      if (avanzate.length) automatiche.push({ t: evento.t, durata: evento.durata, altezze: avanzate });
    }
    segnaLunghe(daSuonare, corsie);
    return { daSuonare, automatiche };
  }

  /* Note lunghe: si tengono fino a STACCO secondi prima della fine, o
     prima della nota dopo nella stessa corsia se arriva prima. Se il
     tempo che resta è troppo poco, la nota resta breve. */
  function segnaLunghe(daSuonare, corsie) {
    const dopo = new Array(corsie).fill(Infinity);        // inizio della nota dopo, per corsia
    for (let i = daSuonare.length - 1; i >= 0; i--) {
      const nota = daSuonare[i];
      const spazio = Math.min(nota.durata, dopo[nota.corsia] - nota.t);
      nota.tenuta = nota.durata >= NOTA_LUNGA && spazio >= NOTA_LUNGA ? spazio - STACCO : 0;
      dopo[nota.corsia] = nota.t;
    }
  }


  /* =================================================================
     7. CARICAMENTO
     ================================================================= */
  async function carica(nomeFile) {
    const risposta = await fetch(GiochiSAT.url(CARTELLA + nomeFile), { cache: "no-cache" });
    if (!risposta.ok) throw new Error(`${nomeFile}: HTTP ${risposta.status}`);
    const brano = leggi(await risposta.text());
    brano.file = nomeFile;
    return brano;
  }

  /* elenco dei brani: un nome di file per riga in brani/elenco.txt */
  async function elenco() {
    const risposta = await fetch(GiochiSAT.url(CARTELLA + "elenco.txt"), { cache: "no-cache" });
    if (!risposta.ok) throw new Error(`elenco.txt: HTTP ${risposta.status}`);
    return (await risposta.text()).split(/\r?\n/).map((r) => r.replace(/#.*$/, "").trim()).filter(Boolean);
  }

  window.GiochiSATBrani = { leggi, carica, elenco, note, altezza };
})();
