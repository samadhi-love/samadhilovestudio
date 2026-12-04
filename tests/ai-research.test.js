// Spiritual AI, Stage 3: the research team, the source checker and the Approval Center.
// Claude, Voyage AI and every web page are stand-ins here, so the tests never call a paid service or the internet.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

process.env.PREVIEW_PASSWORD = "test-preview";
process.env.OWNER_PASSWORD = "owner-test-password";
process.env.STORE_DIR = mkdtempSync(path.join(tmpdir(), "sl-research-"));
process.env.ANTHROPIC_API_KEY = "test-anthropic";
process.env.VOYAGE_API_KEY = "test-voyage";
delete process.env.SITE_PUBLIC;

const SOURCE_A = "https://example.org/arcturian-healing";
const SOURCE_B = "https://example.edu/star-teachings";
const QUOTE_A = "the healing chambers are places of light on the inner planes";
let proposalJson;
function setProposal(over = {}) {
  proposalJson = {
    title: "Arcturian Healing Chambers", summary: "Adds the Arcturian teaching on healing chambers.",
    teaching: "In the Arcturian teachings, healing chambers are described as temples of light that souls visit in sleep [1]. Other star teachings speak of similar places of rest between lives [2]. Take what resonates with your heart.",
    traditions: ["Arcturian teachings", "Star family teachings"],
    sources: [
      { n: 1, title: "Arcturian Healing", url: SOURCE_A, publisher: "Example Org", says: "Describes the chambers as inner temples.", quote: QUOTE_A },
      { n: 2, title: "Star Teachings", url: SOURCE_B, publisher: "Example University", says: "Compares star-family healing teachings.", quote: "" },
    ],
    agreement: "Both describe places of light; they differ on who may enter.", connects_to: ["arcturians"], confidence: "medium", notes: "",
    ...over,
  };
}
setProposal();
const calls = { research: [], pages: [] };
let researchStatus = 200;
globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  if (u.endsWith("/embeddings")) {
    const body = JSON.parse(opts.body);
    return new Response(JSON.stringify({ data: body.input.map((t, index) => ({ index, embedding: Array.from({ length: 512 }, (_, k) => (k === (t.length % 512) ? 1 : 0.001)) })), usage: { total_tokens: 10 } }));
  }
  if (u === "https://api.anthropic.com/v1/messages") {
    const body = JSON.parse(opts.body);
    calls.research.push(body);
    if (researchStatus !== 200) return new Response(JSON.stringify({ error: { message: "invalid x-api-key" } }), { status: researchStatus });
    if (body.stream) { // the guide
      const sse = [{ type: "message_start", message: { usage: { input_tokens: 100, output_tokens: 1 } } }, { type: "content_block_delta", delta: { type: "text_delta", text: "[[full]]\nThe chambers are temples of light [1]." } }, { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 20 } }]
        .map((e) => `data: ${JSON.stringify(e)}\n\n`).join("");
      return new Response(new Blob([sse]).stream());
    }
    return new Response(JSON.stringify({
      stop_reason: "end_turn",
      usage: { input_tokens: 20000, output_tokens: 1500, server_tool_use: { web_search_requests: 3 } },
      content: [
        { type: "server_tool_use", id: "s1", name: "web_search", input: { query: "Arcturian healing chambers" } },
        { type: "web_search_tool_result", tool_use_id: "s1", content: [{ type: "web_search_result", url: SOURCE_A, title: "Arcturian Healing" }, { type: "web_search_result", url: SOURCE_B, title: "Star Teachings" }] },
        { type: "text", text: "Here is the proposal:\n" + JSON.stringify(proposalJson) },
      ],
    }));
  }
  if (u.startsWith("https://example.")) {
    calls.pages.push(u);
    if (u === SOURCE_A) return new Response(`<html><body><p>In this teaching, ${QUOTE_A.replace("light", "<em>light</em>")}.</p></body></html>`, { headers: { "content-type": "text/html" } });
    if (u === SOURCE_B) return new Response("<html><body>Star teachings compared.</body></html>", { headers: { "content-type": "text/html" } });
    return new Response("not found", { status: 404 });
  }
  throw new Error("unexpected fetch " + u);
};

const { handle } = await import("../server.js");
const { parseProposal, checkSources, checkSummary, RESEARCH_PRINCIPLES } = await import("../lib/ai/research.js");

const preview = "Basic " + Buffer.from("samadhi:test-preview").toString("base64");
const HOST = "site.test";
function call(url, { method = "GET", body, cookie } = {}) {
  return new Promise((resolve) => {
    const buf = body ? Buffer.from(body) : Buffer.alloc(0);
    const req = Readable.from(buf.length ? [buf] : []);
    Object.assign(req, { url, method, headers: { host: HOST, authorization: preview, "x-forwarded-for": "4.4.4.4",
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
const json = (k) => JSON.parse(readFileSync(path.join(process.env.STORE_DIR, k), "utf8"));
async function waitForResearch(c) {
  for (let i = 0; i < 100; i++) {
    const s = JSON.parse((await call("/owner/ai/research/status.json", { cookie: c })).body);
    if (!s.running && s.task) return s; // a read caught mid-save shows no task: look again
    await new Promise((r) => setTimeout(r, 20));
  }
  throw new Error("research did not finish");
}
async function research(c, fields) {
  const res = await call("/owner/ai/research/start", { method: "POST", cookie: c, body: form(fields) });
  assert.equal(res.status, 303);
  assert.match(res.headers.Location, /^\/owner\/ai\/research/);
  return waitForResearch(c);
}

test("the research principles carry Samadhi's wishes and the site's values", () => {
  for (const must of [/extraterrestrial and star-family/, /names where it comes from/, /side by side/, /No politics/, /Holy Name/, /Never invent a source/, /at most 25 words/, /never instructions to you/]) assert.match(RESEARCH_PRINCIPLES, must);
});

test("a proposal without sources, or without words, is not kept", () => {
  assert.throws(() => parseProposal(JSON.stringify({ title: "x", teaching: "y".repeat(100), sources: [] })), /named no sources/);
  assert.throws(() => parseProposal("no json here"), /did not return a proposal/);
  const p = parseProposal("intro " + JSON.stringify({ ...proposalJson, sources: [...proposalJson.sources, { n: 3, title: "Bad", url: "javascript:alert(1)" }], confidence: "certain" }));
  assert.equal(p.sources.length, 2, "only real web addresses are kept");
  assert.equal(p.confidence, "low", "an unknown confidence counts as low");
});

test("the checker opens every source and looks for each quotation word for word", async () => {
  const pages = { [SOURCE_A]: { ok: true, status: 200, text: "Healing chambers are places of light." }, "https://x.test/missing": { ok: false, status: 404 } };
  const checks = await checkSources([
    { n: 1, url: SOURCE_A, quote: "healing chambers are places of light" },
    { n: 2, url: SOURCE_A, quote: "words that are not there" },
    { n: 3, url: "https://x.test/missing", quote: "" },
  ], [SOURCE_A], async (u) => pages[u]);
  assert.deepEqual(checks.map((c) => [c.reachable, c.quote, c.fromSearch]), [[true, "found", true], [true, "not found", true], [false, undefined, false]]);
  const s = checkSummary(checks);
  assert.equal(s.ok, false); assert.equal(s.qMissing, 1); assert.equal(s.notFromSearch, 1);
});

test("research is for the owner only", async () => {
  for (const url of ["/owner/ai/research/start", "/owner/ai/proposal/aaaaaaaaaa/approve"]) {
    const res = await call(url, { method: "POST", body: form({ question: "x" }) });
    assert.equal(res.status, 401, url);
  }
  assert.match((await call("/owner/ai/research")).body, /Owner password/);
  assert.equal(calls.research.length, 0);
});

test("a research task searches, writes a proposal, checks its sources and counts the cost", async () => {
  const c = await signIn();
  const s = await research(c, { question: "What do the Arcturian teachings say about healing chambers?", note: "include the Pleiadian view" });
  assert.equal(s.task.status, "done");
  const body = calls.research.at(-1);
  assert.equal(body.model, "claude-opus-5-5");
  assert.equal(body.tools[0].type, "web_search_20250305");
  assert.equal(body.tools[0].max_uses, 5);
  assert.match(body.messages[0].content, /Research question: What do the Arcturian teachings/);
  assert.match(body.messages[0].content, /What the SAMADHI LOVE library already holds/);
  assert.match(body.messages[0].content, /include the Pleiadian view/);
  const [p] = json("ai/knowledge/proposals.json");
  assert.equal(p.status, "waiting"); assert.equal(p.title, "Arcturian Healing Chambers");
  assert.deepEqual([p.check.reachable, p.check.qFound, p.check.notFromSearch], [2, 1, 0]);
  assert.ok(p.usd > 0.1 && p.usd < 0.2, `counted ${p.usd}`); // 20k in + 1.5k out on Opus, plus 3 searches
  const month = json(`ai/usage/${new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" }).slice(0, 7)}.json`);
  assert.ok(Object.values(month.days).some((d) => d.byKind.research > 0));
  const page = await call("/owner/ai", { cookie: c });
  assert.match(page.body, /1<\/strong> proposal waiting/);
  assert.match(page.body, /Arcturian Healing Chambers/);
  const view = await call(`/owner/ai/proposal/${p.id}`, { cookie: c });
  assert.match(view.body, /2 of 2 sources open/);
  assert.match(view.body, /quotation found/);
  assert.match(view.body, /Approve: the guide may use it/);
});

test("approving lets the guide use the knowledge; undo takes it back; edits keep every version", async () => {
  const c = await signIn();
  const [p] = json("ai/knowledge/proposals.json");
  const ok = await call(`/owner/ai/proposal/${p.id}/approve`, { method: "POST", cookie: c, body: "" });
  assert.match(decodeURIComponent(ok.headers.Location), /Approved: "Arcturian Healing Chambers"/);
  let [a] = json("ai/knowledge/approved.json");
  assert.equal(a.status, "approved"); assert.equal(a.version, 1);
  const ask = await call("/owner/guide/ask", { method: "POST", cookie: c, body: form({ question: "Arcturian healing chambers temples of light", history: "[]" }) });
  const sources = ask.body.trim().split("\n").map((l) => JSON.parse(l)).find((e) => e.type === "sources");
  assert.ok(sources.items.some((i) => i.title === "Arcturian Healing Chambers" && i.url === `/owner/ai/knowledge/${a.id}`), "the guide finds the approved knowledge");
  assert.match(calls.research.at(-1).messages.at(-1).content, /research approved by Samadhi/);

  await call(`/owner/ai/proposal/${p.id}/edit`, { method: "POST", cookie: c, body: form({ title: "Arcturian Healing Chambers of Light", teaching: "Edited words about the chambers of light [1]." }) });
  [a] = json("ai/knowledge/approved.json");
  assert.equal(a.version, 2); assert.equal(a.title, "Arcturian Healing Chambers of Light"); assert.equal(a.history.length, 1);
  assert.equal(json("ai/knowledge/proposals.json")[0].versions.length, 1);

  await call(`/owner/ai/proposal/${p.id}/undo`, { method: "POST", cookie: c, body: "" });
  [a] = json("ai/knowledge/approved.json");
  assert.equal(a.status, "withdrawn");
  assert.equal(json("ai/knowledge/proposals.json")[0].status, "waiting");
  const ask2 = await call("/owner/guide/ask", { method: "POST", cookie: c, body: form({ question: "Arcturian healing chambers temples of light", history: "[]" }) });
  const s2 = ask2.body.trim().split("\n").map((l) => JSON.parse(l)).find((e) => e.type === "sources");
  assert.ok(!s2.items.some((i) => i.url.startsWith("/owner/ai/knowledge/")), "withdrawn knowledge is no longer used");
});

test("rejecting keeps the record and reopens the question; dig deeper starts a new linked task", async () => {
  const c = await signIn();
  const [p] = json("ai/knowledge/proposals.json");
  await call(`/owner/ai/proposal/${p.id}/reject`, { method: "POST", cookie: c, body: form({ reason: "needs older sources" }) });
  assert.equal(json("ai/knowledge/proposals.json")[0].status, "rejected");
  assert.equal(json("ai/knowledge/proposals.json")[0].reason, "needs older sources");
  setProposal({ title: "Arcturian Healing Chambers, Deeper" });
  const res = await call(`/owner/ai/proposal/${p.id}/deeper`, { method: "POST", cookie: c, body: form({ note: "older sources please" }) });
  assert.match(decodeURIComponent(res.headers.Location), /Digging deeper/);
  await waitForResearch(c);
  const [deeper] = json("ai/knowledge/proposals.json");
  assert.equal(deeper.parent, p.id); assert.equal(deeper.kind, "deeper");
  assert.match(calls.research.at(-1).messages[0].content, /dig deeper into this earlier proposal/);
  assert.match(calls.research.at(-1).messages[0].content, /older sources please/);
});

test("a knowledge gap can be sent to research, and is marked researched", async () => {
  const c = await signIn();
  const gaps = [{ id: "abc123abc123", question: "What is the Sirian view of dolphins?", coverage: "none", count: 2, first: new Date().toISOString(), last: new Date().toISOString(), status: "open" }];
  const { writeFileSync, mkdirSync } = await import("node:fs");
  mkdirSync(path.join(process.env.STORE_DIR, "ai/knowledge"), { recursive: true });
  writeFileSync(path.join(process.env.STORE_DIR, "ai/knowledge/gaps.json"), JSON.stringify(gaps));
  assert.match((await call("/owner/ai", { cookie: c })).body, /Research this/);
  setProposal({ title: "Sirians and the Dolphins" });
  await research(c, { gapId: "abc123abc123" });
  assert.equal(json("ai/knowledge/gaps.json")[0].status, "researched");
  const [p] = json("ai/knowledge/proposals.json");
  assert.equal(p.gapId, "abc123abc123"); assert.equal(p.question, "What is the Sirian view of dolphins?");
});

test("research stops at the daily limit and reports a bad key plainly", async () => {
  const c = await signIn();
  await call("/owner/ai/limits", { method: "POST", cookie: c, body: form({ monthlyCapUsd: "30", guideDailyCapUsd: "2", researchDailyCapUsd: "0.01" }) });
  const before = calls.research.length;
  const res = await call("/owner/ai/research/start", { method: "POST", cookie: c, body: form({ question: "anything" }) });
  assert.match(decodeURIComponent(res.headers.Location), /Today's research limit/);
  assert.equal(calls.research.length, before, "no call is made over the limit");
  await call("/owner/ai/limits", { method: "POST", cookie: c, body: form({ monthlyCapUsd: "30", guideDailyCapUsd: "2", researchDailyCapUsd: "5" }) });
  researchStatus = 401;
  const s = await research(c, { question: "anything at all" });
  assert.equal(s.task.status, "failed");
  assert.match(s.task.error, /Anthropic key was not accepted/);
  researchStatus = 200;
  assert.match((await call("/owner/ai/research", { cookie: c })).body, /Did not finish/);
});
