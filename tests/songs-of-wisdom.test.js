// Samadhi (Dec 17 2026): the "Songs of Wisdom" section of the Player, and the picture box that moves while a song plays.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = mkdtempSync(path.join(tmpdir(), "samadhi-wisdom-songs-test-"));
process.env.STORE_DIR = path.join(dir, "storage");
process.env.PREVIEW_PASSWORD = "wisdom-test-preview";
process.env.OWNER_PASSWORD = "wisdom-owner-test-password";
delete process.env.SITE_PUBLIC;
const { handle } = await import("../server.js");
const { getStore } = await import("../lib/store.js");
const { refreshSongs, songState, WISDOM_GENRE } = await import("../lib/songs.js");
const store = await getStore();
const HOST = "wisdom-songs.test";
const preview = "Basic " + Buffer.from(":wisdom-test-preview").toString("base64");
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
  const boundary = "samadhi-wisdom-test-boundary", chunks = [];
  for (const [key, value] of Object.entries(fields)) chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${value}\r\n`));
  for (const file of files) chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${file.field || "audio"}"; filename="${file.name}"\r\nContent-Type: application/octet-stream\r\n\r\n`), file.bytes, Buffer.from("\r\n"));
  chunks.push(Buffer.from(`--${boundary}--\r\n`));
  return { body: Buffer.concat(chunks), type: `multipart/form-data; boundary=${boundary}` };
}
const oldIndex = { version: 1, songs: [], genres: ["Meditation", "Healing", "Devotional", "Uplifting"].map((name) => ({ id: name.toLowerCase(), name })) };
async function signIn() {
  const login = await call("/owner/login", { method: "POST", fields: { password: "wisdom-owner-test-password" }, auth: false });
  cookie = login.headers["Set-Cookie"].split(";")[0];
}
const wisdomNote = "IF ETERNITY HAD A MIRROR, PERHAPS IT WOULD NOT REFLECT OUR FACES, BUT EVERY FEELING OUR EXISTENCE AWAKENED IN OTHERS.\n\nلو كانت للأبدية مرآة، فلعلها لا تعكس وجوهنا، بل كل شعور أيقظه وجودنا في الآخرين.";

test("an existing Player gains the Songs of Wisdom section without losing its own sections", async () => {
  await store.putBytes("site/songs.json", Buffer.from(JSON.stringify(oldIndex)));
  const state = await refreshSongs({ force: true });
  assert.deepEqual(state.genres.map((g) => g.name), ["Meditation", "Healing", "Devotional", "Uplifting", "Songs of Wisdom", "The Zodiac Frequency"]);
  assert.equal(state.genres.filter((g) => g.id === WISDOM_GENRE.id).length, 1);
  await signIn();
  const owner = await call("/owner/songs/new");
  assert.match(owner.body, /value="songs-of-wisdom"[^>]*>Songs of Wisdom</, "the owner can choose it when adding a song");
  const music = await call("/music");
  assert.match(music.body, /data-song-filter="songs-of-wisdom"[^>]*>Songs of Wisdom/, "visitors can choose it in the Player");
});

test("a renamed or hand-made Songs of Wisdom section is never added twice", async () => {
  await store.putBytes("site/songs.json", Buffer.from(JSON.stringify({ ...oldIndex, genres: [...oldIndex.genres, { id: "songs-of-wisdom", name: "Wisdom Songs" }] })));
  assert.equal((await refreshSongs({ force: true })).genres.length, 6);
  await store.putBytes("site/songs.json", Buffer.from(JSON.stringify({ ...oldIndex, genres: [...oldIndex.genres, { id: "abc123", name: "songs of wisdom" }] })));
  assert.equal((await refreshSongs({ force: true })).genres.length, 6);
});

test("a song saved in Songs of Wisdom keeps its words, wisdom and picture, stays after a reload, and plays", async () => {
  await store.putBytes("site/songs.json", Buffer.from(JSON.stringify(oldIndex)));
  await refreshSongs({ force: true });
  await signIn();
  const saved = await call("/owner/songs/upload", {
    method: "POST", headers: { accept: "application/json" },
    ...multipart({ title: "THE MIRROR OF ETERNITY", genre: "songs-of-wisdom", lyrics: "[Chorus]\nIn the mirror of eternity", note: wisdomNote }, [{ name: "mirror.mp3", bytes: mp3 }, { field: "cover", name: "cover.png", bytes: picture }]),
  });
  assert.equal(saved.status, 200, saved.body);
  const song = (await refreshSongs({ force: true })).songs[0];
  assert.equal(song.genre, "songs-of-wisdom");
  assert.equal(song.note, wisdomNote, "the English and Arabic wisdom fit in the note, unchanged");
  assert.ok(song.audio.endsWith(".mp3") && song.cover.endsWith(".png"));
  const stream = await call("/" + song.audio, { headers: { range: "bytes=0-9" } });
  assert.equal(stream.status, 206, "the recording streams in pieces, so it can play and seek");
  const music = await call("/music", { auth: false });
  assert.match(music.body, /<span class="bk-chapter-num">Chapter [IVX]+<\/span>Songs of Wisdom<\/h4>/);
  assert.ok(music.body.includes(`data-song-card="${song.id}" data-song-genre="songs-of-wisdom"`));
});

test("the picture box above the song moves only while the song plays, and rests for calm-motion visitors", () => {
  const js = readFileSync(new URL("../public/song-cover.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../public/song-cover.css", import.meta.url), "utf8");
  assert.match(js, /class: "sc-drift"/);
  assert.match(js, /class: "sc-shine"/);
  assert.match(css, /\.sc-drift \{[^}]*animation-play-state: paused/);
  assert.match(css, /\.sc-host\.is-playing \.sc-drift, \.sc-host\.is-playing \.sc-shine \{ animation-play-state: running; \}/);
  const calm = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(calm, /\.sc-drift, \.sc-shine[^{]*\{ animation: none/);
});
