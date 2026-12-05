// The owner's Spiritual AI page (/owner/ai): the Knowledge Library and the start of the Approval Center.
// Stage 1: no AI service is called and nothing costs money. Every number on this page is counted from the real library.
import { escapeHtml as e } from "../md.js";
import { currentLibrary, readManifest, readHistory, readKnowledge, saveLibrary, changesSinceSave } from "./vault.js";
import { mostConnected } from "./library.js";
import { searchIndex } from "./search.js";
import { meaningStatus, buildMeaning, hybridSearch } from "./meaning.js";
import { readAutoStatus, autoMeaningOn } from "./autosync.js";
import { readSettings, readMonth, saveSettings, today } from "./usage.js";
import { recordVersion } from "../metadata.js";
import { readGaps } from "./guide.js";
import { keys } from "./providers.js";
import { researchSections } from "./owner-research.js";
import { scheduleSection } from "./owner-schedule.js";
import { readSchedule } from "./schedule.js";

const n = (x) => Number(x || 0).toLocaleString("en-US");
const day = (iso) => (iso ? new Date(iso).toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" }) + " ET" : "");
const has = (name) => Boolean(process.env[name]);
const usd = (x) => `$${Number(x || 0).toFixed(2)}`;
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
    const meaning = store ? await meaningStatus(store, library) : { ready: 0, total: library.passages.length };
    const auto = store ? await readAutoStatus(store) : null;
    const when = (t) => new Date(t).toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" });
    const autoLine = !autoMeaningOn() ? `<p class="fine">Automatic updates are off (AUTO_MEANING=off in Secrets).</p>`
      : `<p class="fine"><strong>Automatic updates: on.</strong> New teachings, posts and approved knowledge are added to search by meaning by themselves, a minute after each publish and whenever something changes.${auto ? ` Last automatic update: ${e(when(auto.at))}${auto.ok ? `, ${n(auto.made)} new or changed passages (about ${usd(auto.usd)})` : ` (${e(auto.note || "not done")})`}.` : ""} The button below is only needed if an automatic update could not run.</p>`;
  const settings = await readSettings(store);
  const month = store ? await readMonth(store) : { totalUsd: 0, days: {} };
  const gaps = store ? await readGaps(store) : [];
  const sched = store ? await readSchedule(store) : { schedulePaused: false };
  const guideReady = Boolean(keys.anthropic()) && Boolean(store);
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
<p class="lead">Your Knowledge Library and your guide. Your pages are only read, never changed. The guide is open to visitors on the Search page and at /guide, within your spending limits; you can close it below at any time.</p>
${guideReady ? '<p><a class="btn btn-gold" href="/owner/guide">Talk with the guide</a></p>' : ""}
${notice(message)}${storeNote}
<section class="ai-card"><h2>Status</h2>
<ul class="ai-status">
<li><span class="state state-published">On</span> Knowledge Library</li>
<li><span class="state ${meaning.ready ? "state-published" : "state-hidden"}">${meaning.ready ? "On" : "Off"}</span> Search by meaning ${meaning.ready ? `(${n(meaning.ready)} of ${n(meaning.total)} passages)` : "(press Build below)"}</li>
<li><span class="state ${guideReady ? "state-published" : "state-hidden"}">${guideReady ? "On" : "Off"}</span> Guide, <strong>your own view</strong> ${guideReady ? '· <a href="/owner/guide">Talk with the guide</a>' : "(needs the Anthropic key)"}</li>
<li><span class="state ${guideReady && settings.guidePublic !== false ? "state-published" : "state-hidden"}">${guideReady && settings.guidePublic !== false ? "On" : "Off"}</span> Guide for visitors ${settings.guidePublic !== false ? '· <a href="/guide" target="_blank" rel="noopener">See it as a visitor</a>' : ""}
<form method="post" action="/owner/ai/visitors" class="inline-form"><input type="hidden" name="guidePublic" value="${settings.guidePublic !== false ? "0" : "1"}"><button class="btn btn-ghost" type="submit"${store ? "" : " disabled"}>${settings.guidePublic !== false ? "Close it to visitors" : "Open it to visitors"}</button></form></li>
<li><span class="state ${guideReady ? "state-published" : "state-hidden"}">${guideReady ? "On" : "Off"}</span> Research team, <strong>started by you</strong> · <a href="#research">Research</a> · <a href="#approval">Approval Center</a></li>
<li><span class="state ${guideReady && !sched.schedulePaused ? "state-published" : "state-hidden"}">${guideReady && !sched.schedulePaused ? "On" : sched.schedulePaused ? "Paused" : "Off"}</span> Automatic research schedule · <a href="#schedule">Schedule</a></li>
<li><span class="state state-hidden">Off</span> Daily email (Stage 6)</li>
</ul>
<p>Keys in Replit Secrets: Anthropic <strong>${has("ANTHROPIC_API_KEY") ? "added" : "not added yet"}</strong> ·
Voyage AI <strong>${has("VOYAGE_API_KEY") ? "added" : "not added yet"}</strong></p></section>

<section class="ai-card"><h2>Spending</h2>
<p>This month: <strong>${usd(month.totalUsd)}</strong> of your <strong>${usd(settings.monthlyCapUsd)}</strong> limit${month.totalUsd >= settings.monthlyCapUsd * settings.warnAt ? ' <strong class="warn-text">(over 80%)</strong>' : ""}. Today: ${usd(month.days[today()]?.totalUsd)}, guide ${usd(month.days[today()]?.byKind?.guide)} of ${usd(settings.guideDailyCapUsd)}.</p>
<p class="fine">Everything stops by itself at a limit. Counted from each provider's published prices; your Anthropic and Voyage bills are the final word.</p>
<form method="post" action="/owner/ai/limits" class="owner-form ai-limits">
<input type="hidden" name="revision" value="${recordVersion(settings)}">
<label>Monthly limit, all AI ($)<input name="monthlyCapUsd" inputmode="decimal" value="${settings.monthlyCapUsd}"></label>
<label>Guide, per day ($)<input name="guideDailyCapUsd" inputmode="decimal" value="${settings.guideDailyCapUsd}"></label>
<label>Research, per day ($)<input name="researchDailyCapUsd" inputmode="decimal" value="${settings.researchDailyCapUsd}"></label>
<button class="btn btn-ghost" type="submit"${store ? "" : " disabled"}>Save limits</button></form></section>

<section class="ai-card"><h2>Search by meaning</h2>
<p>${meaning.ready === meaning.total && meaning.total ? `Ready: every passage has its meaning fingerprint (${e(meaning.model)}).` : meaning.ready ? `${n(meaning.ready)} of ${n(meaning.total)} passages are ready; the rest are new or changed.` : "Not built yet. Building reads every passage once with Voyage AI; it takes a few minutes and is covered by Voyage's free allowance."}</p>
${autoLine}
${meaning.ready < meaning.total ? `<form method="post" action="/owner/ai/meaning"><button class="btn btn-gold" type="submit"${store && has("VOYAGE_API_KEY") ? "" : " disabled"}>Build search by meaning</button></form>` : ""}</section>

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
<p>Search your teachings the way the guide finds them: by words, and by meaning once it is built.</p>
<form class="search-form" method="get" action="/owner/ai/search" role="search"><label for="ai-q" class="sr-only">Search the library</label>
<input id="ai-q" type="search" name="q" placeholder="For example: silver cord, violet flame, Pleiadians" required><button class="btn btn-gold" type="submit">Search</button></form></section>

${await researchSections({ store, gaps })}

${await scheduleSection(store)}

<section class="ai-card"><h2>Knowledge map</h2>
<p>${n(library.graph.nodes.length)} points joined by ${n(library.graph.edges.length)} connections: teachings, tabs, families and the websites your sources come from.</p>
<h3>The seven families</h3><ul>${families}</ul>
<h3>Most connected teachings</h3><ol>${connected}</ol></section>

${past ? `<section class="ai-card"><h2>Save history</h2><ul>${past}</ul></section>` : ""}`);
}

export async function aiSearchPage({ store, shell, query }) {
  const { library, index } = currentLibrary();
  const found = await hybridSearch(store, library, index, query, { limit: 10 });
  const results = found.results;
  const list = results.map(({ passage: p, how }) => {
    const t = library.teachings.find((x) => x.slug === p.slug);
    const snippet = p.text.length > 320 ? p.text.slice(0, 317) + "…" : p.text;
    return `<li class="ai-hit"><a href="/teachings/${e(p.slug)}" target="_blank" rel="noopener"><strong>${e(p.title)}</strong></a>
<small>${e(t?.tab?.label || "")} · ${e(p.heading)}${p.label === "samadhi-view" ? " · Samadhi's view" : ""}${t?.sources?.length ? ` · ${n(t.sources.length)} sources` : ""}${how ? ` · found by ${e(how.join(" + "))}` : ""}</small>
<p>${e(snippet)}</p></li>`;
  }).join("");
  return shell("Search the library", `<p><a href="/owner/ai">← Spiritual AI</a></p><h1>Search the library</h1>
<form class="search-form" method="get" action="/owner/ai/search" role="search"><label for="ai-q" class="sr-only">Search the library</label>
<input id="ai-q" type="search" name="q" value="${e(query)}" required><button class="btn btn-gold" type="submit">Search</button></form>
<p class="fine">Search by meaning: ${e(found.meaning)}.</p>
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

export async function aiBuildMeaning(store) {
  if (!store) throw new Error("App Storage is not set up");
  const { library } = currentLibrary();
  const r = await buildMeaning(store, library);
  return `Search by meaning is ready: ${n(r.made)} passages read${r.reused ? `, ${n(r.reused)} already done` : ""} (${n(r.tokens)} tokens, about ${usd(r.usd)}).`;
}

export async function aiSaveLimits(store, fields) {
  if (!store) throw new Error("App Storage is not set up");
  const s = await saveSettings(store, fields);
  return `Limits saved: ${usd(s.monthlyCapUsd)} a month, guide ${usd(s.guideDailyCapUsd)} a day, research ${usd(s.researchDailyCapUsd)} a day.`;
}

export async function aiSaveVisitors(store, open) {
  if (!store) throw new Error("App Storage is not set up");
  await saveSettings(store, { guidePublic: open ? "1" : "0" });
  return open ? "The guide is open to visitors." : "The guide is closed to visitors. Only you can use it.";
}

export function guidePage({ shell }) {
  const ready = Boolean(keys.anthropic());
  return shell("The guide", `<p><a href="/owner/ai">← Spiritual AI</a></p>
<h1>Talk with the guide</h1>
<p class="lead">Your own view of the guide, with the model choice and costs shown. Visitors use it at <a href="/guide" target="_blank" rel="noopener">/guide</a>. It answers from your library, shows its sources, and notes what the library does not hold yet.</p>
${ready ? "" : '<p class="owner-note warn" role="status">The Anthropic key is not in Replit Secrets yet (ANTHROPIC_API_KEY), so the guide cannot answer.</p>'}
<div class="guide-log" data-guide-log aria-live="polite"></div>
<form class="guide-form" data-guide-form>
<label for="guide-q" class="sr-only">Your question</label>
<textarea id="guide-q" name="question" rows="3" maxlength="1000" placeholder="Ask anything, for example: What is the violet flame? How do the Pleiadians and Arcturians differ?" required></textarea>
<div class="guide-row"><label>Answer with <select name="choice"><option value="auto">Auto (best for the question)</option><option value="fast">Fast model</option><option value="deep">Deep model</option></select></label>
<button class="btn btn-gold" type="submit"${ready ? "" : " disabled"}>Ask</button></div></form>
<script src="/guide.js" defer></script>`);
}
