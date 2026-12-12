# Brani di Ritmo spettrale

Ogni brano è un file di testo in questa cartella; `elenco.txt` dice quali
brani compaiono nel gioco e in che ordine (un nome di file per riga).
Il gioco legge i file da solo: per aggiungere un brano basta scrivere il
file e aggiungerlo a `elenco.txt`. Si usano solo musiche di **pubblico
dominio** (compositori morti da più di 70 anni), trascritte dalla partitura
originale e non da arrangiamenti moderni: i suoni li produce il gioco, quindi
non servono registrazioni.

## Com'è fatto un file

```
# commento: "#" seguito da uno spazio
titolo: Inno alla gioia
autore: L. van Beethoven
opera: Sinfonia n. 9
difficolta: facile          # facile, medio o difficile: moltiplicatore dei punti
strumento: pianoforte       # strumento della melodia (cartella in suoni/)
accompagnamento: pianoforte # strumento dell'accompagnamento
tempo: 104                  # semiminime (quarti) al minuto
misura: 4/4
pedale: 2                   # facoltativo: ogni quanto cambia il pedale (qui ogni minima)

@a = fa#4:4 fa#4 sol4 la4 | la4 sol4 fa#4 mi4 |      # una frase con un nome

[melodia]
@a @a^12 re4:1 |

[accompagnamento]
re3+fa#3+la3:2 re3+fa#3+la3 | la2+do#3+mi3:2 la2+do#3+mi3 | ...
```

- **Melodia**: sono le note che si suonano premendo i pulsanti (le note
  troppo vicine per essere premute suonano da sole). Una nota mancata non
  si sente. Le note che durano almeno 0,7 secondi diventano note lunghe,
  da tenere premute: basta scriverle con la loro durata vera.
- **Accompagnamento**: suona da solo, più piano. Facoltativo; se c'è, deve
  durare quanto la melodia.
- **Pedale** (facoltativo): con `pedale: 4.` ogni nota dell'accompagnamento
  suona fino al cambio di pedale successivo, qui ogni semiminima puntata,
  contando dall'inizio della prima battuta intera. Serve al pianoforte,
  dove il basso e gli accordi restano tenuti dal pedale (Notturno, Per Elisa).
- **Strumenti**: sono le cartelle di `suoni/`: `pianoforte`, `violino`
  (le note più brevi di 0,3 secondi le suona da solo con lo spiccato),
  `spiccato` (violino ad arcate brevi, per le melodie veloci), `archi`,
  `pizzicato` (archi pizzicati, adatti a un basso veloce), `flauto`,
  `organo`. Negli accordi ogni nota suona un po' più piano, così
  l'accordo non copre la melodia.

### Note

- Nome italiano, `#` o `b`, ottava: `do4` è il do centrale (MIDI 60),
  `fa#4`, `sib3`, `mib5`.
- Durata dopo i due punti: `1` semibreve, `2` minima, `4` semiminima,
  `8` croma, `16` semicroma, `32` biscroma, `64` semibiscroma. Un punto
  `.` (o due `..`) allunga come in partitura; `t` è la terzina (`8t`); `_`
  lega due durate (`2_8`).
- Legatura oltre la stanghetta: `~` in fondo alla nota, che continua nella
  nota uguale dopo la stanghetta (`sib4:4~ | sib4:8`): si suona una volta.
- Senza durata, una nota dura quanto la precedente.
- Pausa: `-` con la durata, per esempio `-:8`.
- Accordo: note unite da `+`, per esempio `re4+fa#4+la4:2`.

### Battute

`|` chiude una battuta. Il gioco controlla che ogni battuta duri quanto la
misura (la prima, cioè l'anacrusi, e l'ultima possono essere più corte): se
c'è un errore il brano non compare nel gioco, così gli errori di
trascrizione si trovano subito. Per controllare un brano sul proprio
computer: aprire la console del browser sulla pagina del gioco e scrivere
`GiochiSATBrani.carica("nome.txt").then(b => console.log(b.errori))`.

### Frasi ripetute

`@nome = …` su una riga definisce una frase; `@nome` la ripete, `@nome^12`
la ripete un'ottava sopra, `@nome^-5` cinque semitoni sotto (cambio di
tonalità). Una frase può usare altre frasi.

## Brani presenti

| File                      | Brano                                  | Difficoltà | Cosa contiene |
|---------------------------|----------------------------------------|------------|---------------|
| `inno-alla-gioia.txt`     | Beethoven, Inno alla gioia             | facile     | il tema, due volte (la seconda un'ottava sopra) |
| `il-mattino.txt`          | Grieg, Il mattino (Peer Gynt)          | facile     | il tema in mi, due volte |
| `notturno.txt`            | Chopin, Notturno op. 9 n. 2            | facile     | battute 1-8 |
| `primavera.txt`           | Vivaldi, La primavera                  | medio      | il ritornello d'apertura, battute 1-13 |
| `per-elisa.txt`           | Beethoven, Per Elisa                   | medio      | A A B A B A, fino all'episodio in fa |
| `toccata.txt`             | Bach, Toccata e fuga in re minore      | difficile  | battute 1-12 |
| `volo-del-calabrone.txt`  | Rimskij-Korsakov, Il volo del calabrone| difficile  | il tema in mi, la, mi, tre volte |
| `marcia-turca.txt`        | Mozart, Marcia turca                   | difficile  | la prima sezione, A A B A' B A' |

### Quanto sono fedeli

Sei brani sono stati controllati nota per nota sulle partiture libere del
[Mutopia Project](https://www.mutopiaproject.org/) (compilate con LilyPond
e confrontate con un programma) e riscritti dove non tornavano:

- **Per Elisa, Marcia turca, La primavera, Notturno, Toccata**: le note e i
  ritmi della melodia sono quelli della partitura; l'accompagnamento è la
  mano sinistra (o il basso) della partitura. Tolti solo gli abbellimenti
  più rapidi (acciaccature, trilli, gruppetti, mordenti nel Notturno); nella
  Toccata i mordenti sono scritti per esteso, le corone sono rese allungando
  note e pause e nel Prestissimo c'è solo la mano destra (la sinistra la
  raddoppia all'ottava). Nel Notturno il basso dura un ottavo (al pianoforte
  lo terrebbe il pedale).
- **Inno alla gioia**: la melodia coincide con quella della partitura Mutopia
  (una versione corale del tema). La ripetizione un'ottava sopra e gli
  accordi dell'accompagnamento sono del gioco.

Due brani non hanno una partitura nel Mutopia Project e sono ancora scritti
a memoria, da controllare:

- **Il mattino**: il tema viene da una trascrizione in lettere (per esempio
  il re# nella quarta battuta è da verificare); accordi degli archi del gioco.
- **Il volo del calabrone**: il tema è quello giusto, ma la discesa iniziale
  è semplificata e la risalita che chiude ogni giro è del gioco.

Da aggiungere quando ci sarà una partitura verificata: Bizet, Habanera;
Verdi, Brindisi (La traviata); Brahms, Danza ungherese n. 5; Čajkovskij,
Danza della fata confetto e Danza dei piccoli cigni.
