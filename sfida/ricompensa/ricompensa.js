/* =====================================================================
   RICOMPENSA DELLA SFIDA – logica della pagina
   Chi ha finito una sfida con abbastanza punti (GiochiSAT.sfida.ricompensa)
   1. costruisce il proprio satellite (costruttore.js), con le scelte
      salvate nella sfida;
   2. crea l'attestato (attestato.js), da scaricare o condividere.
   Gli altri vedono perché la ricompensa non c'è.

   INDICE
     1. Senza ricompensa
     2. Passo 1: il satellite
     3. Passo 2: l'attestato
   ===================================================================== */

(() => {
  "use strict";

  const G = GiochiSAT;
  const S = GiochiSATSatellite;
  const sfida = G.sfida.stato();
  const elemento = (id) => document.getElementById(id);


  /* =================================================================
     1. SENZA RICOMPENSA: si spiega perché
     ================================================================= */
  const premio = G.sfida.ricompensa(sfida);
  if (!premio.ottenuta) {
    elemento("nessuna-testo").textContent = premio.finita
      ? `Non hai accumulato abbastanza punti per ricevere l'attestato: ne servivano almeno ${G.punti.formato(premio.minimo)}, ` +
        `ne hai fatti ${G.punti.formato(premio.punti)}.`
      : "Il satellite e l'attestato si ottengono arrivando alla fine di una sfida" +
        (premio.minimo ? ` con almeno ${G.punti.formato(premio.minimo)} punti.` : ".");
    elemento("nessuna").classList.remove("gs-nascosto");
    return;
  }


  /* =================================================================
     2. PASSO 1: IL SATELLITE (le scelte restano salvate nella sfida)
     ================================================================= */
  let scelte = S.valide(sfida.satellite);
  let file = null;                                 // ultimo attestato creato { blob, url }

  elemento("passo-satellite").classList.remove("gs-nascosto");
  S.carica().then(() => {
    GiochiSATCostruttore.avvia(elemento("costruttore"), {
      scelte,
      usati: sfida.coloriUsati,
      alCambio(nuove, usati) {
        scelte = nuove;
        G.sfida.annota({ satellite: scelte, coloriUsati: usati });
      }
    });
    elemento("avanti").disabled = false;
  }).catch(() => {
    elemento("costruttore").innerHTML = '<p class="gs-errore">Non riesco a caricare i pezzi del satellite. Controlla la connessione e ricarica la pagina.</p>';
  });


  /* =================================================================
     3. PASSO 2: L'ATTESTATO
     ================================================================= */

  /* il soprannome serve per l'attestato: se manca si chiede */
  function soprannome() {
    const nome = G.sfida.stato().nome || G.nome.get();
    if (nome) return Promise.resolve(nome);
    return G.nome.chiedi({
      titolo: "Il nome per l'attestato",
      testo: "Scegli un soprannome di fantasia, non il tuo nome vero: comparirà sull'attestato."
    }).then((v) => {
      if (v) G.sfida.annota({ nome: v });
      return v;
    });
  }

  /* mostra l'attestato creato, con Scarica e (se il dispositivo lo permette) Condividi */
  function mostraAttestato(r, nome) {
    if (file && file.url) URL.revokeObjectURL(file.url);
    file = r;
    const scarica = elemento("scarica");
    elemento("attestato").src = r.url;
    scarica.href = r.url;
    scarica.download = "attestato-giochisat-" + nome.replace(/[^\p{L}\p{N}]+/gu, "-") + ".png";

    const condivisibile = new File([r.blob], scarica.download, { type: "image/png" });
    const puoCondividere = navigator.canShare && navigator.canShare({ files: [condivisibile] });
    elemento("condividi").classList.toggle("gs-nascosto", !puoCondividere);
    elemento("condividi").onclick = () => {
      navigator.share({ files: [condivisibile], title: "Il mio attestato Giochi SAT" }).catch(() => { /* condivisione annullata */ });
    };

    elemento("passo-satellite").classList.add("gs-nascosto");
    elemento("passo-attestato").classList.remove("gs-nascosto");
    window.scrollTo({ top: 0, behavior: G.movimentoRidotto ? "auto" : "smooth" });
  }

  elemento("avanti").addEventListener("click", () => {
    soprannome().then((nome) => {
      if (!nome) return;
      const pulsante = elemento("avanti");
      pulsante.disabled = true;
      pulsante.textContent = "Sto creando l'attestato…";
      const sf = G.sfida.stato();
      const R = S.catalogo.riquadro;
      return GiochiSATAttestato.crea({
        nome,
        difficolta: sf.difficolta,
        nomeDifficolta: (G.sfida.regole()[sf.difficolta] || {}).nome || sf.difficolta,
        punti: G.punti.conto(sf).totale,
        data: new Date(sf.fine || Date.now()),
        satellite: S.svg(scelte),
        proporzioni: [R[2], R[3]]
      })
        .then((r) => mostraAttestato(r, nome))
        .catch(() => {
          G.dialogo({ titolo: "Qualcosa non va", testo: "Non sono riuscito a creare l'attestato. Riprova tra un momento." });
        })
        .then(() => {
          pulsante.disabled = false;
          pulsante.textContent = "Crea l'attestato ✦";
        });
    });
  });

  /* torna al costruttore */
  elemento("modifica").addEventListener("click", () => {
    elemento("passo-attestato").classList.add("gs-nascosto");
    elemento("passo-satellite").classList.remove("gs-nascosto");
  });
})();
