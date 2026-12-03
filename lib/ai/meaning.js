// Search by meaning (Stage 2): every passage gets a "meaning fingerprint" (an embedding from Voyage AI),
// so "twin flame" can find "soul mates". Joined with word search into one hybrid search.
//   ai/library/vectors.bin   the fingerprints, packed (512 numbers per passage)
//   ai/library/vectors.json  which passage each belongs to, with the passage's own fingerprint, so only changed passages are redone
import { createHash } from "node:crypto";
import { embed, EMBED_DIMS, costOf, models } from "./providers.js";
import { searchIndex } from "./search.js";
import { recordSpend } from "./usage.js";

const BIN = "ai/library/vectors.bin", META = "ai/library/vectors.json";
const BATCH = 64;
const sha = (t) => createHash("sha256").update(t).digest("hex").slice(0, 16);
const embedText = (p) => `${p.title}. ${p.heading}.\n${p.text}`;

let loaded = null; // { ids, byId: Map(id → row), vectors: Float32Array, meta }

function normalise(v) {
  let s = 0;
  for (const x of v) s += x * x;
  const n = Math.sqrt(s) || 1;
  return v.map((x) => x / n);
}

export async function readVectorMeta(store) {
  const b = store && await store.getBytes(META);
  try { return b ? JSON.parse(b.toString("utf8")) : null; } catch { return null; }
}

async function load(store) {
  const meta = await readVectorMeta(store);
  if (!meta) { loaded = null; return null; }
  if (loaded && loaded.meta.built === meta.built) return loaded;
  const bin = await store.getBytes(BIN);
  if (!bin || bin.length !== meta.entries.length * meta.dims * 4) { loaded = null; return null; }
  const vectors = new Float32Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
  loaded = { meta, vectors, ids: meta.entries.map((e) => e.id), byId: new Map(meta.entries.map((e, i) => [e.id, i])) };
  return loaded;
}

// How many passages have a fingerprint that matches their current words.
export async function meaningStatus(store, library) {
  const meta = await readVectorMeta(store);
  if (!meta) return { ready: 0, total: library.passages.length, built: null, model: null };
  const have = new Map(meta.entries.map((e) => [e.id, e.hash]));
  const ready = library.passages.filter((p) => have.get(p.id) === sha(embedText(p))).length;
  return { ready, total: library.passages.length, built: meta.built, model: meta.model };
}

// Makes fingerprints for every passage that is new or changed; reuses the rest. Returns counts and cost.
export async function buildMeaning(store, library, { onProgress } = {}) {
  const old = await load(store);
  const oldMeta = old?.meta;
  const sameModel = oldMeta && oldMeta.model === models.embed() && oldMeta.dims === EMBED_DIMS;
  const keep = new Map();
  if (sameModel) oldMeta.entries.forEach((e, i) => keep.set(`${e.id}|${e.hash}`, old.vectors.subarray(i * EMBED_DIMS, (i + 1) * EMBED_DIMS)));
  const rows = library.passages.map((p) => ({ id: p.id, hash: sha(embedText(p)), text: embedText(p) }));
  const todo = rows.filter((r) => !keep.has(`${r.id}|${r.hash}`));
  let tokens = 0;
  const fresh = new Map();
  for (let i = 0; i < todo.length; i += BATCH) {
    const batch = todo.slice(i, i + BATCH);
    const r = await embed(batch.map((b) => b.text), "document");
    tokens += r.tokens;
    batch.forEach((b, j) => fresh.set(`${b.id}|${b.hash}`, Float32Array.from(normalise(r.vectors[j]))));
    onProgress?.(Math.min(i + BATCH, todo.length), todo.length);
  }
  const all = new Float32Array(rows.length * EMBED_DIMS);
  rows.forEach((r, i) => all.set(keep.get(`${r.id}|${r.hash}`) || fresh.get(`${r.id}|${r.hash}`), i * EMBED_DIMS));
  const meta = { model: models.embed(), dims: EMBED_DIMS, built: new Date().toISOString(), library: library.version, entries: rows.map(({ id, hash }) => ({ id, hash })) };
  await store.putBytes(BIN, Buffer.from(all.buffer));
  await store.putBytes(META, Buffer.from(JSON.stringify(meta)));
  loaded = { meta, vectors: all, ids: meta.entries.map((e) => e.id), byId: new Map(meta.entries.map((e, i) => [e.id, i])) };
  const usd = costOf(models.embed(), { input: tokens });
  await recordSpend(store, "library", usd, { model: models.embed() });
  return { made: todo.length, reused: rows.length - todo.length, tokens, usd };
}

// Hybrid search: word search and meaning search each rank the passages; the two rankings are joined
// (reciprocal rank fusion), then at most two passages per teaching are kept so several teachings can speak.
export async function hybridSearch(store, library, index, query, { limit = 8, perTeaching = 2 } = {}) {
  const words = searchIndex(index, query, { limit: 30, perTeaching: 3 });
  const rank = new Map();
  const add = (id, r, how) => {
    const x = rank.get(id) || { score: 0, how: new Set() };
    x.score += 1 / (60 + r);
    x.how.add(how);
    rank.set(id, x);
  };
  words.forEach((w, r) => add(w.passage.id, r, "words"));
  let meaning = "off", usd = 0;
  const v = store ? await load(store) : null;
  if (v) {
    try {
      const q = await embed([query], "query");
      usd = costOf(models.embed(), { input: q.tokens });
      const qv = normalise(q.vectors[0]);
      const scores = [];
      for (let i = 0; i < v.ids.length; i++) {
        let s = 0;
        const off = i * v.meta.dims;
        for (let k = 0; k < v.meta.dims; k++) s += v.vectors[off + k] * qv[k];
        scores.push([i, s]);
      }
      scores.sort((a, b) => b[1] - a[1]);
      scores.slice(0, 30).forEach(([i], r) => add(v.ids[i], r, "meaning"));
      meaning = "on";
    } catch (err) {
      meaning = `unavailable (${err.message})`;
    }
  }
  const byId = new Map(library.passages.map((p) => [p.id, p]));
  const per = new Map(), out = [];
  for (const [id, x] of [...rank.entries()].sort((a, b) => b[1].score - a[1].score)) {
    const p = byId.get(id);
    if (!p) continue;
    const n = per.get(p.slug) || 0;
    if (n >= perTeaching) continue;
    per.set(p.slug, n + 1);
    out.push({ passage: p, score: x.score, how: [...x.how] });
    if (out.length >= limit) break;
  }
  return { results: out, meaning, usd };
}
