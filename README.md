# Portfolio Yasmina Yürük

Persönlicher Webauftritt im Rahmen des Kurses **Projekt: Web-Programmierung (DLBUXPWP01)** an der IU Internationale Hochschule.

## Konzept

Die Website ist mein Portfolio als Product Designerin. Sie zeigt mich als Designerin, ausgewählte Projekte und meine gestalterische Arbeitsweise und richtet sich an potenzielle Interessent:innen sowie an Menschen, die Inspiration rund um Produktdesign suchen.

Die Gestaltung ist von Tarifa inspiriert. Windsurfen und die Bewegung der Wellen bilden die Grundlage der Gestaltungsidee. Die Wellen ziehen sich als wiederkehrendes visuelles Element durch die Seite, auf der Startseite löst sich ein Windsurfer aus Lichtpunkten in Gischt auf, und aus denselben Punkten entstehen nacheinander die Projekte.

## Bereiche

- **Startseite** – 3D-Meer mit Sonne; ein Windsurfer aus Lichtpunkten verwandelt sich nacheinander in die Projekte und zurück, weiter draußen fahren zwei kleine Surfer. Der Hintergrund zeigt Tarifa von Valdevaqueros aus: La Peña, Windräder, Isla de las Palomas mit Leuchtturm und Dschebel Musa in Marokko (`himmel.svg` und `berge.svg`). Die Silhouetten sind aus Höhendaten berechnet (Terrain Tiles: SRTM, EU-DEM; © Mapzen und Datenquellen)
- **Über mich** – der Surfer verwandelt sich in das Porträt; darunter eine Karte der Meerenge bei Tarifa (`landkarte.svg`, Höhenlinien aus denselben Höhendaten, die Linien im Wasser laufen parallel zur Küste und zeigen keine Tiefe), Arbeitsweise, Apps, Sprachen, Kontaktformular
- **Projekte** – RiverFox (Berufsprojekt) sowie The Local und Daily Challenges (eigene Konzepte), dazu das Browserspiel Last Ember, jeweils mit Case Study
- **Blog („Notizen von der Küste“)** – fünf Beiträge zu Produktdesign, Barrierefreiheit und Arbeitsweise
- **Impressum** – gesetzlich vorgeschriebene Angaben
- **404-Seite** – eigene Fehlerseite für unbekannte Adressen

## Projektstruktur

```
├── index.html          Startseite: Projekte auf dem 3D-Meer
├── ueber-mich.html     Über mich, Werkzeuge, Arbeitsweise, Profile
├── projekte.html       Projekte: Übersicht
├── projekt-*.html      Case Studies: RiverFox (heliopas), The Local, Daily Challenges, Last Ember
├── blog.html           Blogbeiträge
├── impressum.html      Impressum
├── 404.html            Fehlerseite (wird von GitHub Pages automatisch ausgeliefert)
├── daily-challenges/   Nutzbare App zum Konzept „Daily Challenges“ (eigenständig, speichert nur im Browser)
├── letzte-glut/        Browserspiel „Last Ember“ (eigenständig, Werte in config.js, Level in level.js, Testmodus mit ?debug=1)
├── css/
│   └── style.css       Stylesheet: Variablen, Layout, Breakpoints, Komponenten
├── js/
│   ├── meer.js         3D-Meer (WebGL2, sonst 2D) auf allen Seiten
│   ├── buehne.js       Surfer verwandelt sich in Projekte (Startseite), Gerät (Case Studies) oder Porträt (Über mich)
│   ├── surfer.js      Windsurfer aus Lichtpunkten
│   ├── kapitel.js      Kapitelleiste der Case Studies
│   ├── laeufer.js     Bewegte Vorführungen bei RiverFox (Video, wechselnde Ansichten)
│   ├── kontakt.js      Validierung des Kontaktformulars
│   ├── farbschema.js   Umschalter für helles/dunkles Farbschema
│   ├── sprache.js      Sprachwahl und Übersetzung der Seiten
│   └── i18n/           Übersetzungen: en.js, pl.js, es.js (Deutsch steht im HTML)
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


**Nach Änderungen an CSS oder JavaScript** die Versionsnummer `?v=…` in den `<link>`- und `<script>`-Verweisen aller HTML-Seiten erhöhen (z. B. auf das aktuelle Datum). GitHub Pages erlaubt Browsern, Dateien 10 Minuten zwischenzuspeichern; ohne neue Versionsnummer zeigt ein Browser sonst neues HTML mit altem Stylesheet. Die Übersetzungsdateien übernehmen die Versionsnummer automatisch von `js/sprache.js`.

## Technologien und Methoden

**Breakpoints** (mobile-first, `min-width`; Gegenstücke mit `max-width` enden bei 599.98px bzw. 699.98px, damit sich die Bereiche nicht überschneiden)
- Basis (< 600px): einspaltiges Layout, Navigation der Unterseiten unter dem Namen, Werkzeugliste einspaltig
- 600px: Kopfzeile stellt Name/Tagline und Navigation nebeneinander, Werkzeugliste zweispaltig
- 700px: Projekt-, Blog- und Kartenpaare zweispaltig (bleiben bis 1920px zweispaltig, wie im Entwurf), Koordinaten-Text eingeblendet, Windsurfer an den Entwurfspositionen
- 900px: höheres Seiten-Banner, mehr Innenabstand im Hauptbereich
- Getestet von 360px bis 1920px Fensterbreite (360/414/600/700/768/900/1024/1280/1440/1920px), keine horizontalen Scrollbalken oder abgeschnittenen Inhalte

**Layout-Techniken**
- Flexbox für Kopf-/Fußzeile und die Hauptnavigation der Unterseiten
- CSS Grid für Projekte (`.werke`), Blogbeiträge (`.notizen`) und Kapitel der Case Studies
- Unterseiten (`.magazin--tief`): oben dieselbe Szene wie auf der Startseite, darunter der Inhalt als tiefes Wasser (`.tief`), in beiden Farbschemata dunkel
- Projekte, Blog und Impressum zeigen die Szene in halber Höhe (`.hero--kurz`), auf der 404-Seite ist der Surfer weit draußen (`.hero--fern`)
- Projektseite: Flächen in Meerestönen, nach unten tiefer, mit Wellenkante (`mask`), die sich beim Scrollen übereinanderschieben (`position: sticky`)
- CSS-Variablen (`:root`) für Farben, Schriften und Layout-Maße

**Interaktionsmöglichkeiten & Animation (JavaScript)**
- Projektbühne (`js/buehne.js`): Es ist immer nur eines zu sehen, Surfer oder Projekt. Dieselben rund 32.000 Punkte aus `js/surfer.js` fliegen über Gischt von einer Form in die nächste, am Ende wird der Bildschirm scharf eingeblendet. Die Projekte wechseln alle 6,5 Sekunden; Zeigen, Tastaturfokus oder Wischen holen eines sofort, ein Klick auf Name oder Bildschirm öffnet die Case Study. Alles liegt im selben WebGL-Raum wie das Meer: Wellen verdecken es, das Wasser spiegelt es. Neues Projekt: ein weiterer `<li>`-Block in `index.html`
- Ohne WebGL2 zeigt die Bühne ein Bild des Geräts
- Progressive Enhancement: Die Navigation besteht aus echten `<a href>`-Links; ohne JavaScript funktioniert sie genauso
- CSS-Transitions für Hover-/Fokus-Zustände (Windsurfer heben sich beim Hover an); `prefers-reduced-motion: reduce` deaktiviert die Übergänge
- **Kontaktformular** (`js/kontakt.js`) auf Über mich: Name, E-Mail, Anliegen (`select`), Nachricht (`textarea`) und Einwilligung (`checkbox`)
  - HTML-Validierung (`required`, `type="email"`, `minlength`/`maxlength`) als Grundlage; ohne JavaScript greift die Browser-Validierung und das `mailto:`-Formular als Rückfall
  - Mit JavaScript eigene deutsche Fehlermeldungen pro Feld: Prüfung beim Verlassen eines Feldes, danach live bei jeder Eingabe; zusätzliche Prüfung auf getrimmten Text (nur Leerzeichen zählen nicht)
  - Fehler werden über `aria-invalid` und `aria-describedby` mit dem Feld verknüpft, eine Statusmeldung (`role="status"`) fasst die Anzahl der Fehler zusammen, der Fokus springt zum ersten fehlerhaften Feld
  - Zeichenzähler für die Nachricht
  - Da die Website statisch ist und keinen Server hat, öffnet ein gültiges Formular das E-Mail-Programm mit vorausgefülltem Betreff und Text (`mailto:` mit `encodeURIComponent`)
- **Feedbackformular** (`js/feedback.js`) auf der Projektseite von Last Ember, verlinkt vom Endbildschirm des Spiels: öffnet ebenfalls das E-Mail-Programm, mit „Text kopieren“ als Ersatz
- **Dunkles Farbschema** (`js/farbschema.js`)
  - Folgt ohne eigene Wahl der Systemeinstellung (`prefers-color-scheme`)
  - Umschalter (Mond/Sonne) auf jeder Seite, Zustand per `aria-pressed`; die Wahl wird in `localStorage` gespeichert und als `data-theme` am `<html>`-Element gesetzt
  - Das Skript steht im `<head>`, damit die Seite beim Laden nicht kurz im falschen Schema aufblitzt; ohne JavaScript bleibt der Umschalter verborgen
  - Umsetzung über CSS-Variablen: Das dunkle Schema überschreibt nur einen Variablenblock (Seite, Text, Akzente, Karten, Panel), Komponenten bleiben unverändert
  - „Nacht in Tarifa“: Startseiten-Szene und Seitenbanner werden per `mix-blend-mode: multiply` dunkel eingefärbt, statt eigene Grafiken zu laden
  - `color-scheme: dark` färbt auch Formularfelder und Scrollleisten passend
- **Weg zurück**: Der Name oben links führt auf allen Unterseiten zur Startseite; Case Studies verlinken direkt auf die anderen Projekte
- **Kartenebenen** (nur CSS): Auf der RiverFox-Seite schalten zwei Radio-Buttons zwischen Kultur und Bewässerung um (`:has(:checked)`)
- **Mehrsprachigkeit** (`js/sprache.js`, `js/i18n/`): Deutsch, Englisch, Polnisch, Spanisch
  - Auswahlliste (DE/EN/PL/ES) neben dem Farbschema-Umschalter auf jeder Seite; ohne eigene Wahl gilt die Browsersprache, sonst Deutsch; die Wahl wird in `localStorage` gespeichert
  - Deutsch bleibt der Originaltext im HTML. Übersetzbare Elemente tragen `data-i18n` (Text), `data-i18n-html` (Text mit Auszeichnung) oder `data-i18n-attr` (z. B. `alt`, `aria-label`, `content` der Meta-Beschreibung); fehlt ein Schlüssel, bleibt der deutsche Text stehen
  - Übersetzungen als JavaScript-Dateien statt JSON, damit die Seiten auch direkt per `file://` funktionieren; geladen wird nur die gewählte Sprache
  - Wechsel ohne Neuladen; `lang` am `<html>`-Element wird mitgesetzt, damit Screenreader die richtige Aussprache wählen. Die Meldungen des Kontaktformulars reagieren auf das Ereignis `sprachwechsel`
  - Damit beim Laden kein deutscher Text aufblitzt, bleibt die Seite unsichtbar, bis die Übersetzung steht (höchstens 2 Sekunden)
- Keine externen JS-Bibliotheken – reines Vanilla JavaScript

**HTML- und CSS-Features**
- Semantisches HTML: `header`, `nav`, `main`, `footer`, `article`, `section`, `address`, `time[datetime]`, `ul`
- Sprunglink (`.sprunglink`) mit `tabindex="-1"` auf dem Ziel, damit der Tastaturfokus beim Aktivieren wirklich wechselt
- `aria-label` auf der Navigation, `aria-current="page"` für den aktiven Menüpunkt, `aria-labelledby` zur Verknüpfung von Abschnitten mit ihrer Überschrift
- Alternativtexte: dekorative Bilder (`alt=""`, teils zusätzlich `aria-hidden="true"`), aussagekräftige Alternativtexte für alle Inhaltsbilder (Porträtfoto, Projekt-Screenshots)
- Google Fonts (Schibsted Grotesk für Titel, Sofia Sans Semi Condensed für Text) über `<link>`-Einbindung mit `preconnect`
- Formular-Elemente: `form`, `label`, `input` (text, email, checkbox), `select`, `textarea`, `button`
- **Druck-Stylesheet** (`@media print`): Banner, Illustration, Navigation, Panel, Umschalter und Formular werden ausgeblendet; schwarz auf weiß ohne Schatten; Karten werden nicht über Seitengrenzen getrennt (`break-inside: avoid`); externe Links werden ausgeschrieben (`attr(href)`); die Startseite druckt als einfache Liste
- **404-Seite** im Stil der Website (Surfer weit draußen auf dem Meer, Links zu allen Bereichen, `noindex`); der Pages-Workflow ergänzt beim Veröffentlichen den Basispfad, damit Design und Links auch unter verschachtelten Adressen funktionieren

**Barrierefreiheit (WCAG 2.1 / WAI-ARIA)**
- Sprunglink mit echtem Fokuswechsel (siehe oben)
- WCAG-AA-Textkontrast (min. 4.5:1) für alle Akzentfarben auf kleiner Schrift – dafür wurden Rot- und Meerton-Textvarianten extra abgedunkelt, siehe `--farbe-terrakotta-text` / `--farbe-meer-text` in `css/style.css`
- Sichtbare Fokus-Indikatoren (`:focus-visible`) auf Links und Buttons
- Kontaktformular: sichtbare Labels, Pflichtfeld-Hinweis, Fehlermeldungen als Text (nicht nur Farbe) und per `aria-describedby` vorgelesen, Touch-Flächen mind. 44 × 44 px
- Dunkles Farbschema: alle Textfarben gegen den dunklen Hintergrund geprüft (Text 16.8:1, Akzente mind. 6.4:1); Umschalter mit Text für Screenreader und `aria-pressed`

**Refactoring**
- Startseite wurde nach Rückmeldung vollständig umgebaut: von einer Grid-Navigation unter einem Bild zu absolut positionierten Windsurfern direkt auf der Wellenszene (Figma-genaue Positionswerte), inkl. Neugestaltung des Vorschau-Panels von einer Seitenleiste zu einer schwebenden Karte mit Weichzeichner-Hintergrund
- Vorschau-Panel mehrfach überarbeitet: erst feste Position oben rechts, dann dynamische Positionierung neben dem angeklickten Windsurfer, schließlich nach dem Abgleich mit dem Entwurf wieder feste Position oben rechts – dadurch entfielen rund 60 Zeilen Positionslogik in JavaScript
- Kopfzeilen-Stile von `header` auf `body > header` eingeschränkt: Vorher griffen sie auch auf Artikel-Header im Blog und die Wortmarke der Startseite
- Breakpoints einheitlich in px statt gemischt px/em
- Farben auf semantische Variablen umgestellt (`--farbe-seite`, `--farbe-akzent`, `--karte-*`, `--panel-*`) als Grundlage für das dunkle Schema; das Bottom-Sheet setzt seitdem nur noch Variablen statt Farben pro Element zu überschreiben
- Über mich umstrukturiert: tabellarischer Werdegang/Studium/Zertifikate entfernt, Inhalte stattdessen auf thematische Glas-Karten (Foto, Apps, Arbeitsweise, Sprachen, Warum Tarifa) verteilt, nach eigenem Figma-Kartenentwurf
- Impressum von sechs einzelnen Karten zu einer zusammenhängenden Karte vereinfacht
- Projekte- und Blog-Seite von Platzhalterinhalten auf vollständige, selbst verfasste Inhalte (vier Projekte inkl. Case Study, fünf Blogartikel) umgestellt, inkl. Bildmaterial
- Fehlender Google-Fonts-Import nachträglich ergänzt (CSS-Variablen verwiesen bereits auf die Schriften, ohne dass sie geladen wurden)
- Textkontrast-Fix für zwei Akzentfarben, die bei kleiner Schrift unter dem WCAG-AA-Richtwert lagen

**Test-Werkzeuge**
- Manuelles responsives Testen über mehrere feste Breiten (360/375/414/768/900/1200/1440/1920px) sowie volle Seiten-Screenshots zur Kontrolle auf abgeschnittene oder überlappende Inhalte
- Automatisierte Kontrastprüfung der Textfarben gegen die Hintergrundfarben nach der WCAG-Formel (relative Luminanz, Kontrastverhältnis)
- Tastatur-Testlauf des Sprunglinks
- Formular-Testfälle: leeres Absenden, ungültige E-Mail, zu kurze Nachricht, nur Leerzeichen, gültige Eingabe
- Breitentest beider Farbschemata (helles und dunkles Schema auf allen Seiten inkl. 404)
- Druckvorschau aller Seiten (PDF-Export im Browser)

**Externe Bibliotheken**
- Keine CSS- oder JS-Frameworks/Bibliotheken – nur Google Fonts als externe Ressource

**Git-Workflow**
- Commits nach [Conventional Commits](https://www.conventionalcommits.org/) (`feat`, `style`, `fix`, `refactor`, `docs`, `ci`)
- In der Konzeptionsphase mit Feature-Branches gearbeitet (`feature/startseite`, `feature/unterseiten`, `feature/szene-und-favicon`, `feature/barrierefreiheit`, `feature/basis-styles`, `ci/github-pages`), jeweils per Merge-Commit in `main` zusammengeführt
- In der Erarbeitungs- und Finalisierungsphase direkt auf `main` committet, dafür in kleine, inhaltlich abgeschlossene Schritte aufgeteilt
