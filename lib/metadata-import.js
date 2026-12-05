import {
  documents, sourceHash, recordVersion, validateDocument, databaseStatus,
  metadataRead, readDocument, writeDocument, withStoreTransaction,
} from "./metadata.js";

export async function sourceDocuments(store) {
  const raw = store.raw || store;
  const entries = await Promise.all(Object.entries(documents).map(async ([key, spec]) => {
    const bytes = await raw.getBytes(key);
    let value;
    try { value = bytes ? JSON.parse(bytes.toString("utf8")) : spec.fallback(); }
    catch { throw new Error(`Preserved metadata JSON is invalid: ${key}. No data was changed.`); }
    validateDocument(key, value);
    return [key, { value, hash: sourceHash(bytes), present: bytes != null }];
  }));
  const source = Object.fromEntries(entries);
  validateRelationships(source);
  return source;
}
export function validateRelationships(source) {
  const genres = new Set(source["site/songs.json"].value.genres.map((g) => g.id));
  for (const song of source["site/songs.json"].value.songs) {
    if (!genres.has(song.genre)) throw new Error("A preserved song has an unknown genre. Import stopped without changing anything.");
  }
  for (const submission of source["site/song-submissions.json"].value.submissions) {
    if (submission.status === "pending" && !genres.has(submission.genre)) throw new Error("A pending song has an unknown genre. Import stopped.");
  }
}
export function migrationCounts(source) {
  const value = (key) => source[key].value;
  return {
    songs: value("site/songs.json").songs.length, genres: value("site/songs.json").genres.length,
    submissions: value("site/song-submissions.json").submissions.length,
    quotaAttempts: value("site/song-share-limits.json").attempts.length,
    links: Object.keys(value("site/links.json")).length, settings: Object.keys(value("ai/settings.json")).length,
    posts: value("site/posts.json").length,
  };
}
const digestOf = (source) => recordVersion(Object.fromEntries(Object.entries(source).map(([key, s]) => [key, { hash: s.hash, effective: recordVersion(s.value) }])));
function transferSource(source, transfer) {
  if (transfer?.format !== "samadhi-love-database" || transfer.version !== 1 || !Array.isArray(transfer.migration)) throw new Error("Choose the complete PostgreSQL owner export, including its migration manifest.");
  if (Object.keys(transfer.data || {}).sort().join("|") !== Object.keys(documents).sort().join("|")) throw new Error("The export does not contain all six metadata groups.");
  const result = {};
  for (const [key, original] of Object.entries(source)) {
    const manifest = transfer.migration.find((row) => row.key === key);
    if (!manifest || manifest.source_hash !== original.hash) throw new Error("Legacy/live JSON changed since that preview database was imported. Reconcile the changes before transferring; nothing was overwritten.");
    validateDocument(key, transfer.data[key]);
    result[key] = { ...original, value: transfer.data[key] };
  }
  validateRelationships(result);
  return result;
}
export async function inspectTransfer(store, bytes) {
  const source = await sourceDocuments(store);
  const transfer = JSON.parse(Buffer.from(bytes).toString("utf8"));
  const selected = transferSource(source, transfer);
  return { counts: migrationCounts(selected), sourceDigest: digestOf(source), transferDigest: sourceHash(bytes) };
}
export async function inspectMigration(store) {
  const source = await sourceDocuments(store);
  return {
    counts: migrationCounts(source), digest: digestOf(source),
    sources: Object.fromEntries(Object.entries(source).map(([key, s]) => [key, { present: s.present, hash: s.hash }])),
    database: store.metadata ? await databaseStatus({ includeCounts: true }) : { ready: false, testFolder: true },
  };
}
export function mediaReferences(values) {
  const records = [values["site/songs.json"].songs, values["site/song-submissions.json"].submissions, values["site/posts.json"]].flat();
  const refs = new Set(records.flatMap((r) => [r.audio, r.cover, r.file]).filter((key) => typeof key === "string" && /^(media|song-submissions\/audio)\//.test(key)));
  const portrait = values["site/links.json"].AboutPortrait;
  if (portrait) refs.add(portrait);
  return refs;
}
export async function verifyMediaReferences(raw, refs) {
  const keys = [...refs];
  for (let i = 0; i < keys.length; i += 8) await Promise.all(keys.slice(i, i + 8).map(async (key) => {
    const exists = raw.exists ? await raw.exists(key) : Boolean(await raw.getBytes(key));
    if (!exists) throw new Error(`Referenced media is missing (${key}). Import stopped; no records or originals were changed.`);
  }));
}
export async function importMetadata(store, { digest, verifyMedia = true, transfer = null } = {}) {
  if (!store.metadata) throw new Error("The database importer requires the managed PostgreSQL storage connection.");
  const raw = store.raw;
  const original = await sourceDocuments(store);
  const initialDigest = digestOf(original);
  if (!digest || digest !== initialDigest) throw new Error("The source changed or confirmation expired. Review the dry run again; nothing was imported.");
  const source = transfer ? transferSource(original, transfer) : original;
  return withStoreTransaction(store, async () => {
    const status = await databaseStatus();
    if (status.schemaPending) throw new Error("Database schema is not available yet. Apply the development schema, or Publish for production. No runtime schema changes were attempted.");
    if (status.documents.length && !status.ready) throw new Error("An incomplete database import was found. No data was overwritten; investigate before retrying.");
    if (status.ready) {
      if (transfer) throw new Error("This database is already initialized. No database rows were overwritten. A confirmed, conflict-aware merge is needed for later transfers.");
      const changed = Object.entries(source).filter(([key, s]) => status.documents.find((d) => d.key === key)?.source_hash !== s.hash).map(([key]) => key);
      const verified = await metadataRead(async (client) => {
        const current = {};
        for (const key of Object.keys(documents)) current[key] = await readDocument(client, key);
        return migrationCounts(current);
      });
      return { alreadyImported: true, verifiedCounts: verified, originalCounts: migrationCounts(source), changedSourceObjects: changed, note: "Existing database rows were not overwritten." };
    }
    if (verifyMedia) {
      await verifyMediaReferences(raw, mediaReferences(Object.fromEntries(Object.entries(source).map(([key, s]) => [key, s.value]))));
    }
    await metadataRead(async (client) => {
      for (const [key, s] of Object.entries(source)) {
        await writeDocument(client, key, s.value, { importing: true, hash: s.hash, present: s.present });
      }
      for (const [key, s] of Object.entries(source)) {
        const actual = await readDocument(client, key);
        if (recordVersion(actual.value) !== recordVersion(s.value)) throw new Error(`Verification failed for ${key}. Transaction rolled back.`);
      }
    });
    if (digestOf(await sourceDocuments(store)) !== initialDigest) throw new Error("A legacy writer changed the source during import. The database transaction was rolled back; pause writes and retry.");
    return { alreadyImported: false, verifiedCounts: migrationCounts(source), digest: initialDigest, sourcesUnchanged: true };
  });
}
