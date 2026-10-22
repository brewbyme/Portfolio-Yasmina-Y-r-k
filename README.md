# Portfolio Yasmina Yürük

Persönlicher Webauftritt im Rahmen des Kurses **Projekt: Web-Programmierung (DLBUXPWP01)** an der IU Internationale Hochschule.

## Konzept

Die Website ist die erste Version meines Portfolios als Product Owner und Senior Designerin. Sie zeigt meine Projekte, Erfahrungen und meine gestalterische Arbeitsweise und richtet sich an potenzielle Interessent:innen sowie an Menschen, die Inspiration rund um Produktdesign suchen.

Die Gestaltung ist von Tarifa inspiriert. Windsurfen und die Bewegung der Wellen bilden die Grundlage der Gestaltungsidee. Die Wellen ziehen sich als wiederkehrendes visuelles Element durch die Seite.

## Bereiche

- Über mich
- Projekte
- Blog
- Impressum

## Projektstruktur

```
├── index.html          Startseite: Windsurfer-Navigation auf der Wellenszene
├── ueber-mich.html     Über mich, Werdegang, Profile
├── projekte.html       Projekte (3 Platzhalter-Karten zu echten Stationen)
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

Die Website ist rein statisch. Zur Vorschau `index.html` im Browser öffnen oder in Visual Studio Code die Erweiterung Live Preview nutzen.

## Veröffentlichung

Bei jedem Push auf den Branch `main` veröffentlicht ein GitHub-Actions-Workflow die Website als GitHub Page. Einmalig muss dafür im Repository unter **Settings → Pages → Build and deployment** als Quelle **GitHub Actions** ausgewählt werden.

## Stand: Erarbeitungs-/Reflexionsphase

- Semantisches HTML für alle vier Bereiche plus Startseite
- Responsives Layout mit Flexbox (Kopf-/Fußzeile, Navigation) und CSS Grid (Projekt-/Blogkarten),
  drei Breakpoints (600px, 900px, 1200px), getestet von 360px bis 1920px Breite
- Startseite: Windsurfer-Navigation absolut auf der Wellenszene positioniert (nach Figma-Entwurf),
  mit Vorschau-Panel (Kurztext + Link zur Unterseite) als progressive enhancement per JavaScript
- Barrierefreiheit: `lang="de"`, Sprunglink mit echtem Fokuswechsel (`tabindex="-1"`), `aria-label`
  und `aria-current` in der Navigation, Alternativtexte, Tabellenbeschriftung, Fokus-Management und
  `inert` im Vorschau-Panel, WCAG-AA-Textkontrast (min. 4.5:1) für alle Akzentfarben
- Google-Fonts-Einbindung (Cormorant Garamond, Karla)
- Commits nach Conventional Commits (feat/style/fix/refactor/docs)

## Nächste Schritte (Finalisierungsphase)

- Platzhalter-Projektbeschreibungen durch konkrete Fallbeispiele ersetzen
- Ggf. weitere Blogbeiträge
- Feinschliff und Refactoring nach Bedarf
