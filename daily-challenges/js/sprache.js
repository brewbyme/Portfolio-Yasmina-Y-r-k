// Sprache der App: Deutsch oder Englisch.
// Reihenfolge: eigene Wahl in der App, Wahl im Portfolio, Sprache des Browsers, sonst Englisch.
(function () {
  var SCHLUESSEL = "daily-challenges-sprache";

  function lies(schluessel) {
    try { return localStorage.getItem(schluessel); } catch (f) { return null; }
  }
  var wahl = lies(SCHLUESSEL) || lies("sprache") || (navigator.language || "").slice(0, 2).toLowerCase();
  function setze(sprache) {
    DC.sprache = sprache;
    DC.gebiet = sprache === "de" ? "de-DE" : "en-US";
    document.documentElement.lang = sprache;
  }
  setze(wahl === "de" ? "de" : "en");

  // t("Day {n} is done", { n: 5 })
  DC.t = function (text, werte) {
    var s = DC.sprache === "de" && Object.prototype.hasOwnProperty.call(DC.deutsch, text) ? DC.deutsch[text] : text;
    return werte ? s.replace(/\{(\w)\}/g, function (ganz, name) { return name in werte ? werte[name] : ganz; }) : s;
  };
  DC.bereichName = function (b) { return DC.sprache === "de" ? DC.bereicheDe[b] : b; };

  // Vorgegebene Texte in gespeicherten Daten mit umstellen. Selbst Geschriebenes bleibt, wie es ist.
  DC.uebersetzeChallenge = function (c) {
    if (!c.idee) return c;
    var neu = DC.idee(c.idee);
    ["en", "de"].forEach(function (s) {
      var alt = DC.idee(c.idee, s);
      if (c.titel === DC.titelAus(alt, c.laenge, s)) c.titel = DC.titelAus(neu, c.laenge);
      if (c.schritt === alt.schritt) c.schritt = neu.schritt;
      if (c.klein === alt.klein) c.klein = neu.klein;
      if (c.warum === alt.warum) c.warum = neu.warum;
    });
    return c;
  };
  DC.uebersetzeStand = function () {
    var stand = DC.stand;
    if (stand) {
      stand.challenges.forEach(DC.uebersetzeChallenge);
      if (stand.satz) DC.saetze.forEach(function (s, i) {
        if (stand.satz.text === s.text || stand.satz.text === DC.saetzeDe[i].text) stand.satz.text = DC.satzNr(i).text;
      });
      if (stand.beispiel) stand.eintraege.forEach(function (x) {
        Object.keys(DC.deutsch).some(function (k) {
          if (!x.notiz || (x.notiz !== k && x.notiz !== DC.deutsch[k])) return false;
          x.notiz = DC.t(k);
          return true;
        });
      });
    }
  };
  DC.stelleSpracheUm = function (sprache) {
    setze(sprache);
    DC.uebersetzeStand();
    if (DC.stand) DC.speichere();
    try { localStorage.setItem(SCHLUESSEL, sprache); } catch (f) { /* gilt dann nur bis zum Neuladen */ }
  };
})();
