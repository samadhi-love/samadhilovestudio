import { test } from "node:test";
import assert from "node:assert/strict";
import { recordVersion, validateDocument, defaultSongs, documents, sourceHash } from "../lib/metadata.js";
import { inspectTransfer } from "../lib/metadata-import.js";

test("migration validation rejects malformed/duplicate records without normalizing content", () => {
  const original = { ...defaultSongs(), custom: { text: "أهلاً — untouched", empty: "", disabled: false }, songs: [{ id: "legacy", title: " Exact words ", genre: "meditation", unknown: { x: 0 } }] };
  const before = JSON.stringify(original);
  validateDocument("site/songs.json", original);
  assert.equal(JSON.stringify(original), before);
  assert.throws(() => validateDocument("site/songs.json", { ...original, songs: [original.songs[0], original.songs[0]] }), /duplicate/);
  assert.throws(() => validateDocument("site/song-submissions.json", { submissions: {} }), /Invalid/);
  assert.throws(() => validateDocument("ai/settings.json", []), /Invalid/);
  assert.throws(() => validateDocument("site/song-share-limits.json", { attempts: [{ key: "quota", at: "yesterday" }] }), /timestamp/);
});
test("record versions preserve values and array order but ignore JSON object key order", () => {
  assert.equal(recordVersion({ a: 0, b: false, c: { x: "", y: null } }), recordVersion({ c: { y: null, x: "" }, b: false, a: 0 }));
  assert.notEqual(recordVersion([1, 2]), recordVersion([2, 1]));
  assert.notEqual(recordVersion({ a: false }), recordVersion({ a: null }));
});
test("initial production handoff reviews the whole export and refuses changed legacy sources", async () => {
  const original = Object.fromEntries(Object.entries(documents).map(([key, spec]) => [key, Buffer.from(JSON.stringify(spec.fallback()))]));
  const raw = { async getBytes(key) { return original[key] || null; } };
  const data = Object.fromEntries(Object.entries(original).map(([key, bytes]) => [key, JSON.parse(bytes)]));
  data["site/songs.json"].songs.push({ id: "preview-new", title: "Preserve this preview upload", genre: "meditation", audio: "media/example.mp3" });
  const transfer = { format: "samadhi-love-database", version: 1, data,
    migration: Object.entries(original).map(([key, bytes]) => ({ key, source_hash: sourceHash(bytes) })) };
  const selected = Buffer.from(JSON.stringify(transfer));
  assert.equal((await inspectTransfer(raw, selected)).counts.songs, 1);
  assert.equal((await inspectTransfer(raw, selected)).transferDigest, sourceHash(selected));
  original["site/links.json"] = Buffer.from('{"newLiveChange":"preserve me"}');
  await assert.rejects(inspectTransfer(raw, selected), /Legacy\/live JSON changed/);
  assert.equal(JSON.parse(original["site/links.json"]).newLiveChange, "preserve me");
  await assert.rejects(inspectTransfer(raw, Buffer.from('{"format":"other"}')), /complete PostgreSQL owner export/);
});
