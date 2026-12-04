// Where the Knowledge Library is kept: Replit App Storage, the same safe place as Samadhi's posts and the picture backup.
//   ai/library/snapshot.json        the latest saved library (teachings, passages, knowledge map)
//   ai/library/manifest.json        its version, date, counts and every teaching's fingerprint
//   ai/library/history.json         a dated line for every save: what was added, changed or removed
//   backups/ai-library/<date>/...    a dated backup copy of each save, read back and checked
//   ai/knowledge/proposals.json      research proposals waiting for Samadhi (filled from Stage 3)
//   ai/knowledge/approved.json       knowledge Samadhi approved, with every version kept (filled from Stage 3)
// Plain JSON files: readable anywhere, exportable in one click, and not tied to any AI company.
import { createHash } from "node:crypto";
import { categories, libraryFamilies } from "../content.js";
import { allPosts } from "../posts.js";
import { buildLibrary, compareLibraries } from "./library.js";
import { makeIndex } from "./search.js";
import { approvedPassages, approvedVersion } from "./research.js";

const KEYS = {
  snapshot: "ai/library/snapshot.json", manifest: "ai/library/manifest.json", history: "ai/library/history.json",
  proposals: "ai/knowledge/proposals.json", approved: "ai/knowledge/approved.json",
};
const HISTORY_KEEP = 500;
const sha = (b) => createHash("sha256").update(b).digest("hex");

async function readJson(store, key, fallback) {
  const bytes = await store.getBytes(key);
  if (!bytes) return fallback;
  try { return JSON.parse(bytes.toString("utf8")); } catch { return fallback; }
}

// The library as the site stands right now, kept in memory and rebuilt only when a teaching or post changes.
let cached = null;
const listeners = new Set();
// Called whenever the library changes while the site runs (a post published, knowledge approved).
export function onLibraryChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function currentLibrary() {
  const posts = allPosts();
  const key = sha(JSON.stringify(posts.map((p) => [p.id, p.status, p.updated || p.created]))) + approvedVersion();
  if (!cached || cached.key !== key) {
    const built = buildLibrary({ categories, families: libraryFamilies, posts });
    // Knowledge Samadhi approved from research (Stage 3) is read by the guide beside the teachings.
    const library = { ...built, passages: [...built.passages, ...approvedPassages()] };
    const changed = Boolean(cached);
    cached = { key, library, index: makeIndex(library.passages) };
    if (changed) for (const fn of listeners) { try { fn(); } catch {} }
  }
  return cached;
}

export async function readManifest(store) { return readJson(store, KEYS.manifest, null); }
export async function readHistory(store) { return readJson(store, KEYS.history, []); }
export async function readKnowledge(store) {
  return { proposals: await readJson(store, KEYS.proposals, []), approved: await readJson(store, KEYS.approved, []) };
}

// Saves the library, writes its dated backup, reads both back to check them, and records what changed.
export async function saveLibrary(store, library, { date = new Date().toISOString().slice(0, 10) } = {}) {
  const before = await readJson(store, KEYS.manifest, null);
  const bytes = Buffer.from(JSON.stringify(library));
  const fingerprint = sha(bytes);
  const backupKey = `backups/ai-library/${date}/snapshot.json`;
  await store.putBytes(KEYS.snapshot, bytes);
  await store.putBytes(backupKey, bytes);
  const problems = [];
  for (const key of [KEYS.snapshot, backupKey]) {
    const copy = await store.getBytes(key);
    if (!copy || sha(copy) !== fingerprint) problems.push(key);
  }
  const manifest = {
    version: library.version, built: library.built, saved: new Date().toISOString(), sha256: fingerprint, bytes: bytes.length,
    stats: library.stats, teachings: Object.fromEntries(library.teachings.map((t) => [t.id, t.hash])), backup: backupKey,
  };
  const diff = compareLibraries(before ? { teachings: Object.entries(before.teachings || {}).map(([id, hash]) => ({ id, hash })) } : null, library);
  await store.putBytes(KEYS.manifest, Buffer.from(JSON.stringify(manifest, null, 1)));
  const history = await readHistory(store);
  history.unshift({ saved: manifest.saved, version: library.version, stats: library.stats, first: !before, ...diff, backup: backupKey, problems });
  await store.putBytes(KEYS.history, Buffer.from(JSON.stringify(history.slice(0, HISTORY_KEEP), null, 1)));
  return { manifest, diff, problems, first: !before };
}

// Changes on the site since the last save (so the owner can see the library is up to date).
export async function changesSinceSave(store, library) {
  const m = await readManifest(store);
  if (!m) return null;
  return compareLibraries({ teachings: Object.entries(m.teachings || {}).map(([id, hash]) => ({ id, hash })) }, library);
}
