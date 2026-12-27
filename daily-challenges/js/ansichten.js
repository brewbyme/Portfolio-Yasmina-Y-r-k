// Ansichten: Jede Funktion gibt den Inhalt einer Seite zurück.
// tab = aktiver Punkt der Leiste; ohne tab bleibt die Leiste ausgeblendet.
(function () {
  function e(text) {
    return String(text == null ? "" : text).replace(/[&<>"']/g, function (z) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[z];
    });
  }
  DC.sicher = e;
  var S = DC.symbol;

  // ---- Kleine Bausteine ----
  function mehrzahl(n, eins, viele) { return n + " " + (n === 1 ? eins : viele); }
  function datumLang(d) { return DC.alsDatum(d).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }); }
  function datumKurz(d) {
    if (d === DC.tag()) return "Today";
    if (d === DC.tag(-1)) return "Yesterday";
    return DC.alsDatum(d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  }
  function gefuehl(id) { return DC.gefuehle.find(function (g) { return g.id === id; }); }

  function kopf(titel, zurueck, rechts) {
    return '<div class="kopf"><a class="rund" href="' + zurueck + '" aria-label="Back">' + S("zurueck") + '</a>' + (rechts || "") + '</div>' +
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
    if (c.mit === "group") return '<div class="mitwem"><span class="marke">Group challenge</span>' + gesichter(c) + '<span>' + mehrzahl(c.anzahl, "participant", "participants") + '</span></div>';
    if (c.mit === "friends") return '<div class="mitwem">' + (c.personen.length
      ? gesichter(c) + '<span>' + mehrzahl(c.anzahl, "friend", "friends") + ' joined</span>'
      : '<span class="marke">With friends</span>') + '</div>';
    return "";
  }
  function strecke(n, von) {
    return '<div class="strecke" aria-hidden="true"><span style="width:' + Math.min(100, n / von * 100) + '%"></span></div>';
  }
  function eintragKarte(x, mitTitel) {
    var c = DC.challenge(x.cid), g = gefuehl(x.gefuehl);
    return '<li><a class="karte eintrag" href="#/entry/' + e(x.id) + '">' +
      '<span class="eintrag__symbol">' + S(g ? g.symbol : "haken", 20) + '</span>' +
      '<span class="eintrag__text"><span class="eintrag__kopf"><strong>' + (g ? g.name : "Done") + '</strong><span>' + datumKurz(x.datum) + '</span></span>' +
      (x.notiz ? '<span class="eintrag__notiz">' + e(x.notiz) + '</span>' : "") +
      '<span class="klein">' + (mitTitel ? e(c.titel) + " · " : "") + 'Day ' + DC.tagNr(x) + '</span></span></a></li>';
  }
  function leer(titel, text, knoepfe) {
    return '<div class="karte leer"><h2>' + titel + '</h2><p>' + text + '</p>' + (knoepfe || "") + '</div>';
  }
  function chip(name, wert, inhalt, gewaehlt, zusatz) {
    return '<label class="chip"><input type="radio" name="' + name + '" value="' + wert + '"' + (gewaehlt ? " checked" : "") + (zusatz || "") + '><span>' + inhalt + '</span></label>';
  }

  var A = DC.ansichten = {};

  // ---- Willkommen ----
  A.welcome = function () {
    return { titel: "Welcome", html:
      '<div class="willkommen"><span class="zeichen">' + S("blatt", 34) + '</span>' +
      '<h1>What would you like to do a little of, every day?</h1>' +
      '<p>Set yourself a challenge, take one small step a day and note how it felt. Miss a day and nothing is lost.</p>' +
      '<form data-form="start" novalidate><label class="feldname" for="name">Your first name <span class="klein">(optional)</span></label>' +
      '<input class="feld" id="name" name="name" maxlength="30" autocomplete="given-name">' +
      '<button class="knopf knopf--breit">Start fresh</button></form>' +
      '<button class="knopf knopf--leise knopf--breit" data-tun="beispiel">Look around with sample data</button>' +
      '<p class="klein">Everything stays on this device. No account needed.</p></div>' };
  };

  // ---- Heute ----
  function heuteKarte(c) {
    var n = DC.gemacht(c.id), heute = DC.eintragAm(c.id, DC.tag());
    return '<li class="karte aufgabe">' +
      '<a class="aufgabe__link" href="#/challenge/' + c.id + '"><span class="kachel">' + S(c.symbol, 22) + '</span>' +
      '<strong>' + e(c.titel) + '</strong><span class="tagstand">Day ' + n + '/' + c.laenge + '</span></a>' +
      mitWem(c) + strecke(n, c.laenge) +
      '<div class="aufgabe__fuss"><span>' + mehrzahl(n, "day", "days") + ' completed</span>' +
      (heute
        ? '<a class="erledigt" href="#/entry/' + heute.id + '">' + S("haken", 18) + 'Done today</a>'
        : '<a class="knopf knopf--klein" href="#/checkin/' + c.id + '" aria-label="Check in: ' + e(c.titel) + '">Check in</a>') +
      '</div></li>';
  }
  A.home = function () {
    var st = DC.stand, h = new Date().getHours(), aktive = DC.aktive(), satz = DC.tagessatz();
    var gruss = h >= 5 && h < 12 ? "Good morning" : h >= 12 && h < 18 ? "Good afternoon" : "Good evening";
    var pausiert = st.challenges.filter(function (c) { return c.pausiert && !DC.fertig(c); });
    var letzter = DC.eintraege()[0];
    var offen = aktive.filter(function (c) { return !DC.eintragAm(c.id, DC.tag()); });
    var hinweis = "";
    if (aktive.length && !offen.length) hinweis = "That was all for today. Enjoy the rest of it.";
    else if (aktive.length && letzter && DC.tageZwischen(letzter.datum, DC.tag()) > 2) hinweis = "Good to have you back. Everything is where you left it.";

    return { titel: "Today", tab: "home", html:
      '<header class="gruss"><div><p class="datum">' + datumLang(DC.tag()) + '</p><h1>' + gruss + (st.name ? ", " + e(st.name) : "") + '</h1></div>' +
      '<a href="#/profile" aria-label="Your profile">' + bild(st.name, st.foto, "kopfbild--gross") + '</a></header>' +
      '<section class="karte satz" aria-label="Daily intention"><div class="satz__kopf"><span class="marke">Daily intention</span>' +
      '<a class="rund rund--leise" href="#/intention" aria-label="Change today\'s intention">' + S("funkeln") + '</a></div>' +
      '<blockquote>“' + e(satz.text) + '”</blockquote>' + (satz.von ? '<p>— ' + e(satz.von) + '</p>' : "") + '</section>' +
      '<div class="zeile"><h2>Your Active Challenges</h2>' + (st.challenges.length ? '<a class="rund rund--leise" href="#/new" aria-label="New challenge">' + S("plus") + '</a>' : "") + '</div>' +
      (hinweis ? '<p class="hinweis">' + hinweis + '</p>' : "") +
      (aktive.length ? '<ul class="liste">' + aktive.map(heuteKarte).join("") + '</ul>'
        : leer("Room for something small", "Pick an idea or set your own challenge. One is plenty to begin with.",
          '<div class="knoepfe"><a class="knopf" href="#/discover">Find an idea</a><a class="knopf knopf--leise" href="#/new">Set my own</a></div>')) +
      (pausiert.length ? '<h2>Paused</h2><ul class="liste">' + pausiert.map(function (c) {
        return '<li class="karte reihe"><a href="#/challenge/' + c.id + '"><strong>' + e(c.titel) + '</strong><span class="klein">Day ' + DC.gemacht(c.id) + '/' + c.laenge + '</span></a>' +
          '<button class="knopf knopf--klein knopf--leise" data-tun="fortsetzen" data-id="' + c.id + '" aria-label="Resume ' + e(c.titel) + '">Resume</button></li>';
      }).join("") + '</ul>' : "") };
  };

  // ---- Tagessatz ändern ----
  A.intention = function () {
    var jetzt = DC.tagessatz();
    return { titel: "Daily intention", html: kopf("Today’s intention", "#/") +
      '<form data-form="satz" novalidate><label class="feldname" for="satz">Write your own</label>' +
      '<textarea class="feld" id="satz" name="satz" rows="2" maxlength="120" aria-describedby="satz-fehler"></textarea>' +
      '<p class="fehler" id="satz-fehler" hidden></p><button class="knopf knopf--breit">Use mine today</button></form>' +
      '<h2>Or pick one</h2><ul class="liste">' + DC.saetze.map(function (s, i) {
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
      karte = '<section class="karte"><h2>You finished this one</h2><p>All ' + c.laenge + ' days are yours.</p><a class="knopf knopf--breit" href="#/finish/' + id + '">Look back</a></section>';
    } else if (c.pausiert) {
      karte = '<section class="karte"><h2>Resting for now</h2><p>Day ' + (n + 1) + ' waits until you come back.</p><button class="knopf knopf--breit" data-tun="fortsetzen" data-id="' + id + '">Resume</button></section>';
    } else if (heute) {
      var g = gefuehl(heute.gefuehl);
      karte = '<section class="karte"><h2>Done for today</h2><p>' + (g ? "You felt " + g.name.toLowerCase() + ". " : "") + 'Day ' + (n + 1) + ' opens tomorrow.</p><a class="knopf knopf--leise knopf--breit" href="#/entry/' + heute.id + '">Edit today’s note</a></section>';
    } else {
      karte = '<section class="karte"><h2>Today’s small step</h2><p class="schritt">' + e(c.schritt || c.titel) + '</p>' +
        (idee ? '<p class="impuls">If you need a nudge: ' + e(idee.impulse[n % idee.impulse.length]) + '.</p>' : "") +
        (luecke > 1 ? '<p class="impuls">Your last entry was ' + luecke + ' days ago. That’s fine, day ' + (n + 1) + ' is still here.</p>' : "") +
        '<a class="knopf knopf--breit" href="#/checkin/' + id + '">Check in for day ' + (n + 1) + '</a></section>';
    }

    return { titel: c.titel, tab: "home", html:
      kopf("", "#/", '<a class="rund" href="#/edit/' + id + '" aria-label="Edit challenge">' + S("stift", 20) + '</a>') +
      '<div class="held"><span class="kachel kachel--gross">' + S(c.symbol, 30) + '</span><div><h1>' + e(c.titel) + '</h1><p>Day ' + n + '/' + c.laenge + '</p></div></div>' +
      karte +
      '<section class="karte"><div class="zeile"><h2>Your path</h2><span>' + mehrzahl(n, "day", "days") + ' completed</span></div>' +
      '<div class="pfad" role="img" aria-label="' + n + ' of ' + c.laenge + ' days completed">' + punkte + '</div>' +
      '<p class="klein">Only days you did count. Days off don’t set you back.</p></section>' +
      (c.mit !== "me" ? '<a class="karte reihe" href="#/circle/' + id + '">' + (c.personen.length ? gesichter(c) : S("gruppe")) +
        '<span class="reihe__text"><strong>' + (c.mit === "group" ? "Your group" : "Your friends") + '</strong><span class="klein">' +
        (c.personen.length ? "See who was here today" : "Invite someone to join") + '</span></span>' + S("weiter", 20) + '</a>' : "") +
      (c.warum ? '<section class="karte"><h2>Why you’re doing this</h2><p>' + e(c.warum) + '</p></section>' : "") +
      '<div class="zeile"><h2>Reflections</h2>' + (alle.length > 3 ? '<a class="textlink" href="#/journal/' + id + '">See all ' + alle.length + '</a>' : "") + '</div>' +
      (alle.length ? '<ul class="liste">' + alle.slice(0, 3).map(function (x) { return eintragKarte(x); }).join("") + '</ul>'
        : '<p class="hinweis">Your notes will show up here after the first day.</p>') +
      (fertig ? "" : '<form class="karte" data-form="erinnerung" data-id="' + id + '"><h2>Daily reminder</h2><p>Adds an event to your calendar for the ' + mehrzahl(c.laenge - n, "day", "days") + ' ahead.</p>' +
        '<div class="nebeneinander"><label class="visually-hidden" for="zeit">Reminder time</label><input class="feld" type="time" id="zeit" name="zeit" value="18:00" required>' +
        '<button class="knopf knopf--leise">' + S("kalender", 20) + 'Add to calendar</button></div></form>') +
      '<div class="knoepfe">' + (fertig || c.pausiert ? "" : '<button class="knopf knopf--leise" data-tun="pausieren" data-id="' + id + '">' + S("pause", 18) + 'Pause</button>') +
      '<button class="knopf knopf--leise" data-tun="challenge-loeschen" data-id="' + id + '">Delete</button></div>' };
  };

  // ---- Eintrag: neu (Check-in) oder bearbeiten ----
  function eintragFormular(c, x) {
    var nr = x ? DC.tagNr(x) : DC.gemacht(c.id) + 1;
    var letzter = DC.eintraege(c.id)[0], gestern = DC.tag(-1);
    var gesternFrei = !x && c.erstellt <= gestern && (!letzter || letzter.datum < gestern);
    return '<form data-form="eintrag" data-id="' + c.id + '"' + (x ? ' data-eintrag="' + x.id + '"' : "") + '>' +
      '<p class="hinweis">' + e(c.titel) + (x ? " · " + datumKurz(x.datum) : c.schritt ? ": " + e(c.schritt) : "") + '</p>' +
      '<fieldset><legend class="visually-hidden">Feeling</legend><div class="gefuehle">' + DC.gefuehle.map(function (g) {
        return '<label class="gefuehl"><input type="radio" name="gefuehl" value="' + g.id + '"' + (x && x.gefuehl === g.id ? " checked" : "") + '><span>' + S(g.symbol, 26) + g.name + '</span></label>';
      }).join("") + '</div></fieldset>' +
      '<label class="feldname" for="notiz">A few words</label>' +
      '<textarea class="feld" id="notiz" name="notiz" rows="5" maxlength="500" aria-describedby="notiz-hilfe">' + (x ? e(x.notiz) : "") + '</textarea>' +
      '<p class="klein" id="notiz-hilfe">What helped, what got in the way? You can also leave this empty.</p>' +
      (gesternFrei ? '<fieldset><legend class="feldname">When did you do it?</legend><div class="chips">' + chip("wann", "0", "Today", true) + chip("wann", "-1", "Yesterday") + '</div></fieldset>' : "") +
      '<button class="knopf knopf--breit">' + (x ? "Save changes" : "Save day " + nr) + '</button>' +
      (x ? '<button type="button" class="knopf knopf--leise knopf--breit" data-tun="eintrag-loeschen" data-id="' + x.id + '">Remove this day</button>' : "") + '</form>';
  }
  A.checkin = function (id) {
    var c = DC.challenge(id);
    if (!c) return null;
    var heute = DC.eintragAm(id, DC.tag());
    if (heute) return { umleiten: "#/entry/" + heute.id };
    if (DC.fertig(c)) return { umleiten: "#/finish/" + id };
    return { titel: "Check in", html: kopf("How did day " + (DC.gemacht(id) + 1) + " feel?", "#/challenge/" + id) + eintragFormular(c) };
  };
  A.entry = function (id) {
    var x = DC.eintrag(id);
    if (!x) return null;
    return { titel: "Edit day", html: kopf("Day " + DC.tagNr(x), "#/challenge/" + x.cid) + eintragFormular(DC.challenge(x.cid), x) };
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
    return { titel: "Day saved", html: '<div class="geschafft"><span class="geschafft__haken">' + S("haken", 52) + '</span>' +
      '<h1>Day ' + DC.tagNr(x) + ' is done</h1><p>' + schluss[x.gefuehl] + '</p>' +
      '<div class="karte">' + '<div class="zeile"><strong>' + e(c.titel) + '</strong><span>Day ' + n + '/' + c.laenge + '</span></div>' + strecke(n, c.laenge) +
      (x.notiz ? '<p class="eintrag__notiz">' + e(x.notiz) + '</p>' : "") + '</div>' +
      '<a class="knopf knopf--breit" href="#/">Back to today</a>' +
      (naechste ? '<a class="knopf knopf--leise knopf--breit" href="#/checkin/' + naechste.id + '">Next: ' + e(naechste.titel) + '</a>' : "") + '</div>' };
  };

  // ---- Challenge abgeschlossen ----
  A.finish = function (id) {
    var c = DC.challenge(id);
    if (!c) return null;
    if (!DC.fertig(c)) return { umleiten: "#/challenge/" + id };
    var alle = DC.eintraege(id), spanne = DC.tageZwischen(alle[alle.length - 1].datum, alle[0].datum) + 1;
    var notizen = alle.filter(function (x) { return x.notiz; });
    return { titel: "Challenge finished", html: kopf("", "#/challenge/" + id) + '<div class="geschafft"><span class="geschafft__haken">' + S(c.symbol, 48) + '</span>' +
      '<h1>' + e(c.titel) + ', finished</h1><p>' + (spanne > alle.length
        ? "You did " + alle.length + " days, spread over " + spanne + ". It counts exactly the same."
        : "You did " + mehrzahl(alle.length, "day", "days") + ", one after the other.") + '</p></div>' +
      '<section class="karte"><h2>How it felt</h2>' + gefuehlsbalken(alle) + '</section>' +
      (notizen.length ? '<h2>From your notes</h2><ul class="liste">' + notizen.slice(0, 3).map(function (x) { return eintragKarte(x); }).join("") + '</ul>' : "") +
      '<button class="knopf knopf--breit" data-tun="nochmal" data-id="' + id + '">Do another round</button>' +
      '<a class="knopf knopf--leise knopf--breit" href="#/">Leave it here</a>' };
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
    return { titel: "Together", tab: "home", html: kopf(c.mit === "group" ? "Your group" : "Your friends", "#/challenge/" + id) +
      '<p class="hinweis">' + e(c.titel) + '</p>' +
      (c.personen.length
        ? '<section><h2>Here today</h2>' + (da.length ? '<ul class="liste">' + da.map(function (p) {
            var an = DC.stand.zuspruch.indexOf([id, p, DC.tag()].join("|")) > -1;
            return '<li class="karte reihe">' + bild(p, "", "kopfbild--mittel") + '<strong class="reihe__text">' + e(p) + '</strong>' +
              '<button class="knopf knopf--klein' + (an ? "" : " knopf--leise") + '" data-tun="zuspruch" data-id="' + id + '" data-wer="' + e(p) + '" aria-pressed="' + an + '" aria-label="Cheer for ' + e(p) + '">' + S("herz", 18) + (an ? "Cheered" : "Cheer") + '</button></li>';
          }).join("") + '</ul>' : '<p class="hinweis">Quiet so far today.</p>') +
          '<p class="klein">You only see who was here. There is no ranking and nobody sees the days you skip. These are sample people, as the app has no server yet.</p></section>'
        : leer("Nobody here yet", "Send the link. Your friends start the same challenge on their own phone. You won’t see each other’s days yet, because the app has no server.")) +
      (c.mit === "friends" ? '<section class="karte"><h2>Invite a friend</h2><p>The link opens this challenge, ready to start.</p>' +
        '<label class="visually-hidden" for="link">Invitation link</label><input class="feld" id="link" readonly value="' + e(link) + '">' +
        '<button class="knopf knopf--breit" data-tun="teilen" data-id="' + id + '">' + S("teilen", 20) + 'Share link</button></section>' : "") };
  };

  // ---- Entdecken ----
  function ideeKarte(i) {
    return '<li><a class="karte idee" href="#/idea/' + i.id + '"><span class="kachel">' + S(i.symbol, 22) + '</span>' +
      '<span class="reihe__text"><strong>' + e(DC.titelAus(i, i.laenge)) + '</strong><span class="klein">' + e(i.schritt) + '</span></span>' + S("weiter", 20) + '</a></li>';
  }
  DC.suchergebnis = function (wort, bereich) {
    var w = wort.trim().toLowerCase();
    var treffer = DC.ideen.filter(function (i) {
      return (!bereich || i.bereich === bereich) && (!w || (DC.titelAus(i, i.laenge) + " " + i.schritt + " " + i.bereich).toLowerCase().indexOf(w) > -1);
    });
    var gruppen = treffer.filter(function (i) { return i.gruppe; });
    if (!treffer.length) return leer("Nothing for that yet", "It could be your own challenge, though.", '<a class="knopf knopf--breit" href="#/new/' + encodeURIComponent(wort.trim()) + '">Set it up myself</a>');
    return (gruppen.length ? '<h2>Open groups</h2><ul class="liste">' + gruppen.map(function (i) {
      var c = { mit: "group", personen: i.gruppe.namen, anzahl: i.gruppe.anzahl };
      return '<li><a class="karte gruppe" href="#/idea/' + i.id + '/group"><span class="gruppe__kopf"><span class="kachel">' + S(i.symbol, 22) + '</span><strong>' + e(DC.titelAus(i, i.laenge)) + '</strong></span>' + mitWem(c) + '</a></li>';
    }).join("") + '</ul>' : "") + '<h2>Ideas to start alone or with friends</h2><ul class="liste">' + treffer.map(ideeKarte).join("") + '</ul>';
  };
  A.discover = function () {
    return { titel: "Discover", tab: "discover", html: '<div class="zeile zeile--titel"><h1>Discover</h1><a class="knopf knopf--klein" href="#/new">' + S("plus", 18) + 'Set my own</a></div>' +
      '<form data-form="suche" role="search"><label class="visually-hidden" for="suche">Search challenges</label>' +
      '<div class="suchfeld">' + S("suche", 20) + '<input class="feld" type="search" id="suche" name="suche" placeholder="Search challenges" autocomplete="off"></div>' +
      '<fieldset><legend class="visually-hidden">Area</legend><div class="chips chips--eng">' + chip("bereich", "", "All", true) + DC.bereiche.map(function (b) { return chip("bereich", b, b); }).join("") + '</div></fieldset></form>' +
      '<div id="ergebnis">' + DC.suchergebnis("", "") + '</div>' };
  };

  function dauerWahl(laenge, minimum) {
    var fest = [7, 14, 21, 30], eigen = fest.indexOf(laenge) < 0;
    return '<fieldset class="dauer"><legend class="feldname">How many days?</legend><div class="chips">' + fest.map(function (t) {
      return chip("laenge", t, t, t === laenge, t < minimum ? " disabled" : "");
    }).join("") + chip("laenge", "eigen", "Other", eigen) + '</div>' +
      '<div class="dauer__eigen"><label class="feldname" for="eigen">Number of days</label><input class="feld" type="number" inputmode="numeric" id="eigen" name="eigen" min="' + minimum + '" max="365" value="' + (eigen ? laenge : "") + '" aria-describedby="eigen-fehler">' +
      '<p class="fehler" id="eigen-fehler" hidden></p></div></fieldset>';
  }
  function mitWahl(mit) {
    return '<fieldset><legend class="feldname">With whom?</legend><div class="chips">' + chip("mit", "me", "Just me", mit !== "friends") + chip("mit", "friends", "With friends", mit === "friends") + '</div></fieldset>';
  }

  A.idea = function (id, art) {
    var i = DC.idee(id);
    if (!i) return null;
    var gruppe = art === "group" && i.gruppe;
    return { titel: i.thema, html: kopf("", "#/discover") +
      '<div class="held"><span class="kachel kachel--gross">' + S(i.symbol, 30) + '</span><div><h1>' + e(DC.titelAus(i, i.laenge)) + '</h1><p>' + i.bereich + '</p></div></div>' +
      (gruppe ? mitWem({ mit: "group", personen: i.gruppe.namen, anzahl: i.gruppe.anzahl }) : "") +
      '<section class="karte"><h2>Every day</h2><p class="schritt">' + e(i.schritt) + '</p><p>' + e(i.warum) + '</p></section>' +
      '<section class="karte"><h2>When you need a nudge</h2><ul class="impulse">' + i.impulse.map(function (t) { return '<li>' + e(t) + '</li>'; }).join("") + '</ul></section>' +
      '<form data-form="' + (gruppe ? "gruppe" : "idee") + '" data-id="' + id + '" novalidate>' +
      (gruppe ? '<p class="klein">You start at day 1, whenever the others began. The group shows sample people, as the app has no server yet.</p>' : dauerWahl(i.laenge, 1) + mitWahl("me")) +
      '<button class="knopf knopf--breit">' + (gruppe ? "Join the group" : "Start this challenge") + '</button></form>' };
  };

  A.join = function (code) {
    var x = DC.ausEinladung(code || "");
    if (!x) return { titel: "Invitation", html: leer("This link is incomplete", "Ask your friend to send it again. Sometimes the end gets cut off.", '<a class="knopf knopf--breit" href="#/">Go to the app</a>') };
    var c = x.challenge;
    return { titel: "Invitation", html: '<p class="hinweis hinweis--oben">' + (x.von ? e(x.von) + " would like to do this with you" : "You’re invited") + '</p>' +
      '<div class="held"><span class="kachel kachel--gross">' + S(c.symbol, 30) + '</span><div><h1>' + e(c.titel) + '</h1><p>' + mehrzahl(c.laenge, "day", "days") + '</p></div></div>' +
      '<section class="karte"><h2>Every day</h2><p class="schritt">' + e(c.schritt || c.titel) + '</p>' + (c.warum ? '<p>' + e(c.warum) + '</p>' : "") + '</section>' +
      '<form data-form="beitreten" data-id="' + e(code) + '"><button class="knopf knopf--breit">Start this challenge</button></form><a class="knopf knopf--leise knopf--breit" href="#/">Not now</a>' };
  };

  // ---- Eigene Challenge anlegen oder bearbeiten ----
  function challengeFormular(c, neu) {
    return '<form data-form="challenge"' + (neu ? "" : ' data-id="' + c.id + '"') + ' novalidate>' +
      '<label class="feldname" for="titel">What’s your challenge called?</label>' +
      '<input class="feld" id="titel" name="titel" maxlength="60" value="' + e(c.titel) + '" placeholder="30 Days of Sketching" aria-describedby="titel-fehler" autocomplete="off"><p class="fehler" id="titel-fehler" hidden></p>' +
      '<label class="feldname" for="schritt">Your small step for each day</label>' +
      '<input class="feld" id="schritt" name="schritt" maxlength="120" value="' + e(c.schritt) + '" aria-describedby="schritt-hilfe schritt-fehler" autocomplete="off">' +
      '<p class="klein" id="schritt-hilfe">Small enough that it works on a tired day.</p><p class="fehler" id="schritt-fehler" hidden></p>' +
      dauerWahl(c.laenge, neu ? 1 : DC.gemacht(c.id) + (DC.fertig(c) ? 0 : 1)) +
      (c.mit === "group" ? "" : mitWahl(c.mit)) +
      '<fieldset><legend class="feldname">Symbol</legend><div class="symbolwahl">' + DC.auswahlSymbole.map(function (s) {
        var namen = { blatt: "Leaf", figma: "Figma", code: "Code", buch: "Book", stift: "Pencil", berg: "Mountain", tropfen: "Drop", mond: "Moon", kamera: "Camera", musik: "Music", herz: "Heart", sprechen: "Speech bubble" };
        return '<label class="symbolknopf"><input type="radio" name="symbol" value="' + s + '" aria-label="' + namen[s] + '"' + (s === c.symbol ? " checked" : "") + '><span>' + S(s, 22) + '</span></label>';
      }).join("") + '</div></fieldset>' +
      '<label class="feldname" for="warum">Why does it matter to you? <span class="klein">(optional)</span></label>' +
      '<textarea class="feld" id="warum" name="warum" rows="3" maxlength="200">' + e(c.warum) + '</textarea>' +
      '<button class="knopf knopf--breit">' + (neu ? "Start my challenge" : "Save changes") + '</button></form>';
  }
  A.new = function (titel) {
    return { titel: "New challenge", html: kopf("Your own challenge", "#/discover") +
      challengeFormular({ titel: (titel || "").slice(0, 60), schritt: "", laenge: 14, mit: "me", symbol: "blatt", warum: "" }, true) };
  };
  A.edit = function (id) {
    var c = DC.challenge(id);
    return c ? { titel: "Edit challenge", html: kopf("Edit challenge", "#/challenge/" + id) + challengeFormular(c, false) } : null;
  };

  // ---- Fortschritt ----
  function gefuehlsbalken(liste) {
    var zahlen = DC.gefuehle.map(function (g) { return liste.filter(function (x) { return x.gefuehl === g.id; }).length; });
    var max = Math.max.apply(null, zahlen);
    if (!max) return '<p>Pick a feeling when you check in and you’ll see it here.</p>';
    return '<ul class="balken">' + DC.gefuehle.map(function (g, i) {
      return '<li>' + S(g.symbol, 18) + '<span>' + g.name + '</span><span class="balken__bahn" aria-hidden="true"><i style="width:' + zahlen[i] / max * 100 + '%"></i></span><span class="balken__zahl">' + zahlen[i] + '</span></li>';
    }).join("") + '</ul>';
  }
  // monat = "2026-10", tag = ausgewählter Tag
  DC.kalender = { monat: "", tag: "" };
  A.progress = function () {
    var heute = DC.tag(), k = DC.kalender;
    if (!k.monat) { k.monat = heute.slice(0, 7); k.tag = heute; }
    var alle = DC.eintraege(), jeTag = {};
    alle.forEach(function (x) { (jeTag[x.datum] = jeTag[x.datum] || []).push(x); });
    if (!alle.length) return { titel: "Progress", tab: "progress", html: '<h1>Your progress</h1>' + leer("Nothing to look back on yet", "After your first check-in you’ll find your days, feelings and notes here.", '<a class="knopf knopf--breit" href="#/">Go to today</a>') };

    var erster = DC.alsDatum(k.monat + "-01"), tage = new Date(erster.getFullYear(), erster.getMonth() + 1, 0).getDate();
    var vorlauf = (erster.getDay() + 6) % 7, zellen = "";
    var imMonat = 0;
    for (var v = 0; v < vorlauf; v++) zellen += '<span></span>';
    for (var t = 1; t <= tage; t++) {
      var d = k.monat + "-" + String(t).padStart(2, "0"), anzahl = (jeTag[d] || []).length;
      if (anzahl) imMonat++;
      zellen += '<button data-tun="kalendertag" data-id="' + d + '" class="' + (anzahl ? "war-da" : "") + (d === heute ? " heute" : "") + '" aria-pressed="' + (d === k.tag) + '"' + (d > heute ? " disabled" : "") +
        ' aria-label="' + DC.alsDatum(d).toLocaleDateString("en-US", { month: "long", day: "numeric" }) + ", " + mehrzahl(anzahl, "check-in", "check-ins") + '">' + t + '</button>';
    }
    var aeltester = alle[alle.length - 1].datum.slice(0, 7), grenze = DC.tag(-29);
    var gewaehlt = k.tag.slice(0, 7) === k.monat ? jeTag[k.tag] || [] : null;
    return { titel: "Progress", tab: "progress", html: '<h1>Your progress</h1>' +
      '<div class="zahlen"><div class="karte"><strong>' + Object.keys(jeTag).length + '</strong><span>days you showed up</span></div>' +
      '<div class="karte"><strong>' + alle.length + '</strong><span>small steps in total</span></div></div>' +
      '<section class="karte"><div class="zeile"><button class="rund rund--leise" data-tun="monat" data-id="-1" aria-label="Previous month"' + (k.monat <= aeltester ? " disabled" : "") + '>' + S("zurueck", 20) + '</button>' +
      '<h2>' + erster.toLocaleDateString("en-US", { month: "long", year: "numeric" }) + '</h2>' +
      '<button class="rund rund--leise" data-tun="monat" data-id="1" aria-label="Next month"' + (k.monat >= heute.slice(0, 7) ? " disabled" : "") + '>' + S("weiter", 20) + '</button></div>' +
      '<div class="wochentage" aria-hidden="true"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div><div class="monat">' + zellen + '</div>' +
      '<p class="klein">You were here on ' + mehrzahl(imMonat, "day", "days") + ' this month.</p></section>' +
      (gewaehlt ? '<h2>' + datumLang(k.tag) + '</h2>' + (gewaehlt.length ? '<ul class="liste">' + gewaehlt.map(function (x) { return eintragKarte(x, true); }).join("") + '</ul>'
        : '<p class="hinweis">' + (k.tag === heute ? "Nothing yet today. There is still time, or there is tomorrow." : "A day off.") + '</p>') : "") +
      '<section class="karte"><h2>How it felt</h2><p class="klein">Last 30 days</p>' + gefuehlsbalken(alle.filter(function (x) { return x.datum >= grenze; })) + '</section>' +
      '<a class="karte reihe" href="#/journal">' + S("buch") + '<span class="reihe__text"><strong>Journal</strong><span class="klein">All your reflections in one place</span></span>' + S("weiter", 20) + '</a>' };
  };

  // ---- Tagebuch ----
  DC.tagebuch = function (cid, gef, nurNotizen) {
    var liste = DC.eintraege(cid).filter(function (x) { return (!gef || x.gefuehl === gef) && (!nurNotizen || x.notiz); });
    return liste.length ? '<ul class="liste">' + liste.map(function (x) { return eintragKarte(x, !cid); }).join("") + '</ul>'
      : '<p class="hinweis">No entries match this.</p>';
  };
  A.journal = function (cid) {
    var c = cid && DC.challenge(cid);
    if (cid && !c) return null;
    return { titel: "Journal", tab: "progress", html: kopf("Journal", c ? "#/challenge/" + cid : "#/progress") + (c ? '<p class="hinweis">' + e(c.titel) + '</p>' : "") +
      '<form data-form="tagebuch" data-id="' + (c ? cid : "") + '"><fieldset><legend class="visually-hidden">Feeling</legend><div class="chips">' + chip("gefuehl", "", "All", true) + DC.gefuehle.map(function (g) { return chip("gefuehl", g.id, g.name); }).join("") + '</div></fieldset>' +
      '<label class="schalter"><input type="checkbox" name="notizen"><span>Only days with a note</span></label></form>' +
      '<div id="ergebnis">' + DC.tagebuch(cid, "", false) + '</div>' };
  };

  // ---- Profil ----
  A.profile = function () {
    var st = DC.stand, fertig = st.challenges.filter(DC.fertig);
    return { titel: "Profile", tab: "profile", html: '<h1>Profile</h1>' +
      '<section class="karte profil">' + bild(st.name, st.foto, "kopfbild--riesig") +
      '<div class="knoepfe"><label class="knopf knopf--klein knopf--leise">' + (st.foto ? "Change photo" : "Add photo") + '<input class="visually-hidden" type="file" accept="image/*" data-datei="foto"></label>' +
      (st.foto ? '<button class="knopf knopf--klein knopf--leise" data-tun="foto-weg">Remove photo</button>' : "") + '</div>' +
      '<form data-form="name"><label class="feldname" for="name">Your first name</label><div class="nebeneinander"><input class="feld" id="name" name="name" maxlength="30" value="' + e(st.name) + '" autocomplete="given-name"><button class="knopf knopf--leise">Save</button></div></form></section>' +
      '<h2>Finished challenges</h2>' + (fertig.length ? '<ul class="liste">' + fertig.map(function (c) {
        return '<li><a class="karte idee" href="#/finish/' + c.id + '"><span class="kachel">' + S(c.symbol, 22) + '</span><span class="reihe__text"><strong>' + e(c.titel) + '</strong><span class="klein">Finished · ' + datumKurz(DC.eintraege(c.id)[0].datum) + '</span></span>' + S("weiter", 20) + '</a></li>';
      }).join("") + '</ul>' : '<p class="hinweis">None yet. They will collect here, without a trophy cabinet.</p>') +
      '<section class="karte"><h2>Your data</h2><p>Everything is stored on this device only. A backup lets you move it to another one.</p><div class="knoepfe">' +
      '<button class="knopf knopf--leise" data-tun="sichern">Save backup</button><label class="knopf knopf--leise">Load backup<input class="visually-hidden" type="file" accept="application/json,.json" data-datei="sicherung"></label></div>' +
      '<button class="knopf knopf--leise knopf--breit" data-tun="alles-loeschen">' + (st.beispiel ? "Clear sample data and start fresh" : "Delete everything") + '</button></section>' +
      '<section class="karte"><h2>About this app</h2><p>Daily Challenges is a design concept by Yasmina Yürük. Challenges, notes and progress work. Friends and groups are shown with sample people.</p><a class="textlink" href="../projekt-daily-challenges.html">Read the case study</a></section>' };
  };
})();
