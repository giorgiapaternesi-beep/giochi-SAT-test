/* =====================================================================
   GIOCHISAT – CONFIGURAZIONE COMUNE
   Unico file da modificare per: database, elenco dei giochi, regole
   della modalità Sfida (punti e attestato compresi), Quizzone Live,
   immagini di Memory e Puzzle, Terra della home.
   Ogni pagina lo carica per primo; lo legge come GIOCHISAT_CONFIG.

   INDICE
     1. Database (Supabase)
     2. Catalogo dei giochi
     3. Difficoltà di ogni gioco
     4. Modalità Sfida
     5. Punti della Sfida
     6. Attestato della Sfida
     7. Quizzone Live (eventi)
     8. Memory e Puzzle: immagini
     9. Terra della home
   ===================================================================== */
window.GIOCHISAT_CONFIG = Object.freeze({

  /* --- 1. Database (Supabase) ----------------------------------------
     La chiave "publishable" è pensata per pagine pubbliche: la sicurezza
     dei dati dipende dalle regole (RLS) e dalle funzioni in Supabase. */
  supabaseUrl: "https://tbjbtghzzqfximtjhutk.supabase.co",
  supabaseKey: "sb_publishable_uzkoqY4PTm6VSd1fugUuPQ_VHb-wEVS",

  /* --- 2. Catalogo dei giochi ----------------------------------------
     Un gioco nuovo si aggiunge qui (vedi README → "Aggiungere un gioco").
     id:          nome della cartella del gioco e del gioco nel database
     nome, descrizione: testi delle pagine di Esercitazione
     tipo: "single" = un giocatore (entra nella Sfida e in Esercitazione)
           "multi"  = più giocatori (solo in Esercitazione)
     colore:      usato per pallini, bordi e pulsanti del gioco
     percorso:    cartella del gioco, con la barra finale
     icona:       disegno dell'icona negli elenchi: il contenuto di un SVG
                  24x24 fatto di linee (stroke), senza il tag <svg> */
  giochi: [
    { id: "memory",             nome: "Memory Match",        tipo: "single", colore: "#4F7DFF", percorso: "memory/",
      descrizione: "Trova le coppie di immagini prima che finisca il tempo.",
      icona: '<rect x="3" y="6" width="11" height="14" rx="2"/><rect x="10" y="3" width="11" height="14" rx="2"/>' },
    { id: "missione-satellite", nome: "Missione satellite",  tipo: "single", colore: "#FF5C8A", percorso: "missione-satellite/",
      descrizione: "Leggi i dati del satellite e scopri quale problema nascondono.",
      icona: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M12 12l6-6"/>' },
    { id: "quiz-terra",         nome: "Quizzone",            tipo: "single", colore: "#2ED3A0", percorso: "quiz-terra/",
      descrizione: "Cinque domande a sorpresa su satelliti e ambiente.",
      icona: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1 1-1.1 1.8"/><path d="M12 17h.01"/>' },
    { id: "sensore-adatto",     nome: "Il sensore giusto",   tipo: "single", colore: "#FFB238", percorso: "sensore-adatto/",
      descrizione: "Incendi, alluvioni, frane: scegli il sensore adatto e puntalo.",
      icona: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/>' },
    { id: "puzzle-satelliti",   nome: "Puzzle della Terra",  tipo: "single", colore: "#FF6B4A", percorso: "puzzle-satelliti/",
      descrizione: "Ricomponi l'immagine della Terra vista dai satelliti.",
      icona: '<path d="M5 8h3a2 2 0 1 1 4 0h3v3a2 2 0 1 1 0 4v3h-3a2 2 0 1 0-4 0H5v-3a2 2 0 1 0 0-4z"/>' },
    { id: "sat-doku",           nome: "SAT-Doku",            tipo: "single", colore: "#29C7D9", percorso: "sat-doku/",
      descrizione: "Un satellite per riga, colonna e area: mai vicini, nemmeno in diagonale.",
      icona: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>' },
    { id: "parole-in-orbita",   nome: "Parole in orbita",    tipo: "single", colore: "#C77DFF", percorso: "parole-in-orbita/",
      descrizione: "Collega le lettere e trova le parole dell'ambiente.",
      icona: '<path d="M5 19 12 5l7 14M8 14h8"/>' },
    { id: "prato-stellato",     nome: "Prato stellato",      tipo: "single", colore: "#9BE15D", percorso: "prato-stellato/",
      descrizione: "Non tutto quello che luccica è una stella.",
      icona: '<path d="M12 3c.7 4.6 3.9 7.8 8.5 8.5-4.6.7-7.8 3.9-8.5 8.5-.7-4.6-3.9-7.8-8.5-8.5C8.1 10.8 11.3 7.6 12 3z"/>' },
    { id: "ritmo-spettrale",    nome: "Ritmo spettrale",     tipo: "single", colore: "#E879F9", percorso: "ritmo-spettrale/",
      descrizione: "Suona la musica classica premendo le bande del sensore a tempo.",
      icona: '<rect x="3.5" y="3.5" width="4" height="4" rx="1"/><rect x="10" y="8" width="4" height="4" rx="1"/><rect x="16.5" y="12.5" width="4" height="4" rx="1"/><path d="M3 20.5h18"/>' },

    { id: "quizzone",           nome: "Quizzone Live",       tipo: "multi",  colore: "#9B7BFF", percorso: "quizzone/",
      descrizione: "Tutti insieme durante gli eventi: cinque domande e risultati in diretta.",
      icona: '<circle cx="12" cy="12" r="2"/><path d="M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>' },
    { id: "duello-orbitale",    nome: "Duello orbitale",     tipo: "multi",  colore: "#FF8A3D", percorso: "duello-orbitale/",
      descrizione: "In due sullo stesso schermo: chi inquadra prima l'evento?",
      icona: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M3 19c.8-3 2.6-5 5-5s4.2 2 5 5M11 19c.8-3 2.6-5 5-5s4.2 2 5 5"/>' },
    { id: "sensore-sfida",      nome: "Sfida del sensore",   tipo: "multi",  colore: "#FFC93C", percorso: "sensore-sfida/",
      descrizione: "Sfida online un'altra persona su sei problemi ambientali.",
      icona: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>' }
  ],

  /* --- 3. Difficoltà di ogni gioco -----------------------------------
     Ogni gioco singleplayer ha tre difficoltà. In Esercitazione si sceglie
     in una finestra prima di aprire il gioco; nella Sfida si sceglie una
     volta sola all'inizio e vale per tutti i giochi. Durante la partita
     non si cambia. Qui sotto cosa cambia per ogni gioco. */
  difficolta: {
    facile:    { nome: "Facile" },
    media:     { nome: "Media" },
    difficile: { nome: "Difficile" }
  },
  livelli: {
    "memory": {                       // coppie da trovare e secondi a disposizione
      facile:    { coppie: 6, secondi: 90, descrizione: "6 coppie, 90 secondi" },
      media:     { coppie: 8, secondi: 60, descrizione: "8 coppie, 60 secondi" },
      difficile: { coppie: 8, secondi: 30, descrizione: "8 coppie, 30 secondi" }
    },
    "missione-satellite": {           // risposte tra cui scegliere; secondi per anomalia (0 = senza tempo)
      facile:    { opzioni: 2, secondi: 0,  descrizione: "2 risposte possibili, senza tempo" },
      media:     { opzioni: 3, secondi: 0,  descrizione: "3 risposte possibili, senza tempo" },
      difficile: { opzioni: 3, secondi: 20, descrizione: "3 risposte, 20 secondi per anomalia" }
    },
    "quiz-terra": {                   // Quizzone: domande pescate per difficoltà (file assets/quiz/domande.txt); secondi per domanda (0 = senza tempo)
      facile:    { domande: { facile: 3, normale: 2 },               secondi: 0,  descrizione: "3 domande facili e 2 normali, senza tempo" },
      media:     { domande: { facile: 1, normale: 3, difficile: 1 }, secondi: 30, descrizione: "1 facile, 3 normali e 1 difficile, 30 secondi a domanda" },
      difficile: { domande: { normale: 2, difficile: 3 },            secondi: 15, descrizione: "2 domande normali e 3 difficili, 15 secondi a domanda" }
    },
    "sensore-adatto": {               // precisione richiesta per centrare il problema; aiuto = il bersaglio si illumina
      facile:    { tolleranza: 44, aiuto: true,  descrizione: "Mira facile, con aiuto" },
      media:     { tolleranza: 30, aiuto: true,  descrizione: "Mira normale, con aiuto" },
      difficile: { tolleranza: 18, aiuto: false, descrizione: "Mira precisa, senza aiuto" }
    },
    "puzzle-satelliti": {             // pezzi del puzzle: colonne x righe
      facile:    { colonne: 4, righe: 3, descrizione: "12 pezzi" },
      media:     { colonne: 5, righe: 4, descrizione: "20 pezzi" },
      difficile: { colonne: 6, righe: 5, descrizione: "30 pezzi" }
    },
    "sat-doku": {                     // griglia "base" 4x4 o "advanced" 5x5
      facile:    { griglia: "base",     suggerimenti: true,  descrizione: "Griglia 4×4, suggerimenti attivi" },
      media:     { griglia: "advanced", suggerimenti: true,  descrizione: "Griglia 5×5, suggerimenti attivi" },
      difficile: { griglia: "advanced", suggerimenti: false, descrizione: "Griglia 5×5, senza suggerimenti" }
    },
    "parole-in-orbita": {             // griglia "base" 4x4 o "advanced" 5x5 e secondi
      facile:    { griglia: "base",     secondi: 120, descrizione: "Griglia 4×4, 120 secondi" },
      media:     { griglia: "base",     secondi: 90,  descrizione: "Griglia 4×4, 90 secondi" },
      difficile: { griglia: "advanced", secondi: 120, descrizione: "Griglia 5×5, 120 secondi" }
    },
    "prato-stellato": {               // campo colonne × righe e satelliti nascosti (sul telefono in verticale il campo si gira)
      facile:    { colonne: 8,  righe: 8,  satelliti: 10, descrizione: "Campo 8×8, 10 satelliti" },
      media:     { colonne: 12, righe: 9,  satelliti: 18, descrizione: "Campo 12×9, 18 satelliti" },
      difficile: { colonne: 16, righe: 10, satelliti: 30, descrizione: "Campo 16×10, 30 satelliti" }
    },
    "ritmo-spettrale": {              // bande del sensore (pulsanti) e parte di note mancate oltre cui si perde
      facile:    { bande: 1, mancateMassime: 0.7, descrizione: "Sensore termico: 1 banda. Perdi oltre il 70% di note mancate" },
      media:     { bande: 3, mancateMassime: 0.5, descrizione: "Sensore multispettrale: 3 bande. Perdi oltre il 50% di note mancate" },
      difficile: { bande: 6, mancateMassime: 0.3, descrizione: "Sensore iperspettrale: 6 bande. Perdi oltre il 30% di note mancate" }
    }
  },
  difficoltaPredefinita: "media",

  /* --- 4. Modalità Sfida ---------------------------------------------
     giochi: quanti giochi "single" vengono estratti a caso.
     minuti: tempo totale per completarli tutti.
     VALORI DA PLAY TESTING: tutti i giochi e tempo abbondante.
     Abbassarli quando si saranno misurati i tempi reali. */
  sfida: {
    /* ★ Punti minimi a fine sfida per costruire il satellite e ricevere
       l'attestato. 0 = sempre, con qualunque punteggio (valore per le prove).
       Una sfida abbandonata non dà mai l'attestato. */
    puntiMinimiAttestato: 0,
    difficolta: {
      facile:    { nome: "Facile",    giochi: 9, minuti: 60, descrizione: "Pochi pezzi e coppie, domande facili, tempi larghi e nessun conto alla rovescia nei quiz." },
      media:     { nome: "Media",     giochi: 9, minuti: 60, descrizione: "Griglie più grandi, domande un po' più impegnative e un po' di tempo nei quiz." },
      difficile: { nome: "Difficile", giochi: 9, minuti: 60, descrizione: "Tanti pezzi, domande difficili, tempi stretti e nessun aiuto." }
    }
  },

  /* --- 5. Punti della Sfida -------------------------------------------
     Ogni gioco completato vale "valore" punti (saltato, perso o lasciato a metà vale 0):
       - nei giochi a risposte (Quizzone, Missione satellite, Il sensore
         giusto) si prende la parte delle risposte giuste al primo colpo
         (4 giuste su 5 = 4/5 del valore);
       - in Parole in orbita la parte delle parole trovate, con tutti i
         punti da "obiettivo" parole in su;
       - in Ritmo spettrale la parte delle note prese, moltiplicata per la
         difficoltà del brano scelto ("brani": facile, medio, difficile).
     Se la sfida è completata in tempo, ogni minuto avanzato vale
     "minutoAvanzato" punti. Alla fine tutto si moltiplica per la difficoltà. */
  punti: {
    giochi: {
      "quiz-terra":         { valore: 150 },
      "missione-satellite": { valore: 120 },
      "sensore-adatto":     { valore: 120 },
      "parole-in-orbita":   { valore: 100, obiettivo: 6 },
      "sat-doku":           { valore: 100 },
      "memory":             { valore: 80 },
      "puzzle-satelliti":   { valore: 60 },
      "prato-stellato":     { valore: 60 },
      "ritmo-spettrale":    { valore: 100, brani: { facile: 0.7, medio: 1, difficile: 1.3 } }
    },
    minutoAvanzato: 5,
    difficolta: { facile: 1, media: 1.5, difficile: 2 }
  },

  /* --- 6. Attestato della Sfida (formato storie di Instagram, 1080x1920)
     metallo: colore di cornice, stelle e scritte per ogni difficoltà.
     nomeSatellite: {nome} diventa il soprannome. */
  attestato: {
    intestazione: "Giochi SAT - ArpaLazio",
    hashtag: "#giochiSAT #ArpaLazio",
    nomeSatellite: "Satellite – {nome}",
    metallo: { facile: "bronzo", media: "argento", difficile: "oro" }
  },

  /* --- 7. Quizzone Live (eventi) --------------------------------------
     Codice della partita nel database (uguale per giocatori, regia e
     monitor) e indirizzo della pagina dei giocatori, mostrato dal monitor
     nel QR code. */
  quizzoneLive: {
    sessione: "ARPA2026",
    indirizzoGiocatori: "https://arpalaziosat.github.io/giochiSAT/quizzone/"
  },

  /* --- 8. Memory e Puzzle: immagini -----------------------------------
     Memory: immagine del retro delle carte (segnaposto da sostituire). */
  memory: { retro: "assets/memory/retro.svg" },

  /* Puzzle: immagini tra cui viene scelta quella da ricomporre.
     file: null = il disegno originale del gioco. Le altre vanno in
     assets/puzzle/ e vengono ritagliate in formato 5:4 (es. 1000x800). */
  puzzle: {
    immagini: [
      { file: null,                           titolo: "la Terra vista dai satelliti Sentinel-2" },
      { file: "assets/puzzle/costa.svg",      titolo: "un satellite che osserva la costa" },
      { file: "assets/puzzle/terra-notte.svg", titolo: "la Terra di notte vista dall'orbita" }
    ]
  },

  /* --- 9. Terra della home ---------------------------------------------
     Il render di Blender già zoomato e inclinato, con la trasparenza e il
     satellite (vedi assets/terra/LEGGIMI.md): subito un'immagine ferma, poi
     il video. Misure in pixel del render.
       sorgenti         i file in due grandezze: si usa la più piccola che basta
                        per lo schermo. "immagine" è il primo fotogramma;
                        "video": MP4 (tutti, iPhone compreso) e WebM (browser
                        senza MP4)
       fotogramma       grandezza del render [larghezza, altezza]
       ritaglio         parte del render tenuta nei file [x, y, larghezza, altezza]
       pianeta          centro [x, y] e raggio della superficie (senza nuvole)
       nuvole           fin dove arrivano le nuvole, dal centro: l'alone azzurro
                        arriva poco oltre
       cimaVisibile     y del punto più alto in cui si vede qualcosa (nuvole o
                        satellite): resta sotto i giochi della home
       larghezzaMinima  il render è largo quanto lo schermo ma almeno tanti pixel:
                        sui telefoni i lati escono dallo schermo
       altezzaMinima    se la parte più alta salirebbe sopra i giochi (schermi bassi)
       altezzaMassima   il render diventa più piccolo, ma resta alto fra queste due
                        parti dell'altezza dello schermo (0.42 = 42%) */
  terraVideo: {
    sorgenti: [
      { larghezza: 1488, immagine: "assets/terra/terra.webp",
        video: ["assets/terra/terra.mp4", "assets/terra/terra.webm"] },
      { larghezza: 2976, immagine: "assets/terra/terra-grande.webp",
        video: ["assets/terra/terra-grande.mp4", "assets/terra/terra-grande.webm"] }
    ],
    fotogramma: [3240, 1080],
    ritaglio: [144, 120, 2976, 960],
    pianeta: { centro: [1633, 1847], raggio: 1577 },
    nuvole: 1675,
    cimaVisibile: 152,
    larghezzaMinima: 680,
    altezzaMinima: 0.30,
    altezzaMassima: 0.42
  }
});
