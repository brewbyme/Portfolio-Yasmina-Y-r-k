// Mehrsprachigkeit: Deutsch (Originaltext im HTML), Englisch, Polnisch, Spanisch.
// Ohne eigene Wahl richtet sich die Sprache nach dem Browser, sonst Deutsch.
// Die Wahl wird in localStorage gespeichert. Übersetzungen liegen als
// Skripte in js/i18n/ (keine JSON-Dateien, damit die Seite auch direkt per
// file:// funktioniert). Markierte Elemente:
//   data-i18n="schluessel"            ersetzt den Text
//   data-i18n-html="schluessel"       ersetzt den Inhalt inkl. Auszeichnung
//   data-i18n-attr="attr:schluessel"  ersetzt Attribute (mehrere mit Komma)
// Fehlt ein Schlüssel, bleibt der deutsche Originaltext stehen.
// Das Skript steht im <head>, damit die Seite nicht kurz auf Deutsch aufblitzt.
(function () {
  const SCHLUESSEL = "sprache";
  const SPRACHEN = ["de", "en", "pl", "es"];
  const STANDARD = "de";
  const wurzel = document.documentElement;
  const originale = new WeakMap();
  window.UEBERSETZUNGEN = window.UEBERSETZUNGEN || {};

  // Übersetzungsdateien relativ zu diesem Skript finden
  // Die Versionsnummer (?v=…) aus dem eigenen Skript-Link wird übernommen,
  // damit Browser nach einem Update keine veralteten Übersetzungen nutzen
  const eigenesSkript = document.currentScript;
  const treffer = eigenesSkript ? eigenesSkript.src.match(/^(.*)sprache\.js(\?[^#]*)?/) : null;
  const basis = treffer ? treffer[1] : "js/";
  const version = treffer && treffer[2] ? treffer[2] : "";

  function gespeichert() {
    try {
      const wert = localStorage.getItem(SCHLUESSEL);
      return SPRACHEN.includes(wert) ? wert : null;
    } catch (e) {
      return null;
    }
  }

  function speichern(wert) {
    try {
      localStorage.setItem(SCHLUESSEL, wert);
    } catch (e) {
      /* Wahl gilt dann nur für diese Seite */
    }
  }

  function ausBrowser() {
    const liste = navigator.languages || [navigator.language || ""];
    for (const eintrag of liste) {
      const kurz = String(eintrag).slice(0, 2).toLowerCase();
      if (SPRACHEN.includes(kurz)) return kurz;
    }
    return STANDARD;
  }

  function woerterbuchLaden(sprache) {
    if (sprache === STANDARD || window.UEBERSETZUNGEN[sprache]) return Promise.resolve();
    return new Promise((fertig) => {
      const skript = document.createElement("script");
      skript.src = basis + "i18n/" + sprache + ".js" + version;
      skript.onload = fertig;
      skript.onerror = fertig; // dann bleibt der deutsche Text stehen
      document.head.appendChild(skript);
    });
  }

  // Deutschen Originalzustand beim ersten Zugriff merken, damit der
  // Wechsel zurück ohne Neuladen funktioniert
  function original(el) {
    let o = originale.get(el);
    if (!o) {
      o = { text: el.textContent, html: el.innerHTML, attr: {} };
      originale.set(el, o);
    }
    return o;
  }

  function woerterbuch(sprache) {
    return sprache === STANDARD ? null : window.UEBERSETZUNGEN[sprache] || null;
  }

  function nachschlagen(wb, schluessel) {
    return wb && Object.prototype.hasOwnProperty.call(wb, schluessel) ? wb[schluessel] : null;
  }

  function anwenden(sprache) {
    const wb = woerterbuch(sprache);
    const wirksam = wb ? sprache : STANDARD;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const o = original(el);
      el.textContent = nachschlagen(wb, el.dataset.i18n) ?? o.text;
    });

    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const o = original(el);
      el.innerHTML = nachschlagen(wb, el.dataset.i18nHtml) ?? o.html;
    });

    document.querySelectorAll("[data-i18n-attr]").forEach((el) => {
      const o = original(el);
      el.dataset.i18nAttr.split(",").forEach((paar) => {
        const [attr, schluessel] = paar.split(":").map((teil) => teil.trim());
        if (!attr || !schluessel) return;
        if (!(attr in o.attr)) o.attr[attr] = el.getAttribute(attr);
        const wert = nachschlagen(wb, schluessel) ?? o.attr[attr];
        if (wert === null) el.removeAttribute(attr);
        else el.setAttribute(attr, wert);
      });
    });

    wurzel.lang = wirksam;
    document.querySelectorAll(".sprachwahl select").forEach((auswahl) => {
      auswahl.value = wirksam;
    });
    document.dispatchEvent(new CustomEvent("sprachwechsel", { detail: { sprache: wirksam } }));
  }

  let aktuell = gespeichert() || ausBrowser();

  function wechseln(neu) {
    if (!SPRACHEN.includes(neu)) return;
    aktuell = neu;
    speichern(neu);
    woerterbuchLaden(neu).then(() => {
      if (aktuell === neu) anwenden(neu);
    });
  }

  // Für andere Skripte (z. B. Meldungen, die per JavaScript entstehen)
  window.sprache = {
    get aktuell() {
      return wurzel.lang || STANDARD;
    },
    t(schluessel, ersatz) {
      return nachschlagen(woerterbuch(window.sprache.aktuell), schluessel) ?? ersatz;
    },
    wechseln,
  };

  // Bis die Übersetzung steht, bleibt die Seite unsichtbar (mit Notbremse)
  if (aktuell !== STANDARD) wurzel.classList.add("sprache-laedt");
  const notbremse = setTimeout(() => wurzel.classList.remove("sprache-laedt"), 2000);
  const geladen = woerterbuchLaden(aktuell);

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".sprachwahl").forEach((wahl) => {
      wahl.hidden = false; // ohne JavaScript bleibt die Auswahl verborgen
      const auswahl = wahl.querySelector("select");
      auswahl.value = aktuell;
      auswahl.addEventListener("change", () => wechseln(auswahl.value));
    });

    geladen.then(() => {
      anwenden(aktuell);
      clearTimeout(notbremse);
      wurzel.classList.remove("sprache-laedt");
    });
  });
})();
