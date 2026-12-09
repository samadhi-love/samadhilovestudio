// Explicit opt-in integration check: real App Storage, DEVELOPMENT PostgreSQL only.
// Uses a local 30 MiB request ceiling, a 150 MiB WAV, actual ffmpeg and resumable PUTs.
// Never publishes, changes stored secrets, or calls an AI service.
import assert from "node:assert/strict";
import http from "node:http";
import { randomUUID } from "node:crypto";
import { mkdtemp, open, readFile, rm, stat, truncate } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import os from "node:os";

if (!process.argv.includes("--run")) throw Error("Explicit opt-in required: node scripts/check-large-song-upload.mjs --run");
if (process.argv.includes("--restart")) {
  const { checkUploadRestarts } = await import("./upload-restart/check.mjs");
  await checkUploadRestarts();
} else {
const MiB = 1024 * 1024, run = promisify(execFile), marker = "Upload check " + randomUUID();
const ownerPassword = randomUUID();
process.env.OWNER_PASSWORD = ownerPassword; // transient fixture process, not stored Secrets
process.env.SITE_PUBLIC = "true";
for (const key of ["FAL_KEY", "ANTHROPIC_API_KEY", "VOYAGE_API_KEY"]) delete process.env[key];
const { handle } = await import("../server.js");
const { getStore } = await import("../lib/store.js");
const { exportDatabase, recordVersion, metadataQuery, metadataPool, withStoreTransaction } = await import("../lib/metadata.js");
const { refreshSongs, deleteSong } = await import("../lib/songs.js");
const { waitingSongSubmissions, decideSongSubmission, settleSongChecksForTests } = await import("../lib/song-sharing.js");
const { discardAudioUpload } = await import("../lib/song-upload-storage.js");
const store = await getStore(), before = await exportDatabase(store), sessionIds = [], songIds = [], submissionIds = [], quotaKeys = [];
const requests = [], fixture = await mkdtemp(path.join(os.tmpdir(), "samadhi-150mb-check-"));
let origin, cookie = "";
const server = http.createServer((req, res) => {
  const size = Number(req.headers["content-length"] || 0);
  requests.push({ path: req.url, size });
  if (size > 30 * MiB) { res.writeHead(413, { Connection: "close" }); return res.end("Request exceeds the deployment-style 30 MiB ceiling."); }
  handle(req, res).catch(() => { if (!res.headersSent) res.writeHead(500); res.end("Fixture request failed."); });
});
async function api(pathname, body, guestCookie, token) {
  const headers = { Origin: origin, Accept: "application/json", Cookie: guestCookie || cookie };
  if (token) headers["X-Song-Token"] = token;
  if (!(body instanceof FormData)) { headers["Content-Type"] = "application/json"; body = JSON.stringify(body); }
  const res = await fetch(origin + pathname, { method: "POST", headers, body, redirect: "manual" });
  const json = await res.json();
  assert.ok(json.ok, `${pathname} returned ${res.status}: ${json.error || "unexpected reply"}`);
  return json;
}
async function upload(filename, guest, extra = {}) {
  const info = await stat(filename), meta = { filename: path.basename(filename), size: info.size, purpose: extra.purpose || "song", fingerprint: marker + info.size, uploadKey: randomUUID() };
  const fd = new FormData();
  fd.set("audioMeta", JSON.stringify(meta)); fd.set("title", extra.title ?? marker + (guest ? " guest" : " owner")); fd.set("genre", "meditation");
  if (extra.animatedUploadId) fd.set("animatedUploadId", extra.animatedUploadId);
  if (guest) { fd.set("name", "Upload test fixture"); fd.set("email", "fixture@example.test"); fd.set("rights", "1"); fd.set("token", guest.token); }
  const prefix = guest ? "/music/share/uploads" : "/owner/songs/uploads";
  let state = await api(prefix + "/start", fd, guest?.cookie, guest?.token);
  sessionIds.push(state.id);
  assert.equal(state.state, "receiving");
  const handle = await open(filename, "r");
  let offset = 0, resumed = false;
  try {
    while (offset < info.size) {
      const amount = Math.min(4 * MiB, info.size - offset), bytes = Buffer.alloc(amount);
      const { bytesRead } = await handle.read(bytes, 0, amount, offset);
      assert.equal(bytesRead, amount);
      const res = await fetch(state.uri, {
        method: "PUT", headers: { Origin: origin, "Content-Type": "application/octet-stream", "Content-Range": `bytes ${offset}-${offset + amount - 1}/${info.size}` }, body: bytes,
      });
      assert.ok([200, 201, 308].includes(res.status), `Storage chunk returned ${res.status}`);
      offset += amount;
      if (offset === 4 * MiB && offset < info.size) {
        // A fresh request/session query recovers the offset after a lost connection.
        const check = await fetch(state.uri, { method: "PUT", headers: { Origin: origin, "Content-Range": `bytes */${info.size}` } });
        assert.equal(check.status, 308);
        assert.equal(check.headers.get("range"), `bytes=0-${offset - 1}`);
        resumed = true;
      }
    }
  } finally { await handle.close(); }
  const began = Date.now();
  do {
    state = await api(prefix + "/finish", { id: state.id }, guest?.cookie);
    if (state.state === "failed") throw Error(state.error);
    assert.ok(Date.now() - began < 300_000, "Conversion exceeded five minutes");
    if (state.state !== "complete") await new Promise(resolve => setTimeout(resolve, 1000));
  } while (state.state !== "complete");
  // Replaying finalization cannot insert a second song/submission.
  assert.deepEqual((await api(prefix + "/finish", { id: state.id }, guest?.cookie)).result, state.result);
  return { ...state, resumed };
}
try {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
  const login = new URLSearchParams({ password: ownerPassword });
  const signedIn = await fetch(origin + "/owner/login", { method: "POST", headers: { Origin: origin }, body: login, redirect: "manual" });
  assert.equal(signedIn.status, 303);
  cookie = signedIn.headers.getSetCookie().map(value => value.split(";")[0]).join("; ");
  const wav = path.join(fixture, "150mb.wav"), mp3 = path.join(fixture, "short.mp3");
  await run("ffmpeg", ["-nostdin", "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=174:sample_rate=48000", "-t", "819.199", "-ac", "2", "-c:a", "pcm_s16le", wav], { timeout: 120000 });
  await truncate(wav, 150 * MiB);
  await run("ffmpeg", ["-nostdin", "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=174", "-t", "1", "-c:a", "libmp3lame", "-b:a", "320k", mp3], { timeout: 15000 });
  const limitProbe = await fetch(origin + "/__upload-limit-check", { method: "POST", headers: { Origin: origin }, body: Buffer.alloc(31 * MiB) });
  assert.equal(limitProbe.status, 413);
  const owner = await upload(wav);
  songIds.push(owner.result.songs[0].id);
  const song = (await refreshSongs({ force: true })).songs.find(song => song.id === songIds[0]);
  assert.ok(song);
  const audio = await store.getBytes(song.audio);
  assert.ok(audio?.length);
  const prepared = path.join(fixture, "playback.mp3");
  const { writeFile } = await import("node:fs/promises"); await writeFile(prepared, audio);
  const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "format=bit_rate:stream=codec_name", "-of", "json", prepared]);
  const probe = JSON.parse(stdout);
  assert.equal(probe.streams[0].codec_name, "mp3");
  assert.ok(Math.abs(Number(probe.format.bit_rate) - 320000) < 2000);
  const guestPage = await fetch(origin + "/music/share");
  const guest = { cookie: guestPage.headers.getSetCookie().map(value => value.split(";")[0]).join("; "), token: /name="token" value="([^"]+)"/.exec(await guestPage.text())[1] };
  const shared = await upload(mp3, guest);
  const submission = (await waitingSongSubmissions()).find(entry => entry.title === marker + " guest");
  assert.ok(submission); submissionIds.push(submission.id);
  assert.ok(await store.exists(submission.audio));
  assert.equal(shared.result.redirect, "/music/share/thanks");
  const { uri, source } = (await metadataQuery("SELECT payload FROM website_audio_uploads WHERE id=$1", [owner.id])).rows[0].payload;
  assert.equal(uri, null, "Completed work records must not retain upload credentials");
  assert.equal(await store.exists(source), false, "The original WAV is removed after conversion");
  let universal = {};
  if (process.argv.includes("--universal")) {
    const clip = path.join(fixture, "animated-cover.webm"), video = path.join(fixture, "500mb-video.mp4");
    await run("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "testsrc2=size=96x64:rate=8", "-t", "2", clip]);
    const cover = await upload(clip, null, { purpose: "cover" });
    assert.ok(cover.result.animatedCover.video.endsWith(".mp4"));
    await run("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "testsrc2=size=64x64:rate=4", "-f", "lavfi", "-i", "sine=frequency=220",
      "-t", "12", "-c:v", "libx264", "-c:a", "aac", "-movflags", "+faststart", "-metadata", `title=${marker} video`, video]);
    // A valid ISO-BMFF free atom pads this short synthetic movie to the exact
    // advertised boundary without requiring a long copyrighted/expensive video.
    const baseSize = (await stat(video)).size, paddedSize = 500 * MiB, box = Buffer.alloc(8);
    box.writeUInt32BE(paddedSize - baseSize, 0); box.write("free", 4);
    const padded = await open(video, "r+");
    try { await padded.write(box, 0, box.length, baseSize); await padded.truncate(paddedSize); } finally { await padded.close(); }
    const uploadedVideo = await upload(video, null, { title: "", animatedUploadId: cover.result.uploadId });
    const converted = uploadedVideo.result.songs[0]; songIds.push(converted.id);
    assert.equal(converted.title, marker + " video", "Embedded title must replace the automatic file-name title");
    assert.equal(converted.animatedCover.video, cover.result.animatedCover.video);
    const served = await fetch(origin + "/" + converted.audio, { headers: { Range: "bytes=0-63" } });
    assert.equal(served.status, 206); assert.equal((await served.arrayBuffer()).byteLength, 64);
    const servedFull = await fetch(origin + "/" + converted.audio);
    assert.equal(servedFull.status, 200); assert.ok((await servedFull.arrayBuffer()).byteLength > 1000);
    const poster = await fetch(origin + "/" + converted.animatedCover.poster);
    assert.equal(poster.status, 200); assert.match(poster.headers.get("content-type"), /image\/jpeg/);
    const coverStream = await fetch(origin + "/" + converted.animatedCover.video, { headers: { Range: "bytes=0-63" } });
    assert.equal(coverStream.status, 206); assert.match(coverStream.headers.get("content-type"), /video\/mp4/);
    universal = { videoBytes: paddedSize, videoExtracted: true, embeddedTitleKept: true, silentAnimatedCoverAndPosterStored: true, playbackRangesPassed: true };
    if (process.argv.includes("--pause-for-review")) {
      console.log("REVIEW_FIXTURES_READY " + JSON.stringify({ defaultSongTitle: marker + " owner", videoSongTitle: converted.title, stopFile: "/tmp/samadhi-universal-review-finished" }));
      const until = Date.now() + 15 * 60 * 1000;
      while (Date.now() < until) {
        if (await stat("/tmp/samadhi-universal-review-finished").then(() => true, () => false)) break;
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
  }
  const actual = requests.filter(req => req.path !== "/__upload-limit-check");
  assert.ok(actual.every(req => req.size <= 14 * MiB));
  console.log(JSON.stringify({
    wavBytes: 150 * MiB, appRequestLimitProbe: limitProbe.status, largestAppRequestBytes: Math.max(...actual.map(req => req.size)),
    largestDirectAudioRequestBytes: 4 * MiB, resumeVerified: owner.resumed, ownerSongStored: true,
    mp3Bitrate: Number(probe.format.bit_rate), guestSubmissionStored: true, idempotentFinish: true, sourceWavRemoved: true, ...universal,
  }));
} finally {
  await settleSongChecksForTests();
  for (const id of submissionIds) await decideSongSubmission(id, "reject");
  for (const id of songIds) await deleteSong(id);
  for (const id of sessionIds) {
    const { rows: [row] } = await metadataQuery("SELECT payload FROM website_audio_uploads WHERE id=$1", [id]);
    if (row) {
      if (row.payload.reservationKey) quotaKeys.push(row.payload.reservationKey);
      await discardAudioUpload(row.payload.source, row.payload.uri).catch(() => {});
    }
    await metadataQuery("DELETE FROM website_audio_uploads WHERE id=$1", [id]);
  }
  if (quotaKeys.length) await withStoreTransaction(store, async () => {
    const quota = JSON.parse((await store.getBytes("site/song-share-limits.json")).toString());
    quota.attempts = quota.attempts.filter(attempt => !quotaKeys.includes(attempt.key));
    await store.putBytes("site/song-share-limits.json", Buffer.from(JSON.stringify(quota)));
  });
  server.closeAllConnections(); await new Promise(resolve => server.close(resolve));
  await rm(fixture, { recursive: true, force: true });
  const after = await exportDatabase(store);
  assert.equal(recordVersion(after.data), recordVersion(before.data), "All original songs, submissions, settings, posts and links must be identical after cleanup");
  console.log("Original database contents unchanged; temporary test songs/submissions cleaned up.");
  await metadataPool().end();
}
}
