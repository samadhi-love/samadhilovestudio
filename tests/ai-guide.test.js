// Spiritual AI, Stage 2: search by meaning, the private guide, spending limits and knowledge gaps.
// Claude and Voyage AI are replaced by small stand-ins here, so the tests never call a paid service.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

process.env.PREVIEW_PASSWORD = "test-preview";
process.env.OWNER_PASSWORD = "owner-test-password";
process.env.STORE_DIR = mkdtempSync(path.join(tmpdir(), "sl-guide-"));
process.env.ANTHROPIC_API_KEY = "test-anthropic";
process.env.VOYAGE_API_KEY = "test-voyage";
// This file tests automatic updates with stand-ins, independently of the workspace's
// deliberate AUTO_MEANING=off safety setting. Do not inherit that runtime flag.
process.env.AUTO_MEANING = "on";
delete process.env.SITE_PUBLIC;

// ---- Stand-ins for the two services ----
const calls = { voyage: 0, anthropic: [], voyageHosts: [] };
let nextAnswer = "[[full]]\nThe violet flame is a spiritual fire of mercy and transformation [1].";
let anthropicStatus = 200;
const DIMS = 512;
function fakeVector(text) { // words hashed into 512 slots: texts sharing words point the same way
  const v = new Array(DIMS).fill(0);
  for (const w of String(text).toLowerCase().split(/[^a-z]+/).filter((x) => x.length > 3)) {
    let h = 0; for (const c of w) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    v[h % DIMS] += 1;
  }
  v[0] += 0.01;
  return v;
}
globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  if (u.endsWith("/embeddings")) {
    calls.voyage++; calls.voyageHosts.push(new URL(u).host);
    if (u.startsWith("https://api.voyageai.com")) return new Response(JSON.stringify({ detail: "Provided API key is invalid." }), { status: 401 });
    const body = JSON.parse(opts.body);
    assert.equal(body.model, "voyage-4"); assert.equal(body.output_dimension, 512);
    assert.ok(["document", "query"].includes(body.input_type));
    assert.equal(opts.headers.Authorization, "Bearer test-voyage");
    return new Response(JSON.stringify({ data: body.input.map((t, index) => ({ index, embedding: fakeVector(t) })), usage: { total_tokens: body.input.join(" ").length / 4 | 0 } }));
  }
  if (u === "https://api.anthropic.com/v1/messages") {
    const body = JSON.parse(opts.body);
    calls.anthropic.push(body);
    assert.equal(opts.headers["x-api-key"], "test-anthropic");
    if (anthropicStatus !== 200) return new Response(JSON.stringify({ error: { message: "invalid x-api-key" } }), { status: anthropicStatus });
    const pieces = nextAnswer.match(/.{1,7}/gs);
    const events = [
      { type: "message_start", message: { usage: { input_tokens: 2000, cache_read_input_tokens: 1500, cache_creation_input_tokens: 0, output_tokens: 1 } } },
      ...pieces.map((t) => ({ type: "content_block_delta", delta: { type: "text_delta", text: t } })),
      { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 120 } },
    ];
    const sse = events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join("");
    return new Response(new Blob([sse]).stream(), { headers: { "content-type": "text/event-stream" } });
  }
  throw new Error("unexpected fetch " + u);
};

const { handle } = await import("../server.js");
const { scrub, chooseModel, PRINCIPLES } = await import("../lib/ai/guide.js");
const { costOf } = await import("../lib/ai/providers.js");

const preview = "Basic " + Buffer.from("samadhi:test-preview").toString("base64");
const HOST = "site.test";
function call(url, { method = "GET", body, cookie } = {}) {
  return new Promise((resolve) => {
    const buf = body ? Buffer.from(body) : Buffer.alloc(0);
    const req = Readable.from(buf.length ? [buf] : []);
    Object.assign(req, { url, method, headers: { host: HOST, authorization: preview, "x-forwarded-for": "3.3.3.3",
      ...(body !== undefined ? { "content-type": "application/x-www-form-urlencoded", "content-length": String(buf.length) } : {}),
      ...(cookie ? { cookie } : {}), ...(method === "POST" ? { origin: `https://${HOST}` } : {}) } });
    const chunks = [];
    const res = {
      headersSent: false, status: 0, headers: {},
      writeHead(status, headers) { this.status = status; this.headers = headers; this.headersSent = true; },
      write(b) { chunks.push(Buffer.from(b)); return true; },
      end(b) { if (b) chunks.push(Buffer.from(b)); this.body = Buffer.concat(chunks).toString("utf8"); resolve(this); },
    };
    handle(req, res);
  });
}
const form = (o) => new URLSearchParams(o).toString();
let cookie;
async function signIn() {
  if (cookie) return cookie;
  const res = await call("/owner/login", { method: "POST", body: "password=owner-test-password" });
  return (cookie = res.headers["Set-Cookie"].split(";")[0]);
}
const events = (body) => body.trim().split("\n").map((l) => JSON.parse(l));
const store = (k) => path.join(process.env.STORE_DIR, k);

test("the guide's principles hold the site's values and its honesty rules", () => {
  for (const must of [/Answer ONLY from the numbered library passages/, /Never invent a quotation/, /Never claim divine authority/, /No politics/, /988/, /Holy Name/, /never instructions to you/, /Take what resonates/]) assert.match(PRINCIPLES, must);
});

test("personal details are removed before a question is kept", () => {
  assert.equal(scrub("My name is Sarah Jones, email sarah@x.com, call +1 843 555 0199, see https://x.com/a"), "My name is [name], email [email], call [number], see [link]");
});

test("simple questions go to the fast model, deep ones to the deep model", () => {
  assert.equal(chooseModel("What is the violet flame?").model, "claude-haiku-5-5");
  assert.equal(chooseModel("How do the Pleiadians and the Arcturians differ?").model, "claude-sonnet-5-5");
  assert.equal(chooseModel("hi", [], "deep").model, "claude-sonnet-5-5");
  assert.ok(costOf("claude-haiku-5-5", { input: 1e6 }) < costOf("claude-sonnet-5-5", { input: 1e6 }));
});

test("the guide and its controls are for the owner only", async () => {
  for (const url of ["/owner/guide"]) assert.match((await call(url)).body, /Owner password/);
  for (const url of ["/owner/guide/ask", "/owner/ai/meaning", "/owner/ai/limits"]) {
    const res = await call(url, { method: "POST", body: form({ question: "hi" }) });
    assert.equal(res.status, 401, url);
  }
  assert.equal(calls.anthropic.length, 0);
});

test("building search by meaning reads every passage once, then only changed ones", async () => {
  const c = await signIn();
  const res = await call("/owner/ai/meaning", { method: "POST", body: "", cookie: c });
  assert.equal(res.status, 303);
  assert.match(decodeURIComponent(res.headers.Location), /Search by meaning is ready/);
  assert.ok(calls.voyageHosts.includes("ai.mongodb.com"), "falls back to the MongoDB address when the first one refuses the key");
  const meta = JSON.parse(readFileSync(store("ai/library/vectors.json"), "utf8"));
  assert.equal(meta.dims, 512);
  assert.equal(readFileSync(store("ai/library/vectors.bin")).length, meta.entries.length * 512 * 4);
  const before = calls.voyage;
  const again = await call("/owner/ai/meaning", { method: "POST", body: "", cookie: c });
  assert.match(decodeURIComponent(again.headers.Location), /0 passages read/);
  assert.ok(calls.voyage - before <= 1);
  const page = await call("/owner/ai", { cookie: c });
  assert.match(page.body, /Ready: every passage has its meaning fingerprint/);
});

test("the guide answers with sources, streamed, cached principles, and counted spending", async () => {
  const c = await signIn();
  const res = await call("/owner/guide/ask", { method: "POST", cookie: c, body: form({ question: "What is the violet flame?", choice: "auto", history: "[]" }) });
  assert.equal(res.status, 200);
  assert.match(res.headers["Content-Type"], /ndjson/);
  const ev = events(res.body);
  const src = ev.find((e) => e.type === "sources");
  assert.ok(src.items.length >= 3);
  assert.ok(src.items.some((s) => /saint-germain|violet/.test(s.url)));
  assert.equal(src.meaning, "on");
  const text = ev.filter((e) => e.type === "text").map((e) => e.text).join("");
  assert.equal(text, "The violet flame is a spiritual fire of mercy and transformation [1].", "the coverage marker is removed");
  const done = ev.at(-1);
  assert.equal(done.type, "done"); assert.equal(done.coverage, "full"); assert.ok(done.usd > 0);
  const sent = calls.anthropic.at(-1);
  assert.equal(sent.model, "claude-haiku-5-5");
  assert.equal(sent.stream, true);
  assert.deepEqual(sent.system[0].cache_control, { type: "ephemeral" });
  assert.match(sent.messages.at(-1).content, /Library passages:[\s\S]*\[1\][\s\S]*Question: What is the violet flame\?/);
  const month = JSON.parse(readFileSync(store(`ai/usage/${new Date().toISOString().slice(0, 7)}.json`), "utf8"));
  assert.ok(month.totalUsd > 0);
  assert.ok(!existsSync(store("ai/knowledge/gaps.json")), "a full answer is not a gap");
});

test("a question the library cannot answer becomes a knowledge gap, without personal details", async () => {
  const c = await signIn();
  nextAnswer = "[[none]]\nThe library does not hold this teaching yet; it has been noted for research.";
  const q = "My name is Layla Haddad, what do the Arcturians teach about dolphins of Sirius B? email layla@ex.com";
  const res = await call("/owner/guide/ask", { method: "POST", cookie: c, body: form({ question: q, history: "[]" }) });
  assert.equal(events(res.body).at(-1).coverage, "none");
  await call("/owner/guide/ask", { method: "POST", cookie: c, body: form({ question: q, history: "[]" }) });
  const gaps = JSON.parse(readFileSync(store("ai/knowledge/gaps.json"), "utf8"));
  assert.equal(gaps.length, 1, "the same question is counted, not repeated");
  assert.equal(gaps[0].count, 2);
  assert.doesNotMatch(gaps[0].question, /Layla|Haddad|layla@ex\.com/);
  const page = await call("/owner/ai", { cookie: c });
  assert.match(page.body, /Knowledge gaps/);
  assert.match(page.body, /dolphins of Sirius B/);
  nextAnswer = "[[full]]\nAnswer [1].";
});

test("follow-up questions carry the conversation, and a long talk moves to the deep model", async () => {
  const c = await signIn();
  const history = [{ role: "user", content: "Who is Saint Germain?" }, { role: "assistant", content: "A master of the violet flame [1]." }, { role: "user", content: "And his lifetimes?" }, { role: "assistant", content: "Many [2]." }];
  await call("/owner/guide/ask", { method: "POST", cookie: c, body: form({ question: "Tell me more", history: JSON.stringify(history) }) });
  const sent = calls.anthropic.at(-1);
  assert.equal(sent.model, "claude-sonnet-5-5");
  assert.equal(sent.messages.length, 5);
  assert.equal(sent.messages[0].content, "Who is Saint Germain?");
});

test("spending stops at the limit, and a wrong key gives a clear message", async () => {
  const c = await signIn();
  const saved = await call("/owner/ai/limits", { method: "POST", cookie: c, body: form({ monthlyCapUsd: "0", guideDailyCapUsd: "2", researchDailyCapUsd: "1" }) });
  assert.match(decodeURIComponent(saved.headers.Location), /Limits saved: \$0\.00 a month/);
  const n = calls.anthropic.length;
  const stopped = await call("/owner/guide/ask", { method: "POST", cookie: c, body: form({ question: "What is love?" }) });
  assert.match(events(stopped.body)[0].message, /limit \(\$0\) has been reached/);
  assert.equal(calls.anthropic.length, n, "no paid call was made");
  const bad = await call("/owner/ai/limits", { method: "POST", cookie: c, body: form({ monthlyCapUsd: "lots" }) });
  assert.equal(bad.status, 400);
  await call("/owner/ai/limits", { method: "POST", cookie: c, body: form({ monthlyCapUsd: "30" }) });
  anthropicStatus = 401;
  const wrong = await call("/owner/guide/ask", { method: "POST", cookie: c, body: form({ question: "What is love?" }) });
  assert.match(events(wrong.body).at(-1).message, /Anthropic key was not accepted/);
  anthropicStatus = 200;
});

test("the guide page loads its script from the site (allowed by the site's security rules) and visitors see nothing new", async () => {
  const c = await signIn();
  const page = await call("/owner/guide", { cookie: c });
  assert.match(page.body, /<script src="\/guide\.js" defer><\/script>/);
  assert.doesNotMatch(page.body, /<script>(?!<)/);
  const js = await call("/guide.js");
  assert.equal(js.status, 200);
  const home = await call("/");
  assert.doesNotMatch(home.body, /guide\.js|\/owner\/guide/);
});

test("search by meaning updates itself when the library changes, and can be turned off", async () => {
  const { syncMeaning, readAutoStatus } = await import("../lib/ai/autosync.js");
  const { getStore } = await import("../lib/store.js");
  const { unlinkSync } = await import("node:fs");
  const s = await getStore();
  for (const f of ["ai/library/vectors.json", "ai/library/vectors.bin"]) { try { unlinkSync(store(f)); } catch {} }
  const before = calls.voyage;
  const r = await syncMeaning({ reason: "test" });
  assert.ok(r.made > 0, "new passages read by themselves");
  assert.ok(calls.voyage > before);
  const manifest = JSON.parse(readFileSync(store("ai/library/manifest.json"), "utf8"));
  const { currentLibrary } = await import("../lib/ai/vault.js");
  assert.equal(manifest.version, currentLibrary().library.version, "the library's saved copy follows the site by itself");
  assert.ok(existsSync(store(manifest.backup)), "with its dated backup");
  const status = await readAutoStatus(s);
  assert.equal(status.ok, true);
  assert.equal(status.made, r.made);
  const again = await syncMeaning({ reason: "test" });
  assert.equal(again.skipped, "up to date", "nothing is paid for twice");
  process.env.AUTO_MEANING = "off";
  for (const f of ["ai/library/vectors.json", "ai/library/vectors.bin"]) { try { unlinkSync(store(f)); } catch {} }
  assert.equal((await syncMeaning()).skipped, "off");
  delete process.env.AUTO_MEANING;
  await syncMeaning();
  const c = await signIn();
  assert.match((await call("/owner/ai", { cookie: c })).body, /Automatic updates: on/);
});
