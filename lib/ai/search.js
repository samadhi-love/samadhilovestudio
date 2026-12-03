// Word search over the library's passages (BM25, the standard ranking used by search engines).
// Stage 1 uses it on its own; from Stage 2 it becomes the "exact words" half of the guide's hybrid search,
// beside search by meaning. No outside service and no cost.

const STOP = new Set(("a an and are as at be but by for from has have he her his i if in into is it its me my no not of on or our she so " +
  "than that the their them then there these they this to too us was we were what when where which who why will with you your " +
  "do does did can could would should shall may might must about over also just only very more most such each every any all").split(" "));

export function words(text) {
  return String(text || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/['’]s\b/g, "").split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1 && !STOP.has(w));
}

// Builds the index once per library version.
export function makeIndex(passages) {
  const docs = passages.map((p) => {
    // The teaching's title and the passage heading count twice: they say what the passage is about.
    const terms = [...words(p.text), ...words(p.title), ...words(p.title), ...words(p.heading), ...words(p.heading)];
    const tf = new Map();
    for (const t of terms) tf.set(t, (tf.get(t) || 0) + 1);
    return { p, tf, len: terms.length };
  });
  const df = new Map();
  for (const d of docs) for (const t of d.tf.keys()) df.set(t, (df.get(t) || 0) + 1);
  const avg = docs.reduce((n, d) => n + d.len, 0) / Math.max(1, docs.length);
  return { docs, df, avg, n: docs.length };
}

const K1 = 1.4, B = 0.75;

// The best passages for a question, at most one or two per teaching so many teachings can speak.
export function searchIndex(index, query, { limit = 8, perTeaching = 2 } = {}) {
  const q = [...new Set(words(query))];
  if (!q.length) return [];
  const scored = [];
  for (const d of index.docs) {
    let score = 0, hits = 0;
    for (const t of q) {
      const f = d.tf.get(t);
      if (!f) continue;
      hits++;
      const idf = Math.log(1 + (index.n - index.df.get(t) + 0.5) / (index.df.get(t) + 0.5));
      score += idf * (f * (K1 + 1)) / (f + K1 * (1 - B + B * d.len / index.avg));
    }
    if (score > 0) scored.push({ passage: d.p, score: score * (0.6 + 0.4 * hits / q.length) });
  }
  scored.sort((a, b) => b.score - a.score);
  const per = new Map(), out = [];
  for (const s of scored) {
    const n = per.get(s.passage.slug) || 0;
    if (n >= perTeaching) continue;
    per.set(s.passage.slug, n + 1);
    out.push(s);
    if (out.length >= limit) break;
  }
  return out;
}
