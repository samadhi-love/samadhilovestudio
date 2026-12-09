import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { Readable } from "node:stream";
import { unfinishedUploadsPage } from "../lib/song-upload-owner.js";

test("unfinished upload view escapes filenames, hides private payloads and requires confirmation", () => {
  const owner = { id: randomUUID(), owner: true, filename: '<script>alert("x")</script>.wav',
    size: 1024, state: "receiving", expires_at: new Date(), uri: "private-session",
    payload: { fields: { email: "private@example.test" } } };
  const guest = { ...owner, id: randomUUID(), owner: false, filename: "private@example.test.wav", state: "processing", busy: true };
  const html = unfinishedUploadsPage({ uploads: [owner, guest], confirm: owner.id, page: 1, more: true });
  assert.doesNotMatch(html, /<script>|private-session|private@example\.test/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /Guest recording/);
  assert.match(html, /method="post" action="\/owner\/songs\/unfinished\/cancel"/);
  assert.match(html, /Confirm cancellation/);
  assert.match(html, /Keep upload/);
  assert.doesNotMatch(html, new RegExp(`cancel=${guest.id}`));
  assert.match(html, /Next page/);
  assert.match(unfinishedUploadsPage(), /No unfinished uploads/);
  assert.doesNotMatch(unfinishedUploadsPage({ uploads: [owner] }), /Confirm cancellation/);
});

test("owner cancellation is private, durable, race-fenced and removes only temporary storage", {
  skip: process.env.RUN_WEBSITE_DB_TESTS !== "1",
}, async (t) => {
  delete process.env.STORE_DIR;
  process.env.OWNER_PASSWORD = "upload-cancellation-test-password";
  process.env.SESSION_SECRET = "upload-cancellation-test-session";
  process.env.SITE_PUBLIC = "true";
  const { metadataQuery: query, metadataPool, withStoreTransaction } = await import("../lib/metadata.js");
  const records = await import("../lib/song-upload-records.js");
  const { cancelIncompleteAudioUpload, cleanExpiredAudioUploads, handleAudioUploads } = await import("../lib/song-uploads.js");
  const { createAudioUpload, discardAudioUpload, inspectAudioUpload } = await import("../lib/song-upload-storage.js");
  const { getStore } = await import("../lib/store.js");
  const { handle } = await import("../server.js");
  const store = await getStore(), rows = [], media = [];
  const marker = "cancellation-test-" + randomUUID();
  const baseline = async () => createHash("sha256").update(JSON.stringify((await query(
    "SELECT id,payload FROM website_songs ORDER BY id")).rows)).digest("hex");
  const before = await baseline();
  async function insert({ state = "receiving", principal = "owner", uri = null, payload = {} } = {}) {
    const id = randomUUID(), source = `song-uploads/${id}`;
    const row = { id, principal, upload_key: randomUUID(), payload: {
      source, uri, filename: marker + ".wav", size: 100, fingerprint: marker,
      fields: { email: "never-show@example.test" }, ...payload,
    }, state };
    await query(`INSERT INTO website_audio_uploads(id,principal,upload_key,payload,state,expires_at)
      VALUES($1,$2,$3,$4,$5,NOW()+INTERVAL '24 hours')`, [id, principal, row.upload_key, row.payload, state]);
    rows.push(row);
    return row;
  }
  async function call(url, { method = "GET", fields, cookie, origin = "https://site.test", accept } = {}) {
    const body = fields ? new URLSearchParams(fields).toString() : "";
    const req = Readable.from(body ? [Buffer.from(body)] : []);
    Object.assign(req, { method, url, headers: { host: "site.test", origin,
      "content-type": "application/x-www-form-urlencoded", ...(cookie ? { cookie } : {}), ...(accept ? { accept } : {}) } });
    return new Promise((resolve, reject) => {
      const res = { writeHead(status, headers) { this.status = status; this.headers = headers; },
        end(bytes) { this.body = String(bytes || ""); resolve(this); } };
      handle(req, res).catch(reject);
    });
  }
  try {
    await t.test("anonymous and cross-site requests cannot list or cancel", async () => {
      const row = await insert();
      const anon = await call("/owner/songs/unfinished");
      assert.match(anon.body, /Owner password/);
      assert.doesNotMatch(anon.body, new RegExp(marker));
      assert.equal((await call("/owner/songs/unfinished/cancel", {
        method: "POST", fields: { id: row.id }, accept: "application/json",
      })).status, 401);
      const login = await call("/owner/login", { method: "POST", fields: { password: "upload-cancellation-test-password" } });
      assert.equal(login.status, 303);
      const cookie = String(login.headers["Set-Cookie"]).split(";")[0];
      const crossSite = await call("/owner/songs/unfinished/cancel", {
        method: "POST", fields: { id: row.id }, cookie, origin: "https://other.test",
      });
      assert.equal(crossSite.status, 403);
      const listed = await call("/owner/songs/unfinished", { cookie });
      assert.equal(listed.status, 200);
      assert.equal(listed.headers["Cache-Control"], "no-store");
      assert.match(listed.headers["X-Robots-Tag"], /noindex/);
      assert.match(listed.body, /Unfinished uploads/);
      assert.doesNotMatch(listed.body, /never-show@example|upload_key|storage\.googleapis/);
      const confirm = await call(`/owner/songs/unfinished?cancel=${row.id}`, { cookie });
      assert.match(confirm.body, /Confirm cancellation/);
      assert.equal((await records.uploadRecord(row.id, "owner")).state, "receiving", "GET must not cancel");
      const cancelled = await call("/owner/songs/unfinished/cancel", { method: "POST", fields: { id: row.id }, cookie });
      assert.equal(cancelled.status, 303);
      assert.match(cancelled.headers.Location, /done=cancelled/);
      assert.doesNotMatch((await call("/owner/songs/unfinished", { cookie })).body, new RegExp(row.id));
    });
    await t.test("live initialization and conversion leases block cancellation; completion always wins safely", async () => {
      for (const state of ["creating", "receiving", "processing"]) {
        const row = await insert({ state });
        const lease = await records.leaseUpload(row.id, row.principal, [state]);
        await assert.rejects(cancelIncompleteAudioUpload(row.id), { status: 409 });
        assert.equal((await records.uploadRecord(row.id, row.principal)).lease_token, lease.token);
      }
      const row = await insert({ state: "processing" });
      const lease = await records.leaseUpload(row.id, row.principal, ["processing"]);
      await records.commitUpload(lease, async () => ({ saved: true }));
      await assert.rejects(cancelIncompleteAudioUpload(row.id), { status: 409 });
      assert.equal((await records.uploadRecord(row.id, row.principal)).state, "complete");
    });
    await t.test("abandoned conversion cannot commit after cancellation and tombstones block browser retries", async () => {
      const row = await insert({ state: "processing" });
      const lease = await records.leaseUpload(row.id, row.principal, ["processing"]);
      await query("UPDATE website_audio_uploads SET lease_until=NOW()-INTERVAL '1 minute' WHERE id=$1", [row.id]);
      await cancelIncompleteAudioUpload(row.id);
      let persisted = false;
      await assert.rejects(records.commitUpload(lease, async () => { persisted = true; }));
      assert.equal(persisted, false);
      await assert.rejects(records.markUploadProcessing(lease), { status: 409 });
      await assert.rejects(records.uploadRecord(row.id, row.principal), { status: 410 });
      await assert.rejects(records.createUploadRecord(row.principal, row.upload_key, row.payload), { status: 410 });
      await cancelIncompleteAudioUpload(row.id); // Double submit is harmless.
      const req = Readable.from([Buffer.from(JSON.stringify({ id: row.id }))]);
      Object.assign(req, { method: "POST", headers: { "content-type": "application/json" } });
      let reply;
      await handleAudioUploads(req, {}, "/owner/songs/uploads/finish", (_res, status, body) => { reply = { status, body: JSON.parse(body) }; }, { principal: "owner" });
      assert.equal(reply.status, 410);
      assert.doesNotMatch(JSON.stringify(reply), /storage\.googleapis|never-show@example/);
    });
    await t.test("row locking prevents cancellation halfway through the song commit", async () => {
      const row = await insert({ state: "processing" });
      const lease = await records.leaseUpload(row.id, row.principal, ["processing"]);
      // An expired worker still holding the row in its commit transaction wins
      // atomically; the later cancellation must see complete, not a stale token.
      await query("UPDATE website_audio_uploads SET lease_until=NOW()-INTERVAL '1 minute' WHERE id=$1", [row.id]);
      let enter, release;
      const entered = new Promise(resolve => { enter = resolve; });
      const gate = new Promise(resolve => { release = resolve; });
      const committing = records.commitUpload(lease, async () => { enter(); await gate; return { saved: true }; });
      await entered;
      const cancelling = cancelIncompleteAudioUpload(row.id);
      release();
      await committing;
      await assert.rejects(cancelling, { status: 409 });
    });
    await t.test("real storage session is cancelled; public MP3 and cover survive", async () => {
      const row = await insert({ state: "failed" });
      const uri = await createAudioUpload(row.payload.source, "https://site.test", 100);
      row.payload.uri = uri;
      const songId = randomBytes(6).toString("hex");
      for (const key of [`media/${songId}.mp3`, `media/${songId}.jpg`]) {
        media.push(key);
        await store.raw.putBytes(key, Buffer.from(marker));
      }
      Object.assign(row.payload, { audio: media[0], cover: media[1] });
      await query("UPDATE website_audio_uploads SET payload=$2 WHERE id=$1", [row.id, row.payload]);
      await cancelIncompleteAudioUpload(row.id);
      const status = await fetch(uri, { method: "PUT", headers: { "Content-Range": "bytes */100", "Content-Length": "0" }, signal: AbortSignal.timeout(15000) });
      assert.ok([404, 410, 499].includes(status.status), `session status ${status.status}`);
      assert.equal(await inspectAudioUpload(row.payload.source), null);
      for (const key of media) assert.equal((await store.raw.getBytes(key)).toString(), marker);
      const uploaded = await insert();
      await store.raw.putBytes(uploaded.payload.source, Buffer.alloc(100));
      assert.equal((await inspectAudioUpload(uploaded.payload.source)).size, 100);
      await cancelIncompleteAudioUpload(uploaded.id);
      assert.equal(await inspectAudioUpload(uploaded.payload.source), null, "finished private bytes must also be removed");
      const { rows: [tombstone] } = await query("SELECT payload FROM website_audio_uploads WHERE id=$1", [row.id]);
      assert.equal(tombstone.payload.uri, undefined);
      assert.equal(tombstone.payload.fields, undefined);
    });
    await t.test("storage outage leaves cancellation fenced and retriable, including guest and expired uploads", async () => {
      const row = await insert({ principal: `guest:${marker}`, uri: "https://invalid.test/not-a-session" });
      await assert.rejects(cancelIncompleteAudioUpload(row.id), { status: 503 });
      assert.equal((await query("SELECT state FROM website_audio_uploads WHERE id=$1", [row.id])).rows[0].state, "cancelling");
      await assert.rejects(records.uploadRecord(row.id, row.principal), { status: 410 });
      await query("UPDATE website_audio_uploads SET payload=payload-'uri',lease_until=NULL,expires_at=NOW()-INTERVAL '1 minute' WHERE id=$1", [row.id]);
      await cleanExpiredAudioUploads();
      assert.equal((await query("SELECT id FROM website_audio_uploads WHERE id=$1", [row.id])).rowCount, 0);
    });
    assert.equal(await baseline(), before, "saved Songs metadata must remain byte-for-byte unchanged");
  } finally {
    for (const row of rows) await discardAudioUpload(row.payload.source, row.payload.uri).catch(() => {});
    for (const key of media) await store.raw.del(key);
    await withStoreTransaction(store, () => query("DELETE FROM website_audio_uploads WHERE id=ANY($1::text[])", [rows.map(row => row.id)]));
    await metadataPool().end();
  }
});
