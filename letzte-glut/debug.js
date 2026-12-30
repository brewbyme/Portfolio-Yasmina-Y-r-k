// Testmodus von „Last Ember“, wird nur mit ?debug=1 geladen (siehe Ende von game.js).
// Alles bleibt im localStorage dieses Browsers. Es wird nichts verschickt.
(function () {
  const SPEICHER = "letzte-glut-test";
  const SITZUNGEN_MAX = 20;
  const RUNDEN_MAX = 200;

  // schluessel = Name des Werts in config.js
  const REGLER = [
    {
      schluessel: "lichtVerlust", name: "Schrumpfgeschwindigkeit", min: 4, max: 40, schritt: 1,
      zeige: (w) => `${zahl(w)}, reicht ${zahl((CONFIG.lichtMax - CONFIG.lichtMin) / w, 1)} s`
    },
    { schluessel: "tempo", name: "Tempo", min: 120, max: 500, schritt: 10, zeige: (w) => zahl(w) },
    { schluessel: "glutMenge", name: "Glutmenge", min: 0.2, max: 2.5, schritt: 0.1, zeige: (w) => `× ${zahl(w, 1)}` },
    {
      schluessel: "bremseProGlut", name: "Gewicht", min: 0, max: 0.2, schritt: 0.01,
      zeige: (w) => `−${zahl(w * 100)} % Tempo je Stück`
    },
    { schluessel: "feuerJePunkt", name: "Brenndauer", min: 0.2, max: 2, schritt: 0.1, zeige: (w) => `+${zahl(w, 1)} s je Punkt` },
    { schluessel: "helferBrennt", name: "Mini-Flammen", min: 0, max: 3, schritt: 0.1, zeige: (w) => (w ? `+${zahl(w, 1)} s je Stück` : "aus") },
    { schluessel: "verirrte", name: "Verirrte Flammen", min: 0, max: 5, schritt: 1, zeige: (w) => (w ? `${zahl(w)} je Runde` : "aus") },
    { schluessel: "schubTempo", name: "Schubflamme", min: 1, max: 2.5, schritt: 0.1, zeige: (w) => `× ${zahl(w, 1)} Tempo` },
    { schluessel: "schattenMax", name: "Schatten", min: 0, max: 5, schritt: 1, zeige: (w) => (w ? `${zahl(w)} gleichzeitig` : "aus") }
  ];
  // Ausgangswerte der gewählten Schwierigkeit
  const ausgang = () => Object.fromEntries(REGLER.map((r) => [r.schluessel, CONFIG[r.schluessel]]));
  let STANDARD = ausgang();

  function zahl(wert, stellen = 0) {
    return wert.toLocaleString("de-DE", { minimumFractionDigits: stellen, maximumFractionDigits: stellen });
  }

  function el(name, eigenschaften, ...kinder) {
    const knoten = Object.assign(document.createElement(name), eigenschaften);
    knoten.append(...kinder);
    return knoten;
  }

  // ---- Speichern (nur in diesem Browser) ----

  // Ersatz, falls der Browser das Speichern verbietet: Dann gilt alles bis zum Neuladen.
  let notizen = null;

  function laden() {
    let daten = notizen;
    try {
      daten = JSON.parse(localStorage.getItem(SPEICHER)) || daten;
    } catch { /* gesperrt oder beschädigt */ }
    return {
      regler: daten?.regler || null,
      sitzungen: Array.isArray(daten?.sitzungen) ? daten.sitzungen.filter((s) => Array.isArray(s?.runden)) : []
    };
  }

  function sichern(daten) {
    notizen = daten;
    try {
      localStorage.setItem(SPEICHER, JSON.stringify(daten));
    } catch { /* gesperrt oder voll */ }
  }

  // Eine Sitzung gehört zu einem Tab und übersteht das Neuladen.
  function sitzungsId() {
    try {
      const da = sessionStorage.getItem(SPEICHER);
      if (da) return da;
      const neu = String(Date.now());
      sessionStorage.setItem(SPEICHER, neu);
      return neu;
    } catch {
      return String(Date.now());
    }
  }
  const SITZUNG = sitzungsId();

  // ---- Regler ----

  function setzen(schluessel, wert) {
    CONFIG[schluessel] = wert;
    if (schluessel === "glutMenge") glutAngleichen();
  }

  function reglerSichern() {
    const werte = Object.fromEntries(REGLER.map((r) => [r.schluessel, CONFIG[r.schluessel]]));
    sichern({ ...laden(), regler: { standard: STANDARD, werte } });
  }

  // Gemerkte Werte gelten nur, solange config.js noch dieselben Ausgangswerte hat.
  // Sonst würden alte Regler eine Änderung in config.js unbemerkt überdecken.
  function reglerLaden() {
    const gemerkt = laden().regler;
    if (JSON.stringify(gemerkt?.standard) !== JSON.stringify(STANDARD)) return;
    for (const r of REGLER) {
      const wert = gemerkt.werte?.[r.schluessel];
      if (typeof wert === "number" && wert >= r.min && wert <= r.max) setzen(r.schluessel, wert);
    }
  }

  function reglerBauen(r) {
    const anzeige = el("output", { htmlFor: `test-${r.schluessel}` });
    const eingabe = el("input", { type: "range", id: `test-${r.schluessel}`, min: r.min, max: r.max, step: r.schritt });
    r.auffrischen = () => {
      const wert = CONFIG[r.schluessel];
      const geaendert = wert !== STANDARD[r.schluessel];
      eingabe.value = wert;
      anzeige.textContent = r.zeige(wert);
      eingabe.setAttribute("aria-valuetext", r.zeige(wert));
      zeile.classList.toggle("ist-geaendert", geaendert);
    };
    eingabe.addEventListener("input", () => {
      setzen(r.schluessel, Number(eingabe.value));
      r.auffrischen();
      reglerSichern();
    });
    const zeile = el("div", { className: "test__regler" },
      el("label", { htmlFor: eingabe.id, textContent: r.name }), anzeige, eingabe);
    return zeile;
  }

  // ---- Kopieren ----

  async function kopieren() {
    const text = REGLER.map((r) => `  ${r.schluessel}: ${CONFIG[r.schluessel]},`).join("\n");
    let geklappt = false;
    try {
      await navigator.clipboard.writeText(text);
      geklappt = true;
    } catch {
      // Über http im WLAN (Handy) fehlt die Zwischenablage-Schnittstelle, deshalb der alte Weg.
      textfeld.value = text;
      textfeld.hidden = false;
      textfeld.select();
      geklappt = document.execCommand("copy");
      textfeld.hidden = geklappt;
    }
    meldung.textContent = geklappt
      ? spiel.level
        ? `Kopiert. Trage die Zeilen in level.js bei Level ${spiel.level} unter werte ein.`
        : spiel.stufe === "normal"
        ? "Kopiert. Ersetze damit die gleichnamigen Zeilen in config.js."
        : `Kopiert. Trage die Zeilen in config.js bei stufen unter „${spiel.stufe}“ ein.`
      : "Kopieren ging nicht automatisch. Markiere den Text oben und kopiere ihn.";
  }

  // ---- Sitzungen ----

  function rundeMerken(e) {
    const { dauer, punkte, grund, stufe, nacht } = e.detail;
    const daten = laden();
    let sitzung = daten.sitzungen.find((s) => s.id === SITZUNG);
    if (!sitzung) {
      sitzung = { id: SITZUNG, beginn: Date.now(), anzahl: 0, runden: [] };
      daten.sitzungen.push(sitzung);
    }
    sitzung.anzahl += 1;
    sitzung.runden.push({ nr: sitzung.anzahl, dauer: Math.round(dauer * 10) / 10, punkte, grund, stufe, nacht });
    sitzung.runden = sitzung.runden.slice(-RUNDEN_MAX);
    daten.sitzungen = daten.sitzungen.slice(-SITZUNGEN_MAX);
    sichern(daten);
    sitzungenZeigen();
  }

  const STUFEN = { leicht: "Leicht", normal: "Normal", schwer: "Schwer" };
  const GRUENDE = { zeit: "Zeit um", funke: "Licht aus", feuer: "Feuer aus" };
  const rundenText = (anzahl) => (anzahl === 1 ? "1 Runde" : `${zahl(anzahl)} Runden`);

  function tabelle(sitzung) {
    const kopf = el("tr", {}, ...["Nr.", "Stufe", "Nacht", "Dauer", "Punkte", "Ende"].map((t) => el("th", { scope: "col", textContent: t })));
    const zeilen = [...sitzung.runden].reverse().map((r) => el("tr", {},
      ...[r.nr, STUFEN[r.stufe] || (String(r.stufe).startsWith("Level") ? r.stufe : "Normal"), r.nacht || 1, `${zahl(Number(r.dauer), 1)} s`, r.punkte, GRUENDE[r.grund] || "Erloschen"]
        .map((t) => el("td", { textContent: t }))));
    return el("table", {}, el("thead", {}, kopf), el("tbody", {}, ...zeilen));
  }

  function sitzungenZeigen() {
    const { sitzungen } = laden();
    const jetzige = sitzungen.find((s) => s.id === SITZUNG);
    const fruehere = sitzungen.filter((s) => s.id !== SITZUNG).reverse();
    verlauf.replaceChildren(
      el("h2", { textContent: `Diese Sitzung: ${rundenText(jetzige ? jetzige.anzahl : 0)}` }),
      jetzige ? tabelle(jetzige) : el("p", { className: "test__leise", textContent: "Nach der ersten Runde steht hier das Ergebnis." }),
      ...fruehere.map((s) => {
        const wann = new Date(s.beginn).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
        return el("details", {}, el("summary", { textContent: `${wann}: ${rundenText(s.anzahl)}` }), tabelle(s));
      })
    );
    loeschen.hidden = !sitzungen.length;
  }

  // ---- Aufbau ----

  const meldung = el("p", { className: "test__leise" });
  meldung.setAttribute("role", "status");
  const textfeld = el("textarea", { readOnly: true, hidden: true, rows: 6 });
  textfeld.setAttribute("aria-label", "Werte zum Kopieren");
  const verlauf = el("section");
  const loeschen = el("button", {
    type: "button", textContent: "Verlauf löschen",
    onclick() {
      if (!confirm("Alle gespeicherten Sitzungen in diesem Browser löschen?")) return;
      sichern({ ...laden(), sitzungen: [] });
      sitzungenZeigen();
    }
  });
  const zuruecksetzen = el("button", {
    type: "button", textContent: "Zurücksetzen",
    onclick() {
      for (const r of REGLER) {
        setzen(r.schluessel, STANDARD[r.schluessel]);
        r.auffrischen();
      }
      reglerSichern();
      meldung.textContent = "Es gelten wieder die Werte aus config.js.";
    }
  });

  const tafel = el("details", { className: "test", open: window.matchMedia("(min-width: 800px)").matches },
    el("summary", { textContent: "Testmodus" }),
    el("section", {}, ...REGLER.map(reglerBauen)),
    textfeld,
    el("div", { className: "test__knoepfe" },
      el("button", { type: "button", className: "test__haupt", textContent: "Werte kopieren", onclick: kopieren }), zuruecksetzen),
    meldung,
    verlauf,
    loeschen,
    el("p", { className: "test__leise", textContent: "Alles bleibt nur in diesem Browser gespeichert." })
  );

  // Bedienen der Tafel darf weder den Funken lenken noch eine Runde starten.
  for (const art of ["pointerdown", "pointermove", "contextmenu"]) {
    tafel.addEventListener(art, (e) => e.stopPropagation());
  }

  document.head.append(el("link", { rel: "stylesheet", href: "debug.css?v=3" }));
  document.body.classList.add("mit-test");
  document.body.append(tafel);
  reglerLaden();
  REGLER.forEach((r) => r.auffrischen());
  sitzungenZeigen();
  window.addEventListener("runde-ende", rundeMerken);
  // Eine andere Schwierigkeit bringt eigene Ausgangswerte mit.
  window.addEventListener("stufe-neu", () => {
    STANDARD = ausgang();
    reglerLaden();
    REGLER.forEach((r) => r.auffrischen());
    meldung.textContent = "";
  });
})();
