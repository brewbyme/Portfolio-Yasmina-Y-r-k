// Kurze Vorführung der App: Screens wechseln nacheinander, ohne Markierungen im Bild.
(function () {
  var figur = document.querySelector(".demo");
  if (!figur) return;

  var bilder = figur.querySelectorAll(".demo__bild");
  var texte = figur.querySelectorAll(".demo__text span");
  var knopf = figur.querySelector(".demo__knopf");
  var nr = 0;
  var timer = null;
  // Wer weniger Bewegung wünscht, startet die Vorführung selbst.
  var laeuft = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var sichtbar = !("IntersectionObserver" in window);

  function zeige(neu) {
    // Das alte Bild bleibt darunter liegen, bis das neue darüber angekommen ist.
    bilder.forEach(function (bild) { bild.classList.remove("war-aktiv"); });
    bilder[nr].classList.replace("ist-aktiv", "war-aktiv");
    nr = neu;
    bilder[nr].classList.add("ist-aktiv");
    var kapitel = Number(bilder[nr].dataset.kapitel);
    texte.forEach(function (text, i) { text.hidden = i !== kapitel; });
  }

  function plane() {
    clearTimeout(timer);
    if (!laeuft || !sichtbar) return;
    timer = setTimeout(function () {
      zeige((nr + 1) % bilder.length);
      plane();
    }, 2100);
  }

  function beschrifte() {
    knopf.querySelector(".demo__pause").hidden = !laeuft;
    knopf.querySelector(".demo__play").hidden = laeuft;
  }

  knopf.hidden = false;
  knopf.addEventListener("click", function () {
    laeuft = !laeuft;
    beschrifte();
    plane();
  });
  beschrifte();

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (eintraege) {
      sichtbar = eintraege[eintraege.length - 1].isIntersecting;
      plane();
    }, { threshold: 0.3 }).observe(figur);
  } else {
    plane();
  }
})();
