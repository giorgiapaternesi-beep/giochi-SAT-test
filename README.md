# Giochi SAT – ARPA Lazio

Giochi educativi sull'osservazione satellitare della Terra, realizzati dal
Servizio Attività Produttive e Controlli di ARPA Lazio.

**Sito pubblicato:** https://arpalaziosat.github.io/giochiSAT/
(GitHub Pages: ogni file caricato sul ramo `main` va online in qualche minuto).

## Come si usa il sito

- **Home**: tre scelte, come nello schizzo di progetto.
  - **Modalità sfida**: si sceglie la difficoltà, il sito estrae a caso alcuni
    giochi singleplayer da completare uno dopo l'altro entro un tempo limite.
    Ogni gioco dà **punti** (vedi sotto). Chi arriva alla fine con i punti
    minimi **costruisce il suo satellite** e riceve un **attestato** da
    scaricare o condividere (formato delle storie di Instagram).
  - **Esercitati → Singleplayer**: i giochi della sfida, uno alla volta
    (tra questi il **Quizzone** da giocare da soli, che ha preso il posto di
    Osserva la Terra).
  - **Esercitati → Multiplayer**: Quizzone Live, Duello orbitale, Sfida del sensore.
- **Soprannome**: nessuna registrazione. Si chiede solo quando serve: all'inizio
  della sfida, nei giochi multiplayer e a fine Memory a chi vuole entrare in
  classifica. **I giochi singleplayer in Esercitazione non lo chiedono mai prima
  di giocare** (e non mostrano il pulsante del soprannome). Una volta scelto
  resta valido passando da un gioco all'altro. **Ricaricando la pagina viene dimenticato**:
  utile sui monitor degli eventi, dove giocano persone diverse.
  Sono accettati solo lettere, numeri, spazi, punto, trattino e underscore
  (niente email o numeri di telefono).
- **Difficoltà**: ogni gioco singleplayer ha tre difficoltà (Facile, Media,
  Difficile) e si sceglie **solo prima di iniziare**:
  - in Esercitazione, toccando un gioco nell'elenco si apre la finestra di
    scelta; durante la partita la difficoltà si vede sotto la barra ma non si
    cambia. Un gioco aperto da un link diretto (per esempio un QR code) passa
    prima dall'elenco con la finestra già aperta;
  - nella Sfida si sceglie una volta all'inizio e vale per tutti i giochi.
- **Sfida veloce**: finito un gioco compare subito *Prossimo gioco*; i
  pulsanti come *Gioca ancora* o *Menu* dei singoli giochi durante la sfida
  sono nascosti.
- Ogni pagina ha in alto il pulsante **Home**.

## Struttura

```
giochiSAT/
├── index.html                 Home (home.css · home.js)
├── 404.html                   Pagina per gli indirizzi sbagliati (tutto al suo interno)
├── sfida/                     Modalità sfida: soprannome e difficoltà (stile.css · sfida.js)
│   ├── risultato/             Com'è andata, con i punti gioco per gioco (stile.css · risultato.js)
│   └── ricompensa/            Il tuo satellite e l'attestato:
│                              stile.css · ricompensa.js (i due passi della pagina)
│                              satellite.js (pezzi e disegno) · costruttore.js (scelte)
│                              selettore-colore.js (colore esatto, HSV)
│                              attestato.js (immagine PNG)
├── esercitazione/             Tutti i giochi, singleplayer e multiplayer (voce "Esercitati" della home)
│   │                          stile.css · elenco.js comuni alle tre pagine
│   ├── singleplayer/          Elenco dei giochi singleplayer
│   └── multiplayer/           Elenco dei giochi multiplayer
│
├── memory/  missione-satellite/  quiz-terra/  sensore-adatto/
├── puzzle-satelliti/  sat-doku/  parole-in-orbita/  prato-stellato/
├── ritmo-spettrale/                                     ← singleplayer
│   ognuno con: index.html (le schermate) · stile.css (l'aspetto) ·
│   gioco.js (il funzionamento).
│   prato-stellato/ ha anche campo.js (le regole); missione-satellite/ ha
│   immagini/ (i "dati dal satellite" delle anomalie); ritmo-spettrale/ ha
│   brani.js e brani/ (i brani), suono.js e suoni/ (le note degli strumenti)
│   (quiz-terra/ è il Quizzone da soli: la cartella ha tenuto il vecchio
│    nome per non rompere link, QR e statistiche; quiz-terra/controllo/ è
│    la pagina che controlla il file delle domande)
├── quizzone/  duello-orbitale/  sensore-sfida/          ← multiplayer
│   anche loro con index.html · stile.css · gioco.js
│
├── quizzone-monitor/          Schermo pubblico del Quizzone, con QR code (stile.css · monitor.js)
├── quizzone-regia/            Regia del Quizzone, con password (stile.css · regia.js)
├── statistiche/               Statistiche di utilizzo, con password (stile.css · statistiche.js)
├── classifica-memory/         Classifica del Memory per i monitor (stile.css · classifica.js)
├── _modello-gioco/            ★ Modello da copiare per un gioco nuovo (non pubblicato sul sito)
│
├── assets/
│   ├── config.js              ★ Configurazione: database, giochi, regole della sfida, Quizzone Live
│   ├── css/giochisat.css      Stile comune (colori, cielo, barra, pulsanti)
│   ├── js/giochisat.js        Script comune (cielo stellato, soprannome, sfida, punti)
│   ├── js/terra-video.js      Terra della home (immagine ferma, poi video)
│   ├── js/domande.js          Lettura delle domande (usato dal Quizzone e dal controllo)
│   ├── fonts/                 Font Poppins ospitato sul sito + licenza
│   ├── terra/                 Terra della home: immagine ferma e video trasparente (due grandezze)
│   ├── quiz/domande.txt       ★ Domande del Quizzone da soli (si modificano qui)
│   ├── memory/retro.svg       Retro delle carte del Memory (segnaposto da sostituire)
│   ├── puzzle/                Immagini extra del Puzzle della Terra
│   ├── satellite/             ★ Pezzi del satellite da costruire (catalogo.js + pezzi/*.svg)
│   ├── game-stats.js          Conteggio anonimo delle partite
│   └── parole-italiane-giochisat.js   Vocabolario di "Parole in orbita"
├── immagini/                  Carte del Memory
└── docs/                      Istruzioni storiche degli aggiornamenti
```

**Come è scritto il codice.** Ogni pagina tiene separate le tre parti:
`index.html` contiene solo la struttura, il file `.css` l'aspetto e il file
`.js` il funzionamento. Ogni file si apre con un commento che dice a cosa
serve e un **indice** delle sezioni, numerate nello stesso ordine nel resto
del file; nomi e commenti sono in italiano. Fanno eccezione `404.html`, che
deve funzionare da qualunque indirizzo e tiene tutto al suo interno, e i due
file di rinvio nella radice.

I due file `.html` nella radice (`missione_satellite_gioco2.html`,
`quiz_osserva_la_terra_gioco1.html`) rinviano ai vecchi indirizzi: si possono
eliminare quando nessun QR o link li usa più.

## Cosa si cambia da `assets/config.js`

- **Regole della sfida** (`sfida.difficolta`): numero di giochi e minuti per
  ogni difficoltà. Oggi sono impostati per il **play testing** (tutti i 9 giochi,
  60 minuti): abbassarli dopo aver misurato i tempi reali.
- **Difficoltà dei giochi** (`livelli`): per ogni gioco e per ogni difficoltà
  cosa cambia. Ogni voce ha una `descrizione`, che è il testo mostrato sotto
  i pulsanti della difficoltà.

  | Gioco | Facile | Media | Difficile |
  |---|---|---|---|
  | Memory | 6 coppie, 90 s | 8 coppie, 60 s | 8 coppie, 30 s |
  | Missione satellite | 2 risposte | 3 risposte | 3 risposte, 20 s per anomalia |
  | Quizzone | 3 facili + 2 normali, senza tempo | 1 facile + 3 normali + 1 difficile, 30 s a domanda | 2 normali + 3 difficili, 15 s a domanda |
  | Il sensore giusto | mira larga, aiuto | mira normale, aiuto | mira precisa, senza aiuto |
  | Puzzle della Terra | 12 pezzi | 20 pezzi | 30 pezzi |
  | SAT-Doku | 4×4, suggerimenti | 5×5, suggerimenti | 5×5, senza suggerimenti |
  | Parole in orbita | 4×4, 120 s | 4×4, 90 s | 5×5, 120 s |
  | Prato stellato | campo 8×8, 10 satelliti | 12×9, 18 satelliti | 16×10, 30 satelliti |
  | Ritmo spettrale | 1 banda (termico), perde oltre il 70% di note mancate | 3 bande (RGB), oltre il 50% | 6 bande (iperspettrale), oltre il 30% |

- **Retro delle carte del Memory** (`memory.retro`): oggi è un segnaposto,
  `assets/memory/retro.svg`. Per cambiarlo basta sostituire il file (stesso
  nome) oppure indicare qui un'altra immagine (consigliato formato 4:3,
  per esempio 400×300, PNG, JPG, WebP o SVG).
- **Immagini del puzzle** (`puzzle.immagini`): a ogni partita ne viene scelta
  una diversa. `file: null` è il disegno originale del gioco; le altre stanno
  in `assets/puzzle/` (formato 5:4, per esempio 1000×800). `titolo` è il testo
  mostrato a puzzle completato.
- **Domande del Quizzone**: non stanno in `config.js` ma in
  `assets/quiz/domande.txt` (vedi sotto). In `config.js` si decide solo quante
  domande facili, normali e difficili pescare (`livelli` → `"quiz-terra"` →
  `domande`) e i secondi per domanda.
- **Elenco dei giochi** (`giochi`): nome, descrizione, colore, tipo
  (`single` o `multi`). Le pagine di Esercitazione si costruiscono da qui.
- **Punti della sfida** (`punti`): quanto vale ogni gioco, i punti per
  minuto avanzato e il moltiplicatore di ogni difficoltà (vedi sotto).
- **Punti minimi per l'attestato** (`sfida` → `puntiMinimiAttestato`): sotto
  questa soglia, a fine sfida niente satellite né attestato. Ora è 0 (lo
  ricevono tutti), valore per le prove.
- **Quizzone Live** (`quizzoneLive`): codice della partita nel database
  (`sessione`, uguale per partecipanti, regia e monitor) e indirizzo della
  pagina dei partecipanti, mostrato dal monitor nel QR code
  (`indirizzoGiocatori`).
- **Attestato** (`attestato`): intestazione, hashtag, testo del riquadro del
  satellite e metallo per difficoltà (bronzo, argento, oro).
- **Video della Terra** (`terraVideo`): file, misure del render (pianeta,
  nuvole e punto più alto, satellite compreso) e quanto spazio occupa sullo
  schermo; vedi `assets/terra/LEGGIMI.md`.
- **Database**: indirizzo e chiave pubblica di Supabase (unico punto).

## Punti, satellite e attestato della sfida

**Punti** (regole in `config.js` → `punti`):

| Gioco | Valore |
|---|---|
| Quizzone | 150 |
| Missione satellite, Il sensore giusto | 120 |
| Parole in orbita, SAT-Doku, Ritmo spettrale | 100 |
| Memory | 80 |
| Puzzle della Terra, Prato stellato | 60 |

- un gioco saltato, perso o lasciato a metà vale 0 (ogni gioco si fa una volta sola);
- nei giochi a risposte (Quizzone, Missione satellite, Il sensore giusto) si
  prende la parte delle risposte giuste al primo colpo (4 su 5 = 4/5 dei
  punti); in Parole in orbita la parte delle parole trovate, con tutti i
  punti da 6 parole in su; in Ritmo spettrale la parte delle note prese,
  moltiplicata per la difficoltà del brano (facile ×0,7, medio ×1,
  difficile ×1,3: `punti` → `giochi` → `"ritmo-spettrale"` → `brani`);
- se la sfida è completata in tempo, ogni minuto avanzato vale 5 punti;
- alla fine tutto si moltiplica per la difficoltà: Facile ×1, Media ×1,5,
  Difficile ×2.

Dopo ogni gioco la finestra dice quanti punti si sono guadagnati; la pagina
del risultato mostra il totale e i punti gioco per gioco. Con almeno i
punti minimi (`config.js` → `sfida` → `puntiMinimiAttestato`) compare
**Costruisci il tuo satellite**; sotto la soglia la pagina dice che non sono
stati accumulati abbastanza punti per l'attestato. Una sfida abbandonata non
dà l'attestato. Se la sfida è completata in tempo, da lì si può solo andare
avanti a costruire il satellite (niente "Nuova sfida").

**Nella sfida i giochi sono solo per un giocatore**: niente inviti a sfide a
due (Il sensore giusto), e in Memory niente classifica pubblica (resta in
Esercitazione). Il soprannome è quello
scelto all'inizio: i giochi lo ritrovano anche ricaricando la pagina, e se lo
si cambia dalla barra in alto cambia anche sull'attestato.

**Il tuo satellite**: chi ha diritto all'attestato sceglie, per ogni parte del
satellite (corpo, decorazione, pannelli solari, antenna, strumento, luci),
il pezzo e il colore, oppure preme **Casuale**. Il colore è uno di quelli
proposti oppure un **colore esatto**: il pulsante apre un selettore HSV
(quadrato per saturazione e luminosità, barra della tinta, codice) con sotto
i colori scelti prima, per riusarli con un tocco. Le scelte restano salvate nella sfida anche ricaricando la
pagina. I pezzi sono immagini SVG **segnaposto**, da sostituire: vedi
`assets/satellite/LEGGIMI.md`.

**Attestato**: un'immagine PNG 1080×1920 con soprannome, satellite,
difficoltà, punti, data e hashtag; cornice, stelle e scritte in oro
(Difficile), argento (Media) o bronzo (Facile). Si scarica, e dal telefono si
può condividere direttamente (per esempio nelle storie di Instagram). Il
soprannome scelto all'inizio della sfida è obbligatorio: se mancasse, viene
chiesto prima di creare l'attestato.

Nota: il controllo "ha vinto" avviene nel browser, quindi chi sa usare gli
strumenti per sviluppatori può aggirarlo. Va bene per un attestato simbolico;
per premi fisici servirebbe una verifica sul database.

## Prato stellato

*Non tutto quello che luccica è una stella*: tra le stelle si nascondono dei
satelliti. Si scoprono le caselle del cielo; i numeri dicono quanti satelliti
ci sono nelle 8 caselle intorno; dove si pensa che ci sia un satellite si mette
una stella. La prima casella scoperta è sempre sicura. Quando si trovano tutti,
le stelle volano via e al loro posto compaiono i satelliti.

- **Telefono**: si tocca per scoprire, si tiene premuto (o si usa il pulsante
  *Segnala*) per mettere una stella; in verticale il campo si gira per avere
  caselle più grandi. **PC**: clic destro per la stella, frecce e tasto F.
- **Aiuto**: se dai numeri si può capire una casella sicura, il gioco la
  indica (e invita a guardare i numeri intorno); se invece si potrebbe solo
  tirare a indovinare, scopre lui una casella sicura. Gli aiuti usati sono
  scritti nel risultato.

È diviso in tre file, ognuno con un solo compito:

- `campo.js`: le regole e l'aiuto, senza nessun legame con la pagina (si
  possono provare da sole);
- `gioco.js`: disegno del campo, tocchi, clic, tastiera, tempo, esito;
- `stile.css`: l'aspetto.

La difficoltà cambia la grandezza del campo e il numero di satelliti
(`livelli` → `"prato-stellato"` in `config.js`).

## Ritmo spettrale

Un gioco a ritmo con la musica classica: dei "pixel" quadrati scendono lungo
le bande del sensore e si preme il pulsante della banda quando il pixel ci
entra. Il pulsante è solo una cornice, con il centro trasparente: nel
momento giusto il pixel la riempie. Ogni nota è giudicata **Perfetto**, **Bene** o **Mancato**; una
nota mancata non si sente. Se le note mancate superano la soglia della
difficoltà, la partita è persa.

- **Difficoltà = bande del sensore**: Facile 1 banda (termico), Media 3 bande
  (multispettrale R G B), Difficile 6 bande (iperspettrale, dal rosso al
  viola). La soglia delle note mancate dipende da questa difficoltà
  (`livelli` → `"ritmo-spettrale"`), non da quella del brano.
- **Brano**: si sceglie dopo la difficoltà. Anche i brani sono facili, medi o
  difficili, ma questo cambia solo il moltiplicatore dei punti.
- **Note lunghe**: le note che durano almeno 0,7 secondi hanno una coda e si
  tengono premute finché la coda non è entrata tutta nella cornice; se si
  lascia prima, la nota smette di suonare. La coda conta come una nota in
  più (tenuta o mancata). Sono ricavate dalla durata delle note, quindi i
  brani lenti (Toccata, Notturno) ne hanno molte e quelli veloci (Volo del
  calabrone, Marcia turca) nessuna. Le soglie sono in `brani.js`
  (`NOTA_LUNGA`, `STACCO`) e in `gioco.js` (`LASCIA_PRIMA`).
- **Comandi**: al computer un tasto per banda (1 banda: spazio; 3 bande: F,
  spazio, J; 6 bande: S D F J K L), così se ne premono più insieme; al
  telefono si toccano i pulsanti, anche con più dita.
- **Musica**: la suona il browser, nota per nota, con strumenti veri
  registrati nota per nota (pianoforte a coda, violino anche spiccato, archi
  anche pizzicati, flauto, organo). Le note troppo vicine per essere premute
  suonano da sole, e un accompagnamento leggero suona sotto la melodia. Una
  nota premuta in anticipo suona comunque nel suo momento esatto.

È diviso in file con un compito ciascuno:

- `brani.js`: legge i file dei brani e divide le note fra le bande;
- `suono.js`: carica e suona le note (l'orologio del gioco è quello
  dell'audio, così note e musica restano allineate);
- `gioco.js`: scelta del brano, campo, tasti e tocchi, giudizio, esito;
- `stile.css`: l'aspetto.

**Aggiungere un brano**: un file di testo in `ritmo-spettrale/brani/` e una
riga in `brani/elenco.txt`; il formato (note, durate, battute, frasi
ripetute) è spiegato in `brani/LEGGIMI.md`. Il gioco controlla che ogni
battuta abbia la durata giusta e non mostra i brani con errori.
**Aggiungere uno strumento**: `ritmo-spettrale/suoni/LEGGIMI.md`.

## Domande del Quizzone

Il Quizzone da giocare da soli pesca **5 domande a caso** da
`assets/quiz/domande.txt`, secondo la difficoltà scelta (tabella sopra), e le
propone dalla più facile alla più difficile. Anche l'ordine delle risposte
cambia a ogni partita.

Il file si modifica direttamente su GitHub (apri il file → matita → *Commit
changes*). Ogni domanda è un blocco così:

```
[normale] Come fa un satellite ad accorgersi di un incendio anche a distanza?
+ Rileva il calore e il fumo con sensori a infrarossi
- Registra il rumore delle fiamme dallo spazio
- Riesce a vederlo solo con un cielo perfettamente sereno
> I satelliti hanno sensori a **infrarossi** che percepiscono il calore…
```

- `[facile]`, `[normale]` o `[difficile]` all'inizio: per cambiare la
  difficoltà di una domanda basta cambiare questa parola.
- `+` la risposta giusta (una sola), `-` le sbagliate: da 2 a 4 risposte.
- `>` la spiegazione mostrata dopo la risposta (facoltativa);
  `**parola**` diventa grassetto.
- Le righe che iniziano con `#` sono note e vengono ignorate.

Dopo una modifica aprire **`quiz-terra/controllo/`** sul sito: la pagina dice
quante domande valide ci sono per ogni difficoltà, se bastano per le tre
difficoltà della partita e, riga per riga, cosa c'è da correggere. Una
domanda scritta male viene saltata, ma il gioco continua a funzionare. Se per
una difficoltà le domande non bastano, il gioco completa la partita con
quelle della difficoltà più vicina.

Le domande segnate `# nuova` sono state scritte per avere abbastanza varietà
e vanno ricontrollate. Il **Quizzone Live** degli eventi è un'altra cosa: le
sue domande e risposte stanno nel database Supabase, così i partecipanti non
possono leggerle nella pagina, e non usano questo file.

Per provare il Quizzone sul proprio computer serve un piccolo server (per
esempio `python -m http.server` nella cartella del sito): aprendo il file
`index.html` con un doppio clic il browser non lascia leggere `domande.txt`.

## Aggiungere un gioco

Si parte dal **modello** `_modello-gioco/`: un gioco piccolo ma completo
("Trova il satellite") già collegato a tutto il sito: difficoltà, Sfida,
punti, statistiche. Le righe da cambiare sono segnate con ★. (Le cartelle
che iniziano con `_` non vengono pubblicate da GitHub Pages: il modello resta
nel repository ma non compare sul sito.)

1. **Copiare** `_modello-gioco/` e dare alla copia il nome del gioco, che è
   anche il suo **id**: minuscole e trattini, per esempio `caccia-ai-dati/`.
2. **`index.html`**: titolo della scheda, `data-gioco="caccia-ai-dati"`,
   colore (`--gs-colore`), titolo nella barra, poi le schermate del gioco.
   I pulsanti che servono solo in Esercitazione (*Gioca ancora*, *Menu*…)
   hanno l'attributo `data-gs-esercitazione`: nella Sfida spariscono.
3. **`gioco.js`**: `const ID = "caccia-ai-dati"`, poi il gioco. I punti di
   contatto con il sito sono già al loro posto: difficoltà (sezione 1),
   statistiche all'inizio della partita (4), fine della partita (7).
4. **`stile.css`**: l'aspetto del gioco. Le parti comuni (schede `gs-scheda`,
   pulsanti `gs-btn`, colori `--gs-…`) sono già pronte in `giochisat.css`.
5. **`assets/config.js`**, tre voci con lo stesso id:
   - `giochi`: nome, descrizione, tipo (`"single"` o `"multi"`), colore,
     percorso (`"caccia-ai-dati/"`) e icona. Da qui il gioco compare da solo
     in Esercitazione, nelle Statistiche e, se è `single`, nella Sfida;
   - `livelli`: cosa cambia nelle tre difficoltà, con la `descrizione`
     mostrata nella scelta. Il gioco legge questi valori con
     `GiochiSAT.difficolta.parametri(ID)`;
   - `punti` → `giochi`: quanto vale nella Sfida.
6. **Database**: perché le Statistiche contino il gioco nuovo, va abilitato il
   suo id nella funzione `game_record_play` di Supabase (come si è fatto per
   SAT-Doku e Parole in orbita).
7. **Provare** sul proprio computer con un piccolo server (`python -m
   http.server` nella cartella del sito, poi `http://localhost:8000/`):
   aprire il gioco da *Esercitati → Singleplayer* con le tre difficoltà, poi
   fare una Sfida e controllare punti e risultato.

Un gioco **multiplayer** (`tipo: "multi"`) non entra nella Sfida: non servono
`livelli`, `punti` né `fineGioco`.

## Modificare un gioco

- **Testi e schermate** in `index.html`; **aspetto** in `stile.css`;
  **regole** in `gioco.js`. In cima a ogni file c'è l'indice delle sezioni.
- **Difficoltà** (tempi, numero di carte, domande…): `assets/config.js` →
  `livelli`, senza toccare il codice del gioco.
- **Punti nella Sfida**: `assets/config.js` → `punti`.
- **Nome, descrizione, colore, icona negli elenchi**: `assets/config.js` →
  `giochi` (il colore va cambiato anche in `index.html`, `--gs-colore`).
- **Parti comuni** (barra in alto, cielo, pulsanti, finestre, barra della
  Sfida): `assets/css/giochisat.css` e `assets/js/giochisat.js`. Cambiano
  tutte le pagine insieme.
- La **barra in alto** è scritta uguale in ogni pagina (cambia solo il
  titolo), così compare subito anche prima che parta lo script: per
  cambiarla ovunque si usa "cerca e sostituisci" su tutti i file `index.html`.

## Funzioni comuni per i giochi

Ogni pagina carica, nell'`<head>` e in quest'ordine:

```html
<script src="../assets/config.js"></script>
<link rel="stylesheet" href="../assets/css/giochisat.css">
<script src="../assets/js/giochisat.js"></script>
```

poi il proprio `stile.css` e, in fondo alla pagina, il proprio script
(`gioco.js` nei giochi). Ogni pagina ha
`<body class="gs" data-gioco="id-del-gioco" style="--gs-colore:#...">`
seguito dalla barra comune `<header class="gs-barra">`. Le classi comuni
iniziano con `gs-` per non scontrarsi con quelle dei giochi.

**Fine della partita** (da chiamare sempre: fuori dalla Sfida non fa nulla
di visibile):

```js
GiochiSAT.fineGioco("id-del-gioco", { completato: true, giuste: 4, totale: 5 });
```

- `completato: false` se la partita è persa: nella Sfida vale 0 punti e si
  passa al gioco successivo, senza riprovare. Lo stesso vale per un gioco
  saltato o lasciato a metà, anche ricaricando la pagina.
- `giuste` / `totale` (facoltativi): nei giochi a risposte i punti sono in
  proporzione.
- `moltiplicatore` (facoltativo): moltiplica i punti del gioco, per esempio
  per la difficoltà del brano in Ritmo spettrale (`{ moltiplicatore: 1.3 }`).
  La pagina del risultato lo mostra accanto al gioco.
- Nella Sfida la finestra *Prossimo gioco* compare dopo 0,4 secondi (per
  lasciar vedere l'ultima mossa); si può cambiare con `{ ritardo: millisecondi }`.

**Difficoltà** (per i giochi con una voce in `livelli`): la scelta prima di
entrare e l'etichetta sotto la barra arrivano da sole. La difficoltà viaggia
nell'indirizzo (`memory/?livello=facile`); senza, il gioco non parte e
rimanda alla scelta.

```js
const LIVELLO = GiochiSAT.difficolta.parametri("id-del-gioco");
// es. { coppie: 8, secondi: 60, descrizione: "..." }
```

**Statistiche** (all'inizio di ogni partita):

```js
window.GiochiSATStats?.recordPlay("id-del-gioco");
```

**Soprannome**:

```js
GiochiSAT.nome.get()              // soprannome attuale ("" se non scelto)
GiochiSAT.nome.set("Stella23")    // salva (false se non valido)
GiochiSAT.nome.errore(testo)      // messaggio d'errore oppure ""
GiochiSAT.nome.collega(input)     // collega un campo del gioco al soprannome comune
GiochiSAT.nome.chiedi()           // finestra per sceglierlo
```

**Altri strumenti**:

```js
GiochiSAT.contoAllaRovescia(secondi, contenitore, allaFine)  // barra del tempo → { ferma() }
GiochiSAT.dialogo({ titolo, testo, azioni })                 // finestra → Promise(id del pulsante)
GiochiSAT.mescola(elenco)         // copia mescolata di un elenco
GiochiSAT.testo(t)                // testo sicuro da mettere in innerHTML
GiochiSAT.mmss(ms)                // 83000 → "1:23"
GiochiSAT.url("assets/…")         // indirizzo partendo dalla radice del sito
GiochiSAT.sfida.attiva()          // true se la pagina è il gioco di turno della Sfida
GiochiSAT.stella                  // la stella del sito (forma e colori)
GiochiSAT.movimentoRidotto        // true se il dispositivo chiede meno animazioni
```

## Database (Supabase)

- Indirizzo e chiave pubblica sono **solo** in `assets/config.js`.
- La chiave è di tipo *publishable*: è pensata per pagine pubbliche. La
  protezione dei dati dipende dalle regole RLS e dalle funzioni in Supabase.
- **Mai** inserire nel repository la chiave *secret* / *service_role*.
- Gli script `.sql` si eseguono nel SQL Editor di Supabase e **non** vanno qui.
- Sul piano gratuito i progetti inattivi vengono messi in pausa: prima di un
  evento aprire il pannello Supabase e verificare che il progetto sia attivo.

## Privacy e buone pratiche già applicate

- Nessun nome vero, email o registrazione; il soprannome vive solo nella scheda del browser.
- Il Quizzone ricorda la partecipazione solo per la scheda aperta (non più in modo permanente).
- I font sono ospitati sul sito: nessuna richiesta a Google Fonts.
- Pagine di regia e statistiche escluse dai motori di ricerca (`noindex`).
- Animazioni disattivate per chi ha impostato "riduci movimento" sul dispositivo.
- Il monitor del Quizzone carica il logo come file (la pagina è passata da 180 KB a 28 KB).

## Come aggiornare

1. Se l'aggiornamento richiede uno script SQL, eseguirlo prima in Supabase.
2. Caricare i file mantenendo la struttura delle cartelle (non caricare la
   cartella contenitore come sottocartella).
3. Scrivere un messaggio che descriva la modifica (es. «SAT-Doku: aggiunto
   livello avanzato») invece di «Add files via upload».
4. Non caricare copie come `index (3).html`: sostituire il file esistente.
5. Attendere qualche minuto e ricaricare il sito con Ctrl+F5.

## Da fare

- Sostituire i **pezzi del satellite** segnaposto con quelli definitivi
  (`assets/satellite/LEGGIMI.md`); eventualmente aggiungere la grandezza delle
  parti con un cursore.
- Provare e tarare i **punti** (valori in `config.js` → `punti`).
- Misurare i tempi reali e abbassare giochi e minuti della sfida.
- Fissare la versione della libreria Supabase (oggi `@supabase/supabase-js@2`
  carica sempre l'ultima 2.x): sostituire `@2` con la versione esatta in uso.
- Far scrivere la classifica del Memory tramite una funzione con controlli,
  come già avviene per Quizzone e sfida del sensore.
- **Statistiche del Prato stellato e di Ritmo spettrale**: la pagina delle
  statistiche prende l'elenco dei giochi da `config.js`, ma il database
  potrebbe accettare solo i giochi abilitati (come era successo per SAT-Doku
  e Parole in orbita con gli script `supabase_aggiunta_*.sql`): vanno
  abilitati `prato-stellato` e `ritmo-spettrale`.
- **Ritmo spettrale**: Il mattino e Il volo del calabrone sono ancora scritti
  a memoria: vanno controllati su una partitura (gli altri sei sono stati
  controllati sul Mutopia Project, vedi `ritmo-spettrale/brani/LEGGIMI.md`,
  "Quanto sono fedeli"); aggiungere Habanera,
  Brindisi, Danza ungherese n. 5, Fata confetto e Piccoli cigni partendo da
  partiture verificate (vedi `ritmo-spettrale/brani/LEGGIMI.md`).
- Ricontrollare le domande nuove del Quizzone (segnate `# nuova`) e
  aggiungere quelle del Quizzone Live.
- Sostituire il retro delle carte del Memory e, se si vuole, le immagini
  extra del puzzle (oggi disegni segnaposto).
- Le foto delle carte del Memory potrebbero diventare illustrazioni piatte,
  nello stile del resto del sito.

## Licenze

- Font Poppins: SIL Open Font License 1.1, vedi `assets/fonts/OFL.txt`.
- Vocabolario di "Parole in orbita": da
  [napolux/paroleitaliane](https://github.com/napolux/paroleitaliane), licenza
  MIT, vedi `LICENZA_DIZIONARIO_ITALIANO.txt`.
- Suoni di "Ritmo spettrale": pianoforte dal Salamander Grand Piano V3 di
  Alexander Holm (licenza CC BY 3.0), gli altri strumenti dalla VSCO 2
  Community Edition di Versilian Studios (CC0); vedi
  `ritmo-spettrale/suoni/LEGGIMI.md`.
- Brani di "Ritmo spettrale": musiche di pubblico dominio, trascritte per il
  gioco.
