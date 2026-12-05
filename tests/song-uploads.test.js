import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import vm from "node:vm";
import { validateAudioGrant, AUDIO_UPLOAD_LIMITS } from "../lib/song-upload-media.js";

const MiB = 1024 * 1024;
test("direct upload grants retain the 150 MB WAV and 30 MB MP3 limits", () => {
  const grant = { filename: "recording.wav", size: 150 * MiB, fingerprint: "file-fingerprint", uploadKey: randomUUID() };
  assert.equal(validateAudioGrant(grant).size, AUDIO_UPLOAD_LIMITS.wav);
  assert.throws(() => validateAudioGrant({ ...grant, size: grant.size + 1 }), /150 MB/);
  assert.equal(validateAudioGrant({ ...grant, filename: "recording.MP3", size: 30 * MiB }).kind, "mp3");
  assert.throws(() => validateAudioGrant({ ...grant, filename: "recording.mp3", size: 30 * MiB + 1 }), /30 MB/);
  for (const change of [{ size: -1 }, { size: 0 }, { size: 5.5 }, { filename: "recording.exe" }, { uploadKey: "../../bad" }, { fingerprint: null }]) {
    assert.throws(() => validateAudioGrant({ ...grant, ...change }));
  }
});

async function browserFixture({ disconnect = false, outage = false, blockedStorage = false } = {}) {
  const code = await readFile(new URL("../public/song-upload.js", import.meta.url), "utf8");
  const cache = new Map(), chunks = [], metadata = [], progress = [];
  let offset = 0, dropped = false, offline = outage, maxAudioRequest = 0, finishes = 0;
  class XHR {
    constructor() { this.upload = {}; this.headers = {}; this.responseHeaders = {}; }
    open(method, url) { this.method = method; this.url = url; }
    setRequestHeader(key, value) { this.headers[key] = value; }
    getResponseHeader(key) { return this.responseHeaders[key] || null; }
    send(body) {
      setImmediate(() => {
        if (this.url.startsWith("/")) {
          if (this.url.endsWith("/start")) {
            assert.equal(body.has("audio"), false, "audio must never travel through the deployment");
            const meta = JSON.parse(body.get("audioMeta"));
            metadata.push(meta);
            this.status = 200;
            this.responseText = JSON.stringify({ ok: true, id: "fixture-id", state: "receiving", uri: "https://storage.googleapis.com/upload-fixture" });
          } else {
            finishes++;
            this.status = finishes === 1 ? 202 : 200;
            this.responseText = JSON.stringify({ ok: true, id: "fixture-id", state: finishes === 1 ? "processing" : "complete", result: { songs: [{ id: "stored-once" }] } });
          }
          return this.onload();
        }
        const range = this.headers["Content-Range"];
        if (range.startsWith("bytes */")) {
          if (offline) return this.onerror();
          this.status = offset === Number(range.slice(8)) ? 200 : 308;
          if (offset) this.responseHeaders.Range = "bytes=0-" + (offset - 1);
          return this.onload();
        }
        const match = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(range);
        assert.ok(match);
        const start = Number(match[1]), end = Number(match[2]) + 1, total = Number(match[3]);
        assert.equal(start, offset);
        assert.equal(body.size, end - start);
        maxAudioRequest = Math.max(maxAudioRequest, body.size);
        assert.ok(body.size <= 4 * MiB);
        chunks.push(start);
        offset = end;
        this.upload.onprogress?.({ lengthComputable: true, loaded: body.size, total: body.size });
        if (disconnect && !dropped && start === 4 * MiB) { dropped = true; return this.onerror(); }
        this.status = offset === total ? 200 : 308;
        this.responseHeaders.Range = "bytes=0-" + (offset - 1);
        this.onload();
      });
    }
  }
  const window = { crypto: globalThis.crypto };
  vm.runInNewContext(code, {
    window, crypto: globalThis.crypto, XMLHttpRequest: XHR, Blob, File, FormData, Uint8Array,
    sessionStorage: {
      getItem: key => { if (blockedStorage) throw Error("storage blocked"); return cache.get(key); },
      setItem: (key, value) => { if (blockedStorage) throw Error("storage blocked"); cache.set(key, value); },
      removeItem: key => { if (blockedStorage) throw Error("storage blocked"); cache.delete(key); },
    },
    setTimeout: callback => setImmediate(callback),
  });
  const file = new File([new Uint8Array(36 * MiB + 100)], "over-the-deployment-limit.wav", { lastModified: 12345 });
  const fd = new FormData(); fd.set("audio", file); fd.set("title", "Keep this title"); fd.set("genre", "meditation");
  const upload = () => window.SongUpload.upload(fd, {
    prefix: "/owner/songs/uploads",
    progress: (loaded, total, message, preparing) => progress.push({ loaded, total, message, preparing }),
  });
  return { upload, chunks, metadata, cache, progress, online: () => { offline = false; }, get maxAudioRequest() { return maxAudioRequest; } };
}
test("files above the deployment limit bypass the server, resume acknowledged chunks, then wait for conversion", async () => {
  const fixture = await browserFixture({ disconnect: true });
  const result = await fixture.upload();
  assert.equal(result.ok, true, result.error);
  assert.equal(result.data.songs[0].id, "stored-once");
  assert.equal(fixture.chunks.filter(offset => offset === 4 * MiB).length, 1, "lost acknowledgement must not resend a saved chunk");
  assert.equal(fixture.chunks.at(-1), 36 * MiB);
  assert.equal(fixture.maxAudioRequest, 4 * MiB);
  assert.ok(fixture.progress.some(row => /Resuming/.test(row.message)));
  assert.ok(fixture.progress.some(row => row.preparing));
  assert.equal(fixture.cache.size, 0);
});
test("a failed connection retains the same resumable upload reference for a manual retry", async () => {
  const fixture = await browserFixture({ outage: true });
  assert.equal((await fixture.upload()).ok, false);
  assert.equal(fixture.cache.size, 1);
  fixture.online();
  const result = await fixture.upload();
  assert.equal(result.ok, true, result.error);
  assert.equal(fixture.metadata[0].uploadKey, fixture.metadata[1].uploadKey);
  assert.equal(fixture.cache.size, 0);
});
test("retry still resumes the same upload when browser storage is blocked", async () => {
  const fixture = await browserFixture({ outage: true, blockedStorage: true });
  assert.equal((await fixture.upload()).ok, false);
  fixture.online();
  assert.equal((await fixture.upload()).ok, true);
  assert.equal(fixture.metadata[0].uploadKey, fixture.metadata[1].uploadKey);
});
test("owner and guest forms load the shared uploader; the CSP only adds the storage endpoint", async () => {
  const [owner, pages, server, batch, guest] = await Promise.all(
    ["../lib/owner.js", "../lib/pages.js", "../server.js", "../public/owner-songs.js", "../public/song-sharing.js"]
      .map(name => readFile(new URL(name, import.meta.url), "utf8")));
  assert.ok(owner.indexOf('src="/song-upload.js?v=') < owner.indexOf('src="/owner-songs.js?v='));
  assert.match(pages, /song-upload\.js/);
  assert.match(server, /connect-src 'self' https:\/\/storage\.googleapis\.com;/);
  assert.match(batch, /SongUpload\.upload/);
  assert.match(guest, /SongUpload\.upload/);
});
test("PostgreSQL upload records enforce ownership, idempotency, single-worker leases and atomic completion", {
  skip: process.env.RUN_WEBSITE_DB_TESTS !== "1",
}, async () => {
  const { metadataQuery, metadataPool } = await import("../lib/metadata.js");
  const { createUploadRecord, uploadRecord, leaseUpload, markUploadProcessing, commitUpload } = await import("../lib/song-upload-records.js");
  const principal = "guest:upload-test-" + randomUUID(), key = randomUUID(), ids = [];
  let reservations = 0;
  try {
    const payload = { filename: "test.wav", size: 100, fingerprint: "same-file", fields: {}, uri: "private-fixture-uri" };
    const results = await Promise.all([1, 2].map(() => createUploadRecord(principal, key, payload, async () => { reservations++; return "reserved-once"; })));
    ids.push(results[0].id);
    assert.equal(results[0].id, results[1].id);
    assert.equal(reservations, 1);
    await assert.rejects(uploadRecord(ids[0], "another-guest"), /could not be found/);
    await assert.rejects(createUploadRecord(principal, key, { ...payload, fingerprint: "different-file" }), /different file/);
    await metadataQuery("UPDATE website_audio_uploads SET state='receiving' WHERE id=$1", ids);
    const leases = await Promise.all([1, 2].map(() => leaseUpload(ids[0], principal, ["receiving"])));
    assert.equal(leases.filter(Boolean).length, 1);
    const lease = leases.find(Boolean);
    await markUploadProcessing(lease);
    await assert.rejects(commitUpload(lease, async () => { throw Error("forced rollback"); }), /forced rollback/);
    assert.equal((await uploadRecord(ids[0], principal)).state, "processing");
    await commitUpload(lease, async () => ({ songs: [{ id: "fixture-only" }] }));
    const completed = await uploadRecord(ids[0], principal);
    assert.equal(completed.state, "complete");
    assert.equal(completed.payload.uri, null);
    assert.deepEqual(completed.payload.fields, {});
    assert.equal(await leaseUpload(ids[0], principal, ["receiving", "processing"]), null);
  } finally {
    if (ids.length) await metadataQuery("DELETE FROM website_audio_uploads WHERE id=ANY($1::text[]) AND principal=$2", [ids, principal]);
    await metadataPool().end();
  }
});
