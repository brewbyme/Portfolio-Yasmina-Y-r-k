// Ansichten: Jede Funktion gibt den Inhalt einer Seite zurück.
// tab = aktiver Punkt der Leiste; ohne tab bleibt die Leiste ausgeblendet.
(function () {
  function e(text) {
    return String(text == null ? "" : text).replace(/[&<>"']/g, function (z) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[z];
    });
  }
  DC.sicher = e;
  var S = DC.symbol, t = DC.t;

  // ---- Kleine Bausteine ----
  function mehrzahl(n, eins, viele) { return n + " " + t(n === 1 ? eins : viele); }
  function datumLang(d) { return DC.alsDatum(d).toLocaleDateString(DC.gebiet, { weekday: "long", month: "long", day: "numeric" }); }
  function datumKurz(d) {
    if (d === DC.tag()) return t("Today");
    if (d === DC.tag(-1)) return t("Yesterday");
    return DC.alsDatum(d).toLocaleDateString(DC.gebiet, { weekday: "short", month: "short", day: "numeric" });
  }
  function zitat(text) { return (DC.sprache === "de" ? "„" : "“") + e(text) + (DC.sprache === "de" ? "“" : "”"); }
  function gefuehl(id) { return DC.gefuehle.find(function (g) { return g.id === id; }); }

  function kopf(titel, zurueck, rechts) {
    return '<div class="kopf"><a class="rund" href="' + zurueck + '" aria-label="' + t("Back") + '">' + S("zurueck") + '</a>' + (rechts || "") + '</div>' +
      (titel ? '<h1>' + titel + '</h1>' : "");
  }
  function bild(name, foto, klasse) {
    return '<span class="kopfbild ' + (klasse || "") + '" aria-hidden="true">' +
      (foto ? '<img src="' + e(foto) + '" alt="">' : e((name || "?").charAt(0).toUpperCase())) + '</span>';
  }
  function gesichter(c) {
    if (!c.personen.length) return "";
    return '<span class="gesichter">' + c.personen.slice(0, 3).map(function (p) { return bild(p); }).join("") + '</span>';
  }
  function mitWem(c) {
    if (c.mit === "group") return '<div class="mitwem"><span class="marke">' + t("Group challenge") + '</span>' + gesichter(c) + '<span>' + mehrzahl(c.anzahl, "participant", "participants") + '</span></div>';
    if (c.mit === "friends") return '<div class="mitwem">' + (c.personen.length
      ? gesichter(c) + '<span>' + mehrzahl(c.anzahl, "friend", "friends") + ' ' + t("joined") + '</span>'
      : '<span class="marke">' + t("With friends") + '</span>') + '</div>';
    return "";
  }
  function strecke(n, von) {
    return '<div class="strecke" aria-hidden="true"><span style="width:' + Math.min(100, n / von * 100) + '%"></span></div>';
  }
  function eintragKarte(x, mitTitel) {
    var c = DC.challenge(x.cid), g = gefuehl(x.gefuehl);
    return '<li><a class="karte eintrag" href="#/entry/' + e(x.id) + '">' +
      '<span class="eintrag__symbol">' + S(g ? g.symbol : "haken", 20) + '</span>' +
      '<span class="eintrag__text"><span class="eintrag__kopf"><strong>' + t(g ? g.name : "Done") + '</strong><span>' + datumKurz(x.datum) + '</span></span>' +
      (x.notiz ? '<span class="eintrag__notiz">' + e(x.notiz) + '</span>' : "") +
      '<span class="klein">' + (mitTitel ? e(c.titel) + " · " : "") + '' + t("Day") + ' ' + DC.tagNr(x) + '</span></span></a></li>';
  }
  function leer(titel, text, knoepfe) {
    return '<div class="karte leer"><h2>' + titel + '</h2><p>' + text + '</p>' + (knoepfe || "") + '</div>';
  }
  function chip(name, wert, inhalt, gewaehlt, zusatz) {
    return '<label class="chip"><input type="radio" name="' + name + '" value="' + wert + '"' + (gewaehlt ? " checked" : "") + (zusatz || "") + '><span>' + inhalt + '</span></label>';
  }

  function zeitfeld() {
    return '<div class="nebeneinander"><label class="visually-hidden" for="zeit">' + t("Reminder time") + '</label><input class="feld" type="time" id="zeit" name="zeit" value="' + DC.einst().erinnerung + '" required>' +
      '<button class="knopf knopf--leise">' + S("kalender", 20) + t("Add to calendar") + '</button></div>';
  }
  // Auch für einstellungen.js
  DC.bausteine = { kopf: kopf, chip: chip, mehrzahl: mehrzahl, datumKurz: datumKurz, zeitfeld: zeitfeld };

  var A = DC.ansichten = {};

  // ---- Willkommen ----
  A.welcome = function () {
    return { titel: t("Welcome"), html:
      '<div class="willkommen"><span class="zeichen">' + S("blatt", 34) + '</span>' +
      '<h1>' + t("What would you like to do a little of, every day?") + '</h1>' +
      '<p>' + t("Set yourself a challenge, take one small step a day and note how it felt. Miss a day and nothing is lost.") + '</p>' +
      '<form data-form="start" novalidate><label class="feldname" for="name">' + t("Your first name") + ' <span class="klein">' + t("(optional)") + '</span></label>' +
      '<input class="feld" id="name" name="name" maxlength="30" autocomplete="given-name">' +
      '<button class="knopf knopf--breit">' + t("Start fresh") + '</button></form>' +
      '<button class="knopf knopf--leise knopf--breit" data-tun="beispiel">' + t("Look around with sample data") + '</button>' +
      '<p class="klein">' + t("Everything stays on this device. No account needed.") + '</p>' +
      // Die Einstellungen gibt es erst nach dem Start, deshalb steht der Wechsel hier als kleiner Link.
      '<button class="textlink textlink--knopf" data-tun="sprache" data-id="' + (DC.sprache === "de" ? "en" : "de") + '" lang="' + (DC.sprache === "de" ? "en" : "de") + '">' + (DC.sprache === "de" ? "Switch to English" : "Auf Deutsch wechseln") + '</button></div>' };
  };

  // ---- Heute ----
  function heuteKarte(c) {
    var n = DC.gemacht(c.id), heute = DC.eintragAm(c.id, DC.tag());
    return '<li class="karte aufgabe">' +
      '<a class="aufgabe__link" href="#/challenge/' + c.id + '"><span class="kachel">' + S(c.symbol, 22) + '</span>' +
      '<strong>' + e(c.titel) + '</strong><span class="tagstand">' + t("Day") + ' ' + n + '/' + c.laenge + '</span></a>' +
      mitWem(c) + strecke(n, c.laenge) +
      '<div class="aufgabe__fuss"><span>' + mehrzahl(n, "day", "days") + ' ' + t("completed") + '</span>' +
      (heute
        ? '<a class="erledigt" href="#/entry/' + heute.id + '">' + S("haken", 18) + t("Done today") + '</a>'
        : '<a class="knopf knopf--klein" href="#/checkin/' + c.id + '" aria-label="' + t("Check in") + ': ' + e(c.titel) + '">' + t("Check in") + '</a>') +
      '</div></li>';
  }
  A.home = function () {
    var st = DC.stand, h = new Date().getHours(), aktive = DC.aktive(), satz = DC.tagessatz();
    var gruss = h >= 5 && h < 12 ? t("Good morning") : h >= 12 && h < 18 ? t("Good afternoon") : t("Good evening");
    var pausiert = st.challenges.filter(function (c) { return c.pausiert && !DC.fertig(c); });
    var letzter = DC.eintraege()[0];
    var offen = aktive.filter(function (c) { return !DC.eintragAm(c.id, DC.tag()); });
    var hinweis = "";
    if (aktive.length && !offen.length) hinweis = t("That was all for today. Enjoy the rest of it.");
    else if (aktive.length && letzter && DC.tageZwischen(letzter.datum, DC.tag()) > 2) hinweis = t("Good to have you back. Everything is where you left it.");

    return { titel: t("Today"), tab: "home", html:
      '<header class="gruss"><div><p class="datum">' + datumLang(DC.tag()) + '</p><h1>' + gruss + (st.name ? ", " + e(st.name) : "") + '</h1></div>' +
      '<a href="#/profile" aria-label="' + t("Your profile") + '">' + bild(st.name, st.foto, "kopfbild--gross") + '</a></header>' +
      (!DC.einst().satz ? "" : '<section class="karte satz" aria-label="' + t("Daily intention") + '"><div class="satz__kopf"><span class="marke">' + t("Daily intention") + '</span>' +
      '<a class="rund rund--leise" href="#/intention" aria-label="' + t("Change today’s intention") + '">' + S("funkeln") + '</a></div>' +
      '<blockquote>' + zitat(satz.text) + '</blockquote>' + (satz.von ? '<p>— ' + e(satz.von) + '</p>' : "") + '</section>') +
      '<div class="zeile"><h2>' + t("Your Active Challenges") + '</h2>' + (st.challenges.length ? '<a class="rund rund--leise" href="#/new" aria-label="' + t("New challenge") + '">' + S("plus") + '</a>' : "") + '</div>' +
      (hinweis ? '<p class="hinweis">' + hinweis + '</p>' : "") +
      (DC.sicherungFaellig() ? '<section class="karte"><h2>' + t("Keep your days safe") + '</h2><p>' + t("They are only stored on this device. A backup takes a moment.") + '</p><div class="knoepfe"><button class="knopf" data-tun="sichern">' + t("Save backup") + '</button><button class="knopf knopf--leise" data-tun="sicherung-spaeter">' + t("Later") + '</button></div></section>' : "") +
      (aktive.length ? '<ul class="liste">' + aktive.map(heuteKarte).join("") + '</ul>'
        : leer(t("Room for something small"), t("Pick an idea or set your own challenge. One is plenty to begin with."),
          '<div class="knoepfe"><a class="knopf" href="#/discover">' + t("Find an idea") + '</a><a class="knopf knopf--leise" href="#/new">' + t("Set my own") + '</a></div>')) +
      (pausiert.length ? '<h2>' + t("Paused") + '</h2><ul class="liste">' + pausiert.map(function (c) {
        return '<li class="karte reihe"><a href="#/challenge/' + c.id + '"><strong>' + e(c.titel) + '</strong><span class="klein">' + t("Day") + ' ' + DC.gemacht(c.id) + '/' + c.laenge + '</span></a>' +
          '<button class="knopf knopf--klein knopf--leise" data-tun="fortsetzen" data-id="' + c.id + '" aria-label="' + t("Resume") + ': ' + e(c.titel) + '">' + t("Resume") + '</button></li>';
      }).join("") + '</ul>' : "") };
  };

  // ---- Tagessatz ändern ----
  A.intention = function () {
    var jetzt = DC.tagessatz();
    return { titel: t("Daily intention"), html: kopf(t("Today’s intention"), "#/") +
      '<form data-form="satz" novalidate><label class="feldname" for="satz">' + t("Write your own") + '</label>' +
      '<textarea class="feld" id="satz" name="satz" rows="2" maxlength="120" aria-describedby="satz-fehler"></textarea>' +
      '<p class="fehler" id="satz-fehler" hidden></p><button class="knopf knopf--breit">' + t("Use mine today") + '</button></form>' +
      '<h2>' + t("Or pick one") + '</h2><ul class="liste">' + DC.saetze.map(function (s, i) { return DC.satzNr(i); }).map(function (s, i) {
        var an = s.text === jetzt.text;
        return '<li><button class="karte wahl" data-tun="satz" data-id="' + i + '"' + (an ? ' aria-current="true"' : "") + '><span class="wahl__satz">' + e(s.text) + '</span>' + (an ? S("haken", 20) : "") + '</button></li>';
      }).join("") + '</ul>' };
  };

  // ---- Eine Challenge ----
  A.challenge = function (id) {
    var c = DC.challenge(id);
    if (!c) return null;
    var n = DC.gemacht(id), fertig = DC.fertig(c), heute = DC.eintragAm(id, DC.tag()), alle = DC.eintraege(id), idee = DC.idee(c.idee);
    var luecke = alle[0] ? DC.tageZwischen(alle[0].datum, DC.tag()) : 0;
    var punkte = "";
    for (var i = 1; i <= c.laenge; i++) punkte += '<i class="' + (i <= n ? "voll" : i === n + 1 && !fertig && !heute ? "naechster" : "") + '"></i>';

    var karte;
    if (fertig) {
      karte = '<section class="karte"><h2>' + t("You finished this one") + '</h2><p>' + t("All {n} days are yours.", { n: c.laenge }) + '</p><a class="knopf knopf--breit" href="#/finish/' + id + '">' + t("Look back") + '</a></section>';
    } else if (c.pausiert) {
      karte = '<section class="karte"><h2>' + t("Resting for now") + '</h2><p>' + t("Day {n} waits until you come back.", { n: n + 1 }) + '</p><button class="knopf knopf--breit" data-tun="fortsetzen" data-id="' + id + '">' + t("Resume") + '</button></section>';
    } else if (heute) {
      var g = gefuehl(heute.gefuehl);
      karte = '<section class="karte"><h2>' + t("Done for today") + '</h2><p>' + (g ? t("You felt {g}.", { g: t(g.name).toLowerCase() }) + " " : "") + t("Day {n} opens tomorrow.", { n: n + 1 }) + '</p><a class="knopf knopf--leise knopf--breit" href="#/entry/' + heute.id + '">' + t("Edit today’s note") + '</a></section>';
    } else {
      karte = '<section class="karte"><h2>' + t("Today’s small step") + '</h2><p class="schritt">' + e(c.schritt || c.titel) + '</p>' +
        (idee ? '<p class="impuls">' + t("If you need a nudge: {t}.", { t: e(idee.impulse[n % idee.impulse.length]) }) + '</p>' : "") +
        (luecke > 1 ? '<p class="impuls">' + t("Your last entry was {l} days ago. That’s fine, day {n} is still here.", { l: luecke, n: n + 1 }) + '</p>' : "") +
        (c.klein ? '<details class="muede"><summary>' + S("mond", 18) + t("Tired today?") + '</summary><p>' + t("Then this is enough, and it counts as a full day:") + ' <strong>' + e(c.klein) + '</strong></p></details>' : "") +
        '<a class="knopf knopf--breit" href="#/checkin/' + id + '">' + t("Check in for day {n}", { n: n + 1 }) + '</a></section>';
    }

    return { titel: c.titel, tab: "home", html:
      kopf("", "#/", '<a class="rund" href="#/edit/' + id + '" aria-label="' + t("Edit challenge") + '">' + S("stift", 20) + '</a>') +
      '<div class="held"><span class="kachel kachel--gross">' + S(c.symbol, 30) + '</span><div><h1>' + e(c.titel) + '</h1><p>' + t("Day") + ' ' + n + '/' + c.laenge + '</p></div></div>' +
      karte +
      '<section class="karte"><div class="zeile"><h2>' + t("Your path") + '</h2><span>' + mehrzahl(n, "day", "days") + ' ' + t("completed") + '</span></div>' +
      '<div class="pfad" role="img" aria-label="' + t("{n} of {l} days completed", { n: n, l: c.laenge }) + '">' + punkte + '</div>' +
      '<p class="klein">' + t("Only days you did count. Days off don’t set you back.") + '</p></section>' +
      (c.mit !== "me" ? '<a class="karte reihe" href="#/circle/' + id + '">' + (c.personen.length ? gesichter(c) : S("gruppe")) +
        '<span class="reihe__text"><strong>' + (c.mit === "group" ? t("Your group") : t("Your friends")) + '</strong><span class="klein">' +
        (c.personen.length ? t("See who was here today") : t("Invite someone to join")) + '</span></span>' + S("weiter", 20) + '</a>' : "") +
      (c.warum ? '<section class="karte"><h2>' + t("Why you’re doing this") + '</h2><p>' + e(c.warum) + '</p></section>' : "") +
      '<div class="zeile"><h2>' + t("Reflections") + '</h2>' + (alle.length > 3 ? '<a class="textlink" href="#/journal/' + id + '">' + t("See all {n}", { n: alle.length }) + '</a>' : "") + '</div>' +
      (alle.length ? '<ul class="liste">' + alle.slice(0, 3).map(function (x) { return eintragKarte(x); }).join("") + '</ul>'
        : '<p class="hinweis">' + t("Your notes will show up here after the first day.") + '</p>') +
      (fertig ? "" : '<form class="karte" data-form="erinnerung" data-id="' + id + '"><h2>' + t("Daily reminder") + '</h2><p>' + t("Adds a daily event to your calendar until the challenge is done.") + '</p>' +
        zeitfeld() + '</form>') +
      '<div class="knoepfe">' + (fertig || c.pausiert ? "" : '<button class="knopf knopf--leise" data-tun="pausieren" data-id="' + id + '">' + S("pause", 18) + t("Pause") + '</button>') +
      '<button class="knopf knopf--leise" data-tun="challenge-loeschen" data-id="' + id + '">' + t("Delete") + '</button></div>' };
  };

  // ---- Eintrag: neu (Check-in) oder bearbeiten ----
  // Der Tag steht schon beim Öffnen fest: Wer um 23:58 anfängt und um 0:02 speichert, trägt den alten Tag ein.
  function wannWahl(c) {
    var heute = DC.tag(), gestern = DC.tag(-1);
    if (c.erstellt >= heute) return '<input type="hidden" name="wann" value="' + heute + '">';
    return '<fieldset class="dauer"><legend class="feldname">' + t("When did you do it?") + '</legend><div class="chips">' + chip("wann", heute, t("Today"), true) +
      (DC.freierTag(c, gestern) ? chip("wann", gestern, t("Yesterday")) : "") + (c.erstellt < gestern ? chip("wann", "eigen", t("Another day")) : "") + '</div>' +
      '<div class="dauer__eigen"><label class="feldname" for="datum">' + t("Date") + '</label><input class="feld" type="date" id="datum" name="datum" min="' + c.erstellt + '" max="' + heute + '" aria-describedby="datum-fehler">' +
      '<p class="fehler" id="datum-fehler" hidden></p></div></fieldset>';
  }
  function eintragFormular(c, x, tag) {
    var nr = x ? DC.tagNr(x) : DC.nrAm(c.id, tag || DC.tag());
    return '<form data-form="eintrag" data-id="' + c.id + '"' + (x ? ' data-eintrag="' + x.id + '"' : "") + ' novalidate>' +
      '<p class="hinweis">' + e(c.titel) + (x || tag ? " · " + datumKurz(tag || x.datum) : c.schritt ? ": " + e(c.schritt) : "") + '</p>' +
      '<fieldset><legend class="visually-hidden">' + t("Feeling") + '</legend><div class="gefuehle">' + DC.gefuehle.map(function (g) {
        return '<label class="gefuehl"><input type="radio" name="gefuehl" value="' + g.id + '"' + (x && x.gefuehl === g.id ? " checked" : "") + '><span>' + S(g.symbol, 26) + t(g.name) + '</span></label>';
      }).join("") + '</div></fieldset>' +
      '<label class="feldname" for="notiz">' + t("A few words") + '</label>' +
      '<textarea class="feld" id="notiz" name="notiz" rows="5" maxlength="500" aria-describedby="notiz-hilfe">' + (x ? e(x.notiz) : "") + '</textarea>' +
      '<p class="klein" id="notiz-hilfe">' + t("What helped, what got in the way? You can also leave this empty.") + '</p>' +
      (x ? "" : tag ? '<input type="hidden" name="wann" value="' + tag + '">' : wannWahl(c)) +
      '<button class="knopf knopf--breit" id="speichern">' + (x ? t("Save changes") : t("Save day {n}", { n: nr })) + '</button>' +
      (x ? '<button type="button" class="knopf knopf--leise knopf--breit" data-tun="eintrag-loeschen" data-id="' + x.id + '">' + t("Remove this day") + '</button>' : "") + '</form>';
  }
  // tag = bestimmter Tag aus dem Kalender, sonst heute
  A.checkin = function (id, tag) {
    var c = DC.challenge(id);
    if (!c) return null;
    if (tag && !DC.fertig(c) && DC.freierTag(c, tag)) {
      return { titel: t("Check in"), html: kopf(t("How did day {n} feel?", { n: DC.nrAm(id, tag) }), "#/progress") + eintragFormular(c, null, tag) };
    }
    var heute = DC.eintragAm(id, DC.tag());
    if (heute) return { umleiten: "#/entry/" + heute.id };
    if (DC.fertig(c)) return { umleiten: "#/finish/" + id };
    return { titel: t("Check in"), html: kopf(t("How did day {n} feel?", { n: DC.gemacht(id) + 1 }), "#/challenge/" + id) + eintragFormular(c) };
  };
  A.entry = function (id) {
    var x = DC.eintrag(id);
    if (!x) return null;
    return { titel: t("Edit day"), html: kopf(t("Day") + " " + DC.tagNr(x), "#/challenge/" + x.cid) + eintragFormular(DC.challenge(x.cid), x) };
  };

  // ---- Nach dem Check-in ----
  var schluss = {
    motivated: "Take some of that into tomorrow.", calm: "A good way to leave it for today.", proud: "You have every reason to be proud.",
    tired: "And you did it anyway.", heavy: "Heavy days count just as much.", "": "That’s one more small step."
  };
  A.saved = function (id) {
    var x = DC.eintrag(id);
    if (!x) return null;
    var c = DC.challenge(x.cid), n = DC.gemacht(c.id);
    if (DC.fertig(c)) return { umleiten: "#/finish/" + c.id };
    var naechste = DC.aktive().find(function (a) { return a.id !== c.id && !DC.eintragAm(a.id, DC.tag()); });
    return { titel: t("Day saved"), html: '<div class="geschafft"><span class="geschafft__haken">' + S("haken", 52) + '</span>' +
      '<h1>' + t("Day {n} is done", { n: DC.tagNr(x) }) + '</h1><p>' + t(schluss[x.gefuehl]) + '</p>' +
      '<div class="karte">' + '<div class="zeile"><strong>' + e(c.titel) + '</strong><span>' + t("Day") + ' ' + n + '/' + c.laenge + '</span></div>' + strecke(n, c.laenge) +
      (x.notiz ? '<p class="eintrag__notiz">' + e(x.notiz) + '</p>' : "") + '</div>' +
      '<a class="knopf knopf--breit" href="#/">' + t("Back to today") + '</a>' +
      (naechste ? '<a class="knopf knopf--leise knopf--breit" href="#/checkin/' + naechste.id + '">' + t("Next: {t}", { t: e(naechste.titel) }) + '</a>' : "") + '</div>' };
  };

  // ---- Challenge abgeschlossen ----
  A.finish = function (id) {
    var c = DC.challenge(id);
    if (!c) return null;
    if (!DC.fertig(c)) return { umleiten: "#/challenge/" + id };
    var alle = DC.eintraege(id), spanne = DC.tageZwischen(alle[alle.length - 1].datum, alle[0].datum) + 1;
    var notizen = alle.filter(function (x) { return x.notiz; });
    return { titel: t("Challenge finished"), html: kopf("", "#/challenge/" + id) + '<div class="geschafft"><span class="geschafft__haken">' + S(c.symbol, 48) + '</span>' +
      '<h1>' + t("{t}, finished", { t: e(c.titel) }) + '</h1><p>' + (spanne > alle.length
        ? t("You did {n} days, spread over {l}. It counts exactly the same.", { n: alle.length, l: spanne })
        : alle.length === 1 ? t("You did your one day.") : t("You did {n} days, one after the other.", { n: alle.length })) + '</p></div>' +
      '<section class="karte"><h2>' + t("How it felt") + '</h2>' + gefuehlsbalken(alle) + '</section>' +
      (notizen.length ? '<h2>' + t("From your notes") + '</h2><ul class="liste">' + notizen.slice(0, 3).map(function (x) { return eintragKarte(x); }).join("") + '</ul>' : "") +
      '<button class="knopf knopf--breit" data-tun="nochmal" data-id="' + id + '">' + t("Do another round") + '</button>' +
      '<a class="knopf knopf--leise knopf--breit" href="#/">' + t("Leave it here") + '</a>' };
  };

  // ---- Freund:innen und Gruppe: Man sieht nur, wer da war, nie wer fehlt ----
  function warDa(c) {
    // Beispielpersonen: Wer heute da war, wechselt mit dem Datum.
    var t = Number(DC.tag().slice(-2));
    return c.personen.filter(function (p, i) { return (t + i * 2) % 5 < 3; });
  }
  A.circle = function (id) {
    var c = DC.challenge(id);
    if (!c || c.mit === "me") return null;
    var da = warDa(c), link = DC.einladung(c);
    return { titel: t("Together"), tab: "home", html: kopf(c.mit === "group" ? t("Your group") : t("Your friends"), "#/challenge/" + id) +
      '<p class="hinweis">' + e(c.titel) + '</p>' +
      (c.personen.length
        ? '<section><h2>' + t("Here today") + '</h2>' + (da.length ? '<ul class="liste">' + da.map(function (p) {
            var an = DC.stand.zuspruch.indexOf([id, p, DC.tag()].join("|")) > -1;
            return '<li class="karte reihe">' + bild(p, "", "kopfbild--mittel") + '<strong class="reihe__text">' + e(p) + '</strong>' +
              '<button class="knopf knopf--klein' + (an ? "" : " knopf--leise") + '" data-tun="zuspruch" data-id="' + id + '" data-wer="' + e(p) + '" aria-pressed="' + an + '" aria-label="' + t("Cheer for {t}", { t: e(p) }) + '">' + S("herz", 18) + (an ? t("Cheered") : t("Cheer")) + '</button></li>';
          }).join("") + '</ul>' : '<p class="hinweis">' + t("Quiet so far today.") + '</p>') +
          '<p class="klein">' + t("You only see who was here. There is no ranking and nobody sees the days you skip. These are sample people, as the app has no server yet.") + '</p></section>'
        : leer(t("Nobody here yet"), t("Send the link. Your friends start the same challenge on their own phone. You won’t see each other’s days yet, because the app has no server."))) +
      (c.mit === "friends" ? '<section class="karte"><h2>' + t("Invite a friend") + '</h2><p>' + t("The link opens this challenge, ready to start. Your reason and your notes stay with you.") + '</p>' +
        '<label class="visually-hidden" for="link">' + t("Invitation link") + '</label><input class="feld" id="link" readonly value="' + e(link) + '">' +
        '<button class="knopf knopf--breit" data-tun="teilen" data-id="' + id + '">' + S("teilen", 20) + t("Share link") + '</button></section>' : "") };
  };

  // ---- Entdecken ----
  function ideeKarte(i) {
    return '<li><a class="karte idee" href="#/idea/' + i.id + '"><span class="kachel">' + S(i.symbol, 22) + '</span>' +
      '<span class="reihe__text"><strong>' + e(DC.titelAus(i, i.laenge)) + '</strong><span class="klein">' + e(i.schritt) + '</span></span>' + S("weiter", 20) + '</a></li>';
  }
  DC.suchergebnis = function (wort, bereich) {
    var w = wort.trim().toLowerCase();
    var treffer = DC.ideen.map(function (i) { return DC.idee(i.id); }).filter(function (i) {
      return (!bereich || i.bereich === bereich) && (!w || (DC.titelAus(i, i.laenge) + " " + i.schritt + " " + DC.bereichName(i.bereich)).toLowerCase().indexOf(w) > -1);
    });
    var gruppen = DC.einst().gruppen ? treffer.filter(function (i) { return i.gruppe; }) : [];
    if (!treffer.length) return leer(t("Nothing for that yet"), t("It could be your own challenge, though."), '<a class="knopf knopf--breit" href="#/new/' + encodeURIComponent(wort.trim()) + '">' + t("Set it up myself") + '</a>');
    return (gruppen.length ? '<h2>' + t("Open groups") + '</h2><ul class="liste">' + gruppen.map(function (i) {
      var c = { mit: "group", personen: i.gruppe.namen, anzahl: i.gruppe.anzahl };
      return '<li><a class="karte gruppe" href="#/idea/' + i.id + '/group"><span class="gruppe__kopf"><span class="kachel">' + S(i.symbol, 22) + '</span><strong>' + e(DC.titelAus(i, i.laenge)) + '</strong></span>' + mitWem(c) + '</a></li>';
    }).join("") + '</ul>' : "") + '<h2>' + t("Ideas to start alone or with friends") + '</h2><ul class="liste">' + treffer.map(ideeKarte).join("") + '</ul>';
  };
  A.discover = function () {
    return { titel: t("Discover"), tab: "discover", html: '<div class="zeile zeile--titel"><h1>' + t("Discover") + '</h1><a class="knopf knopf--klein" href="#/new">' + S("plus", 18) + t("Set my own") + '</a></div>' +
      '<form data-form="suche" role="search"><label class="visually-hidden" for="suche">' + t("Search challenges") + '</label>' +
      '<div class="suchfeld">' + S("suche", 20) + '<input class="feld" type="search" id="suche" name="suche" placeholder="' + t("Search challenges") + '" autocomplete="off"></div>' +
      '<fieldset><legend class="visually-hidden">' + t("Area") + '</legend><div class="chips chips--eng">' + chip("bereich", "", t("All"), true) + DC.bereiche.map(function (b) { return chip("bereich", b, DC.bereichName(b)); }).join("") + '</div></fieldset></form>' +
      '<div id="ergebnis">' + DC.suchergebnis("", "") + '</div>' };
  };

  function dauerWahl(laenge, minimum) {
    var fest = [7, 14, 21, 30], eigen = fest.indexOf(laenge) < 0;
    return '<fieldset class="dauer"><legend class="feldname">' + t("How many days?") + '</legend><div class="chips">' + fest.map(function (t) {
      return chip("laenge", t, t, t === laenge, t < minimum ? " disabled" : "");
    }).join("") + chip("laenge", "eigen", t("Other"), eigen) + '</div>' +
      '<div class="dauer__eigen"><label class="feldname" for="eigen">' + t("Number of days") + '</label><input class="feld" type="number" inputmode="numeric" id="eigen" name="eigen" min="' + minimum + '" max="365" value="' + (eigen ? laenge : "") + '" aria-describedby="eigen-fehler">' +
      '<p class="fehler" id="eigen-fehler" hidden></p></div></fieldset>';
  }
  function mitWahl(mit) {
    return '<fieldset><legend class="feldname">' + t("With whom?") + '</legend><div class="chips">' + chip("mit", "me", t("Just me"), mit !== "friends") + chip("mit", "friends", t("With friends"), mit === "friends") + '</div></fieldset>';
  }

  A.idea = function (id, art) {
    var i = DC.idee(id);
    if (!i) return null;
    var gruppe = art === "group" && i.gruppe;
    return { titel: i.thema, html: kopf("", "#/discover") +
      '<div class="held"><span class="kachel kachel--gross">' + S(i.symbol, 30) + '</span><div><h1>' + e(DC.titelAus(i, i.laenge)) + '</h1><p>' + DC.bereichName(i.bereich) + '</p></div></div>' +
      (gruppe ? mitWem({ mit: "group", personen: i.gruppe.namen, anzahl: i.gruppe.anzahl }) : "") +
      '<section class="karte"><h2>' + t("Every day") + '</h2><p class="schritt">' + e(i.schritt) + '</p><p>' + e(i.warum) + '</p><p class="klein">' + S("mond", 16) + t("On a tired day:") + ' ' + e(i.klein) + '</p></section>' +
      '<section class="karte"><h2>' + t("When you need a nudge") + '</h2><ul class="impulse">' + i.impulse.map(function (impuls) { return '<li>' + e(impuls) + '</li>'; }).join("") + '</ul></section>' +
      '<form data-form="' + (gruppe ? "gruppe" : "idee") + '" data-id="' + id + '" novalidate>' +
      (gruppe ? '<p class="klein">' + t("You start at day 1, whenever the others began. The group shows sample people, as the app has no server yet.") + '</p>' : dauerWahl(i.laenge, 1) + mitWahl("me")) +
      '<button class="knopf knopf--breit">' + (gruppe ? t("Join the group") : t("Start this challenge")) + '</button></form>' };
  };

  A.join = function (code) {
    var x = DC.ausEinladung(code || "");
    if (!x) return { titel: t("Invitation"), html: leer(t("This link is incomplete"), t("Ask your friend to send it again. Sometimes the end gets cut off."), '<a class="knopf knopf--breit" href="#/">' + t("Go to the app") + '</a>') };
    var c = x.challenge;
    return { titel: t("Invitation"), html: '<p class="hinweis hinweis--oben">' + (x.von ? t("{t} would like to do this with you", { t: e(x.von) }) : t("You’re invited")) + '</p>' +
      '<div class="held"><span class="kachel kachel--gross">' + S(c.symbol, 30) + '</span><div><h1>' + e(c.titel) + '</h1><p>' + mehrzahl(c.laenge, "day", "days") + '</p></div></div>' +
      '<section class="karte"><h2>' + t("Every day") + '</h2><p class="schritt">' + e(c.schritt || c.titel) + '</p>' + (c.warum ? '<p>' + e(c.warum) + '</p>' : "") + '</section>' +
      '<form data-form="beitreten" data-id="' + e(code) + '"><button class="knopf knopf--breit">' + t("Start this challenge") + '</button></form><a class="knopf knopf--leise knopf--breit" href="#/">' + t("Not now") + '</a>' };
  };

  // ---- Eigene Challenge anlegen oder bearbeiten ----
  function challengeFormular(c, neu) {
    return '<form data-form="challenge"' + (neu ? "" : ' data-id="' + c.id + '"') + ' novalidate>' +
      '<label class="feldname" for="titel">' + t("What’s your challenge called?") + '</label>' +
      '<input class="feld" id="titel" name="titel" maxlength="60" value="' + e(c.titel) + '" placeholder="' + t("30 Days of Sketching") + '" aria-describedby="titel-fehler" autocomplete="off"><p class="fehler" id="titel-fehler" hidden></p>' +
      '<label class="feldname" for="schritt">' + t("Your small step for each day") + '</label>' +
      '<input class="feld" id="schritt" name="schritt" maxlength="120" value="' + e(c.schritt) + '" aria-describedby="schritt-hilfe schritt-fehler" autocomplete="off">' +
      '<p class="klein" id="schritt-hilfe">' + t("Small enough that it works on a tired day.") + '</p><p class="fehler" id="schritt-fehler" hidden></p>' +
      '<label class="feldname" for="klein">' + t("The smallest version, for tired days") + ' <span class="klein">' + t("(optional)") + '</span></label>' +
      '<input class="feld" id="klein" name="klein" maxlength="120" value="' + e(c.klein) + '" placeholder="' + t("Read one page.") + '" autocomplete="off">' +
      dauerWahl(c.laenge, neu ? 1 : DC.gemacht(c.id) + (DC.fertig(c) ? 0 : 1)) +
      (c.mit === "group" ? "" : mitWahl(c.mit)) +
      '<fieldset><legend class="feldname">' + t("Symbol") + '</legend><div class="symbolwahl">' + DC.auswahlSymbole.map(function (s) {
        var namen = { blatt: t("Leaf"), figma: t("Figma"), code: t("Code"), buch: t("Book"), stift: t("Pencil"), berg: t("Mountain"), tropfen: t("Drop"), mond: t("Moon"), kamera: t("Camera"), musik: t("Music"), herz: t("Heart"), sprechen: t("Speech bubble") };
        return '<label class="symbolknopf"><input type="radio" name="symbol" value="' + s + '" aria-label="' + namen[s] + '"' + (s === c.symbol ? " checked" : "") + '><span>' + S(s, 22) + '</span></label>';
      }).join("") + '</div></fieldset>' +
      '<label class="feldname" for="warum">' + t("Why does it matter to you?") + ' <span class="klein">' + t("(optional)") + '</span></label>' +
      '<textarea class="feld" id="warum" name="warum" rows="3" maxlength="200">' + e(c.warum) + '</textarea>' +
      '<button class="knopf knopf--breit">' + (neu ? t("Start my challenge") : t("Save changes")) + '</button></form>';
  }
  A.new = function (titel) {
    return { titel: t("New challenge"), html: kopf(t("Your own challenge"), "#/discover") +
      challengeFormular({ titel: (titel || "").slice(0, 60), schritt: "", klein: "", laenge: 14, mit: "me", symbol: "blatt", warum: "" }, true) };
  };
  A.edit = function (id) {
    var c = DC.challenge(id);
    return c ? { titel: t("Edit challenge"), html: kopf(t("Edit challenge"), "#/challenge/" + id) + challengeFormular(c, false) } : null;
  };

  // ---- Fortschritt ----
  function gefuehlsbalken(liste) {
    var zahlen = DC.gefuehle.map(function (g) { return liste.filter(function (x) { return x.gefuehl === g.id; }).length; });
    var max = Math.max.apply(null, zahlen);
    if (!max) return '<p>' + t("Pick a feeling when you check in and you’ll see it here.") + '</p>';
    return '<ul class="balken">' + DC.gefuehle.map(function (g, i) {
      return '<li>' + S(g.symbol, 18) + '<span>' + t(g.name) + '</span><span class="balken__bahn" aria-hidden="true"><i style="width:' + zahlen[i] / max * 100 + '%"></i></span><span class="balken__zahl">' + zahlen[i] + '</span></li>';
    }).join("") + '</ul>';
  }
  // monat = "2026-10", tag = ausgewählter Tag
  DC.kalender = { monat: "", tag: "" };
  A.progress = function () {
    var heute = DC.tag(), k = DC.kalender;
    if (!k.monat) { k.monat = heute.slice(0, 7); k.tag = heute; }
    var alle = DC.eintraege(), jeTag = {};
    alle.forEach(function (x) { (jeTag[x.datum] = jeTag[x.datum] || []).push(x); });
    if (!alle.length) return { titel: t("Progress"), tab: "progress", html: '<h1>' + t("Your progress") + '</h1>' + leer(t("Nothing to look back on yet"), t("After your first check-in you’ll find your days, feelings and notes here."), '<a class="knopf knopf--breit" href="#/">' + t("Go to today") + '</a>') };

    var erster = DC.alsDatum(k.monat + "-01"), tage = new Date(erster.getFullYear(), erster.getMonth() + 1, 0).getDate();
    var sonntags = DC.einst().woche === "so", tageKurz = DC.sprache === "de" ? "SMDMDFS" : "SMTWTFS";
    var vorlauf = (erster.getDay() + (sonntags ? 0 : 6)) % 7, zellen = "";
    var imMonat = 0;
    for (var v = 0; v < vorlauf; v++) zellen += '<span></span>';
    for (var nr = 1; nr <= tage; nr++) {
      var d = k.monat + "-" + String(nr).padStart(2, "0"), anzahl = (jeTag[d] || []).length;
      if (anzahl) imMonat++;
      zellen += '<button data-tun="kalendertag" data-id="' + d + '" class="' + (anzahl ? "war-da" : "") + (d === heute ? " heute" : "") + '" aria-pressed="' + (d === k.tag) + '"' + (d > heute ? " disabled" : "") +
        ' aria-label="' + DC.alsDatum(d).toLocaleDateString(DC.gebiet, { month: "long", day: "numeric" }) + ", " + mehrzahl(anzahl, "check-in", "check-ins") + '">' + nr + '</button>';
    }
    var aeltester = alle[alle.length - 1].datum.slice(0, 7), grenze = DC.tag(-29);
    var gewaehlt = k.tag.slice(0, 7) === k.monat ? jeTag[k.tag] || [] : null;
    // Freie Tage lassen sich hier nachtragen.
    var offen = gewaehlt && k.tag < heute ? DC.aktive().filter(function (c) { return DC.freierTag(c, k.tag); }) : [];
    return { titel: t("Progress"), tab: "progress", html: '<h1>' + t("Your progress") + '</h1>' +
      '<div class="zahlen"><div class="karte"><strong>' + Object.keys(jeTag).length + '</strong><span>' + t("days you showed up") + '</span></div>' +
      '<div class="karte"><strong>' + alle.length + '</strong><span>' + t("small steps in total") + '</span></div></div>' +
      '<section class="karte"><div class="zeile"><button class="rund rund--leise" data-tun="monat" data-id="-1" aria-label="' + t("Previous month") + '"' + (k.monat <= aeltester ? " disabled" : "") + '>' + S("zurueck", 20) + '</button>' +
      '<h2>' + erster.toLocaleDateString(DC.gebiet, { month: "long", year: "numeric" }) + '</h2>' +
      '<button class="rund rund--leise" data-tun="monat" data-id="1" aria-label="' + t("Next month") + '"' + (k.monat >= heute.slice(0, 7) ? " disabled" : "") + '>' + S("weiter", 20) + '</button></div>' +
      '<div class="wochentage" aria-hidden="true">' + (sonntags ? tageKurz : tageKurz.slice(1) + "S").split("").map(function (w) { return '<span>' + w + '</span>'; }).join("") + '</div><div class="monat">' + zellen + '</div>' +
      '<p class="klein">' + (imMonat === 1 ? t("You were here on one day this month.") : t("You were here on {n} days this month.", { n: imMonat })) + '</p></section>' +
      (gewaehlt ? '<h2>' + datumLang(k.tag) + '</h2>' + (gewaehlt.length ? '<ul class="liste">' + gewaehlt.map(function (x) { return eintragKarte(x, true); }).join("") + '</ul>'
        : '<p class="hinweis">' + (k.tag === heute ? t("Nothing yet today. There is still time, or there is tomorrow.") : t("A day off.")) + '</p>') : "") +
      (offen.length ? '<details class="karte frage-antwort"><summary>' + t("Did something after all?") + S("weiter", 20) + '</summary><ul class="liste">' + offen.map(function (c) {
        return '<li><a class="knopf knopf--leise knopf--breit" href="#/checkin/' + c.id + '/' + k.tag + '">' + S("plus", 18) + '<span>' + e(c.titel) + '</span></a></li>';
      }).join("") + '</ul></details>' : "") +
      '<section class="karte"><h2>' + t("How it felt") + '</h2><p class="klein">' + t("Last 30 days") + '</p>' + gefuehlsbalken(alle.filter(function (x) { return x.datum >= grenze; })) + '</section>' +
      '<a class="karte reihe" href="#/journal">' + S("buch") + '<span class="reihe__text"><strong>' + t("Journal") + '</strong><span class="klein">' + t("All your reflections in one place") + '</span></span>' + S("weiter", 20) + '</a>' };
  };

  // ---- Tagebuch ----
  DC.tagebuch = function (cid, gef, nurNotizen, wort) {
    var w = (wort || "").trim().toLowerCase();
    var liste = DC.eintraege(cid).filter(function (x) {
      return (!gef || x.gefuehl === gef) && (!nurNotizen || x.notiz) && (!w || (x.notiz + " " + DC.challenge(x.cid).titel).toLowerCase().indexOf(w) > -1);
    });
    return liste.length ? '<ul class="liste">' + liste.map(function (x) { return eintragKarte(x, !cid); }).join("") + '</ul>'
      : '<p class="hinweis">' + t("No entries match this.") + '</p>';
  };
  A.journal = function (cid) {
    var c = cid && DC.challenge(cid);
    if (cid && !c) return null;
    return { titel: t("Journal"), tab: "progress", html: kopf(t("Journal"), c ? "#/challenge/" + cid : "#/progress") + (c ? '<p class="hinweis">' + e(c.titel) + '</p>' : "") +
      '<form data-form="tagebuch" data-id="' + (c ? cid : "") + '" role="search"><label class="visually-hidden" for="wort">' + t("Search your notes") + '</label><div class="suchfeld">' + S("suche", 20) + '<input class="feld" type="search" id="wort" name="wort" placeholder="' + t("Search your notes") + '" autocomplete="off"></div><fieldset><legend class="visually-hidden">' + t("Feeling") + '</legend><div class="chips">' + chip("gefuehl", "", t("All"), true) + DC.gefuehle.map(function (g) { return chip("gefuehl", g.id, t(g.name)); }).join("") + '</div></fieldset>' +
      '<label class="schalter"><input type="checkbox" name="notizen"><span>' + t("Only days with a note") + '</span></label></form>' +
      '<div id="ergebnis">' + DC.tagebuch(cid, "", false) + '</div>' };
  };

  // ---- Profil ----
  A.profile = function () {
    var st = DC.stand, fertig = st.challenges.filter(DC.fertig);
    return { titel: t("Profile"), tab: "profile", html: '<h1>' + t("Profile") + '</h1>' +
      '<section class="karte profil">' + bild(st.name, st.foto, "kopfbild--riesig") +
      '<div class="knoepfe"><label class="knopf knopf--klein knopf--leise">' + (st.foto ? t("Change photo") : t("Add photo")) + '<input class="visually-hidden" type="file" accept="image/*" data-datei="foto"></label>' +
      (st.foto ? '<button class="knopf knopf--klein knopf--leise" data-tun="foto-weg">' + t("Remove photo") + '</button>' : "") + '</div>' +
      '<form data-form="name"><label class="feldname" for="name">' + t("Your first name") + '</label><div class="nebeneinander"><input class="feld" id="name" name="name" maxlength="30" value="' + e(st.name) + '" autocomplete="given-name"><button class="knopf knopf--leise">' + t("Save") + '</button></div></form></section>' +
      '<a class="karte reihe" href="#/settings"><span class="kachel">' + S("zahnrad", 22) + '</span><span class="reihe__text"><strong>' + t("Settings") + '</strong><span class="klein">' + t("Language, look, your data, help") + '</span></span>' + S("weiter", 20) + '</a>' +
      (st.beispiel ? '<section class="karte"><h2>' + t("You are looking at sample data") + '</h2><p>' + t("Clara is made up. Clear her days when you want to start with your own.") + '</p><button class="knopf knopf--leise knopf--breit" data-tun="alles-loeschen">' + t("Clear sample data and start fresh") + '</button>' +
        '<a class="textlink" href="../projekt-daily-challenges.html">' + t("Read the case study") + '</a></section>' : "") +
      '<h2>' + t("Finished challenges") + '</h2>' + (fertig.length ? '<ul class="liste">' + fertig.map(function (c) {
        return '<li><a class="karte idee" href="#/finish/' + c.id + '"><span class="kachel">' + S(c.symbol, 22) + '</span><span class="reihe__text"><strong>' + e(c.titel) + '</strong><span class="klein">' + t("Finished") + ' · ' + datumKurz(DC.eintraege(c.id)[0].datum) + '</span></span>' + S("weiter", 20) + '</a></li>';
      }).join("") + '</ul>' : '<p class="hinweis">' + t("None yet. They will collect here, without a trophy cabinet.") + '</p>') };
  };
})();
