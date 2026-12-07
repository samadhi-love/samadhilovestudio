import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const dir = mkdtempSync(path.join(tmpdir(), "samadhi-sharing-tests-"));
process.env.STORE_DIR = path.join(dir, "store");
process.env.SITE_PUBLIC = "true";
process.env.OWNER_PASSWORD = "test-owner-sharing";
// Automatic listening must never use workspace credentials in a regression test.
delete process.env.FAL_KEY;
delete process.env.FAL_API_KEY;
process.env.SESSION_SECRET = "test-sharing-session-key-not-a-production-secret";
const { handle } = await import("../server.js");
const { getStore } = await import("../lib/store.js");
const { refreshSongs, songState, uploadSongs } = await import("../lib/songs.js");
const { settleSongChecksForTests } = await import("../lib/song-sharing.js");
const { refresh, allPosts, savedLinks } = await import("../lib/posts.js");
const { categories } = await import("../lib/content.js");
const { viewCategories, relatedTeachings } = await import("../lib/library-navigation.js");
const store = await getStore(), host = "sharing.test";
execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=220:duration=0.3", path.join(dir, "sample.wav")]);
execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-i", path.join(dir, "sample.wav"), "-b:a", "320k", path.join(dir, "sample.mp3")]);
const mp3 = readFileSync(path.join(dir, "sample.mp3")), wav = readFileSync(path.join(dir, "sample.wav"));
let owner = "", guest = "", token = "", ip = "192.0.2.5";
const json = { accept: "application/json" };
function call(url, { method = "GET", fields, body, type, signedIn = false, cookie = guest, headers = {} } = {}) {
  if (fields) { body = new URLSearchParams(fields).toString(); type = "application/x-www-form-urlencoded"; }
  const bytes = Buffer.from(body || "");
  return new Promise((resolve, reject) => {
    const req = Readable.from(bytes.length ? [bytes] : []);
    Object.assign(req, { method, url, socket: { remoteAddress: ip }, headers: { host, cookie: [cookie, signedIn ? owner : ""].filter(Boolean).join("; "), "x-forwarded-for": ip,
      ...(method === "POST" ? { origin: `https://${host}` } : {}), ...(type ? { "content-type": type, "content-length": String(bytes.length) } : {}), ...headers } });
    const res = { headersSent: false, writeHead(status, headers) { this.status = status; this.headers = headers; this.headersSent = true; }, end(bytes) { resolve({ status: this.status, headers: this.headers, bytes: Buffer.from(bytes || ""), body: String(bytes || "") }); } };
    handle(req, res).catch(reject);
  });
}
function multipart(fields, bytes = mp3, filename = "test.mp3", field = "audio") {
  const boundary = "shared-song-test-boundary", parts = [];
  for (const [key, value] of Object.entries(fields)) parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${value}\r\n`));
  parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${field}"; filename="${filename}"\r\nContent-Type: application/octet-stream\r\n\r\n`), bytes, Buffer.from(`\r\n--${boundary}--\r\n`));
  return { body: Buffer.concat(parts), type: `multipart/form-data; boundary=${boundary}` };
}
async function form() {
  const result = await call("/music/share");
  if (result.headers["Set-Cookie"]) guest = result.headers["Set-Cookie"].split(";")[0];
  token = /name="token" value="([^"]+)"/.exec(result.body)?.[1];
  assert.ok(token);
  return result;
}
async function reset() {
  await settleSongChecksForTests();
  owner = ""; guest = ""; ip = "192.0.2.5";
  await store.putBytes("site/songs.json", Buffer.from(JSON.stringify({ version: 1, songs: [], genres: [{ id: "meditation", name: "Meditation" }, { id: "healing", name: "Healing" }] })));
  await store.putBytes("site/song-submissions.json", Buffer.from('{"submissions":[]}'));
  await store.putBytes("site/song-share-limits.json", Buffer.from('{"attempts":[]}'));
  await store.putBytes("site/links.json", Buffer.from("{}"));
  await refreshSongs({ force: true }); await refresh({ force: true });
  const login = await call("/owner/login", { method: "POST", fields: { password: "test-owner-sharing" } });
  owner = login.headers["Set-Cookie"].split(";")[0];
  await form();
}
async function submit(extra = {}, bytes = mp3, filename = "test.mp3") {
  return call("/music/share", { method: "POST", headers: { ...json, "x-song-token": token }, ...multipart({ token, title: "A guest recording", name: "Guest Artist", email: "private@example.test", genre: "meditation", note: "A gentle song", rights: "1", ...extra }, bytes, filename) });
}
const pending = async () => JSON.parse((await store.getBytes("site/song-submissions.json")).toString()).submissions;
const decide = (id, action, signedIn = true) => call("/owner/songs/submissions/decide", { method: "POST", signedIn, headers: json, fields: { id, action } });

test("public sharing and thanks are noindexed, owner previews stay protected, and cross-site forms are refused", async () => {
  await reset();
  const page = await form(), thanks = await call("/music/share/thanks");
  for (const response of [page, thanks]) {
    assert.equal(response.status, 200); assert.match(response.headers["X-Robots-Tag"], /noindex/); assert.match(response.body, /name="robots" content="noindex/);
  }
  assert.doesNotMatch((await call("/sitemap.xml")).body, /\/music\/share/);
  assert.equal((await call("/owner/songs/submissions/123456abcdef/audio")).status, 401);
  assert.equal((await call("/music/share", { method: "POST", headers: { ...json, origin: "https://bad.example" } })).status, 403);
  assert.equal((await call("/music/share", { method: "POST", headers: { ...json, "x-song-token": "forged" } })).status, 403);
});

test("MP3 submissions are private until approval; approval is repeat-safe and never exposes private email", async () => {
  await reset();
  assert.equal((await submit()).status, 200);
  const [entry] = await pending();
  assert.ok(await store.getBytes(entry.audio));
  assert.equal((await call("/media/" + entry.id + ".mp3")).status, 404);
  assert.equal((await call("/" + entry.audio)).status, 404);
  assert.doesNotMatch((await call("/music")).body, /A guest recording|Guest Artist|private@example/);
  const preview = await call(`/owner/songs/submissions/${entry.id}/audio`, { signedIn: true, headers: { range: "bytes=0-15" } });
  assert.equal(preview.status, 206); assert.equal(preview.bytes.length, 16); assert.equal(preview.headers["Cache-Control"], "no-store");
  assert.equal((await decide(entry.id, "approve", false)).status, 401);
  assert.equal((await decide(entry.id, "approve")).status, 200);
  assert.equal((await decide(entry.id, "approve")).status, 200);
  assert.equal(songState().songs.length, 1); assert.equal(songState().songs[0].source, "community");
  assert.equal(songState().songs[0].guestName, "Guest Artist"); assert.equal(songState().songs[0].email, undefined);
  assert.equal(await store.getBytes(entry.audio), null);
  const music = await call("/music");
  assert.match(music.body, /Songs from the Community/); assert.match(music.body, /Guest Artist/); assert.doesNotMatch(music.body, /private@example/);
  assert.equal((await call("/media/" + entry.id + ".mp3")).status, 200);
  assert.equal((await call(`/owner/songs/submissions/${entry.id}/audio`, { signedIn: true })).status, 404);
});

test("owner backup includes fresh owner and approved community songs without changing recordings or exposing contacts", async (t) => {
  await reset();
  const cover = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z+AAAAABJRU5ErkJggg==", "base64");
  const [ownerSong] = await uploadSongs(
    { title: "Owner backup song", genre: "healing", lyrics: "Keep these lyrics", note: "Keep this note" },
    { audio: [{ filename: "owner.mp3", bytes: mp3 }], cover: [{ filename: "cover.png", bytes: cover }] },
  );
  assert.equal((await submit()).status, 200);
  const [approved] = await pending();
  assert.equal((await decide(approved.id, "approve")).status, 200);
  const communitySong = songState().songs.find((song) => song.source === "community");
  guest = ""; await form();
  assert.equal((await submit({ title: "Still private", email: "pending@example.test" })).status, 200);
  await settleSongChecksForTests();
  const waiting = (await pending()).find((entry) => entry.id !== approved.id);

  // Simulate another server updating genres after this server cached the catalogue.
  const catalogue = JSON.parse((await store.getBytes("site/songs.json")).toString());
  catalogue.genres[0].name = "Renamed meditation";
  catalogue.genres.push({ id: "unused", name: "An empty genre" });
  await store.putBytes("site/songs.json", Buffer.from(JSON.stringify(catalogue)));
  const keys = ["site/songs.json", "site/song-submissions.json", "site/posts.json", "site/links.json",
    ownerSong.audio, ownerSong.cover, communitySong.audio, waiting.audio];
  const before = await Promise.all(keys.map((key) => store.getBytes(key)));
  const put = t.mock.method(store, "putBytes", async () => { throw new Error("Backup must not write storage"); });
  const del = t.mock.method(store, "del", async () => { throw new Error("Backup must not delete storage"); });

  // The site is public in this test: neither a visitor, a guest nor a forged owner can download.
  for (const cookie of ["", guest, "sl_owner=9999999999.abc.forged", "sl_owner=1.abc.expired"]) {
    const denied = await call("/owner/export", { cookie });
    assert.match(denied.body, /Owner password/);
    assert.equal(denied.headers["Content-Disposition"], undefined);
    assert.equal(denied.headers["Cache-Control"], "no-store");
    assert.match(denied.headers["X-Robots-Tag"], /noindex/);
    assert.doesNotMatch(denied.body, /Owner backup song|private@example|pending@example|Still private/);
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = await call("/owner/export", { signedIn: true });
    assert.equal(result.status, 200);
    assert.equal(result.headers["Content-Type"], "application/json; charset=utf-8");
    assert.match(result.headers["Content-Disposition"], /^attachment; filename="samadhi-love-backup-\d{4}-\d{2}-\d{2}\.json"$/);
    assert.equal(result.headers["Cache-Control"], "no-store");
    assert.equal(result.headers["X-Robots-Tag"], "noindex, nofollow");
    const backup = JSON.parse(result.body);
    assert.deepEqual(backup.posts, allPosts());
    assert.deepEqual(backup.links, savedLinks());
    assert.deepEqual(backup.songs, [ownerSong, communitySong]);
    assert.deepEqual(backup.genres, catalogue.genres);
    // The incoming database backup also preserves private submissions for owner recovery.
    assert.deepEqual(backup.data["site/songs.json"], catalogue);
    assert.deepEqual(backup.data["site/song-submissions.json"].submissions, await pending());
    assert.ok(Number.isFinite(Date.parse(backup.exported)));
    assert.ok(backup.site);
    assert.match(backup.note, /App Storage/);
    assert.doesNotMatch(JSON.stringify(backup.songs), /private@example|pending@example|Still private/);
    assert.doesNotMatch(result.body, /test-owner-sharing|test-sharing-session-key|sl_owner=/);
  }
  assert.equal(put.mock.callCount(), 0);
  assert.equal(del.mock.callCount(), 0);
  assert.deepEqual(await Promise.all(keys.map((key) => store.getBytes(key))), before);
});

test("owner backup fails rather than silently omitting an unreadable Songs catalogue", async () => {
  await reset();
  const corrupt = Buffer.from('{"version":1,"songs":null,"genres":[]}');
  await store.putBytes("site/songs.json", corrupt);
  await assert.rejects(call("/owner/export", { signedIn: true }), /Invalid preserved list: site\/songs.json\/songs/);
  assert.deepEqual(await store.getBytes("site/songs.json"), corrupt);
});

test("reject deletes private audio and contact details, including copies left by interrupted approvals", async () => {
  await reset(); await submit();
  const [entry] = await pending();
  await store.putBytes(`media/${entry.id}.mp3`, mp3);
  await call(`/media/${entry.id}.mp3`); // prime the public media cache for an uncommitted copy
  assert.equal((await decide(entry.id, "reject")).status, 200);
  assert.equal((await decide(entry.id, "reject")).status, 200);
  assert.equal((await pending()).length, 0);
  assert.equal(await store.getBytes(entry.audio), null);
  assert.equal(await store.getBytes(`media/${entry.id}.mp3`), null);
  assert.equal((await call(`/media/${entry.id}.mp3`)).status, 404);
  assert.equal(songState().songs.length, 0);
});

test("guest WAV recordings become valid 320 kbps MP3s, with no WAV object retained", async () => {
  await reset();
  const result = await submit({ title: "Guest WAV" }, wav, "recording.wav");
  assert.equal(result.status, 200, result.body);
  const [entry] = await pending();
  const bytes = await store.getBytes(entry.audio);
  const file = path.join(dir, "guest-converted.mp3"); writeFileSync(file, bytes);
  const info = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_name,bit_rate", "-of", "json", file], { encoding: "utf8" }));
  assert.equal(info.streams[0].codec_name, "mp3"); assert.equal(info.streams[0].bit_rate, "320000");
  assert.match(entry.audio, /\.mp3$/); assert.equal(await store.getBytes(entry.audio.replace(/\.mp3$/, ".wav")), null);
});

test("three-per-day limit survives new browser cookies; a repeated completed upload is not duplicated", async () => {
  await reset();
  const firstUpload = await submit();
  assert.equal(firstUpload.status, 200, firstUpload.body);
  assert.equal((await submit()).status, 200);
  assert.equal((await pending()).length, 1);
  for (let n = 0; n < 2; n++) { guest = ""; await form(); assert.equal((await submit({ title: "Guest " + n })).status, 200); }
  guest = ""; await form();
  const denied = await submit(); assert.equal(denied.status, 429); assert.match(denied.headers["Retry-After"], /\d/);
  assert.equal((await pending()).length, 3);
  const limits = (await store.getBytes("site/song-share-limits.json")).toString();
  assert.doesNotMatch(limits, /192\.0\.2\.5|private@example/);
});

test("consent, honeypot and actual audio bytes are checked, and pending genres cannot be deleted", async () => {
  await reset();
  assert.equal((await submit({ rights: "" })).status, 400); assert.equal((await pending()).length, 0);
  await form(); assert.equal((await submit({ website: "spam" })).status, 400); assert.equal((await pending()).length, 0);
  await form(); assert.equal((await submit({}, Buffer.from("ID3not-real-audio"))).status, 400); assert.equal((await pending()).length, 0);
  ip = "192.0.2.6"; guest = ""; await form(); assert.equal((await submit()).status, 200);
  const blocked = await call("/owner/songs/genres", { method: "POST", signedIn: true, fields: { id: "meditation", action: "delete" }, headers: json });
  assert.equal(blocked.status, 400); assert.match(blocked.body, /awaiting review/);
});

test("social defaults and profile settings preserve unrelated saved data and hide empty accounts", async () => {
  await reset();
  await store.putBytes("site/links.json", Buffer.from(JSON.stringify({ untouched: "keep", AboutPortrait: "media/123456789abc.jpg" }))); await refresh({ force: true });
  const settings = await call("/owner/links", { signedIn: true }); assert.match(settings.body, /samadhilove1/); assert.match(settings.body, /name="portrait"/);
  const saved = await call("/owner/links", { method: "POST", signedIn: true, fields: { Instagram: "", X: "https://x.com/Samadhilove51", Facebook: "", YouTube: "", TikTok: "" } });
  assert.equal(saved.status, 303);
  const links = JSON.parse((await store.getBytes("site/links.json")).toString()); assert.equal(links.untouched, "keep"); assert.equal(links.AboutPortrait, "media/123456789abc.jpg");
  const about = await call("/about"); assert.match(about.body, /media\/123456789abc.jpg/); assert.doesNotMatch(about.body, /aria-label="Instagram"/); assert.match(about.body, /rel="me noopener"/);
});

test("all teachings (at least the 376 originals) remain reachable with related journeys and sitemap entries", async () => {
  await reset();
  const items = categories.flatMap((c) => c.items || []), sitemap = (await call("/sitemap.xml")).body;
  assert.ok(items.length >= 376, `no teaching was lost (${items.length} teachings, at least 376)`);
  for (const category of viewCategories(categories)) {
    for (const item of category.items) {
      const related = relatedTeachings(category, item);
      assert.equal(related.length, 3, item.slug + " needs three related teachings");
      assert.equal(new Set(related.map((r) => r.slug)).size, 3);
      assert.ok(related.every((r) => r.slug !== item.slug));
    }
  }
  for (const item of items) {
    const result = await call("/teachings/" + item.slug);
    assert.equal(result.status, 200, item.slug);
    assert.ok(result.body.includes("Continue your journey"), item.slug);
    assert.ok(sitemap.includes("/teachings/" + item.slug), item.slug);
  }
});

test("owner can upload and hide an About portrait without deleting pictures or other settings", async () => {
  await reset();
  const picture = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z+AAAAABJRU5ErkJggg==", "base64");
  await store.putBytes("site/links.json", Buffer.from('{"unchanged":"keep","Instagram":"https://www.instagram.com/samadhilove1/"}'));
  const uploaded = await call("/owner/portrait", { method: "POST", signedIn: true, ...multipart({}, picture, "portrait.png", "portrait") });
  assert.equal(uploaded.status, 303);
  const links = JSON.parse((await store.getBytes("site/links.json")).toString());
  assert.match(links.AboutPortrait, /^media\/[a-f0-9]{12}\.png$/);
  assert.equal(links.unchanged, "keep");
  assert.ok((await call("/about")).body.includes(links.AboutPortrait));
  const hidden = await call("/owner/portrait", { method: "POST", signedIn: true, fields: { hide: "1" } });
  assert.equal(hidden.status, 303);
  assert.ok(!(await call("/about")).body.includes(links.AboutPortrait));
  assert.ok(await store.getBytes(links.AboutPortrait), "hiding a portrait must not delete the original picture");
  const invalid = await call("/owner/portrait", { method: "POST", signedIn: true, ...multipart({}, Buffer.from("not a picture"), "bad.txt", "portrait") });
  assert.equal(invalid.status, 400);
});
