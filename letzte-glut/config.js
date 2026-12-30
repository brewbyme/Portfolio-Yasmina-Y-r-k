// Alle Balancing-Werte von „Last Ember“. Ändern, speichern, Seite neu laden.
//
// Längen sind in „Einheiten“ (E) angegeben, nicht in Pixeln: Das Spielfeld hat
// auf jedem Gerät dieselbe Fläche und wird passend auf den Bildschirm skaliert.
// So ist das Spiel auf dem Handy und am Desktop etwa gleich schwer.

const CONFIG = {
  // ---- Schwierigkeit ----
  // Alle Werte weiter unten gelten für „Normal“. Die anderen Stufen ersetzen davon nur,
  // was hier steht. Jeder Wert aus dieser Datei darf hier vorkommen.
  stufen: {
    leicht: {
      lichtVerlust: 12,    // Licht reicht rund 13 statt 10 Sekunden
      feuerStart: 26,
      feuerJePunkt: 1.1,
      zuendenAb: 8,
      helferBrennt: 1.8,
      schattenMax: 0       // Keine Angreifer
    },
    normal: {},
    schwer: {
      lichtVerlust: 20,    // Licht reicht nur 8 Sekunden
      feuerStart: 16,
      feuerJePunkt: 0.8,
      helferBrennt: 0.6,
      verirrte: 1,
      nachtLicht: 0.07,    // Dafür steigert es sich von Nacht zu Nacht etwas sanfter
      nachtFeuer: 0.18,
      schattenAb: 1,       // Schatten schon in der ersten Nacht
      schattenPause: 12,   // Dafür sind sie seltener und nehmen weniger
      schattenFrisst: 3,
      schattenLicht: 20
    }
  },

  // ---- Nächte ----
  // Wer eine Nacht übersteht, wählt eine Gabe und spielt mit allen Punkten weiter.
  // Jede Nacht wird etwas schwerer, bis das Licht oder das letzte Feuer ausgeht.
  nachtLicht: 0.1,         // So viel schneller schwindet das Licht je weiterer Nacht (0.1 = 10 %)
  nachtFeuer: 0.25,        // So viel schneller brennen die Feuer herunter je weiterer Nacht
  nachtFelsen: 1,          // So viele Steine kommen je Nacht dazu (höchstens fünfmal)

  // Gaben zur Auswahl. mal: Wert wird vervielfacht, plus: Wert wird erhöht.
  // Jeder Schlüssel ist ein Wert aus dieser Datei. Mehrere gleiche Gaben verstärken sich.
  gabenMax: 4,             // So oft lässt sich dieselbe Gabe höchstens nehmen
  gaben: [
    { bild: "licht", name: "Mehr Licht", info: "Weiter sehen, länger leben", plus: { lichtMax: 18 } },
    { bild: "schwund", name: "Ruhige Glut", info: "Licht schwindet langsamer", mal: { lichtVerlust: 0.9 } },
    { bild: "tempo", name: "Leichter Funke", info: "Schneller unterwegs", mal: { tempo: 1.1 } },
    { bild: "tragen", name: "Starker Funke", info: "Glut bremst weniger", mal: { bremseProGlut: 0.6 } },
    { bild: "holz", name: "Gutes Holz", info: "Feuer brennen länger", mal: { feuerJePunkt: 1.2 } },
    { bild: "helfer", name: "Fleißige Flammen", info: "Mini-Flammen helfen mehr", mal: { helferBrennt: 1.4 } },
    { bild: "griff", name: "Weiter Griff", info: "Glut fliegt dir zu", plus: { sammelHilfe: 16 } },
    { bild: "stein", name: "Heißer Kern", info: "Steine brechen schneller", mal: { steinDauer: 0.55, steinVerlust: 0.5 } },
    { bild: "schub", name: "Langer Schub", info: "Schubflammen wirken länger", plus: { schubDauer: 2 } },
    // nurMit: Diese Gabe gibt es nur, wenn der genannte Wert nicht 0 ist.
    { bild: "schatten", name: "Helles Herz", info: "Schatten kosten weniger Licht", mal: { schattenLicht: 0.5 }, nurMit: "schattenMax" }
  ],

  // Neue Funken zum Freischalten: so viele Nächte muss man in einem Lauf überstehen.
  // Sie sehen nur anders aus und spielen sich gleich.
  funken: { komet: 2, zwilling: 4, kranz: 6, sonne: 8 },

  // ---- Runde ----
  rundenzeit: 45,          // Dauer einer Nacht in Sekunden
  neustartSperre: 0.3,     // Sekunden nach Rundenende, in denen Klicks nicht zählen.
                           // Verhindert, dass ein Tipp aus der laufenden Runde das
                           // Ergebnis wegklickt. 0 = keine Sperre.

  // ---- Spielfeld ----
  feldFlaeche: 800000,     // Fläche in E². Größer = weitere Wege, alles wirkt kleiner.
  seitenMin: 0.45,         // Schmalstes Feld (Breite / Höhe), etwa Handy hochkant
  seitenMax: 2.2,          // Breitestes Feld (Breite / Höhe), etwa Handy quer

  // ---- Landschaften ----
  // Jede Runde spielt in einer davon, nie zweimal hintereinander in derselben.
  // felsen: versperren den Weg, man gleitet außen herum oder zerbricht sie
  // teiche: Wasser löscht, das Licht schwindet darin schneller
  // bach:   fließt quer durchs Feld und hat eine trockene Furt (true oder false)
  // pilze:  leuchten auf, wenn man vorbeikommt, und erhellen eine Weile die Umgebung
  orte: [
    { name: "Lichtung", felsen: 4, teiche: 0, bach: false, pilze: 8 },
    { name: "Steinfeld", felsen: 12, teiche: 0, bach: false, pilze: 6 },
    { name: "Ufer", felsen: 3, teiche: 4, bach: false, pilze: 7 },
    { name: "Bach", felsen: 4, teiche: 1, bach: true, pilze: 7 }
  ],
  wasserVerlust: 45,       // Zusätzlicher Lichtverlust im Wasser in E pro Sekunde
  pilzDauer: 14,           // So viele Sekunden leuchtet ein Pilz nach
  pilzLicht: 85,           // Beleuchteter Umkreis eines leuchtenden Pilzes in E

  // ---- Steine zerbrechen ----
  // Wer auf einen Stein zielt und dagegen drückt, erhitzt ihn, bis er zerspringt.
  // Mit einem Schub zerspringt er sofort. In jedem steckt Glut.
  steinDauer: 0.9,         // Sekunden Drücken bei einem mittelgroßen Stein. 0 = unzerstörbar
  steinVerlust: 14,        // Zusätzlicher Lichtverlust beim Drücken in E pro Sekunde
  steinSchatz: 0.35,       // Anteil der Steine mit leuchtender Ader und wertvoller Glut
  steinFlamme: 0.12,       // Anteil der Steine, in denen eine Mini-Flamme gefangen ist

  // ---- Schatten ----
  // Sie kriechen vom Rand zum schwächsten Feuer und fressen davon. Berührt der Funke einen
  // Schatten, löst der sich auf, das kostet aber Licht. Mit Schub kostet es nichts.
  schattenMax: 1,          // So viele sind höchstens gleichzeitig unterwegs. 0 = keine
  schattenMehr: 0.5,       // So viele kommen je weiterer Nacht dazu (0.5 = einer alle zwei Nächte)
  schattenAb: 2,           // Ab dieser Nacht tauchen sie auf
  schattenPause: 10,       // Sekunden, bis der nächste erscheint. Bei zweien halb so lang, und so weiter
  schattenTempo: 58,       // Wie schnell sie kriechen, in E pro Sekunde
  schattenFrisst: 5,       // So viele Sekunden Brenndauer nimmt einer dem Feuer
  schattenLicht: 30,       // So viel Licht kostet es, einen ohne Schub aufzulösen, in E
  schattenRadius: 20,      // Größe in E

  // ---- Funke ----
  funkeRadius: 11,         // Größe des Funkens in E
  tempo: 270,              // Höchsttempo ohne Glut in E pro Sekunde
  folgen: 6,               // Wie direkt er dem Zeiger folgt. Kleiner = bremst früher ab.
  lenkung: 24,             // Wie schnell er die Richtung wechselt. Kleiner = träger.
                           // Unter 4 × folgen schießt er über das Ziel hinaus.
  fingerAbstand: 60,       // Bei Touch schwebt das Ziel so viele Pixel über dem Finger,
                           // damit der Finger den Funken nicht verdeckt. 0 = genau darunter.

  // ---- Licht (zugleich Leben und Sichtweite) ----
  lichtMax: 180,           // Lichtradius nach dem Auffüllen am Feuer in E
  lichtMin: 20,            // Ab diesem Radius erlischt der Funke
  lichtVerlust: 16,        // Verlust in E pro Sekunde.
                           // Lebenszeit = (lichtMax - lichtMin) / lichtVerlust = 10 s

  // ---- Getragene Glut ----
  bremseProGlut: 0.06,     // Tempoverlust je getragenem Stück (0.06 = 6 %)
  tempoMindest: 0.5,       // Langsamer als dieser Anteil vom Höchsttempo wird er nie

  // ---- Lagerfeuer ----
  feuerRadius: 32,         // Größe eines Feuers in E. Es wächst und schrumpft mit seiner Brenndauer.
  feuerZone: 60,           // Abstand zum Feuer, ab dem abgeliefert und aufgefüllt wird
  feuerLicht: 110,         // Beleuchteter Umkreis eines mittelgroßen Feuers in E

  // Jedes Feuer brennt herunter. Ist das letzte aus, endet die Runde.
  feuerStart: 20,          // So viele Sekunden brennt das Feuer in der Mitte zu Beginn
  feuerMax: 40,            // Länger als so viele Sekunden im Voraus lässt sich keins füttern
  feuerJePunkt: 0.8,       // So viele Sekunden länger brennt es je abgeliefertem Punkt
  feuerWarnung: 7,         // Unter so vielen Sekunden flackert das Feuer und ruft um Hilfe

  // Kalte Feuerstellen, die du selbst entzünden kannst. Jedes brennende Feuer vervielfacht
  // die Punkte beim Abliefern: zwei Feuer = doppelt, drei Feuer = dreifach.
  stellen: 2,              // Anzahl der kalten Feuerstellen (0 bis 2)
  stelleAbstand: 330,      // Entfernung von der Mitte in E
  zuendenAb: 10,           // So viele Punkte Glut braucht eine Stelle, bis sie brennt
  feuerNeu: 14,            // So viele Sekunden brennt ein frisch entzündetes Feuer

  // ---- Mini-Flammen ----
  // Zu jedem brennenden Feuer gehört eine. Sie holt allein die kleinste Glut und füttert
  // damit ihr Feuer. Punkte gibt das keine. Geht das Feuer aus, erlischt auch sie.
  helferBrennt: 1.2,       // So viele Sekunden länger brennt das Feuer je gebrachtem Stück. 0 = keine Mini-Flammen
  helferTempo: 110,        // Wie schnell sie unterwegs sind, in E pro Sekunde
  helferPause: 1.5,        // Sekunden Verschnaufen am Feuer nach jedem Stück

  // Verirrte Mini-Flammen glimmen irgendwo im Dunkeln. Berührst du eine, folgt sie dir
  // und arbeitet ab dem nächsten brennenden Feuer dort mit.
  verirrte: 2,             // Anzahl je Runde. 0 = keine
  verirrteAb: 300,         // Mindestens so weit von der Mitte entfernt, in E

  // ---- Schubflamme ----
  // Ein kleiner Wirbel. Wer ihn berührt, ist kurz schneller unterwegs.
  schubTempo: 1.6,         // Faktor fürs Tempo (1.6 = 60 % schneller)
  schubDauer: 4,           // Sekunden, die der Schub anhält. 0 = keine Schubflammen
  schubPause: 7,           // Sekunden nach dem Schub, bis die nächste Schubflamme erscheint
  schubAb: 170,            // Mindestens so weit von der Mitte entfernt, in E

  // ---- Glut ----
  // abstand: ab welcher Entfernung vom Feuer die Sorte liegt (bis zur nächsten Sorte)
  // anzahl:  wie viele Stücke gleichzeitig liegen (Eingesammeltes wächst sofort nach)
  glut: [
    { punkte: 1, abstand: 140, anzahl: 7, radius: 10 },
    { punkte: 3, abstand: 280, anzahl: 6, radius: 13 },
    { punkte: 5, abstand: 430, anzahl: 5, radius: 16 }
  ],
  glutMenge: 1,            // Faktor für alle Anzahlen oben. 0.5 = halb, 2 = doppelt so viel
  sammelHilfe: 6,          // So viele E zusätzlich zur Berührung reicht es zum Einsammeln
  glutAbstand: 55,         // Mindestabstand zwischen zwei Glutstücken in E
  randAbstand: 24,         // Abstand der Glut zum Spielfeldrand in E

  // ---- Hinweise statt Erklärtext (ohne Einfluss auf die Regeln) ----
  ersteGlut: 145,          // So weit vom Feuer liegt das erste Stück jeder Runde in E.
                           // Sollte zwischen dem abstand der ersten Sorte und lichtMax liegen.
  pulsStaerke: 0.16,       // Wie stark das Feuer wächst, wenn du Glut trägst (0.16 = 16 %)
  pulsTempo: 1.3,          // Pulsschläge pro Sekunde
  warnLicht: 0.4,          // Unter diesem Anteil des Lichts flackert der Funke (0.4 = 40 %)
  funkelnAlle: 6,          // Glut mit 3 oder 5 Punkten blitzt im Dunkeln etwa alle so viele
                           // Sekunden kurz auf. 0 = nie
  wegweiserAb: 220,        // Ab dieser Entfernung zeigt ein Schein zum Feuer, in E
  wegweiserStaerke: 0.5,   // Helligkeit dieses Scheins von 0 (aus) bis 1

  // ---- Aussehen und Ton (ohne Einfluss auf die Schwierigkeit) ----
  // Das ganze Spiel besteht aus diesen drei Farben und Mischungen daraus.
  // Immer sechsstellig schreiben, also "#ff7a2a".
  farben: {
    nacht: "#120b08",      // Dunkelheit
    glut: "#ff7a2a",       // Feuer, Glut und Licht
    creme: "#ffe9c9"       // Funke, Schrift und die hellsten Stellen
  },
  lautstaerke: 0.5,        // Gesamtlautstärke von 0 (stumm) bis 1
  // Wer im Betriebssystem „weniger Bewegung“ einstellt, sieht kein Flackern und keine Funken.
  flackern: 1,             // Unruhe von Feuer und Licht. 0 = ganz ruhig, 1.5 = stürmisch
  funkenMenge: 1           // Menge der Funken. 0 = keine, 2 = doppelt so viele
};
