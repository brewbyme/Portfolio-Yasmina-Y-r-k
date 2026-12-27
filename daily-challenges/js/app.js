// Steuerung: Adresse (#/…) → Ansicht, dazu alle Klicks und Formulare.
(function () {
  var seite = document.getElementById("seite");
  var leiste = document.getElementById("leiste");
  var meldung = document.getElementById("meldung");
  var frage = document.getElementById("frage");
  var S = DC.symbol;
  var ohneProfil = ["welcome", "join"];
  var gezeigterTag = DC.tag();

  // ---- Seiten ----
  function weg() {
    var teile = location.hash.replace(/^#\/?/, "").split("/");
    return { name: teile[0] || "home", id: dekodiere(teile[1]), art: teile[2] };
  }
  function dekodiere(text) {
    try { return decodeURIComponent(text || ""); } catch (f) { return ""; }
  }
  function gehe(ziel, ersetzen) {
    if (location.hash === ziel) return zeige();
    if (ersetzen) location.replace(ziel); else location.hash = ziel;
  }

  // bleiben: Ansicht auffrischen, ohne nach oben zu springen
  function zeige(bleiben) {
    var w = weg();
    if (!DC.stand && ohneProfil.indexOf(w.name) < 0) return gehe("#/welcome", true);
    if (DC.stand && w.name === "welcome") return gehe("#/", true);
    var bauen = Object.prototype.hasOwnProperty.call(DC.ansichten, w.name) && DC.ansichten[w.name];
    var ansicht = bauen && bauen(w.id, w.art);
    if (!ansicht) return gehe("#/", true);
    if (ansicht.umleiten) return gehe(ansicht.umleiten, true);

    var merke = bleiben && document.activeElement && document.activeElement.dataset;
    seite.innerHTML = '<div class="inhalt' + (bleiben ? "" : " inhalt--neu") + '">' + ansicht.html + '</div>';
    seite.classList.toggle("seite--ohne-leiste", !ansicht.tab);
    document.title = ansicht.titel + " · Daily Challenges";
    zeigeLeiste(ansicht.tab);
    gezeigterTag = DC.tag();
    if (!bleiben) {
      seite.scrollTop = 0;
      if (gestartet) seite.focus({ preventScroll: true });
    } else if (merke && merke.tun) {
      var wieder = Array.prototype.find.call(seite.querySelectorAll("[data-tun]"), function (k) {
        return k.dataset.tun === merke.tun && k.dataset.id === merke.id && k.dataset.wer === merke.wer;
      });
      (wieder && !wieder.disabled ? wieder : seite).focus({ preventScroll: true });
    }
    gestartet = true;
  }
  var gestartet = false;

  function zeigeLeiste(tab) {
    leiste.hidden = !tab;
    if (!tab) return;
    leiste.innerHTML = [["home", "#/", "haus", "Today"], ["discover", "#/discover", "suche", "Discover"], ["progress", "#/progress", "balken", "Progress"], ["profile", "#/profile", "person", "Profile"]]
      .map(function (p) {
        return '<a href="' + p[1] + '" aria-label="' + p[3] + '" title="' + p[3] + '"' + (p[0] === tab ? ' aria-current="page"' : "") + '>' + S(p[2]) + '</a>';
      }).join("");
  }

  // ---- Meldung und Rückfrage ----
  var meldungZeit;
  function melde(text, zurueck) {
    clearTimeout(meldungZeit);
    meldung.innerHTML = '<div class="meldung__karte"><span>' + DC.sicher(text) + '</span></div>';
    if (zurueck) {
      var knopf = document.createElement("button");
      knopf.textContent = "Undo";
      knopf.addEventListener("click", function () { zurueck(); meldung.textContent = ""; });
      meldung.firstChild.appendChild(knopf);
    }
    meldungZeit = setTimeout(function () { meldung.textContent = ""; }, zurueck ? 10000 : 4500);
  }
  function frageNach(titel, text, ja, dann) {
    document.getElementById("frage-titel").textContent = titel;
    document.getElementById("frage-text").textContent = text;
    document.getElementById("frage-ja").textContent = ja;
    frage.returnValue = "nein";
    frage.onclose = function () { if (frage.returnValue === "ja") dann(); };
    frage.showModal();
  }
  function sichere() {
    if (DC.speichere()) return true;
    melde("This couldn’t be saved. Your browser’s storage is full or blocked.");
    return false;
  }
  // Ändert die Daten und bietet an, es rückgängig zu machen.
  function mitRueckweg(text, aendern, ziel) {
    var vorher = JSON.stringify(DC.stand);
    aendern();
    sichere();
    gehe(ziel);
    melde(text, function () {
      DC.ausSicherung(vorher);
      sichere();
      zeige(true);
    });
  }
  function ladeHerunter(name, inhalt, art) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([inhalt], { type: art }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  // ---- Klicks ----
  var tun = {
    beispiel: function () { DC.stand = DC.beispiel(); sichere(); gehe("#/"); },
    satz: function (id) {
      var s = DC.saetze[id];
      DC.stand.satz = { datum: DC.tag(), text: s.text, von: s.von || "" };
      sichere(); gehe("#/");
    },
    pausieren: function (id) {
      mitRueckweg("Paused. It waits for you on the Today page.", function () { DC.challenge(id).pausiert = true; }, "#/");
    },
    fortsetzen: function (id) {
      DC.challenge(id).pausiert = false;
      sichere(); zeige(true);
      melde("Welcome back. Day " + (DC.gemacht(id) + 1) + " is next.");
    },
    "challenge-loeschen": function (id) {
      var c = DC.challenge(id);
      frageNach("Delete this challenge?", "“" + c.titel + "” and all its notes will be removed.", "Delete", function () {
        mitRueckweg("Challenge deleted.", function () {
          DC.stand.challenges = DC.stand.challenges.filter(function (x) { return x.id !== id; });
          DC.stand.eintraege = DC.stand.eintraege.filter(function (x) { return x.cid !== id; });
        }, "#/");
      });
    },
    "eintrag-loeschen": function (id) {
      var x = DC.eintrag(id);
      mitRueckweg("Day removed.", function () {
        DC.stand.eintraege = DC.stand.eintraege.filter(function (y) { return y.id !== id; });
      }, "#/challenge/" + x.cid);
    },
    nochmal: function (id) {
      var c = Object.assign({}, DC.challenge(id), { id: "", erstellt: DC.tag(), pausiert: false });
      starte(c);
    },
    zuspruch: function (id, knopf) {
      var z = [id, knopf.dataset.wer, DC.tag()].join("|"), i = DC.stand.zuspruch.indexOf(z);
      if (i > -1) DC.stand.zuspruch.splice(i, 1); else DC.stand.zuspruch.push(z);
      sichere(); zeige(true);
    },
    teilen: function (id) {
      var c = DC.challenge(id), link = DC.einladung(c);
      if (navigator.share) {
        navigator.share({ title: c.titel, text: "Do you want to do this with me?", url: link }).catch(function () { /* abgebrochen */ });
        return;
      }
      var feld = document.getElementById("link");
      feld.select();
      if (!navigator.clipboard) return melde("Copy the selected link.");
      navigator.clipboard.writeText(link).then(function () { melde("Link copied."); }, function () { melde("Copy the selected link."); });
    },
    kalendertag: function (id) { DC.kalender.tag = id; zeige(true); },
    monat: function (id) {
      var d = DC.alsDatum(DC.kalender.monat + "-01");
      d.setMonth(d.getMonth() + Number(id));
      DC.kalender.monat = DC.iso(d).slice(0, 7);
      zeige(true);
    },
    "foto-weg": function () { DC.stand.foto = ""; sichere(); zeige(true); },
    sichern: function () {
      ladeHerunter("daily-challenges-" + DC.tag() + ".json", JSON.stringify(DC.stand, null, 2), "application/json");
      melde("Backup saved to your downloads.");
    },
    "alles-loeschen": function () {
      var b = DC.stand.beispiel;
      frageNach(b ? "Start fresh?" : "Delete everything?", b ? "The sample data will be cleared, including anything you added." : "All challenges and notes on this device will be gone. This can’t be undone.", b ? "Start fresh" : "Delete all", function () {
        DC.loesche();
        DC.kalender = { monat: "", tag: "" };
        gehe("#/welcome");
      });
    }
  };
  seite.addEventListener("click", function (ev) {
    var knopf = ev.target.closest("[data-tun]");
    if (knopf && tun[knopf.dataset.tun]) tun[knopf.dataset.tun](knopf.dataset.id, knopf);
  });

  // ---- Formulare ----
  function fehler(feld, text) {
    var p = document.getElementById(feld.id + "-fehler");
    p.textContent = text;
    p.hidden = !text;
    if (text) feld.setAttribute("aria-invalid", "true"); else feld.removeAttribute("aria-invalid");
    return !text;
  }
  // Gibt die Dauer zurück oder null, wenn die eigene Zahl nicht passt.
  function dauer(form) {
    var wahl = form.elements.laenge.value, feld = form.elements.eigen;
    if (wahl !== "eigen") { fehler(feld, ""); return Number(wahl); }
    var z = Number(feld.value), min = Number(feld.min);
    var gut = Number.isInteger(z) && z >= min && z <= 365;
    fehler(feld, gut ? "" : "Enter a whole number from " + min + " to 365.");
    return gut ? z : null;
  }
  function starte(c) {
    var neu = DC.pruefeChallenge(c);
    if (!DC.stand) DC.neuerStand("");
    DC.stand.challenges.unshift(neu);
    if (!sichere()) return;
    DC.behalte();
    gehe("#/challenge/" + neu.id);
    melde("Your challenge is ready. Day 1 can be today.");
  }
  function ausIdee(id, laenge, mit) {
    var i = DC.idee(id);
    var gruppe = mit === "group" && i.gruppe;
    return { titel: DC.titelAus(i, laenge), symbol: i.symbol, schritt: i.schritt, warum: i.warum, idee: id, laenge: laenge, mit: mit,
      personen: gruppe ? gruppe.namen : [], anzahl: gruppe ? gruppe.anzahl + 1 : 0, erstellt: DC.tag() };
  }

  var formulare = {
    start: function (f) { DC.neuerStand(f.elements.name.value); sichere(); gehe("#/"); },
    name: function (f) { DC.stand.name = f.elements.name.value.trim(); if (sichere()) { zeige(true); melde("Name saved."); } },
    satz: function (f) {
      var feld = f.elements.satz, text = feld.value.trim();
      if (!fehler(feld, text ? "" : "Write a few words first, or pick one below.")) return feld.focus();
      DC.stand.satz = { datum: DC.tag(), text: text, von: "" };
      if (sichere()) gehe("#/");
    },
    eintrag: function (f) {
      var gef = f.elements.gefuehl.value, notiz = f.elements.notiz.value.trim();
      var x = f.dataset.eintrag && DC.eintrag(f.dataset.eintrag);
      if (x) {
        x.gefuehl = gef; x.notiz = notiz;
        if (sichere()) { gehe("#/challenge/" + x.cid); melde("Changes saved."); }
        return;
      }
      var datum = DC.tag(f.elements.wann ? Number(f.elements.wann.value) : 0);
      if (DC.eintragAm(f.dataset.id, datum)) return gehe("#/challenge/" + f.dataset.id);
      x = { id: DC.neueId(), cid: f.dataset.id, datum: datum, gefuehl: gef, notiz: notiz };
      DC.stand.eintraege.push(x);
      // Ersetzt die Check-in-Seite, damit „Zurück“ nicht wieder ins Formular führt.
      if (sichere()) gehe("#/saved/" + x.id, true);
    },
    idee: function (f) {
      var l = dauer(f);
      if (!l) return f.elements.eigen.focus();
      starte(ausIdee(f.dataset.id, l, f.elements.mit.value));
    },
    gruppe: function (f) { starte(ausIdee(f.dataset.id, DC.idee(f.dataset.id).laenge, "group")); },
    beitreten: function (f) { starte(DC.ausEinladung(f.dataset.id).challenge); },
    challenge: function (f) {
      var titel = f.elements.titel, schritt = f.elements.schritt;
      var a = fehler(titel, titel.value.trim() ? "" : "Give your challenge a name.");
      var b = fehler(schritt, schritt.value.trim() ? "" : "Describe one small step.");
      var l = dauer(f);
      if (!a) return titel.focus();
      if (!b) return schritt.focus();
      if (!l) return f.elements.eigen.focus();
      var werte = { titel: titel.value, schritt: schritt.value, laenge: l, symbol: f.elements.symbol.value, warum: f.elements.warum.value };
      if (f.elements.mit) werte.mit = f.elements.mit.value;
      if (!f.dataset.id) return starte(Object.assign(werte, { erstellt: DC.tag() }));
      var c = DC.challenge(f.dataset.id);
      Object.assign(c, DC.pruefeChallenge(Object.assign({}, c, werte)));
      if (sichere()) { gehe("#/challenge/" + c.id); melde("Changes saved."); }
    },
    erinnerung: function (f) {
      ladeHerunter("daily-challenge.ics", kalenderdatei(DC.challenge(f.dataset.id), f.elements.zeit.value), "text/calendar");
      melde("Open the file to add the reminder.");
    },
    suche: suche,
    tagebuch: function () {}
  };
  seite.addEventListener("submit", function (ev) {
    ev.preventDefault();
    formulare[ev.target.dataset.form](ev.target);
  });

  function kalenderdatei(c, zeit) {
    var jetzt = new Date(), z = zeit.split(":");
    var start = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate(), +z[0], +z[1]);
    if (start < jetzt || DC.eintragAm(c.id, DC.tag())) start.setDate(start.getDate() + 1);
    function sauber(t) { return t.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n"); }
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Daily Challenges//EN", "BEGIN:VEVENT", "UID:" + c.id + "@daily-challenges",
      "DTSTAMP:" + jetzt.toISOString().replace(/[-:]|\.\d{3}/g, ""),
      "DTSTART:" + DC.iso(start).replace(/-/g, "") + "T" + z[0] + z[1] + "00", "DURATION:PT15M",
      "RRULE:FREQ=DAILY;COUNT=" + (c.laenge - DC.gemacht(c.id)),
      "SUMMARY:" + sauber(c.titel), "DESCRIPTION:" + sauber(c.schritt),
      "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0M", "DESCRIPTION:" + sauber(c.titel), "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  }

  // ---- Suche, Filter und Dateien ----
  function suche(f) {
    document.getElementById("ergebnis").innerHTML = DC.suchergebnis(f.elements.suche.value, f.elements.bereich.value);
  }
  seite.addEventListener("input", function (ev) {
    var f = ev.target.form, art = f && f.dataset.form;
    if (art === "suche") suche(f);
    if (art === "tagebuch") document.getElementById("ergebnis").innerHTML = DC.tagebuch(f.dataset.id, f.elements.gefuehl.value, f.elements.notizen.checked);
    // Der Titel nennt die gewählte Dauer.
    if (art === "idee" && (ev.target.name === "laenge" || ev.target.name === "eigen")) {
      var l = f.elements.laenge.value === "eigen" ? Number(f.elements.eigen.value) : Number(f.elements.laenge.value);
      if (l >= 1 && l <= 365) seite.querySelector("h1").textContent = DC.titelAus(DC.idee(f.dataset.id), l);
    }
    if (ev.target.getAttribute("aria-invalid") && ev.target.value.trim()) fehler(ev.target, "");
  });
  seite.addEventListener("change", function (ev) {
    var art = ev.target.dataset.datei, datei = art && ev.target.files[0];
    if (!datei) return;
    if (art === "sicherung") {
      datei.text().then(function (t) {
        if (!DC.ausSicherung(t)) return melde("This file isn’t a Daily Challenges backup.");
        if (!sichere()) return;
        DC.kalender = { monat: "", tag: "" };
        gehe("#/"); melde("Backup loaded.");
      });
      return;
    }
    // Foto quadratisch zuschneiden und klein speichern.
    var bild = new Image();
    bild.onload = function () {
      var k = document.createElement("canvas"), s = Math.min(bild.width, bild.height);
      k.width = k.height = 256;
      k.getContext("2d").drawImage(bild, (bild.width - s) / 2, (bild.height - s) / 2, s, s, 0, 0, 256, 256);
      URL.revokeObjectURL(bild.src);
      DC.stand.foto = k.toDataURL("image/jpeg", 0.85);
      if (sichere()) zeige(true);
    };
    bild.onerror = function () { melde("This image couldn’t be opened. Try a JPG or PNG."); };
    bild.src = URL.createObjectURL(datei);
  });

  // ---- Start ----
  window.addEventListener("hashchange", function () { zeige(); });
  // Bleibt die App über Nacht offen, beginnt beim Zurückkehren der neue Tag (nicht mitten in einem Formular).
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && gezeigterTag !== DC.tag() && !leiste.hidden) zeige(true);
  });
  // Ein zweites Fenster hat etwas geändert.
  window.addEventListener("storage", function (ev) {
    if (ev.key !== "daily-challenges") return;
    DC.lade();
    if (!leiste.hidden) zeige(true);
  });
  DC.lade();
  zeige();

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js").catch(function () { /* läuft auch ohne Offline-Speicher */ });
  }
})();
