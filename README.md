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
│   └── img/            SVG-Grafiken aus dem Figma-Entwurf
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
- Basis (< 600px): einspaltiges Layout, Startseiten-Navigation rückt an die Ränder, Koordinaten-Text im Hero ausgeblendet, Tabellen horizontal scrollbar statt gequetscht
- 600px: Kopfzeile stellt Wortmarke/Tagline und Navigation nebeneinander statt untereinander; Projekt-/Blogkarten zweispaltig
- 900px: mehr Innenabstand im Hauptbereich
- 1200px: Projektkarten dreispaltig, Inhaltsbreite auf 72rem begrenzt
- Zusätzlich ein eigener Breakpoint bei 700px für die Hero-Szene (Vorschau-Panel wechselt von Bottom-Sheet zu Seitenkarte)
- Getestet von 360px bis 1920px Fensterbreite, keine horizontalen Scrollbalken oder abgeschnittenen Inhalte

**Layout-Techniken**
- Flexbox für Kopf-/Fußzeile und die Hauptnavigation der Unterseiten
- CSS Grid für Projekt- und Blogkarten (`.karten-grid`)
- Absolute Positionierung mit `clamp()`-Größen für die Windsurfer-Navigation auf der Startseite (eigene Vollbild-Szene, kein Grid/Flexbox-Kontext nötig)
- CSS-Variablen (`:root`) für Farben, Schriften und Layout-Maße
- `color-mix()` für transparente Hover-Flächen

**Interaktionsmöglichkeiten & Animation (JavaScript)**
- `js/vorschau.js`: Klick auf einen Windsurfer öffnet ein Vorschau-Panel (Kurztext + Link zur vollständigen Unterseite) statt sofort wegzunavigieren
- Progressive Enhancement: Die Navigation besteht aus echten `<a href>`-Links; ohne JavaScript funktioniert sie normal, nur ohne das Panel
- Deep-Linking über URL-Hash (z. B. `index.html#projekte` öffnet das Panel direkt)
- Fokus-Management: Fokus wandert beim Öffnen zum Schließen-Button, beim Schließen zurück zum auslösenden Link; Escape und Klick auf das transparente Overlay schließen das Panel
- `inert`-Attribut hält das geschlossene Panel aus Tab-Reihenfolge und Screenreader-Baum heraus
- CSS-Transitions für das Ein-/Ausblenden des Panels (Opacity/Transform) und für Hover-/Fokus-Zustände (Windsurfer heben sich beim Hover an); `prefers-reduced-motion: reduce` deaktiviert die Übergänge
- Keine externen JS-Bibliotheken – reines Vanilla JavaScript (ca. 60 Zeilen)

**HTML- und CSS-Features**
- Semantisches HTML: `header`, `nav`, `main`, `footer`, `article`, `section`, `address`, `table`/`caption`/`scope`, `time[datetime]`
- Sprunglink (`.sprunglink`) mit `tabindex="-1"` auf dem Ziel, damit der Tastaturfokus beim Aktivieren wirklich wechselt
- `aria-label` auf der Navigation, `aria-current="page"` für den aktiven Menüpunkt, `aria-labelledby` zur Verknüpfung von Abschnitten mit ihrer Überschrift
- Alternativtexte: dekorative Bilder (`alt=""`, teils zusätzlich `aria-hidden="true"`), Tabellenbeschriftung über `<caption>`
- Google Fonts (Cormorant Garamond, Karla) über `<link>`-Einbindung mit `preconnect`

**Barrierefreiheit (WCAG 2.1 / WAI-ARIA)**
- Sprunglink mit echtem Fokuswechsel (siehe oben)
- WCAG-AA-Textkontrast (min. 4.5:1) für alle Akzentfarben auf kleiner Schrift – dafür wurden Terrakotta- und Meerton-Textvarianten extra abgedunkelt, siehe `--farbe-terrakotta-text` / `--farbe-meer-text` in `css/style.css`
- Sichtbare Fokus-Indikatoren (`:focus-visible`) auf Links, Buttons und dem Vorschau-Panel
- Vorschau-Panel ist vollständig per Tastatur bedienbar (Tab, Escape) und für Screenreader als Dialog-ähnlicher Bereich mit `aria-hidden`/`inert` korrekt aus- und eingeblendet
- Tabellen horizontal scrollbar statt gequetscht auf schmalen Bildschirmen, damit Inhalte nicht unlesbar werden

**Refactoring**
- Startseite wurde nach Rückmeldung vollständig umgebaut: von einer Grid-Navigation unter einem Bild zu absolut positionierten Windsurfern direkt auf der Wellenszene (Figma-genaue Positionswerte), inkl. Neugestaltung des Vorschau-Panels von einer Seitenleiste zu einer schwebenden Karte mit Weichzeichner-Hintergrund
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
