// Leise Klänge per Web Audio. Alles wird im Browser erzeugt, es gibt keine Tondateien.
const Ton = (function () {
  const SPEICHER = "letzte-glut-ton";
  const Kontext = window.AudioContext || window.webkitAudioContext;
  let an = true;
  let ctx = null;
  let haupt = null;
  let feuer = null;
  let rauschen = null;
  let naechsterSchlag = 0;
  let naechsteAnpassung = 0;

  try {
    an = localStorage.getItem(SPEICHER) !== "aus";
    const gemerkt = Number(localStorage.getItem(`${SPEICHER}-staerke`));
    if (gemerkt > 0 && gemerkt <= 1) CONFIG.lautstaerke = gemerkt;
  } catch { /* Speichern gesperrt: Ton ist an */ }

  // Tiefes Rauschen mit vereinzeltem Knistern, als nahtlose Schleife
  function knistern(sekunden) {
    const rate = ctx.sampleRate;
    const laenge = Math.floor(rate * sekunden);
    const blende = Math.floor(rate * 0.2);
    const roh = new Float32Array(laenge + blende);
    let tief = 0;
    for (let i = 0; i < roh.length; i++) {
      tief = (tief + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      roh[i] = tief * 1.4;
    }
    for (let k = 0; k < sekunden * 7; k++) {
      const ab = Math.floor(Math.random() * (laenge - 2000));
      const dauer = rate * (0.002 + Math.random() * 0.006);
      const laut = 0.1 + Math.random() ** 3 * 0.6;
      for (let i = 0; i < dauer * 5; i++) roh[ab + i] += (Math.random() * 2 - 1) * laut * Math.exp(-i / dauer);
    }
    const puffer = ctx.createBuffer(1, laenge, rate);
    const daten = puffer.getChannelData(0);
    for (let i = 0; i < laenge; i++) {
      const ein = Math.min(1, i / blende);
      daten[i] = roh[i] * ein + (i < blende ? roh[laenge + i] * (1 - ein) : 0);
    }
    return puffer;
  }

  function bauen() {
    ctx = new Kontext();
    haupt = ctx.createGain();
    haupt.gain.value = CONFIG.lautstaerke;
    haupt.connect(ctx.destination);
    rauschen = knistern(6);
    feuer = ctx.createGain();
    feuer.gain.value = 0;
    feuer.connect(haupt);
    const quelle = ctx.createBufferSource();
    quelle.buffer = rauschen;
    quelle.loop = true;
    quelle.connect(feuer);
    quelle.start();
  }

  // Browser erlauben Ton erst nach einer Berührung, deshalb bei jeder Eingabe aufrufen.
  function wecken() {
    if (!an || !Kontext) return;
    if (!ctx) bauen();
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  }

  const bereit = () => an && ctx && ctx.state === "running";

  function klang(hoehe, laut, dauer, spaeter = 0, bis = hoehe, form = "sine") {
    const ab = ctx.currentTime + spaeter;
    const ton = ctx.createOscillator();
    const huelle = ctx.createGain();
    ton.type = form;
    ton.frequency.setValueAtTime(hoehe, ab);
    if (bis !== hoehe) ton.frequency.exponentialRampToValueAtTime(bis, ab + dauer);
    huelle.gain.setValueAtTime(0.0001, ab);
    huelle.gain.exponentialRampToValueAtTime(laut, ab + 0.02);
    huelle.gain.exponentialRampToValueAtTime(0.0001, ab + dauer);
    ton.connect(huelle).connect(haupt);
    ton.start(ab);
    ton.stop(ab + dauer + 0.05);
  }

  function hauch(laut, dauer, von, bis) {
    const quelle = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const huelle = ctx.createGain();
    const ab = ctx.currentTime;
    quelle.buffer = rauschen;
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(von, ab);
    filter.frequency.exponentialRampToValueAtTime(bis, ab + dauer);
    huelle.gain.setValueAtTime(0.0001, ab);
    huelle.gain.exponentialRampToValueAtTime(laut, ab + 0.06);
    huelle.gain.exponentialRampToValueAtTime(0.0001, ab + dauer);
    quelle.connect(filter).connect(huelle).connect(haupt);
    quelle.start(ab, Math.random() * 3);
    quelle.stop(ab + dauer + 0.05);
  }

  // Pentatonische Reihe: Darin klingt jede Kombination ruhig.
  const REIHE = [220, 247.5, 277.2, 330, 370, 440, 495, 554.4, 660, 740, 880];

  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else wecken();
  });

  return {
    wecken,
    istAn: () => an,
    umschalten() {
      an = !an;
      try {
        localStorage.setItem(SPEICHER, an ? "an" : "aus");
      } catch { /* gilt dann bis zum Neuladen */ }
      if (an) wecken();
      if (ctx) haupt.gain.setTargetAtTime(an ? CONFIG.lautstaerke : 0, ctx.currentTime, 0.05);
      return an;
    },
    lautstaerke(wert) {
      CONFIG.lautstaerke = wert;
      try {
        localStorage.setItem(`${SPEICHER}-staerke`, String(wert));
      } catch { /* gilt dann bis zum Neuladen */ }
      if (ctx && an) haupt.gain.setTargetAtTime(wert, ctx.currentTime, 0.05);
    },
    // Mehr getragene Glut klingt höher, wertvollere heller.
    sammeln(stufe, getragen) {
      if (!bereit()) return;
      const hoehe = REIHE[Math.min(3 + stufe + Math.min(getragen, 5), REIHE.length - 1)];
      klang(hoehe, 0.16, 0.5);
      klang(hoehe * 2, 0.04, 0.3, 0.03);
    },
    abliefern(stuecke) {
      if (!bereit()) return;
      for (let i = 0; i < Math.min(stuecke, 4) + 1; i++) klang(REIHE[i * 2], 0.13, 1.1, i * 0.08, REIHE[i * 2], "triangle");
      hauch(0.5, 0.9, 300, 1100);
    },
    entzuenden() {
      if (!bereit()) return;
      [0, 2, 4, 6, 8].forEach((i, n) => klang(REIHE[i], 0.13, 1.6, n * 0.07, REIHE[i], "triangle"));
      hauch(0.8, 1.4, 200, 1600);
    },
    stein(wertvoll) {
      if (!bereit()) return;
      klang(110, 0.22, 0.35, 0, 48, "triangle");
      hauch(0.9, 0.35, 900, 180);
      if (wertvoll) [660, 880, 1108].forEach((hoehe, i) => klang(hoehe, 0.07, 0.5, 0.08 + i * 0.07));
    },
    // Im Intro rauscht der Funke durchs Dunkel.
    flug(dauer) {
      if (!bereit()) return;
      hauch(0.3, dauer, 220, 1100);
    },
    // Ein Schatten taucht auf, frisst vom Feuer oder löst sich auf
    schatten() {
      if (!bereit()) return;
      klang(92, 0.16, 1.1, 0, 62, "triangle");
      klang(97, 0.12, 1.1, 0.05, 66, "triangle");
    },
    gefressen() {
      if (!bereit()) return;
      klang(140, 0.18, 0.5, 0, 55, "triangle");
      hauch(0.7, 0.6, 1400, 250);
    },
    aufgeloest() {
      if (!bereit()) return;
      hauch(0.6, 0.4, 600, 3000);
      klang(440, 0.08, 0.35, 0.04, 660);
    },
    // Eine Nacht ist überstanden
    nacht() {
      if (!bereit()) return;
      [220, 277.2, 330, 440, 554.4].forEach((hoehe, i) => klang(hoehe, 0.12, 1.5, i * 0.12, hoehe, "triangle"));
    },
    pilz() {
      if (!bereit()) return;
      const hoehe = REIHE[6 + Math.floor(Math.random() * 4)];
      klang(hoehe, 0.05, 0.9);
      klang(hoehe * 1.5, 0.02, 0.7, 0.06);
    },
    zischen() {
      if (bereit()) hauch(0.45, 0.5, 3200, 900);
    },
    // Die letzten fünf Sekunden
    tick() {
      if (bereit()) klang(330, 0.07, 0.16, 0, 300, "triangle");
    },
    schub() {
      if (!bereit()) return;
      klang(330, 0.1, 0.35, 0, 880);
      hauch(0.6, 0.6, 500, 2800);
    },
    // Eine verirrte Mini-Flamme schließt sich an (zwei Töne hinauf) und kommt am Feuer an.
    gefunden() {
      if (!bereit()) return;
      klang(660, 0.1, 0.35);
      klang(880, 0.1, 0.5, 0.12);
    },
    angekommen() {
      if (!bereit()) return;
      [440, 554.4, 660].forEach((hoehe, i) => klang(hoehe, 0.09, 0.6, 0.1 + i * 0.09, hoehe, "triangle"));
    },
    feuerAus() {
      if (!bereit()) return;
      klang(185, 0.13, 1.1, 0, 92);
      hauch(0.5, 1.1, 1800, 350);
    },
    erloeschen() {
      if (!bereit()) return;
      klang(247.5, 0.16, 1.4, 0, 82);
      hauch(0.7, 1.3, 2400, 400);
    },
    zeitUm() {
      if (!bereit()) return;
      klang(330, 0.14, 1.2);
      klang(220, 0.14, 1.6, 0.25);
    },
    // naehe: 0 weit weg bis 1 am Feuer, not: 0 genug Licht bis 1 fast erloschen
    stimmen(naehe, not) {
      if (!bereit()) return;
      const jetzt = ctx.currentTime;
      if (jetzt >= naechsteAnpassung) {
        naechsteAnpassung = jetzt + 0.1;
        feuer.gain.setTargetAtTime(0.12 + naehe * 0.45, jetzt, 0.25);
      }
      if (not > 0 && jetzt >= naechsterSchlag) {
        naechsterSchlag = jetzt + 0.95 - not * 0.35;
        klang(130, 0.1 + not * 0.12, 0.22, 0, 85, "triangle");
      }
    }
  };
})();
