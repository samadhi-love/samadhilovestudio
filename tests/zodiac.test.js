// Samadhi (Dec 17 2026): THE ZODIAC FREQUENCY album: private until published, songs from the one Player, both languages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = mkdtempSync(path.join(tmpdir(), "samadhi-zodiac-test-"));
process.env.STORE_DIR = path.join(dir, "storage");
process.env.PREVIEW_PASSWORD = "zodiac-test-preview";
process.env.OWNER_PASSWORD = "zodiac-owner-test-password";
delete process.env.SITE_PUBLIC;
const { handle } = await import("../server.js");
const { getStore } = await import("../lib/store.js");
const { refreshSongs } = await import("../lib/songs.js");
const { signFor, loadZodiac } = await import("../lib/zodiac.js");
const store = await getStore();
const HOST = "zodiac.test";
const preview = "Basic " + Buffer.from(":zodiac-test-preview").toString("base64");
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
  const boundary = "samadhi-zodiac-test-boundary", chunks = [];
  for (const [key, value] of Object.entries(fields)) chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${value}\r\n`));
  for (const file of files) chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${file.field || "audio"}"; filename="${file.name}"\r\nContent-Type: application/octet-stream\r\n\r\n`), file.bytes, Buffer.from("\r\n"));
  chunks.push(Buffer.from(`--${boundary}--\r\n`));
  return { body: Buffer.concat(chunks), type: `multipart/form-data; boundary=${boundary}` };
}
async function signIn() {
  const login = await call("/owner/login", { method: "POST", fields: { password: "zodiac-owner-test-password" }, auth: false });
  cookie = login.headers["Set-Cookie"].split(";")[0];
}
const post = (path, fields) => call(path, { method: "POST", fields });

test("Know your sign uses the conventional tropical dates, edges included", () => {
  assert.equal(signFor(3, 21), "aries"); assert.equal(signFor(4, 19), "aries"); assert.equal(signFor(4, 20), "taurus");
  assert.equal(signFor(12, 21), "sagittarius"); assert.equal(signFor(12, 22), "capricorn"); assert.equal(signFor(1, 19), "capricorn");
  assert.equal(signFor(1, 20), "aquarius"); assert.equal(signFor(2, 29), "pisces"); assert.equal(signFor(3, 20), "pisces");
  assert.equal(signFor(13, 1), null);
});

test("the album stays private, with its songs out of the Player, until Samadhi publishes it", async () => {
  await signIn();
  const saved = await call("/owner/songs/upload", { method: "POST", headers: { accept: "application/json" },
    ...multipart({ title: "CATCH ME IF YOU CAN", genre: "the-zodiac-frequency", lyrics: "[Chorus]\nCatch me if you can" }, [{ name: "aries.mp3", bytes: mp3 }]) });
  assert.equal(saved.status, 200, saved.body);
  const id = (await refreshSongs({ force: true })).songs.find((s) => s.title === "CATCH ME IF YOU CAN").id;
  assert.equal((await call("/zodiac-frequency", { auth: false })).status, 404);
  assert.ok(!(await call("/music", { auth: false })).body.includes(id), "a draft album song is not in the public Player");
  const preview = await call("/zodiac-frequency/aries");
  assert.equal(preview.status, 200);
  assert.ok(preview.body.includes(`data-song-play="${id}"`), "the owner preview plays the song found by its title");
  assert.match(preview.body, /zf-draft/, "drafted words are marked for the owner");

  await post("/owner/zodiac/publish-all", {});
  const page = await call("/zodiac-frequency", { auth: false });
  assert.equal(page.status, 200);
  assert.ok(page.body.includes(`data-song-play="${id}"`));
  assert.ok(!page.body.includes("zf-draft"), "visitors never see drafts");
  assert.ok((await call("/music", { auth: false })).body.includes(id), "a published album song joins the Player");
  const taurus = await call("/zodiac-frequency/taurus", { auth: false });
  assert.match(taurus.body, /zf-soon/, "a sign without its song shows Coming soon, never a broken player");
  assert.ok(!/<section class="zf-sections">/.test(taurus.body), "unapproved sign texts stay hidden");
  const ar = await call("/ar/zodiac-frequency/aries", { auth: false });
  assert.match(ar.body, /<html lang="ar" dir="rtl">/);
  assert.match(ar.body, /hreflang="en" href="[^"]*\/zodiac-frequency\/aries"/);
  const sign = await call("/zodiac-frequency/sign?month=6&day=10", { auth: false });
  assert.equal(sign.status, 303); assert.match(sign.headers.Location, /\/zodiac-frequency\/gemini$/);
});

test("Samadhi approves a drafted text by switching it on, and nothing else changes", async () => {
  await signIn();
  const data = await loadZodiac({ force: true });
  const aries = data.entries.find((x) => x.key === "aries");
  const fields = { key: "aries", status: "published", songId: "", element: "fire", symbol: aries.symbol, from_m: "3", from_d: "21", to_m: "4", to_d: "19", teaching: "" };
  for (const n of ["name", "song", "musical", "themes", "quote"]) { fields[n + "_en"] = aries[n].en; fields[n + "_ar"] = aries[n].ar; if (aries[n].showEn) fields[n + "_showEn"] = "1"; if (aries[n].showAr) fields[n + "_showAr"] = "1"; }
  for (const [k, v] of Object.entries(aries.sections)) { fields[`sec_${k}_en`] = v.en; fields[`sec_${k}_ar`] = v.ar; }
  fields.sec_personality_showEn = "1";
  await post("/owner/zodiac/save", fields);
  const after = (await loadZodiac({ force: true })).entries.find((x) => x.key === "aries");
  assert.equal(after.sections.personality.showEn, true);
  assert.equal(after.sections.humor.showEn, false);
  assert.equal(after.sections.personality.en, aries.sections.personality.en);
  const page = await call("/zodiac-frequency/aries", { auth: false });
  assert.ok(page.body.includes(aries.sections.personality.en.slice(0, 40)));
  assert.ok(!page.body.includes(aries.sections.humor.en.slice(0, 40)));
});
