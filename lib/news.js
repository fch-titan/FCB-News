// Lädt die RSS-Feeds von BILD, SPORT BILD und kicker und filtert auf den FC Bayern.

const SOURCES = [
  {
    id: "kicker",
    name: "kicker",
    // Eigener Team-Feed: alles darin betrifft den FC Bayern
    feeds: ["https://newsfeed.kicker.de/team/fc-bayern-muenchen"],
    filter: false,
  },
  {
    id: "bild",
    name: "BILD",
    feeds: ["https://www.bild.de/feed/bundesliga.xml", "https://www.bild.de/feed/sport.xml"],
    filter: true,
  },
  {
    id: "sportbild",
    name: "SPORT BILD",
    feeds: [
      "https://sportbild.bild.de/rss/vw-bundesliga-artikel/vw-bundesliga-artikel-45028194,sort=1,view=rss2.sport.xml",
      "https://sportbild.bild.de/rss/vw-fussball/vw-fussball-45036878,sort=1,view=rss2.sport.xml",
    ],
    filter: true,
  },
];

// ---------- RSS-Parsing (bewusst schlank, reicht für diese Feeds) ----------

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decode(text) {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
    .replace(/<[^>]+>/g, "") // HTML in Beschreibungen entfernen
    .trim();
}

function tag(xml, name) {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1]) : "";
}

function tags(xml, name) {
  return [...xml.matchAll(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "g"))].map((m) => decode(m[1]));
}

function image(xml) {
  // Nur echte Bilder nehmen – bei Video-Artikeln ist das erste media:content ein Video-Stream
  const media = [...xml.matchAll(/<(?:media:content|enclosure)\b[^>]*>/g)].map((m) => m[0]);
  const img = media.find((t) => /(type="image|medium="image)/.test(t));
  const thumb = xml.match(/<media:thumbnail[^>]*url="([^"]+)"/);
  const url = img ? img.match(/url="([^"]+)"/)?.[1] : thumb?.[1];
  return url ? url.replace(/&amp;/g, "&").replace(/\?w=\d+$/, "?w=640") : null;
}

function parseDate(text) {
  // BILD liefert "CET"/"CEST", was JavaScript nicht kennt
  const d = new Date(text.replace(/\bCEST\b/, "+0200").replace(/\bCET\b/, "+0100"));
  return isNaN(d) ? new Date(0).toISOString() : d.toISOString();
}

function parseItems(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, it]) => ({
    title: tag(it, "title"),
    link: tag(it, "link").replace(/#omrss$/, ""),
    description: tag(it, "description"),
    categories: tags(it, "category"),
    date: parseDate(tag(it, "pubDate")),
    image: image(it),
    premium: /<bild:premium>true<\/bild:premium>/.test(it),
  }));
}

function isBayern(item) {
  if (item.categories.some((c) => /FC Bayern|Bayern München/i.test(c))) return true;
  return /FC Bayern|Bayern München|Bayern-(Star|Boss|Trainer|Profi|Coach|Kapitän)/i.test(`${item.title} ${item.description}`);
}

// ---------- Laden + Cache ----------

async function fetchFeed(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (FCB-News-Reader)" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`${res.status} bei ${url}`);
  return res.text();
}

async function loadNews() {
  const errors = [];
  const results = await Promise.all(
    SOURCES.map(async (src) => {
      const lists = await Promise.all(
        src.feeds.map((url) =>
          fetchFeed(url)
            .then(parseItems)
            .catch((e) => {
              errors.push({ source: src.name, message: e.message });
              return [];
            })
        )
      );
      return lists.flat().filter((it) => !src.filter || isBayern(it)).map((it) => ({ ...it, source: src.id, sourceName: src.name }));
    })
  );

  // Doppelte Artikel (gleicher Link oder gleicher Titel derselben Quelle) entfernen
  const seen = new Set();
  const isNew = (a) => {
    const keys = [a.link, `${a.source}|${a.title}`];
    if (keys.some((k) => seen.has(k))) return false;
    keys.forEach((k) => seen.add(k));
    return true;
  };
  const articles = results
    .flat()
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((a) => a.link && isNew(a))
    .sort((a, b) => b.date.localeCompare(a.date));

  return { updated: new Date().toISOString(), articles, errors };
}

module.exports = { loadNews, SOURCES };
