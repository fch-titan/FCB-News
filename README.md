# FC Bayern News

Zeigt die aktuellsten FC-Bayern-Artikel aus **BILD**, **SPORT BILD** und **kicker** auf einer Seite – optimiert fürs iPhone, inklusive Homescreen-App.

## Online (GitHub Pages)

Die GitHub Action `.github/workflows/deploy.yml` lädt alle 10 Minuten die Feeds, schreibt sie nach `public/news.json` und veröffentlicht den Ordner `public/` auf GitHub Pages. Manuell starten: Tab **Actions → „News laden & veröffentlichen“ → Run workflow**.

Hinweis: GitHub pausiert geplante Läufe, wenn im Repository 60 Tage lang nichts passiert ist – dann im Actions-Tab wieder aktivieren.

### Aufs iPhone holen

1. Die Pages-Adresse in **Safari** öffnen
2. Teilen-Symbol → **Zum Home-Bildschirm**
3. Die Seite startet danach wie eine App im Vollbild; zum Aktualisieren nach unten ziehen.

## Lokal starten

Voraussetzung: Node.js 18 oder neuer (keine weiteren Pakete nötig).

```bash
npm start
```

Dann http://localhost:3000 öffnen.

## Aufbau

- `lib/news.js` – lädt die RSS-Feeds und filtert auf den FC Bayern
  - kicker: eigener Team-Feed des FC Bayern
  - BILD / SPORT BILD: Bundesliga- und Fußball-Feeds, gefiltert nach der Kategorie „FC Bayern München“ bzw. Bayern im Titel/Teaser
- `scripts/build-news.js` – schreibt `public/news.json` (für GitHub Pages)
- `server.js` – lokaler Server, erzeugt `news.json` live
- `public/` – die Webseite (HTML, Icons, Manifest)

Weitere Quellen lassen sich in `lib/news.js` im Array `SOURCES` ergänzen.
