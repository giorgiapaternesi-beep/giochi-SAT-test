# Suoni di Ritmo spettrale

Una nota per file: `suoni/<strumento>/<altezza>.mp3`, dove l'altezza è il
numero MIDI della nota (60 = do centrale, do4; 61 = do#4; 72 = do5…).
`strumenti.json` elenca le note presenti per ogni strumento: il gioco usa
quell'elenco, e se a un brano serve una nota che manca la ottiene dalla più
vicina alzandola o abbassandola.

| Cartella     | Strumento (General MIDI)   |
|--------------|----------------------------|
| `pianoforte` | Acoustic Grand Piano (0)   |
| `archi`      | String Ensemble 1 (48)     |
| `pizzicato`  | Pizzicato Strings (45)     |
| `flauto`     | Flute (73)                 |
| `violino`    | Violin (40)                |
| `organo`     | Church Organ (19)          |

Le note sono state registrate (senza riverbero, mono, 32 kHz, MP3 48 kbps)
dalla raccolta di suoni **Fluid R3 GM** di Frank Wen, rilasciata con licenza
MIT. Il testo della licenza, che va conservato con i file, è qui sotto.

Dopo la registrazione ogni nota è stata sistemata così:

- **stesso volume per tutte le note**: nella raccolta alcune zone della
  tastiera sono molto più forti di altre (nel pianoforte fino a 8 dB tra
  due note vicine); ogni nota è stata portata allo stesso volume percepito
  (misura con pesatura K, quella della loudness), il pizzicato 4 dB sotto
  perché è secco e si sente di più;
- **attacco accorciato** negli strumenti tenuti (archi, violino, organo,
  flauto): la nota parte quando il suono è già quasi pieno, altrimenti
  arriverebbe in ritardo rispetto al tasto.

Per aggiungere uno strumento o delle note: registrarle allo stesso modo dal
file `FluidR3_GM.sf2` (pacchetto `fluid-soundfont-gm`, per esempio con
FluidSynth), metterle nella cartella dello strumento e aggiornare
`strumenti.json`.

---

Fluid (R3) SoundFont

Copyright © 2000-2002, 2008 Frank Wen <getfrank@gmail.com>

I hereby release Fluid under the MIT license, as described in COPYING.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
