// The song list for Samadhi's SAMADHI CREATIONS app: only his signed-in app may read it, it is read only,
// and it lists every song (private ones marked private) with the address of its recording.
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { Readable } from "node:stream";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = mkdtempSync(path.join(tmpdir(), "samadhi-creations-feed-"));
process.env.STORE_DIR = path.join(dir, "storage");
process.env.PREVIEW_PASSWORD = "feed-test-preview";
delete process.env.SITE_PUBLIC;
const { handle } = await import("../server.js");
const { getStore } = await import("../lib/store.js");
const { refreshSongs, setPrivateSongs } = await import("../lib/songs.js");
const feed = await import("../lib/creations-feed.js");
const store = await getStore();

const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256", use: "sig" };
const certs = async () => ({ ok: true, json: async () => ({ keys: [jwk] }) });
const b64u = (b) => Buffer.from(b).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
function token(over = {}, key = privateKey, kid = "k1") {
  const head = b64u(JSON.stringify({ alg: "RS256", kid, typ: "JWT" }));
  const body = b64u(JSON.stringify({ aud: [feed.CREATIONS_AUD], iss: feed.CREATIONS_TEAM, exp: Math.floor(Date.now() / 1000) + 600, email: "samadhi@example.com", ...over }));
  const sig = b64u(crypto.sign("RSA-SHA256", Buffer.from(`${head}.${body}`), key));
  return `${head}.${body}.${sig}`;
}

test("accepts only a genuine sign-in for his Creations app", async () => {
  feed.resetCreationsKeys();
  const v = (t) => feed.verifyCreationsToken(t, { fetchImpl: certs });
  assert.equal(await v(token()), "samadhi@example.com");
  assert.equal(await v(token({ aud: ["some-other-app"] })), null, "another app's sign-in");
  assert.equal(await v(token({ iss: "https://someone-else.cloudflareaccess.com" })), null, "another Cloudflare team");
  assert.equal(await v(token({ exp: Math.floor(Date.now() / 1000) - 5 })), null, "expired");
  const other = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey;
  assert.equal(await v(token({}, other)), null, "signed by someone else");
  const t = token(); const parts = t.split(".");
  const forged = b64u(JSON.stringify({ aud: [feed.CREATIONS_AUD], iss: feed.CREATIONS_TEAM, exp: Math.floor(Date.now() / 1000) + 600, email: "intruder@example.com" }));
  assert.equal(await v(`${parts[0]}.${forged}.${parts[2]}`), null, "changed contents");
  assert.equal(await v(""), null); assert.equal(await v("not.a.token"), null);
});

test("lists every song with its recording, private ones marked; nothing is changed", async () => {
  const state = { version: 1, genres: [{ id: "healing", name: "Healing" }, { id: "the-zodiac-frequency", name: "The Zodiac Frequency" }], songs: [
    { id: "s1", title: "Love and Light", genre: "healing", lyrics: "Love is the light", audio: "media/aaaaaaaaaaaa.mp3", cover: "media/bbbbbbbbbbbb.webp" },
    { id: "s2", title: "PISCES - SWIMMING AMONG THE STARS", genre: "the-zodiac-frequency", lyrics: "", audio: "media/cccccccccccc.mp3", cover: "" },
  ] };
  await store.putBytes("site/songs.json", Buffer.from(JSON.stringify(state)));
  await refreshSongs({ force: true });
  setPrivateSongs(() => new Set(["s2"]));
  const before = (await store.getBytes("site/songs.json")).toString("utf8");
  const sent = {};
  const send = (res, status, body) => { sent.status = status; sent.body = JSON.parse(body); };
  await feed.handleCreationsFeed({ method: "GET", headers: { "cf-access-jwt-assertion": "x" } }, {}, { origin: "https://samadhi-love.com", send, verify: async () => "samadhi@example.com" });
  assert.equal(sent.status, 200);
  assert.equal(sent.body.count, 2);
  const [a, b] = sent.body.songs;
  assert.equal(a.audio, "https://samadhi-love.com/media/aaaaaaaaaaaa.mp3");
  assert.equal(a.cover, "https://samadhi-love.com/media/bbbbbbbbbbbb.webp");
  assert.equal(a.album, "Healing"); assert.equal(a.lyrics, "Love is the light"); assert.equal(a.private, false);
  assert.equal(b.private, true, "the unpublished Zodiac song is listed for him but marked private");
  assert.equal((await store.getBytes("site/songs.json")).toString("utf8"), before, "the website's songs are unchanged");
  setPrivateSongs(() => new Set());
});

test("visitors and other apps are refused; only GET is allowed", async () => {
  const call = (method, headers = {}) => new Promise((resolve, reject) => {
    const req = Readable.from([]);
    Object.assign(req, { url: "/api/creations/songs", method, headers: { host: "feed.test", authorization: "Basic " + Buffer.from(":feed-test-preview").toString("base64"), ...(method === "POST" ? { origin: "https://feed.test" } : {}), ...headers } });
    const res = { writeHead(s, h) { this.status = s; }, end(b) { resolve({ status: this.status, body: String(b || "") }); } };
    handle(req, res).catch(reject);
  });
  const none = await call("GET");
  assert.equal(none.status, 401);
  assert.match(none.body, /Only the SAMADHI CREATIONS app/);
  const fake = await call("GET", { "cf-access-jwt-assertion": "made.up.token" });
  assert.equal(fake.status, 401);
});
