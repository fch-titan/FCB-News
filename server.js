// Lokaler Entwicklungs-Server: liefert die Seite aus public/ und erzeugt
// /news.json bei jedem Abruf frisch (max. alle 5 Minuten).
// Online (GitHub Pages) übernimmt das die GitHub Action mit scripts/build-news.js.

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { loadNews } = require("./lib/news");

const PORT = process.env.PORT || 3000;
const CACHE_MS = 5 * 60 * 1000;
const PUBLIC = path.join(__dirname, "public");
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".css": "text/css",
  ".js": "text/javascript",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

let cache = { at: 0, data: null };

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/news.json") {
      try {
        if (!cache.data || Date.now() - cache.at > CACHE_MS) cache = { at: Date.now(), data: await loadNews() };
        res.writeHead(200, { "Content-Type": TYPES[".json"], "Cache-Control": "no-store" });
        res.end(JSON.stringify(cache.data));
      } catch (e) {
        res.writeHead(500, { "Content-Type": TYPES[".json"] });
        res.end(JSON.stringify({ error: e.message }));
      }
      return;
    }
    const file = path.join(PUBLIC, url.pathname === "/" ? "index.html" : path.normalize(url.pathname));
    if (!file.startsWith(PUBLIC)) return res.writeHead(403).end();
    fs.readFile(file, (err, buf) => {
      if (err) return res.writeHead(404).end("Nicht gefunden");
      res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
      res.end(buf);
    });
  })
  .listen(PORT, () => console.log(`FC Bayern News läuft auf http://localhost:${PORT}`));
