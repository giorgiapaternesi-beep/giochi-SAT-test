/* =====================================================================
   RICOMPENSA – ATTESTATO DI PARTECIPAZIONE DELLA SFIDA
   Immagine PNG 1080x1920 (formato delle storie di Instagram) disegnata
   su un <canvas>: soprannome, satellite costruito, difficoltà, punti,
   data e hashtag. Cornice, stelle e scritte hanno sfumature metalliche:
   oro, argento o bronzo secondo la difficoltà (config.js → attestato).

     GiochiSATAttestato.crea({
       nome, difficolta, nomeDifficolta, punti, data,   // data: Date
       satellite,                                        // disegno SVG (testo)
       proporzioni                                       // [larghezza, altezza] del disegno
     }) → Promise({ blob, url })

   INDICE
     1. Misure, colori e caratteri
     2. Strumenti di disegno
     3. Cielo di sfondo
     4. Le parti dell'attestato (dall'alto in basso)
     5. Creazione dell'immagine
   ===================================================================== */

(() => {
  "use strict";

  /* =================================================================
     1. MISURE, COLORI E CARATTERI
     ================================================================= */
  const W = 1080;
  const H = 1920;
  const CHIARO = "#F5F3FF";                        // testo principale
  const TENUE = "#BDB8EC";                         // testo secondario
  /* sfumature metalliche: riflesso, chiaro, medio, scuro, ombra */
  const METALLI = {
    oro:     ["#FFF4C2", "#FFE07A", "#F7C531", "#EE9F16", "#D2690C"],
    argento: ["#FFFFFF", "#EEF1F7", "#C8CEDA", "#9AA2B2", "#6F7788"],
    bronzo:  ["#FCE3CC", "#F2BE92", "#DB9155", "#B8672F", "#8A4720"]
  };
  const STELLA_SITO = "M0-12C.9-3.4 3.4-.9 12 0 3.4.9.9 3.4 0 12-.9 3.4-3.4.9-12 0-3.4-.9-.9-3.4 0-12Z";
  const FONT = '"Poppins", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

  const carattere = (peso, misura) => `${peso} ${misura}px ${FONT}`;


  /* =================================================================
     2. STRUMENTI DI DISEGNO
     ================================================================= */
  function immagine(src) {
    return new Promise((ok, ko) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = ko;
      i.src = src;
    });
  }

  /* aspetta i caratteri Poppins, altrimenti il canvas userebbe quelli di sistema */
  function caratteriPronti() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(["700 100px Poppins", "600 40px Poppins", "500 32px Poppins"].map((f) => document.fonts.load(f)))
      .catch(() => {});
  }

  /* numeri a caso ma sempre uguali per lo stesso soprannome */
  function casuale(testo) {
    let s = 2166136261;
    for (let i = 0; i < testo.length; i++) {
      s ^= testo.charCodeAt(i);
      s = Math.imul(s, 16777619);
    }
    s >>>= 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  /* rettangolo con gli angoli arrotondati (solo il percorso) */
  function arrotondato(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  /* sfumatura in diagonale (cornici): chiaro in alto a sinistra, scuro in basso a destra */
  function diagonale(c, m, x0, y0, x1, y1) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, m[1]);
    g.addColorStop(0.4, m[2]);
    g.addColorStop(0.75, m[3]);
    g.addColorStop(1, m[4]);
    return g;
  }

  /* sfumatura verticale (scritte): riflesso in alto, poi sempre più scuro */
  function verticale(c, m, alto, basso) {
    const g = c.createLinearGradient(0, alto, 0, basso);
    g.addColorStop(0, m[0]);
    g.addColorStop(0.3, m[1]);
    g.addColorStop(0.62, m[2]);
    g.addColorStop(1, m[3]);
    return g;
  }

  /* stella a quattro punte "smussata": ogni punta ha un lato in luce e uno in ombra */
  function stellaMetallo(c, m, x, y, L) {
    const w = L * 0.2;
    const CENTRO = [0, 0], NORD = [0, -L], EST = [L, 0], SUD = [0, L], OVEST = [-L, 0];
    const NE = [w, -w], SE = [w, w], SO = [-w, w], NO = [-w, -w];
    /* [da, a, colore]: otto triangoli dal centro */
    const faccette = [[NO, NORD, m[0]], [NORD, NE, m[2]], [NE, EST, m[1]], [EST, SE, m[3]],
                      [SE, SUD, m[4]], [SUD, SO, m[3]], [SO, OVEST, m[2]], [OVEST, NO, m[0]]];
    c.save();
    c.translate(x, y);
    const alone = c.createRadialGradient(0, 0, 0, 0, 0, L * 0.9);
    alone.addColorStop(0, m[1] + "66");
    alone.addColorStop(1, m[1] + "00");
    c.fillStyle = alone;
    c.beginPath();
    c.arc(0, 0, L * 0.9, 0, 7);
    c.fill();
    for (const [da, a, colore] of faccette) {
      c.beginPath();
      c.moveTo(CENTRO[0], CENTRO[1]);
      c.lineTo(da[0], da[1]);
      c.lineTo(a[0], a[1]);
      c.closePath();
      c.fillStyle = colore;
      c.fill();
    }
    c.restore();
  }

  /* scritta che si rimpicciolisce finché non sta nella larghezza massima → misura usata */
  function adatta(c, testo, peso, misura, minima, larghezza) {
    while (misura > minima) {
      c.font = carattere(peso, misura);
      if (c.measureText(testo).width <= larghezza) break;
      misura -= 4;
    }
    c.font = carattere(peso, misura);
    return misura;
  }


  /* =================================================================
     3. CIELO DI SFONDO
     Sfumatura come il sito, bagliore blu, puntini e stelline del sito
     (sempre uguali per lo stesso soprannome).
     ================================================================= */
  function cielo(c, rnd) {
    const sfondo = c.createLinearGradient(0, 0, 0, H);
    sfondo.addColorStop(0, "#090B2A");
    sfondo.addColorStop(0.55, "#16134A");
    sfondo.addColorStop(1, "#2A1C62");
    c.fillStyle = sfondo;
    c.fillRect(0, 0, W, H);

    const blu = c.createRadialGradient(W * 0.92, H * 0.96, 0, W * 0.92, H * 0.96, 1000);      // bagliore blu in basso a destra
    blu.addColorStop(0, "rgba(40, 90, 220, .38)");
    blu.addColorStop(1, "rgba(40, 90, 220, 0)");
    c.fillStyle = blu;
    c.fillRect(0, 0, W, H);

    /* puntini */
    for (let i = 0; i < 220; i++) {
      c.globalAlpha = 0.3 + rnd() * 0.6;
      c.fillStyle = "#FFF6E0";
      c.beginPath();
      const x = rnd() * W;
      const y = rnd() * H;
      const raggio = [0.8, 1.1, 1.5, 2][Math.floor(rnd() * 4)];
      c.arc(x, y, raggio, 0, 7);
      c.fill();
    }

    /* stelline del sito, ai lati */
    const stella = new Path2D(STELLA_SITO);
    const colori = ["#FFF6D8", "#FFE59A", "#BFE3FF"];
    for (let k = 0; k < 14; k++) {
      const x = rnd() < 0.5 ? 70 + rnd() * 150 : W - 70 - rnd() * 150;
      c.save();
      c.translate(x, 200 + rnd() * (H - 400));
      const sx = 0.6 + rnd() * 0.6;
      const sy = 0.6 + rnd() * 0.6;
      c.scale(sx, sy);
      c.globalAlpha = 0.85;
      c.fillStyle = colori[Math.floor(rnd() * 3)];
      c.fill(stella);
      c.restore();
    }
    c.globalAlpha = 1;
  }


  /* =================================================================
     4. LE PARTI DELL'ATTESTATO (dall'alto in basso)
     c = contesto del canvas, m = metallo, o = dati, CFG = config.js → attestato
     ================================================================= */

  /* cornice metallica, con un filo di luce all'interno e una stella per angolo */
  function cornice(c, m) {
    arrotondato(c, 34, 34, W - 68, H - 68, 64);
    c.lineWidth = 16;
    c.strokeStyle = diagonale(c, m, 0, 0, W, H);
    c.stroke();
    arrotondato(c, 47, 47, W - 94, H - 94, 52);
    c.lineWidth = 3;
    c.globalAlpha = 0.55;
    c.strokeStyle = diagonale(c, [m[0], m[0], m[1], m[2], m[3]], 0, 0, W, H);
    c.stroke();
    c.globalAlpha = 1;
    for (const [x, y] of [[108, 108], [W - 108, 108], [108, H - 108], [W - 108, H - 108]]) stellaMetallo(c, m, x, y, 50);
  }

  /* intestazione: logo (se si carica) e nome del sito, centrati */
  function intestazione(c, CFG, logo) {
    const testo = CFG.intestazione || "Giochi SAT - ArpaLazio";
    c.font = carattere(600, 32);
    const spazioLogo = logo ? 64 + 18 : 0;
    const largo = spazioLogo + c.measureText(testo).width;
    const x0 = (W - largo) / 2;
    if (logo) {
      c.save();
      arrotondato(c, x0, 100, 64, 64, 14);
      c.fillStyle = "#fff";
      c.fill();
      c.clip();
      const k = Math.min(64 / logo.width, 64 / logo.height);
      c.drawImage(logo, x0 + (64 - logo.width * k) / 2, 100 + (64 - logo.height * k) / 2, logo.width * k, logo.height * k);
      c.restore();
    }
    c.fillStyle = TENUE;
    c.textAlign = "left";
    c.textBaseline = "alphabetic";
    c.fillText(testo, x0 + spazioLogo, 143);
  }

  /* soprannome e titolo */
  function soprannome(c, o) {
    c.textAlign = "center";
    adatta(c, o.nome, 700, 150, 70, 840);
    c.save();
    c.shadowColor = "rgba(0,0,0,.35)";
    c.shadowOffsetY = 5;
    c.fillStyle = CHIARO;
    c.fillText(o.nome, W / 2, 345);
    c.restore();
    c.font = carattere(600, 36);
    c.fillStyle = TENUE;
    c.fillText("Attestato di partecipazione", W / 2, 418);
  }

  /* il satellite costruito, con un alone del colore del metallo */
  function satellite(c, m, o, disegno) {
    const alone = c.createRadialGradient(W / 2, 860, 0, W / 2, 860, 440);
    alone.addColorStop(0, m[2] + "38");
    alone.addColorStop(1, m[2] + "00");
    c.fillStyle = alone;
    c.fillRect(0, 420, W, 880);
    const [pw, ph] = o.proporzioni || [disegno.width, disegno.height];
    const riquadro = [110, 470, 860, 770];         // x, y, larghezza, altezza
    const scala = Math.min(riquadro[2] / pw, riquadro[3] / ph);
    const dw = pw * scala;
    const dh = ph * scala;
    c.drawImage(disegno, riquadro[0] + (riquadro[2] - dw) / 2, riquadro[1] + (riquadro[3] - dh) / 2, dw, dh);
  }

  /* nome del satellite in un riquadro con bordo metallico e due stelle */
  function nomeSatellite(c, m, o, CFG) {
    const testo = (CFG.nomeSatellite || "Satellite – {nome}").replace("{nome}", o.nome);
    adatta(c, testo, 600, 40, 26, 720);
    const bw = c.measureText(testo).width + 96;
    const bx = (W - bw) / 2;
    const by = 1290;
    arrotondato(c, bx, by, bw, 88, 26);
    c.fillStyle = "rgba(20, 18, 63, .9)";
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = diagonale(c, m, bx, by, bx + bw, by + 88);
    c.stroke();
    c.fillStyle = CHIARO;
    c.fillText(testo, W / 2, by + 58);
    stellaMetallo(c, m, bx - 58, by + 44, 34);
    stellaMetallo(c, m, bx + bw + 58, by + 44, 34);
  }

  /* difficoltà e punti, in metallo */
  function difficoltaEPunti(c, m, o) {
    const modalita = "Modalità " + o.nomeDifficolta;
    const misura = adatta(c, modalita, 700, 100, 60, 900);
    c.save();
    c.shadowColor = "rgba(0,0,0,.4)";
    c.shadowOffsetY = 4;
    c.fillStyle = verticale(c, m, 1515 - misura * 0.78, 1515 + misura * 0.05);
    c.fillText(modalita, W / 2, 1515);
    c.restore();

    /* "1.580 punti": il numero in metallo, la parola in chiaro, centrati insieme */
    const numero = Number(o.punti || 0).toLocaleString("it-IT");
    const parola = " punti";
    c.font = carattere(700, 84);
    const w1 = c.measureText(numero).width;
    c.font = carattere(600, 52);
    const w2 = c.measureText(parola).width;
    const px = (W - w1 - w2) / 2;
    c.textAlign = "left";
    c.save();
    c.shadowColor = "rgba(0,0,0,.4)";
    c.shadowOffsetY = 4;
    c.font = carattere(700, 84);
    c.fillStyle = verticale(c, m, 1640 - 66, 1640 + 4);
    c.fillText(numero, px, 1640);
    c.restore();
    c.font = carattere(600, 52);
    c.fillStyle = CHIARO;
    c.fillText(parola, px + w1, 1640);
  }

  /* data e hashtag */
  function dataEHashtag(c, o, CFG) {
    c.textAlign = "center";
    c.fillStyle = TENUE;
    c.font = carattere(500, 32);
    c.fillText((o.data || new Date()).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" }), W / 2, 1748);
    c.font = carattere(600, 32);
    c.fillText(CFG.hashtag || "#giochiSAT", W / 2, 1798);
  }


  /* =================================================================
     5. CREAZIONE DELL'IMMAGINE
     ================================================================= */
  async function crea(o) {
    const CFG = (window.GIOCHISAT_CONFIG || {}).attestato || {};
    const m = METALLI[(CFG.metallo || {})[o.difficolta]] || METALLI.oro;
    const tela = document.createElement("canvas");
    tela.width = W;
    tela.height = H;
    const c = tela.getContext("2d");
    const disegnoSvg = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(o.satellite);

    /* caratteri, logo (facoltativo) e disegno del satellite */
    const [, logo, disegno] = await Promise.all([
      caratteriPronti(),
      immagine(GiochiSAT.url("assets/logo-arpa-lazio.jpg")).catch(() => null),
      immagine(disegnoSvg)
    ]);

    cielo(c, casuale(o.nome));
    cornice(c, m);
    intestazione(c, CFG, logo);
    soprannome(c, o);
    satellite(c, m, o, disegno);
    nomeSatellite(c, m, o, CFG);
    difficoltaEPunti(c, m, o);
    dataEHashtag(c, o, CFG);

    return new Promise((ok, ko) => {
      tela.toBlob((blob) => {
        if (blob) ok({ blob, url: URL.createObjectURL(blob) });
        else ko(new Error("Attestato non creato"));
      }, "image/png");
    });
  }

  window.GiochiSATAttestato = { crea, metalli: METALLI, larghezza: W, altezza: H };
})();
