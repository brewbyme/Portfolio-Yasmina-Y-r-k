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

  function fehlertext(feld) {
    const v = feld.validity;
    if (v.valid) return "";
    switch (feld.name) {
      case "name":
        return v.valueMissing ? "Bitte gib deinen Namen ein." : "Der Name muss mindestens 2 Zeichen lang sein.";
      case "email":
        return v.valueMissing ? "Bitte gib deine E-Mail-Adresse ein." : "Bitte gib eine gültige E-Mail-Adresse ein, z. B. name@beispiel.de.";
      case "anliegen":
        return "Bitte wähle ein Anliegen aus.";
      case "nachricht":
        if (v.valueMissing) return "Bitte schreib eine Nachricht.";
        if (v.tooShort) return `Die Nachricht ist zu kurz: noch ${feld.minLength - feld.value.trim().length} Zeichen.`;
        return "Die Nachricht ist zu lang.";
      case "einwilligung":
        return "Bitte bestätige die Einwilligung.";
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
      return "Der Name muss mindestens 2 Zeichen lang sein.";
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
      ? `${laenge} / 1000 Zeichen – noch ${nachricht.minLength - laenge} bis zum Minimum`
      : `${laenge} / 1000 Zeichen`;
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

  formular.addEventListener("submit", (event) => {
    event.preventDefault();
    const ungueltig = felder.filter((feld) => !pruefe(feld));

    if (ungueltig.length) {
      status.textContent = ungueltig.length === 1
        ? "Bitte korrigiere das markierte Feld."
        : `Bitte korrigiere die ${ungueltig.length} markierten Felder.`;
      status.classList.add("formular-status--fehler");
      ungueltig[0].focus();
      return;
    }

    const daten = new FormData(formular);
    const betreff = `${daten.get("anliegen")} – Nachricht über die Website`;
    const text = `${daten.get("nachricht").trim()}\n\n${daten.get("name").trim()}\n${daten.get("email").trim()}`;
    window.location.href = `mailto:${EMPFAENGER}?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(text)}`;

    status.classList.remove("formular-status--fehler");
    status.textContent = "Danke! Dein E-Mail-Programm öffnet sich mit der fertigen Nachricht. Du musst sie dort nur noch absenden.";
    formular.reset();
    felder.forEach((feld) => feld.removeAttribute("aria-invalid"));
    zaehlerAktualisieren();
  });
})();
