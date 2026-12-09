// node scripts/check-large-song-upload.mjs --run --restart
// Real development PostgreSQL + App Storage + ffmpeg. No original rows are
// copied or written: an empty private schema contains only synthetic fixtures.
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { launchWorker, post, credentials } from "./process.mjs";

const tables = ["website_documents", "website_genres", "website_songs", "website_submissions",
  "website_share_limits", "website_links", "website_settings", "website_posts",
  "website_media_cleanup", "website_audio_uploads"];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export async function checkUploadRestarts() {
  if (process.env.REPLIT_DEPLOYMENT || process.env.NODE_ENV === "production" ||
      !process.env.REPLIT_DEV_DOMAIN || !process.env.DATABASE_URL || process.env.STORE_DIR) {
    throw Error("Restart checks require the Replit development workspace, PostgreSQL and real App Storage.");
  }
  const schema = "upload_restart_" + randomUUID().replaceAll("-", "");
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const generated = path.join(root, "generated-artifacts");
  await mkdir(generated, { recursive: true });
  const dir = await mkdtemp(path.join(generated, "upload-restart-"));
  const manifestPath = path.join(dir, "cleanup.json");
  const manifest = { schema, sources: [], media: [] };
  const remember = () => writeFile(manifestPath, JSON.stringify(manifest, null, 2));
  await remember(); // identifiers only; never credentials or copies of owner data
  const originalUrl = process.env.DATABASE_URL;
  const admin = new pg.Pool({ connectionString: originalUrl, max: 2 });
  const children = [], results = [];
  let store, metadata, isolated, created = false, cleaned = false;
  const snapshot = async () => {
    const values = [];
    for (const table of tables) {
      // Hash original data in PostgreSQL; do not export personal data to disk.
      const { rows: [row] } = await admin.query(
        `SELECT md5(COALESCE(string_agg(j::text, '' ORDER BY j::text),'')) AS hash
         FROM (SELECT to_jsonb(t) AS j FROM public.${table} t) s`);
      values.push(row.hash);
    }
    return values;
  };
  const before = await snapshot();
  try {
    await admin.query(`CREATE SCHEMA ${schema}`);
    created = true;
    for (const table of tables) {
      await admin.query(`CREATE TABLE ${schema}.${table} (LIKE public.${table} INCLUDING ALL)`);
    }
    const scopedUrl = new URL(originalUrl);
    // No public fallback: an omitted table must fail rather than touch real data.
    scopedUrl.searchParams.set("options", `-c search_path=${schema}`);
    process.env.DATABASE_URL = scopedUrl.toString();
    metadata = await import("../../lib/metadata.js");
    isolated = metadata.metadataPool();
    const { rows: [scope] } = await isolated.query("SELECT current_schema() AS name");
    assert.equal(scope.name, schema);
    for (const [key, spec] of Object.entries(metadata.documents)) {
      await metadata.writeDocument(isolated, key, spec.fallback(), { importing: true });
    }
    store = await (await import("../../lib/store.js")).getStore();
    assert.equal(store.kind, "app-storage");
    const { discardAudioUpload } = await import("../../lib/song-upload-storage.js");
    const { uploadRecord, commitUpload, renewUploadLease, updateUploadLease } = await import("../../lib/song-upload-records.js");
    const ownerPassword = randomUUID(), sessionSecret = randomUUID();
    // Whitelist environment: the child cannot make AI calls with inherited keys.
    const env = {
      PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: dir,
      DATABASE_URL: scopedUrl.toString(), NODE_ENV: "development",
      SAMADHI_UPLOAD_RESTART_CHECK: "1", SITE_PUBLIC: "true",
      OWNER_PASSWORD: ownerPassword, SESSION_SECRET: sessionSecret,
      ...(process.env.STORAGE_BUCKET ? { STORAGE_BUCKET: process.env.STORAGE_BUCKET } : {}),
      ...(process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID ? { DEFAULT_OBJECT_STORAGE_BUCKET_ID: process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID } : {}),
    };
    const worker = async stage => {
      const w = launchWorker(env, stage);
      children.push(w);
      const ready = await w.waitFor(message => message.origin);
      assert.equal(ready.pid, w.child.pid);
      return { ...w, origin: ready.origin };
    };
    const wav = path.join(dir, "synthetic.wav");
    await promisify(execFile)("ffmpeg", ["-nostdin", "-v", "error", "-f", "lavfi", "-i",
      "sine=frequency=174:sample_rate=48000", "-t", "3", "-ac", "2", "-c:a", "pcm_s16le", wav]);
    const bytes = await readFile(wav);
    // Another unfinished upload's source is a sentinel for cleanup isolation.
    const sentinel = `song-uploads/${randomUUID()}`;
    manifest.sources.push(sentinel); await remember();
    const sentinelBytes = Buffer.from("Unrelated synthetic upload; never remove during another upload's recovery.");
    await store.putBytes(sentinel, sentinelBytes);
    await isolated.query(`INSERT INTO website_audio_uploads(id,principal,upload_key,payload,state,expires_at)
      VALUES($1,'owner',$2,$3,'receiving',NOW()+INTERVAL '24 hours')`,
    [sentinel.split("/")[1], randomUUID(), { source: sentinel, filename: "unrelated.wav", size: sentinelBytes.length }]);
    const sentinelAudio = `media/${randomBytes(6).toString("hex")}.mp3`;
    manifest.media.push(sentinelAudio); await remember();
    await store.putBytes(sentinelAudio, bytes);
    for (const guest of [false, true]) {
      for (const stage of ["stored", "conversion", "commit", "committed"]) {
        const first = await worker(stage);
        const auth = await credentials(first.origin, ownerPassword, guest);
        const prefix = guest ? "/music/share/uploads" : "/owner/songs/uploads";
        const title = `${schema} ${guest ? "guest" : "owner"} ${stage}`;
        const form = new FormData(), uploadKey = randomUUID();
        form.set("audioMeta", JSON.stringify({
          filename: "synthetic.wav", size: bytes.length, fingerprint: title, uploadKey,
        }));
        for (const [key, value] of Object.entries({ title, genre: "meditation",
          ...(guest ? { name: "Synthetic restart fixture", rights: "1", token: auth.token } : {}) })) form.set(key, value);
        const started = await post(first.origin, prefix + "/start", form, auth.cookie);
        assert.equal(started.state, "receiving");
        const rowBefore = (await isolated.query("SELECT * FROM website_audio_uploads WHERE id=$1", [started.id])).rows[0];
        manifest.sources.push(rowBefore.payload.source);
        manifest.media.push(rowBefore.payload.audio);
        await remember(); // record every object before the first byte is uploaded
        const put = await fetch(started.uri, {
          method: "PUT", headers: { "Content-Type": "application/octet-stream",
            "Content-Range": `bytes 0-${bytes.length - 1}/${bytes.length}` }, body: bytes,
          signal: AbortSignal.timeout(30000),
        });
        assert.ok([200, 201].includes(put.status), "Synthetic storage upload must complete");
        assert.ok(await store.exists(rowBefore.payload.source));
        if (stage !== "stored") {
          await post(first.origin, prefix + "/finish", { id: started.id }, auth.cookie);
          const stopped = await first.waitFor(message => message.stage === stage);
          if (stage === "conversion") assert.equal(stopped.converterStopped, true);
        }
        const deadLease = (await isolated.query("SELECT * FROM website_audio_uploads WHERE id=$1", [started.id])).rows[0];
        await first.kill();
        const second = await worker();
        assert.notEqual(second.child.pid, first.child.pid, "Recovery must use another process");
        const principal = rowBefore.principal;
        const targetTable = guest ? "website_submissions" : "website_songs";
        const key = guest ? rowBefore.payload.reservationKey : uploadKey;
        const count = async () => Number((await isolated.query(
          `SELECT count(*) AS n FROM ${targetTable} WHERE upload_key=$1`, [key])).rows[0].n);
        if (["conversion", "commit"].includes(stage)) {
          assert.equal(await count(), 0, "Death inside the transaction must roll back catalogue insertion");
          const busy = await post(second.origin, prefix + "/finish", { id: started.id }, auth.cookie);
          assert.equal(busy.state, "processing", "Live lease must not be stolen");
          const stillBusy = await uploadRecord(started.id, principal);
          assert.equal(stillBusy.lease_token, deadLease.lease_token);
          // Advance ONLY this fixture's lease instead of sleeping two minutes.
          await isolated.query("UPDATE website_audio_uploads SET lease_until=NOW()-INTERVAL '1 second' WHERE id=$1 AND lease_token=$2",
            [started.id, deadLease.lease_token]);
        } else if (stage === "committed") {
          assert.equal(await count(), 1, "Commit must survive a lost response");
          assert.ok(await store.exists(rowBefore.payload.source), "Fault must occur before source cleanup");
        }
        const third = await worker();
        await Promise.all([second, third].map(w => post(w.origin, prefix + "/finish", { id: started.id }, auth.cookie)));
        const deadline = Date.now() + 90000;
        let complete;
        do {
          complete = await post(second.origin, prefix + "/finish", { id: started.id }, auth.cookie);
          assert.notEqual(complete.state, "failed", complete.error);
          assert.ok(Date.now() < deadline, "Recovery exceeded 90 seconds");
          if (complete.state !== "complete") await sleep(100);
        } while (complete.state !== "complete");
        assert.equal(await count(), 1, "Concurrent recovery must insert exactly once");
        assert.deepEqual((await post(third.origin, prefix + "/finish", { id: started.id }, auth.cookie)).result, complete.result);
        assert.equal(await count(), 1, "Replayed finish must not duplicate a catalogue entry");
        if (deadLease.lease_token) {
          const stale = { ...deadLease, token: deadLease.lease_token };
          let persisted = false;
          await assert.rejects(commitUpload(stale, async () => { persisted = true; }), /recovered by another server/);
          assert.equal(persisted, false, "A stale token must never reach persistence");
          await renewUploadLease(stale);
          await assert.rejects(updateUploadLease(stale, "failed", stale.payload), /Another server/);
        }
        const saved = await uploadRecord(started.id, principal);
        assert.equal(saved.lease_token, null);
        assert.equal(saved.payload.uri, null);
        assert.deepEqual(saved.payload.fields, {});
        assert.equal(await store.exists(rowBefore.payload.source), false);
        assert.ok(await store.exists(rowBefore.payload.audio), "Recovery cleanup must retain published/private submission audio");
        assert.deepEqual(await store.getBytes(sentinel), sentinelBytes, "Other unfinished upload must remain unchanged");
        assert.deepEqual(await store.getBytes(sentinelAudio), bytes, "Unrelated saved media must remain unchanged");
        for (const key of manifest.media) assert.ok(await store.exists(key), "Earlier recovered recordings must remain stored");
        const quotas = Number((await isolated.query("SELECT count(*) AS n FROM website_share_limits WHERE id=$1",
          [rowBefore.payload.reservationKey || "no-reservation"])).rows[0].n);
        assert.equal(quotas, guest ? 1 : 0, "Recovery must not reserve the guest quota twice");
        results.push({ role: guest ? "guest" : "owner", stage, exactlyOnce: true, cleanupIsolated: true });
        await Promise.all([second.kill(), third.kill()]);
        // Each guest gets a new signed browser identity; clear only this fixture's
        // quota so eight scenarios do not hit the shared loopback IP daily cap.
        if (guest) await isolated.query("DELETE FROM website_share_limits WHERE id=$1", [rowBefore.payload.reservationKey]);
        console.log(`PASS ${guest ? "guest" : "owner"} restart at ${stage}`);
      }
    }
    assert.deepEqual(await snapshot(), before, "Original development data must remain unchanged");
    // The cleanup assertion below also covers converted-but-uncommitted media.
    for (const key of manifest.sources) await discardAudioUpload(key, null);
    for (const key of manifest.media) await store.del(key);
    for (const key of [...manifest.sources, ...manifest.media]) assert.equal(await store.exists(key), false);
    cleaned = true;
    await writeFile(path.join(dir, "result.json"), JSON.stringify({ results, originalDataUnchanged: true, fixtureObjectsRemoved: true }, null, 2));
    console.log(JSON.stringify({ restartScenariosPassed: results.length, originalDataUnchanged: true, fixtureObjectsRemoved: true }));
  } finally {
    await Promise.all(children.map(child => child.kill()));
    if (store && !cleaned) {
      // Narrow manifest-owned keys only. Retain the manifest if cleanup fails.
      for (const key of manifest.sources) await store.del(key);
      for (const key of manifest.media) await store.del(key);
      cleaned = true;
    }
    if (isolated) await isolated.end();
    process.env.DATABASE_URL = originalUrl;
    if (created) await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    assert.deepEqual(await snapshot(), before, "Original data changed during restart checks");
    await admin.end();
    if (cleaned) await rm(dir, { recursive: true, force: true });
    else console.error("Fixture cleanup manifest retained at " + manifestPath);
  }
}
