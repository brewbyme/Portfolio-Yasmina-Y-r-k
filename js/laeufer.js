// Bewegte Vorführungen: spielt Videos ab und schaltet Ansichten weiter, solange sie zu sehen sind.
(function () {
  var gemerkt = null;
  try { gemerkt = localStorage.getItem("bewegung"); } catch (e) { /* Speicher gesperrt */ }
  var ruhig = gemerkt ? gemerkt === "aus" : window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.querySelectorAll("[data-laeufer]").forEach(function (feld) {
    var video = feld.querySelector("video");
    var wahl = Array.from(feld.querySelectorAll("input[type=radio]"));
    var knopf = feld.querySelector(".laeufer__knopf");
    var laeuft = !ruhig;
    var sichtbar = false;
    var timer = null;

    function weiter() {
      var i = wahl.findIndex(function (w) { return w.checked; });
      wahl[(i + 1) % wahl.length].checked = true;
    }

    function plane() {
      clearInterval(timer);
      var an = laeuft && sichtbar;
      if (video) {
        if (an) video.play().catch(function () { laeuft = false; beschrifte(); });
        else video.pause();
      } else if (an) {
        timer = setInterval(weiter, 3200);
      }
    }

    function beschrifte() {
      knopf.querySelector(".laeufer__pause").hidden = !laeuft;
      knopf.querySelector(".laeufer__play").hidden = laeuft;
    }

    function stelle(an) {
      laeuft = an;
      beschrifte();
      plane();
    }

    knopf.hidden = false;
    knopf.addEventListener("click", function () { stelle(!laeuft); });
    // Wer selbst eine Ansicht wählt, behält sie
    wahl.forEach(function (w) { w.addEventListener("change", function () { stelle(false); }); });
    beschrifte();

    new IntersectionObserver(function (eintraege) {
      sichtbar = eintraege[eintraege.length - 1].isIntersecting;
      plane();
    }, { threshold: 0.35 }).observe(feld);
  });
})();
