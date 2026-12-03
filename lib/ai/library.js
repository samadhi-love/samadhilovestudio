// The Knowledge Library (Spiritual AI, Stage 1).
// Built from the site's own teachings, every time, so the website stays the one source of truth:
//   teachings  one record per teaching: where it lives, its tab and family, its sources, a fingerprint
//   passages   each teaching cut into short passages by its headings, for search and, later, the guide's answers
//   graph      the knowledge map: teachings, tabs, families and sources, and how they connect
// Nothing here changes a page. It only reads the teachings and the owner's published posts.
import { createHash } from "node:crypto";

const sha = (text) => createHash("sha256").update(text).digest("hex");
const MAX_PASSAGE = 1200;

// Markdown to plain text: drops the {{picture}} tokens and markup, keeps the words.
export function plainText(md) {
  return String(md || "")
    .replace(/\{\{[a-z0-9-]+\}\}/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s*\|?\s*-{3,}.*$/gm, " ")
    .replace(/\|/g, " ")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/\\$/gm, "")
    .replace(/[*_`~]+/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// The "## Sources" section of a teaching: each line, and every web link in it.
export function sourcesOf(md) {
  const m = /^## Sources[^\n]*\n([\s\S]*?)(?=^## |\s*$(?![\s\S]))/m.exec(String(md || ""));
  if (!m) return [];
  return m[1].split("\n").map((l) => l.replace(/^\s*[-*]\s*/, "").trim()).filter(Boolean).map((line) => {
    const links = [...line.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)].map((x) => ({ text: x[1], url: x[2] }));
    return { text: plainText(line), links };
  });
}

// Links from one teaching to another (/teachings/<slug>), in the order they appear.
export function teachingLinks(md) {
  return [...new Set([...String(md || "").matchAll(/\]\(\/teachings\/([a-z0-9-]+)\)/g)].map((x) => x[1]))];
}

// Cuts a teaching into passages at its "## " headings; long sections are cut again between paragraphs.
// A section called "Samadhi's view" is marked as his own view; "Sources" is kept apart, not as a passage.
export function passagesOf(slug, title, md) {
  const out = [];
  const sections = [];
  let heading = "", lines = [];
  for (const line of String(md || "").split("\n")) {
    const h = /^## (.+)$/.exec(line);
    if (h) { sections.push([heading, lines.join("\n")]); heading = h[1].trim(); lines = []; } else lines.push(line);
  }
  sections.push([heading, lines.join("\n")]);
  for (const [head, body] of sections) {
    if (/^(sources( and reading)?|related teachings)$/i.test(head)) continue; // sources are kept on the teaching; related links are in the knowledge map
    const label = /samadhi'?s view/i.test(head) ? "samadhi-view" : "teaching";
    let chunk = "";
    const flush = () => {
      const text = chunk.trim();
      if (text.length > 20) out.push({ id: `${slug}#${out.length + 1}`, slug, title, heading: head || title, label, text });
      chunk = "";
    };
    for (const para of plainText(body).split(/\n\n+/)) {
      if (chunk && chunk.length + para.length + 2 > MAX_PASSAGE) flush();
      chunk += (chunk ? "\n\n" : "") + para;
      while (chunk.length > MAX_PASSAGE * 1.5) { // one very long paragraph: cut at a sentence end
        const cut = chunk.lastIndexOf(". ", MAX_PASSAGE);
        const at = cut > 200 ? cut + 1 : MAX_PASSAGE;
        const rest = chunk.slice(at).trim();
        chunk = chunk.slice(0, at);
        flush();
        chunk = rest;
      }
    }
    flush();
  }
  return out;
}

const domainOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };

// Builds the whole library from the Library tabs (`categories`), the seven families, and the owner's published teachings.
export function buildLibrary({ categories, families, posts = [] }) {
  const familyOf = new Map();
  for (const f of families) for (const tab of f.tabs) familyOf.set(tab, f);
  const teachings = [];
  const passages = [];
  const nodes = new Map();
  const edges = [];
  const addNode = (id, type, label, extra = {}) => { if (!nodes.has(id)) nodes.set(id, { id, type, label, ...extra }); };
  const seen = new Set();
  const edge = (from, to, rel) => { const k = `${from}|${to}|${rel}`; if (!seen.has(k)) { seen.add(k); edges.push({ from, to, rel }); } };

  for (const f of families) addNode(`family:${f.id}`, "family", f.label);
  const add = (item, tab, origin) => {
    const fam = familyOf.get(tab.id);
    const body = String(item.body || "");
    const record = {
      id: `${origin}:${item.slug}`, slug: item.slug, url: `/teachings/${item.slug}`, title: item.title, tag: item.tag || "",
      summary: item.summary || "", tab: { id: tab.id, label: tab.label }, family: fam ? { id: fam.id, label: fam.label } : null,
      origin, lang: item.lang || "en", sources: sourcesOf(body), links: teachingLinks(body),
      words: plainText(body).split(/\s+/).filter(Boolean).length, hash: sha(`${item.title}\n${body}`),
    };
    teachings.push(record);
    passages.push(...passagesOf(item.slug, item.title, body));
    addNode(`tab:${tab.id}`, "tab", tab.label);
    if (fam) edge(`tab:${tab.id}`, `family:${fam.id}`, "in");
    addNode(`teaching:${item.slug}`, "teaching", item.title, { url: record.url });
    edge(`teaching:${item.slug}`, `tab:${tab.id}`, "in");
  };
  for (const c of categories) for (const item of c.items) add(item, c, "site");
  const tabById = new Map(categories.map((c) => [c.id, c]));
  for (const p of posts) {
    if (p.kind !== "teaching" || p.status !== "published" || !p.slug) continue;
    const tab = tabById.get(p.tab) || { id: p.lang === "ar" ? "arabic" : "owner", label: p.lang === "ar" ? "Arabic" : "Samadhi's posts" };
    add({ slug: p.slug, title: p.title, tag: "New", summary: p.summary, body: p.body, lang: p.lang }, tab, "owner");
  }

  const known = new Set(teachings.map((t) => t.slug));
  for (const t of teachings) {
    for (const to of t.links) if (known.has(to) && to !== t.slug) edge(`teaching:${t.slug}`, `teaching:${to}`, "links-to");
    for (const s of t.sources) for (const l of s.links) {
      const d = domainOf(l.url);
      if (!d) continue;
      addNode(`source:${d}`, "source", d);
      edge(`teaching:${t.slug}`, `source:${d}`, "cites");
    }
  }

  const linkCount = edges.filter((e) => e.rel === "links-to").length;
  const sourceLines = teachings.reduce((n, t) => n + t.sources.length, 0);
  const stats = {
    teachings: teachings.length, passages: passages.length, tabs: categories.length, families: families.length,
    withSources: teachings.filter((t) => t.sources.length).length, sourceLines, sourceSites: [...nodes.values()].filter((n) => n.type === "source").length,
    links: linkCount, words: teachings.reduce((n, t) => n + t.words, 0), samadhiViews: passages.filter((p) => p.label === "samadhi-view").length,
  };
  const version = sha(teachings.map((t) => `${t.id}:${t.hash}`).join("\n")).slice(0, 16);
  return { kind: "samadhi-love-knowledge-library", format: 1, version, built: new Date().toISOString(), stats, teachings, passages, graph: { nodes: [...nodes.values()], edges } };
}

// What changed between two libraries (by teaching fingerprint): added, changed and removed teachings.
export function compareLibraries(before, after) {
  const old = new Map((before?.teachings || []).map((t) => [t.id, t.hash]));
  const now = new Map((after?.teachings || []).map((t) => [t.id, t.hash]));
  const added = [], changed = [], removed = [];
  for (const [id, hash] of now) { if (!old.has(id)) added.push(id); else if (old.get(id) !== hash) changed.push(id); }
  for (const id of old.keys()) if (!now.has(id)) removed.push(id);
  return { added, changed, removed };
}

// The teachings most connected in the knowledge map (links in and out), for the owner's overview.
export function mostConnected(library, n = 8) {
  const count = new Map();
  for (const e of library.graph.edges) if (e.rel === "links-to") { count.set(e.from, (count.get(e.from) || 0) + 1); count.set(e.to, (count.get(e.to) || 0) + 1); }
  const byId = new Map(library.graph.nodes.map((x) => [x.id, x]));
  return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([id, links]) => ({ ...byId.get(id), links }));
}
