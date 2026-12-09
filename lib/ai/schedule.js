// The research schedule (Spiritual AI, Stage 5): the research team works by itself, even while Samadhi is offline.
//   Daily    the most-asked open knowledge gaps (default 2 a day); when there are none, the next priority topic.
//   Weekly   one priority topic from Samadhi's list (in his order, round and round): what is still missing from the library.
//   Monthly  a library audit, counted from the real records (no AI, no cost), and one research task on the
//            priority topic the library holds least about.
// Every proposal still waits for Samadhi's yes. Every task checks the spending limits first; at a limit the run stops.
// Runs come from two places, so nothing is missed:
//   1. Replit's scheduled job (scripts/research-job.mjs), every day at the chosen hour, even when no one visits.
//   2. A catch-up check whenever the site wakes, if a run is due and was missed.
// Records (App Storage):
//   ai/schedule/state.json           what ran last (day, week, month) and the run lease
//   ai/schedule/runs.json            the last 200 runs: what was started, skipped or failed, and what it cost
//   ai/schedule/reports/<YYYY-MM>.json  the monthly audits
// Settings (with the other AI settings): schedulePaused, scheduleDailyTasks, scheduleHour, scheduleTopics.
import { reviewReadings } from "./reading-insight.js";
import { withStoreTransaction, recordVersion } from "../metadata.js";
import { readSettings, readMonth, canSpend, today } from "./usage.js";
import { readTasks, readProposals, readApproved, startTask, runTask } from "./research.js";
import { readGaps } from "./guide.js";
import { currentLibrary } from "./vault.js";
import { hybridSearch } from "./meaning.js";
import { searchIndex } from "./search.js";

const SETTINGS = "ai/settings.json", STATE = "ai/schedule/state.json", RUNS = "ai/schedule/runs.json";
const REPORT = (month) => `ai/schedule/reports/${month}.json`;
const LEASE_MS = 30 * 60_000;
const MAX_GAP_TRIES = 2;

export const DEFAULT_TOPICS = [
  "Star wisdom and contact teachings (Pleiadian, Arcturian, Sirian, Lyran, Andromedan)",
  "Ascended Masters and the I AM teachings",
  "Ancient wisdom and sacred texts",
  "Vedanta and Hindu teachings",
  "Buddhism",
  "Taoism",
  "Christian mysticism",
  "Sufism",
  "Kabbalah",
  "Hermetic teachings",
  "Consciousness and the soul",
  "Meditation and spiritual practices",
  "Karma, dharma and reincarnation",
  "Energy, vibration and frequency",
  "Sacred geometry",
  "Healthy living and the energy of food",
  "New technology and consciousness",
];
export const SCHEDULE_DEFAULTS = { schedulePaused: false, scheduleDailyTasks: 2, scheduleHour: 3, scheduleTopics: DEFAULT_TOPICS };

async function readJson(store, key, fallback) {
  const b = await store.getBytes(key);
  if (!b) return fallback;
  try { return JSON.parse(b.toString("utf8")); } catch { return fallback; }
}
const writeJson = (store, key, value) => store.putBytes(key, Buffer.from(JSON.stringify(value, null, 1)));

// ---------- Eastern Time calendar ----------
function eastern(d) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23", weekday: "short" }).formatToParts(d).map((p) => [p.type, p.value]));
  const day = `${parts.year}-${parts.month}-${parts.day}`;
  return { day, month: day.slice(0, 7), hour: Number(parts.hour), weekday: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday) };
}
// The Sunday that starts the Eastern week of this day, as its date: one weekly run per week.
function weekOf(day, weekday) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - weekday);
  return d.toISOString().slice(0, 10);
}

export async function readSchedule(store) {
  const s = await readSettings(store);
  const topics = Array.isArray(s.scheduleTopics) && s.scheduleTopics.length ? s.scheduleTopics : DEFAULT_TOPICS;
  return { ...SCHEDULE_DEFAULTS, ...s, scheduleTopics: topics };
}

export async function saveSchedule(store, changes) {
  const clean = {};
  if (changes.schedulePaused !== undefined) clean.schedulePaused = changes.schedulePaused === true || changes.schedulePaused === "1" || changes.schedulePaused === "on";
  if (changes.scheduleDailyTasks !== undefined) {
    const n = Number(changes.scheduleDailyTasks);
    if (!Number.isInteger(n) || n < 0 || n > 5) throw new Error("Daily research tasks must be a whole number from 0 to 5.");
    clean.scheduleDailyTasks = n;
  }
  if (changes.scheduleHour !== undefined) {
    const h = Number(changes.scheduleHour);
    if (!Number.isInteger(h) || h < 0 || h > 23) throw new Error("The hour must be a whole number from 0 to 23 (Eastern Time).");
    clean.scheduleHour = h;
  }
  if (changes.scheduleTopics !== undefined) {
    const list = String(changes.scheduleTopics).split(/\r?\n/).map((t) => t.replace(/\s+/g, " ").trim().slice(0, 160)).filter(Boolean);
    if (!list.length) throw new Error("Please keep at least one research topic.");
    if (list.length > 40) throw new Error("Please keep the list to 40 topics or fewer.");
    clean.scheduleTopics = list;
  }
  return withStoreTransaction(store, async () => {
    const current = await readSettings(store);
    if (changes.revision && changes.revision !== recordVersion(current)) throw new Error("These settings changed in another session. Reload before saving.");
    const next = { ...current, ...clean };
    await store.putBytes(SETTINGS, Buffer.from(JSON.stringify(next, null, 1)));
    return { ...SCHEDULE_DEFAULTS, ...next };
  });
}

export const readState = (store) => readJson(store, STATE, {});
export const readRuns = (store) => readJson(store, RUNS, []);
export const readReport = (store, month) => readJson(store, REPORT(month), null);

// What is due at this moment (nothing runs before the chosen hour, Eastern Time).
export function dueNow(state, schedule, now = new Date()) {
  const t = eastern(now);
  const afterHour = t.hour >= schedule.scheduleHour;
  return {
    t,
    daily: afterHour && state.lastDaily !== t.day,
    weekly: afterHour && ((t.weekday === 0 && state.lastWeekly !== weekOf(t.day, t.weekday))
      || (Boolean(state.lastWeekly) && (Date.parse(t.day) - Date.parse(state.lastWeekly)) / 864e5 >= 8)), // Sunday, or a missed Sunday
    monthly: afterHour && state.lastMonthly !== t.month, // the first run of each month (and the very first run)
  };
}

// When the next runs are due, for the owner page (Eastern Time, in words).
export function nextRuns(state, schedule, now = new Date()) {
  const t = eastern(now);
  const at = `${schedule.scheduleHour % 12 || 12} ${schedule.scheduleHour < 12 ? "AM" : "PM"} ET`;
  const daily = state.lastDaily === t.day || t.hour >= schedule.scheduleHour ? `tomorrow at ${at}` : `today at ${at}`;
  const daysToSunday = (7 - t.weekday) % 7 || (state.lastWeekly === weekOf(t.day, t.weekday) ? 7 : 0);
  const weekly = daysToSunday === 0 ? `today at ${at}` : `Sunday at ${at}`;
  const monthly = `the 1st at ${at}`;
  return { daily, weekly, monthly };
}

// ---------- Choosing the work ----------
function pickGaps(gaps, tasks, n) {
  const tries = new Map();
  for (const t of tasks) if (t.gapId) tries.set(t.gapId, (tries.get(t.gapId) || 0) + 1);
  return gaps.filter((g) => (!g.status || g.status === "open") && (tries.get(g.id) || 0) < MAX_GAP_TRIES)
    .sort((a, b) => (b.count || 1) - (a.count || 1) || (b.coverage === "none") - (a.coverage === "none") || String(b.last).localeCompare(String(a.last)))
    .slice(0, n);
}

const topicQuestion = (topic) => `${topic}: what important teaching, sacred text, teacher or practice from this area is still missing from the SAMADHI LOVE library? Bring one teaching the library does not hold yet, with its sources.`;

// How much the library holds on each topic: the number of teachings among its best word matches.
function coverage(topics) {
  const { library, index } = currentLibrary();
  return topics.map((topic) => {
    const hits = searchIndex(index, topic.replace(/\([^)]*\)/g, " "), { limit: 40, perTeaching: 1 });
    return { topic, teachings: hits.filter((h) => h.score > 4).length, of: library.stats.teachings };
  });
}

// ---------- The monthly audit (counted, no AI) ----------
export async function buildAudit(store, schedule, now = new Date()) {
  const t = eastern(now);
  const [tasks, proposals, approved, gaps, month] = await Promise.all([readTasks(store), readProposals(store), readApproved(store), readGaps(store), readMonth(store)]);
  const { library } = currentLibrary();
  const since = Date.now() - 31 * 864e5;
  const recent = (iso) => iso && Date.parse(iso) >= since;
  const cov = coverage(schedule.scheduleTopics).sort((a, b) => a.teachings - b.teachings);
  const waitingLong = proposals.filter((p) => p.status === "waiting" && Date.parse(p.created) < Date.now() - 14 * 864e5);
  const failed = tasks.filter((x) => x.status === "failed" && recent(x.created));
  const openGaps = gaps.filter((g) => !g.status || g.status === "open");
  const weak = [];
  if (openGaps.length) weak.push(`${openGaps.length} questions the guide could not fully answer are still open; the most asked: "${openGaps.sort((a, b) => (b.count || 1) - (a.count || 1))[0].question}".`);
  if (waitingLong.length) weak.push(`${waitingLong.length} proposals have waited more than two weeks for a decision.`);
  if (failed.length) weak.push(`${failed.length} research tasks failed this month (see the reasons on the research page).`);
  const checkProblems = proposals.filter((p) => recent(p.created) && p.check && !p.check.ok).length;
  if (checkProblems) weak.push(`${checkProblems} proposals this month had a source that did not open or a quotation not found word for word.`);
  return {
    month: t.month, made: new Date().toISOString(),
    library: { teachings: library.stats.teachings, passages: library.stats.passages, withSources: library.stats.withSources, approvedKnowledge: approved.filter((a) => a.status === "approved").length },
    thisMonth: {
      researchTasks: tasks.filter((x) => recent(x.created)).length, failedTasks: failed.length,
      proposals: proposals.filter((p) => recent(p.created)).length,
      approved: proposals.filter((p) => p.status === "approved" && recent(p.decided || p.created)).length,
      rejected: proposals.filter((p) => p.status === "rejected" && recent(p.decided || p.created)).length,
      newGaps: gaps.filter((g) => recent(g.first)).length, closedGaps: gaps.filter((g) => g.status && g.status !== "open" && recent(g.updated)).length,
      spentUsd: month.totalUsd || 0,
    },
    openGaps: openGaps.length, waitingProposals: proposals.filter((p) => p.status === "waiting").length,
    weakSpots: weak,
    leastCovered: cov.slice(0, 5),
    recommended: [...cov.slice(0, 3).map((c) => c.topic), ...openGaps.slice(0, 2).map((g) => g.question)],
  };
}

// ---------- One run ----------
let busy = null;
const defaultSearch = (store) => async (q) => { const { library, index } = currentLibrary(); return (await hybridSearch(store, library, index, q, { limit: 6 })).results; };

// Runs whatever is due (or a chosen kind with force). Waits for each research task to finish. Never throws.
export function runDue(store, { reason = "check", now = new Date(), force = null, search, fetchFn } = {}) {
  if (busy) return busy;
  busy = (async () => {
    const run = { at: new Date().toISOString(), reason, did: [], started: [], skipped: [], errors: [], usd: 0 };
    try {
      if (!store) return { ...run, skipped: ["no storage"] };
      const schedule = await readSchedule(store);
      const state = await readState(store);
      if (state.lease && Date.parse(state.lease) > Date.now() && !force) return { ...run, skipped: ["another run is working"] };
      if (schedule.schedulePaused && !force) return await finish(store, run, ["paused by Samadhi"]);
      const due = force ? { t: eastern(now), daily: force === "daily", weekly: force === "weekly", monthly: force === "monthly" } : dueNow(state, schedule, now);
      if (!due.daily && !due.weekly && !due.monthly) return { ...run, skipped: ["nothing due"] };
      await writeJson(store, STATE, { ...state, lease: new Date(Date.now() + LEASE_MS).toISOString() });

      const jobs = [];
      if (due.monthly) {
        const audit = await buildAudit(store, schedule, now);
        await writeJson(store, REPORT(audit.month), audit);
        run.did.push(`monthly audit for ${audit.month}`);
        if (audit.leastCovered[0]) jobs.push({ kind: "topic", question: topicQuestion(audit.leastCovered[0].topic), why: "monthly: least-covered topic" });
      }
      if (due.weekly) {
        const i = (state.topicIndex || 0) % schedule.scheduleTopics.length;
        jobs.push({ kind: "topic", question: topicQuestion(schedule.scheduleTopics[i]), why: `weekly topic: ${schedule.scheduleTopics[i]}` });
        state.topicIndex = i + 1;
      }
      if (due.daily && schedule.scheduleDailyTasks > 0) {
        const gaps = pickGaps(await readGaps(store), await readTasks(store), schedule.scheduleDailyTasks);
        for (const g of gaps) jobs.push({ kind: "gap", question: g.question, gapId: g.id, why: `daily: knowledge gap asked ${g.count || 1}×` });
        if (!gaps.length) {
          const i = (state.topicIndex || 0) % schedule.scheduleTopics.length;
          jobs.push({ kind: "topic", question: topicQuestion(schedule.scheduleTopics[i]), why: `daily (no open gaps): ${schedule.scheduleTopics[i]}` });
          state.topicIndex = i + 1;
        }
      }

      for (const job of jobs) {
        const room = await canSpend(store, "research");
        if (!room.ok) { run.skipped.push(`${job.why}: ${room.reason}`); continue; }
        let task;
        try { task = await startTask(store, { kind: job.kind, question: job.question, gapId: job.gapId || "", note: `Started by the research schedule (${job.why}).` }); }
        catch (err) { run.skipped.push(`${job.why}: ${err.message}`); continue; }
        const record = await runTask(store, task, { search: search || defaultSearch(store), fetchFn });
        const done = (await readTasks(store)).find((x) => x.id === task.id);
        if (record) { run.started.push({ task: task.id, proposal: record.id, title: record.title, why: job.why, usd: record.usd }); run.usd += record.usd || 0; }
        else run.errors.push(`${job.why}: ${done?.error || "the task failed"}`);
      }
      // Samadhi (Dec 9, 2026): on Sundays the AI also reviews the reading rooms' anonymous counts.
      if (due.weekly) {
        try { const rr = await reviewReadings(store); if (rr.ok) { run.did.push("reading rooms review"); run.usd += rr.usd || 0; } else run.skipped.push(`reading rooms review: ${rr.skipped}`); }
        catch (err) { run.errors.push(`reading rooms review: ${err.message}`); }
      }
      if (due.daily) { state.lastDaily = due.t.day; run.did.push("daily research"); }
      if (due.weekly) { state.lastWeekly = weekOf(due.t.day, due.t.weekday); run.did.push("weekly topic"); }
      if (due.monthly) state.lastMonthly = due.t.month;
      state.lease = null;
      state.lastRun = run.at;
      state.lastOk = run.errors.length ? state.lastOk : run.at;
      await writeJson(store, STATE, state);
      return await finish(store, run);
    } catch (err) {
      run.errors.push(err.message);
      try { const s = await readState(store); s.lease = null; await writeJson(store, STATE, s); } catch {}
      try { await finish(store, run); } catch {}
      console.error("Research schedule failed:", err.message);
      return run;
    }
  })().finally(() => { busy = null; });
  return busy;
}

async function finish(store, run, skipped = []) {
  run.skipped.push(...skipped);
  run.usd = +run.usd.toFixed(4);
  const runs = await readRuns(store);
  runs.unshift(run);
  await writeJson(store, RUNS, runs.slice(0, 200));
  return run;
}

// The catch-up check when the site wakes: at most once every 10 minutes, quietly in the background.
let lastCatchUp = 0;
export function catchUpSoon(getStore, { delayMs = 20_000 } = {}) {
  if (process.env.NODE_TEST_CONTEXT || String(process.env.AUTO_RESEARCH || "on").toLowerCase() === "off") return;
  const now = Date.now();
  if (now - lastCatchUp < 10 * 60_000) return;
  lastCatchUp = now;
  setTimeout(async () => {
    const store = await getStore();
    if (!store) return;
    const r = await runDue(store, { reason: "site woke (catch-up)" });
    if (r.started?.length || r.errors?.length) console.log(`Research schedule (catch-up): ${r.started.length} proposals, ${r.errors.length} problems.`);
  }, delayMs).unref?.();
}
