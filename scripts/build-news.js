// Lädt die News einmal und schreibt sie nach public/news.json.
// Läuft in der GitHub Action (alle 10 Minuten) und kann lokal mit `npm run build` gestartet werden.

const fs = require("node:fs");
const path = require("node:path");
const { loadNews } = require("../lib/news");

(async () => {
  const data = await loadNews();
  const out = path.join(__dirname, "..", "public", "news.json");
  fs.writeFileSync(out, JSON.stringify(data));
  const counts = data.articles.reduce((c, a) => ((c[a.sourceName] = (c[a.sourceName] || 0) + 1), c), {});
  console.log(`${data.articles.length} Artikel geschrieben`, counts);
  if (data.errors.length) console.warn("Fehler:", data.errors);
  if (!data.articles.length) process.exit(1); // nichts veröffentlichen, wenn alle Quellen ausfallen
})();
