// Vorschau-Panel für die Windsurfer-Navigation auf der Startseite.
// Progressive Enhancement: Die Links bleiben echte <a href>-Links zu den
// Unterseiten. Ohne JavaScript (oder bei Fehlern) funktioniert die
// Navigation weiterhin ganz normal, nur ohne das Vorschau-Panel.
(function () {
  const panel = document.getElementById("vorschau");
  const overlay = document.getElementById("vorschau-overlay");
  if (!panel || !overlay) return;

  const links = document.querySelectorAll(".windsurfer-nav a");
  const schliessenBtn = panel.querySelector(".vorschau-schliessen");
  const eyebrow = panel.querySelector(".vorschau-eyebrow");
  const titel = panel.querySelector(".vorschau-titel");
  const text = panel.querySelector(".vorschau-text");
  const link = panel.querySelector(".vorschau-link");

  let letzterFokus = null;

  function oeffnen(a) {
    letzterFokus = a;
    eyebrow.textContent = a.dataset.eyebrow || "";
    titel.textContent = a.querySelector("span").textContent;
    text.textContent = a.dataset.teaser || "";
    link.href = a.getAttribute("href");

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

  schliessenBtn.addEventListener("click", schliessen);
  overlay.addEventListener("click", schliessen);

  // Panel per Hash direkt verlinkbar machen, z. B. index.html#projekte
  const initialesHash = window.location.hash.slice(1);
  const initialerLink = Array.from(links).find(
    (a) => a.getAttribute("href").replace(".html", "") === initialesHash
  );
  if (initialerLink) oeffnen(initialerLink);
})();
