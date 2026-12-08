// Kontaktformular auf "Über mich": Validierung mit eigenen Fehlermeldungen.
// Die Website ist statisch und hat keinen Server. Ein gültiges Formular
// öffnet deshalb das E-Mail-Programm mit vorausgefüllter Nachricht.
// Ohne JavaScript greift die native Browser-Validierung und das
// mailto-Formular-Attribut als Rückfall.
(function () {
  const formular = document.querySelector(".kontakt-formular");
  if (!formular) return;

  const EMPFAENGER = "yasmina.yueruek@iu-study.org";
  const status = formular.querySelector(".formular-status");
  const nachricht = formular.querySelector("#kontakt-nachricht");
  const zaehler = formular.querySelector("#kontakt-nachricht-zaehler");
  const felder = Array.from(formular.querySelectorAll("input, select, textarea"));

  // Eigene Fehlermeldungen statt der Browser-Standardtexte
  formular.noValidate = true;

  // Texte in der gewählten Sprache (js/sprache.js), Deutsch als Rückfall.
  // Platzhalter wie {n} werden ersetzt.
  function t(schluessel, deutsch, werte) {
    const text = window.sprache ? window.sprache.t(schluessel, deutsch) : deutsch;
    return text.replace(/\{(\w+)\}/g, (_, name) => (werte && name in werte ? werte[name] : ""));
  }

  function fehlertext(feld) {
    const v = feld.validity;
    if (v.valid) return "";
    switch (feld.name) {
      case "name":
        return v.valueMissing
          ? t("kontakt.name.leer", "Bitte gib deinen Namen ein.")
          : t("kontakt.name.kurz", "Der Name muss mindestens 2 Zeichen lang sein.");
      case "email":
        return v.valueMissing
          ? t("kontakt.email.leer", "Bitte gib deine E-Mail-Adresse ein.")
          : t("kontakt.email.ungueltig", "Bitte gib eine gültige E-Mail-Adresse ein, z. B. name@beispiel.de.");
      case "anliegen":
        return t("kontakt.anliegen.leer", "Bitte wähle ein Anliegen aus.");
      case "nachricht":
        if (v.valueMissing) return t("kontakt.nachricht.leer", "Bitte schreib eine Nachricht.");
        if (v.tooShort) {
          return t("kontakt.nachricht.kurz", "Die Nachricht ist zu kurz: noch {n} Zeichen.", {
            n: feld.minLength - feld.value.trim().length,
          });
        }
        return t("kontakt.nachricht.lang", "Die Nachricht ist zu lang.");
      case "einwilligung":
        return t("kontakt.einwilligung.leer", "Bitte bestätige die Einwilligung.");
      default:
        return feld.validationMessage;
    }
  }

  // minlength greift nur bei Nutzereingaben und zählt Leerzeichen mit:
  // getrimmter Text wird zusätzlich geprüft.
  function pruefeExtra(feld) {
    if (feld.name === "nachricht" && feld.value && feld.value.trim().length < feld.minLength) {
      return fehlertext({ name: "nachricht", minLength: feld.minLength, value: feld.value, validity: { valid: false, tooShort: true } });
    }
    if (feld.name === "name" && feld.value && feld.value.trim().length < 2) {
      return t("kontakt.name.kurz", "Der Name muss mindestens 2 Zeichen lang sein.");
    }
    return "";
  }

  function pruefe(feld) {
    const meldung = fehlertext(feld) || pruefeExtra(feld);
    const ausgabe = document.getElementById(`${feld.id}-fehler`);
    feld.setAttribute("aria-invalid", meldung ? "true" : "false");
    feld.closest(".feld").classList.toggle("feld--fehler", Boolean(meldung));
    if (ausgabe) ausgabe.textContent = meldung;
    return !meldung;
  }

  function zaehlerAktualisieren() {
    const laenge = nachricht.value.trim().length;
    zaehler.textContent = laenge < nachricht.minLength
      ? t("kontakt.zaehler.minimum", "{laenge} / 1000 Zeichen – noch {n} bis zum Minimum", {
          laenge,
          n: nachricht.minLength - laenge,
        })
      : t("kontakt.zaehler", "{laenge} / 1000 Zeichen", { laenge });
  }

  felder.forEach((feld) => {
    // Erst beim Verlassen prüfen, danach live, sobald ein Fehler angezeigt wird
    feld.addEventListener("blur", () => {
      if (feld.value || feld.type === "checkbox") pruefe(feld);
    });
    feld.addEventListener(feld.type === "checkbox" || feld.tagName === "SELECT" ? "change" : "input", () => {
      if (feld.getAttribute("aria-invalid") === "true") pruefe(feld);
      status.textContent = "";
    });
  });

  nachricht.addEventListener("input", zaehlerAktualisieren);
  zaehlerAktualisieren();

  // Sprachwechsel: Zähler und sichtbare Fehlermeldungen neu formulieren
  document.addEventListener("sprachwechsel", () => {
    zaehlerAktualisieren();
    felder.forEach((feld) => {
      if (feld.getAttribute("aria-invalid") === "true") pruefe(feld);
    });
    status.textContent = "";
  });

  formular.addEventListener("submit", (event) => {
    event.preventDefault();
    const ungueltig = felder.filter((feld) => !pruefe(feld));

    if (ungueltig.length) {
      status.textContent = ungueltig.length === 1
        ? t("kontakt.status.ein-fehler", "Bitte korrigiere das markierte Feld.")
        : t("kontakt.status.fehler", "Bitte korrigiere die {n} markierten Felder.", { n: ungueltig.length });
      status.classList.add("formular-status--fehler");
      ungueltig[0].focus();
      return;
    }

    const daten = new FormData(formular);
    const betreff = `${daten.get("anliegen")} – ${t("kontakt.betreff", "Nachricht über die Website")}`;
    const text = `${daten.get("nachricht").trim()}\n\n${daten.get("name").trim()}\n${daten.get("email").trim()}`;
    window.location.href = `mailto:${EMPFAENGER}?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(text)}`;

    status.classList.remove("formular-status--fehler");
    status.textContent = t(
      "kontakt.status.danke",
      "Danke! Dein E-Mail-Programm öffnet sich mit der fertigen Nachricht. Du musst sie dort nur noch absenden."
    );
    formular.reset();
    felder.forEach((feld) => feld.removeAttribute("aria-invalid"));
    zaehlerAktualisieren();
  });
})();
