// PostgreSQL metadata only. Media and the original import objects stay in App Storage.
// No runtime DDL: development applies the shared Drizzle schema; Publish applies it to production.
import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";
import pg from "pg";

const context = new AsyncLocalStorage();
let pool;
export function metadataPool() {
  if (!process.env.DATABASE_URL) throw new Error("PostgreSQL is not configured. No metadata was saved.");
  return pool ||= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 6, connectionTimeoutMillis: 8000, idleTimeoutMillis: 10000 });
}
// Reuse an existing website transaction for atomic work-record + song commits.
export function metadataQuery(sql, values) {
  return (context.getStore()?.client || metadataPool()).query(sql, values);
}
const stable = (v) => Array.isArray(v) ? v.map(stable) : v && typeof v === "object"
  ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, stable(v[k])])) : v;
export const recordVersion = (v) => createHash("sha256").update(JSON.stringify(stable(v))).digest("hex");
export const sourceHash = (bytes) => bytes == null ? null : createHash("sha256").update(bytes).digest("hex");
export const defaultSettings = { monthlyCapUsd: 30, guideDailyCapUsd: 2, researchDailyCapUsd: 1, warnAt: 0.8, guidePublic: true };
export const defaultSongs = () => ({
  version: 1, songs: [],
  genres: ["Meditation", "Healing", "Devotional", "Uplifting"].map((name) => ({ id: name.toLowerCase(), name })),
});
export const documents = {
  "site/songs.json": { fallback: defaultSongs, lists: { genres: "website_genres", songs: "website_songs" } },
  "site/song-submissions.json": { fallback: () => ({ submissions: [] }), lists: { submissions: "website_submissions" } },
  "site/song-share-limits.json": { fallback: () => ({ attempts: [] }), lists: { attempts: "website_share_limits" } },
  "site/links.json": { fallback: () => ({}), map: "website_links" },
  "ai/settings.json": { fallback: () => ({ ...defaultSettings }), map: "website_settings" },
  "site/posts.json": { fallback: () => [], lists: { $array: "website_posts" } },
};
const notReady = () => Object.assign(new Error("Database import is not complete. Open Owner → Database to verify and import the preserved data. No data was saved."), { status: 503 });
export const isMetadataStore = (store) => !!store?.metadata;
export const inMetadataTransaction = () => !!context.getStore();
export function afterMetadataCommit(fn) {
  const tx = context.getStore();
  if (tx) tx.after.push(fn);
  else fn();
}
export async function withStoreTransaction(store, fn) {
  if (!store?.metadata || context.getStore()) return fn();
  const client = await metadataPool().connect();
  const after = [];
  let value;
  try {
    await client.query("BEGIN");
    // All metadata read-modify-write operations share a cross-process transaction lock.
    // Upload/conversion happens before acquiring it; nested operations reuse this connection.
    await client.query("SELECT pg_advisory_xact_lock(73190425)");
    value = await context.run({ client, after }, fn);
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally { client.release(); }
  for (const callback of after) { try { await callback(); } catch (err) { console.error("Post-commit refresh deferred:", err.message); } }
  return value;
}
export async function metadataRead(fn) {
  const tx = context.getStore();
  if (tx) return fn(tx.client);
  const client = await metadataPool().connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const value = await fn(client);
    await client.query("COMMIT");
    return value;
  } catch (err) { await client.query("ROLLBACK").catch(() => {}); throw err; }
  finally { client.release(); }
}
export async function readDocument(client, key) {
  const spec = documents[key];
  const { rows: [doc] } = await client.query("SELECT header, present, revision, source_hash, legacy_fingerprints FROM website_documents WHERE key=$1", [key]);
  if (!doc) return null;
  if (spec.map) {
    const { rows } = await client.query(`SELECT key,value FROM ${spec.map} ORDER BY key`);
    return { ...doc, value: Object.fromEntries(rows.map((r) => [r.key, r.value])) };
  }
  const value = structuredClone(doc.header);
  for (const [field, table] of Object.entries(spec.lists)) {
    const { rows } = await client.query(`SELECT payload FROM ${table} ORDER BY position,id`);
    const list = rows.map((r) => r.payload);
    if (field === "$array") return { ...doc, value: list };
    value[field] = list;
  }
  return { ...doc, value };
}
const rowColumns = {
  website_songs: (v) => ({ title: v.title ?? "", genre: v.genre ?? "", audio: v.audio ?? "", cover: v.cover ?? "", upload_key: v.uploadKey || null, submission_id: v.submissionId || null }),
  website_genres: (v) => ({ name: v.name ?? "" }),
  website_submissions: (v) => ({ status: v.status ?? "", genre: v.genre ?? "", audio: v.audio ?? "", upload_key: v.key || null }),
  website_share_limits: (v) => ({ at: v.at, ip: v.ip ?? "", browser: v.browser ?? "" }),
  website_posts: (v) => ({ kind: v.kind ?? "", status: v.status ?? "" }),
};
export function validateDocument(key, value) {
  const spec = documents[key];
  if (spec.map) {
    if (!value || Array.isArray(value) || typeof value !== "object") throw new Error(`Invalid preserved object: ${key}`);
    return;
  }
  if (key === "site/songs.json" && value?.version !== 1) throw new Error("Unsupported Songs version; import stopped.");
  for (const [field, table] of Object.entries(spec.lists)) {
    const rows = field === "$array" ? value : value?.[field];
    if (!Array.isArray(rows)) throw new Error(`Invalid preserved list: ${key}/${field}`);
    const seen = new Set();
    for (const row of rows) {
      const id = table === "website_share_limits" ? row?.key : row?.id;
      if (typeof id !== "string" || !id || seen.has(id)) throw new Error(`Missing or duplicate identifiers: ${key}/${field}`);
      seen.add(id);
      if (table === "website_share_limits" && !Number.isSafeInteger(row.at)) throw new Error("Invalid upload quota timestamp; import stopped.");
    }
  }
}
export async function writeDocument(client, key, value, { importing = false, hash = null, present = true } = {}) {
  validateDocument(key, value);
  const spec = documents[key];
  const previous = await readDocument(client, key);
  if (!previous && !importing) throw notReady();
  let header = {};
  if (spec.map) {
    const keys = Object.keys(value);
    await client.query(`DELETE FROM ${spec.map} WHERE NOT (key=ANY($1::text[]))`, [keys]);
    for (const [name, data] of Object.entries(value)) {
      await client.query(`INSERT INTO ${spec.map}(key,value) VALUES($1,$2::jsonb) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value`, [name, JSON.stringify(data)]);
    }
  } else {
    if (!Array.isArray(value)) header = Object.fromEntries(Object.entries(value).filter(([name]) => !Object.hasOwn(spec.lists, name)));
    for (const [field, table] of Object.entries(spec.lists)) {
      const rows = field === "$array" ? value : value[field];
      const ids = rows.map((v) => table === "website_share_limits" ? v.key : v.id);
      await client.query(`DELETE FROM ${table} WHERE NOT(id=ANY($1::text[]))`, [ids]);
      for (let position = 0; position < rows.length; position++) {
        const data = rows[position];
        const id = ids[position];
        const cols = { id, position, ...rowColumns[table](data), payload: JSON.stringify(data) };
        const names = Object.keys(cols); // Fixed server-owned columns/table names only.
        await client.query(`INSERT INTO ${table}(${names.join(",")}) VALUES(${names.map((_, i) => `$${i + 1}`).join(",")}) ON CONFLICT(id) DO UPDATE SET ${names.filter((n) => n !== "id").map((n) => `${n}=EXCLUDED.${n}`).join(",")}`, Object.values(cols));
      }
    }
  }
  // A staged upload is no longer an orphan once a metadata transaction accepts it.
  // Retire that intent now, rather than letting a later intentional "hide portrait"
  // look like a failed upload and delete an image the owner asked to keep.
  const records = spec.map ? [] : Object.keys(spec.lists).flatMap((field) => field === "$array" ? value : value[field]);
  const references = spec.map ? Object.values(value).filter((v) => typeof v === "string")
    : records.flatMap((row) => [row.audio, row.cover, row.file, row.animatedCover?.video, row.animatedCover?.poster]).filter(Boolean);
  if (references.length) await client.query("DELETE FROM website_media_cleanup WHERE key=ANY($1::text[])", [references]);
  await client.query(`INSERT INTO website_documents(key,header,present,source_hash,revision) VALUES($1,$2::jsonb,$3,$4,1)
    ON CONFLICT(key) DO UPDATE SET header=EXCLUDED.header,present=EXCLUDED.present,revision=website_documents.revision+1`,
  [key, JSON.stringify(header), present, hash]);
}
export async function databaseStatus({ includeCounts = false } = {}) {
  try {
    return await metadataRead(async (client) => {
      const { rows } = await client.query("SELECT key,revision,present,source_hash,legacy_fingerprints FROM website_documents ORDER BY key");
      const ready = Object.keys(documents).every((key) => rows.some((r) => r.key === key));
      const result = { ready, documents: rows };
      if (ready && includeCounts) {
        const { rows: [counts] } = await client.query(`SELECT
          (SELECT count(*) FROM website_songs) AS songs,
          (SELECT count(*) FROM website_genres) AS genres,
          (SELECT count(*) FROM website_submissions) AS submissions,
          (SELECT count(*) FROM website_share_limits) AS "quotaAttempts",
          (SELECT count(*) FROM website_links) AS links,
          (SELECT count(*) FROM website_settings) AS settings,
          (SELECT count(*) FROM website_posts) AS posts`);
        result.counts = Object.fromEntries(Object.entries(counts).map(([key, value]) => [key, Number(value)]));
      }
      return result;
    });
  } catch (err) {
    if (err.code === "42P01" || err.code === "42703") return { ready: false, schemaPending: true, documents: [] };
    throw err;
  }
}
export function metadataStore(raw) {
  return {
    ...raw, metadata: true, raw,
    async getBytes(key) {
      if (!Object.hasOwn(documents, key)) return raw.getBytes(key);
      let doc;
      try { doc = await metadataRead((client) => readDocument(client, key)); }
      catch (err) { if (err.code !== "42P01") throw err; }
      if (!doc) {
        const status = await databaseStatus();
        if (status.documents.length) throw notReady();
      }
      // Explicit read-only pre-import mode, never a write fallback.
      return doc ? Buffer.from(JSON.stringify(doc.value)) : raw.getBytes(key);
    },
    async putBytes(key, bytes) {
      if (!Object.hasOwn(documents, key)) return raw.putBytes(key, bytes);
      const value = JSON.parse(Buffer.from(bytes).toString("utf8"));
      return withStoreTransaction(this, async () => {
        if (!(await databaseStatus()).ready) throw notReady();
        await writeDocument(context.getStore().client, key, value);
      });
    },
    async del(key) {
      if (Object.hasOwn(documents, key)) throw new Error("Preserved source metadata cannot be deleted.");
      return raw.del(key);
    },
  };
}
export async function stageMedia(store, key) {
  if (!store?.metadata) return;
  if (!/^(?:media\/[a-f0-9]{12}\.[a-z0-9]+|song-submissions\/audio\/[a-f0-9]{12}\.mp3)$/.test(key)) throw new Error("Invalid staged media reference.");
  await withStoreTransaction(store, async () => {
    if (!(await databaseStatus()).ready) throw notReady();
    await context.getStore().client.query(`INSERT INTO website_media_cleanup(key,due) VALUES($1,NOW()+INTERVAL '24 hours') ON CONFLICT(key) DO NOTHING`, [key]);
  });
}
export async function deferMediaDeletion(store, keys) {
  if (!store?.metadata) {
    for (const key of keys.filter(Boolean)) await store.del(key);
    return;
  }
  await withStoreTransaction(store, async () => {
    for (const key of keys.filter((key) => typeof key === "string" && /^(?:media\/[a-f0-9]{12}\.[a-z0-9]+|song-submissions\/audio\/[a-f0-9]{12}\.mp3)$/.test(key))) {
      await context.getStore().client.query("INSERT INTO website_media_cleanup(key,due) VALUES($1,NOW()) ON CONFLICT(key) DO UPDATE SET due=NOW()", [key]);
    }
  });
}
export async function flushMediaCleanup(store) {
  if (!store?.metadata || inMetadataTransaction()) return;
  await withStoreTransaction(store, async () => {
    const c = context.getStore().client;
    const { rows } = await c.query("SELECT key FROM website_media_cleanup WHERE due<=NOW() ORDER BY due LIMIT 12");
    for (const { key } of rows) {
      const { rows: [r] } = await c.query(`SELECT
        EXISTS(SELECT 1 FROM website_songs WHERE audio=$1 OR cover=$1 OR payload->'animatedCover'->>'video'=$1 OR payload->'animatedCover'->>'poster'=$1)
        OR EXISTS(SELECT 1 FROM website_submissions WHERE audio=$1)
        OR EXISTS(SELECT 1 FROM website_posts WHERE payload->>'audio'=$1 OR payload->>'cover'=$1 OR payload->>'file'=$1)
        OR EXISTS(SELECT 1 FROM website_links WHERE value=to_jsonb($1::text)) AS referenced`, [key]);
      if (r.referenced) { await c.query("DELETE FROM website_media_cleanup WHERE key=$1", [key]); continue; }
      try {
        await store.raw.del(key);
        await c.query("DELETE FROM website_media_cleanup WHERE key=$1", [key]);
      } catch {
        await c.query("UPDATE website_media_cleanup SET attempts=attempts+1,due=NOW()+INTERVAL '1 hour' WHERE key=$1", [key]);
      }
    }
  });
}
let lastCleanupAttempt = 0;
export function requestMediaCleanup(store) {
  if (!store?.metadata || inMetadataTransaction() || Date.now() - lastCleanupAttempt < 60_000) return;
  lastCleanupAttempt = Date.now();
  flushMediaCleanup(store).catch((err) => console.error("Durable media cleanup will retry:", err.message));
}
export async function exportDatabase(store) {
  if (!store?.metadata) return null;
  return metadataRead(async (client) => {
    const data = {};
    for (const key of Object.keys(documents)) {
      const doc = await readDocument(client, key);
      if (!doc) throw notReady();
      data[key] = doc.value;
    }
    const { rows: cleanup } = await client.query("SELECT key,due,attempts FROM website_media_cleanup ORDER BY key");
    const { rows: migration } = await client.query("SELECT key,revision,present,source_hash,legacy_fingerprints FROM website_documents ORDER BY key");
    const { rows: songStats } = await client.query("SELECT song_id,plays,likes,updated_at FROM song_stats ORDER BY song_id");
    const { rows: songEvents } = await client.query("SELECT song_id,visitor_hash,kind,created_at,active,changes FROM song_events ORDER BY id");
    return { format: "samadhi-love-database", version: 1, exported: new Date().toISOString(), data, migration, mediaCleanup: cleanup, songStats, songEvents };
  });
}
