// Kurze Vorführung der App: Screens wechseln nacheinander, daneben leuchtet der passende Schritt.
(function () {
  var figur = document.querySelector(".demo");
  if (!figur) return;

  var bilder = figur.querySelectorAll(".demo__bild");
  var schritte = figur.querySelectorAll(".demo__schritte button");
  var DAUER = 2100;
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
    schritte.forEach(function (schritt, i) {
      if (i === kapitel) schritt.setAttribute("aria-current", "step");
      else schritt.removeAttribute("aria-current");
    });
  }

  // Die Linie unter dem Schritt füllt sich, solange seine Screens laufen
  function fortschritt(laufend) {
    var kapitel = bilder[nr].dataset.kapitel;
    var gruppe = Array.prototype.filter.call(bilder, function (b) { return b.dataset.kapitel === kapitel; });
    var stelle = gruppe.indexOf(bilder[nr]);
    var linie = schritte[kapitel];
    linie.style.setProperty("--dauer", "0ms");
    linie.style.setProperty("--anteil", stelle / gruppe.length);
    if (!laufend) return;
    void linie.offsetWidth;
    linie.style.setProperty("--dauer", DAUER + "ms");
    linie.style.setProperty("--anteil", (stelle + 1) / gruppe.length);
  }

  function plane() {
    clearTimeout(timer);
    fortschritt(laeuft && sichtbar);
    if (!laeuft || !sichtbar) return;
    timer = setTimeout(function () {
      zeige((nr + 1) % bilder.length);
      plane();
    }, DAUER);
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

  // Ein Klick springt zum ersten Screen, der den Schritt wirklich zeigt (nicht zur Startseite der App)
  schritte.forEach(function (schritt, i) {
    schritt.addEventListener("click", function () {
      for (var b = 0; b < bilder.length; b++) {
        if (Number(bilder[b].dataset.kapitel) === i && bilder[b].getAttribute("src").indexOf("start.jpg") < 0) break;
      }
      if (b !== nr) zeige(b);
      plane();
    });
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (eintraege) {
      sichtbar = eintraege[eintraege.length - 1].isIntersecting;
      plane();
    }, { threshold: 0.3 }).observe(figur.querySelector(".demo__geraet"));
  } else {
    plane();
  }
})();
