// Samadhi (Dec 17 2026): THE ZODIAC FREQUENCY readings: today's messages and personal readings, on the site's AI.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = mkdtempSync(path.join(tmpdir(), "samadhi-zodiac-ai-test-"));
process.env.STORE_DIR = path.join(dir, "storage");
process.env.PREVIEW_PASSWORD = "zodiac-test-preview";
process.env.OWNER_PASSWORD = "zodiac-owner-test-password";
delete process.env.SITE_PUBLIC;
const { handle } = await import("../server.js");
const { getStore } = await import("../lib/store.js");
const { refreshSongs } = await import("../lib/songs.js");
const { loadZodiac, mutateZodiac } = await import("../lib/zodiac.js");
process.env.ANTHROPIC_API_KEY = "test-key";
const { makeDaily, handleZodiacRead, resetZodiacLimits } = await import("../lib/ai/zodiac-reader.js");
const store = await getStore();
const HOST = "zodiac-ai.test";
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
  const boundary = "samadhi-zodiac-ai-test-boundary", chunks = [];
  for (const [key, value] of Object.entries(fields)) chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${value}\r\n`));
  for (const file of files) chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${file.field || "audio"}"; filename="${file.name}"\r\nContent-Type: application/octet-stream\r\n\r\n`), file.bytes, Buffer.from("\r\n"));
  chunks.push(Buffer.from(`--${boundary}--\r\n`));
  return { body: Buffer.concat(chunks), type: `multipart/form-data; boundary=${boundary}` };
}
const KEYS = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"];
function fakeStream(text) {
  const calls = [];
  const fn = async (args) => { calls.push(args); if (args.onText) for (const part of text.match(/[\s\S]{1,40}/g)) await args.onText(part); return { text, usage: { input: 1000, output: 500 }, model: args.model }; };
  fn.calls = calls; return fn;
}
function postReq(fields) {
  const body = new URLSearchParams(fields).toString();
  const req = Readable.from([Buffer.from(body)]);
  req.headers = { host: "zodiac-ai.test", origin: "https://zodiac-ai.test", "content-type": "application/x-www-form-urlencoded", "content-length": String(Buffer.byteLength(body)), "x-forwarded-for": "203.0.113." + Math.floor(Math.random() * 200) };
  req.method = "POST"; req.socket = {};
  return req;
}
function fakeRes() {
  const r = { status: 0, chunks: [], headers: {}, writableEnded: false,
    writeHead(s, h) { this.status = s; this.headers = h; }, write(c) { this.chunks.push(String(c)); }, end(c) { if (c) this.chunks.push(String(c)); this.writableEnded = true; } };
  return r;
}
const sendTo = (res, status, body) => { res.status = status; res.chunks.push(String(body)); res.writableEnded = true; };

test("today's messages are written once for all twelve signs, in both languages, under the album's rules", async () => {
  const reply = JSON.stringify(Object.fromEntries(KEYS.map((k) => [k, { en: `${k} today: breathe and play your song.`, ar: `رسالة ${k}` }])));
  const s = fakeStream("Here you are: " + reply);
  const d = await makeDaily({ day: "2026-12-17", stream: s });
  assert.equal(Object.keys(d.signs).length, 12);
  assert.equal(d.signs.leo.ar, "رسالة leo");
  assert.match(s.calls[0].system, /never a forecast/);
  assert.match(s.calls[0].system, /Never predict events/);
  const again = await makeDaily({ day: "2026-12-17", stream: fakeStream("{}") });
  assert.equal(again.signs.aries.en, d.signs.aries.en, "a second call reads the saved messages instead of paying again");
  assert.equal(await makeDaily({ day: "2026-12-18", stream: fakeStream("not json") }), null, "a broken answer is never shown");
});

test("a personal reading streams for a published sign, in the visitor's language, and allows one follow-up only", async () => {
  resetZodiacLimits();
  const closed = fakeRes();
  await handleZodiacRead(postReq({ sign: "aries", area: "love", lang: "en" }), closed, sendTo, { stream: fakeStream("x") });
  assert.equal(closed.status, 404, "no readings before the album is published");
  await mutateZodiac((d) => { d.collection.published = true; d.entries.find((x) => x.key === "aries").status = "soon"; });
  const s = fakeStream("Aries, in love your fire is a gift. Carry this with you: warmth, not burning.");
  const res = fakeRes();
  await handleZodiacRead(postReq({ sign: "aries", area: "love", lang: "ar" }), res, sendTo, { stream: s });
  assert.equal(res.status, 200);
  const events = res.chunks.join("").trim().split("\n").map((l) => JSON.parse(l));
  assert.ok(events.some((e) => e.type === "text"));
  assert.deepEqual(events.at(-1), { type: "done", followUp: true });
  assert.match(s.calls[0].system, /Arabic/);
  assert.match(s.calls[0].system, /never a forecast/);
  assert.match(s.calls[0].messages[0].content, /Area chosen: Love and relationships/);
  const f = fakeRes();
  await handleZodiacRead(postReq({ sign: "aries", area: "love", lang: "en", question: "and at work?", history: JSON.stringify([{ q: "", a: "first" }]) }), f, sendTo, { stream: fakeStream("ok") });
  assert.equal(f.status, 200);
  const twice = fakeRes();
  await handleZodiacRead(postReq({ sign: "aries", area: "love", lang: "en", question: "again?", history: JSON.stringify([{ q: "", a: "1" }, { q: "x", a: "2" }]) }), twice, sendTo, { stream: fakeStream("no") });
  assert.equal(twice.status, 429);
  await mutateZodiac((d) => { d.collection.readingsOff = true; });
  const off = fakeRes();
  await handleZodiacRead(postReq({ sign: "aries", area: "love", lang: "en" }), off, sendTo, { stream: fakeStream("x") });
  assert.equal(off.status, 404, "Samadhi can switch readings off");
});

test("today's messages are written in small groups, and a group whose answer is cut short is asked again", async () => {
  let calls = 0, cut = false;
  const s = async ({ messages }) => {
    calls++;
    const keys = [...messages[0].content.matchAll(/^([a-z]+): /gm)].map((m) => m[1]);
    if (!cut) { cut = true; return { text: '{"aries":{"en":"half', usage: {}, stop: "max_tokens" }; }
    return { text: JSON.stringify(Object.fromEntries(keys.map((k) => [k, { en: `Today ${k} shines.`, ar: `اليوم ${k}` }]))), usage: {}, stop: "end_turn" };
  };
  const d = await makeDaily({ day: "2026-12-20", stream: s, force: true });
  assert.ok(d, "messages are written");
  assert.equal(Object.keys(d.signs).length, 12);
  assert.equal(calls, 7, "four groups of three, then the three missing signs one at a time");
  assert.equal(d.complete, true);
  const mod = await import("../lib/ai/zodiac-reader.js");
  assert.equal(await makeDaily({ day: "2026-12-21", stream: async () => ({ text: "no", usage: {}, stop: "end_turn" }), force: true }), null);
  assert.match(mod.dailyProblem, /did not answer/);
  // a sign that never answers: the others are kept and shown, and only the missing one is asked for next time
  const never = async ({ messages }) => {
    const keys = [...messages[0].content.matchAll(/^([a-z]+): /gm)].map((m) => m[1]).filter((k) => k !== "pisces");
    return { text: JSON.stringify(Object.fromEntries(keys.map((k) => [k, { en: `Hi ${k}.`, ar: "" }]))), usage: {}, stop: "end_turn" };
  };
  const part = await makeDaily({ day: "2026-12-22", stream: never, force: true });
  assert.equal(Object.keys(part.signs).length, 11);
  assert.equal(part.complete, false);
  assert.match(mod.dailyProblem, /11 of 12/);
  let asked = [];
  const fill = await makeDaily({ day: "2026-12-22", stream: async ({ messages }) => { asked.push(messages[0].content); return { text: '{"pisces":{"en":"Swim.","ar":""}}', usage: {}, stop: "end_turn" }; } });
  assert.equal(asked.length, 1, "only the missing sign is asked for");
  assert.equal(fill.complete, true);
  assert.equal(fill.signs.aries.en, "Hi aries.");
});
