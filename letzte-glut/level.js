// Alle Level von „Last Ember“: Karten, Ziele und Sterne zum Einstellen.
//
// Karte: 13 Reihen zu 9 Zeichen, hochkant gezeichnet. Auf breiten Bildschirmen dreht das Spiel sie.
//   +  Lagerfeuer (immer genau in der Mitte, rundherum etwas Platz lassen)
//   F  kalte Feuerstelle zum Entzünden
//   o  kleiner Stein    O  großer Stein    A  Stein mit wertvoller Glut    M  Stein mit gefangener Mini-Flamme
//   ~  Wasser           p  Leuchtpilze     v  verirrte Mini-Flamme         .  frei
//
// Ziel:    punkte, feuer (gleichzeitig brennend), steine, schatten, mini (zum Feuer gebracht)
//          oder ueberleben (die ganze Zeit durchhalten)
// sterne:  [Sekunden für drei Sterne, Sekunden für zwei]. Einen gibt es immer, wenn das Ziel erreicht ist.
//          Beim Überleben zählen stattdessen die Feuer, die am Ende brennen.
// werte:   Abweichungen von „basis“. Jeder Name ist ein Wert aus config.js.
const LEVEL = {
  // Gilt in allen Levels, egal welche Schwierigkeit für „Endlos“ gewählt ist
  basis: {
    rundenzeit: 75,        // Sekunden, die ein Level höchstens dauert
    lichtVerlust: 13,
    feuerStart: 26,
    feuerJePunkt: 1,
    zuendenAb: 8,
    helferBrennt: 1.6,
    schattenAb: 1,
    schattenMax: 0         // Schatten kommen nur, wo ein Level sie nennt
  },
  liste: [
    { // 1
      ort: "Lichtung", ziel: "punkte", menge: 12, sterne: [15, 25],
      karte: [
        ".........",
        "....p....",
        ".........",
        ".p.....p.",
        ".........",
        ".........",
        "....+....",
        ".........",
        ".........",
        ".p.....p.",
        ".........",
        "....p....",
        "........."
      ]
    },
    { // 2
      ort: "Lichtung", ziel: "feuer", menge: 2, sterne: [15, 25],
      karte: [
        ".........",
        "....F....",
        ".........",
        ".p.....p.",
        ".........",
        ".........",
        "....+....",
        ".........",
        ".........",
        ".p..o..p.",
        ".........",
        "....p....",
        "........."
      ]
    },
    { // 3
      ort: "Lichtung", ziel: "punkte", menge: 50, sterne: [20, 30],
      karte: [
        "..p......",
        ".........",
        "......F..",
        ".o.......",
        ".........",
        ".........",
        "....+....",
        ".........",
        "......p..",
        ".p.....o.",
        ".........",
        "..F......",
        "......p.."
      ]
    },
    { // 4
      ort: "Lichtung", ziel: "steine", menge: 3, sterne: [15, 25],
      karte: [
        ".........",
        "..o...o..",
        "....p....",
        ".........",
        ".o.....o.",
        ".........",
        "....+....",
        ".........",
        "..p...p..",
        "....o....",
        ".........",
        "..F...o..",
        "........."
      ]
    },
    { // 5
      ort: "Steinfeld", ziel: "mini", menge: 3, sterne: [15, 25],
      karte: [
        "v.......o",
        "..o...p..",
        ".....o...",
        ".o.......",
        ".......o.",
        ".........",
        "....+....",
        ".........",
        ".o.......",
        ".......ov",
        "...o.....",
        "..p...o..",
        "v.......o"
      ]
    },
    { // 6
      ort: "Steinfeld", ziel: "steine", menge: 6, sterne: [25, 35],
      karte: [
        "..O...o..",
        ".........",
        "o...F...o",
        ".........",
        "..A...o..",
        ".........",
        "....+....",
        ".........",
        "..o...A..",
        ".........",
        "o...p...o",
        ".........",
        "..o...O.."
      ]
    },
    { // 7
      ort: "Steinfeld", ziel: "feuer", menge: 3, sterne: [25, 35],
      werte: { lichtVerlust: 11.3, feuerStart: 29, feuerJePunkt: 1.15, helferBrennt: 1.78, feuerNeu: 18 },
      karte: [
        "...o.o...",
        ".F.......",
        ".....o...",
        "..o....p.",
        ".........",
        "o........",
        "....+....",
        "........o",
        ".........",
        ".p....o..",
        "...o.....",
        ".......F.",
        "...o.o..."
      ]
    },
    { // 8
      ort: "Steinfeld", ziel: "punkte", menge: 110, sterne: [35, 45],
      werte: { lichtVerlust: 14.8, feuerStart: 23, feuerJePunkt: 0.9, helferBrennt: 1.38 },
      karte: [
        "o...o...o",
        "..F......",
        ".......o.",
        ".o..p....",
        ".......o.",
        ".........",
        "....+....",
        ".........",
        ".o.......",
        "....p..o.",
        ".o.......",
        "......F..",
        "o...o...o"
      ]
    },
    { // 9
      ort: "Ufer", ziel: "punkte", menge: 100, sterne: [25, 35],
      werte: { lichtVerlust: 13.8, feuerStart: 25, feuerJePunkt: 0.98, helferBrennt: 1.5 },
      karte: [
        "....p....",
        ".........",
        "~~.....~~",
        "~~..F..~~",
        "~~.....~~",
        ".........",
        "....+....",
        ".........",
        "~~.....~~",
        "~~..F..~~",
        "~~.....~~",
        ".........",
        "....p...."
      ]
    },
    { // 10
      ort: "Ufer", ziel: "schatten", menge: 2, sterne: [20, 30],
      werte: { schattenMax: 1, schattenPause: 7, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 12.7, feuerStart: 27, feuerJePunkt: 1.05, helferBrennt: 1.62 },
      karte: [
        "p.......p",
        "..~~~~~..",
        "...~~~...",
        ".........",
        ".o.....o.",
        ".........",
        "....+....",
        ".........",
        ".o.....o.",
        ".........",
        "...~~~...",
        "..~~~~~..",
        "p.......p"
      ]
    },
    { // 11
      ort: "Ufer", ziel: "ueberleben",
      werte: { rundenzeit: 60, schattenMax: 1, schattenPause: 9, schattenFrisst: 4, schattenLicht: 22, lichtVerlust: 14.1, feuerStart: 24, feuerJePunkt: 0.95, helferBrennt: 1.46 },
      karte: [
        "~~~......",
        "~~....F..",
        "~.....p..",
        ".........",
        "......o..",
        ".........",
        "....+....",
        ".........",
        "..o......",
        ".........",
        "..p.....~",
        "..F....~~",
        "......~~~"
      ]
    },
    { // 12
      ort: "Ufer", ziel: "feuer", menge: 3, sterne: [35, 45],
      werte: { rundenzeit: 90, zuendenAb: 7, lichtVerlust: 12.3, feuerStart: 27, feuerJePunkt: 1.08, helferBrennt: 1.66, feuerNeu: 18 },
      karte: [
        ".........",
        "....F....",
        ".........",
        "~~~~~.~~~",
        ".........",
        ".........",
        "....+....",
        ".........",
        ".........",
        "~~~.~~~~~",
        ".........",
        "....F....",
        "........."
      ]
    },
    { // 13
      ort: "Moor", ziel: "mini", menge: 5, sterne: [25, 35],
      werte: { rundenzeit: 90, lichtVerlust: 16.2, feuerStart: 20, feuerJePunkt: 0.8, helferBrennt: 1.22 },
      karte: [
        "v~.....~v",
        "~~.....~~",
        "....p....",
        "..~~.....",
        "......~~.",
        ".........",
        "v...+....",
        ".........",
        ".~~......",
        ".....~~..",
        "....p....",
        "~~.....~~",
        "v~.....~v"
      ]
    },
    { // 14
      ort: "Moor", ziel: "schatten", menge: 6, sterne: [40, 55],
      werte: { rundenzeit: 90, schattenMax: 2, schattenPause: 10, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 16.2, feuerStart: 20, feuerJePunkt: 0.8, helferBrennt: 1.22 },
      karte: [
        "..~...~..",
        "p.......p",
        "....F....",
        "~.......~",
        "..p...p..",
        ".........",
        "....+....",
        ".........",
        "..p...p..",
        "~.......~",
        "....F....",
        "p.......p",
        "..~...~.."
      ]
    },
    { // 15
      ort: "Moor", ziel: "steine", menge: 9, sterne: [40, 50],
      werte: { rundenzeit: 90, lichtVerlust: 12.7, feuerStart: 27, feuerJePunkt: 1.05, helferBrennt: 1.62 },
      karte: [
        "~.o...o.~",
        "....A....",
        ".o.....o.",
        "~...~...~",
        "..o...o..",
        ".........",
        "....+....",
        ".........",
        "..o...o..",
        "~...~...~",
        ".o.....o.",
        "....A....",
        "~.o...o.~"
      ]
    },
    { // 16
      ort: "Moor", ziel: "punkte", menge: 160, sterne: [55, 80],
      werte: { rundenzeit: 90, schattenMax: 1, schattenPause: 12, lichtVerlust: 12.3, feuerStart: 27, feuerJePunkt: 1.08, helferBrennt: 1.66 },
      karte: [
        "p...~...p",
        "..F.~....",
        "....~....",
        "~~.....~~",
        "..o...o..",
        ".........",
        "....+....",
        ".........",
        "..o...o..",
        "~~.....~~",
        "....~....",
        "....~.F..",
        "p...~...p"
      ]
    },
    { // 17
      ort: "Schlucht", ziel: "feuer", menge: 3, sterne: [35, 50],
      werte: { rundenzeit: 90, zuendenAb: 5, lichtVerlust: 12, feuerStart: 28, feuerJePunkt: 1.1, helferBrennt: 1.7, feuerNeu: 20 },
      karte: [
        "....F....",
        ".........",
        "OOoOOOoOO",
        ".........",
        "....p....",
        ".........",
        "....+....",
        ".........",
        "....p....",
        ".........",
        "OOoOOOoOO",
        ".........",
        "....F...."
      ]
    },
    { // 18
      ort: "Schlucht", ziel: "schatten", menge: 9, sterne: [60, 80],
      werte: { rundenzeit: 90, schattenMax: 2, schattenPause: 10, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 16.2, feuerStart: 20, feuerJePunkt: 0.8, helferBrennt: 1.22 },
      karte: [
        "O...p...O",
        "O.......O",
        "....F....",
        "O.......O",
        "O..o.o..O",
        ".........",
        "....+....",
        ".........",
        "O..o.o..O",
        "O.......O",
        "....F....",
        "O.......O",
        "O...p...O"
      ]
    },
    { // 19
      ort: "Schlucht", ziel: "ueberleben",
      werte: { schattenMax: 2, schattenPause: 12, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 13.2, feuerStart: 26, feuerJePunkt: 1.02, helferBrennt: 1.56 },
      karte: [
        "F..O.O..v",
        "...O.O...",
        "...M.o...",
        ".........",
        "O.O...O.O",
        ".........",
        "....+....",
        ".........",
        "O.O...O.O",
        ".........",
        "...o.M...",
        "...O.O...",
        "v..O.O..F"
      ]
    },
    { // 20
      ort: "Schlucht", ziel: "feuer", menge: 4, sterne: [30, 45],
      werte: { rundenzeit: 90, schattenMax: 1, schattenPause: 12, schattenFrisst: 2, schattenLicht: 18, zuendenAb: 5, lichtVerlust: 12.5, feuerStart: 27, feuerJePunkt: 1.07, helferBrennt: 1.64, feuerNeu: 22 },
      karte: [
        "F.......F",
        ".........",
        "OO.OoO.OO",
        "....p....",
        ".........",
        ".........",
        "....+....",
        ".........",
        ".........",
        "....p....",
        "~~~.A.~~~",
        ".........",
        "....F...."
      ]
    },
    { // 21
      ort: "Höhle", ziel: "feuer", menge: 3, sterne: [35, 45],
      werte: { rundenzeit: 90, lichtMax: 155, lichtVerlust: 12.3, feuerStart: 27, feuerJePunkt: 1.08, helferBrennt: 1.66, feuerNeu: 18, zuendenAb: 7 },
      karte: [
        "OO..F..OO",
        "O.......O",
        "O..OoO..O",
        "....p....",
        "OO.....OO",
        ".........",
        "....+....",
        ".........",
        "OO.....OO",
        "....p....",
        "O..OoO..O",
        "O.......O",
        "OO..F..OO"
      ]
    },
    { // 22
      ort: "Höhle", ziel: "steine", menge: 10, sterne: [50, 70],
      werte: { rundenzeit: 90, lichtMax: 155, lichtVerlust: 14.8, feuerStart: 23, feuerJePunkt: 0.9, helferBrennt: 1.38 },
      karte: [
        "A.O.O.O.A",
        "..o.o.o..",
        "O.......O",
        "..o.A.o..",
        "O.......O",
        ".........",
        "....+....",
        ".........",
        "O.......O",
        "..o.A.o..",
        "O.......O",
        "..o.o.o..",
        "A.O.O.O.A"
      ]
    },
    { // 23
      ort: "Höhle", ziel: "mini", menge: 6, sterne: [30, 40],
      werte: { rundenzeit: 90, lichtMax: 155, lichtVerlust: 12.7, feuerStart: 27, feuerJePunkt: 1.05, helferBrennt: 1.62 },
      karte: [
        "v.O.M.O..",
        "..O...O..",
        "O...p...O",
        ".OO...OO.",
        ".........",
        "O.......O",
        "v...+...v",
        "O.......O",
        ".........",
        ".OO...OO.",
        "O...p...O",
        "..O...O..",
        "..O.M.O.v"
      ]
    },
    { // 24
      ort: "Höhle", ziel: "ueberleben",
      werte: { lichtMax: 155, schattenMax: 1, schattenPause: 10, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 13.4, feuerStart: 25, feuerJePunkt: 1, helferBrennt: 1.54 },
      karte: [
        "..O.F.O..",
        "..O...O..",
        "....o....",
        "O.......O",
        "...p.p...",
        "O.......O",
        "....+....",
        "O.......O",
        "...p.p...",
        "O.......O",
        "....o....",
        "..O...O..",
        "..O.F.O.."
      ]
    },
    { // 25
      ort: "Höhle", ziel: "punkte", menge: 170, sterne: [65, 85],
      werte: { rundenzeit: 90, lichtMax: 155, lichtVerlust: 13.2, feuerStart: 26, feuerJePunkt: 1.02, helferBrennt: 1.56 },
      karte: [
        "F..O.O..F",
        ".........",
        "OO.O.O.OO",
        "....A....",
        "O..p.p..O",
        ".........",
        "....+....",
        ".........",
        "O..p.p..O",
        "....A....",
        "OO.O.O.OO",
        ".........",
        "F..O.O..F"
      ]
    },
    { // 26
      ort: "Inseln", ziel: "punkte", menge: 190, sterne: [60, 80],
      werte: { rundenzeit: 105, lichtVerlust: 15.5, feuerStart: 22, feuerJePunkt: 0.85, helferBrennt: 1.3 },
      karte: [
        "~~~~~~~~~",
        "~..F..p.~",
        "~.......~",
        "~~.~~~.~~",
        ".........",
        ".........",
        "....+....",
        ".........",
        ".........",
        "~~.~~~.~~",
        "~.......~",
        "~.p..F..~",
        "~~~~~~~~~"
      ]
    },
    { // 27
      ort: "Inseln", ziel: "feuer", menge: 4, sterne: [35, 45],
      werte: { rundenzeit: 105, zuendenAb: 5, lichtVerlust: 13.1, feuerStart: 26, feuerJePunkt: 1.03, helferBrennt: 1.58, feuerNeu: 24 },
      karte: [
        "F..~~~..F",
        "...~~~...",
        "~.~~.~~.~",
        "....p....",
        ".........",
        "~.......~",
        "....+....",
        "~.......~",
        ".........",
        "....p....",
        "~.~~.~~.~",
        "...~~~...",
        "F..~~~..F"
      ]
    },
    { // 28
      ort: "Inseln", ziel: "mini", menge: 6, sterne: [40, 50],
      werte: { rundenzeit: 105, lichtVerlust: 15.2, feuerStart: 22, feuerJePunkt: 0.88, helferBrennt: 1.34, schattenMax: 1, schattenPause: 10, schattenFrisst: 3, schattenLicht: 20 },
      karte: [
        "v~..M..~v",
        "~~.....~~",
        "....~....",
        ".~~...~~.",
        "....p....",
        "~.......~",
        "....+....",
        "~.......~",
        "....p....",
        ".~~...~~.",
        "....~....",
        "~~.....~~",
        "v~..M..~v"
      ]
    },
    { // 29
      ort: "Inseln", ziel: "schatten", menge: 7, sterne: [45, 60],
      werte: { rundenzeit: 105, schattenMax: 2, schattenPause: 9, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 17.6, feuerStart: 18, feuerJePunkt: 0.7, helferBrennt: 1.06 },
      karte: [
        "p..~~~..p",
        ".........",
        "~~..F..~~",
        "~~.....~~",
        "..o...o..",
        ".........",
        "....+....",
        ".........",
        "..o...o..",
        "~~.....~~",
        "~~..F..~~",
        ".........",
        "p..~~~..p"
      ]
    },
    { // 30
      ort: "Inseln", ziel: "feuer", menge: 4, sterne: [40, 55],
      werte: { rundenzeit: 105, zuendenAb: 5, lichtVerlust: 13.4, feuerStart: 25, feuerJePunkt: 1, helferBrennt: 1.54, feuerNeu: 24 },
      karte: [
        "F.~~A~~.F",
        "..~...~..",
        ".........",
        "~~.~p~.~~",
        ".........",
        ".........",
        "....+....",
        ".........",
        ".........",
        "~~.~p~.~~",
        ".........",
        "..~...~..",
        "F.~~A~~.F"
      ]
    },
    { // 31
      ort: "Geröll", ziel: "steine", menge: 14, sterne: [55, 75],
      werte: { rundenzeit: 105, lichtVerlust: 15.5, feuerStart: 22, feuerJePunkt: 0.85, helferBrennt: 1.3 },
      karte: [
        "O.A.o.A.O",
        "..o.O.o..",
        "O...o...O",
        ".o.O.O.o.",
        "..o...o..",
        ".........",
        "....+....",
        ".........",
        "..o...o..",
        ".o.O.O.o.",
        "O...o...O",
        "..o.O.o..",
        "O.A.o.A.O"
      ]
    },
    { // 32
      ort: "Geröll", ziel: "punkte", menge: 220, sterne: [65, 85],
      werte: { rundenzeit: 105, lichtVerlust: 14.8, feuerStart: 23, feuerJePunkt: 0.9, helferBrennt: 1.38 },
      karte: [
        "F.oAoAo.F",
        "...o.o...",
        "O.......O",
        "..O.p.O..",
        "o.......o",
        ".........",
        "....+....",
        ".........",
        "o.......o",
        "..O.p.O..",
        "O.......O",
        "...o.o...",
        "F.oAoAo.F"
      ]
    },
    { // 33
      ort: "Geröll", ziel: "mini", menge: 7, sterne: [55, 75],
      werte: { rundenzeit: 105, schattenMax: 1, schattenPause: 12, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 19, feuerStart: 15, feuerJePunkt: 0.6, helferBrennt: 0.9 },
      karte: [
        "M.o.v.o.M",
        "..O...O..",
        "o...M...o",
        ".O.o.o.O.",
        ".........",
        "o.......o",
        "....+....",
        "o.......o",
        ".........",
        ".O.o.o.O.",
        "o...M...o",
        "..O...O..",
        "M.o.v.o.M"
      ]
    },
    { // 34
      ort: "Geröll", ziel: "ueberleben",
      werte: { rundenzeit: 90, schattenMax: 2, schattenPause: 12, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 14.2, feuerStart: 24, feuerJePunkt: 0.94, helferBrennt: 1.44 },
      karte: [
        "..O...O..",
        "F.O.A.O.F",
        "..o...o..",
        "O...p...O",
        "..o...o..",
        ".........",
        "....+....",
        ".........",
        "..o...o..",
        "O...p...O",
        "..o...o..",
        "F.O.A.O.F",
        "..O...O.."
      ]
    },
    { // 35
      ort: "Geröll", ziel: "feuer", menge: 4, sterne: [30, 40],
      werte: { rundenzeit: 105, zuendenAb: 5, lichtVerlust: 14.1, feuerStart: 24, feuerJePunkt: 0.95, helferBrennt: 1.46, feuerNeu: 24 },
      karte: [
        "FoO...OoF",
        "oO..A..Oo",
        "....o....",
        "O..o.o..O",
        "....p....",
        ".........",
        "....+....",
        ".........",
        "....p....",
        "O..o.o..O",
        "....o....",
        "oO..A..Oo",
        "FoO...OoF"
      ]
    },
    { // 36
      ort: "Sumpf", ziel: "feuer", menge: 4, sterne: [35, 45],
      werte: { rundenzeit: 105, bremseProGlut: 0.08, zuendenAb: 5, lichtVerlust: 14.1, feuerStart: 24, feuerJePunkt: 0.95, helferBrennt: 1.46, feuerNeu: 26 },
      karte: [
        "..~.F.~..",
        "~...~...~",
        "..~...~..",
        "F.~.p.~..",
        ".........",
        "~.......~",
        "....+....",
        "~.......~",
        ".........",
        "..~.p.~.F",
        "..~...~..",
        "~...~...~",
        "..~.F.~.."
      ]
    },
    { // 37
      ort: "Sumpf", ziel: "schatten", menge: 9, sterne: [50, 70],
      werte: { rundenzeit: 105, bremseProGlut: 0.08, schattenMax: 3, schattenPause: 12, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 15.9, feuerStart: 21, feuerJePunkt: 0.83, helferBrennt: 1.26 },
      karte: [
        "p.~...~.p",
        "..~.F.~..",
        "~.......~",
        "..~~.~~..",
        "p.......p",
        ".........",
        "....+....",
        ".........",
        "p.......p",
        "..~~.~~..",
        "~.......~",
        "..~.F.~..",
        "p.~...~.p"
      ]
    },
    { // 38
      ort: "Sumpf", ziel: "punkte", menge: 210, sterne: [65, 90],
      werte: { rundenzeit: 105, bremseProGlut: 0.08, lichtVerlust: 13.8, feuerStart: 25, feuerJePunkt: 0.98, helferBrennt: 1.5 },
      karte: [
        "F~..A..~F",
        "~..~.~..~",
        "...~.~...",
        "~...p...~",
        "..~...~..",
        ".........",
        "....+....",
        ".........",
        "..~...~..",
        "~...p...~",
        "...~.~...",
        "~..~.~..~",
        "F~..A..~F"
      ]
    },
    { // 39
      ort: "Sumpf", ziel: "mini", menge: 8, sterne: [50, 70],
      werte: { rundenzeit: 105, bremseProGlut: 0.08, schattenMax: 1, schattenPause: 12, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 19, feuerStart: 15, feuerJePunkt: 0.6, helferBrennt: 0.9 },
      karte: [
        "v~.~M~.~v",
        "..~...~..",
        "~...v...~",
        ".~~...~~.",
        "....p....",
        "~.......~",
        "....+....",
        "~.......~",
        "....p....",
        ".~~...~~.",
        "~...v...~",
        "..~...~..",
        "v~.~M~.~v"
      ]
    },
    { // 40
      ort: "Sumpf", ziel: "ueberleben",
      werte: { rundenzeit: 90, bremseProGlut: 0.08, schattenMax: 2, schattenPause: 12, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 14.4, feuerStart: 23, feuerJePunkt: 0.93, helferBrennt: 1.42 },
      karte: [
        "~~.F.~~..",
        ".~....~~.",
        "...~.....",
        "~....~..~",
        "..p...p..",
        ".........",
        "....+....",
        ".........",
        "..p...p..",
        "~..~....~",
        ".....~...",
        ".~~....~.",
        "..~~.F.~~"
      ]
    },
    { // 41
      ort: "Schattental", ziel: "schatten", menge: 11, sterne: [60, 85],
      werte: { rundenzeit: 120, schattenMax: 3, schattenPause: 12, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 17.6, feuerStart: 18, feuerJePunkt: 0.7, helferBrennt: 1.06 },
      karte: [
        "F...O...F",
        "..o...o..",
        "O...p...O",
        "..O...O..",
        ".........",
        ".........",
        "....+....",
        ".........",
        ".........",
        "..O...O..",
        "O...p...O",
        "..o...o..",
        "F...O...F"
      ]
    },
    { // 42
      ort: "Schattental", ziel: "punkte", menge: 230, sterne: [70, 100],
      werte: { rundenzeit: 120, schattenMax: 2, schattenPause: 12, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 14.8, feuerStart: 23, feuerJePunkt: 0.9, helferBrennt: 1.38 },
      karte: [
        "O.F...F.O",
        ".........",
        "~.oOAOo.~",
        ".........",
        "..p...p..",
        ".........",
        "....+....",
        ".........",
        "..p...p..",
        ".........",
        "~.oOAOo.~",
        ".........",
        "O.F...F.O"
      ]
    },
    { // 43
      ort: "Schattental", ziel: "feuer", menge: 4, sterne: [45, 60],
      werte: { rundenzeit: 120, schattenMax: 2, schattenPause: 12, schattenFrisst: 2, schattenLicht: 18, zuendenAb: 5, lichtVerlust: 14.8, feuerStart: 23, feuerJePunkt: 0.9, helferBrennt: 1.38, feuerNeu: 24 },
      karte: [
        "F.O.p.O.F",
        ".........",
        "O.~~.~~.O",
        ".........",
        "..o...o..",
        ".........",
        "....+....",
        ".........",
        "..o...o..",
        ".........",
        "O.~~.~~.O",
        ".........",
        "F.O.p.O.F"
      ]
    },
    { // 44
      ort: "Schattental", ziel: "ueberleben",
      werte: { rundenzeit: 105, schattenMax: 3, schattenPause: 14, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 14.8, feuerStart: 23, feuerJePunkt: 0.9, helferBrennt: 1.38 },
      karte: [
        "..F.O.F..",
        "O.......O",
        "..~...~..",
        "....A....",
        "O.......O",
        ".........",
        "....+....",
        ".........",
        "O.......O",
        "....A....",
        "..~...~..",
        "O.......O",
        "..F.O.F.."
      ]
    },
    { // 45
      ort: "Schattental", ziel: "schatten", menge: 16, sterne: [75, 105],
      werte: { rundenzeit: 120, schattenMax: 4, schattenPause: 14, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 17.6, feuerStart: 18, feuerJePunkt: 0.7, helferBrennt: 1.06 },
      karte: [
        "F.~.A.~.F",
        "....o....",
        "O.......O",
        ".o.~.~.o.",
        "....p....",
        ".........",
        "....+....",
        ".........",
        "....p....",
        ".o.~.~.o.",
        "O.......O",
        "....o....",
        "F.~.A.~.F"
      ]
    },
    { // 46
      ort: "Gipfel", ziel: "steine", menge: 18, sterne: [80, 110],
      werte: { rundenzeit: 120, schattenMax: 2, schattenPause: 14, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 15.9, feuerStart: 21, feuerJePunkt: 0.83, helferBrennt: 1.26 },
      karte: [
        "A.O.M.O.A",
        "O.o...o.O",
        "..O.o.O..",
        "O...A...O",
        "..o...o..",
        "o.......o",
        "....+....",
        "o.......o",
        "..o...o..",
        "O...A...O",
        "..O.o.O..",
        "O.o...o.O",
        "A.O.M.O.A"
      ]
    },
    { // 47
      ort: "Gipfel", ziel: "mini", menge: 8, sterne: [55, 75],
      werte: { rundenzeit: 120, schattenMax: 2, schattenPause: 12, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 19, feuerStart: 15, feuerJePunkt: 0.6, helferBrennt: 0.9 },
      karte: [
        "v.~M~M~.v",
        "O..~.~..O",
        "..o...o..",
        "~.O.p.O.~",
        ".........",
        "v.......O",
        "....+....",
        "O.......v",
        ".........",
        "~.O.p.O.~",
        "..o...o..",
        "O..~.~..O",
        "v.~M~M~.v"
      ]
    },
    { // 48
      ort: "Gipfel", ziel: "punkte", menge: 260, sterne: [100, 115],
      werte: { rundenzeit: 120, schattenMax: 2, schattenPause: 12, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 15.2, feuerStart: 22, feuerJePunkt: 0.88, helferBrennt: 1.34 },
      karte: [
        "F.oOAOo.F",
        "~.......~",
        "..O.p.O..",
        "~.o...o.~",
        ".........",
        ".........",
        "....+....",
        ".........",
        ".........",
        "~.o...o.~",
        "..O.p.O..",
        "~.......~",
        "F.oOAOo.F"
      ]
    },
    { // 49
      ort: "Gipfel", ziel: "ueberleben",
      werte: { rundenzeit: 120, schattenMax: 3, schattenPause: 14, schattenFrisst: 3, schattenLicht: 20, lichtVerlust: 15.2, feuerStart: 22, feuerJePunkt: 0.88, helferBrennt: 1.34 },
      karte: [
        "F.O.~.O.F",
        "..o...o..",
        "~...A...~",
        "..O...O..",
        "p.......p",
        ".........",
        "....+....",
        ".........",
        "p.......p",
        "..O...O..",
        "~...A...~",
        "..o...o..",
        "F.O.~.O.F"
      ]
    },
    { // 50
      ort: "Gipfel", ziel: "feuer", menge: 5, sterne: [60, 80],
      werte: { rundenzeit: 120, schattenMax: 2, schattenPause: 14, schattenFrisst: 2, schattenLicht: 18, zuendenAb: 5, lichtVerlust: 15.5, feuerStart: 22, feuerJePunkt: 0.85, helferBrennt: 1.3, feuerNeu: 28 },
      karte: [
        "F.~.F.~.F",
        "O.......O",
        "..OoAoO..",
        "~.......~",
        "..p...p..",
        ".........",
        "....+....",
        ".........",
        "..p...p..",
        "~.......~",
        "..OoAoO..",
        "O.......O",
        "F.~.F.~.F"
      ]
    }
  ]
};
