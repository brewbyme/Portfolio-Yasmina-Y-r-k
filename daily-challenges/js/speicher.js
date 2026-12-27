// Daten: liegen nur auf diesem Gerät (localStorage). Es gibt keinen Server.
(function () {
  var SCHLUESSEL = "daily-challenges";
  var DATUM = /^\d{4}-\d{2}-\d{2}$/;

  // ---- Datum (immer Ortszeit, als "2026-10-12") ----
  function iso(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  DC.iso = iso;
  DC.alsDatum = function (text) {
    var t = text.split("-");
    return new Date(+t[0], t[1] - 1, +t[2], 12);
  };
  DC.tag = function (versatz) {
    var d = new Date();
    return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + (versatz || 0), 12));
  };
  DC.tageZwischen = function (a, b) {
    return Math.round((DC.alsDatum(b) - DC.alsDatum(a)) / 86400000);
  };

  // ---- Prüfen: gilt für gespeicherte Daten, Sicherungen und Einladungslinks ----
  function text(wert, max) {
    return typeof wert === "string" ? wert.slice(0, max).trim() : "";
  }
  function zahl(wert, min, max, sonst) {
    var z = Math.round(Number(wert));
    return z >= min && z <= max ? z : sonst;
  }
  function datum(wert) {
    return DATUM.test(wert) && iso(DC.alsDatum(wert)) === wert ? wert : DC.tag();
  }
  DC.neueId = function () {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  };

  function pruefeChallenge(c) {
    c = c || {};
    return {
      id: text(c.id, 40).replace(/[^\w-]/g, "") || DC.neueId(),
      titel: text(c.titel, 60) || "My challenge",
      symbol: DC.symbole[c.symbol] ? c.symbol : "blatt",
      schritt: text(c.schritt, 120),
      warum: text(c.warum, 200),
      idee: DC.idee(c.idee) ? c.idee : "",
      laenge: zahl(c.laenge, 1, 365, 30),
      mit: ["me", "friends", "group"].indexOf(c.mit) > -1 ? c.mit : "me",
      personen: (Array.isArray(c.personen) ? c.personen : []).slice(0, 20).map(function (p) { return text(p, 30); }).filter(Boolean),
      anzahl: zahl(c.anzahl, 0, 999, 0),
      erstellt: datum(c.erstellt),
      pausiert: c.pausiert === true
    };
  }
  DC.pruefeChallenge = pruefeChallenge;

  function pruefe(roh) {
    if (!roh || typeof roh !== "object" || !Array.isArray(roh.challenges) || !Array.isArray(roh.eintraege)) return null;
    var challenges = roh.challenges.map(pruefeChallenge);
    var bekannt = challenges.map(function (c) { return c.id; });
    var belegt = {};
    return {
      name: text(roh.name, 30),
      foto: /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(roh.foto) ? roh.foto : "",
      beispiel: roh.beispiel === true,
      seit: datum(roh.seit),
      satz: roh.satz && DATUM.test(roh.satz.datum) ? { datum: roh.satz.datum, text: text(roh.satz.text, 120), von: text(roh.satz.von, 60) } : null,
      zuspruch: (Array.isArray(roh.zuspruch) ? roh.zuspruch : []).slice(-300).map(function (z) { return text(z, 100); }),
      challenges: challenges,
      eintraege: roh.eintraege.map(function (e) {
        e = e || {};
        return {
          id: text(e.id, 40).replace(/[^\w-]/g, "") || DC.neueId(), cid: text(e.cid, 40), datum: datum(e.datum),
          gefuehl: DC.gefuehle.some(function (g) { return g.id === e.gefuehl; }) ? e.gefuehl : "", notiz: text(e.notiz, 500)
        };
      }).filter(function (e) {
        // Höchstens ein Eintrag pro Challenge und Tag.
        var platz = e.cid + e.datum;
        if (bekannt.indexOf(e.cid) < 0 || belegt[platz]) return false;
        return (belegt[platz] = true);
      })
    };
  }

  // ---- Laden und Speichern ----
  DC.stand = null;
  DC.lade = function () {
    try { DC.stand = pruefe(JSON.parse(localStorage.getItem(SCHLUESSEL))); } catch (f) { DC.stand = null; }
  };
  DC.speichere = function () {
    try {
      localStorage.setItem(SCHLUESSEL, JSON.stringify(DC.stand));
      return true;
    } catch (f) { return false; }
  };
  DC.loesche = function () {
    DC.stand = null;
    try { localStorage.removeItem(SCHLUESSEL); } catch (f) { /* Speicher gesperrt: nichts zu löschen */ }
  };
  DC.neuerStand = function (name) {
    DC.stand = { name: text(name, 30), foto: "", beispiel: false, seit: DC.tag(), satz: null, zuspruch: [], challenges: [], eintraege: [] };
  };
  // Bittet den Browser, die Daten nicht von sich aus zu löschen, wenn der Speicher knapp wird.
  DC.behalte = function () {
    if (DC.stand && !DC.stand.beispiel && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
  };
  DC.ausSicherung = function (json) {
    var neu = null;
    try { neu = pruefe(JSON.parse(json)); } catch (f) { /* keine gültige Datei */ }
    if (neu) DC.stand = neu;
    return !!neu;
  };

  // ---- Abfragen ----
  DC.challenge = function (id) {
    return DC.stand && DC.stand.challenges.find(function (c) { return c.id === id; });
  };
  DC.eintrag = function (id) {
    return DC.stand && DC.stand.eintraege.find(function (e) { return e.id === id; });
  };
  // Neueste zuerst.
  DC.eintraege = function (cid) {
    return DC.stand.eintraege
      .filter(function (e) { return !cid || e.cid === cid; })
      .sort(function (a, b) { return a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : 0; });
  };
  // Es zählen gemachte Tage, nicht Kalendertage. Ein verpasster Tag kostet deshalb nichts.
  DC.gemacht = function (cid) { return DC.eintraege(cid).length; };
  DC.fertig = function (c) { return DC.gemacht(c.id) >= c.laenge; };
  DC.eintragAm = function (cid, datum) {
    return DC.stand.eintraege.find(function (e) { return e.cid === cid && e.datum === datum; });
  };
  DC.tagNr = function (eintrag) {
    return DC.stand.eintraege.filter(function (e) { return e.cid === eintrag.cid && e.datum <= eintrag.datum; }).length;
  };
  DC.aktive = function () {
    return DC.stand.challenges.filter(function (c) { return !c.pausiert && !DC.fertig(c); });
  };

  DC.tagessatz = function () {
    var s = DC.stand.satz;
    if (s && s.datum === DC.tag() && s.text) return s;
    var n = Math.max(0, DC.tageZwischen(DC.stand.seit, DC.tag()));
    return DC.saetze[n % DC.saetze.length];
  };

  // ---- Einladung: Die Challenge steckt im Link, deshalb braucht sie keinen Server ----
  DC.einladung = function (c) {
    var daten = JSON.stringify({ t: c.titel, y: c.symbol, s: c.schritt, w: c.warum, l: c.laenge, i: c.idee, v: DC.stand.name });
    var bytes = new TextEncoder().encode(daten);
    var b64 = btoa(String.fromCharCode.apply(null, bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return location.href.split("#")[0] + "#/join/" + b64;
  };
  DC.ausEinladung = function (code) {
    try {
      var roh = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
      var d = JSON.parse(new TextDecoder().decode(Uint8Array.from(roh, function (z) { return z.charCodeAt(0); })));
      if (!text(d.t, 60)) return null;
      var c = pruefeChallenge({ titel: d.t, symbol: d.y, schritt: d.s, warum: d.w, laenge: d.l, idee: d.i, mit: "friends" });
      return { challenge: c, von: text(d.v, 30) };
    } catch (f) { return null; }
  };
})();
