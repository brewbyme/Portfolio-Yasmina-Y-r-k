// Spielablauf von „Last Ember“. Alle Zahlen zum Balancing stehen in config.js.

const $ = (id) => document.getElementById(id);
const leinwand = $("feld");
const stift = leinwand.getContext("2d");

// Drei Farben aus config.js. Alles andere sind Mischungen daraus.
const FARBEN = CONFIG.farben;
function mischen(von, nach, anteil) {
  const teile = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const ziel = teile(nach);
  return "#" + teile(von).map((v, i) => Math.round(v + (ziel[i] - v) * anteil).toString(16).padStart(2, "0")).join("");
}
const MISCHUNG = {
  boden: mischen(FARBEN.nacht, FARBEN.glut, 0.07),
  erde: mischen(FARBEN.nacht, FARBEN.creme, 0.17),
  stein: mischen(FARBEN.nacht, FARBEN.glut, 0.27),
  rauch: mischen(FARBEN.nacht, FARBEN.creme, 0.45),
  wasser: mischen(FARBEN.nacht, FARBEN.creme, 0.02),
  schattenRand: mischen(FARBEN.nacht, FARBEN.creme, 0.42),
  // Im Dunkeln nur zu ahnen
  ferneKante: mischen(FARBEN.nacht, FARBEN.creme, 0.13),
  ferne: mischen(FARBEN.nacht, FARBEN.creme, 0.055),
  ufer: mischen(FARBEN.nacht, FARBEN.creme, 0.28),
  fels: mischen(mischen(FARBEN.nacht, FARBEN.glut, 0.2), FARBEN.creme, 0.06),
  felsHell: mischen(mischen(FARBEN.nacht, FARBEN.glut, 0.26), FARBEN.creme, 0.16),
  felsKante: mischen(mischen(FARBEN.nacht, FARBEN.glut, 0.3), FARBEN.creme, 0.32)
};

// ---- Sprache ----

// Übersetzungen stehen in texte.js. Fehlt die Datei (alte Seite im Browser-Speicher), bleibt alles deutsch.
const SPRACHEN = { de: "Deutsch", en: "English", pl: "Polski", es: "Español" };
const SPRACHE = "sprache"; // Derselbe Name wie im Portfolio, damit beide dieselbe Sprache zeigen
let sprache = "de";
let endeTexte = null; // Setzt die Texte nach einer Runde oder Nacht neu, wenn die Sprache wechselt

function txt(deutsch, werte = {}) {
  const muster = (typeof TEXTE !== "undefined" && TEXTE[sprache]?.[deutsch]) || deutsch;
  return muster.replace(/\{(\w+)(?:\?([^}]*))?\}/g, (_, name, formen) => {
    if (!formen) return werte[name];
    const alle = formen.split("|");
    const art = new Intl.PluralRules(sprache).select(werte[name]);
    return art === "one" ? alle[0] : art === "few" ? alle[1] : alle[alle.length - 1];
  });
}

// Alles, was fest in der Seite steht: [Textknoten oder Element, Attribut, deutscher Text]
const festeTexte = [];
if (typeof TEXTE !== "undefined") {
  const lauf = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (lauf.nextNode()) {
    const text = lauf.currentNode.data.trim();
    if (/\p{L}{2}/u.test(text) && !lauf.currentNode.parentElement.closest("script")) festeTexte.push([lauf.currentNode, null, text]);
  }
  for (const art of ["aria-label", "data-info"]) {
    for (const el of document.querySelectorAll(`[${art}]`)) festeTexte.push([el, art, el.getAttribute(art)]);
  }
}

function festeTexteSetzen() {
  document.documentElement.lang = sprache;
  for (const [ziel, art, text] of festeTexte) {
    if (art) ziel.setAttribute(art, txt(text));
    else ziel.data = ziel.data.replace(ziel.data.trim(), () => txt(text));
  }
}

// Eigene Wahl, sonst die Sprache des Browsers, sonst Deutsch
if (typeof TEXTE !== "undefined") {
  let gewaehlt = null;
  try {
    gewaehlt = localStorage.getItem(SPRACHE);
  } catch { /* gesperrt, dann entscheidet der Browser */ }
  const wunsch = [gewaehlt, ...(navigator.languages || [navigator.language])].map((s) => String(s || "").slice(0, 2).toLowerCase());
  sprache = wunsch.find((s) => SPRACHEN[s]) || "de";
  festeTexteSetzen();
}

const TESTMODUS = new URLSearchParams(location.search).get("debug") === "1";
// Die 3 steht für die Regeln mit mehreren Nächten. Ältere Bestwerte wären nicht vergleichbar.
const BESTWERT = "letzte-glut-bestwert-3";
const NAECHTE = "letzte-glut-naechte";
const FUNKE = "letzte-glut-funke";
const STUFE = "letzte-glut-stufe";
const LEVELSTERNE = "letzte-glut-level";
// Fehlt level.js oder der Levelweg (alte Seite im Browser-Speicher), gibt es nur den Endlosmodus.
const LEVELS = typeof LEVEL !== "undefined" && document.getElementById("weg") ? LEVEL.liste : [];

// Spielfeld in Einheiten. Der Ursprung (0, 0) ist die Mitte, also das erste Feuer.
const feld = { halbB: 0, halbH: 0 };
// Umrechnung von Einheiten in Bildschirmpixel
const ansicht = { b: 0, h: 0, faktor: 1, dpr: 1, dprMax: 2 };

const spiel = {
  level: 0, // Nummer des laufenden Levels, 0 = endlose Nächte
  zaehler: { steine: 0, schatten: 0, mini: 0 }, // Für die Ziele der Level
  phase: "start", // "start" | "weg" (Levelweg) | "laeuft" | "wahl" (zwischen zwei Nächten) | "ende"
  nacht: 1,
  gaben: [], // In diesem Lauf gewählte Gaben
  wirkung: { mal: {}, plus: {}, brennen: 1 }, // Was Gaben und Nacht zusammen bewirken
  rekord: false,
  funkenart: "funke",
  zeit: CONFIG.rundenzeit,
  punkte: 0,
  licht: CONFIG.lichtMax,
  funke: { x: 0, y: 0, vx: 0, vy: 0 },
  ziel: { x: 0, y: 0 },
  getragen: [], // Punktwerte der getragenen Glut
  glut: [],
  karte: { ort: null, felsen: [], wasser: [], pilze: [], truemmer: [] },
  verirrte: [], // Mini-Flammen, die noch im Dunkeln warten
  schatten: [], // Angreifer auf dem Weg zu einem Feuer
  schattenPause: 0, // Sekunden, bis der nächste erscheint
  begleiter: [], // Mini-Flammen, die dir gerade folgen
  schub: { flamme: null, pause: 0, rest: 0 }, // rest = Sekunden, die der Schub noch anhält
  feuer: [], // Das erste liegt in der Mitte, die übrigen sind anfangs kalte Feuerstellen.
  maus: false, // Wird mit der Maus gespielt? Dann ist das Ziel als Kreis zu sehen.
  bestwert: 0,
  stufe: "normal",
  endeUm: 0
};

const klemme = (wert, min, max) => Math.min(max, Math.max(min, wert));
// Ein Wert aus config.js, wie er in dieser Nacht mit allen Gaben gilt
const gilt = (name) => CONFIG[name] * (spiel.wirkung.mal[name] ?? 1) + (spiel.wirkung.plus[name] ?? 0);
const summe = (liste) => liste.reduce((a, b) => a + b, 0);

// ---- Spielfeld und Bildschirm ----

// Gleiche Fläche auf jedem Gerät, aber im Seitenverhältnis des Bildschirms
function feldAnpassen() {
  const seiten = klemme(ansicht.b / ansicht.h, CONFIG.seitenMin, CONFIG.seitenMax);
  const halbB = Math.sqrt(CONFIG.feldFlaeche * seiten) / 2;
  if (halbB === feld.halbB) return;
  feld.halbB = halbB;
  feld.halbH = Math.sqrt(CONFIG.feldFlaeche / seiten) / 2;
  bodenStreuen();
}

function groesseAnpassen() {
  const { width, height } = leinwand.getBoundingClientRect();
  if (!width || !height) return;
  ansicht.b = width;
  ansicht.h = height;
  ansicht.dpr = Math.min(window.devicePixelRatio || 1, ansicht.dprMax);
  leinwand.width = ebene.width = Math.round(width * ansicht.dpr);
  leinwand.height = ebene.height = Math.round(height * ansicht.dpr);
  // In einer laufenden Runde bleibt das Feld gleich und wird nur neu eingepasst.
  if (spiel.phase !== "laeuft") {
    feldAnpassen();
    if (spiel.phase === "start") feuerAnlegen();
    glutVerteilen();
  }
  einpassen();
  zeichnen();
}

function einpassen() {
  ansicht.faktor = Math.min(ansicht.b / (feld.halbB * 2), ansicht.h / (feld.halbH * 2));
  // Der Endbildschirm lässt in der Mitte Platz für das Feuer.
  $("ende").style.setProperty("--feuer", `${feuerraum() * 2}px`);
}

// ---- Feuer ----

// brennt:    Sekunden, bis es aus ist (0 = kalt)
// gesammelt: Punkte Glut, die auf einer kalten Stelle schon liegen
// Der Rest ist nur fürs Bild: groesse läuft weich hinterher, auf ist das Auflodern.
function neuesFeuer(x, y, brennt) {
  return { x, y, brennt, gesammelt: 0, groesse: brennt / CONFIG.feuerMax, auf: 0, da: brennt ? 1 : 0, helfer: [] };
}

function feuerAnlegen() {
  spiel.feuer = [neuesFeuer(0, 0, CONFIG.feuerStart)];
  if (introDunkel()) Object.assign(spiel.feuer[0], { da: 0, groesse: 0 });
  if (spiel.phase !== "laeuft") return;
  if (spiel.level) {
    // Stellen am Rand rücken so weit herein, dass Steinkreis und Flamme ganz zu sehen sind.
    const rand = 66;
    for (const { x, y } of planStellen("F")) {
      spiel.feuer.push(neuesFeuer(klemme(x, rand - feld.halbB, feld.halbB - rand), klemme(y, rand - feld.halbH, feld.halbH - rand), 0));
    }
    return;
  }
  // Die Stellen liegen sich gegenüber, entlang der langen Seite und jede Runde etwas anders.
  const quer = feld.halbB > feld.halbH;
  const seitlich = Math.min(feld.halbB, feld.halbH) * (0.1 + Math.random() * 0.45) * (Math.random() < 0.5 ? -1 : 1);
  const weit = Math.min(CONFIG.stelleAbstand, Math.max(feld.halbB, feld.halbH) - CONFIG.feuerZone);
  const laengs = Math.sqrt(Math.max(weit * weit - seitlich * seitlich, 0));
  for (const seite of [1, -1].slice(0, CONFIG.stellen)) {
    const [x, y] = quer ? [laengs * seite, seitlich * seite] : [seitlich * seite, laengs * seite];
    spiel.feuer.push(neuesFeuer(x, y, 0));
  }
}

// ---- Landschaft ----

const levelPlan = () => LEVELS[spiel.level - 1];

// Alle Felder eines Plans mit einem dieser Zeichen. Auf breiten Feldern liegt der Plan quer.
function planStellen(zeichen) {
  const { karte } = levelPlan();
  const quer = feld.halbB > feld.halbH;
  const stellen = [];
  karte.forEach((reihe, r) => [...reihe].forEach((z, s) => {
    if (!zeichen.includes(z)) return;
    const kurz = ((s + 0.5) / reihe.length) * 2 - 1;
    const lang = ((r + 0.5) / karte.length) * 2 - 1;
    stellen.push({ x: (quer ? lang : kurz) * feld.halbB, y: (quer ? kurz : lang) * feld.halbH, z, r, s });
  }));
  return stellen;
}

function karteAusPlan() {
  const karte = { ort: null, felsen: [], wasser: [], pilze: [], truemmer: [] };
  spiel.karte = karte;
  const steine = { o: [25, [0]], O: [36, [0, 0]], A: [31, [2, 1]], M: [29, []] };
  for (const { x, y, z, r, s } of planStellen("oOAM")) {
    const [radius, inhalt] = steine[z];
    // Etwas aus der Reihe und verschieden groß, damit der Plan nicht wie ein Raster aussieht.
    // Bei jedem Versuch gleich, und so wenig, dass Mauern dicht und Durchgänge offen bleiben.
    const zufall = (n) => Math.abs(Math.sin(r * 12.9 + s * 78.2 + n * 37.7) * 43758.5) % 1;
    const stein = { x: x + zufall(1) * 10 - 5, y: y + zufall(2) * 10 - 5 };
    // Neben einer Feuerstelle sind die Steine kleiner, damit sie nicht in ihr liegen.
    const frei = Math.min(...spiel.feuer.map((f) => Math.hypot(f.x - stein.x, f.y - stein.y) - 46));
    karte.felsen.push({ ...stein, r: klemme(radius * (0.86 + zufall(3) * 0.1), 14, Math.max(frei, 14)), dreh: r * 2.3 + s * 1.7, hitze: 0, flamme: z === "M", ader: z === "A", inhalt });
  }
  const wasser = planStellen("~");
  for (const w of wasser) {
    karte.wasser.push({ x: w.x, y: w.y, r: 38, teich: (w.r + w.s) % 3 === 0 });
    // Nachbarn verbinden, damit aus den Feldern ein Ufer ohne Lücken wird
    for (const n of wasser) {
      if ((n.r === w.r && n.s === w.s + 1) || (n.s === w.s && n.r === w.r + 1)) karte.wasser.push({ x: (w.x + n.x) / 2, y: (w.y + n.y) / 2, r: 36 });
    }
  }
  for (const { x, y } of planStellen("p")) karte.pilze.push({ x, y, r: 8, rest: 0, an: 0 });
}

function karteAnlegen() {
  if (spiel.level) return karteAusPlan();
  const alle = CONFIG.orte ?? [];
  const orte = alle.filter((o) => o !== spiel.karte.ort || alle.length === 1);
  const ort = orte[Math.floor(Math.random() * orte.length)];
  const karte = { ort, felsen: [], wasser: [], pilze: [], truemmer: [] };
  spiel.karte = karte;
  if (!ort) return;
  if (ort.bach) bachAnlegen(karte);
  for (let i = 0; i < ort.teiche; i++) {
    const teich = kartenplatz(45 + Math.random() * 25, 30);
    if (!teich) continue;
    // Drei Kreise ineinander ergeben ein unregelmäßiges Ufer.
    const winkel = Math.random() * Math.PI * 2;
    karte.wasser.push({ ...teich, teich: true });
    for (const dreh of [0, 2.4]) {
      karte.wasser.push({
        x: teich.x + Math.cos(winkel + dreh) * teich.r * 0.6,
        y: teich.y + Math.sin(winkel + dreh) * teich.r * 0.6,
        r: teich.r * 0.7
      });
    }
  }
  const mehr = (CONFIG.nachtFelsen || 0) * Math.min(spiel.nacht - 1, 5);
  for (let i = 0; i < ort.felsen + mehr; i++) {
    const fels = kartenplatz(20 + Math.random() * 20, 42);
    if (!fels) continue;
    const flamme = Math.random() < CONFIG.steinFlamme;
    const ader = !flamme && Math.random() < CONFIG.steinSchatz;
    // inhalt: Nummern der Glutsorten in config.js, 0 ist die kleinste
    karte.felsen.push({ ...fels, dreh: Math.random() * Math.PI * 2, hitze: 0, flamme, ader, inhalt: flamme ? [] : ader ? [2, 1] : fels.r > 30 ? [0, 0] : [0] });
  }
  for (let i = 0; i < ort.pilze; i++) {
    const pilz = kartenplatz(8, 24, 100);
    if (pilz) karte.pilze.push({ ...pilz, rest: 0, an: 0 });
  }
}

// Sucht Platz für einen Kreis. Rund um die Mitte bleibt es frei, damit die erste Glut
// erreichbar ist. luft: Abstand zu allem anderen, damit der Funke überall durchpasst.
function kartenplatz(r, luft, mitte = 185) {
  const { felsen, wasser, pilze } = spiel.karte;
  for (let versuch = 0; versuch < 200; versuch++) {
    const x = (Math.random() * 2 - 1) * (feld.halbB - r - luft);
    const y = (Math.random() * 2 - 1) * (feld.halbH - r - luft);
    if (Math.hypot(x, y) < mitte + r) continue;
    if (spiel.feuer.some((f) => Math.hypot(f.x - x, f.y - y) < CONFIG.feuerZone + r + 30)) continue;
    if ([...felsen, ...wasser, ...pilze].some((k) => Math.hypot(k.x - x, k.y - y) < k.r + r + luft)) continue;
    return { x, y, r };
  }
  return null;
}

// Eine Kette aus Kreisen zwischen der Mitte und einer Feuerstelle, mit einer Lücke als Furt
function bachAnlegen(karte) {
  const quer = feld.halbB > feld.halbH;
  const breite = Math.min(feld.halbB, feld.halbH);
  const seite = Math.random() < 0.5 ? -1 : 1;
  const furt = (Math.random() * 1.2 - 0.6) * breite;
  const welle = Math.random() * 6;
  for (let s = -breite - 20; s <= breite + 20; s += 16) {
    if (Math.abs(s - furt) < 58) continue;
    const l = seite * (208 + Math.sin(s / 70 + welle) * 9);
    const r = 22 + Math.sin(s / 37 + welle) * 4;
    karte.wasser.push(quer ? { x: l, y: s, r } : { x: s, y: l, r });
  }
}

const imWasser = (p) => spiel.karte.wasser.some((w) => Math.hypot(w.x - p.x, w.y - p.y) < w.r);

// Schiebt p aus einem Felsen heraus. Liegt das Ziel dahinter, kommt die Richtung zurück,
// in der es außen herum am kürzesten ist.
function ausweichen(p, radius, ziel) {
  for (const k of spiel.karte.felsen) {
    const weg = Math.hypot(p.x - k.x, p.y - k.y) || 0.01;
    const nah = k.r + radius;
    if (weg >= nah) continue;
    const nx = (p.x - k.x) / weg;
    const ny = (p.y - k.y) / weg;
    p.x = k.x + nx * nah;
    p.y = k.y + ny * nah;
    const zx = ziel.x - p.x;
    const zy = ziel.y - p.y;
    const dahinter = nx * zx + ny * zy < 0 && Math.hypot(ziel.x - k.x, ziel.y - k.y) > nah;
    const seite = -ny * zx + nx * zy < 0 ? -1 : 1;
    return { nx, ny, tx: -ny * seite, ty: nx * seite, dahinter, stein: k };
  }
  return null;
}

// Drückt der Funke gegen einen Stein, auf den er zielt, wird der Stein heiß und zerspringt.
function steineErhitzen(dt) {
  if (!CONFIG.steinDauer) return;
  const f = spiel.funke;
  for (const k of [...spiel.karte.felsen]) {
    const beruehrt = Math.hypot(k.x - f.x, k.y - f.y) < k.r + CONFIG.funkeRadius + 5;
    const gemeint = Math.hypot(k.x - spiel.ziel.x, k.y - spiel.ziel.y) < k.r + 6;
    if (!beruehrt || !gemeint) {
      k.hitze = Math.max(0, k.hitze - dt * 0.4);
      continue;
    }
    k.hitze += (dt * 28) / (gilt("steinDauer") * k.r);
    spiel.licht -= gilt("steinVerlust") * dt;
    if (Math.random() < dt * 30) funkenregen((f.x + k.x) / 2, (f.y + k.y) / 2, 1, 130);
    if (k.hitze >= 1) steinZerbrechen(k);
  }
}

function steinZerbrechen(k) {
  const { karte } = spiel;
  karte.felsen = karte.felsen.filter((x) => x !== k);
  spiel.zaehler.steine += 1;
  k.inhalt.forEach((stufe, i) => {
    const winkel = k.dreh + i * 2.6;
    const weg = k.inhalt.length > 1 ? 20 : 0;
    spiel.glut.push({ x: k.x + Math.cos(winkel) * weg, y: k.y + Math.sin(winkel) * weg, sorte: CONFIG.glut[stufe], lose: true });
  });
  if (k.flamme && CONFIG.helferBrennt) spiel.verirrte.push(neuerHelfer(k.x, k.y));
  // Kiesel bleiben liegen, Brocken fliegen
  for (let i = 0; i < 7; i++) {
    const winkel = k.dreh + i * 0.9;
    const weg = k.r * (0.5 + (i % 3) * 0.3);
    karte.truemmer.push({ x: k.x + Math.cos(winkel) * weg, y: k.y + Math.sin(winkel) * weg, r: k.r * (0.08 + (i % 4) * 0.035) });
    if (!wenigBewegung.matches) teilchen(k.x, k.y, Math.cos(winkel) * 170, Math.sin(winkel) * 170 - 40, 0.7, k.r * 0.16, MISCHUNG.felsKante);
  }
  funkenregen(k.x, k.y, k.ader || k.flamme ? 34 : 18, 230);
  stimmung.beben = 1;
  Ton.stein?.(k.ader || k.flamme);
}

// ---- Schatten ----

function schattenBewegen(dt) {
  const spaeter = spiel.nacht - CONFIG.schattenAb;
  if (!CONFIG.schattenMax || !(spaeter >= 0)) return;
  spiel.schattenPause -= dt;
  const hoechstens = CONFIG.schattenMax + Math.floor(spaeter * CONFIG.schattenMehr);
  if (spiel.schatten.length < hoechstens && spiel.schattenPause <= 0) {
    spiel.schatten.push(neuerSchatten());
    // Dürfen es mehr sein, folgen sie auch dichter aufeinander.
    spiel.schattenPause = CONFIG.schattenPause / hoechstens;
    Ton.schatten?.();
  }
  const f = spiel.funke;
  spiel.schatten = spiel.schatten.filter((s) => {
    s.alter += dt;
    if (Math.hypot(s.x - f.x, s.y - f.y) < CONFIG.schattenRadius + CONFIG.funkeRadius) {
      schattenAufloesen(s);
      spiel.zaehler.schatten += 1;
      return false;
    }
    // Erst wählt er das schwächste Feuer, dann bleibt er dabei, solange es brennt.
    if (!(s.ziel?.brennt > 0)) s.ziel = brennende().sort((a, b) => a.brennt - b.brennt)[0];
    if (!s.ziel) return true;
    const weg = Math.hypot(s.ziel.x - s.x, s.ziel.y - s.y) || 1;
    if (weg < CONFIG.feuerRadius) {
      s.ziel.brennt = Math.max(0.01, s.ziel.brennt - CONFIG.schattenFrisst);
      rauchen(s.ziel.x, s.ziel.y - 10, 16);
      Ton.gefressen?.();
      return false;
    }
    const lauf = CONFIG.schattenTempo * dt;
    s.x += ((s.ziel.x - s.x) / weg) * lauf;
    s.y += ((s.ziel.y - s.y) / weg) * lauf;
    const fels = ausweichen(s, CONFIG.schattenRadius * 0.7, s.ziel);
    if (fels?.dahinter) {
      s.x += fels.tx * lauf;
      s.y += fels.ty * lauf;
    }
    return true;
  });
}

// Am Rand des Feldes, möglichst weit weg vom Funken
function neuerSchatten() {
  const b = feld.halbB - 10;
  const h = feld.halbH - 10;
  const stellen = Array.from({ length: 6 }, () => {
    const seite = Math.random() < 0.5 ? -1 : 1;
    const quer = Math.random() * 2 - 1;
    return Math.random() < h / (b + h) ? { x: seite * b, y: quer * h } : { x: quer * b, y: seite * h };
  });
  const { x, y } = stellen.sort((p, q) => abstandZu(q) - abstandZu(p))[0];
  return { x, y, alter: 0, ziel: null };
}

function schattenAufloesen(s) {
  const mitSchub = spiel.schub.rest > 0;
  if (!mitSchub) spiel.licht -= gilt("schattenLicht");
  // Was er unterwegs verschluckt hat, bleibt liegen. Mit Schub ist es mehr.
  spiel.glut.push({ x: s.x, y: s.y, sorte: CONFIG.glut[mitSchub ? 1 : 0], lose: true });
  rauchen(s.x, s.y, 14);
  funkenregen(s.x, s.y, mitSchub ? 26 : 12, 190);
  stimmung.beben = Math.max(stimmung.beben, 0.6);
  Ton.aufgeloest?.();
}

function pilzeWecken(dt) {
  for (const p of spiel.karte.pilze) {
    p.rest = Math.max(0, p.rest - dt);
    if (Math.hypot(p.x - spiel.funke.x, p.y - spiel.funke.y) > 46) continue;
    if (!p.rest) {
      Ton.pilz?.();
      funkenregen(p.x, p.y, 5, 60);
    }
    p.rest = CONFIG.pilzDauer;
  }
}

const brennende = () => spiel.feuer.filter((f) => f.brennt > 0);
const abstandZu = (f) => Math.hypot(spiel.funke.x - f.x, spiel.funke.y - f.y);

function naechstesFeuer() {
  return brennende().reduce((nah, f) => (!nah || abstandZu(f) < abstandZu(nah) ? f : nah), null);
}

function abliefern(feuer) {
  const wert = summe(spiel.getragen);
  const stuecke = spiel.getragen.length;
  let entzuendet = false;
  if (feuer.brennt > 0) {
    feuer.brennt = Math.min(CONFIG.feuerMax, feuer.brennt + wert * gilt("feuerJePunkt"));
  } else {
    feuer.gesammelt += wert;
    entzuendet = feuer.gesammelt >= CONFIG.zuendenAb;
    if (entzuendet) {
      const uebrig = feuer.gesammelt - CONFIG.zuendenAb;
      feuer.brennt = Math.min(CONFIG.feuerMax, CONFIG.feuerNeu + uebrig * gilt("feuerJePunkt"));
      feuer.gesammelt = 0;
    }
  }
  const faktor = Math.max(1, brennende().length);
  spiel.punkte += wert * faktor;
  spiel.getragen = [];

  stimmung.gutschrift = { text: `+${wert}${faktor > 1 ? ` x${faktor}` : ""}`, x: feuer.x, y: feuer.y, alter: 0 };
  if (feuer.brennt > 0) feuer.auf = entzuendet ? 1 : klemme(0.4 + wert * 0.04, 0, 1);
  funkenregen(feuer.x, feuer.y - 10, entzuendet ? 60 : Math.min(14 + wert * 2, 50), entzuendet ? 260 : 190);
  if (entzuendet) Ton.entzuenden();
  else Ton.abliefern(stuecke);
}

function feuerBrennen(dt) {
  for (const f of spiel.feuer) {
    if (f.brennt <= 0) continue;
    f.brennt -= dt * spiel.wirkung.brennen;
    if (f.brennt > 0) continue;
    f.brennt = 0;
    for (const h of f.helfer) rauchen(h.x, h.y, 4);
    f.helfer = [];
    rauchen(f.x, f.y);
    Ton.feuerAus();
  }
}

// ---- Mini-Flammen ----

// Die nächste kleine Glut, die noch keine andere Mini-Flamme ansteuert. Das allererste
// Stück der Runde bleibt liegen, damit es dir den Anfang zeigt.
function glutFuerHelfer(feuer) {
  const vergeben = spiel.feuer.flatMap((f) => f.helfer.map((h) => h.ziel));
  let beste = null;
  let kuerzeste = Infinity;
  for (const g of spiel.glut) {
    if (g.sorte !== CONFIG.glut[0] || g.erste || vergeben.includes(g)) continue;
    const weg = Math.hypot(g.x - feuer.x, g.y - feuer.y);
    if (weg < kuerzeste) [beste, kuerzeste] = [g, weg];
  }
  return beste;
}

function helferBewegen(dt) {
  if (!CONFIG.helferBrennt) return;
  for (const feuer of brennende()) {
    if (!feuer.helfer.length) feuer.helfer.push(neuerHelfer(feuer.x, feuer.y + 42, CONFIG.helferPause));
    feuer.helfer.forEach((h, i) => helferArbeiten(feuer, h, (i - (feuer.helfer.length - 1) / 2) * 24, dt));
  }
}

function neuerHelfer(x, y, pause = 0) {
  return { x, y, traegt: false, ziel: null, pause, alter: 0 };
}

// seitlich: Platz am Feuer, damit mehrere nebeneinander stehen
function helferArbeiten(feuer, h, seitlich, dt) {
  h.alter += dt;
  h.pause -= dt;
  if (h.pause > 0) return;
  // Hast du ihr die Glut weggeschnappt, sucht sie sich eine neue.
  if (!h.traegt && !spiel.glut.includes(h.ziel)) h.ziel = glutFuerHelfer(feuer);
  const nach = h.traegt ? { x: feuer.x + seitlich, y: feuer.y + 42 } : h.ziel;
  if (!nach) return;
  const weg = Math.hypot(nach.x - h.x, nach.y - h.y);
  const lauf = CONFIG.helferTempo * dt;
  if (weg > lauf) {
    h.x += ((nach.x - h.x) / weg) * lauf;
    h.y += ((nach.y - h.y) / weg) * lauf;
    const fels = ausweichen(h, 8, nach);
    if (fels?.dahinter) {
      h.x += fels.tx * lauf;
      h.y += fels.ty * lauf;
    }
  } else if (h.traegt) {
    feuer.brennt = Math.min(CONFIG.feuerMax, feuer.brennt + gilt("helferBrennt"));
    feuer.auf = Math.max(feuer.auf, 0.12);
    h.traegt = false;
    h.pause = CONFIG.helferPause;
  } else {
    spiel.glut[spiel.glut.indexOf(h.ziel)] = neueGlut(h.ziel.sorte);
    h.ziel = null;
    h.traegt = true;
  }
}

function verirrteVerteilen() {
  if (!CONFIG.helferBrennt) return;
  if (spiel.level) {
    spiel.verirrte = planStellen("v").map(({ x, y }, i) => ({ ...neuerHelfer(x, y), alter: i * 1.3 }));
    return;
  }
  for (let i = 0; i < CONFIG.verirrte; i++) {
    const { x, y } = platzSuchen(CONFIG.verirrteAb);
    spiel.verirrte.push({ ...neuerHelfer(x, y), alter: i * 1.3 });
  }
}

// Verirrte folgen dir, sobald du sie berührst, und bleiben am nächsten brennenden Feuer.
function verirrteBewegen(dt, feuer) {
  const f = spiel.funke;
  for (const v of spiel.verirrte) v.alter += dt;
  const gefunden = spiel.verirrte.filter((v) => Math.hypot(v.x - f.x, v.y - f.y) <= CONFIG.funkeRadius + 14 + gilt("sammelHilfe"));
  for (const v of gefunden) {
    spiel.verirrte.splice(spiel.verirrte.indexOf(v), 1);
    spiel.begleiter.push(v);
    funkenregen(v.x, v.y, 16, 120);
    Ton.gefunden();
  }
  spiel.begleiter.forEach((h, i) => {
    h.alter += dt;
    const weg = Math.hypot(f.x - h.x, f.y - h.y);
    const zuWeit = weg - (34 + i * 20);
    if (zuWeit <= 0) return;
    const anteil = (zuWeit / weg) * (1 - Math.exp(-9 * dt));
    h.x += (f.x - h.x) * anteil;
    h.y += (f.y - h.y) * anteil;
    ausweichen(h, 8, f);
  });
  if (!spiel.begleiter.length || !(feuer?.brennt > 0)) return;
  for (const h of spiel.begleiter) feuer.helfer.push(Object.assign(h, { pause: 0.4 }));
  spiel.zaehler.mini += spiel.begleiter.length;
  spiel.begleiter = [];
  feuer.auf = Math.max(feuer.auf, 0.5);
  Ton.angekommen();
}

// ---- Schubflamme ----

function schubBewegen(dt) {
  if (!CONFIG.schubDauer) return;
  const s = spiel.schub;
  const f = spiel.funke;
  if (s.rest > 0) s.rest = Math.max(0, s.rest - dt);
  else if (!s.flamme) s.pause -= dt;
  if (!s.flamme && s.pause <= 0) s.flamme = { ...platzSuchen(CONFIG.schubAb), alter: 0 };
  if (!s.flamme) return;
  s.flamme.alter += dt;
  if (Math.hypot(s.flamme.x - f.x, s.flamme.y - f.y) > CONFIG.funkeRadius + 16 + gilt("sammelHilfe")) return;
  funkenregen(s.flamme.x, s.flamme.y, 22, 200);
  Object.assign(s, { flamme: null, pause: CONFIG.schubPause, rest: gilt("schubDauer") });
  Ton.schub();
}

// ---- Glut ----

function neueGlut(sorte) {
  const naechste = CONFIG.glut[CONFIG.glut.indexOf(sorte) + 1];
  return { ...platzSuchen(sorte.abstand, naechste?.abstand), sorte };
}

// Freier Platz, der mindestens ab und höchstens bis Einheiten von der Mitte entfernt liegt
function platzSuchen(ab, bis = Infinity) {
  const belegt = [...spiel.glut, ...spiel.verirrte, spiel.schub.flamme].filter(Boolean);
  const b = feld.halbB - CONFIG.randAbstand;
  const h = feld.halbH - CONFIG.randAbstand;
  let x = 0;
  let y = 0;
  // Zufällig würfeln, bis der Platz passt. Die Grenze schützt vor einer Endlosschleife,
  // falls config.js zu viel Glut für zu wenig Platz verlangt.
  const hindernisse = [...spiel.karte.felsen, ...spiel.karte.wasser];
  for (let versuch = 0; versuch < 400; versuch++) {
    x = (Math.random() * 2 - 1) * b;
    y = (Math.random() * 2 - 1) * h;
    const weg = Math.hypot(x, y);
    const frei = belegt.every((g) => Math.hypot(g.x - x, g.y - y) >= CONFIG.glutAbstand);
    const nebenFeuer = spiel.feuer.some((f) => Math.hypot(f.x - x, f.y - y) < CONFIG.feuerZone + 25);
    const versperrt = hindernisse.some((k) => Math.hypot(k.x - x, k.y - y) < k.r + 24);
    if (weg >= ab && weg < bis && frei && !nebenFeuer && !versperrt) return { x, y };
  }
  // Notlösung: in dieselbe Richtung auf den Mindestabstand setzen
  const winkel = Math.atan2(y, x);
  return {
    x: klemme(Math.cos(winkel) * ab, -b, b),
    y: klemme(Math.sin(winkel) * ab, -h, h)
  };
}

// Das erste Stück liegt nah am Feuer und fast auf dem Weg zum Zeiger. So bleibt es im
// Licht, egal wohin der Funke startet, und eingesammelt wird es trotzdem nicht von allein.
function ersteGlut() {
  const { x, y } = spiel.ziel;
  const richtung = Math.hypot(x, y) > 1 ? Math.atan2(y, x) : Math.random() * Math.PI * 2;
  const seite = Math.random() < 0.5 ? -0.4 : 0.4;
  // Liegt dort ein Stein oder Wasser, wandert das Stück um das Feuer herum.
  const frei = (w) => ![...spiel.karte.felsen, ...spiel.karte.wasser].some((k) => Math.hypot(k.x - Math.cos(w) * CONFIG.ersteGlut, k.y - Math.sin(w) * CONFIG.ersteGlut) < k.r + 20);
  const winkel = Array.from({ length: 16 }, (_, i) => richtung + seite * (i + 1)).find(frei) ?? richtung + seite;
  const sorte = CONFIG.glut[0];
  return { x: Math.cos(winkel) * CONFIG.ersteGlut, y: Math.sin(winkel) * CONFIG.ersteGlut, sorte, erste: true };
}

function glutVerteilen() {
  spiel.glut = [ersteGlut()];
  glutAngleichen();
}

// Fehlende Glut ergänzen und überzählige entfernen, je Sorte
function glutAngleichen() {
  for (const sorte of CONFIG.glut) {
    const soll = Math.round(sorte.anzahl * CONFIG.glutMenge);
    const da = spiel.glut.filter((g) => g.sorte === sorte && !g.lose);
    for (let i = da.length; i < soll; i++) spiel.glut.push(neueGlut(sorte));
    const zuViel = da.slice(soll);
    if (zuViel.length) spiel.glut = spiel.glut.filter((g) => !zuViel.includes(g));
  }
}

// ---- Runde ----

function phaseSetzen(phase) {
  spiel.phase = phase;
  stimmung.schriftAlter = 0;
  stimmung.flug = false;
  stimmung.funkeDa = 0;
  stimmung.spur = [];
  document.body.dataset.phase = phase;
  document.body.dataset.modus = spiel.level ? "level" : "endlos";
  if ($("weg")) $("weg").hidden = phase !== "weg";
  $("ende").hidden = phase !== "ende";
  if ($("wahl")) $("wahl").hidden = phase !== "wahl";
  einpassen();
}

// Jede Stufe hat ihren eigenen Bestwert.
const bestwertName = () => (spiel.stufe === "normal" ? BESTWERT : `${BESTWERT}-${spiel.stufe}`);
const bestwerte = {}; // Ersatz, falls der Browser das Speichern verbietet

function bestwertLaden() {
  spiel.bestwert = bestwerte[spiel.stufe] || 0;
  try {
    spiel.bestwert = Math.max(spiel.bestwert, Math.floor(Number(localStorage.getItem(bestwertName()))) || 0);
  } catch { /* gilt dann bis zum Neuladen */ }
}

// ---- Schwierigkeit ----

// Die Werte von „Normal“, damit eine Stufe die vorige sauber ablöst
const GRUNDWERTE = {};
for (const werte of Object.values(CONFIG.stufen)) {
  for (const name of Object.keys(werte)) GRUNDWERTE[name] = CONFIG[name];
}
if (LEVELS.length) {
  for (const werte of [LEVEL.basis, ...LEVELS.map((l) => l.werte ?? {})]) {
    for (const name of Object.keys(werte)) GRUNDWERTE[name] = CONFIG[name];
  }
}

function stufeSetzen(stufe) {
  if (!Object.hasOwn(CONFIG.stufen, stufe)) stufe = "normal";
  spiel.stufe = stufe;
  Object.assign(CONFIG, GRUNDWERTE, CONFIG.stufen[stufe]);
  bestwertLaden();
  for (const knopf of document.querySelectorAll("[data-stufe]")) {
    knopf.setAttribute("aria-pressed", String(knopf.dataset.stufe === stufe));
    if (knopf.dataset.stufe === stufe && $("stufen-info")) $("stufen-info").textContent = knopf.dataset.info;
  }
  // Nur der Testmodus (debug.js) hört darauf.
  window.dispatchEvent(new CustomEvent("stufe-neu"));
}

function stufeWaehlen(stufe) {
  if (spiel.phase === "laeuft" || stufe === spiel.stufe) return;
  stufeSetzen(stufe);
  if (spiel.phase === "start") feuerAnlegen();
  else {
    endeTexte = () => {
      $("einheit").textContent = txt("{n?Punkt|Punkte}", { n: spiel.punkte });
      $("bestwert").textContent = txt("Bestwert {n}", { n: spiel.bestwert });
    };
    endeTexte();
  }
  try {
    localStorage.setItem(STUFE, stufe);
  } catch { /* gilt dann bis zum Neuladen */ }
}

function stufeLaden() {
  let stufe = "normal";
  try {
    stufe = localStorage.getItem(STUFE) || stufe;
  } catch { /* dann eben normal */ }
  stufeSetzen(stufe);
}

// Im Testmodus zählt kein Bestwert, sonst würden leichtere Regler ihn verfälschen.
function bestwertPruefen() {
  if (TESTMODUS || spiel.punkte <= spiel.bestwert) return false;
  spiel.bestwert = bestwerte[spiel.stufe] = spiel.punkte;
  try {
    localStorage.setItem(bestwertName(), String(spiel.punkte));
  } catch { /* gilt dann bis zum Neuladen */ }
  return true;
}

// Endlose Nächte
function starten(zeiger) {
  if (spiel.level) {
    spiel.level = 0;
    stufeSetzen(spiel.stufe);
  }
  spiel.punkte = 0;
  spiel.nacht = 1;
  spiel.gaben = [];
  spiel.rekord = false;
  nachtBeginnen(zeiger);
}

// Gaben und Schwierigkeit der Nacht zusammenrechnen, siehe gilt()
function wirkungBerechnen() {
  const mal = {};
  const plus = {};
  for (const gabe of spiel.gaben) {
    for (const [name, wert] of Object.entries(gabe.mal || {})) mal[name] = (mal[name] ?? 1) * wert;
    for (const [name, wert] of Object.entries(gabe.plus || {})) plus[name] = (plus[name] ?? 0) + wert;
  }
  const spaeter = spiel.nacht - 1;
  mal.lichtVerlust = (mal.lichtVerlust ?? 1) * (1 + (CONFIG.nachtLicht || 0) * spaeter);
  spiel.wirkung = { mal, plus, brennen: 1 + (CONFIG.nachtFeuer || 0) * spaeter };
}

function nachtBeginnen(zeiger) {
  wirkungBerechnen();
  feldAnpassen();
  phaseSetzen("laeuft");
  spiel.zeit = CONFIG.rundenzeit;
  spiel.licht = gilt("lichtMax");
  spiel.funke = { x: 0, y: 0, vx: 0, vy: 0 };
  spiel.ziel = { x: 0, y: 0 };
  if (zeiger) zielSetzen(zeiger);
  spiel.getragen = [];
  spiel.zaehler = { steine: 0, schatten: 0, mini: 0 };
  spiel.verirrte = [];
  spiel.schatten = [];
  spiel.schattenPause = 5;
  spiel.begleiter = [];
  spiel.schub = { flamme: null, pause: 3, rest: 0 };
  feuerAnlegen();
  karteAnlegen();
  glutVerteilen();
  verirrteVerteilen();
  stimmung.gutschrift = { text: spiel.level ? txt("Level {n}", { n: spiel.level }) : txt("Nacht {n}", { n: spiel.nacht }), x: 0, y: 0, alter: 0, dauer: 2.2 };
}

// ---- Zwischen zwei Nächten ----

function nachtGeschafft() {
  // Was der Funke noch trägt, nimmt er mit. Vervielfacht wird nur, was am Feuer ankommt.
  spiel.punkte += summe(spiel.getragen);
  spiel.getragen = [];
  if (bestwertPruefen()) spiel.rekord = true;
  const neuer = naechteMerken(spiel.nacht);
  phaseSetzen("wahl");
  Ton.nacht?.();
  funkenregen(0, -10, 50, 240);
  spiel.feuer[0].auf = 1;
  const offen = CONFIG.gaben.filter((g) => (!g.nurMit || CONFIG[g.nurMit]) && spiel.gaben.filter((x) => x === g).length < CONFIG.gabenMax);
  const auswahl = [];
  while (offen.length && auswahl.length < 3) auswahl.push(...offen.splice(Math.floor(Math.random() * offen.length), 1));
  if (!auswahl.length) return gabeNehmen(null);
  spiel.auswahl = auswahl;
  endeTexte = () => {
    $("wahl-titel").textContent = txt("Nacht {n} geschafft", { n: spiel.nacht });
    $("wahl-info").textContent = neuer ? txt("Neuer Funke: {f}. Wähle eine Gabe.", { f: txt(neuer) }) : txt("Wähle eine Gabe für die nächste Nacht.");
    $("ansage").textContent = `${$("wahl-titel").textContent}, ${txt("{n} {n?Punkt|Punkte}", { n: spiel.punkte })}. ${$("wahl-info").textContent}`;
    $("gaben").replaceChildren(...auswahl.map(gabeAlsKnopf));
  };
  endeTexte();
}

function gabeAlsKnopf(gabe) {
  const knopf = document.createElement("button");
  knopf.type = "button";
  knopf.className = "gabe";
  const stufe = spiel.gaben.filter((x) => x === gabe).length;
  knopf.innerHTML = `${bildAusKreisen(GABENBILDER[gabe.bild] || GABENBILDER.licht)}<b></b><span></span>`;
  knopf.querySelector("b").textContent = txt(gabe.name) + (stufe ? ` ${stufe + 1}` : "");
  knopf.querySelector("span").textContent = txt(gabe.info);
  knopf.addEventListener("click", () => gabeNehmen(gabe));
  return knopf;
}

function gabeNehmen(gabe) {
  if (spiel.phase !== "wahl") return;
  if (gabe) spiel.gaben.push(gabe);
  spiel.nacht += 1;
  Ton.gefunden();
  nachtBeginnen();
}

// Kleine Bilder aus Kreisen: [x, y, Radius, Farbe, Deckkraft] in einem Feld von 24 mal 24
const kranzAus = (anzahl, abstand, r, farbe) => Array.from({ length: anzahl }, (_, i) => {
  const winkel = (i / anzahl) * Math.PI * 2 - Math.PI / 2;
  return [12 + Math.cos(winkel) * abstand, 12 + Math.sin(winkel) * abstand, r, farbe];
});
const GABENBILDER = {
  licht: [[12, 12, 11, "glut", 0.25], [12, 12, 7, "glut", 0.45], [12, 12, 3.4, "creme"]],
  schwund: [[12, 12, 3.4, "creme"], ...kranzAus(5, 6.5, 1.5, "glut"), ...kranzAus(10, 10.5, 0.9, "glut")],
  tempo: [[2.5, 12, 1.2, "glut"], [6.2, 12, 2, "glut"], [11, 12, 3, "glut"], [17.6, 12, 4.4, "creme"]],
  tragen: [[12, 12, 4, "creme"], ...kranzAus(5, 8.6, 2.5, "glut")],
  holz: [[12, 4.5, 1.8, "glut"], [12.6, 9.4, 3.4, "glut"], [12, 15.6, 5.6, "glut"], [12, 17, 2.7, "creme"]],
  helfer: [6, 18].flatMap((x) => [[x, 7.5, 1.6, "glut"], [x, 11, 2.5, "glut"], [x, 15.4, 3.7, "glut"], [x, 16.2, 1.6, "creme"]]),
  griff: [[12, 12, 3.4, "creme"], ...kranzAus(3, 9.4, 2.2, "glut"), ...kranzAus(3, 6, 1.1, "glut")],
  schatten: [[12, 12, 10.5, "creme", 0.3], [12, 12, 9, "nacht"], [12, 12, 4.6, "glut", 0.6], [12, 12, 3, "creme"]],
  stein: [[12, 12.5, 9.5, "stein"], [7.6, 9, 1.5, "glut"], [10.8, 12, 1.9, "creme"], [14.4, 13, 1.7, "glut"], [16.8, 16.6, 1.3, "glut"]],
  schub: [[12, 4, 3, "creme"], [18.6, 8, 2.6, "glut"], [19, 15.4, 2.2, "glut"], [12.6, 19.6, 1.8, "glut"], [6, 16, 1.4, "glut"], [5.2, 9.6, 1, "glut"]]
};
function bildAusKreisen(kreise) {
  const farben = { ...FARBEN, stein: MISCHUNG.felsKante };
  const inhalt = kreise.map(([x, y, r, farbe, deckung = 1]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${farben[farbe]}" opacity="${deckung}"/>`);
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${inhalt.join("")}</svg>`;
}

// ---- Funken zum Freischalten ----

const FUNKENARTEN = {
  funke: { name: "Funke", bild: [[12, 12, 7, "glut", 0.35], [12, 12, 4.6, "creme"]] },
  komet: { name: "Komet", bild: [[3, 19.4, 1, "glut"], [6, 16.8, 1.8, "glut"], [10, 13.4, 2.8, "glut"], [15.6, 8.8, 4.6, "creme"]] },
  zwilling: { name: "Zwilling", bild: [[12, 12, 9, "glut", 0.3], [8.4, 14, 3.8, "creme"], [15.6, 10, 3.8, "creme"]] },
  kranz: { name: "Kranz", bild: [[12, 12, 4.4, "creme"], ...kranzAus(8, 9, 1.3, "creme")] },
  sonne: { name: "Sonne", bild: [...kranzAus(7, 6.4, 3, "glut"), [12, 12, 4.8, "creme"]] }
};
let naechteBest = 0;
const istFrei = (art) => art === "funke" || naechteBest >= (CONFIG.funken?.[art] ?? Infinity);

function funkenartLaden() {
  try {
    naechteBest = Math.floor(Number(localStorage.getItem(NAECHTE))) || 0;
    const art = localStorage.getItem(FUNKE);
    if (Object.hasOwn(FUNKENARTEN, art ?? "") && istFrei(art)) spiel.funkenart = art;
  } catch { /* gilt dann bis zum Neuladen */ }
}

function funkenartWaehlen(art) {
  spiel.funkenart = art;
  if ($("funkenknopf-bild")) $("funkenknopf-bild").innerHTML = bildAusKreisen(FUNKENARTEN[art].bild);
  try {
    localStorage.setItem(FUNKE, art);
  } catch { /* gilt dann bis zum Neuladen */ }
}

// Merkt sich den längsten Lauf und gibt den Namen eines neu freigeschalteten Funkens zurück.
function naechteMerken(naechte) {
  if (TESTMODUS || naechte <= naechteBest) return null;
  const vorher = Object.keys(FUNKENARTEN).filter(istFrei);
  naechteBest = naechte;
  try {
    localStorage.setItem(NAECHTE, String(naechte));
  } catch { /* gilt dann bis zum Neuladen */ }
  const neu = Object.keys(FUNKENARTEN).filter((art) => istFrei(art) && !vorher.includes(art)).pop();
  if (!neu) return null;
  funkenartWaehlen(neu);
  return FUNKENARTEN[neu].name;
}

function funkenZeigen() {
  if (!$("funkentafel")) return;
  $("funkenknopf-bild").innerHTML = bildAusKreisen(FUNKENARTEN[spiel.funkenart].bild);
  $("funken").replaceChildren(...Object.entries(FUNKENARTEN).map(([art, { name, bild }]) => {
    const knopf = document.createElement("button");
    const frei = istFrei(art);
    knopf.type = "button";
    knopf.className = "funkenart";
    knopf.disabled = !frei;
    knopf.innerHTML = `${bildAusKreisen(bild)}<span><b></b><small></small></span>`;
    knopf.querySelector("b").textContent = txt(name);
    knopf.querySelector("small").textContent = art === spiel.funkenart ? txt("Ausgewählt") : frei ? txt("Freigeschaltet") : txt("{n} Nächte am Stück in Endlos", { n: CONFIG.funken?.[art] });
    knopf.setAttribute("aria-pressed", String(art === spiel.funkenart));
    knopf.addEventListener("click", () => {
      funkenartWaehlen(art);
      funkenZeigen();
      $("funken").querySelector('[aria-pressed="true"]').focus();
    });
    return knopf;
  }));
}

// grund: "funke" (eigenes Licht aus), "feuer" (letztes Feuer aus) oder "zeit"
// ---- Level ----

const ZIELE = {
  punkte: { kurz: "Punkte", satz: "Sammle {n} Punkte", stand: () => spiel.punkte },
  feuer: { kurz: "Feuer", satz: "Lass {n} Feuer gleichzeitig brennen", stand: () => brennende().length },
  steine: { kurz: "Steine", satz: "Zerbrich {n} Steine", stand: () => spiel.zaehler.steine },
  schatten: { kurz: "Schatten", satz: "Vertreibe {n} Schatten", stand: () => spiel.zaehler.schatten },
  mini: { kurz: "Mini-Flammen", satz: "Bring {n} Mini-Flammen zum Feuer", stand: () => spiel.zaehler.mini },
  ueberleben: { kurz: "Feuer", satz: "Halte durch, bis die Zeit um ist", stand: () => brennende().length }
};
const levelZeit = (level) => level.werte?.rundenzeit ?? LEVEL.basis.rundenzeit;
const zielSatz = ({ ziel, menge }) => txt(ziel === "feuer" && menge === 2 ? "Entzünde ein zweites Feuer" : ZIELE[ziel].satz, { n: menge });
const zielErreicht = () => levelPlan().ziel !== "ueberleben" && ZIELE[levelPlan().ziel].stand() >= levelPlan().menge;

let levelSterne = []; // Beste Sterne je Level
const levelFrei = (nr) => nr >= 1 && nr <= LEVELS.length && (TESTMODUS || nr === 1 || levelSterne[nr - 2] > 0);
// Das erste noch nicht geschaffte Level, am Ende des Wegs das letzte
function levelNaechstes() {
  const nr = LEVELS.findIndex((_, i) => !levelSterne[i]) + 1;
  return nr || LEVELS.length;
}

function levelLaden() {
  try {
    const da = JSON.parse(localStorage.getItem(LEVELSTERNE));
    if (Array.isArray(da)) levelSterne = da.slice(0, LEVELS.length).map((s) => klemme(Math.floor(Number(s)) || 0, 0, 3));
  } catch { /* gesperrt oder beschädigt, dann von vorn */ }
}

function levelMerken(nr, sterne) {
  if (TESTMODUS || sterne <= (levelSterne[nr - 1] || 0)) return;
  levelSterne[nr - 1] = sterne;
  try {
    localStorage.setItem(LEVELSTERNE, JSON.stringify(Array.from(levelSterne, (s) => s || 0)));
  } catch { /* gilt dann bis zum Neuladen */ }
}

function levelStarten(nr, zeiger) {
  if (!levelFrei(nr)) return;
  if (spiel.level !== nr) {
    spiel.level = nr;
    Object.assign(CONFIG, GRUNDWERTE, LEVEL.basis, levelPlan().werte);
    window.dispatchEvent(new CustomEvent("stufe-neu"));
  }
  spiel.punkte = 0;
  spiel.nacht = 1;
  spiel.gaben = [];
  $("auftrag").textContent = zielSatz(levelPlan());
  $("ansage").textContent = `${txt("Level {n}", { n: nr })}: ${zielSatz(levelPlan())}.`;
  nachtBeginnen(zeiger);
  // Neu einsetzen, damit die Einblendung auch beim zweiten Versuch läuft
  $("auftrag").replaceWith($("auftrag").cloneNode(true));
}

function sterneVerdient(level, dauer) {
  if (level.ziel === "ueberleben") return klemme(brennende().length, 1, 3);
  return dauer <= level.sterne[0] ? 3 : dauer <= level.sterne[1] ? 2 : 1;
}
function sterneBedingung(level, sterne) {
  if (level.ziel === "ueberleben") return txt("{s} Sterne: {s} Feuer brennen am Ende", { s: sterne });
  return txt("{s} Sterne bis {n} Sekunden", { s: sterne, n: level.sterne[3 - sterne] });
}

function levelBeenden(grund) {
  const level = levelPlan();
  const nr = spiel.level;
  const geschafft = grund === "ziel";
  const dauer = CONFIG.rundenzeit - Math.max(spiel.zeit, 0);
  const stand = ZIELE[level.ziel].stand();
  spiel.sterne = geschafft ? sterneVerdient(level, dauer) : 0;
  if (geschafft) levelMerken(nr, spiel.sterne);
  phaseSetzen("ende");
  spiel.endeUm = performance.now();
  if (geschafft) {
    Ton.nacht?.();
    funkenregen(0, -10, 60, 260);
    spiel.feuer[0].brennt = Math.max(spiel.feuer[0].brennt, 1);
    spiel.feuer[0].auf = 1;
  } else {
    if (grund === "funke") rauchen(spiel.funke.x, spiel.funke.y);
    Ton.erloeschen();
  }
  const letztes = nr === LEVELS.length;
  endeTexte = () => {
    const warum = txt({ funke: "Licht erloschen", feuer: "Alle Feuer aus", zeit: "Zeit um" }[grund] || "Geschafft");
    const fehlt = level.ziel === "ueberleben" ? zielSatz(level) : txt("{ziel}: {n} von {m}", { ziel: txt(ZIELE[level.ziel].kurz), n: stand, m: level.menge });
    const lob = spiel.sterne < 3 ? sterneBedingung(level, spiel.sterne + 1) : txt(letztes ? "Der ganze Weg leuchtet" : "Besser geht es nicht");
    const ergebnis = level.ziel === "ueberleben" ? txt("{n} Feuer brennen", { n: stand }) : txt("{n} {n?Sekunde|Sekunden}", { n: Math.ceil(dauer) });
    $("einheit").textContent = txt(geschafft ? "Level {n} geschafft" : "Level {n}", { n: nr });
    $("bestwert").textContent = geschafft ? `${ergebnis}\n${lob}` : `${warum}\n${fehlt}`;
    $("nochmal").textContent = txt(!geschafft ? "Nochmal" : letztes ? "Zum Weg" : "Weiter");
    $("ansage").textContent = `${$("einheit").textContent}. ${geschafft ? txt("{n} von 3 Sternen", { n: spiel.sterne }) : warum}.`;
  };
  endeTexte();
  $("wiederholen").hidden = !geschafft || spiel.sterne === 3;
  window.dispatchEvent(new CustomEvent("runde-ende", {
    detail: { dauer, nacht: 1, punkte: spiel.punkte, grund: geschafft ? "zeit" : grund, stufe: `Level ${nr}` }
  }));
}

// ---- Levelweg ----

const WEG = { b: 320, schritt: 104, rand: 70 };
const wegOrt = (i) => ({ x: WEG.b / 2 + Math.sin(i * 0.95) * 92, y: WEG.rand + (LEVELS.length - 1 - i) * WEG.schritt });
const FEUERBILD = {
  an: [[4.5, 20, 2, "stein"], [19.5, 20, 2, "stein"], [12, 3.6, 1.6, "glut"], [12.6, 8, 3.2, "glut"], [12, 14.4, 5.8, "glut"], [8, 21, 2.2, "stein"], [16, 21, 2.2, "stein"], [12, 16, 2.8, "creme"], [12, 21.6, 2.2, "stein"]],
  aus: [[4.5, 19, 2, "stein"], [19.5, 19, 2, "stein"], [8, 20.6, 2.2, "stein"], [16, 20.6, 2.2, "stein"], [12, 21.4, 2.2, "stein"], [7.6, 16.6, 1.6, "stein"], [16.4, 16.6, 1.6, "stein"], [12, 15.8, 1.6, "stein"]]
};

// Beim nächsten Level wartet der Funke über den kalten Steinen.
FEUERBILD.dran = [[12, 9, 8, "glut", 0.3], [12, 9, 5, "glut", 0.45], [12, 9, 3.2, "creme"], ...FEUERBILD.aus];

function wegZeichnen() {
  const hoehe = WEG.rand * 2 + (LEVELS.length - 1) * WEG.schritt;
  const weiter = levelNaechstes();
  // Der Pfad aus Punkten leuchtet, so weit man gekommen ist.
  const punkte = [];
  for (let i = 0; i < LEVELS.length - 1; i++) {
    const [a, b] = [wegOrt(i), wegOrt(i + 1)];
    for (let k = 0; k < 3; k++) {
      const t = 0.44 + k * 0.1;
      punkte.push(`<circle cx="${(a.x + (b.x - a.x) * t).toFixed(1)}" cy="${(a.y + (b.y - a.y) * t).toFixed(1)}" r="${levelSterne[i] ? 3 : 2.4}" fill="${levelSterne[i] ? FARBEN.glut : MISCHUNG.erde}"/>`);
    }
  }
  const karte = $("weg-karte");
  karte.style.height = `${hoehe}px`;
  karte.innerHTML = `<svg class="weg__pfad" viewBox="0 0 ${WEG.b} ${hoehe}" aria-hidden="true">${punkte.join("")}</svg>`;
  LEVELS.forEach((level, i) => {
    const nr = i + 1;
    const { x, y } = wegOrt(i);
    if (level.ort !== LEVELS[i - 1]?.ort) {
      const ort = document.createElement("p");
      ort.className = "weg__ort";
      ort.textContent = txt(level.ort);
      ort.style.top = `${y}px`;
      ort.classList.add(x > WEG.b / 2 ? "ist-links" : "ist-rechts");
      karte.append(ort);
    }
    const sterne = levelSterne[i] || 0;
    const knopf = document.createElement("button");
    knopf.type = "button";
    knopf.className = "lager";
    knopf.dataset.nr = nr;
    knopf.classList.toggle("ist-zu", !levelFrei(nr));
    knopf.classList.toggle("ist-dran", nr === weiter && !sterne);
    knopf.style.left = `${x}px`;
    knopf.style.top = `${y}px`;
    knopf.setAttribute("aria-label", `${txt("Level {n}", { n: nr })}, ${zielSatz(level)}, ${levelFrei(nr) ? txt("{n} von 3 Sternen", { n: sterne }) : txt("gesperrt")}`);
    knopf.innerHTML = `${bildAusKreisen(sterne ? FEUERBILD.an : nr === weiter ? FEUERBILD.dran : FEUERBILD.aus)}<b>${nr}</b><span class="sterne">${[1, 2, 3].map((s) => `<i class="${s <= sterne ? "ist-an" : ""}"></i>`).join("")}</span>`;
    knopf.addEventListener("click", () => levelWaehlen(nr));
    karte.append(knopf);
  });
}

// Kleine Karte des Levels aus Kreisen
function planBild(level) {
  const farben = { F: [MISCHUNG.felsKante, 2.6], o: [MISCHUNG.felsKante, 1.9], O: [MISCHUNG.felsKante, 3.2], A: [FARBEN.glut, 2.4], M: [FARBEN.glut, 2.4], "~": [MISCHUNG.erde, 4], p: [MISCHUNG.stein, 1.6], v: [FARBEN.glut, 1.6], "+": [FARBEN.creme, 3] };
  const kreise = level.karte.flatMap((reihe, r) => [...reihe].map((z, s) => {
    if (!farben[z]) return "";
    const [farbe, radius] = farben[z];
    const ringe = z === "F" ? ` fill="none" stroke="${farbe}" stroke-width="1.4"` : ` fill="${farbe}"`;
    return `<circle cx="${s * 6 + 5}" cy="${r * 6 + 5}" r="${radius}"${ringe}/>`;
  }));
  return `<svg viewBox="0 0 58 82" aria-hidden="true">${kreise.join("")}</svg>`;
}

let levelGewaehlt = 1;
function levelWaehlen(nr) {
  levelGewaehlt = nr;
  const level = LEVELS[nr - 1];
  const frei = levelFrei(nr);
  for (const k of document.querySelectorAll(".lager")) k.setAttribute("aria-pressed", String(Number(k.dataset.nr) === nr));
  $("weg-bild").innerHTML = planBild(level);
  const n = levelZeit(level);
  const rest = sterneBedingung(level, klemme((levelSterne[nr - 1] || 0) + 1, 2, 3));
  $("weg-titel").textContent = txt("Level {n}", { n: nr });
  $("weg-ziel").textContent = level.ziel === "ueberleben" ? txt("Halte {n} Sekunden durch", { n }) : zielSatz(level);
  $("weg-info").textContent = !frei ? txt("Schaffe zuerst Level {n}", { n: nr - 1 }) : level.ziel === "ueberleben" ? rest : txt("{n} Sekunden Zeit, {rest}", { n, rest });
  $("weg-spielen").disabled = !frei;
}

function wegZeigen(nr = levelNaechstes()) {
  phaseSetzen("weg");
  wegZeichnen();
  levelWaehlen(nr);
  const { y } = wegOrt(nr - 1);
  $("weg-rolle").scrollTop = y - $("weg-rolle").clientHeight / 2;
}

function startZeigen() {
  if (spiel.level) {
    spiel.level = 0;
    stufeSetzen(spiel.stufe);
  }
  spiel.funke = { x: 0, y: 0, vx: 0, vy: 0 };
  spiel.getragen = [];
  phaseSetzen("start");
  modiZeigen();
  groesseAnpassen();
}

// ---- Auswahl auf dem Startbildschirm ----

const MODUSBILD = {
  // Ein Weg aus Punkten von einem kleinen zum nächsten großen Feuer
  level: [[5, 19, 2.6, "glut"], [5, 19.4, 1.2, "creme"], [9, 18.6, 0.8, "creme"], [11.6, 17, 0.8, "creme"], [13.4, 14.6, 0.8, "creme"], [16.2, 3.4, 1.3, "glut"], [16.8, 5.8, 2.2, "glut"], [16.4, 9.2, 3.6, "glut"], [16.4, 10.2, 1.8, "creme"]],
  // Mond und Sterne
  endlos: [[11.5, 12, 7, "creme"], [14.6, 10, 6.2, "nacht"], [17, 7, 1, "creme"], [19.6, 11.6, 0.7, "creme"], [15.4, 12.4, 0.7, "glut"]]
};
// Je schwerer, desto kleiner das Feuer und desto mehr Schatten lauern darum.
const feuerBild = (g) => [[12 - 5.4 * g, 20, 2, "stein"], [12 + 5.4 * g, 20, 2, "stein"], [12, 21 - 17 * g, 1.5 * g, "glut"], [12.6, 21 - 13 * g, 3.2 * g, "glut"], [12, 21 - 6.6 * g, 5.8 * g, "glut"], [12, 21 - 5 * g, 2.8 * g, "creme"], [9.6, 21, 1.9, "stein"], [14.4, 21, 1.9, "stein"]];
const lauert = (x, y) => [[x, y, 2.5, "stein"], [x, y, 0.9, "glut"]];
const STUFENBILD = {
  leicht: feuerBild(1),
  normal: [...feuerBild(0.8), ...lauert(20.4, 9)],
  schwer: [...feuerBild(0.56), ...lauert(4, 11), ...lauert(12.4, 4.6), ...lauert(20.4, 10)]
};

function bestwertVon(stufe) {
  const vorher = [spiel.stufe, spiel.bestwert];
  spiel.stufe = stufe;
  bestwertLaden();
  const wert = spiel.bestwert;
  [spiel.stufe, spiel.bestwert] = vorher;
  return wert;
}

function modiZeigen() {
  if (!$("level-info")) return;
  const nr = levelNaechstes();
  const bester = bestwertVon(spiel.stufe);
  $("level-bild").innerHTML = bildAusKreisen(MODUSBILD.level);
  $("endlos-bild").innerHTML = bildAusKreisen(MODUSBILD.endlos);
  $("level-info").textContent = levelSterne[nr - 1] ? txt("Alle {n} geschafft", { n: LEVELS.length }) : nr === 1 ? txt("{n} Karten warten", { n: LEVELS.length }) : txt("Weiter: Level {n}", { n: nr });
  $("endlos-info").textContent = bester ? txt("Bestwert {n}", { n: bester }) : txt("Nacht für Nacht");
}

// Erst die Schwierigkeit, dann geht es sofort los.
function endlosZeigen() {
  if (!$("endlostafel")) return starten();
  $("endlos-stufen").replaceChildren(...Array.from(document.querySelectorAll("#stufen [data-stufe]"), ({ dataset, textContent }) => {
    const knopf = document.createElement("button");
    const bester = bestwertVon(dataset.stufe);
    knopf.type = "button";
    knopf.className = "funkenart";
    knopf.innerHTML = `${bildAusKreisen(STUFENBILD[dataset.stufe])}<span><b></b><small></small></span>`;
    knopf.querySelector("b").textContent = textContent;
    knopf.querySelector("small").textContent = dataset.info + (bester ? ` ${txt("Bestwert {n}", { n: bester })}.` : "");
    knopf.classList.toggle("ist-zuletzt", dataset.stufe === spiel.stufe);
    knopf.addEventListener("click", () => {
      $("endlostafel").close();
      stufeWaehlen(dataset.stufe);
      starten();
    });
    return knopf;
  }));
  $("endlostafel").showModal();
  $("endlos-stufen").querySelector(".ist-zuletzt")?.focus();
}

// Klick irgendwohin oder Eingabetaste: am Anfang zum Levelweg, nach einer Runde gleich nochmal
function loslegen(zeiger) {
  if (spiel.phase === "start" && LEVELS.length) return wegZeigen();
  if (!spiel.level) return starten(zeiger);
  if (!spiel.sterne) levelStarten(spiel.level, zeiger);
}

function beenden(grund) {
  if (spiel.level) return levelBeenden(grund);
  if ($("wiederholen")) $("wiederholen").hidden = true;
  phaseSetzen("ende");
  spiel.endeUm = performance.now();
  if (grund === "zeit") {
    Ton.zeitUm();
    funkenregen(0, -10, 50, 240);
    if (spiel.feuer[0].brennt > 0) spiel.feuer[0].auf = 1;
  } else {
    if (grund === "funke") rauchen(spiel.funke.x, spiel.funke.y);
    Ton.erloeschen();
  }
  // Die getragene Glut zerstiebt: Man sieht, was verloren geht.
  for (const k of stimmung.kreisende) funkenregen(spiel.funke.x, spiel.funke.y, 3 + k.sorte.punkte, 120);

  const neu = bestwertPruefen() || spiel.rekord;
  endeTexte = () => {
    const n = spiel.nacht;
    const text = neu ? txt("Neuer Bestwert") : txt("Bestwert {n}", { n: spiel.bestwert });
    const kurz = txt({ funke: "Licht erloschen", feuer: "Alle Feuer aus", zeit: "Geschafft" }[grund]);
    const warum = txt({ funke: "Dein Licht ist erloschen.", feuer: "Das letzte Feuer ist aus.", zeit: "Die Zeit ist um." }[grund]);
    $("nochmal").textContent = txt("Nochmal");
    $("einheit").textContent = txt("{n?Punkt|Punkte}", { n: spiel.punkte });
    $("bestwert").textContent = `${n > 1 ? txt("{was} in Nacht {n}", { was: kurz, n }) : kurz}\n${text}`;
    $("ansage").textContent = `${warum} ${txt("Nacht {n}", { n })}, ${txt("{n} {n?Punkt|Punkte}", { n: spiel.punkte })}. ${text}.`;
  };
  endeTexte();
  // Nur der Testmodus (debug.js) hört darauf.
  window.dispatchEvent(new CustomEvent("runde-ende", {
    detail: { dauer: spiel.nacht * CONFIG.rundenzeit - Math.max(spiel.zeit, 0), nacht: spiel.nacht, punkte: spiel.punkte, grund, stufe: spiel.stufe }
  }));
}

function tempo() {
  const anteil = 1 - spiel.getragen.length * gilt("bremseProGlut");
  return gilt("tempo") * Math.max(CONFIG.tempoMindest, anteil) * (spiel.schub.rest > 0 ? CONFIG.schubTempo : 1);
}

function funkeBewegen(dt) {
  const f = spiel.funke;
  // Wunschgeschwindigkeit: zum Ziel hin, in dessen Nähe langsamer
  let wx = (spiel.ziel.x - f.x) * CONFIG.folgen;
  let wy = (spiel.ziel.y - f.y) * CONFIG.folgen;
  const betrag = Math.hypot(wx, wy);
  const grenze = tempo();
  if (betrag > grenze) {
    wx *= grenze / betrag;
    wy *= grenze / betrag;
  }
  // Weich an die Wunschgeschwindigkeit angleichen, unabhängig von der Bildrate
  const anteil = 1 - Math.exp(-CONFIG.lenkung * dt);
  f.vx += (wx - f.vx) * anteil;
  f.vy += (wy - f.vy) * anteil;
  const r = CONFIG.funkeRadius;
  f.x = klemme(f.x + f.vx * dt, r - feld.halbB, feld.halbB - r);
  f.y = klemme(f.y + f.vy * dt, r - feld.halbH, feld.halbH - r);
  const fels = ausweichen(f, r, spiel.ziel);
  if (!fels) return;
  // Mit Schub geht es mitten hindurch.
  if (CONFIG.steinDauer && spiel.schub.rest > 0) return steinZerbrechen(fels.stein);
  // Am Felsen entlang gleiten statt hängen zu bleiben
  const hinein = Math.min(0, f.vx * fels.nx + f.vy * fels.ny);
  f.vx -= hinein * fels.nx;
  f.vy -= hinein * fels.ny;
  if (!fels.dahinter) return;
  const seitwaerts = Math.max(f.vx * fels.tx + f.vy * fels.ty, grenze * 0.8);
  f.vx = fels.tx * seitwaerts;
  f.vy = fels.ty * seitwaerts;
}

function einsammeln() {
  const f = spiel.funke;
  for (let i = 0; i < spiel.glut.length; i++) {
    const g = spiel.glut[i];
    const reichweite = CONFIG.funkeRadius + g.sorte.radius + gilt("sammelHilfe");
    if (Math.hypot(g.x - f.x, g.y - f.y) > reichweite) continue;
    spiel.getragen.push(g.sorte.punkte);
    funkenregen(g.x, g.y, 8 + g.sorte.punkte * 2, 110);
    Ton.sammeln(CONFIG.glut.indexOf(g.sorte), spiel.getragen.length);
    // Glut aus einem Stein gibt es nur einmal, alle andere wächst nach.
    if (g.lose) spiel.glut.splice(i--, 1);
    else spiel.glut[i] = neueGlut(g.sorte);
  }
}

function schritt(dt) {
  const vorher = spiel.zeit;
  spiel.zeit -= dt;
  if (spiel.zeit < 5 && Math.ceil(spiel.zeit) < Math.ceil(vorher) && spiel.zeit > 0) Ton.tick?.();
  const nass = imWasser(spiel.funke);
  spiel.licht -= (gilt("lichtVerlust") + (nass ? CONFIG.wasserVerlust : 0)) * dt;
  if (nass && !stimmung.nass) Ton.zischen?.();
  if (nass && Math.random() < dt * 22) rauchen(spiel.funke.x, spiel.funke.y, 1);
  stimmung.nass = nass;
  funkeBewegen(dt);
  steineErhitzen(dt);
  pilzeWecken(dt);
  einsammeln();

  // Erst abliefern, dann das Erlöschen prüfen: Knapp geschafft zählt als geschafft.
  const hier = spiel.feuer.find((f) => abstandZu(f) <= CONFIG.feuerZone);
  if (hier && spiel.getragen.length) abliefern(hier);
  if (hier && hier.brennt > 0) spiel.licht = gilt("lichtMax");
  verirrteBewegen(dt, hier);
  schubBewegen(dt);
  helferBewegen(dt);
  schattenBewegen(dt);
  feuerBrennen(dt);

  if (spiel.level && zielErreicht()) beenden("ziel");
  else if (spiel.licht <= CONFIG.lichtMin) beenden("funke");
  else if (!brennende().length) beenden("feuer");
  else if (spiel.level) {
    if (spiel.zeit <= 0) beenden(levelPlan().ziel === "ueberleben" ? "ziel" : "zeit");
  }
  // Fehlt die Auswahl (alte Seite im Browser-Speicher), endet der Lauf wie früher nach einer Nacht.
  else if (spiel.zeit <= 0) $("wahl") && CONFIG.gaben ? nachtGeschafft() : beenden("zeit");
}

// ---- Stimmung: Flackern, Funken und Rauch (ohne Einfluss auf die Regeln) ----

// Es gilt die Einstellung des Geräts, bis man im Spiel selbst etwas anderes wählt.
const RUHIG = "letzte-glut-ruhig";
const geraetRuhig = window.matchMedia("(prefers-reduced-motion: reduce)");
const wenigBewegung = {
  gewaehlt: null,
  get matches() {
    return this.gewaehlt ?? geraetRuhig.matches;
  }
};
try {
  const gemerkt = localStorage.getItem(RUHIG);
  if (gemerkt) wenigBewegung.gewaehlt = gemerkt === "an";
} catch { /* dann gilt die Einstellung des Geräts */ }
const TEILCHEN_MAX = 160;
const NAEHE_START = 1.7; // Auf dem Startbildschirm ist das Feuer größer

const stimmung = {
  uhr: 0,
  licht: 0,      // gezeigter Lichtradius: wächst weich, schrumpft genau wie spiel.licht
  tragen: 0,     // 0 bis 1, blendet das Pulsieren des Feuers weich ein und aus
  naehe: NAEHE_START,
  intro: null,   // Sekunden seit Beginn des Intros, null = läuft nicht
  flug: false,   // Fliegt der Titel gerade aus dem Feuer an seinen Platz?
  funkeDa: 0,    // Auf dem Startbildschirm: springt der gewählte Funke schon um das Feuer?
  gutschrift: { text: "", x: 0, y: 0, alter: 9 }, // „+9“ oder „+9 x2“ über dem Feuer nach dem Abliefern
  schriftAlter: 0,
  kreisende: [], // getragene Glut, die sichtbar um den Funken kreist
  beben: 0,      // Zittert kurz, wenn ein Stein zerspringt
  nass: false,   // Ist der Funke gerade im Wasser?
  spur: [],      // letzte Orte des Funkens, solange er Schub hat
  teilchen: [],
  boden: []      // Punkte am Boden, die erst im Licht sichtbar werden
};

const zufall = (min, max) => min + Math.random() * (max - min);

// Unruhiger Wert zwischen -1 und 1: mehrere Wellen, die sich nie gleich überlagern
function flackern(versatz) {
  if (wenigBewegung.matches) return 0;
  const t = stimmung.uhr;
  const wert = Math.sin(t * 5.3 + versatz) * 0.5 + Math.sin(t * 9.7 + versatz * 2.1) * 0.3 + Math.sin(t * 17.1 + versatz * 3.7) * 0.2;
  return wert * CONFIG.flackern;
}

function teilchen(x, y, vx, vy, dauer, radius, farbe) {
  if (stimmung.teilchen.length >= TEILCHEN_MAX) return;
  stimmung.teilchen.push({ x, y, vx, vy, dauer, alter: 0, radius, farbe, versatz: zufall(0, 6) });
}

function funkenregen(x, y, anzahl, wucht) {
  if (wenigBewegung.matches) return;
  for (let i = 0; i < anzahl * CONFIG.funkenMenge; i++) {
    const winkel = zufall(0, Math.PI * 2);
    const v = zufall(0.25, 1) * wucht;
    teilchen(x, y, Math.cos(winkel) * v, Math.sin(winkel) * v - wucht * 0.3, zufall(0.4, 1), zufall(1.4, 3.4), i % 3 ? FARBEN.glut : FARBEN.creme);
  }
}

function rauchen(x, y, anzahl = 12) {
  if (wenigBewegung.matches) return;
  for (let i = 0; i < anzahl; i++) {
    teilchen(x + zufall(-6, 6), y, zufall(-9, 9), zufall(-42, -16), zufall(0.9, 1.9), zufall(3, 8), MISCHUNG.rauch);
  }
}

// 0 bis 1 im Takt, solange Glut getragen wird. Bei „weniger Bewegung“ leuchtet
// das Feuer stattdessen gleichmäßig heller.
function feuerPuls() {
  const takt = wenigBewegung.matches ? 0.6 : 0.5 + 0.5 * Math.sin(stimmung.uhr * Math.PI * 2 * CONFIG.pulsTempo);
  return stimmung.tragen * takt;
}

// 0 bei genug Licht, wächst bis 1 kurz vor dem Erlöschen
function lichtNot() {
  const kraft = klemme((stimmung.licht - CONFIG.lichtMin) / (gilt("lichtMax") - CONFIG.lichtMin), 0, 1);
  return klemme(1 - kraft / CONFIG.warnLicht, 0, 1);
}

// 0 bei einem gut gefütterten Feuer, wächst bis 1 kurz vor dem Ausgehen
function feuerNot(feuer) {
  if (spiel.phase !== "laeuft" || feuer.brennt <= 0) return 0;
  return klemme(1 - feuer.brennt / CONFIG.feuerWarnung, 0, 1);
}

// Größe im Bild: 1 bei halber Brenndauer
const feuerMass = (feuer) => (0.5 + feuer.groesse) * feuer.da;

function feuerStimmen(dt) {
  spiel.feuer.forEach((f, i) => {
    f.auf *= Math.exp(-2.2 * dt);
    let brennt = f.brennt;
    // Auf Start- und Endbildschirm brennt nur das Feuer in der Mitte, dort ist Platz dafür.
    if (spiel.phase !== "laeuft") brennt = i ? 0 : f.brennt > 0 ? CONFIG.feuerMax / 2 : CONFIG.feuerMax * 0.05;
    if (introDunkel()) brennt = 0;
    f.groesse += (brennt / CONFIG.feuerMax - f.groesse) * (1 - Math.exp(-3 * dt));
    f.da += (Number(brennt > 0) - f.da) * (1 - Math.exp(-5 * dt));
  });
}

function kreisendeBewegen(dt) {
  const s = stimmung;
  const anzahl = spiel.phase === "laeuft" ? spiel.getragen.length : 0;
  if (anzahl < s.kreisende.length) s.kreisende = [];
  while (s.kreisende.length < anzahl) {
    const sorte = CONFIG.glut.find((g) => g.punkte === spiel.getragen[s.kreisende.length]);
    s.kreisende.push({ sorte, winkel: 0, abstand: 48, ring: 0 });
  }
  // Höchstens acht je Ring, damit sich die Stücke nicht überdecken
  const jeRing = 8;
  const anteil = 1 - Math.exp(-8 * dt);
  s.kreisende.forEach((k, i) => {
    k.ring = Math.floor(i / jeRing);
    const imRing = Math.min(jeRing, anzahl - k.ring * jeRing);
    k.winkel += (((i % jeRing) / imRing) * Math.PI * 2 - k.winkel) * anteil;
    k.abstand += (CONFIG.funkeRadius + 15 + k.ring * 15 - k.abstand) * anteil;
  });
}

// ---- Intro ----

// Der gewählte Funke fliegt durchs Dunkel, weckt Pilze und taucht in die kalte Feuerstelle.
// Sie lodert auf, und aus dem Feuer fliegt der Titel an seinen Platz. Ein Tipp überspringt alles.
const INTRO = {
  flug: 2.3, // Sekunden bis zum Entzünden
  ende: 3.6, // Sekunden, bis die Knöpfe erscheinen
  weg: [[-120, -340], [90, -235], [225, -60], [170, 165], [-60, 215], [-205, 60], [-130, -95], [20, -112], [0, 6]],
  steine: [[-95, -225, 24], [205, -200, 34], [258, 190, 28], [-105, 290, 32], [-268, -60, 28], [-215, 200, 26]],
  pilze: [[128, -252], [257, 60], [55, 250], [-238, 62]]
};
const kamera = { x: 0, y: 0, z: 1 };
const introAn = () => stimmung.intro !== null;
const introDunkel = () => introAn() && stimmung.intro < INTRO.flug;

// Ort auf dem Weg, t von 0 bis 1. Die Kurve läuft weich durch alle Punkte.
function introOrt(t) {
  const w = INTRO.weg;
  const s = klemme(t, 0, 1) * (w.length - 1);
  const i = Math.min(Math.floor(s), w.length - 2);
  const u = s - i;
  const p = (k) => w[klemme(i + k, 0, w.length - 1)];
  return [0, 1].map((a) => 0.5 * (2 * p(0)[a] + (p(1)[a] - p(-1)[a]) * u + (2 * p(-1)[a] - 5 * p(0)[a] + 4 * p(1)[a] - p(2)[a]) * u * u + (3 * p(0)[a] - p(-1)[a] - 3 * p(1)[a] + p(2)[a]) * u ** 3));
}

function introStarten() {
  if (wenigBewegung.matches || TESTMODUS || !$("funkentafel")) return;
  stimmung.intro = 0;
  document.body.dataset.intro = "";
  Object.assign(spiel.feuer[0], { da: 0, groesse: 0 });
  spiel.karte = {
    ort: null, wasser: [], truemmer: [],
    felsen: INTRO.steine.map(([x, y, r], i) => ({ x, y, r, dreh: i * 1.9, hitze: 0, flamme: false, ader: false, inhalt: [] })),
    pilze: INTRO.pilze.map(([x, y]) => ({ x, y, r: 8, rest: 0, an: 0 }))
  };
  Ton.wecken(); // Klappt nur, wenn der Browser hier schon Ton erlaubt. Sonst bleibt das Intro still.
}

function introBewegen(dt) {
  const s = stimmung;
  const f = spiel.funke;
  const dunkel = introDunkel();
  if (!s.intro) Ton.flug?.(INTRO.flug);
  s.intro += dt;
  const t = klemme(s.intro / INTRO.flug, 0, 1);
  if (dunkel) {
    const [x, y] = introOrt(t);
    Object.assign(f, { vx: (x - f.x) / Math.max(dt, 0.001), vy: (y - f.y) / Math.max(dt, 0.001), x, y });
    pilzeWecken(dt);
  }
  // Die Kamera ist erst nah am Funken und zieht dann zum Feuer auf.
  const nah = 1 - t * t * (3 - 2 * t);
  Object.assign(kamera, { x: f.x * 0.6 * nah, y: f.y * 0.6 * nah, z: 1 + 0.55 * nah });
  if (dunkel && s.intro >= INTRO.flug) {
    for (const p of spiel.karte.pilze) p.rest = 0;
    Object.assign(spiel.feuer[0], { auf: 1, da: 0.7, groesse: 0.35 });
    s.beben = 1.3;
    s.schriftAlter = 0;
    s.flug = true;
    funkenregen(0, -10, 90, 360);
    Ton.entzuenden();
  }
  if (s.intro >= INTRO.ende) introBeenden();
}

function introBeenden() {
  if (!introAn()) return;
  if (introDunkel()) {
    stimmung.schriftAlter = 0;
    Object.assign(spiel.feuer[0], { auf: 0.6, da: 1, groesse: 0.5 });
  }
  stimmung.intro = null;
  stimmung.funkeDa = 0;
  spiel.karte = { ort: null, felsen: [], wasser: [], pilze: [], truemmer: [] };
  Object.assign(kamera, { x: 0, y: 0, z: 1 });
  Object.assign(spiel.funke, { x: 0, y: 0, vx: 0, vy: 0 });
  delete document.body.dataset.intro;
}

// Auf dem Startbildschirm springt der gewählte Funke aus dem Feuer und kreist darum.
function startFunkeBewegen(dt) {
  const s = stimmung;
  s.funkeDa += (1 - s.funkeDa) * (1 - Math.exp(-2.5 * dt));
  const winkel = wenigBewegung.matches ? 0.5 : s.uhr * 0.9;
  Object.assign(spiel.funke, { x: Math.cos(winkel) * 118 * s.funkeDa, y: 14 + Math.sin(winkel) * 34 * s.funkeDa, vx: 0, vy: 0 });
}

function stimmungBewegen(dt) {
  if (introAn()) introBewegen(dt);
  else if (spiel.phase === "start") startFunkeBewegen(dt);
  const s = stimmung;
  const f = spiel.funke;
  const laeuft = spiel.phase === "laeuft";
  s.uhr += dt;
  for (const p of spiel.karte.pilze) p.an += (klemme(p.rest / 2, 0, 1) - p.an) * (1 - Math.exp(-7 * dt));
  s.schriftAlter += dt;
  s.beben = Math.max(0, s.beben - dt * 4);
  s.naehe += ((spiel.phase === "start" ? NAEHE_START : 1) - s.naehe) * (1 - Math.exp(-6 * dt));
  feuerStimmen(dt);
  s.gutschrift.alter += dt;
  // Auf dem Startbildschirm pulsiert das Feuer sanft und lädt so zum Antippen ein.
  const tragen = spiel.phase === "start" ? 0.5 : Number(laeuft && spiel.getragen.length > 0);
  s.tragen += (tragen - s.tragen) * (1 - Math.exp(-5 * dt));
  kreisendeBewegen(dt);

  const licht = laeuft ? spiel.licht : introDunkel() ? 135 : 0;
  if (laeuft && licht < s.licht) s.licht = licht;
  else s.licht += (licht - s.licht) * (1 - Math.exp(-9 * dt));

  if (laeuft && (spiel.schub.rest > 0 || spiel.funkenart === "komet") || introDunkel() || (spiel.phase === "start" && !introAn() && spiel.funkenart === "komet")) s.spur.unshift({ x: f.x, y: f.y, alter: 0 });
  for (const p of s.spur) p.alter += dt;
  s.spur = s.spur.filter((p) => (laeuft || spiel.phase === "start") && p.alter < 0.42);

  if (!wenigBewegung.matches) {
    // Funken steigen aus jedem Feuer auf, beim Auflodern deutlich mehr
    for (const feuer of s.teilchen.length < TEILCHEN_MAX ? spiel.feuer : []) {
      const r = CONFIG.feuerRadius * s.naehe * feuerMass(feuer);
      if (Math.random() >= (11 * feuerMass(feuer) + feuer.auf * 60) * CONFIG.funkenMenge * dt) continue;
      teilchen(feuer.x + zufall(-0.5, 0.5) * r, feuer.y - 0.6 * r, zufall(-10, 10), zufall(-95, -45), zufall(0.8, 1.9), zufall(1.2, 2.8), Math.random() < 0.3 ? FARBEN.creme : FARBEN.glut);
    }
    // Spur des Funkens, je schneller, desto dichter
    const v = Math.hypot(f.vx, f.vy);
    if ((laeuft || introDunkel()) && Math.random() < (v / CONFIG.tempo) * 38 * CONFIG.funkenMenge * dt) {
      teilchen(f.x + zufall(-5, 5), f.y + zufall(-5, 5), f.vx * 0.12 + zufall(-14, 14), f.vy * 0.12 + zufall(-14, 14), zufall(0.35, 0.9), zufall(1.2, 2.8), FARBEN.glut);
    }
  }

  const bremse = Math.exp(-1.3 * dt);
  for (const t of s.teilchen) {
    t.alter += dt;
    t.x += (t.vx + Math.sin(s.uhr * 4 + t.versatz) * 12) * dt;
    t.y += t.vy * dt;
    t.vx *= bremse;
    t.vy *= bremse;
  }
  s.teilchen = s.teilchen.filter((t) => t.alter < t.dauer);
}

function bodenStreuen() {
  stimmung.boden = Array.from({ length: Math.round(CONFIG.feldFlaeche / 3000) }, (_, i) => ({
    x: zufall(-feld.halbB, feld.halbB),
    y: zufall(-feld.halbH, feld.halbH),
    radius: i % 6 ? zufall(0.9, 2) : zufall(2.5, 4.5),
    farbe: i % 3 ? MISCHUNG.erde : MISCHUNG.stein
  }));
}

// ---- Zeichnen: nur Kreise ----

// Zweite, unsichtbare Leinwand: Boden und Glut werden dort auf das Licht zugeschnitten.
const ebene = document.createElement("canvas");
const ebenenStift = ebene.getContext("2d");

function kreis(s, x, y, radius, farbe) {
  s.fillStyle = farbe;
  s.beginPath();
  s.arc(x, y, Math.max(radius, 0), 0, Math.PI * 2);
  s.fill();
}

function ring(x, y, radius, farbe, staerke, dicke) {
  if (staerke <= 0 || radius <= 0) return;
  stift.globalAlpha = Math.min(staerke, 1);
  stift.strokeStyle = farbe;
  stift.lineWidth = dicke;
  stift.beginPath();
  stift.arc(x, y, radius, 0, Math.PI * 2);
  stift.stroke();
  stift.globalAlpha = 1;
}

// Weiches Licht: eine einzige Farbe, die nach außen durchsichtig wird. Jede Scheibe wird
// nur einmal gerechnet und dann skaliert, das hält das Spiel auf dem Handy flüssig.
const scheiben = new Map();
function scheibe(farbe, abfall) {
  const name = farbe + abfall.name;
  if (scheiben.has(name)) return scheiben.get(name);
  const bild = document.createElement("canvas");
  bild.width = bild.height = 256;
  const s = bild.getContext("2d");
  const verlauf = s.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (let i = 0; i <= 16; i++) {
    const deckung = Math.round(abfall(i / 16) * 255).toString(16).padStart(2, "0");
    verlauf.addColorStop(i / 16, farbe + deckung);
  }
  s.fillStyle = verlauf;
  s.fillRect(0, 0, 256, 256);
  scheiben.set(name, bild);
  return bild;
}
// Schein: hell in der Mitte, läuft lange aus. Sicht: innen klar, Rand weich.
const abfallSchein = (r) => (1 - r) ** 2;
const abfallSicht = (r) => (r < 0.7 ? 1 - r * 0.12 : 0.916 * (1 - ((r - 0.7) / 0.3) ** 2));

function schein(s, x, y, radius, farbe, staerke, abfall = abfallSchein) {
  if (radius < 0.5 || staerke <= 0) return;
  s.globalAlpha = Math.min(staerke, 1);
  s.drawImage(scheibe(farbe, abfall), x - radius, y - radius, radius * 2, radius * 2);
  s.globalAlpha = 1;
}

// Der Wert einer Glut steckt in Größe und Ringen statt in eigenen Farben:
// 1 Punkt = ein Kreis, 3 Punkte = zwei, 5 Punkte = drei Kreise ineinander.
function glutKreise(s, x, y, radius, sorte) {
  const stufe = CONFIG.glut.indexOf(sorte);
  if (stufe >= 2) {
    kreis(s, x, y, radius, FARBEN.creme);
    kreis(s, x, y, radius * 0.74, FARBEN.glut);
  } else {
    kreis(s, x, y, radius, FARBEN.glut);
  }
  if (stufe >= 1) kreis(s, x, y, radius * 0.42, FARBEN.creme);
}

function beleuchtetesZeichnen(massstab) {
  const s = ebenenStift;
  const f = spiel.funke;
  const licht = stimmung.licht;
  const lichter = spiel.feuer.filter((p) => p.da > 0.02).map((p) => ({ x: p.x, y: p.y, r: CONFIG.feuerLicht * stimmung.naehe * feuerMass(p) }));
  for (const h of helferImBild()) lichter.push({ x: h.x, y: h.y, r: 46 });
  for (const p of spiel.phase === "laeuft" || introAn() ? spiel.karte.pilze : []) if (p.an > 0.03) lichter.push({ x: p.x, y: p.y, r: CONFIG.pilzLicht * p.an });
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.globalCompositeOperation = "source-over";
  s.clearRect(0, 0, ebene.width, ebene.height);
  s.setTransform(massstab, 0, 0, massstab, ebene.width / 2 - kamera.x * massstab, ebene.height / 2 - kamera.y * massstab);
  for (const l of lichter) schein(s, l.x, l.y, l.r, FARBEN.nacht, 1, abfallSicht);
  schein(s, f.x, f.y, licht, FARBEN.nacht, 1, abfallSicht);

  // Ab hier landet alles nur noch dort, wo schon Licht ist.
  s.globalCompositeOperation = "source-atop";
  s.fillStyle = MISCHUNG.boden;
  s.fillRect(-feld.halbB * 1.5, -feld.halbH * 1.5, feld.halbB * 3, feld.halbH * 3);

  const imLicht = (p) => Math.hypot(p.x - f.x, p.y - f.y) < licht + 40 || lichter.some((l) => Math.hypot(p.x - l.x, p.y - l.y) < l.r + 40);
  for (const b of stimmung.boden) {
    if (imLicht(b)) kreis(s, b.x, b.y, b.radius, b.farbe);
  }
  if (introAn()) landschaftZeichnen(s, imLicht);
  if (spiel.phase === "start") return;
  if (spiel.phase === "laeuft") landschaftZeichnen(s, imLicht);
  for (const g of spiel.glut) {
    if (!imLicht(g)) continue;
    schein(s, g.x, g.y, g.sorte.radius * (3.2 + flackern(g.x + g.y) * 0.4), FARBEN.glut, 0.6);
    glutKreise(s, g.x, g.y, g.sorte.radius, g.sorte);
  }
}

// Wasser ist ein schwarzer Spiegel mit hellem Ufer, Felsen haben eine beschienene Oberseite.
function landschaftZeichnen(s, imLicht) {
  const { wasser, felsen, pilze, truemmer } = spiel.karte;
  const nah = (k) => imLicht(k) || Math.hypot(k.x - spiel.funke.x, k.y - spiel.funke.y) < stimmung.licht + k.r + 40;
  const sichtbar = wasser.filter(nah);
  for (const w of sichtbar) kreis(s, w.x, w.y, w.r + 6, MISCHUNG.stein);
  for (const w of sichtbar) kreis(s, w.x, w.y, w.r + 2, MISCHUNG.ufer);
  for (const w of sichtbar) kreis(s, w.x, w.y, w.r, MISCHUNG.wasser);
  wellenZeichnen(s, sichtbar);
  for (const t of truemmer || []) if (nah(t)) kreis(s, t.x, t.y, t.r, MISCHUNG.felsHell);
  for (const k of felsen) {
    if (!nah(k)) continue;
    // Ein großer Brocken aus drei Kuppen und zwei Kiesel daneben. Die hellen Kanten
    // liegen dort, wo gerade der Funke leuchtet.
    const weg = Math.hypot(spiel.funke.x - k.x, spiel.funke.y - k.y) || 1;
    const lx = (spiel.funke.x - k.x) / weg;
    const ly = (spiel.funke.y - k.y) / weg;
    const kuppen = [[0, 0, 1], [0.36, 0, 0.62], [0.34, 2.3, 0.54], [1.12, 4, 0.2], [1.1, 4.5, 0.13]].map(([ab, winkel, r]) => ({
      x: k.x + Math.cos(k.dreh + winkel) * k.r * ab,
      y: k.y + Math.sin(k.dreh + winkel) * k.r * ab,
      r: k.r * r
    }));
    kreis(s, k.x - lx * 5, k.y - ly * 5 + 2, k.r + 3, FARBEN.nacht);
    kuppen.forEach((b, i) => {
      kreis(s, b.x, b.y, b.r, i ? MISCHUNG.felsKante : MISCHUNG.felsHell);
      kreis(s, b.x - lx * 2, b.y - ly * 2, b.r - 1.5, i ? MISCHUNG.felsHell : MISCHUNG.fels);
    });
  }
  for (const p of pilze) if (nah(p)) pilzZeichnen(s, p);
}

// Ringe, die sich von der Teichmitte ausbreiten. Im Bach treiben kurze Glanzlichter.
function wellenZeichnen(s, wasser) {
  const uhr = wenigBewegung.matches ? 0.4 : stimmung.uhr;
  s.strokeStyle = FARBEN.creme;
  s.lineWidth = 1.2;
  wasser.forEach((w, i) => {
    if (!w.teich) {
      if (w.r > 30) return;
      const treib = ((uhr * 0.5 + i * 0.37) % 1) * 2 - 1;
      s.globalAlpha = 0.35 * (1 - Math.abs(treib));
      kreis(s, w.x + treib * 12, w.y + Math.sin(i * 2.1) * w.r * 0.6, 1.7, FARBEN.creme);
      return;
    }
    for (const versatz of [0, 0.5]) {
      const t = (uhr * 0.22 + versatz + i * 0.31) % 1;
      s.globalAlpha = 0.22 * Math.sin(t * Math.PI);
      s.beginPath();
      s.arc(w.x, w.y, w.r * t * 0.85, 0, Math.PI * 2);
      s.stroke();
    }
  });
  s.globalAlpha = 1;
}

// Drei Hüte aus Kreisen. Schlafend sind sie dunkel, geweckt glimmen sie.
function pilzZeichnen(s, p) {
  for (const [x, y, r] of [[-8, 3, 4], [7, 5, 3.4], [0, -3, 5.5]]) {
    kreis(s, p.x + x, p.y + y + r, r * 0.45, MISCHUNG.felsHell);
    kreis(s, p.x + x, p.y + y, r, p.an > 0.3 ? FARBEN.glut : MISCHUNG.fels);
    kreis(s, p.x + x - r * 0.25, p.y + y - r * 0.25, r * 0.4, p.an > 0.3 ? FARBEN.creme : MISCHUNG.felsHell);
  }
}

// Schwache Silhouetten, damit man die Landschaft schon von Weitem lesen und seinen Weg planen kann
function umrisseZeichnen() {
  if (spiel.phase !== "laeuft") return;
  const { wasser, felsen } = spiel.karte;
  for (const w of wasser) kreis(stift, w.x, w.y, w.r + 2, MISCHUNG.ferneKante);
  for (const w of wasser) kreis(stift, w.x, w.y, w.r, MISCHUNG.ferne);
  for (const k of felsen) {
    kreis(stift, k.x, k.y, k.r, MISCHUNG.ferneKante);
    kreis(stift, k.x + 1.5, k.y + 2, k.r - 1.5, MISCHUNG.ferne);
  }
}

// Risse aus Glutpunkten. Steine mit wertvollem Inhalt schimmern immer, alle anderen erst,
// wenn sie heiß werden.
function aderZeichnen(k) {
  const wertvoll = k.ader || k.flamme;
  const kraft = Math.max(k.hitze || 0, wertvoll ? 0.3 + flackern(k.x + k.y) * 0.18 : 0);
  if (kraft < 0.02) return;
  schein(stift, k.x, k.y, k.r * (1 + kraft * 1.1), FARBEN.glut, kraft * 0.75);
  stift.globalAlpha = klemme(kraft * 1.8, 0, 1);
  const punkte = 3 + Math.round((k.hitze || 0) * 6);
  for (let arm = 0; arm < 2 + Math.round((k.hitze || 0) * 2); arm++) {
    for (let i = 1; i <= punkte; i++) {
      const winkel = k.dreh + arm * 2.3 + Math.sin(i * 1.9 + arm) * 0.35;
      const weg = (i / 9) * k.r * 0.92;
      kreis(stift, k.x + Math.cos(winkel) * weg, k.y + Math.sin(winkel) * weg, k.r * (0.09 - i * 0.004), i < 3 && k.hitze > 0.5 ? FARBEN.creme : FARBEN.glut);
    }
  }
  if (k.flamme) kreis(stift, k.x, k.y, k.r * 0.2, FARBEN.creme);
  stift.globalAlpha = 1;
}

// Was auch außerhalb des Lichts zu ahnen ist: Glanz auf dem Wasser, Pilzschein, blitzende Glut
function fernesZeichnen() {
  if (introAn()) for (const p of spiel.karte.pilze) schein(stift, p.x, p.y, CONFIG.pilzLicht * 0.8, FARBEN.glut, p.an * 0.4);
  if (spiel.phase !== "laeuft") return;
  const uhr = stimmung.uhr;
  const ruhig = wenigBewegung.matches;
  spiel.karte.wasser.forEach((w, i) => {
    const glanz = ruhig ? 0.5 : 0.5 + 0.5 * Math.sin(uhr * 1.3 + i * 2.1);
    stift.globalAlpha = 0.08 + glanz * 0.16;
    kreis(stift, w.x + Math.cos(i * 2.4) * w.r * 0.5, w.y + Math.sin(i * 2.4) * w.r * 0.5, 1.6, FARBEN.creme);
    stift.globalAlpha = 1;
  });
  for (const k of spiel.karte.felsen) aderZeichnen(k);
  for (const p of spiel.karte.pilze) schein(stift, p.x, p.y, CONFIG.pilzLicht * 0.8, FARBEN.glut, p.an * 0.4);
  if (!CONFIG.funkelnAlle) return;
  for (const g of spiel.glut) {
    const stufe = CONFIG.glut.indexOf(g.sorte);
    if (!stufe) continue;
    g.takt ??= Math.random() * CONFIG.funkelnAlle;
    const t = (uhr + g.takt) % CONFIG.funkelnAlle;
    const blitz = ruhig ? 0.25 : t < 0.9 ? Math.sin((t / 0.9) * Math.PI) : 0;
    if (!blitz) continue;
    schein(stift, g.x, g.y, 14 + stufe * 9, FARBEN.glut, blitz * 0.55);
    stift.globalAlpha = blitz * 0.9;
    kreis(stift, g.x, g.y, 1 + stufe * 0.9, FARBEN.creme);
    stift.globalAlpha = 1;
  }
}

// Aufsteigende Kreise, die nach oben kleiner werden und zusammen eine Flamme ergeben
function flamme(anzahl, breite, hoehe, radius, farbe) {
  const zeit = stimmung.uhr * (wenigBewegung.matches ? 0.08 : 0.75);
  for (let i = 0; i < anzahl; i++) {
    const weg = (zeit + i * 0.618) % 1;
    // Fester, aber unregelmäßiger Platz je Kreis, sonst entstehen Säulen und Spiralen
    const platz = (Math.sin(i * 127.1 + 3) * 43758.5) % 1;
    const x = platz * breite * (1 - weg) ** 0.8 + (flackern(i * 1.3) * 5 + flackern(9) * 6) * weg;
    kreis(stift, x, 12 - weg * hoehe, radius * (1 - weg) ** 0.75 * Math.min(1, 0.45 + weg * 5), farbe);
  }
}

function steinkreis(vorn) {
  for (let i = 0; i < 11; i++) {
    const winkel = (i / 11) * Math.PI * 2 + 0.2;
    if (Math.sin(winkel) > 0 !== vorn) continue;
    kreis(stift, Math.cos(winkel) * 33, 15 + Math.sin(winkel) * 11, 5.5 + (i % 3), MISCHUNG.stein);
  }
}

function feuerZeichnen(feuer) {
  const not = feuerNot(feuer);
  // Kurz vor dem Ausgehen zuckt die Flamme und duckt sich.
  const wucht = (1 + feuer.auf * 0.5 + flackern(5 + feuer.x) * (0.08 + not * 0.3)) * (0.4 + 0.6 * feuer.da);
  const groesse = (CONFIG.feuerRadius / 32) * (1 + feuerPuls() * CONFIG.pulsStaerke) * stimmung.naehe;
  const flammen = groesse * feuerMass(feuer);
  stift.save();
  stift.translate(feuer.x, feuer.y);
  stift.scale(groesse, groesse);
  steinkreis(false);
  stift.restore();
  if (flammen > 0.03) {
    stift.save();
    stift.translate(feuer.x, feuer.y);
    stift.scale(flammen, flammen);
    kreis(stift, 0, 9, 17, FARBEN.glut);
    flamme(22, 17, 68 * wucht, 14, FARBEN.glut);
    kreis(stift, 0, 11, 9, FARBEN.creme);
    flamme(12, 8, 38 * wucht, 8, FARBEN.creme);
    stift.restore();
  }
  stift.save();
  stift.translate(feuer.x, feuer.y);
  stift.scale(groesse, groesse);
  steinkreis(true);
  stift.restore();
}

// Eine kalte Stelle zeigt als Kreis aus Punkten, wie viel Glut sie noch braucht.
// Trägst du Glut, glimmen so viele Punkte mit, wie du gerade füllen könntest.
function stelleZeichnen(feuer) {
  const n = CONFIG.zuendenAb;
  const dabei = feuer.gesammelt + summe(spiel.getragen);
  for (let i = 0; i < n; i++) {
    const winkel = (i / n) * Math.PI * 2 - Math.PI / 2;
    const x = feuer.x + Math.cos(winkel) * CONFIG.feuerZone;
    const y = feuer.y + Math.sin(winkel) * CONFIG.feuerZone;
    const voll = i < feuer.gesammelt;
    const moeglich = !voll && i < dabei;
    if (voll) schein(stift, x, y, 16, FARBEN.glut, 0.6);
    stift.globalAlpha = (1 - feuer.da) * (voll ? 1 : moeglich ? 0.35 + feuerPuls() * 0.5 : 0.22);
    kreis(stift, x, y, voll ? 5 : 4, voll || moeglich ? FARBEN.glut : FARBEN.creme);
  }
  stift.globalAlpha = 1;
}

function alleFeuerZeichnen() {
  const laeuft = spiel.phase === "laeuft";
  const puls = feuerPuls();
  for (const feuer of spiel.feuer) {
    if (!laeuft && !introAn() && feuer.da < 0.02) continue;
    const { x, y, auf } = feuer;
    schein(stift, x, y, CONFIG.feuerLicht * (1.35 * feuerMass(feuer) + auf * 0.7 + puls * 0.45 * feuer.da) * stimmung.naehe, FARBEN.glut, feuer.da * (0.6 + flackern(3 + x) * 0.08 + auf * 0.25 + puls * 0.25));
    // Beim Abliefern läuft ein Ring vom Feuer nach außen.
    if (!wenigBewegung.matches) ring(x, y, CONFIG.feuerZone + (1 - auf) * 130, FARBEN.creme, auf * 0.5 - 0.02, 2);
    // Geht ein Feuer bald aus, zieht sich ein Ring darum zusammen, auch von Weitem zu sehen.
    const not = feuerNot(feuer);
    if (not) {
      const takt = wenigBewegung.matches ? 0.5 : (stimmung.uhr * 1.1) % 1;
      ring(x, y, CONFIG.feuerZone * (1.5 - takt * 0.8), FARBEN.creme, (0.3 + not * 0.5) * Math.sin(takt * Math.PI), 2.5);
    }
    if (laeuft && feuer.brennt <= 0) stelleZeichnen(feuer);
    feuerZeichnen(feuer);
  }
}

const helferImBild = () => (spiel.phase === "laeuft" ? [...spiel.feuer.flatMap((f) => f.helfer), ...spiel.begleiter] : []);

// Kleine Flamme aus wenigen Kreisen. Trägt sie Glut, kreist das Stück um sie wie beim Funken.
function helferZeichnen() {
  for (const h of helferImBild()) helferFlamme(h, klemme(h.alter * 2, 0, 1));
}

function helferFlamme(h, da) {
  const hopst = wenigBewegung.matches || h.pause > 0 ? 0 : Math.abs(Math.sin(h.alter * 9)) * 3;
  const y = h.y - hopst;
  schein(stift, h.x, y, 40, FARBEN.glut, 0.5 * da);
  [[0, 6.5], [-6, 5], [-11, 3.2], [-15, 1.8]].forEach(([hoch, radius], i) => {
    kreis(stift, h.x + flackern(h.alter + i) * i * 0.9, y + hoch * da, radius * da, FARBEN.glut);
  });
  kreis(stift, h.x, y + 1, 3 * da, FARBEN.creme);
  if (h.traegt) glutKreise(stift, h.x + Math.cos(h.alter * 2.4) * 17, y - 3 + Math.sin(h.alter * 2.4) * 17, CONFIG.glut[0].radius * 0.5, CONFIG.glut[0]);
}

// Verirrte sind klein und glimmen langsam auf und ab. Der Schein ist auch im Dunkeln zu sehen,
// kommst du näher, wird die Flamme wach.
// Ein Loch in der Dunkelheit: schwarze Kreise mit fahlem Rand, die das Licht ringsum schlucken
function schattenZeichnen() {
  if (spiel.phase !== "laeuft") return;
  const uhr = stimmung.uhr * (wenigBewegung.matches ? 0.25 : 1);
  for (const s of spiel.schatten) {
    const da = klemme(s.alter * 1.5, 0, 1);
    const r = CONFIG.schattenRadius * da;
    schein(stift, s.x, s.y, r * 3.4, FARBEN.nacht, 1);
    const beulen = Array.from({ length: 7 }, (_, i) => {
      const winkel = (i / 7) * Math.PI * 2 + uhr * 0.5;
      const weg = r * (0.5 + 0.16 * Math.sin(uhr * 3.2 + i * 2.4));
      return [s.x + Math.cos(winkel) * weg, s.y + Math.sin(winkel) * weg, r * (0.5 + 0.08 * Math.sin(uhr * 2.3 + i * 1.7))];
    });
    for (const [x, y, radius] of beulen) kreis(stift, x, y, radius + 1.8, MISCHUNG.schattenRand);
    for (const [x, y, radius] of beulen) kreis(stift, x, y, radius, FARBEN.nacht);
    kreis(stift, s.x, s.y, r * 0.6, FARBEN.nacht);
    // Der Kern glimmt von dem, was er gefressen hat.
    const kern = 1 + 0.15 * Math.sin(uhr * 5 + s.x * 0.05);
    schein(stift, s.x, s.y, r * 0.95 * kern, FARBEN.glut, 0.55 * da);
    kreis(stift, s.x, s.y, r * 0.2 * kern, FARBEN.glut);
    // Lichtpunkte, die er in sich hineinzieht
    for (let i = 0; i < 10; i++) {
      const t = (uhr * 0.55 + i / 10) % 1;
      const winkel = i * 2.4 + t * 2.2;
      const weg = r * (2.5 - t * 1.6);
      stift.globalAlpha = da * Math.sin(t * Math.PI) * 0.9;
      kreis(stift, s.x + Math.cos(winkel) * weg, s.y + Math.sin(winkel) * weg, 2.6 * (1 - t * 0.5), FARBEN.glut);
    }
    stift.globalAlpha = 1;
  }
}

function verirrteZeichnen() {
  if (spiel.phase !== "laeuft") return;
  for (const v of spiel.verirrte) {
    const atem = wenigBewegung.matches ? 0.6 : 0.5 + 0.5 * Math.sin(v.alter * 2.2);
    const wach = klemme(1.6 - Math.hypot(v.x - spiel.funke.x, v.y - spiel.funke.y) / Math.max(stimmung.licht, 60), 0, 1);
    schein(stift, v.x, v.y, 34 + atem * 26, FARBEN.glut, 0.25 + atem * 0.3);
    helferFlamme({ ...v, pause: 1 }, 0.45 + atem * 0.1 + wach * 0.4);
  }
}

// Drei Lichtpunkte mit Schweif, die einander jagen
function schubZeichnen() {
  const p = spiel.schub.flamme;
  if (!p || spiel.phase !== "laeuft") return;
  const da = klemme(p.alter * 2, 0, 1);
  const dreh = p.alter * (wenigBewegung.matches ? 0.5 : 6);
  schein(stift, p.x, p.y, 52, FARBEN.creme, 0.38 * da);
  for (let i = 0; i < 3; i++) {
    for (let k = 6; k >= 0; k--) {
      const winkel = dreh + (i / 3) * Math.PI * 2 - k * 0.24;
      stift.globalAlpha = da * (1 - k / 8);
      kreis(stift, p.x + Math.cos(winkel) * 13, p.y + Math.sin(winkel) * 13, 4.4 * (1 - k / 9), k ? FARBEN.glut : FARBEN.creme);
    }
  }
  stift.globalAlpha = 1;
}

// Mit Schub zieht der Funke einen Lichtschweif hinter sich her. Er wird schmaler, je weniger übrig ist.
function spurZeichnen() {
  const kraft = 0.45 + 0.55 * klemme(spiel.schub.rest / gilt("schubDauer"), 0, 1);
  for (const p of stimmung.spur) {
    const rest = 1 - p.alter / 0.42;
    stift.globalAlpha = rest * 0.4;
    kreis(stift, p.x, p.y, CONFIG.funkeRadius * rest * kraft, rest > 0.6 ? FARBEN.creme : FARBEN.glut);
  }
  stift.globalAlpha = 1;
}

function teilchenZeichnen() {
  for (const t of stimmung.teilchen) {
    const rest = 1 - t.alter / t.dauer;
    schein(stift, t.x, t.y, t.radius * 4, t.farbe, rest * 0.35);
    stift.globalAlpha = rest;
    kreis(stift, t.x, t.y, t.radius * (0.4 + rest * 0.6), t.farbe);
  }
  stift.globalAlpha = 1;
}

function funkeZeichnen() {
  const f = spiel.funke;
  const imStart = spiel.phase === "start";
  const da = !imStart ? klemme(stimmung.licht / CONFIG.lichtMin, 0, 1) : introDunkel() ? 1 : introAn() ? 0 : stimmung.funkeDa;
  if (da < 0.05) return;
  const r = CONFIG.funkeRadius;
  // Je weniger Licht übrig ist, desto öfter setzt der Funke aus. Cremeweiß wird dann zu Glut.
  const not = imStart ? 0 : lichtNot();
  const hell = 1 - klemme(0.35 + flackern(1) * 1.1, 0, 1) * Math.sqrt(not) * 0.75;
  schein(stift, f.x, f.y, r * (3.4 + hell * 1.4), not ? FARBEN.glut : FARBEN.creme, da * hell * 0.55);
  stift.globalAlpha = da * hell;
  const farbe = not ? FARBEN.glut : FARBEN.creme;
  const dreh = stimmung.uhr * (wenigBewegung.matches ? 0.3 : 1.8);
  const rundum = (anzahl, abstand, groesse, ton) => {
    for (let i = 0; i < anzahl; i++) {
      const winkel = dreh + (i / anzahl) * Math.PI * 2;
      kreis(stift, f.x + Math.cos(winkel) * r * abstand, f.y + Math.sin(winkel) * r * abstand, r * groesse, ton);
    }
  };
  if (spiel.funkenart === "sonne") rundum(7, 1, 0.42, FARBEN.glut);
  if (spiel.funkenart === "kranz") rundum(8, 1.65, 0.16, farbe);
  if (spiel.funkenart === "zwilling") rundum(2, 0.6, 0.62 * (0.75 + hell * 0.25), farbe);
  else kreis(stift, f.x, f.y, r * (0.75 + hell * 0.25), farbe);
  if (not) kreis(stift, f.x, f.y, r * 0.5 * hell, FARBEN.creme);
  stift.globalAlpha = 1;
}

function kreisendeZeichnen() {
  const f = spiel.funke;
  const tempo = wenigBewegung.matches ? 0.4 : 2.4;
  for (const k of stimmung.kreisende) {
    const winkel = k.winkel + stimmung.uhr * tempo * (k.ring % 2 ? -1 : 1);
    glutKreise(stift, f.x + Math.cos(winkel) * k.abstand, f.y + Math.sin(winkel) * k.abstand, k.sorte.radius * 0.45, k.sorte);
  }
}

// Schwacher Schein am Rand des eigenen Lichts, der zum Feuer zeigt
function wegweiserZeichnen() {
  if (spiel.phase !== "laeuft") return;
  const f = spiel.funke;
  const feuer = naechstesFeuer();
  if (!feuer) return;
  const weg = abstandZu(feuer);
  const staerke = klemme((weg - CONFIG.wegweiserAb) / 120, 0, 1) * CONFIG.wegweiserStaerke;
  if (!staerke) return;
  const laenge = Math.max(stimmung.licht, 60);
  // Drei kleiner werdende Lichtkreise in Richtung Feuer
  for (const [abstand, groesse, anteil] of [[0.92, 0.42, 1], [1.2, 0.3, 0.75], [1.42, 0.2, 0.5]]) {
    const d = laenge * abstand;
    schein(stift, f.x + ((feuer.x - f.x) / weg) * d, f.y + ((feuer.y - f.y) / weg) * d, laenge * groesse, FARBEN.glut, staerke * anteil);
  }
}

// ---- Schrift aus Glutpunkten (Titel und Punktzahl) ----

const ZEICHEN = {
  N: "#...#/##..#/##..#/#.#.#/#..##/#..##/#...#",
  c: "..../..../.###/#.../#.../#.../.###",
  h: "#.../#.../###./#..#/#..#/#..#/#..#",
  v: "...../...../#...#/#...#/#...#/.#.#./..#..",
  l: "#./#./#./#./#./#./##",
  L: "#.../#.../#.../#.../#.../#.../####",
  e: "...../...../.###./#...#/#####/#..../.###.",
  t: ".#../.#../####/.#../.#../.#../..##",
  a: "..../..../.##./...#/.###/#..#/.###",
  s: "..../..../.###/#.../.##./...#/###.",
  E: "####/#.../#.../###./#.../#.../####",
  m: "...../...../##.#./#.#.#/#.#.#/#.#.#/#.#.#",
  b: "#.../#.../###./#..#/#..#/#..#/###.",
  r: "..../..../#.##/##../#.../#.../#...",
  " ": "../../../../../../..",
  0: ".###./#...#/#...#/#...#/#...#/#...#/.###.",
  1: ".#./##./.#./.#./.#./.#./###",
  2: ".###./#...#/....#/...#./..#../.#.../#####",
  3: ".###./#...#/....#/..##./....#/#...#/.###.",
  4: "...#./..##./.#.#./#..#./#####/...#./...#.",
  5: "#####/#..../####./....#/....#/#...#/.###.",
  6: ".###./#..../#..../####./#...#/#...#/.###.",
  7: "#####/....#/...#./..#../.#.../.#.../.#...",
  8: ".###./#...#/#...#/.###./#...#/#...#/.###.",
  x: "...../...../#...#/.#.#./..#../.#.#./#...#",
  P: "###./#..#/#..#/###./#.../#.../#...",
  i: "#/./#/#/#/#/#",
  g: "..../..../.###/#..#/.###/...#/###.",
  o: "..../..../.##./#..#/#..#/#..#/.##.",
  z: "..../..../####/...#/.##./#.../####",
  "+": "...../...../..#../..#../#####/..#../..#..",
  9: ".###./#...#/#...#/.####/....#/....#/.###."
};

function zeileAlsPunkte(text) {
  const punkte = [];
  let spalte = 0;
  for (const zeichen of text) {
    const reihen = (ZEICHEN[zeichen] ?? ZEICHEN[" "]).split("/");
    reihen.forEach((reihe, y) => [...reihe].forEach((p, x) => p === "#" && punkte.push([spalte + x, y])));
    spalte += reihen[0].length + 1;
  }
  return { punkte, spalten: spalte - 1 };
}

// Nach einem Level: drei kleine Sonnen, für jeden Stern leuchtet eine auf.
function sterneZeichnen() {
  const unten = ansicht.h / 2 - feuerraum() - 46;
  const r = Math.min(klemme(Math.min(ansicht.b, ansicht.h) / 13, 18, 44), (unten - 8) / 2.4);
  stift.setTransform(ansicht.dpr, 0, 0, ansicht.dpr, 0, 0);
  for (let i = 0; i < 3; i++) {
    const x = ansicht.b / 2 + (i - 1) * r * 2.7;
    const y = unten - r * (i === 1 ? 1.45 : 1.1);
    for (let k = 0; k < 9; k++) {
      const winkel = (k / 9) * Math.PI * 2;
      kreis(stift, x + Math.cos(winkel) * r * 0.62, y + Math.sin(winkel) * r * 0.62, r * 0.27, MISCHUNG.boden);
    }
    kreis(stift, x, y, r * 0.5, MISCHUNG.erde);
    if (i >= spiel.sterne) continue;
    const t = wenigBewegung.matches ? 1 : klemme((stimmung.schriftAlter - 0.25 - i * 0.35) * 3.5, 0, 1);
    const da = t + Math.sin(t * Math.PI) * 0.3; // schwillt kurz über
    if (!t) continue;
    schein(stift, x, y, r * 2 * da, FARBEN.glut, 0.5);
    for (let k = 0; k < 9; k++) {
      const winkel = (k / 9) * Math.PI * 2;
      kreis(stift, x + Math.cos(winkel) * r * 0.62 * da, y + Math.sin(winkel) * r * 0.62 * da, r * (0.25 + flackern(k * 2 + i * 5) * 0.05) * da, FARBEN.glut);
    }
    kreis(stift, x, y, r * 0.5 * da, FARBEN.creme);
  }
}

// Halbe Höhe in Pixeln, die in der Bildmitte für das Feuer frei bleibt
function feuerraum() {
  return CONFIG.feuerRadius * 2 * ansicht.faktor * (spiel.phase === "start" ? NAEHE_START : 1.45);
}

function schriftZeichnen() {
  if (spiel.phase === "laeuft") return;
  if (introDunkel()) return;
  if (spiel.phase === "ende" && spiel.level) return sterneZeichnen();
  const start = spiel.phase === "start";
  const breit = ansicht.b > ansicht.h * 1.1;
  const texte = !start ? [String(spiel.punkte)] : breit ? ["Last Ember"] : ["Last", "Ember"];
  const zeilen = texte.map(zeileAlsPunkte);
  const hoehe = zeilen.length * 10 - 3; // sieben Punkte je Zeile, drei Abstand
  const unten = ansicht.h / 2 - feuerraum() - (start ? 12 : 46);
  const raster = Math.min(
    (ansicht.b * 0.84) / Math.max(...zeilen.map((z) => z.spalten)),
    (unten - 8) / hoehe,
    klemme(Math.min(ansicht.b, ansicht.h) / 48, 7, 15)
  );
  stift.setTransform(ansicht.dpr, 0, 0, ansicht.dpr, 0, 0);
  zeilen.forEach(({ punkte, spalten }, nr) => {
    const links = ansicht.b / 2 - ((spalten - 1) / 2) * raster;
    const oben = unten - (hoehe - nr * 10 - 0.5) * raster;
    for (const [sx, sy] of punkte) {
      if (stimmung.flug) {
        // Jeder Punkt fliegt als Glut in einem Bogen aus dem Feuer an seinen Platz.
        const los = ((sx * 7 + sy * 13 + nr * 5) % 17) / 17;
        const t = klemme((stimmung.schriftAlter - los * 0.35) * 1.5, 0, 1);
        const da = 1 - (1 - t) ** 3;
        const bogen = Math.sin(t * Math.PI) * raster * 5 * (los - 0.5);
        const x = ansicht.b / 2 + (links + sx * raster - ansicht.b / 2) * da + bogen;
        const y = ansicht.h / 2 + (oben + sy * raster - ansicht.h / 2) * da + bogen * 0.4;
        if (t > 0 && t < 1) {
          kreis(stift, x, y, raster * (0.3 + 0.25 * da), FARBEN.glut);
          continue;
        }
        if (!t) continue;
      }
      // Die Punkte glimmen nacheinander auf, von unten nach oben wie angefacht.
      const da = wenigBewegung.matches || stimmung.flug ? 1 : klemme((stimmung.schriftAlter - (6 - sy) * 0.05 - sx * 0.008) * 4, 0, 1);
      const glimmen = flackern(sx * 0.9 + sy * 1.7 + nr * 5);
      kreis(stift, links + sx * raster, oben + sy * raster, raster * (0.41 + glimmen * 0.05) * da, glimmen > 0.62 ? FARBEN.glut : FARBEN.creme);
    }
  });
}

// Steigt nach dem Abliefern über dem Feuer auf und verblasst
function gutschriftZeichnen() {
  const { text, x: mitteX, y: mitteY, alter, dauer = 1.3 } = stimmung.gutschrift;
  if (alter > dauer || spiel.phase !== "laeuft") return;
  const { punkte, spalten } = zeileAlsPunkte(text);
  const raster = 5.5;
  const steigt = wenigBewegung.matches ? 0 : 22 * (1 - (1 - alter / dauer) ** 3);
  // Am Rand rückt die Schrift herein, ganz oben steht sie unter dem Feuer.
  const platz = Math.max(feld.halbB - ((spalten - 1) / 2) * raster - 10, 0);
  const x0 = klemme(mitteX, -platz, platz);
  const y0 = mitteY - 164 < -feld.halbH ? mitteY + 78 : mitteY - 132;
  stift.globalAlpha = klemme((dauer - alter) * 2.5, 0, 1);
  for (const [x, y] of punkte) {
    kreis(stift, x0 + (x - (spalten - 1) / 2) * raster, y0 - steigt + y * raster, raster * 0.43 * klemme(alter * 8, 0, 1), FARBEN.creme);
  }
  stift.globalAlpha = 1;
}

function zeichnen() {
  const f = spiel.funke;
  const massstab = ansicht.faktor * ansicht.dpr * kamera.z;

  stift.setTransform(1, 0, 0, 1, 0, 0);
  stift.fillStyle = FARBEN.nacht;
  stift.fillRect(0, 0, leinwand.width, leinwand.height);
  beleuchtetesZeichnen(massstab);
  const beben = wenigBewegung.matches ? 0 : stimmung.beben ** 2 * 5 * massstab;
  const bx = Math.sin(stimmung.uhr * 90) * beben;
  const by = Math.cos(stimmung.uhr * 71) * beben;
  const mitteX = leinwand.width / 2 + bx - kamera.x * massstab;
  const mitteY = leinwand.height / 2 + by - kamera.y * massstab;
  stift.setTransform(massstab, 0, 0, massstab, mitteX, mitteY);
  umrisseZeichnen();
  stift.setTransform(1, 0, 0, 1, 0, 0);
  stift.drawImage(ebene, bx, by);
  stift.setTransform(massstab, 0, 0, massstab, mitteX, mitteY);

  // Das Licht flackert nur in der Helligkeit. Sein Rand bleibt ruhig, damit der
  // Radius verlässlich zeigt, wie viel Leben übrig ist.
  schein(stift, f.x, f.y, stimmung.licht, FARBEN.glut, 0.26 + flackern(2) * 0.03);
  ring(f.x, f.y, stimmung.licht, FARBEN.creme, 0.13 + lichtNot() * 0.25, 1.5);

  fernesZeichnen();
  wegweiserZeichnen();
  // Auf dem Startbildschirm zieht der Funke mal hinter, mal vor dem Feuer vorbei.
  const dahinter = spiel.phase === "start" && !introAn() && f.y < 14;
  if (dahinter) {
    spurZeichnen();
    funkeZeichnen();
  }
  alleFeuerZeichnen();
  if (introAn() && !introDunkel()) schein(stift, 0, 0, 480, FARBEN.creme, 0.7 * (1 - (stimmung.intro - INTRO.flug) / 0.4));
  schattenZeichnen();
  verirrteZeichnen();
  schubZeichnen();
  helferZeichnen();
  teilchenZeichnen();
  if (!dahinter) spurZeichnen();
  kreisendeZeichnen();
  if (!dahinter) funkeZeichnen();
  // Mit der Maus zeigt ein kleiner Kreis das Ziel, der normale Zeiger ist ausgeblendet.
  if (spiel.maus && spiel.phase === "laeuft") ring(spiel.ziel.x, spiel.ziel.y, 6, FARBEN.creme, 0.45, 1.5);
  gutschriftZeichnen();
  schriftZeichnen();
}

function schreibe(id, wert) {
  const el = $(id);
  if (el.textContent !== String(wert)) el.textContent = wert;
}

function anzeigen() {
  schreibe("zeit", Math.max(0, Math.ceil(spiel.zeit)));
  $("zeit").classList.toggle("ist-knapp", spiel.zeit <= 10);
  $("zeit").classList.toggle("ist-letzte", spiel.phase === "laeuft" && spiel.zeit <= 5 && !wenigBewegung.matches);
  if ($("zeit-sterne")) {
    $("zeit-sterne").hidden = !spiel.level;
    const noch = spiel.level ? sterneVerdient(levelPlan(), CONFIG.rundenzeit - Math.max(spiel.zeit, 0)) : 0;
    [...$("zeit-sterne").children].forEach((stern, i) => stern.classList.toggle("ist-an", i < noch));
  }
  if (spiel.level && $("ziel-name")) {
    const { ziel, menge } = levelPlan();
    schreibe("ziel-name", txt(ZIELE[ziel].kurz));
    schreibe("punkte", ziel === "ueberleben" ? ZIELE[ziel].stand() : `${Math.min(ZIELE[ziel].stand(), menge)}/${menge}`);
  } else {
    if ($("ziel-name")) schreibe("ziel-name", txt("Punkte"));
    schreibe("punkte", spiel.punkte);
  }
  schreibe("getragen", spiel.getragen.length ? `+${summe(spiel.getragen)}` : 0);
}

// ---- Steuerung ----

function zielSetzen(e) {
  spiel.maus = e.pointerType === "mouse";
  const rahmen = leinwand.getBoundingClientRect();
  const px = e.clientX - rahmen.left;
  let py = e.clientY - rahmen.top;
  // Zum unteren Rand hin schrumpft der Abstand, sonst wäre der Rand unerreichbar.
  if (e.pointerType === "touch") py -= klemme(rahmen.height - py, 0, CONFIG.fingerAbstand);
  spiel.ziel.x = klemme((px - ansicht.b / 2) / ansicht.faktor, -feld.halbB, feld.halbB);
  spiel.ziel.y = klemme((py - ansicht.h / 2) / ansicht.faktor, -feld.halbH, feld.halbH);
}

function neueRundeErlaubt() {
  if (introAn() || ["laeuft", "wahl", "weg"].includes(spiel.phase)) return false;
  return spiel.phase === "start" || performance.now() - spiel.endeUm >= CONFIG.neustartSperre * 1000;
}

window.addEventListener("pointerdown", (e) => {
  if (!e.isPrimary) return;
  if (introAn()) return introBeenden();
  if (neueRundeErlaubt()) loslegen(e);
  else zielSetzen(e);
});
window.addEventListener("pointermove", (e) => {
  if (e.isPrimary) zielSetzen(e);
});
window.addEventListener("contextmenu", (e) => e.preventDefault());

// Tastatur: Eingabe oder Leertaste startet, M schaltet den Ton um, F das Vollbild.
window.addEventListener("keydown", (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest(".test") || pausiert()) return;
  if (introAn()) {
    e.preventDefault();
    return introBeenden();
  }
  if (e.key.toLowerCase() === "m") tonUmschalten();
  if (e.key.toLowerCase() === "f") vollbildUmschalten();
  if (e.key === "Escape" && spiel.phase === "weg") startZeigen();
  if (spiel.phase === "wahl" && spiel.auswahl?.[Number(e.key) - 1]) gabeNehmen(spiel.auswahl[Number(e.key) - 1]);
  if ((e.key === "Enter" || e.key === " ") && !e.target.closest("button, a") && neueRundeErlaubt()) {
    e.preventDefault();
    Ton.wecken();
    loslegen();
  }
});
// Maus und Finger starten schon über pointerdown. Das hier ist für Vorleseprogramme.
$("nochmal").addEventListener("click", () => {
  if (!neueRundeErlaubt()) return;
  if (!spiel.level || !spiel.sterne) loslegen();
  else if (spiel.level < LEVELS.length) levelStarten(spiel.level + 1);
  else wegZeigen(spiel.level);
});
if (LEVELS.length) {
  $("modi").hidden = $("zum-weg").hidden = false;
  $("zu-level").addEventListener("click", () => wegZeigen());
  $("zu-endlos").addEventListener("click", endlosZeigen);
  $("zum-weg").addEventListener("click", () => wegZeigen(spiel.level || levelNaechstes()));
  $("wiederholen").addEventListener("click", () => levelStarten(spiel.level));
  $("weg-spielen").addEventListener("click", () => levelStarten(levelGewaehlt));
  $("weg-zurueck").addEventListener("click", startZeigen);
  $("verlassen").addEventListener("click", () => {
    $("einstellungen").close();
    if (spiel.level) wegZeigen(spiel.level);
    else startZeigen();
  });
  for (const id of ["modi", "zum-weg", "wiederholen", "weg"]) $(id).addEventListener("pointerdown", (e) => e.stopPropagation());
}

for (const knopf of document.querySelectorAll("[data-stufe]")) {
  knopf.addEventListener("click", () => stufeWaehlen(knopf.dataset.stufe));
}
$("stufen").addEventListener("pointerdown", (e) => e.stopPropagation());
$("wahl")?.addEventListener("pointerdown", (e) => e.stopPropagation());
// Fragezeichen: Direkt nach einem Update kann der Browser noch die alte Seite ohne Link haben.
$("feedback")?.addEventListener("pointerdown", (e) => e.stopPropagation());

// ---- Einstellungen (Rädchen oben rechts) ----

// Solange die Tafel offen ist, steht eine laufende Runde still.
const pausiert = () => ["einstellungen", "funkentafel", "endlostafel"].some((id) => $(id)?.open);

function schalten(id, an) {
  $(id).textContent = txt(an ? "An" : "Aus");
  $(id).setAttribute("aria-checked", String(an));
}

function tonBeschriften() {
  schalten("ton", Ton.istAn());
  if ($("lautstaerke")) $("lautstaerke").disabled = !Ton.istAn();
}
function tonUmschalten() {
  Ton.umschalten();
  tonBeschriften();
}
$("ton").addEventListener("click", tonUmschalten);

function vollbildUmschalten() {
  if (!document.fullscreenEnabled) return;
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(() => {});
}
$("vollbild").addEventListener("click", vollbildUmschalten);
document.addEventListener("fullscreenchange", () => schalten("vollbild", Boolean(document.fullscreenElement)));

const fertigBeschriften = () => ($("fertig").textContent = txt(spiel.phase === "laeuft" ? "Weiterspielen" : "Fertig"));

function spracheWaehlen(neu) {
  sprache = neu;
  $("sprache").value = neu;
  try {
    localStorage.setItem(SPRACHE, neu);
  } catch { /* gilt dann bis zum Neuladen */ }
  festeTexteSetzen();
  fertigBeschriften();
  for (const id of ["ton", "vollbild", "ruhig"]) schalten(id, $(id).getAttribute("aria-checked") === "true");
  for (const knopf of document.querySelectorAll('[data-stufe][aria-pressed="true"]')) $("stufen-info").textContent = knopf.dataset.info;
  funkenZeigen();
  if (LEVELS.length) modiZeigen();
  if (spiel.phase === "weg") {
    const { scrollTop } = $("weg-rolle");
    wegZeigen(levelGewaehlt);
    $("weg-rolle").scrollTop = scrollTop;
  }
  if (spiel.phase === "wahl" || spiel.phase === "ende") endeTexte?.();
  if (spiel.phase === "laeuft") {
    anzeigen();
    if (spiel.level) $("auftrag").textContent = zielSatz(levelPlan());
  }
}
if ($("sprache") && typeof TEXTE !== "undefined") {
  $("sprache-zeile").hidden = false;
  $("sprache").append(...Object.entries(SPRACHEN).map(([kurz, name]) => new Option(name, kurz)));
  $("sprache").value = sprache;
  $("sprache").addEventListener("change", (e) => spracheWaehlen(e.target.value));
}

// Die Abfrage schützt vor einer noch gemerkten alten Seite ohne Rädchen.
if ($("einstellungen")) {
  const tafel = $("einstellungen");
  $("vollbild-zeile").hidden = !document.fullscreenEnabled;
  schalten("ruhig", wenigBewegung.matches);
  $("ruhig").addEventListener("click", () => {
    wenigBewegung.gewaehlt = !wenigBewegung.matches;
    schalten("ruhig", wenigBewegung.gewaehlt);
    try {
      localStorage.setItem(RUHIG, wenigBewegung.gewaehlt ? "an" : "aus");
    } catch { /* gilt dann bis zum Neuladen */ }
  });
  $("lautstaerke").value = CONFIG.lautstaerke;
  $("lautstaerke").addEventListener("input", (e) => Ton.lautstaerke(Number(e.target.value)));
  $("lautstaerke").addEventListener("change", () => Ton.sammeln(1, 1)); // Hörprobe
  $("zahnrad").addEventListener("pointerdown", (e) => e.stopPropagation());
  $("zahnrad").addEventListener("click", () => {
    fertigBeschriften();
    if ($("verlassen")) $("verlassen").hidden = spiel.phase !== "laeuft" || !LEVELS.length;
    tafel.showModal();
  });
  $("fertig").addEventListener("click", () => tafel.close());
  // Ein Klick neben die Tafel schließt sie. Er darf weder starten noch den Funken lenken.
  tafel.addEventListener("click", (e) => {
    if (e.target === tafel) tafel.close();
  });
  for (const art of ["pointerdown", "pointermove"]) tafel.addEventListener(art, (e) => e.stopPropagation());
}
if ($("endlostafel")) {
  const tafel = $("endlostafel");
  $("endlos-zurueck").addEventListener("click", () => tafel.close());
  tafel.addEventListener("click", (e) => {
    if (e.target === tafel) tafel.close();
  });
  for (const art of ["pointerdown", "pointermove"]) tafel.addEventListener(art, (e) => e.stopPropagation());
}
// Knopf „Dein Funke“ auf dem Startbildschirm und dem Levelweg
if ($("funkentafel")) {
  const tafel = $("funkentafel");
  $("funkenknopf").hidden = false;
  $("funkenknopf").addEventListener("pointerdown", (e) => e.stopPropagation());
  $("funkenknopf").addEventListener("click", () => {
    funkenZeigen();
    tafel.showModal();
    $("funken").querySelector('[aria-pressed="true"]').focus();
  });
  $("funken-fertig").addEventListener("click", () => tafel.close());
  tafel.addEventListener("click", (e) => {
    if (e.target === tafel) tafel.close();
  });
  for (const art of ["pointerdown", "pointermove"]) tafel.addEventListener(art, (e) => e.stopPropagation());
}
// Die Knöpfe oben dürfen weder den Funken lenken noch eine Runde starten.
for (const id of ["ton", "vollbild"]) $(id).addEventListener("pointerdown", (e) => e.stopPropagation());
// Handys geben den Ton erst beim Loslassen frei, Computer schon beim Drücken.
for (const art of ["pointerdown", "pointerup", "click"]) window.addEventListener(art, Ton.wecken);

// ---- Hauptschleife ----

let letztesBild = performance.now();
const messung = { bilder: 0, zeit: 0 };

// Kommt ein Gerät nicht mit, wird etwas gröber gezeichnet. Das Spiel selbst bleibt gleich.
function leistungPruefen(dauer) {
  if (dauer > 0.25) return; // Pause, zum Beispiel ein anderer Tab
  messung.bilder++;
  messung.zeit += dauer;
  if (messung.bilder < 90) return;
  const zuLangsam = messung.zeit / messung.bilder > 0.022;
  messung.bilder = messung.zeit = 0;
  if (!zuLangsam || ansicht.dpr <= 1.25) return;
  ansicht.dprMax = Math.max(1.25, ansicht.dpr - 0.375);
  groesseAnpassen();
}

function bild(jetzt) {
  // Nach einer Pause (anderer Tab) läuft das Spiel weiter, statt einen Sprung zu machen.
  const dauer = Math.max(0, (jetzt - letztesBild) / 1000);
  const dt = Math.min(dauer, 0.05);
  letztesBild = jetzt;
  if (spiel.phase === "laeuft" && !pausiert()) {
    schritt(dt);
    leistungPruefen(dauer);
  }
  stimmungBewegen(dt);
  const nah = naechstesFeuer();
  Ton.stimmen(nah ? klemme(1 - abstandZu(nah) / 500, 0, 1) : 0, spiel.phase === "laeuft" && !pausiert() ? lichtNot() : 0);
  if (spiel.phase !== "weg") zeichnen(); // Der Levelweg verdeckt das Feld.
  anzeigen();
  requestAnimationFrame(bild);
}

for (const [name, farbe] of Object.entries(FARBEN)) document.documentElement.style.setProperty(`--${name}`, farbe);
document.querySelector('meta[name="theme-color"]').content = FARBEN.nacht;
stufeLaden();
levelLaden();
funkenartLaden();
funkenZeigen();
if (LEVELS.length) modiZeigen();
tonBeschriften();
new ResizeObserver(groesseAnpassen).observe(leinwand);
groesseAnpassen();
introStarten(); // Erst jetzt gibt es das Feuer, das es entzündet.
requestAnimationFrame(bild);

// Testmodus: wird nur mit ?debug=1 in der Adresse überhaupt geladen.
if (TESTMODUS) {
  const skript = document.createElement("script");
  skript.src = "debug.js?v=9";
  document.body.append(skript);
}
