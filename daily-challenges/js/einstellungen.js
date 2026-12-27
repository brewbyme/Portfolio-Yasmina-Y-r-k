// Einstellungen: ein Register mit Unterseiten. Adresse #/settings und #/settings/look, /day, /data …
(function () {
  var S = DC.symbol, t = DC.t, e = DC.sicher, B = DC.bausteine;

  function wahl(name, titel, werte) {
    var jetzt = DC.einst()[name];
    return '<fieldset><legend class="feldname">' + titel + '</legend><div class="chips">' + werte.map(function (w) {
      return B.chip(name, w[0], w[1], w[0] === jetzt);
    }).join("") + '</div></fieldset>';
  }
  function schalter(name, titel, text) {
    return '<label class="schalter schalter--zeile"><span><strong>' + titel + '</strong><span class="klein" id="hilfe-' + name + '">' + text + '</span></span>' +
      '<input type="checkbox" role="switch" name="' + name + '" aria-label="' + titel + '" aria-describedby="hilfe-' + name + '"' + (DC.einst()[name] ? " checked" : "") + '></label>';
  }
  function einstellung(inhalt) { return '<form class="karte" data-form="einstellung">' + inhalt + '</form>'; }
  function absatz(titel, text) { return '<section class="karte"><h2>' + titel + '</h2><p>' + text + '</p></section>'; }
  function farbname() { return { salbei: t("Sage"), nacht: t("Night"), auto: t("Automatic") }[DC.einst().farbe]; }
  function endeName(h) { return h ? t("{n} am", { n: h }) : t("Midnight"); }
  function sicherungText() {
    return DC.stand.gesichert ? t("Last backup: {t}", { t: B.datumKurz(DC.stand.gesichert) }) : t("No backup yet");
  }
  DC.istInstalliert = function () {
    return navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  };

  var seiten = {
    look: function () {
      return '<form class="karte" data-form="sprache"><fieldset><legend class="feldname">' + t("Language") + '</legend><div class="chips">' +
        B.chip("sprache", "de", "Deutsch", DC.sprache === "de") + B.chip("sprache", "en", "English", DC.sprache === "en") + '</div></fieldset>' +
        '<p class="klein">' + t("Your own titles and notes stay as you wrote them.") + '</p></form>' +
        einstellung(wahl("farbe", t("Colours"), [["salbei", t("Sage")], ["nacht", t("Night")], ["auto", t("Automatic")]]) +
          '<p class="klein">' + t("Automatic follows the light or dark mode of your device.") + '</p>' +
          wahl("schrift", t("Text size"), [["normal", t("Normal")], ["gross", t("Large")], ["sehrgross", t("Very large")]])) +
        einstellung(schalter("deckend", t("Solid cards"), t("Less glass, calmer to read.")) +
          schalter("namen", t("Names in the tab bar"), t("Shows a word under each icon.")));
    },
    day: function () {
      return einstellung(wahl("tagesende", t("When does your day end?"), [0, 2, 4].map(function (h) { return [h, endeName(h)]; })) +
          '<p class="klein">' + t("If you stay up late, a check-in at 1 am still counts for the evening before.") + '</p>' +
          wahl("woche", t("Your week starts on"), [["mo", t("Monday")], ["so", t("Sunday")]])) +
        einstellung(schalter("satz", t("Daily intention"), t("A short sentence at the top of the Today page.")) +
          schalter("gruppen", t("Open groups"), t("Shown in Discover, with sample people."))) +
        '<form class="karte" data-form="erinnerung"><h2>' + t("One reminder for everything") + '</h2><p>' + t("Adds a daily event to your calendar, for all your challenges together. To stop it, delete the event there.") + '</p>' +
        B.zeitfeld() + '</form>';
    },
    data: function () {
      var st = DC.stand;
      return '<section class="karte"><h2>' + t("Backup") + '</h2><p>' + t("Everything is stored on this device only. A backup lets you move it to another one.") + '</p>' +
        '<p class="klein">' + sicherungText() + ' · ' + B.mehrzahl(st.challenges.length, "challenge", "challenges") + ' · ' + B.mehrzahl(st.eintraege.length, "check-in", "check-ins") + '</p>' +
        '<div class="knoepfe"><button class="knopf" data-tun="sichern">' + t("Save backup") + '</button><label class="knopf knopf--leise">' + t("Load backup") + '<input class="visually-hidden" type="file" accept="application/json,.json" data-datei="sicherung"></label></div></section>' +
        '<section class="karte"><h2>' + t("Journal as text") + '</h2><p>' + t("All your days and notes in one file you can read, print or keep.") + '</p><button class="knopf knopf--leise knopf--breit" data-tun="tagebuch-text"' + (st.eintraege.length ? "" : " disabled") + '>' + t("Save as text") + '</button></section>' +
        '<section class="karte"><h2>' + (st.beispiel ? t("Sample data") : t("Delete")) + '</h2><p>' + (st.beispiel ? t("These are Clara’s sample days. Clear them to use the app for yourself.") : t("Removes all challenges, notes and settings from this device.")) + '</p>' +
        '<button class="knopf knopf--leise knopf--breit" data-tun="alles-loeschen">' + (st.beispiel ? t("Clear sample data and start fresh") : t("Delete everything")) + '</button></section>';
    },
    install: function () {
      if (DC.istInstalliert()) return absatz(t("Already installed"), t("You are using the app from your home screen. It also works without internet."));
      return (DC.installierbar ? '<section class="karte"><h2>' + t("On this device") + '</h2><p>' + t("The app gets its own icon and opens without the browser around it.") + '</p><button class="knopf knopf--breit" data-tun="installieren">' + t("Install app") + '</button></section>' : "") +
        absatz(t("iPhone and iPad"), t("Open this page in Safari, tap Share and then “Add to Home Screen”.")) +
        absatz(t("Android"), t("Open the menu in Chrome and tap “Install app” or “Add to home screen”.")) +
        absatz(t("Install first, then start"), t("On an iPhone the installed app has its own storage. If you already have days in the browser, save a backup and load it in the installed app."));
    },
    help: function () {
      return [
        [t("I missed a day. What now?"), t("Nothing. Only days you did count, and the next day simply waits for you.")],
        [t("I did it but forgot to check in."), t("Pick the day when you check in, or tap a free day in the calendar under Progress.")],
        [t("What is the step for tired days?"), t("A tiny version of your step, one page instead of ten. It counts as a full day. You can change it when you edit a challenge.")],
        [t("Can the app remind me?"), t("Yes, through your calendar. The app has no server, so it can’t send notifications itself.")],
        [t("Can I pause a challenge?"), t("Yes, open the challenge and tap Pause. Everything stays as it is until you come back.")],
        [t("How do I move to a new phone?"), t("Save a backup under Settings, Your data. Send yourself the file and load it on the new phone.")],
        [t("Can my friends see my days?"), t("No. An invitation only shares the challenge. Friends and groups in the app are sample people.")]
      ].map(function (f) {
        return '<details class="karte frage-antwort"><summary>' + f[0] + S("weiter", 20) + '</summary><p>' + f[1] + '</p></details>';
      }).join("");
    },
    privacy: function () {
      return absatz(t("What you write stays here"), t("Challenges, notes, feelings and your photo are stored in this browser only. There is no account, no advertising and no tracking.")) +
        absatz(t("What happens when the app loads"), t("The app comes from GitHub Pages and its fonts from Google. As with any website, both see your IP address.")) +
        absatz(t("What an invitation contains"), t("Your first name, the title, the daily steps and the number of days. Your reason, your notes and your feelings are not in it.")) +
        absatz(t("What you should know"), t("If you clear your browser data, your days are gone too. A backup file is not encrypted, so keep it somewhere private."));
    },
    about: function () {
      return absatz("Daily Challenges", t("Daily Challenges is a design concept by Yasmina Yürük. Challenges, notes and progress work. Friends and groups are shown with sample people.")) +
        '<ul class="karte register"><li><a href="../projekt-daily-challenges.html"><span class="reihe__text"><strong>' + t("Read the case study") + '</strong></span>' + S("weiter", 20) + '</a></li>' +
        '<li><a href="../impressum.html"><span class="reihe__text"><strong>' + t("Contact and legal notice") + '</strong></span>' + S("weiter", 20) + '</a></li></ul>' +
        '<p class="klein">' + t("Version {n}", { n: DC.version }) + '</p>';
    }
  };

  function register() {
    var gruppen = [
      [["look", "farben", (DC.sprache === "de" ? "Deutsch" : "English") + " · " + farbname()],
        ["day", "uhr", t("Day ends at: {t}", { t: endeName(DC.einst().tagesende) })],
        ["data", "daten", sicherungText()]],
      [["install", "handy", DC.istInstalliert() ? t("Already installed") : t("Put it on your home screen")],
        ["help", "hilfe", t("Missed days, reminders, new phone")],
        ["privacy", "schloss", t("What is stored and where")],
        ["about", "info", t("Version {n}", { n: DC.version })]]
    ];
    return gruppen.map(function (g) {
      return '<ul class="karte register">' + g.map(function (z) {
        return '<li><a href="#/settings/' + z[0] + '"><span class="kachel">' + S(z[1], 22) + '</span><span class="reihe__text"><strong>' + titel(z[0]) + '</strong><span class="klein">' + z[2] + '</span></span>' + S("weiter", 20) + '</a></li>';
      }).join("") + '</ul>';
    }).join("");
  }
  function titel(id) {
    return { look: t("Language and look"), day: t("My day"), data: t("Your data"), install: t("Install app"), help: t("Help"), privacy: t("Privacy"), about: t("About this app") }[id];
  }

  DC.ansichten.settings = function (id) {
    if (id && !Object.prototype.hasOwnProperty.call(seiten, id)) return null;
    return id ? { titel: titel(id), tab: "profile", html: B.kopf(titel(id), "#/settings") + seiten[id]() }
      : { titel: t("Settings"), tab: "profile", html: B.kopf(t("Settings"), "#/profile") + register() };
  };

  // Tagebuch als lesbarer Text, je Challenge vom ersten bis zum letzten Tag.
  DC.tagebuchText = function () {
    return DC.stand.challenges.map(function (c) {
      return [c.titel, c.schritt, ""].concat(DC.eintraege(c.id).reverse().map(function (x, i) {
        var g = DC.gefuehle.find(function (y) { return y.id === x.gefuehl; });
        return t("Day") + " " + (i + 1) + " · " + DC.alsDatum(x.datum).toLocaleDateString(DC.gebiet, { day: "numeric", month: "long", year: "numeric" }) + (g ? " · " + t(g.name) : "") + (x.notiz ? "\n" + x.notiz : "") + "\n";
      })).join("\n");
    }).join("\n----------------------------------------\n\n");
  };
})();
