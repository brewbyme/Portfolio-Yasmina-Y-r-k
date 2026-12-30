// Feedbackformular zu „Last Ember“. Wie beim Kontaktformular gibt es keinen Server:
// Das Formular öffnet das E-Mail-Programm mit der fertigen Nachricht. Wer keins
// eingerichtet hat, kann den Text kopieren. Die Eingaben bleiben deshalb stehen.
(function () {
  const formular = document.querySelector(".feedback-formular");
  if (!formular) return;

  const EMPFAENGER = "yas.yueruek@gmail.com";
  const text = formular.querySelector("#feedback-text");
  const fehler = formular.querySelector("#feedback-text-fehler");
  const status = formular.querySelector(".formular-status");
  const ersatz = formular.querySelector(".feedback-ersatz");
  const kopieren = ersatz.querySelector("button");

  formular.noValidate = true;

  // Texte in der gewählten Sprache (js/sprache.js), Deutsch als Rückfall
  function t(schluessel, deutsch) {
    return window.sprache ? window.sprache.t(schluessel, deutsch) : deutsch;
  }

  function pruefen() {
    const leer = !text.value.trim();
    text.setAttribute("aria-invalid", String(leer));
    text.closest(".feld").classList.toggle("feld--fehler", leer);
    fehler.textContent = leer ? t("feedback.leer", "Bitte schreib kurz, was dir aufgefallen ist.") : "";
    return !leer;
  }

  function nachricht() {
    const daten = new FormData(formular);
    const zeilen = [daten.get("text").trim()];
    if (daten.get("schwierigkeit")) zeilen.push(`${t("feedback.schwierigkeit", "Wie schwer war es?")} ${daten.get("schwierigkeit")}`);
    if (daten.get("name").trim()) zeilen.push(daten.get("name").trim());
    return zeilen.join("\n\n");
  }

  function zuruecksetzen() {
    status.textContent = "";
    ersatz.hidden = true;
  }

  formular.addEventListener("input", () => {
    if (text.getAttribute("aria-invalid") === "true") pruefen();
    zuruecksetzen();
  });
  document.addEventListener("sprachwechsel", () => {
    if (text.getAttribute("aria-invalid") === "true") pruefen();
    zuruecksetzen();
  });

  formular.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!pruefen()) {
      text.focus();
      return;
    }
    const betreff = t("feedback.betreff", "Feedback zu Last Ember");
    window.location.href = `mailto:${EMPFAENGER}?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(nachricht().replace(/\r?\n/g, "\r\n"))}`;
    status.textContent = t("feedback.danke", "Danke! Dein E-Mail-Programm öffnet sich mit der fertigen Nachricht. Du musst sie dort nur noch absenden.");
    ersatz.hidden = false;
  });

  kopieren.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(nachricht());
      status.textContent = t("feedback.kopiert", "Kopiert. Füge den Text in eine E-Mail an die Adresse unten ein.");
    } catch {
      text.select();
      status.textContent = t("feedback.nicht-kopiert", "Kopieren ging nicht. Der Text ist markiert, kopiere ihn bitte selbst.");
    }
  });
})();
