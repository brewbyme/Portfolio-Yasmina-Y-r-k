// Inhalte der App: Gefühle, Tagessätze, Ideen für Challenges und Beispieldaten.
// Alles außer den drei Challenges und dem ersten Zitat aus dem Entwurf ist erfunden.

DC.gefuehle = [
  { id: "motivated", name: "Motivated", symbol: "sonne" },
  { id: "calm", name: "Calm", symbol: "blatt" },
  { id: "proud", name: "Proud", symbol: "stern" },
  { id: "tired", name: "Tired", symbol: "mond" },
  { id: "heavy", name: "Heavy", symbol: "wolke" }
];

// Der erste Satz stammt aus dem Entwurf. Die übrigen sind selbst geschrieben und haben deshalb keine Quelle.
DC.saetze = [
  { text: "Quiet the mind, and the soul will speak.", von: "Ma Jaya Sati Bhagavati" },
  { text: "Ten quiet minutes are enough for today." },
  { text: "Start where you stopped. Nothing ran away." },
  { text: "Make it small enough for a tired day." },
  { text: "Do it badly, but do it by hand." },
  { text: "Leave a little for tomorrow." },
  { text: "Notice one thing you would normally rush past." }
];

DC.auswahlSymbole = ["blatt", "figma", "code", "buch", "stift", "berg", "tropfen", "mond", "kamera", "musik", "herz", "sprechen"];

DC.bereiche = ["Create", "Learn", "Body", "Calm"];

// "thema" ergibt mit der Dauer den Titel: "30 Days of Reading". "gruppe" sind Beispielpersonen.
DC.ideen = [
  { id: "figma", thema: "Figma Challenge", ohneOf: true, symbol: "figma", bereich: "Create", laenge: 30,
    schritt: "Rebuild or design one small screen.", klein: "Change one thing on yesterday’s screen.", warum: "You learn a tool by using it a little every day, not by watching tutorials.",
    impulse: ["A login screen with one clear action", "A weather card for a rainy day", "An empty state that is kind", "A settings list", "The ticket machine you got stuck on"] },
  { id: "coding", thema: "Coding Challenge", ohneOf: true, symbol: "code", bereich: "Learn", laenge: 30,
    schritt: "Write code for 20 minutes.", klein: "Read ten lines of code.", warum: "Short sessions keep the last idea fresh, so starting gets easier.",
    impulse: ["Rename three unclear variables", "Build a button with all its states", "Read code someone else wrote", "Fix one thing that annoys you", "Write one small test"] },
  { id: "reading", thema: "Reading", symbol: "buch", bereich: "Calm", laenge: 30,
    schritt: "Read ten pages.", klein: "Read one page.", warum: "Ten pages a day are about a book a month.",
    impulse: ["Read before you pick up your phone", "Read one page out loud", "Try a book you gave up on", "Take the book outside", "Write down one sentence you like"],
    gruppe: { anzahl: 12, namen: ["Noor", "Marek", "Sofia", "Ben", "Elif", "Lena"] } },
  { id: "sketching", thema: "Sketching", symbol: "stift", bereich: "Create", laenge: 21,
    schritt: "Draw one thing in front of you.", klein: "Draw one line that you like.", warum: "Drawing makes you look longer than a photo does.",
    impulse: ["Your cup, without lifting the pen", "A hand", "Only the shadows", "The view from the window", "Something you are about to throw away"],
    gruppe: { anzahl: 5, namen: ["Ida", "Tomás", "Hana", "Paul"] } },
  { id: "photo", thema: "One Photo a Day", symbol: "kamera", bereich: "Create", laenge: 14,
    schritt: "Take one photo you would keep.", klein: "Take any photo, blurry is fine.", warum: "Looking for one picture changes the way to work.",
    impulse: ["Something green", "Light on a wall", "A detail from your way to work", "Someone's hands, with their okay", "The same place as yesterday"] },
  { id: "music", thema: "Practising", symbol: "musik", bereich: "Create", laenge: 30,
    schritt: "Play for ten minutes.", klein: "Play one scale.", warum: "Your fingers remember more than you think.",
    impulse: ["Play the easy piece", "Play it at half speed", "Only the hard bar", "Play something from memory", "Record one minute"] },
  { id: "words", thema: "New Words", symbol: "sprechen", bereich: "Learn", laenge: 30,
    schritt: "Learn five words and use one.", klein: "Repeat one word from yesterday.", warum: "A word stays once you have said it to someone.",
    impulse: ["Things in your kitchen", "Five verbs", "Words from a song", "What you ate today", "Say it to someone"] },
  { id: "walking", thema: "Walking", symbol: "berg", bereich: "Body", laenge: 14,
    schritt: "Walk outside for 15 minutes.", klein: "Step outside the door once.", warum: "Going out is the hard part. The walk does the rest.",
    impulse: ["Leave your headphones at home", "Turn left where you usually turn right", "Walk to the next bakery", "Look up at the roofs", "Go with someone"],
    gruppe: { anzahl: 8, namen: ["Greta", "Omar", "Julia", "Mateo", "Finn"] } },
  { id: "stretching", thema: "Stretching", symbol: "blatt", bereich: "Body", laenge: 14,
    schritt: "Stretch for five minutes.", klein: "Roll your shoulders three times.", warum: "Five minutes fit in while the kettle boils.",
    impulse: ["Neck and shoulders", "Right after getting up", "On the floor, no mat needed", "Hips, if you sat all day", "Only what feels good"] },
  { id: "water", thema: "Water First", symbol: "tropfen", bereich: "Body", laenge: 7,
    schritt: "Drink a glass of water before your coffee.", klein: "Take one sip.", warum: "A tiny habit to find out how this app feels.",
    impulse: ["Put the glass out the night before", "Drink it at the window", "Add lemon", "Use your favourite glass", "Pour one for someone else"] },
  { id: "evening", thema: "Quiet Evenings", symbol: "mond", bereich: "Calm", laenge: 7,
    schritt: "Put your phone away an hour before bed.", klein: "Put your phone away ten minutes before bed.", warum: "Evenings feel longer without a screen.",
    impulse: ["Charge it in another room", "Play a record", "Call someone before, not after", "Read in bed", "Do nothing for a while"] },
  { id: "thanks", thema: "Saying Thanks", symbol: "herz", bereich: "Calm", laenge: 7,
    schritt: "Thank one person for something specific.", klein: "Say thank you once today.", warum: "It takes a minute and two people have a better day.",
    impulse: ["Someone at work", "Someone you have not written to in a while", "The person at the till", "Someone from your family", "Yourself, in writing"] }
];

// Idee in der aktuellen oder einer bestimmten Sprache
DC.idee = function (id, sprache) {
  var i = DC.ideen.find(function (x) { return x.id === id; });
  return i && (sprache || DC.sprache) === "de" ? Object.assign({}, i, DC.ideenDe[id]) : i;
};

DC.satzNr = function (nr) {
  return (DC.sprache === "de" ? DC.saetzeDe : DC.saetze)[nr];
};

DC.titelAus = function (idee, laenge, sprache) {
  if ((sprache || DC.sprache) === "de") return laenge + (laenge === 1 ? " Tag " : " Tage ") + idee.thema;
  return laenge + (laenge === 1 ? " Day " : " Days ") + (idee.ohneOf ? "" : "of ") + idee.thema;
};

// Clara aus dem Entwurf, mit denselben drei Challenges und Tagesständen (12/30, 5/30, 18/30).
// Mit freien Tagen: Lücken gehören dazu.
DC.beispiel = function () {
  var tag = DC.tag;
  var eintraege = [];
  var nr = 0;
  function trage(cid, tage, inhalte) {
    tage.forEach(function (vor, i) {
      var paar = inhalte[i % inhalte.length];
      eintraege.push({ id: "b" + (++nr), cid: cid, datum: tag(-vor), gefuehl: paar[0], notiz: DC.t(paar[1]) });
    });
  }
  trage("c-gehen", [40, 39, 38, 36, 35, 34, 33, 31, 30, 29, 28, 27, 25, 24], [
    ["calm", ""], ["calm", "Took the path along the river."], ["tired", ""], ["motivated", ""], ["proud", "Rain, and I went anyway."]]);
  trage("c-lesen", [22, 21, 20, 19, 18, 17, 16, 15, 12, 11, 10, 9, 8, 7, 5, 4, 2, 1], [
    ["calm", ""], ["calm", "Read on the balcony until it got dark."], ["tired", ""], ["motivated", "Could not stop after ten pages."], ["calm", ""], ["proud", ""]]);
  trage("c-figma", [16, 15, 12, 11, 10, 9, 8, 7, 5, 4, 2, 1], [
    ["motivated", ""], ["heavy", "Auto layout and I are not friends yet."], ["motivated", ""], ["proud", "Rebuilt the whole tab bar as one component."], ["tired", "Only a button today. It still counts."], ["motivated", ""]]);
  trage("c-code", [11, 10, 9, 8, 4], [
    ["motivated", "First loop that worked on the first try."], ["heavy", ""], ["tired", ""], ["motivated", ""], ["proud", "Found the bug myself."]]);

  function c(id, ideeId, laenge, vor, extra) {
    var i = DC.idee(ideeId);
    return Object.assign({ id: id, titel: DC.titelAus(i, laenge), symbol: i.symbol, schritt: i.schritt, klein: i.klein, warum: i.warum, idee: ideeId,
      laenge: laenge, mit: "me", personen: [], anzahl: 0, erstellt: tag(-vor), pausiert: false }, extra || {});
  }
  return {
    name: "Clara", foto: "", beispiel: true, seit: tag(0), satz: null, zuspruch: [],
    challenges: [
      c("c-figma", "figma", 30, 16, { mit: "friends", personen: ["Mila", "Jonas", "Aylin", "Tom"], anzahl: 4 }),
      c("c-code", "coding", 30, 11),
      c("c-lesen", "reading", 30, 22, { mit: "group", personen: DC.idee("reading").gruppe.namen, anzahl: 12 }),
      c("c-gehen", "walking", 14, 40)
    ],
    eintraege: eintraege
  };
};
