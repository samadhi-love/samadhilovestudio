// The owner's Spiritual AI page (/owner/ai): the Knowledge Library and the start of the Approval Center.
// Stage 1: no AI service is called and nothing costs money. Every number on this page is counted from the real library.
import { escapeHtml as e } from "../md.js";
import { currentLibrary, readManifest, readHistory, readKnowledge, saveLibrary, changesSinceSave } from "./vault.js";
import { mostConnected } from "./library.js";
import { searchIndex } from "./search.js";

const n = (x) => Number(x || 0).toLocaleString("en-US");
const day = (iso) => (iso ? new Date(iso).toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" }) + " ET" : "");
const has = (name) => Boolean(process.env[name]);
const titleOf = (library, id) => library.teachings.find((t) => t.id === id)?.title || id.replace(/^[a-z]+:/, "");

function stat(label, value, hint = "") {
  return `<div class="ai-stat"><strong>${n(value)}</strong><span>${e(label)}</span>${hint ? `<small>${e(hint)}</small>` : ""}</div>`;
}

function changeList(library, diff) {
  const parts = [];
  if (diff.added.length) parts.push(`<li>New: ${diff.added.slice(0, 12).map((id) => e(titleOf(library, id))).join(", ")}${diff.added.length > 12 ? ` and ${diff.added.length - 12} more` : ""}</li>`);
  if (diff.changed.length) parts.push(`<li>Changed: ${diff.changed.slice(0, 12).map((id) => e(titleOf(library, id))).join(", ")}${diff.changed.length > 12 ? ` and ${diff.changed.length - 12} more` : ""}</li>`);
  if (diff.removed.length) parts.push(`<li>No longer on the site: ${diff.removed.length}</li>`);
  return parts.length ? `<ul>${parts.join("")}</ul>` : "";
}

export async function aiPage({ store, shell, notice, message = "" }) {
  const { library } = currentLibrary();
  const s = library.stats;
  const manifest = store ? await readManifest(store) : null;
  const history = store ? await readHistory(store) : [];
  const knowledge = store ? await readKnowledge(store) : { proposals: [], approved: [] };
  const diff = store && manifest ? await changesSinceSave(store, library) : null;
  const pending = knowledge.proposals.filter((p) => p.status === "waiting");
  const storeNote = store ? "" : notice("App Storage is not reachable, so the library can be viewed but not saved.", "warn");

  const saved = !manifest
    ? `<p>The library has not been saved yet. Saving keeps a copy in App Storage and a dated backup, and checks both.</p>`
    : diff && (diff.added.length || diff.changed.length || diff.removed.length)
      ? `<p>Last saved ${e(day(manifest.saved))}. <strong>The site has changed since then</strong>:</p>${changeList(library, diff)}`
      : `<p>Last saved ${e(day(manifest.saved))}. <strong>Up to date</strong> with the site. Backup: <code>${e(manifest.backup)}</code></p>`;

  const families = library.graph.nodes.filter((x) => x.type === "family").map((f) => {
    const tabs = library.graph.edges.filter((x) => x.rel === "in" && x.to === f.id).length;
    const count = library.teachings.filter((t) => t.family && `family:${t.family.id}` === f.id).length;
    return `<li><strong>${e(f.label)}</strong>: ${n(tabs)} tabs, ${n(count)} teachings</li>`;
  }).join("");
  const connected = mostConnected(library).map((x) => `<li><a href="${e(x.url)}" target="_blank" rel="noopener">${e(x.label)}</a> <small>${n(x.links)} links</small></li>`).join("");
  const past = history.slice(0, 8).map((h) => `<li>${e(day(h.saved))}: ${n(h.stats?.teachings)} teachings${h.first ? " (first save)" : `, ${n(h.added?.length)} new, ${n(h.changed?.length)} changed, ${n(h.removed?.length)} removed`}${h.problems?.length ? ' <strong class="warn-text">backup check failed</strong>' : ""}</li>`).join("");

  return shell("Spiritual AI", `<p><a href="/owner">← Owner page</a></p>
<h1>Spiritual AI</h1>
<p class="lead">Stage 1: the Knowledge Library. Every teaching on your site, cut into passages and joined in a knowledge map. Your pages are only read, never changed.</p>
${notice(message)}${storeNote}
<section class="ai-card"><h2>Status</h2>
<ul class="ai-status">
<li><span class="state state-published">On</span> Knowledge Library</li>
<li><span class="state state-hidden">Off</span> Visitor guide (Stage 2)</li>
<li><span class="state state-hidden">Off</span> Research team and schedule (Stages 3 and 5)</li>
<li><span class="state state-hidden">Off</span> Daily email (Stage 6)</li>
</ul>
<p>Nothing on this page costs money. Keys for Stage 2, kept in Replit Secrets:
Anthropic <strong>${has("ANTHROPIC_API_KEY") ? "added" : "not added yet"}</strong> ·
Voyage AI <strong>${has("VOYAGE_API_KEY") ? "added" : "not added yet"}</strong></p></section>

<section class="ai-card"><h2>Your Knowledge Library</h2>
<div class="ai-stats">
${stat("teachings", s.teachings)}${stat("passages", s.passages, "short pieces the guide will read")}${stat("Library tabs", s.tabs)}${stat("families", s.families)}
${stat("teachings with sources", s.withSources)}${stat("source lines", s.sourceLines)}${stat("source websites", s.sourceSites)}
${stat("links between teachings", s.links)}${stat("words", s.words)}${stat("\"Samadhi's view\" passages", s.samadhiViews)}
</div>
${saved}
<div class="owner-buttons">
<form method="post" action="/owner/ai/save"><button class="btn btn-gold" type="submit"${store ? "" : " disabled"}>Save library now</button></form>
<a class="btn btn-ghost" href="/owner/ai/library.json">Download the whole library</a></div></section>

<section class="ai-card"><h2>Test the library</h2>
<p>Search your teachings the way the guide will find them. Stage 1 matches words; Stage 2 adds search by meaning.</p>
<form class="search-form" method="get" action="/owner/ai/search" role="search"><label for="ai-q" class="sr-only">Search the library</label>
<input id="ai-q" type="search" name="q" placeholder="For example: silver cord, violet flame, Pleiadians" required><button class="btn btn-gold" type="submit">Search</button></form></section>

<section class="ai-card"><h2>Approval Center</h2>
<p><strong>${n(pending.length)}</strong> proposal${pending.length === 1 ? "" : "s"} waiting · <strong>${n(knowledge.approved.length)}</strong> approved.</p>
${pending.length ? `<ul class="owner-list">${pending.map((p) => `<li class="owner-item"><div><strong>${e(p.title)}</strong><small>${e(p.tradition || "")}</small></div></li>`).join("")}</ul>`
    : `<p class="owner-empty">Nothing is waiting. Research proposals start arriving here in Stage 3, and nothing joins the library without your yes.</p>`}</section>

<section class="ai-card"><h2>Knowledge map</h2>
<p>${n(library.graph.nodes.length)} points joined by ${n(library.graph.edges.length)} connections: teachings, tabs, families and the websites your sources come from.</p>
<h3>The seven families</h3><ul>${families}</ul>
<h3>Most connected teachings</h3><ol>${connected}</ol></section>

${past ? `<section class="ai-card"><h2>Save history</h2><ul>${past}</ul></section>` : ""}`);
}

export function aiSearchPage({ shell, query }) {
  const { library, index } = currentLibrary();
  const results = searchIndex(index, query, { limit: 10 });
  const list = results.map(({ passage: p }) => {
    const t = library.teachings.find((x) => x.slug === p.slug);
    const snippet = p.text.length > 320 ? p.text.slice(0, 317) + "…" : p.text;
    return `<li class="ai-hit"><a href="/teachings/${e(p.slug)}" target="_blank" rel="noopener"><strong>${e(p.title)}</strong></a>
<small>${e(t?.tab?.label || "")} · ${e(p.heading)}${p.label === "samadhi-view" ? " · Samadhi's view" : ""}${t?.sources?.length ? ` · ${n(t.sources.length)} sources` : ""}</small>
<p>${e(snippet)}</p></li>`;
  }).join("");
  return shell("Search the library", `<p><a href="/owner/ai">← Spiritual AI</a></p><h1>Search the library</h1>
<form class="search-form" method="get" action="/owner/ai/search" role="search"><label for="ai-q" class="sr-only">Search the library</label>
<input id="ai-q" type="search" name="q" value="${e(query)}" required><button class="btn btn-gold" type="submit">Search</button></form>
${list ? `<p>${n(results.length)} best passages for <strong>${e(query)}</strong>:</p><ol class="ai-hits">${list}</ol>` : `<p class="owner-empty">No passages match those words yet. In Stage 2 the guide also searches by meaning, and questions like this one become research tasks.</p>`}`);
}

export async function aiSave(store) {
  if (!store) throw new Error("App Storage is not set up");
  const { library } = currentLibrary();
  const r = await saveLibrary(store, library);
  if (r.problems.length) return "Saved, but the backup check failed. Please try again.";
  if (r.first) return `Library saved for the first time: ${n(library.stats.teachings)} teachings, with a checked backup.`;
  const { added, changed, removed } = r.diff;
  return `Library saved with a checked backup: ${n(added.length)} new, ${n(changed.length)} changed, ${n(removed.length)} removed.`;
}

export function libraryDownload() {
  const { library } = currentLibrary();
  return JSON.stringify({ ...library, note: "SAMADHI LOVE Knowledge Library. Plain JSON: it can be opened anywhere and used with any AI provider." }, null, 1);
}
