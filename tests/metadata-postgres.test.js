// Explicit opt-in integration pass against development PostgreSQL + App Storage.
// Only uniquely identified fixtures are created/removed. No production target or paid AI calls.
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, createHmac } from "node:crypto";
import { Readable } from "node:stream";
import { execFileSync, spawn } from "node:child_process";
import {
  metadataPool, withStoreTransaction, recordVersion, exportDatabase, deferMediaDeletion, flushMediaCleanup,
} from "../lib/metadata.js";

test("PostgreSQL migration, cross-process writes, owner backup and Songs moderation", { skip: process.env.RUN_WEBSITE_DB_TESTS !== "1" }, async (t) => {
  delete process.env.STORE_DIR;
  delete process.env.FAL_KEY; delete process.env.FAL_API_KEY;
  process.env.AUTO_MEANING = "off";
  process.env.OWNER_PASSWORD = "database-fixture-owner-password";
  process.env.PREVIEW_PASSWORD = "database-fixture-preview";
  process.env.SESSION_SECRET = "database-fixture-session-secret";
  process.env.SITE_PUBLIC = "false";
  const { getStore } = await import("../lib/store.js");
  const { inspectMigration, importMetadata } = await import("../lib/metadata-import.js");
  const { uploadSongs, refreshSongs, editSong, deleteSong } = await import("../lib/songs.js");
  const { decideSongSubmission, settleSongChecksForTests } = await import("../lib/song-sharing.js");
  const { handle } = await import("../server.js");
  const { saveMedia } = await import("../lib/posts.js");
  const store = await getStore(), marker = randomBytes(6).toString("hex");
  const linkKeys = ["_postgres_test_a_" + marker, "_postgres_test_b_" + marker];
  const songIds = new Set(), submissionIds = new Set();
  const retainedMedia = [];
  const retainedLink = "_postgres_retained_" + marker;
  let guestBrowser = "";
  const before = await exportDatabase(store);
  const sourceBefore = await inspectMigration(store);
  const body = (fields) => new URLSearchParams(fields).toString();
  const auth = "Basic " + Buffer.from("samadhi:database-fixture-preview").toString("base64");
  async function call(url, { method = "GET", bytes, type, cookie } = {}) {
    return new Promise((resolve, reject) => {
      const req = Readable.from(bytes ? [Buffer.from(bytes)] : []);
      Object.assign(req, { url, method, headers: { host: "database.test", authorization: auth, "x-forwarded-for": "203.0.113.198",
        ...(bytes ? { "content-type": type || "application/x-www-form-urlencoded" } : {}), ...(cookie ? { cookie } : {}),
        ...(method === "POST" ? { origin: "https://database.test" } : {}) } });
      const chunks = [];
      const res = { status: 0, headers: {}, headersSent: false,
        writeHead(status, headers) { this.status = status; this.headers = headers; this.headersSent = true; },
        write(b) { chunks.push(Buffer.from(b)); return true; },
        end(b) { if (b) chunks.push(Buffer.from(b)); this.body = Buffer.concat(chunks); this.text = this.body.toString(); resolve(this); },
      };
      handle(req, res).catch(reject);
    });
  }
  function multipart(fields, audio) {
    const boundary = "database-fixture-" + marker, chunks = [];
    for (const [name, value] of Object.entries(fields)) chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`));
    chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="audio"; filename="fixture.mp3"\r\nContent-Type: audio/mpeg\r\n\r\n`), audio, Buffer.from(`\r\n--${boundary}--\r\n`));
    return { bytes: Buffer.concat(chunks), type: `multipart/form-data; boundary=${boundary}` };
  }
  const fixtureAudio = (format) => execFileSync("ffmpeg", ["-nostdin", "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=220:duration=1", "-f", format, "pipe:1"], { maxBuffer: 1024 * 1024 });
  const mp3 = fixtureAudio("mp3"), wav = fixtureAudio("wav");
  let guestCookie = "";
  async function guestSubmit(label) {
    const form = await call("/music/share", { cookie: guestCookie });
    if (!guestCookie) {
      guestCookie = String(form.headers["Set-Cookie"] || "").split(";")[0];
      const id = guestCookie.split("=")[1].split(".")[0];
      guestBrowser = createHmac("sha256", process.env.SESSION_SECRET).update("browser:" + id).digest("hex");
    }
    const token = /name="token" value="([^"]+)"/.exec(form.text)?.[1];
    assert.ok(token);
    const response = await call("/music/share", { method: "POST", cookie: guestCookie, ...multipart({
      token, title: "Database QA " + marker + " " + label, name: "Database fixture", email: marker + "@example.invalid", note: "Temporary integration fixture", rights: "1", genre: "meditation",
    }, mp3) });
    const pending = JSON.parse((await store.getBytes("site/song-submissions.json")).toString()).submissions;
    const row = pending.find((s) => s.title === "Database QA " + marker + " " + label);
    if (row) submissionIds.add(row.id);
    return { response, row };
  }
  try {
    await t.test("idempotent import leaves current database rows and all original objects unchanged", async () => {
      const result = await importMetadata(store, { digest: sourceBefore.digest });
      assert.equal(result.alreadyImported, true);
      assert.deepEqual((await exportDatabase(store)).data, before.data);
      assert.deepEqual((await inspectMigration(store)).sources, sourceBefore.sources);
    });
    await t.test("two separate Node processes do not lose simultaneous metadata writes", async () => {
      const code = `import{metadataStore,withStoreTransaction,metadataPool}from'./lib/metadata.js';
        const s=metadataStore({getBytes(){throw Error('No legacy fallback expected')},putBytes(){throw Error('No legacy write allowed')}});
        await withStoreTransaction(s,async()=>{const v=JSON.parse(await s.getBytes('site/links.json'));v[process.argv[1]]='fixture';
        await new Promise(r=>setTimeout(r,80));await s.putBytes('site/links.json',Buffer.from(JSON.stringify(v)))});
        await metadataPool().end();`;
      const run = (key) => new Promise((resolve, reject) => {
        const child = spawn(process.execPath, ["--input-type=module", "-e", code, key], { cwd: new URL("..", import.meta.url), stdio: ["ignore", "ignore", "pipe"] });
        let err = ""; child.stderr.on("data", (b) => { err += b.toString(); });
        child.on("error", reject); child.on("close", (status) => status === 0 ? resolve() : reject(new Error(err)));
      });
      await Promise.all(linkKeys.map(run));
      const links = JSON.parse(await store.getBytes("site/links.json"));
      for (const key of linkKeys) assert.equal(links[key], "fixture");
    });
    let ownerSong;
    await t.test("real MP3 and WAV conversion are saved in PostgreSQL without rewriting JSON", async () => {
      const first = await uploadSongs({ title: ["Database QA " + marker], genre: ["meditation"], uploadKey: ["database-" + marker] }, { audio: [{ filename: "fixture.mp3", bytes: mp3 }] });
      first.forEach((s) => songIds.add(s.id)); ownerSong = first[0];
      const second = await uploadSongs({ title: ["Database QA WAV " + marker], genre: ["meditation"] }, { audio: [{ filename: "fixture.wav", bytes: wav }] });
      second.forEach((s) => songIds.add(s.id));
      const state = await refreshSongs({ force: true });
      for (const id of songIds) assert.ok(state.songs.some((s) => s.id === id && s.audio.endsWith(".mp3")));
      assert.deepEqual((await inspectMigration(store)).sources, sourceBefore.sources);
    });
    await t.test("stale song edits fail instead of overwriting a newer edit", async () => {
      const revision = recordVersion(ownerSong);
      await editSong({ id: [ownerSong.id], title: ["Database QA changed " + marker], genre: ["meditation"], revision: [revision] }, {});
      await assert.rejects(editSong({ id: [ownerSong.id], title: ["stale"], genre: ["meditation"], revision: [revision] }, {}), /changed in another session/);
      assert.match((await refreshSongs({ force: true })).songs.find((s) => s.id === ownerSong.id).title, /changed/);
    });
    await t.test("guest approval commits catalogue and receipt together; contacts stay private", async () => {
      const { response, row } = await guestSubmit("approve");
      assert.equal(response.status, 303); assert.ok(row);
      assert.ok(await store.raw.getBytes(row.audio));
      await decideSongSubmission(row.id, "approve"); songIds.add(row.id);
      assert.ok((await refreshSongs({ force: true })).songs.some((s) => s.id === row.id && s.source === "community"));
      const receipt = JSON.parse(await store.getBytes("site/song-submissions.json")).submissions.find((s) => s.id === row.id);
      assert.equal(receipt.status, "approved"); assert.equal(receipt.audio, "");
      assert.equal(await store.raw.getBytes(row.audio), null);
      const publicPage = await call("/music");
      assert.equal(publicPage.status, 200); assert.ok(!publicPage.text.includes(marker + "@example.invalid"));
    });
    await t.test("rejection deletes only the fixture recording and private submission", async () => {
      const { response, row } = await guestSubmit("reject");
      assert.equal(response.status, 303); assert.ok(row);
      await decideSongSubmission(row.id, "reject");
      assert.equal(await store.raw.getBytes(row.audio), null);
      assert.ok(!JSON.parse(await store.getBytes("site/song-submissions.json")).submissions.some((s) => s.id === row.id));
    });
    await t.test("persistent upload quotas reject a fourth attempt before uploading", async () => {
      assert.equal((await guestSubmit("third")).response.status, 303);
      assert.equal((await guestSubmit("fourth")).response.status, 429);
    });
    await t.test("rollback cannot delete a recording or commit half an operation", async () => {
      const previous = JSON.parse(await store.getBytes("site/links.json"));
      await assert.rejects(withStoreTransaction(store, async () => {
        await store.putBytes("site/links.json", Buffer.from(JSON.stringify({ ...previous, [linkKeys[0]]: "rolled back" })));
        await deferMediaDeletion(store, [ownerSong.audio]);
        throw new Error("fixture rollback");
      }), /fixture rollback/);
      assert.deepEqual(JSON.parse(await store.getBytes("site/links.json")), previous);
      assert.ok(await store.raw.getBytes(ownerSong.audio));
    });
    await t.test("accepted pictures are retained when a reference is intentionally hidden", async () => {
      const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j7ioAAAAASUVORK5CYII=", "base64");
      const picture = await saveMedia("photo", png, { stage: true });
      retainedMedia.push(picture);
      await withStoreTransaction(store, async () => {
        const links = JSON.parse(await store.getBytes("site/links.json"));
        await store.putBytes("site/links.json", Buffer.from(JSON.stringify({ ...links, [retainedLink]: picture })));
      });
      const jobs = await metadataPool().query("SELECT key FROM website_media_cleanup WHERE key=$1", [picture]);
      assert.equal(jobs.rows.length, 0, "accepted uploads are not left as staged orphans");
      await withStoreTransaction(store, async () => {
        const links = JSON.parse(await store.getBytes("site/links.json")); delete links[retainedLink];
        await store.putBytes("site/links.json", Buffer.from(JSON.stringify(links)));
      });
      await flushMediaCleanup(store);
      assert.ok(await store.raw.getBytes(picture), "hiding a portrait/reference must not delete its picture");
    });
    await t.test("owner download is complete and noindexed; anonymous users cannot export", async () => {
      const login = await call("/owner/login", { method: "POST", bytes: body({ password: "database-fixture-owner-password" }) });
      assert.equal(login.status, 303);
      const cookie = String(login.headers["Set-Cookie"]).split(";")[0];
      const exported = await call("/owner/export", { cookie });
      assert.equal(exported.status, 200); assert.match(exported.headers["X-Robots-Tag"], /noindex/);
      const data = JSON.parse(exported.text);
      assert.equal(data.version, 1); assert.equal(Object.keys(data.data).length, 6);
      assert.ok(data.data["site/songs.json"].songs.some((s) => s.id === ownerSong.id));
      assert.ok(data.data["site/song-submissions.json"].submissions.some((s) => submissionIds.has(s.id)));
      assert.ok(!exported.text.includes("database-fixture-owner-password"));
      const anonymous = await call("/owner/export");
      assert.ok(!anonymous.text.includes('"samadhi-love-database"'));
    });
  } finally {
    await settleSongChecksForTests();
    // Metadata/source objects belonging to the owner are never reset or replaced.
    for (const id of submissionIds) await decideSongSubmission(id, "reject").catch(() => {});
    for (const id of songIds) await deleteSong(id).catch(() => {});
    await withStoreTransaction(store, async () => {
      const links = JSON.parse(await store.getBytes("site/links.json"));
      for (const key of linkKeys) delete links[key];
      delete links[retainedLink];
      await store.putBytes("site/links.json", Buffer.from(JSON.stringify(links)));
      const state = JSON.parse(await store.getBytes("site/song-submissions.json"));
      state.submissions = state.submissions.filter((s) => !submissionIds.has(s.id));
      await store.putBytes("site/song-submissions.json", Buffer.from(JSON.stringify(state)));
      const quota = JSON.parse(await store.getBytes("site/song-share-limits.json"));
      quota.attempts = quota.attempts.filter((r) => r.browser !== guestBrowser);
      await store.putBytes("site/song-share-limits.json", Buffer.from(JSON.stringify(quota)));
      await deferMediaDeletion(store, retainedMedia);
    });
    await flushMediaCleanup(store);
    assert.deepEqual((await exportDatabase(store)).data, before.data, "all real data and ordering were preserved after fixture cleanup");
    assert.deepEqual((await inspectMigration(store)).sources, sourceBefore.sources, "original App Storage JSON objects are byte-for-byte unchanged");
    await metadataPool().end();
  }
});
