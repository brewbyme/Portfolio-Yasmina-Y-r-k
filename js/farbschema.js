// Helles/dunkles Farbschema.
// Ohne eigene Wahl folgt die Seite der Systemeinstellung (prefers-color-scheme).
// Die Wahl über den Umschalter wird in localStorage gespeichert und als
// data-theme am <html>-Element gesetzt. Das Skript steht im <head>, damit
// die Seite nicht kurz im falschen Schema aufblitzt.
(function () {
  const SCHLUESSEL = "farbschema";
  const wurzel = document.documentElement;
  const systemDunkel = window.matchMedia("(prefers-color-scheme: dark)");

  function gespeichert() {
    try {
      const wert = localStorage.getItem(SCHLUESSEL);
      return wert === "dark" || wert === "light" ? wert : null;
    } catch (e) {
      return null; // z. B. localStorage im privaten Modus gesperrt
    }
  }

  function speichern(wert) {
    try {
      localStorage.setItem(SCHLUESSEL, wert);
    } catch (e) {
      /* Wahl gilt dann nur für diese Seite */
    }
  }

  const wahl = gespeichert();
  if (wahl) wurzel.dataset.theme = wahl;

  const istDunkel = () => (wurzel.dataset.theme || (systemDunkel.matches ? "dark" : "light")) === "dark";

  function knopfAktualisieren(knopf) {
    knopf.setAttribute("aria-pressed", String(istDunkel()));
  }

  document.addEventListener("DOMContentLoaded", () => {
    const knoepfe = document.querySelectorAll(".farbschema-schalter");
    knoepfe.forEach((knopf) => {
      knopf.hidden = false; // ohne JavaScript bleibt der Knopf verborgen
      knopfAktualisieren(knopf);
      knopf.addEventListener("click", () => {
        const neu = istDunkel() ? "light" : "dark";
        wurzel.dataset.theme = neu;
        speichern(neu);
        knoepfe.forEach(knopfAktualisieren);
      });
    });

    // Systemwechsel übernehmen, solange keine eigene Wahl gespeichert ist
    systemDunkel.addEventListener("change", () => {
      if (!gespeichert()) knoepfe.forEach(knopfAktualisieren);
    });
  });
})();
