import { getStore } from "./store.js";
import {
  documents, databaseStatus, metadataRead, readDocument, writeDocument, recordVersion, withStoreTransaction,
} from "./metadata.js";
import {
  sourceDocuments, inspectMigration, importMetadata, validateRelationships, mediaReferences, verifyMediaReferences,
} from "./metadata-import.js";
import { legacyFingerprints, reconcileLegacy, socialDefaultsMap } from "./metadata-reconcile.js";

export async function initializeWebsiteMetadata({ store: provided, log = console.info } = {}) {
  const store = provided || await getStore();
  if (!store) throw new Error("Website startup stopped: App Storage is unavailable; no data was changed.");
  if (!store.metadata) return { skipped: true, reason: "Local folder test store" };
  const report = await withStoreTransaction(store, async () => {
    let status = await databaseStatus();
    if (status.schemaPending) throw new Error("Website startup stopped: PostgreSQL schema is missing or outdated. Publish must apply the development schema before this release starts. No startup DDL was attempted.");
    if (status.documents.length && !status.ready) throw new Error("Website startup stopped: incomplete metadata import. No data was overwritten.");
    const source = await sourceDocuments(store);
    const sourceVersion = recordVersion(source);
    const initial = !status.ready;
    if (initial) {
      const inspection = await inspectMigration(store);
      await importMetadata(store, { digest: inspection.digest });
      status = await databaseStatus();
    }
    const before = {}, next = {}, cursors = {};
    await metadataRead(async (client) => {
      for (const [key, spec] of Object.entries(documents)) {
        const doc = await readDocument(client, key);
        before[key] = doc.value;
        let baseline = doc.legacy_fingerprints;
        if (!baseline) {
          if (initial || doc.source_hash === source[key].hash) baseline = legacyFingerprints(key, source[key].value);
          else if (doc.revision === 1) baseline = legacyFingerprints(key, doc.value);
          else throw new Error(`Website startup stopped: ${key} changed in legacy storage after an older import without a cursor. Reconcile it before publishing; no records were overwritten.`);
        }
        next[key] = reconcileLegacy(key, doc.value, source[key].value, baseline);
        cursors[key] = legacyFingerprints(key, source[key].value);
      }
    });
    validateRelationships(Object.fromEntries(Object.entries(next).map(([key, value]) => [key, { value }])));
    const existingMedia = mediaReferences(before);
    await verifyMediaReferences(store.raw, new Set([...mediaReferences(next)].filter((key) => !existingMedia.has(key))));
    const changedGroups = [];
    await metadataRead(async (client) => {
      for (const [key, value] of Object.entries(next)) {
        if (recordVersion(value) !== recordVersion(before[key])) {
          await writeDocument(client, key, value);
          changedGroups.push(key);
        }
        await client.query(`UPDATE website_documents SET legacy_fingerprints=$2::jsonb, source_hash=$3
          WHERE key=$1 AND (legacy_fingerprints IS DISTINCT FROM $2::jsonb OR source_hash IS DISTINCT FROM $3::text)`,
        [key, JSON.stringify(cursors[key]), source[key].hash]);
        const actual = await readDocument(client, key);
        if (recordVersion(actual.value) !== recordVersion(value)) throw new Error(`Website startup verification failed for ${key}; transaction rolled back.`);
      }
    });
    if (recordVersion(await sourceDocuments(store)) !== sourceVersion) throw new Error("Legacy JSON changed during startup import. Transaction rolled back; pause legacy uploads and retry.");
    return {
      initialImport: initial, changedGroups,
      seededSocials: Object.keys(socialDefaultsMap()).filter((key) => !Object.hasOwn(before["site/links.json"], key)).length,
      verifiedCounts: (await databaseStatus({ includeCounts: true })).counts,
    };
  });
  log("Website metadata ready: " + JSON.stringify(report));
  return report;
}
