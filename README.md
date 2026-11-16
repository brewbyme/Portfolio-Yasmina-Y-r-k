# Portfolio Yasmina Yürük

Persönlicher Webauftritt im Rahmen des Kurses **Projekt: Web-Programmierung (DLBUXPWP01)** an der IU Internationale Hochschule.

## Konzept

Die Website ist mein Portfolio als Product Designerin. Sie zeigt mich als Designerin, ausgewählte Projekte und meine gestalterische Arbeitsweise und richtet sich an potenzielle Interessent:innen sowie an Menschen, die Inspiration rund um Produktdesign suchen.

Die Gestaltung ist von Tarifa inspiriert. Windsurfen und die Bewegung der Wellen bilden die Grundlage der Gestaltungsidee. Die Wellen ziehen sich als wiederkehrendes visuelles Element durch die Seite, die vier Windsurfer auf der Startseite stehen als Navigation für die vier Bereiche.

## Bereiche

- **Startseite** – Vollbild-Wellenszene mit Windsurfer-Navigation
- **Über mich** – Porträt, Werkzeuge/Apps, Arbeitsweise, Sprachen, persönlicher Bezug zu Tarifa
- **Projekte** – vier Fallbeispiele aus Produktdesign (u. a. eine ausführliche Case Study) sowie eigene Konzeptprojekte
- **Blog** – fünf Beiträge zu Produktdesign, Barrierefreiheit und Arbeitsweise
- **Impressum** – gesetzlich vorgeschriebene Angaben

## Projektstruktur

```
├── index.html          Startseite: Windsurfer-Navigation auf der Wellenszene
├── ueber-mich.html     Über mich, Werkzeuge, Arbeitsweise, Profile
├── projekte.html       Projekte: Case Study und Konzeptprojekte
├── blog.html           Blogbeiträge
├── impressum.html      Impressum
├── css/
│   └── style.css       Stylesheet: Variablen, Layout, Breakpoints, Komponenten
├── js/
│   └── vorschau.js     Vorschau-Panel für die Startseiten-Navigation
├── assets/
│   └── img/
│       ├── *.svg       Illustrationen aus dem Figma-Entwurf (Wellenszene, Windsurfer, Favicon)
│       ├── yasmina-foto.jpg      Porträtfoto für Über mich
│       └── projekte/             Screenshots der vorgestellten Projekte
└── .github/
    └── workflows/
        └── pages.yml   Veröffentlichung als GitHub Page
```

## Lokale Vorschau

Die Website ist rein statisch, ohne Build-Schritt. Zur Vorschau `index.html` im Browser öffnen oder in Visual Studio Code die Erweiterung Live Preview nutzen.

## Veröffentlichung

Bei jedem Push auf den Branch `main` veröffentlicht ein GitHub-Actions-Workflow die Website als GitHub Page. Einmalig muss dafür im Repository unter **Settings → Pages → Build and deployment** als Quelle **GitHub Actions** ausgewählt werden.

## Technologien und Methoden

**Breakpoints** (mobile-first, `min-width`)
- Basis (< 600px): einspaltiges Layout, Kartenpaare stapeln sich einspaltig, Startseiten-Navigation rückt an die Ränder, Koordinaten-Text im Hero ausgeblendet
- 600px: Kopfzeile stellt Wortmarke/Tagline und Navigation nebeneinander statt untereinander; Projekt-/Blogkarten zweispaltig
- 900px: mehr Innenabstand im Hauptbereich
- 1200px: Projektkarten dreispaltig, Inhaltsbreite auf 72rem begrenzt
- Zusätzlich ein eigener Breakpoint bei 700px für die Hero-Szene (Vorschau-Panel wechselt von Bottom-Sheet zu Seitenkarte)
- Getestet von 360px bis 1920px Fensterbreite, keine horizontalen Scrollbalken oder abgeschnittenen Inhalte

**Layout-Techniken**
- Flexbox für Kopf-/Fußzeile und die Hauptnavigation der Unterseiten
- CSS Grid für Projekt- und Blogkarten (`.karten-grid`) sowie für die zweispaltigen Kartenpaare auf Über mich und Impressum (`.karten-grid--zwei`)
- Glas-Kartendesign (`.karte`) nach eigenem Figma-Entwurf: teiltransparenter Hintergrund, `backdrop-filter: blur()`, feiner Rahmen und weicher Schatten statt harter Kanten; auf allen Unterseiten einheitlich eingesetzt
- Seiten-Banner (`.seiten-banner`) auf allen Unterseiten: Ausschnitt der Hero-Illustration mit dem zur jeweiligen Seite passenden Windsurfer (Farbe entspricht der Startseiten-Navigation) auf der Welle platziert
- Absolute Positionierung mit `clamp()`-Größen für die Windsurfer-Navigation auf der Startseite (eigene Vollbild-Szene, kein Grid/Flexbox-Kontext nötig)
- CSS-Variablen (`:root`) für Farben, Schriften und Layout-Maße
- `color-mix()` für transparente Hover-Flächen

**Interaktionsmöglichkeiten & Animation (JavaScript)**
- `js/vorschau.js`: Klick auf einen Windsurfer öffnet ein Vorschau-Panel (Kurztext + Link zur vollständigen Unterseite) statt sofort wegzunavigieren
- Dynamische Positionierung: Das Panel erscheint direkt neben dem angeklickten Windsurfer statt immer an derselben Stelle – horizontal auf dessen freier Seite, vertikal in der oberen oder unteren freien Zone der Szene, berechnet aus den `getBoundingClientRect()`-Werten von Surfer und Hero-Container, damit die übrigen Windsurfer weiterhin klickbar bleiben; neu berechnet bei jedem Öffnen und bei `resize`
- Automatischer Kontrastwechsel: Da das Panel wahlweise über dem hellen Himmel/Sand oder dem dunklen Meer sitzt, schaltet das Skript je nach Position eine Modifier-Klasse (`.vorschau-panel--dunkel`) um, die Text- und Rahmenfarben auf helle Töne umstellt (Kontrastwerte siehe Abschnitt Barrierefreiheit)
- Unter 700px weicht die dynamische Positionierung einer festen Bottom-Sheet-Position (siehe CSS-Breakpoint)
- Progressive Enhancement: Die Navigation besteht aus echten `<a href>`-Links; ohne JavaScript funktioniert sie normal, nur ohne das Panel
- Deep-Linking über URL-Hash (z. B. `index.html#projekte` öffnet das Panel direkt)
- Fokus-Management: Fokus wandert beim Öffnen zum Schließen-Button, beim Schließen zurück zum auslösenden Link; Escape und Klick auf das transparente Overlay schließen das Panel
- `inert`-Attribut hält das geschlossene Panel aus Tab-Reihenfolge und Screenreader-Baum heraus
- CSS-Transitions für das Ein-/Ausblenden des Panels (Opacity/Transform) und für Hover-/Fokus-Zustände (Windsurfer heben sich beim Hover an); `prefers-reduced-motion: reduce` deaktiviert die Übergänge
- Keine externen JS-Bibliotheken – reines Vanilla JavaScript

**HTML- und CSS-Features**
- Semantisches HTML: `header`, `nav`, `main`, `footer`, `article`, `section`, `address`, `time[datetime]`, `ol`/`ul`
- Sprunglink (`.sprunglink`) mit `tabindex="-1"` auf dem Ziel, damit der Tastaturfokus beim Aktivieren wirklich wechselt
- `aria-label` auf der Navigation, `aria-current="page"` für den aktiven Menüpunkt, `aria-labelledby` zur Verknüpfung von Abschnitten mit ihrer Überschrift
- Alternativtexte: dekorative Bilder (`alt=""`, teils zusätzlich `aria-hidden="true"`), aussagekräftige Alternativtexte für alle Inhaltsbilder (Porträtfoto, Projekt-Screenshots)
- Google Fonts (Cormorant Garamond, Karla) über `<link>`-Einbindung mit `preconnect`

**Barrierefreiheit (WCAG 2.1 / WAI-ARIA)**
- Sprunglink mit echtem Fokuswechsel (siehe oben)
- WCAG-AA-Textkontrast (min. 4.5:1) für alle Akzentfarben auf kleiner Schrift – dafür wurden Terrakotta- und Meerton-Textvarianten extra abgedunkelt, siehe `--farbe-terrakotta-text` / `--farbe-meer-text` in `css/style.css`
- Für das Vorschau-Panel wurde der Kontrast separat für beide Hintergrundzustände (helle und dunkle Zone der Hero-Szene) rechnerisch geprüft, da der Glas-Hintergrund je nach Position unterschiedlich hell wirkt – daraus entstand die Variante `.vorschau-panel--dunkel` mit hellerer Schrift
- Sichtbare Fokus-Indikatoren (`:focus-visible`) auf Links, Buttons und dem Vorschau-Panel
- Vorschau-Panel ist vollständig per Tastatur bedienbar (Tab, Escape) und für Screenreader als Dialog-ähnlicher Bereich mit `aria-hidden`/`inert` korrekt aus- und eingeblendet

**Refactoring**
- Startseite wurde nach Rückmeldung vollständig umgebaut: von einer Grid-Navigation unter einem Bild zu absolut positionierten Windsurfern direkt auf der Wellenszene (Figma-genaue Positionswerte), inkl. Neugestaltung des Vorschau-Panels von einer Seitenleiste zu einer schwebenden Karte mit Weichzeichner-Hintergrund
- Vorschau-Panel zweimal überarbeitet: zunächst feste Position oben rechts, dann dynamische Positionierung neben dem jeweils angeklickten Windsurfer samt Kontrastanpassung für helle/dunkle Zone
- Über mich umstrukturiert: tabellarischer Werdegang/Studium/Zertifikate entfernt, Inhalte stattdessen auf thematische Glas-Karten (Foto, Apps, Arbeitsweise, Sprachen, Warum Tarifa) verteilt, nach eigenem Figma-Kartenentwurf
- Impressum von sechs einzelnen Karten zu einer zusammenhängenden Karte vereinfacht
- Projekte- und Blog-Seite von Platzhalterinhalten auf vollständige, selbst verfasste Inhalte (vier Projekte inkl. Case Study, fünf Blogartikel) umgestellt, inkl. Bildmaterial
- Fehlender Google-Fonts-Import nachträglich ergänzt (CSS-Variablen verwiesen bereits auf die Schriften, ohne dass sie geladen wurden)
- Textkontrast-Fix für zwei Akzentfarben, die bei kleiner Schrift unter dem WCAG-AA-Richtwert lagen

**Test-Werkzeuge**
- Manuelles responsives Testen über mehrere feste Breiten (360/375/414/768/900/1200/1440/1920px) sowie volle Seiten-Screenshots zur Kontrolle auf abgeschnittene oder überlappende Inhalte
- Automatisierte Kontrastprüfung der Textfarben gegen die Hintergrundfarben nach der WCAG-Formel (relative Luminanz, Kontrastverhältnis)
- Tastatur-Testlauf des Sprunglinks und des Vorschau-Panels (Tab-Reihenfolge, Fokus-Rückgabe, Escape)

**Externe Bibliotheken**
- Keine CSS- oder JS-Frameworks/Bibliotheken – nur Google Fonts als externe Ressource

**Git-Workflow**
- Commits nach [Conventional Commits](https://www.conventionalcommits.org/) (`feat`, `style`, `fix`, `refactor`, `docs`, `ci`)
- In der Konzeptionsphase mit Feature-Branches gearbeitet (`feature/startseite`, `feature/unterseiten`, `feature/szene-und-favicon`, `feature/barrierefreiheit`, `feature/basis-styles`, `ci/github-pages`), jeweils per Merge-Commit in `main` zusammengeführt
- In der Erarbeitungs- und Finalisierungsphase direkt auf `main` committet, dafür in kleine, inhaltlich abgeschlossene Schritte aufgeteilt
