// The Library as visitors see it: a view model laid over the original categories (which stay untouched).
// One-teaching tabs are folded into a fitting neighbour as a titled section, so no teaching is lost or rewritten,
// and every old tab address is redirected to its new home.
import { findTeaching, categories, groupByFamily } from "./content.js";

// old tab id -> the tab it now lives in, as its own section
export const MERGED_TABS = {
  "light-language-videos": "light-language",
  children: "daily-life",
};

// Build the visible tabs from the full list (original data plus owner posts).
export function viewCategories(cats) {
  const byId = new Map(cats.map((c) => [c.id, c]));
  const out = [];
  for (const c of cats) {
    if (MERGED_TABS[c.id] && byId.has(MERGED_TABS[c.id])) continue;
    const folded = Object.entries(MERGED_TABS).filter(([from, to]) => to === c.id && byId.has(from)).map(([from]) => byId.get(from));
    if (!folded.length) { out.push(c); continue; }
    const sections = [{ id: c.id, title: c.heading || c.label, blurb: c.blurb, items: c.items }, ...folded.map((f) => ({ id: f.id, title: f.heading || f.label, blurb: f.blurb, items: f.items }))];
    const label = c.id === "light-language" ? "Light Language" : c.label;
    const merged = { ...c, label, items: sections.flatMap((s) => s.items), sections, mergedFrom: folded.map((f) => f.id) };
    if (c.id === "light-language") delete merged.also; // the videos now sit in this same tab, just below
    out.push(merged);
  }
  return out;
}

// The tab a teaching's original category now lives in.
export const viewTabId = (id) => MERGED_TABS[id] || id;

// Canonical address for an old (merged) tab, or null when the tab is current or unknown.
export function libraryTabRedirect(params) {
  const tab = params && typeof params.get === "function" ? params.get("tab") : params && params.tab;
  if (!tab || !MERGED_TABS[tab]) return null;
  return `/library?tab=${MERGED_TABS[tab]}#tab-content`;
}

// Start Here: three ways in, each pointing to existing teachings.
const WELCOME_PATHS = [
  { title: "New to spirituality", line: "Gentle first steps: where to begin, what the path is, and how to read wisely.",
    slugs: ["where-to-begin", "spiritual-path", "the-grandfathers-letter", "glossary"] },
  { title: "Seeking peace and practice", line: "Quiet the mind and open the heart, a few minutes at a time.",
    slugs: ["meditation-and-prayer", "breath-of-peace", "the-power-of-silence", "healing-through-presence"] },
  { title: "Curious about the mysteries", line: "The soul's journey, the old schools of wisdom, and what lies beyond the veil.",
    slugs: ["the-mystery-schools", "beyond-the-veil", "reincarnation-and-karma", "death-is-a-doorway"] },
];

export function welcomePaths(esc) {
  const cols = WELCOME_PATHS.map((p) => {
    const links = p.slugs.map((s) => findTeaching(s)).filter(Boolean).slice(0, 4)
      .map(({ item }) => `<li><a href="/teachings/${item.slug}">${esc(item.title)}</a></li>`).join("");
    return links ? `<div class="sh-path"><h3>${esc(p.title)}</h3><p>${esc(p.line)}</p><ul>${links}</ul></div>` : "";
  }).join("");
  return `<section class="start-welcome" aria-labelledby="sh-title"><p class="eyebrow">Start Here</p><h2 id="sh-title" class="sh-title">Welcome. Choose a way in</h2><div class="sh-paths">${cols}</div><p class="sh-study"><a href="/welcome">Read the three-minute welcome</a> · <a href="/teachings/the-path-of-study">Or follow the twelve-stage Path of Study</a></p></section>`;
}

// Three other teachings to read next: the ones after this one in its tab (skipping the neighbours already linked).
export function relatedTeachings(cat, item, skip = []) {
  const list = cat.items.filter((it) => it.slug !== item.slug);
  const at = Math.max(0, cat.items.indexOf(item));
  const ordered = [...list.slice(at), ...list.slice(0, at)];
  const fresh = ordered.filter((it) => !skip.includes(it.slug));
  const selected = (fresh.length >= 3 ? fresh : ordered).slice(0, 3);
  if (selected.length < 3) {
    const family = groupByFamily(categories).find((group) => group.cats.some((category) => category.id === cat.id));
    const pool = [...(family?.cats || []), ...categories].flatMap((category) => category.items);
    for (const candidate of pool) {
      if (candidate.slug !== item.slug && !selected.some((other) => other.slug === candidate.slug)) selected.push(candidate);
      if (selected.length === 3) break;
    }
  }
  return selected;
}
