import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = mkdtempSync(path.join(tmpdir(), "samadhi-songs-test-"));
process.env.STORE_DIR = path.join(dir, "storage");
process.env.PREVIEW_PASSWORD = "songs-test-preview";
process.env.OWNER_PASSWORD = "songs-owner-test-password";
delete process.env.SITE_PUBLIC;
const { handle } = await import("../server.js");
const { getStore } = await import("../lib/store.js");
const { refreshSongs, songState, songLimits, songRequestLimit, uploadSongs } = await import("../lib/songs.js");
const store = await getStore();
const HOST = "songs.test";
const preview = "Basic " + Buffer.from(":songs-test-preview").toString("base64");
const formType = "application/x-www-form-urlencoded";
const wavPath = path.join(dir, "input.wav"), mp3Path = path.join(dir, "input.mp3");
execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=220:duration=0.3", wavPath]);
execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-i", wavPath, "-b:a", "320k", mp3Path]);
const wav = readFileSync(wavPath), mp3 = readFileSync(mp3Path);
const picture = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z+AAAAABJRU5ErkJggg==", "base64");
let cookie;
function call(url, { method = "GET", fields, body, type, auth = true, origin = `https://${HOST}`, headers = {} } = {}) {
  if (fields) { body = new URLSearchParams(fields).toString(); type = formType; }
  const bytes = Buffer.from(body || "");
  return new Promise((resolve, reject) => {
    const req = Readable.from(bytes.length ? [bytes] : []);
    Object.assign(req, { url, method, headers: {
      host: HOST, authorization: preview, ...(auth && cookie ? { cookie } : {}),
      ...(method === "POST" ? { origin } : {}),
      ...(type ? { "content-type": type, "content-length": String(bytes.length) } : {}), ...headers,
    } });
    const res = {
      headersSent: false,
      writeHead(status, headers) { this.status = status; this.headers = headers; this.headersSent = true; },
      end(bytes) { resolve({ status: this.status, headers: this.headers, bytes: Buffer.from(bytes || ""), body: String(bytes || "") }); },
    };
    handle(req, res).catch(reject);
  });
}
function multipart(fields, files) {
  const boundary = "samadhi-song-test-boundary", chunks = [];
  for (const [key, value] of Object.entries(fields)) chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${value}\r\n`));
  for (const file of files) chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${file.field || "audio"}"; filename="${file.name}"\r\nContent-Type: application/octet-stream\r\n\r\n`), file.bytes, Buffer.from("\r\n"));
  chunks.push(Buffer.from(`--${boundary}--\r\n`));
  return { body: Buffer.concat(chunks), type: `multipart/form-data; boundary=${boundary}` };
}
async function reset() {
  const state = { version: 1, songs: [], genres: ["Meditation", "Healing", "Devotional", "Uplifting"].map((name) => ({ id: name.toLowerCase(), name })) };
  await store.putBytes("site/songs.json", Buffer.from(JSON.stringify(state)));
  await refreshSongs({ force: true });
  const login = await call("/owner/login", { method: "POST", fields: { password: "songs-owner-test-password" }, auth: false });
  cookie = login.headers["Set-Cookie"].split(";")[0];
}
async function upload(title, genre = "meditation", bytes = mp3, name = "recording.mp3", extras = []) {
  return call("/owner/songs/upload", {
    method: "POST", headers: { accept: "application/json" },
    ...multipart({ title, genre }, [{ name, bytes }, ...extras]),
  });
}

test("song routes retain owner password, same-origin and noindex protection", async () => {
  await reset();
  const login = await call("/owner/songs", { auth: false });
  assert.match(login.body, /Owner password/);
  assert.doesNotMatch(login.body, /Your songs, in playing order/);
  const rejected = await call("/owner/songs/upload", { method: "POST", auth: false, headers: { accept: "application/json" } });
  assert.equal(rejected.status, 401);
  const csrf = await call("/owner/songs/genres", { method: "POST", origin: "https://outside.test", fields: { action: "add", name: "Wrong" } });
  assert.equal(csrf.status, 403);
  const owner = await call("/owner/songs/new");
  assert.equal(owner.status, 200);
  assert.match(owner.headers["X-Robots-Tag"], /noindex/);
  for (const genre of ["Meditation", "Healing", "Devotional", "Uplifting"]) assert.ok(owner.body.includes(genre));
  assert.match(owner.body, /name="audio"[^>]*multiple/);
});

test("MP3 uploads and real WAV-to-320-kbps conversion store only MP3 audio and support seeking", async () => {
  await reset();
  const direct = await upload("A song");
  assert.equal(direct.status, 200, direct.body);
  const converted = await upload("A WAV song", "healing", wav, "healing.wav");
  assert.equal(converted.status, 200, converted.body);
  const result = JSON.parse(converted.body).songs[0];
  assert.ok(result.audio.endsWith(".mp3"));
  const bytes = await store.getBytes(result.audio);
  const convertedPath = path.join(dir, "converted.mp3");
  writeFileSync(convertedPath, bytes);
  const probe = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_name,bit_rate", "-of", "json", convertedPath], { encoding: "utf8" }));
  assert.equal(probe.streams[0].codec_name, "mp3");
  assert.equal(probe.streams[0].bit_rate, "320000");
  assert.ok((await readdir(path.join(process.env.STORE_DIR, "media"))).every((name) => !name.endsWith(".wav")));
  const ranged = await call("/" + result.audio, { headers: { range: "bytes=0-9" } });
  assert.equal(ranged.status, 206);
  assert.equal(ranged.bytes.length, 10);
  assert.equal(ranged.headers["Accept-Ranges"], "bytes");
  assert.equal(songLimits.wav, 150 * 1024 * 1024);
  assert.equal(songLimits.mp3, 30 * 1024 * 1024);
});

test("batch titles come from filenames and records survive a fresh storage reload", async () => {
  await reset();
  const response = await call("/owner/songs/upload", {
    method: "POST", headers: { accept: "application/json" },
    ...multipart({ title: "Ignored batch title", genre: "devotional" }, [
      { name: "First_Light.mp3", bytes: mp3 }, { name: "Quiet-Heart.wav", bytes: wav },
    ]),
  });
  assert.equal(response.status, 200, response.body);
  assert.deepEqual(JSON.parse(response.body).songs.map((s) => s.title), ["First Light", "Quiet Heart"]);
  const loaded = await refreshSongs({ force: true });
  assert.equal(loaded.songs.length, 2);
  assert.ok(loaded.songs.every((s) => s.genre === "devotional" && s.audio.endsWith(".mp3")));
});

test("songs can be edited, reordered and deleted without touching existing posts or podcasts", async () => {
  await reset();
  const previousPosts = await store.getBytes("site/posts.json");
  await upload("First");
  await upload("Second", "healing");
  let [first, second] = songState().songs;
  const edited = await call("/owner/songs/save", {
    method: "POST", headers: { accept: "application/json" },
    ...multipart({ id: first.id, title: "First edited", genre: "healing", lyrics: "Line one\n<script>not code</script>", note: "A gentle recording" }, [
      { field: "cover", name: "cover.png", bytes: picture },
    ]),
  });
  assert.equal(edited.status, 200, edited.body);
  first = songState().songs[0];
  assert.ok(first.cover.endsWith(".png"));
  assert.equal(first.lyrics, "Line one\n<script>not code</script>");
  const moved = await call("/owner/songs/reorder", { method: "POST", fields: { id: second.id, direction: "up" } });
  assert.equal(moved.status, 303);
  assert.deepEqual(songState().songs.map((s) => s.id), [second.id, first.id]);
  const music = await call("/music");
  assert.match(music.headers["Cache-Control"], /no-store/);
  assert.match(music.headers.Vary, /Cookie/);
  assert.match(music.headers.Vary, /Accept-Encoding/);
  assert.ok(music.body.includes(`/owner/songs/edit?id=${first.id}`), "signed-in owner gets a direct Playbook Edit link");
  const visitorMusic = await call("/music", { auth: false });
  assert.doesNotMatch(visitorMusic.body, /href="\/owner\/songs\/edit\?id=/, "visitors never receive owner Edit links");
  assert.match(visitorMusic.headers["Cache-Control"], /no-store/);
  const catalogue = JSON.parse(music.body.match(/<script[^>]*id="songs-catalogue"[^>]*>([\s\S]*?)<\/script>/)[1]);
  assert.equal(catalogue.find((song) => song.id === first.id).lyrics, "Line one\n<script>not code</script>");
  assert.doesNotMatch(music.body, /<script>not code<\/script>/, "lyrics stay data until safely displayed for the selected song");
  assert.match(music.body, /data-song-filter="uplifting"/, "genres with no songs remain selectable");
  assert.ok(music.body.indexOf(`data-song-card="${second.id}"`) < music.body.indexOf(`data-song-card="${first.id}"`));
  assert.equal((await call("/" + first.audio)).status, 200, "prime the recording cache before deletion");
  assert.equal((await call("/" + first.cover)).status, 200, "prime the cover cache before deletion");
  const removed = await call("/owner/songs/delete", { method: "POST", fields: { id: first.id } });
  assert.equal(removed.status, 303);
  assert.equal(await store.getBytes(first.audio), null);
  assert.equal(await store.getBytes(first.cover), null);
  assert.equal((await call("/" + first.audio)).status, 404, "deleted recordings must not survive in the media cache");
  assert.equal((await call("/" + first.cover)).status, 404, "deleted covers must not survive in the media cache");
  assert.equal(songState().songs.length, 1);
  assert.deepEqual(await store.getBytes("site/posts.json"), previousPosts);
});

test("genres are editable but in-use genres and duplicate names are protected", async () => {
  await reset();
  await upload("Healing song", "healing");
  const post = (fields) => call("/owner/songs/genres", { method: "POST", fields, headers: { accept: "application/json" } });
  assert.equal((await post({ action: "add", name: "Chants" })).status, 200);
  assert.equal((await post({ action: "add", name: "chants" })).status, 400);
  assert.equal((await post({ action: "rename", id: "healing", name: "Restorative" })).status, 200);
  assert.equal(songState().songs[0].genre, "healing", "renaming does not lose song associations");
  assert.equal((await post({ action: "delete", id: "healing" })).status, 400);
  const genre = songState().genres.find((g) => g.name === "Chants");
  assert.equal((await post({ action: "delete", id: genre.id })).status, 200);
});

test("invalid uploads, missing fields, oversized requests and corrupt WAV files fail without new songs", async () => {
  await reset();
  assert.equal((await upload("", "meditation")).status, 400);
  assert.equal((await upload("No genre", "")).status, 400);
  const ogg = Buffer.from("OggS" + "x".repeat(20));
  assert.equal((await upload("Not MP3", "meditation", ogg, "pretend.mp3")).status, 400);
  const corrupt = Buffer.alloc(44); corrupt.write("RIFF"); corrupt.write("WAVE", 8);
  const broken = await upload("Bad WAV", "meditation", corrupt, "broken.wav", [{ field: "cover", name: "cover.png", bytes: picture }]);
  assert.equal(broken.status, 400);
  assert.match(broken.body, /could not be converted/);
  const huge = await call("/owner/songs/upload", { method: "POST", type: "multipart/form-data; boundary=x", headers: { accept: "application/json", "content-length": String(songRequestLimit + 1) } });
  assert.equal(huge.status, 413);
  assert.equal(songState().songs.length, 0);
});

test("public empty state, shared player, three latest homepage songs and sitemap stay scoped to /music", async () => {
  await reset();
  const empty = await call("/music");
  assert.match(empty.body, /New songs are on the way\./);
  assert.match(empty.body, /href="\/studio">Open Versual Studio/);
  assert.doesNotMatch((await call("/")).body, /class="songs-latest"/);
  for (const title of ["One", "Two", "Three", "Four"]) await upload(title);
  const home = await call("/");
  assert.equal((home.body.match(/class="song-row"/g) || []).length, 3);
  assert.match(home.body, /Listen to all songs/);
  assert.equal((home.body.match(/id="songs-audio"/g) || []).length, 1);
  assert.match(home.body, /id="songs-audio" preload="none"/);
  const sitemap = await call("/sitemap.xml");
  assert.match(sitemap.body, /\/music<\/loc>/);
  assert.doesNotMatch(sitemap.body, /\/media\/|\/songs\//);
  assert.equal((await call("/songs.js")).status, 200);
  assert.equal((await call("/songs.css")).status, 200);
  assert.equal((await call("/images/song-default.svg")).status, 200);
});

test("simultaneous song additions do not overwrite one another", async () => {
  await reset();
  const [a, b] = await Promise.all([
    uploadSongs({ title: "Concurrent A", genre: "meditation" }, { audio: [{ filename: "a.mp3", bytes: mp3 }] }),
    uploadSongs({ title: "Concurrent B", genre: "meditation" }, { audio: [{ filename: "b.mp3", bytes: mp3 }] }),
  ]);
  const state = await refreshSongs({ force: true });
  assert.equal(state.songs.length, 2);
  assert.ok(state.songs.some((s) => s.id === a[0].id));
  assert.ok(state.songs.some((s) => s.id === b[0].id));
});

test("retrying an interrupted upload with the same reference does not duplicate songs", async () => {
  await reset();
  const fields = { title: "Retry safely", genre: "meditation", uploadKey: "same-upload-reference" };
  const files = { audio: [{ filename: "retry.mp3", bytes: mp3 }] };
  const first = await uploadSongs(fields, files);
  const retry = await uploadSongs(fields, files);
  assert.equal(first[0].id, retry[0].id);
  assert.equal(songState().songs.length, 1);
});
