import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtempSync, readFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = mkdtempSync(path.join(tmpdir(), "samadhi-song-reconcile-"));
process.env.STORE_DIR = path.join(dir, "storage");
process.env.PREVIEW_PASSWORD = "reconcile-preview-password";
process.env.OWNER_PASSWORD = "reconcile-owner-password";
delete process.env.SITE_PUBLIC;

const { handle } = await import("../server.js");
const { getStore } = await import("../lib/store.js");
const { refreshSongs } = await import("../lib/songs.js");

const store = await getStore();
const HOST = "samadhi-love.test";
const preview = "Basic " + Buffer.from(":reconcile-preview-password").toString("base64");
const formType = "application/x-www-form-urlencoded";

const wavPath = path.join(dir, "tone.wav");
const mp3Path = path.join(dir, "tone.mp3");
execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=330:duration=0.3", wavPath]);
execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-i", wavPath, "-b:a", "320k", mp3Path]);
const mp3 = readFileSync(mp3Path);

let cookie = "";

function call(url, { method = "GET", fields, body, type, auth = true, origin = `https://${HOST}`, headers = {} } = {}) {
  if (fields) { body = new URLSearchParams(fields).toString(); type = formType; }
  const bytes = Buffer.from(body || "");
  return new Promise((resolve, reject) => {
    const req = Readable.from(bytes.length ? [bytes] : []);
    Object.assign(req, {
      url,
      method,
      headers: {
        host: HOST,
        authorization: preview,
        ...(auth && cookie ? { cookie } : {}),
        ...(method === "POST" ? { origin } : {}),
        ...(type ? { "content-type": type, "content-length": String(bytes.length) } : {}),
        ...headers,
      },
    });
    const res = {
      headersSent: false,
      writeHead(status, resHeaders) { this.status = status; this.headers = resHeaders; this.headersSent = true; },
      end(chunk) { resolve({ status: this.status, headers: this.headers, bytes: Buffer.from(chunk || ""), body: String(chunk || "") }); },
    };
    handle(req, res).catch(reject);
  });
}

function multipart(fields, files) {
  const boundary = "samadhi-reconcile-boundary";
  const chunks = [];
  for (const [key, value] of Object.entries(fields)) {
    chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${value}\r\n`));
  }
  for (const file of files) {
    chunks.push(
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${file.field || "audio"}"; filename="${file.name}"\r\nContent-Type: application/octet-stream\r\n\r\n`),
      file.bytes,
      Buffer.from("\r\n"),
    );
  }
  chunks.push(Buffer.from(`--${boundary}--\r\n`));
  return { body: Buffer.concat(chunks), type: `multipart/form-data; boundary=${boundary}` };
}

function parsePublicCatalogue(html) {
  const match = html.match(/<script type="application\/json" id="songs-catalogue">([\s\S]*?)<\/script>/);
  assert.ok(match, "public /music page should include songs-catalogue JSON");
  return JSON.parse(match[1]);
}

async function reset() {
  const state = {
    version: 1,
    songs: [],
    genres: ["Meditation", "Healing", "Devotional", "Uplifting"].map((name) => ({ id: name.toLowerCase(), name })),
  };
  await store.putBytes("site/songs.json", Buffer.from(JSON.stringify(state)));
  await refreshSongs({ force: true });
  const login = await call("/owner/login", { method: "POST", fields: { password: "reconcile-owner-password" }, auth: false });
  assert.equal(login.status, 303);
  cookie = login.headers["Set-Cookie"].split(";")[0];
}

test("owner songs, diagnostic JSON and public /music stay in exact parity across completed uploads", async () => {
  await reset();

  const firstUpload = await call("/owner/songs/upload", {
    method: "POST",
    headers: { accept: "application/json" },
    ...multipart({ title: "Stillness at Dawn", genre: "meditation" }, [{ name: "stillness.mp3", bytes: mp3 }]),
  });
  assert.equal(firstUpload.status, 200);
  const firstSong = JSON.parse(firstUpload.body).songs[0];
  assert.ok(firstSong?.id && firstSong?.audio);

  const secondUpload = await call("/owner/songs/upload", {
    method: "POST",
    headers: { accept: "application/json" },
    ...multipart({ title: "Golden Horizon", genre: "uplifting" }, [{ name: "horizon.mp3", bytes: mp3 }]),
  });
  assert.equal(secondUpload.status, 200);
  const secondSong = JSON.parse(secondUpload.body).songs[0];
  assert.ok(secondSong?.id && secondSong?.audio);

  // Verify owner HTML, diagnostic JSON, and public /music catalogue all agree.
  const ownerPage = await call("/owner/songs", { headers: { "x-forwarded-host": "samadhi-love.com" } });
  assert.equal(ownerPage.status, 200);
  assert.equal(ownerPage.headers["Cache-Control"], "no-store");
  assert.match(ownerPage.headers["X-Robots-Tag"], /noindex/);
  assert.match(ownerPage.body, /data-owner-songs-source/);
  assert.match(ownerPage.body, /Showing <strong>2 songs<\/strong> on <code>samadhi-love\.com<\/code>/);
  assert.ok(ownerPage.body.includes(`/owner/songs/edit?id=${firstSong.id}`));
  assert.ok(ownerPage.body.includes(`/owner/songs/edit?id=${secondSong.id}`));
  // Navigation stays root-relative (same serving origin).
  assert.ok(ownerPage.body.includes('href="/owner/songs/new"'));
  assert.ok(ownerPage.body.includes('href="/music"'));
  assert.ok(ownerPage.body.includes('href="/owner/songs/diagnostic.json"'));

  const diagRes = await call("/owner/songs/diagnostic.json", { headers: { "x-forwarded-host": "samadhi-love.com" } });
  assert.equal(diagRes.status, 200);
  assert.equal(diagRes.headers["Cache-Control"], "no-store");
  assert.match(diagRes.headers["X-Robots-Tag"], /noindex/);
  assert.match(diagRes.headers["Vary"] || "", /Cookie/);
  const diag = JSON.parse(diagRes.body);
  assert.equal(diag.ok, true);
  assert.equal(diag.host, "samadhi-love.com");
  assert.equal(diag.songCount, 2);
  assert.deepEqual(diag.songIds, [firstSong.id, secondSong.id]);
  // Diagnostic must remain credential-free.
  assert.doesNotMatch(diagRes.body, /reconcile-owner-password|reconcile-preview-password|sl_owner|DATABASE_URL/i);

  const publicMusic = await call("/music", { auth: false });
  assert.equal(publicMusic.status, 200);
  assert.equal(publicMusic.headers["Cache-Control"], "private, no-store");
  assert.match(publicMusic.headers["Vary"] || "", /Cookie/);
  const catalogue = parsePublicCatalogue(publicMusic.body);
  assert.equal(catalogue.length, 2);
  assert.deepEqual(catalogue.map((s) => s.id), [firstSong.id, secondSong.id]);
  assert.equal(catalogue[0].audio, `/${firstSong.audio}`);
  assert.equal(catalogue[1].audio, `/${secondSong.audio}`);
  // Existing media references remain stored and readable.
  assert.ok(await store.getBytes(firstSong.audio), "first song audio remains intact");
  assert.ok(await store.getBytes(secondSong.audio), "second song audio remains intact");
});

test("owner edit controls and diagnostic endpoint stay protected from visitors", async () => {
  await reset();
  const uploaded = await call("/owner/songs/upload", {
    method: "POST",
    headers: { accept: "application/json" },
    ...multipart({ title: "Quiet River", genre: "healing" }, [{ name: "river.mp3", bytes: mp3 }]),
  });
  const song = JSON.parse(uploaded.body).songs[0];

  const unauthDiag = await call("/owner/songs/diagnostic.json", { auth: false });
  assert.equal(unauthDiag.status, 401);
  assert.equal(unauthDiag.headers["Cache-Control"], "no-store");
  assert.match(unauthDiag.headers["X-Robots-Tag"], /noindex/);
  assert.equal(JSON.parse(unauthDiag.body).ok, false);

  const unauthEdit = await call(`/owner/songs/edit?id=${song.id}`, { auth: false });
  assert.equal(unauthEdit.status, 200);
  assert.equal(unauthEdit.headers["Cache-Control"], "no-store");
  assert.match(unauthEdit.body, /Owner password/);
  assert.doesNotMatch(unauthEdit.body, /Replace recording/);

  const visitorMusic = await call("/music", { auth: false });
  assert.equal(visitorMusic.status, 200);
  assert.equal(visitorMusic.headers["Cache-Control"], "private, no-store");
  assert.match(visitorMusic.headers["Vary"] || "", /Cookie/);
  assert.doesNotMatch(visitorMusic.body, /\/owner\/songs\/edit/);

  const ownerMusic = await call("/music", { auth: true });
  assert.equal(ownerMusic.status, 200);
  assert.equal(ownerMusic.headers["Cache-Control"], "private, no-store");
  assert.match(ownerMusic.headers["Vary"] || "", /Cookie/);
  assert.ok(ownerMusic.body.includes(`/owner/songs/edit?id=${song.id}`));
});

test("published production deployment rejects STORE_DIR instead of silently using a test folder", () => {
  const result = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      "import { getStore } from './lib/store.js'; try { await getStore(); process.exit(2); } catch (e) { console.error(e.message); process.exit(0); }",
    ],
    {
      cwd: path.resolve(path.dirname(new URL(import.meta.url).pathname), ".."),
      env: { ...process.env, REPLIT_DEPLOYMENT: "1", STORE_DIR: path.join(dir, "should-reject") },
      encoding: "utf8",
    },
  );
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stderr, /STORE_DIR cannot be used in a published production deployment/);
});

test("non-forced refreshSongs clears in-flight state after cache expiry and after failed reads", async () => {
  await reset();
  const realNow = Date.now;
  let clock = realNow();
  Date.now = () => clock;
  try {
    // Seed initial state and trigger a non-forced read.
    clock += 30_000;
    const initial = await refreshSongs();
    assert.equal(initial.songs.length, 0);

    // Update the store directly and advance past the 20s TTL.
    const updated = {
      version: 1,
      songs: [{ id: "abc123456789", title: "Fresh After TTL", genre: "meditation", audio: "media/abc123456789.mp3", cover: "", created: "2026-12-08T00:00:00.000Z", updated: "2026-12-08T00:00:00.000Z" }],
      genres: initial.genres,
    };
    await store.putBytes("site/songs.json", Buffer.from(JSON.stringify(updated)));
    clock += 25_000;
    const refreshed = await refreshSongs();
    assert.equal(refreshed.songs.length, 1);
    assert.equal(refreshed.songs[0].title, "Fresh After TTL");

    // Simulate a corrupt/failed read on non-forced refresh, then recover on the next call.
    await store.putBytes("site/songs.json", Buffer.from("{not-valid-json"));
    clock += 25_000;
    await assert.rejects(() => refreshSongs(), /JSON|Unexpected|Expected/i);

    const recovered = {
      ...updated,
      songs: [...updated.songs, { id: "def123456789", title: "Recovered After Failure", genre: "healing", audio: "media/def123456789.mp3", cover: "", created: "2026-12-08T00:01:00.000Z", updated: "2026-12-08T00:01:00.000Z" }],
    };
    await store.putBytes("site/songs.json", Buffer.from(JSON.stringify(recovered)));
    clock += 25_000;
    const afterRecovery = await refreshSongs();
    assert.equal(afterRecovery.songs.length, 2);
    assert.equal(afterRecovery.songs[1].title, "Recovered After Failure");
  } finally {
    Date.now = realNow;
  }
});
