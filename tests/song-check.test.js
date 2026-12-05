// The automatic words check on shared songs, and the guide for visitors (Dec 4, 2026).
// No paid service is called: the listening step and the guide's answer are replaced by small stand-ins.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const dir = mkdtempSync(path.join(tmpdir(), "sl-song-check-"));
process.env.STORE_DIR = path.join(dir, "store");
process.env.SITE_PUBLIC = "true";
process.env.ANTHROPIC_API_KEY = "test-anthropic";
delete process.env.FAL_KEY; delete process.env.FAL_API_KEY;

const { checkWords, checkSubmissionText, listenAndCheck, softWord, verdict } = await import("../lib/song-check.js");
const { songModerationPage, RIGHTS_LABEL } = await import("../lib/song-share-pages.js");
const { allowQuestion, resetVisitorLimits, handleVisitorGuide } = await import("../lib/ai/visitor-guide.js");
const { pages, setGuideOpen, guideOpen, sharePage } = await import("../lib/pages.js");

test("clean, spiritual words pass the words check", () => {
  for (const t of ["Light of the soul", "Om shanti, peace in every heart", "The naked truth of love", "Shuttle to the stars", "Analysis of the cosmos", "Sussex sunrise", "Pass the cocktail of grace"]) {
    assert.deepEqual(checkWords(t).found, [], t);
  }
});

test("swearing, sexual, hateful and violent words are found, even when disguised", () => {
  const cases = { "f*ck this": "explicit", "SH1T happens": "explicit", "F.U.C.K": "explicit", "you b!tch": "explicit", "fuuuuck": "explicit",
    "sexy body": "sexual", "porn": "sexual", "kill yourself": "violent", "faggot": "hateful" };
  for (const [text, kind] of Object.entries(cases)) {
    const r = checkWords(text);
    assert.ok(r.found.length, text);
    assert.ok(r.kinds.includes(kind), `${text}: ${r.kinds}`);
  }
});

test("found words are half hidden on the owner page", () => {
  assert.equal(softWord("fuck"), "f**k");
  assert.equal(softWord("ho"), "h*");
});

test("the title, name and note are all checked", () => {
  assert.equal(checkSubmissionText({ title: "Peace", name: "Ana", note: "made with love" }).found.length, 0);
  assert.equal(checkSubmissionText({ title: "Peace", name: "Ana", note: "this shit slaps" }).found.length, 1);
});

test("listening check: words heard in the song are checked; off without a key; a failure becomes a note", async () => {
  execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=220:duration=0.5", "-b:a", "128k", path.join(dir, "s.mp3")]);
  const mp3 = readFileSync(path.join(dir, "s.mp3"));
  const heard = await listenAndCheck(mp3, { transcribe: async (small) => { assert.ok(small.length > 0); return "I love you, motherfucker, shine on"; } });
  assert.equal(heard.status, "done");
  assert.ok(heard.found.some((f) => f.word === "motherfucker"));
  const clean = await listenAndCheck(mp3, { transcribe: async () => "shine on, shine on, children of light" });
  assert.deepEqual(clean.found, []);
  assert.equal(verdict({ text: { found: [] }, listen: clean }), "clean");
  assert.equal(verdict({ text: { found: [] }, listen: heard }), "flagged");
  assert.equal((await listenAndCheck(mp3)).status, "off");
  const failed = await listenAndCheck(mp3, { transcribe: async () => { throw new Error("busy"); } });
  assert.equal(failed.status, "failed");
  assert.match(failed.note, /busy/);
});

test("the waiting list shows each song's check, and Samadhi still decides", () => {
  const base = { id: "a1b2c3d4e5f6", title: "Song", name: "Guest", genre: "healing", created: "2026-12-04T00:00:00Z", status: "pending" };
  const html = songModerationPage({ genres: [{ id: "healing", name: "Healing" }], submissions: [
    { ...base, check: { text: { found: [] }, listen: { status: "done", heard: "shine on", found: [] } } },
    { ...base, id: "f6e5d4c3b2a1", check: { text: { found: [{ word: "shit", kind: "explicit" }] }, listen: { status: "waiting" } } },
    { ...base, id: "aaaaaaaaaaaa" },
  ] });
  assert.match(html, /Automatic check: no bad words found/);
  assert.match(html, /Check carefully: swearing words found/);
  assert.match(html, /s\*\*t/);
  assert.doesNotMatch(html, />shit</);
  assert.match(html, /Not checked yet/);
  assert.match(html, /Words heard in the song/);
  assert.equal((html.match(/value="approve"/g) || []).length, 3);
});

test("guests promise no swearing, hateful, sexual or violent words", () => {
  assert.match(RIGHTS_LABEL, /no swearing, hateful, sexual or violent words/);
});

test("the Community form sends songs to the Songs page", () => {
  assert.match(sharePage(), /Songs go to the Songs page/);
  assert.match(sharePage(), /href="\/music\/share"/);
});

test("the guide page and the search page invite visitors to ask, and close when switched off", () => {
  setGuideOpen(true);
  assert.ok(guideOpen());
  const guide = pages.route("/guide", new URLSearchParams("q=What is the violet flame?"));
  const body = typeof guide === "string" ? guide : guide.body;
  assert.match(body, /data-guide-endpoint="\/guide\/ask"/);
  assert.match(body, /data-guide-ask="What is the violet flame\?"/);
  const search = pages.route("/search", new URLSearchParams("q=forgiveness"));
  assert.match(typeof search === "string" ? search : search.body, /Ask the guide/);
  setGuideOpen(false);
  assert.match(String(pages.route("/guide", new URLSearchParams()).body || pages.route("/guide", new URLSearchParams())), /resting/);
  setGuideOpen(true);
});

test("each visitor gets a fair number of questions", () => {
  resetVisitorLimits();
  const t = Date.now();
  for (let i = 0; i < 8; i++) assert.ok(allowQuestion("v1", t + i).ok);
  assert.equal(allowQuestion("v1", t + 9).ok, false);
  assert.ok(allowQuestion("v2", t + 9).ok);
  assert.ok(allowQuestion("v1", t + 11 * 60_000).ok);
});

function fakeReq(fields, headers = {}) {
  const body = Buffer.from(new URLSearchParams(fields).toString());
  const req = Readable.from([body]);
  Object.assign(req, { method: "POST", url: "/guide/ask", socket: { remoteAddress: "198.51.100.7" },
    headers: { host: "site.test", origin: "https://site.test", "content-type": "application/x-www-form-urlencoded", "content-length": String(body.length), ...headers } });
  return req;
}
function fakeRes() {
  return new Promise((resolve) => {
    const out = { chunks: [], writableEnded: false, writeHead(status, headers) { this.status = status; this.headers = headers; }, write(c) { this.chunks.push(String(c)); },
      end(c) { if (c) this.chunks.push(String(c)); this.writableEnded = true; resolve(this); } };
    out.done = resolve; resolve.out = out; fakeRes.last = out;
  });
}
const send = (res, status, body) => { res.writeHead(status, {}); res.end(body); };

test("visitors' questions stream an answer; owner details never reach them", async () => {
  resetVisitorLimits();
  const p = fakeRes(); const res = fakeRes.last;
  await handleVisitorGuide(fakeReq({ question: "What is love?" }), res, send, { open: () => true,
    ask: async ({ choice, send: ev }) => { assert.equal(choice, "auto"); ev({ type: "text", text: "Love is" }); ev({ type: "error", message: "Today's guide limit ($2) has been reached." }); } });
  await p;
  const all = res.chunks.join("");
  assert.equal(res.status, 200);
  assert.match(all, /Love is/);
  assert.doesNotMatch(all, /\$2/);
  assert.match(all, /resting/);
});

test("questions from other sites, and a closed guide, are refused", async () => {
  resetVisitorLimits();
  let p = fakeRes(); let res = fakeRes.last;
  await handleVisitorGuide(fakeReq({ question: "hi" }, { origin: "https://elsewhere.test" }), res, send, { open: () => true, ask: async () => assert.fail("must not ask") });
  await p; assert.equal(res.status, 403);
  p = fakeRes(); res = fakeRes.last;
  await handleVisitorGuide(fakeReq({ question: "hi" }), res, send, { open: () => false, ask: async () => assert.fail("must not ask") });
  await p; assert.equal(res.status, 503);
});
