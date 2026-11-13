// Vorschau-Panel für die Windsurfer-Navigation auf der Startseite.
// Progressive Enhancement: Die Links bleiben echte <a href>-Links zu den
// Unterseiten. Ohne JavaScript (oder bei Fehlern) funktioniert die
// Navigation weiterhin ganz normal, nur ohne das Vorschau-Panel.
(function () {
  const hero = document.querySelector(".hero");
  const panel = document.getElementById("vorschau");
  const overlay = document.getElementById("vorschau-overlay");
  if (!hero || !panel || !overlay) return;

  const links = document.querySelectorAll(".hero__nav a");
  const schliessenBtn = panel.querySelector(".vorschau-schliessen");
  const eyebrow = panel.querySelector(".vorschau-eyebrow");
  const titel = panel.querySelector(".vorschau-titel");
  const text = panel.querySelector(".vorschau-text");
  const link = panel.querySelector(".vorschau-link--mehr");

  const ABSTAND = 20;
  const istBreiterBildschirm = () => window.matchMedia("(min-width: 43.75em)").matches;

  let letzterFokus = null;

  function aktivenLinkSetzen(aktiv) {
    links.forEach((a) => {
      const istAktiv = a === aktiv;
      a.classList.toggle("ist-aktiv", istAktiv);
      if (istAktiv) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }

  // Platziert das Panel neben dem angeklickten Windsurfer statt immer an
  // derselben festen Stelle. Unter 700px übernimmt stattdessen die feste
  // Bottom-Sheet-Position aus dem CSS.
  function panelPositionieren(a) {
    if (!istBreiterBildschirm()) {
      panel.style.left = "";
      panel.style.top = "";
      panel.style.right = "";
      // Die feste Bottom-Sheet-Position liegt immer über dem dunklen Meer.
      panel.classList.add("vorschau-panel--dunkel");
      return;
    }

    const heroRect = hero.getBoundingClientRect();
    const linkRect = a.getBoundingClientRect();
    const panelBreite = panel.offsetWidth;
    const panelHoehe = panel.offsetHeight;

    const linkMitteX = linkRect.left + linkRect.width / 2 - heroRect.left;
    // Obere Kante statt Mitte: Die Beschriftung unter dem Segel zählt sonst
    // mit in die Mitte hinein und verschiebt Grenzfälle in die falsche Zone.
    const linkObenY = linkRect.top - heroRect.top;
    const istUntereZone = linkObenY >= heroRect.height / 2;

    // Horizontal: Panel erscheint auf der freien Seite neben dem Surfer.
    let linksPos;
    if (linkMitteX < heroRect.width / 2) {
      linksPos = linkRect.right - heroRect.left + ABSTAND;
    } else {
      linksPos = linkRect.left - heroRect.left - panelBreite - ABSTAND;
    }
    linksPos = Math.min(Math.max(linksPos, ABSTAND), heroRect.width - panelBreite - ABSTAND);

    // Vertikal: obere oder untere freie Zone (statt direkt auf Surferhöhe),
    // damit das Panel nicht die anderen Surfer verdeckt.
    const randAbstand = heroRect.height * 0.08;
    let obenPos = istUntereZone
      ? heroRect.height - panelHoehe - randAbstand
      : randAbstand;
    obenPos = Math.min(Math.max(obenPos, ABSTAND), heroRect.height - panelHoehe - ABSTAND);

    panel.style.right = "auto";
    panel.style.left = `${linksPos}px`;
    panel.style.top = `${obenPos}px`;

    // Untere Zone liegt auf dem dunklen Meer, obere auf dem hellen Himmel/Sand:
    // Textfarbe entsprechend anpassen, damit sie lesbar bleibt.
    panel.classList.toggle("vorschau-panel--dunkel", istUntereZone);
  }

  function oeffnen(a) {
    letzterFokus = a;
    eyebrow.textContent = a.dataset.eyebrow || "";
    titel.textContent = a.querySelector("span").textContent;
    text.textContent = a.dataset.teaser || "";
    link.href = a.getAttribute("href");
    aktivenLinkSetzen(a);

    panel.classList.add("ist-offen");
    overlay.hidden = false;
    panel.setAttribute("aria-hidden", "false");
    panel.inert = false;
    panelPositionieren(a);
    schliessenBtn.focus();

    document.addEventListener("keydown", aufEscapeHoeren);
    window.addEventListener("resize", aufResizeHoeren);
  }

  function schliessen() {
    panel.classList.remove("ist-offen");
    overlay.hidden = true;
    panel.setAttribute("aria-hidden", "true");
    panel.inert = true;
    aktivenLinkSetzen(null);
    document.removeEventListener("keydown", aufEscapeHoeren);
    window.removeEventListener("resize", aufResizeHoeren);
    if (letzterFokus) letzterFokus.focus();
  }

  function aufEscapeHoeren(event) {
    if (event.key === "Escape") schliessen();
  }

  function aufResizeHoeren() {
    if (letzterFokus) panelPositionieren(letzterFokus);
  }

  links.forEach((a) => {
    a.addEventListener("click", (event) => {
      event.preventDefault();
      oeffnen(a);
    });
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
