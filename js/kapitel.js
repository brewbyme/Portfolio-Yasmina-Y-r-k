// Kapitelleiste der Case Studies: markiert das Kapitel, das gerade gelesen wird.
(function () {
  const leiste = document.querySelector(".seitennavi");
  if (!leiste) return;
  const links = Array.from(leiste.querySelectorAll('a[href^="#"]'));
  const ziele = links.map((a) => document.getElementById(a.hash.slice(1)));
  let aktiv = -1;

  function pruefen() {
    const linie = innerHeight * 0.35;
    let neu = -1;
    ziele.forEach((ziel, i) => {
      if (ziel && ziel.getBoundingClientRect().top < linie) neu = i;
    });
    if (neu === aktiv) return;
    aktiv = neu;
    links.forEach((a, i) => {
      if (i === neu) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
    // Nur die Leiste verschieben, nicht die Seite
    const liste = leiste.querySelector("ul");
    if (neu >= 0) liste.scrollTo({ left: links[neu].offsetLeft - liste.clientWidth / 3 });
  }

  addEventListener("scroll", pruefen, { passive: true });
  pruefen();
})();
