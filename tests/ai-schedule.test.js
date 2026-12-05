// Spiritual AI, Stage 5: the research schedule. Claude, Voyage AI and every web page are stand-ins:
// no paid service and no internet. Time is passed in, so "3 AM on a Sunday" can be tested on any day.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

process.env.PREVIEW_PASSWORD = "test-preview";
process.env.OWNER_PASSWORD = "owner-test-password";
process.env.STORE_DIR = mkdtempSync(path.join(tmpdir(), "sl-schedule-"));
process.env.ANTHROPIC_API_KEY = "test-anthropic";
process.env.VOYAGE_API_KEY = "test-voyage";
delete process.env.SITE_PUBLIC;

const SOURCE = "https://example.org/teaching";
let researchFails = false;
const asked = [];
globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  if (u.endsWith("/embeddings")) {
    const body = JSON.parse(opts.body);
    return new Response(JSON.stringify({ data: body.input.map((t, index) => ({ index, embedding: Array.from({ length: 512 }, (_, k) => (k === t.length % 512 ? 1 : 0.001)) })), usage: { total_tokens: 10 } }));
  }
  if (u === "https://api.anthropic.com/v1/messages") {
    const body = JSON.parse(opts.body);
    const q = /Research question: (.*)/.exec(body.messages.at(-1).content)?.[1] || "";
    asked.push(q);
    if (researchFails) return new Response(JSON.stringify({ error: { message: "overloaded" } }), { status: 529 });
    const proposal = { title: `On: ${q.slice(0, 40)}`, summary: "s", teaching: "In this tradition the teaching is shared as a gentle path of light, remembered by its teachers and kept in its texts [1]. Take what resonates with your heart.", traditions: ["Test tradition"],
      sources: [{ n: 1, title: "Teaching", url: SOURCE, publisher: "Example", says: "says", quote: "" }], agreement: "", connects_to: [], confidence: "medium", notes: "" };
    return new Response(JSON.stringify({ stop_reason: "end_turn", usage: { input_tokens: 2000, output_tokens: 300, server_tool_use: { web_search_requests: 1 } },
      content: [{ type: "web_search_tool_result", tool_use_id: "s1", content: [{ type: "web_search_result", url: SOURCE, title: "Teaching" }] }, { type: "text", text: JSON.stringify(proposal) }] }));
  }
  if (u.startsWith("https://example.")) return new Response("<html><body>A teaching.</body></html>", { headers: { "content-type": "text/html" } });
  throw new Error("unexpected fetch " + u);
};

const { handle } = await import("../server.js");
const { getStore } = await import("../lib/store.js");
const { runDue, dueNow, readState, readRuns, readReport, saveSchedule, readSchedule, DEFAULT_TOPICS } = await import("../lib/ai/schedule.js");
const store = await getStore();
const file = (k) => path.join(process.env.STORE_DIR, k);
const put = (k, v) => { mkdirSync(path.dirname(file(k)), { recursive: true }); writeFileSync(file(k), JSON.stringify(v)); };
const fetchFn = async () => ({ ok: true, status: 200, text: "A teaching." });

// Eastern Time moments (December: UTC-5).
const at = (iso) => new Date(iso);
const SAT_2AM = at("2026-12-05T07:00:00Z"), SAT_4AM = at("2026-12-05T09:00:00Z"), SUN_4AM = at("2026-12-06T09:00:00Z"), JAN1_4AM = at("2027-01-01T09:00:00Z");

const preview = "Basic " + Buffer.from("samadhi:test-preview").toString("base64");
const HOST = "site.test";
function call(url, { method = "GET", body, cookie } = {}) {
  return new Promise((resolve) => {
    const buf = body ? Buffer.from(body) : Buffer.alloc(0);
    const req = Readable.from(buf.length ? [buf] : []);
    Object.assign(req, { url, method, headers: { host: HOST, authorization: preview, "x-forwarded-for": "5.5.5.5",
      ...(body !== undefined ? { "content-type": "application/x-www-form-urlencoded", "content-length": String(buf.length) } : {}),
      ...(cookie ? { cookie } : {}), ...(method === "POST" ? { origin: `https://${HOST}` } : {}) } });
    const res = { headersSent: false, status: 0, headers: {}, writeHead(s, h) { this.status = s; this.headers = h; this.headersSent = true; }, write() { return true; }, end(b) { this.body = b ? Buffer.from(b).toString("utf8") : ""; resolve(this); } };
    handle(req, res);
  });
}
let cookie;
const signIn = async () => cookie || (cookie = (await call("/owner/login", { method: "POST", body: "password=owner-test-password" })).headers["Set-Cookie"].split(";")[0]);

test("nothing runs before the chosen hour; daily runs once a day; weekly on Sunday; monthly on the 1st", () => {
  const sched = { scheduleHour: 3 };
  assert.deepEqual([dueNow({}, sched, SAT_2AM).daily, dueNow({}, sched, SAT_2AM).weekly], [false, false]);
  const d = dueNow({ lastMonthly: "2026-12" }, sched, SAT_4AM);
  assert.equal(d.daily, true); assert.equal(d.weekly, false); assert.equal(d.monthly, false);
  assert.equal(dueNow({ lastDaily: "2026-12-05", lastMonthly: "2026-12" }, sched, SAT_4AM).daily, false);
  assert.equal(dueNow({ lastMonthly: "2026-12" }, sched, SUN_4AM).weekly, true);
  assert.equal(dueNow({ lastMonthly: "2026-12" }, sched, JAN1_4AM).monthly, true);
});

test("the daily run researches the most-asked open gaps, waits for each proposal, and never runs twice in a day", async () => {
  put("ai/knowledge/gaps.json", [
    { id: "g1", question: "What are Arcturian healing temples?", coverage: "none", count: 1, last: "2026-12-04T10:00:00Z", status: "open" },
    { id: "g2", question: "What is the Lyran heart song?", coverage: "partial", count: 5, last: "2026-12-03T10:00:00Z", status: "open" },
    { id: "g3", question: "Already done", coverage: "none", count: 9, last: "2026-12-03T10:00:00Z", status: "researched" },
  ]);
  put("ai/schedule/state.json", { lastMonthly: "2026-12" });
  const run = await runDue(store, { now: SAT_4AM, reason: "test", fetchFn });
  assert.deepEqual(run.errors, []);
  assert.deepEqual(run.skipped, []);
  assert.equal(run.started.length, 2);
  assert.equal(asked[0], "What is the Lyran heart song?", "the most-asked gap goes first");
  assert.equal(asked[1], "What are Arcturian healing temples?");
  const proposals = JSON.parse(readFileSync(file("ai/knowledge/proposals.json"), "utf8"));
  assert.equal(proposals.filter((p) => p.status === "waiting").length, 2, "proposals wait for Samadhi");
  const gaps = JSON.parse(readFileSync(file("ai/knowledge/gaps.json"), "utf8"));
  assert.equal(gaps.find((g) => g.id === "g2").status, "researched");
  assert.equal((await readState(store)).lastDaily, "2026-12-05");
  const again = await runDue(store, { now: SAT_4AM, reason: "test", fetchFn });
  assert.deepEqual(again.skipped, ["nothing due"]);
  assert.equal(asked.length, 2, "no second payment the same day");
  assert.equal((await readRuns(store))[0].started.length, 2);
});

test("with no open gaps the daily run takes the next priority topic; Sunday adds the weekly topic in order", async () => {
  asked.length = 0;
  put("ai/knowledge/gaps.json", []);
  const run = await runDue(store, { now: SUN_4AM, reason: "test", fetchFn });
  assert.equal(run.started.length, 2);
  assert.match(asked[0], new RegExp(`^${DEFAULT_TOPICS[0].slice(0, 20).replace(/[()]/g, ".")}`), "weekly: the first topic on the list");
  assert.match(asked[1], new RegExp(`^${DEFAULT_TOPICS[1].slice(0, 20)}`), "daily: the next one");
  assert.equal((await readState(store)).topicIndex, 2);
});

test("the monthly audit is counted from the real records, with the least-covered topics", async () => {
  asked.length = 0;
  const run = await runDue(store, { now: JAN1_4AM, reason: "test", fetchFn });
  assert.ok(run.did.includes("monthly audit for 2027-01"));
  const audit = await readReport(store, "2027-01");
  assert.ok(audit.library.teachings > 300);
  assert.ok(audit.thisMonth.researchTasks >= 4);
  assert.equal(audit.leastCovered.length, 5);
  assert.ok(audit.recommended.length >= 3);
  assert.match(asked[0], /what important teaching/, "monthly research goes to the least-covered topic");
});

test("pausing stops everything; limits are respected; failures are recorded and retried at most twice", async () => {
  asked.length = 0;
  await saveSchedule(store, { schedulePaused: "1" });
  put("ai/schedule/state.json", { lastMonthly: "2027-01", lastWeekly: "2027-01-10" }); // weekdays only below: no weekly run
  const paused = await runDue(store, { now: at("2027-01-05T09:00:00Z"), reason: "test", fetchFn });
  assert.ok(paused.skipped.includes("paused by Samadhi"));
  assert.equal(asked.length, 0);
  await saveSchedule(store, { schedulePaused: "0" });

  put("ai/knowledge/gaps.json", [{ id: "gf", question: "A question that keeps failing", coverage: "none", count: 3, last: "2027-01-04T00:00:00Z", status: "open" }]);
  researchFails = true;
  const r1 = await runDue(store, { now: at("2027-01-05T09:00:00Z"), reason: "test", fetchFn });
  assert.equal(r1.started.length, 0); assert.equal(r1.errors.length, 1);
  const r2 = await runDue(store, { now: at("2027-01-06T09:00:00Z"), reason: "test", fetchFn });
  assert.equal(r2.errors.length, 1, "tried a second time the next day");
  researchFails = false;
  const r3 = await runDue(store, { now: at("2027-01-07T09:00:00Z"), reason: "test", fetchFn });
  assert.ok(!asked.slice(2).includes("A question that keeps failing"), "not tried a third time");
  assert.ok(r3.started.length >= 1, "the topic list takes over");

  await call("/owner/ai/limits", { method: "POST", cookie: await signIn(), body: "monthlyCapUsd=30&guideDailyCapUsd=2&researchDailyCapUsd=0" });
  const capped = await runDue(store, { now: at("2027-01-08T09:00:00Z"), reason: "test", fetchFn });
  assert.equal(capped.started.length, 0);
  assert.match(capped.skipped.join(" "), /research limit \(\$0\) has been reached/);
  await call("/owner/ai/limits", { method: "POST", cookie: await signIn(), body: "monthlyCapUsd=30&guideDailyCapUsd=2&researchDailyCapUsd=1" });
});

test("the owner page shows the schedule, saves settings, pauses and resumes, and opens the monthly audit", async () => {
  const c = await signIn();
  const page = await call("/owner/ai", { cookie: c });
  assert.match(page.body, /Research schedule/);
  assert.match(page.body, /Automatic research schedule/);
  assert.match(page.body, /node samadhilovestudio\/scripts\/research-job\.mjs/);
  assert.match(page.body, /Monthly audits: .*2027-01/);
  const saved = await call("/owner/ai/schedule", { method: "POST", cookie: c, body: new URLSearchParams({ scheduleDailyTasks: "3", scheduleHour: "5", scheduleTopics: "Sufism\nKabbalah\n\n" }).toString() });
  assert.match(decodeURIComponent(saved.headers.Location), /3 tasks a day at 5 AM ET, 2 topics/);
  const s = await readSchedule(store);
  assert.deepEqual(s.scheduleTopics, ["Sufism", "Kabbalah"]);
  const bad = await call("/owner/ai/schedule", { method: "POST", cookie: c, body: "scheduleDailyTasks=9" });
  assert.equal(bad.status, 400);
  await call("/owner/ai/schedule/pause", { method: "POST", cookie: c, body: "" });
  assert.equal((await readSchedule(store)).schedulePaused, true);
  assert.match((await call("/owner/ai", { cookie: c })).body, /Resume automatic research/);
  await call("/owner/ai/schedule/resume", { method: "POST", cookie: c, body: "" });
  assert.equal((await readSchedule(store)).schedulePaused, false);
  const report = await call("/owner/ai/report/2027-01", { cookie: c });
  assert.match(report.body, /Library audit, 2027-01/);
  assert.match(report.body, /Topics the library holds least about/);
});

test("visitors cannot reach the schedule", async () => {
  for (const url of ["/owner/ai/schedule", "/owner/ai/schedule/run", "/owner/ai/schedule/pause"]) assert.equal((await call(url, { method: "POST", body: "" })).status, 401, url);
  assert.match((await call("/owner/ai/report/2027-01")).body, /Owner password/);
});

test("the Replit job script runs what is due and exits", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "sl-job-"));
  const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  mkdirSync(path.join(dir, "ai/schedule"), { recursive: true });
  writeFileSync(path.join(dir, "ai/settings.json"), JSON.stringify({ schedulePaused: true }));
  const out = execFileSync(process.execPath, [path.join(root, "scripts/research-job.mjs")], { env: { ...process.env, STORE_DIR: dir, NODE_TEST_CONTEXT: "" }, encoding: "utf8", timeout: 60_000 });
  assert.match(out, /Research job: nothing due|Research job: .*skipped/);
  const runs = JSON.parse(readFileSync(path.join(dir, "ai/schedule/runs.json"), "utf8"));
  assert.equal(runs[0].reason, "scheduled job");
  assert.ok(runs[0].skipped.includes("paused by Samadhi"));
});
