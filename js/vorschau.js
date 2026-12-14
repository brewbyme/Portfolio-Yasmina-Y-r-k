// Vorschau-Panel für die Windsurfer-Navigation auf der Startseite.
// Progressive Enhancement: Die Links bleiben echte <a href>-Links zu den
// Unterseiten. Ohne JavaScript (oder bei Fehlern) funktioniert die
// Navigation weiterhin ganz normal, nur ohne das Vorschau-Panel.
(function () {
  const hero = document.querySelector(".hero");
  const panel = document.getElementById("vorschau");
  const overlay = document.getElementById("vorschau-overlay");
  if (!hero || !panel || !overlay) return;

  const links = document.querySelectorAll(".segel > a");
  const schliessenBtn = panel.querySelector(".vorschau-schliessen");
  const eyebrow = panel.querySelector(".vorschau-eyebrow");
  const titel = panel.querySelector(".vorschau-titel");
  const text = panel.querySelector(".vorschau-text");
  const link = panel.querySelector(".vorschau-link--mehr");

  let letzterFokus = null;

  // Projektkarten: dieselben wie im Fächer am Segel, für Touch und schmale Fenster
  const faecher = document.querySelector(".faecher");
  const projektListe = panel.querySelector(".vorschau-projekte");
  if (faecher && projektListe) {
    projektListe.append(...faecher.cloneNode(true).children);

    // Fächer mit Escape ausblenden, bis Maus oder Fokus das Segel verlassen
    const segel = faecher.parentElement;
    const zuruecksetzen = () => segel.classList.remove("faecher-aus");
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") segel.classList.add("faecher-aus");
    });
    segel.addEventListener("mouseleave", zuruecksetzen);
    segel.addEventListener("focusout", (event) => {
      if (!segel.contains(event.relatedTarget)) zuruecksetzen();
    });
  }

  function aktivenLinkSetzen(aktiv) {
    links.forEach((a) => {
      const istAktiv = a === aktiv;
      a.classList.toggle("ist-aktiv", istAktiv);
      if (istAktiv) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }

  function inhalteSetzen(a) {
    eyebrow.textContent = a.dataset.eyebrow || "";
    // Eigener Panel-Titel (z. B. "Ausgewählte Projekte"), sonst die Beschriftung des Segels
    titel.textContent = a.dataset.titel || a.querySelector("span").textContent;
    text.textContent = a.dataset.teaser || "";
    link.href = a.getAttribute("href");
    if (projektListe) projektListe.hidden = !a.parentElement.classList.contains("segel--projekte");
  }

  function oeffnen(a) {
    letzterFokus = a;
    inhalteSetzen(a);
    aktivenLinkSetzen(a);

    panel.classList.add("ist-offen");
    overlay.hidden = false;
    panel.setAttribute("aria-hidden", "false");
    panel.inert = false;
    schliessenBtn.focus();

    document.addEventListener("keydown", aufEscapeHoeren);
  }

  function schliessen() {
    panel.classList.remove("ist-offen");
    overlay.hidden = true;
    panel.setAttribute("aria-hidden", "true");
    panel.inert = true;
    aktivenLinkSetzen(null);
    document.removeEventListener("keydown", aufEscapeHoeren);
    if (letzterFokus) letzterFokus.focus();
  }

  function aufEscapeHoeren(event) {
    if (event.key === "Escape") schliessen();
  }

  links.forEach((a) => {
    a.addEventListener("click", (event) => {
      event.preventDefault();
      oeffnen(a);
    });
  });

  // Sprachwechsel bei offenem Panel: Inhalte in der neuen Sprache neu einsetzen
  document.addEventListener("sprachwechsel", () => {
    if (panel.classList.contains("ist-offen") && letzterFokus) inhalteSetzen(letzterFokus);
  });

  schliessenBtn.addEventListener("click", schliessen);
  overlay.addEventListener("click", schliessen);

  // Panel per Hash direkt verlinkbar machen, z. B. index.html#projekte
  const initialesHash = window.location.hash.slice(1);
  const initialerLink = Array.from(links).find(
    (a) => a.getAttribute("href").replace(".html", "") === initialesHash
  );
  if (initialerLink) oeffnen(initialerLink);
})();
