# Suoni di Ritmo spettrale

Una nota per file: `suoni/<strumento>/<altezza>.mp3`, dove l'altezza è il
numero MIDI della nota (60 = do centrale, do4; 61 = do#4; 72 = do5…).
`strumenti.json` elenca le note presenti per ogni strumento: il gioco usa
quell'elenco, e se a un brano serve una nota che manca la ottiene dalla più
vicina alzandola o abbassandola.

Sono strumenti veri, registrati nota per nota da due raccolte libere:

| Cartella     | Strumento                            | Raccolta                     |
|--------------|--------------------------------------|------------------------------|
| `pianoforte` | pianoforte a coda Yamaha C5          | Salamander Grand Piano V3    |
| `violino`    | violino solo, arco con vibrato       | VSCO 2 Community Edition     |
| `spiccato`   | violino solo, spiccato (note brevi)  | VSCO 2 Community Edition     |
| `archi`      | violoncelli e viole, note tenute     | VSCO 2 Community Edition     |
| `pizzicato`  | violoncelli pizzicati                | VSCO 2 Community Edition     |
| `flauto`     | flauto, con vibrato                  | VSCO 2 Community Edition     |
| `organo`     | organo a canne (Rode)                | VSCO 2 Community Edition     |

## Licenze e crediti

- **Salamander Grand Piano V3** di Alexander Holm, licenza
  [Creative Commons Attribuzione 3.0](https://creativecommons.org/licenses/by/3.0/)
  (CC BY 3.0). Si può usare liberamente citando l'autore, come qui.
  Versione usata: https://github.com/sfzinstruments/SalamanderGrandPiano
  (strato di dinamica v11). Le note sono state accorciate, rese mono e
  convertite in MP3.
- **VSCO 2 Community Edition** di Versilian Studios (registrazioni di Sam
  Gossner e Simon Dalzell; organo di Simon Dalzell, Ivy Audio), licenza
  [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/): pubblico
  dominio, si può usare come si vuole. Il credito è gradito, non obbligatorio.
  https://github.com/sgossner/VSCO-2-CE

## Come sono state preparate le note

Per ogni nota che serve ai brani: il campione registrato più vicino (le
raccolte hanno una nota ogni 3-4 semitoni), spostato di altezza di al
massimo 2 semitoni, poi

- **inizio tagliato** al primo suono; negli strumenti tenuti (violino, archi,
  flauto, organo) quando il suono è già quasi pieno, altrimenti la nota
  arriverebbe in ritardo rispetto al tasto;
- **lunghezza massima** (1-5 secondi secondo lo strumento) con una
  sfumatura alla fine;
- **filtro sotto la nota** (passa-alto a 0,6 volte la frequenza della nota,
  0,4 nell'organo): toglie il rimbombo e il ronzio della stanza registrati
  insieme alle note, che nelle note acute del pianoforte si sentivano come
  un brusio continuo;
- **stesso volume percepito per tutte le note** (misura con pesatura K,
  quella della loudness); il pizzicato 2 dB sotto e lo spiccato 3 dB sotto,
  perché sono secchi e brevi;
- mono, 32 kHz, MP3 48 kbps.

Per aggiungere uno strumento o delle note: prepararle allo stesso modo da
una raccolta con licenza libera, metterle nella cartella dello strumento,
aggiornare `strumenti.json` e questo file.
