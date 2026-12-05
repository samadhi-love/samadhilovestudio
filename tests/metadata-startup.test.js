// Production-like data initialization against isolated, empty TEMP tables in
// development PostgreSQL. No rows from public tables are copied or changed.
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { documents, defaultSongs, recordVersion, metadataPool, metadataStore, metadataRead, withStoreTransaction, exportDatabase } from "../lib/metadata.js";
import { legacyFingerprints, reconcileLegacy, socialDefaultsMap } from "../lib/metadata-reconcile.js";

const song = (id, title) => ({ id, title, genre: "meditation", audio: `media/${id}.mp3`, cover: "", lyrics: "Preserve these exact words — نور", note: "", custom: { preserve: true } });
test("legacy reconciliation imports additions and preserves independently edited database rows", () => {
  const base = defaultSongs(); base.songs.push(song("100000000001", "Original"));
  const current = structuredClone(base); current.songs[0].title = "Owner database edit";
  const incoming = structuredClone(base); incoming.songs.push(song("100000000002", "Late legacy upload"));
  const before = recordVersion(current);
  const next = reconcileLegacy("site/songs.json", current, incoming, legacyFingerprints("site/songs.json", base));
  assert.equal(next.songs.length, 2); assert.equal(next.songs[0].title, "Owner database edit");
  assert.deepEqual(next.songs[1], incoming.songs[1]); assert.equal(recordVersion(current), before);
});
test("unchanged legacy JSON does not resurrect a database deletion or approval", () => {
  const base = defaultSongs(); base.songs.push(song("100000000001", "Removed by owner"));
  const current = structuredClone(base); current.songs = [];
  assert.deepEqual(reconcileLegacy("site/songs.json", current, base, legacyFingerprints("site/songs.json", base)), current);
  const pending = { submissions: [{ id: "100000000001", status: "pending", email: "fixture@example.test" }] };
  const approved = structuredClone(pending); approved.submissions[0].status = "approved"; approved.submissions[0].email = "";
  assert.deepEqual(reconcileLegacy("site/song-submissions.json", approved, pending, legacyFingerprints("site/song-submissions.json", pending)), approved);
});
test("late legacy edits and ordering apply only when the database has not independently changed", () => {
  const base = defaultSongs(); base.songs = [song("100000000001", "One"), song("100000000002", "Two")];
  const incoming = structuredClone(base); incoming.songs.reverse(); incoming.songs[0].title = "Legacy edit";
  assert.deepEqual(reconcileLegacy("site/songs.json", base, incoming, legacyFingerprints("site/songs.json", base)), incoming);
  const conflicting = structuredClone(base); conflicting.songs[1].title = "Different SQL edit";
  assert.throws(() => reconcileLegacy("site/songs.json", conflicting, incoming, legacyFingerprints("site/songs.json", base)), /conflict/);
  assert.equal(conflicting.songs[1].title, "Different SQL edit");
});
test("social seeding preserves explicit empty values, custom links and portrait references", () => {
  const defaults = socialDefaultsMap();
  assert.deepEqual(reconcileLegacy("site/links.json", {}, {}, legacyFingerprints("site/links.json", {})), defaults);
  const current = { ...defaults, Instagram: "", X: "https://x.com/fixture", AboutPortrait: "media/100000000003.jpg" };
  assert.deepEqual(reconcileLegacy("site/links.json", current, {}, legacyFingerprints("site/links.json", {})), current);
});
test("source removals never delete database records or unknown fields", () => {
  const base = defaultSongs(); base.songs.push(song("100000000001", "Keep me"), song("100000000002", "Keep my position")); base.extra = "Keep this header";
  const incoming = defaultSongs();
  assert.deepEqual(reconcileLegacy("site/songs.json", base, incoming, legacyFingerprints("site/songs.json", base)), base);
  incoming.songs = [base.songs[1]];
  assert.deepEqual(reconcileLegacy("site/songs.json", base, incoming, legacyFingerprints("site/songs.json", base)), base);
  const map = JSON.parse('{"constructor":"Preserve this field"}');
  assert.deepEqual(reconcileLegacy("ai/settings.json", {}, map, legacyFingerprints("ai/settings.json", {})), map);
});
test("server never binds a listening socket before initialization, or after failed initialization", async (t) => {
  const { startWebsiteServer } = await import("../../artifacts/samadhi-love-studio/serve.mjs");
  let initialized = false, calls = 0;
  const original = http.Server.prototype.listen;
  const spy = t.mock.method(http.Server.prototype, "listen", function (...args) {
    calls++; assert.equal(initialized, true); return Reflect.apply(original, this, args);
  });
  await assert.rejects(startWebsiteServer({ port: 0, initialize: async () => { throw new Error("Missing schema"); } }), /Missing schema/);
  assert.equal(calls, 0);
  const server = await startWebsiteServer({ port: 0, initialize: async () => { initialized = true; } });
  try { const result = await fetch(`http://127.0.0.1:${server.address().port}/api/healthz`); assert.equal(result.status, 200); }
  finally { server.closeAllConnections(); await new Promise((resolve) => server.close(resolve)); spy.mock.restore(); }
});

test("production-like startup imports latest JSON under lock, preserves values and seeds editable socials", { skip: process.env.RUN_WEBSITE_DB_TESTS !== "1" }, async () => {
  delete process.env.STORE_DIR; delete process.env.FAL_KEY; delete process.env.FAL_API_KEY;
  process.env.AUTO_MEANING = "off";
  const { initializeWebsiteMetadata } = await import("../lib/metadata-startup.js");
  const { startWebsiteServer } = await import("../../artifacts/samadhi-love-studio/serve.mjs");
  const source = Object.fromEntries(Object.entries(documents).map(([key, spec]) => [key, spec.fallback()]));
  source["site/songs.json"].songs = [song("100000000001", "Existing first song"), song("100000000002", "Existing second song")];
  source["site/song-submissions.json"].submissions = [{ id: "100000000003", status: "pending", genre: "meditation", audio: "song-submissions/audio/100000000003.mp3", email: "private-fixture@example.test", name: "Fixture guest", check: { text: { found: [] } } }];
  source["site/song-share-limits.json"].attempts = [{ key: "fixture-quota", at: 1796430000000, ip: "hashed-fixture-ip", browser: "fixture-browser" }];
  source["site/posts.json"] = [{ id: "100000000004", kind: "teaching", status: "published", title: "Unchanged owner fixture", body: "Preserve the exact content", file: "media/100000000004.jpg" }];
  source["site/links.json"] = { AboutPortrait: "media/100000000004.jpg" };
  source["ai/settings.json"].monthlyCapUsd = 17;
  let rawWrites = 0;
  const encoded = () => Object.fromEntries(Object.entries(source).map(([key, value]) => [key, Buffer.from(JSON.stringify(value))]));
  let rawObjects = encoded();
  const raw = {
    async getBytes(key) { return rawObjects[key] || (key.startsWith("media/") || key.startsWith("song-submissions/audio/") ? Buffer.from("existing media fixture") : null); },
    async exists(key) { return Boolean(await this.getBytes(key)); },
    async putBytes() { rawWrites++; throw Error("The importer must not write original objects"); },
    async del() { throw Error("The importer must not delete original objects"); },
  };
  const store = metadataStore(raw), messages = [];
  const run = () => initializeWebsiteMetadata({ store, log: (line) => messages.push(line) });
  try {
    await withStoreTransaction(store, async () => {
      await metadataRead(async (client) => {
        // Explicit fixture-only TEMP DDL, never in the startup implementation.
        for (const name of ["website_documents", "website_genres", "website_songs", "website_submissions", "website_share_limits", "website_links", "website_settings", "website_posts", "website_media_cleanup"]) {
          await client.query(`CREATE TEMP TABLE ${name} (LIKE public.${name} INCLUDING ALL) ON COMMIT DROP`);
        }
      });
      let first;
      const booted = await startWebsiteServer({ port: 0, initialize: async () => { first = await run(); } });
      try {
        const health = await fetch(`http://127.0.0.1:${booted.address().port}/api/healthz`);
        assert.equal(health.status, 200);
      } finally { booted.closeAllConnections(); await new Promise((resolve) => booted.close(resolve)); }
      assert.equal(first.initialImport, true);
      assert.deepEqual(first.verifiedCounts, { songs: 2, genres: 4, submissions: 1, quotaAttempts: 1, links: 6, settings: 5, posts: 1 });
      let snapshot = await exportDatabase(store);
      for (const key of Object.keys(documents)) {
        assert.deepEqual(snapshot.data[key], key === "site/links.json" ? { ...socialDefaultsMap(), ...source[key] } : source[key], key);
      }
      assert.equal(rawWrites, 0);
      const competitor = await metadataPool().connect();
      try {
        const { rows: [lock] } = await competitor.query("SELECT pg_try_advisory_xact_lock(73190425) AS acquired");
        assert.equal(lock.acquired, false, "a second instance cannot enter the import transaction");
      } finally { competitor.release(); }
      const repeat = await run();
      assert.equal(repeat.initialImport, false); assert.deepEqual(repeat.changedGroups, []);
      assert.deepEqual(repeat.verifiedCounts, first.verifiedCounts);

      source["site/songs.json"].songs.push(song("100000000005", "Uploaded on the old live version"));
      source["site/song-submissions.json"].submissions.push({ id: "100000000006", status: "pending", genre: "healing", audio: "song-submissions/audio/100000000006.mp3", email: "second-fixture@example.test" });
      source["site/links.json"].Instagram = "https://www.instagram.com/legacy_fixture/";
      source["ai/settings.json"].monthlyCapUsd = 19;
      rawObjects = encoded();
      const late = await run();
      assert.equal(late.verifiedCounts.songs, 3); assert.equal(late.verifiedCounts.submissions, 2);
      snapshot = await exportDatabase(store);
      assert.equal(snapshot.data["ai/settings.json"].monthlyCapUsd, 19);
      assert.equal(snapshot.data["site/links.json"].Instagram, source["site/links.json"].Instagram);
      assert.deepEqual(snapshot.data["site/songs.json"].songs, source["site/songs.json"].songs);

      // Same owner persistence path as the editable links form. A blank means
      // hidden, never "please seed this default again".
      const { saveLinks, refresh } = await import("../lib/posts.js");
      await saveLinks({ Instagram: "" }); await run();
      assert.equal((await exportDatabase(store)).data["site/links.json"].Instagram, "");
      await saveLinks({ Instagram: socialDefaultsMap().Instagram });
      await refresh({ force: true });
      // Render the real templates without changing private-preview settings.
      const { pages } = await import("../lib/pages.js");
      for (const path of ["/", "/about", "/teachings/the-seven-chakras"]) {
        const body = pages.route(path, new URLSearchParams());
        for (const url of Object.values(socialDefaultsMap())) {
          const escaped = url.replaceAll("&", "&amp;");
          assert.ok(body.split(`href="${escaped}"`).length >= (path === "/" ? 2 : 3), `${path}: social row and footer include ${url}`);
        }
      }
      assert.ok(messages.every((line) => line.startsWith("Website metadata ready: ")));
      assert.ok(messages.every((line) => !line.includes("private-fixture@example.test")));
      assert.equal(rawWrites, 0);
      // No silent conflict resolution: both editors' values stay intact.
      const valueBefore = await exportDatabase(store);
      source["site/links.json"].Instagram = "https://www.instagram.com/conflicting_fixture/";
      rawObjects = encoded();
      await assert.rejects(run(), /conflict/);
      assert.deepEqual((await exportDatabase(store)).data, valueBefore.data);
      await metadataRead(async (client) => {
        await client.query("SAVEPOINT missing_schema_fixture");
        await client.query("ALTER TABLE pg_temp.website_documents RENAME COLUMN legacy_fingerprints TO fixture_hidden_cursor");
      });
      await assert.rejects(run(), /schema is missing or outdated.*Publish/);
      await metadataRead((client) => client.query("ROLLBACK TO SAVEPOINT missing_schema_fixture"));
      assert.deepEqual((await exportDatabase(store)).data, valueBefore.data);
    });
  } finally { await metadataPool().end(); }
});
