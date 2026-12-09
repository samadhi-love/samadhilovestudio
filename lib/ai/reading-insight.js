// The reading rooms' learning monitor (Samadhi, Dec 9 2026): the tarot and the birth chart keep anonymous
// counts each month (readings, AI or written-from-the-library, follow-up questions by topic, "felt this" or not).
// No names, no questions, no birth details are kept, only counts. Once a week the AI reviews the counts and
// writes improvement proposals for Samadhi; nothing changes on the site until he approves and asks for it.
import { streamAnswer, models, costOf, keys } from "./providers.js";
import { canSpend, recordSpend } from "./usage.js";

const MONTH = (d = new Date()) => d.toISOString().slice(0, 7);
const KEY = (m) => `readings/insight-${m}.json`;
const REVIEWS = "readings/reviews.json";

// Follow-up questions are sorted into a topic, then thrown away.
export const TOPICS = [
  ["love", /\b(love|partner|relationship|marriage|husband|wife|boyfriend|girlfriend|soul ?mate|twin flame|romance|dating|divorce)\b/i],
  ["work and money", /\b(work|job|career|business|money|finance|wealth|income|boss|promotion|study|studies)\b/i],
  ["family", /\b(family|mother|father|mom|dad|child|children|son|daughter|brother|sister|home)\b/i],
  ["spiritual path", /\b(spirit|spiritual|soul|god|purpose|karma|meditation|path|calling|dharma|past li(fe|ves))\b/i],
  ["health and body", /\b(health|body|ill|sick|energy|tired|heal)\b/i],
  ["timing", /\b(when|year|month|timing|future|soon|dasha|transit|next)\b/i],
  ["meaning of a card or placement", /\b(mean|meaning|what is|what does|explain|why)\b/i],
];
export const topicOf = (q) => (TOPICS.find(([, re]) => re.test(String(q))) || ["other"])[0];

async function readJson(store, key, fallback) { try { const b = await store.getBytes(key); return b ? JSON.parse(String(b)) : fallback; } catch { return fallback; } }
const writeJson = (store, key, v) => store.putBytes(key, Buffer.from(JSON.stringify(v)));

// kind: "tarot" | "chart"; event: { type: "reading"|"followup"|"felt", ai, plain, topic, felt, detail }
const queue = [];
let flushing = null;
export function recordReadingEvent(store, kind, event) {
  if (!store) return Promise.resolve();
  queue.push({ kind, ...event, month: MONTH() });
  flushing ||= (async () => {
    try {
      while (queue.length) {
        const batch = queue.splice(0, queue.length);
        const months = [...new Set(batch.map((e) => e.month))];
        for (const m of months) {
          const data = await readJson(store, KEY(m), {});
          for (const e of batch.filter((x) => x.month === m)) {
            const k = (data[e.kind] ||= { readings: 0, ai: 0, plain: 0, followups: 0, felt: { yes: 0, no: 0 }, topics: {}, detail: {} });
            if (e.type === "reading") { k.readings++; e.plain ? k.plain++ : k.ai++; }
            if (e.type === "followup") { k.followups++; k.topics[e.topic || "other"] = (k.topics[e.topic || "other"] || 0) + 1; }
            if (e.type === "felt" && (e.felt === "yes" || e.felt === "no")) k.felt[e.felt]++;
            if (e.detail) k.detail[e.detail] = (k.detail[e.detail] || 0) + 1;
          }
          await writeJson(store, KEY(m), data);
        }
      }
    } catch (err) { console.error("Reading insight not saved:", err.message); }
    finally { flushing = null; }
  })();
  return flushing;
}
export const readInsight = (store, m = MONTH()) => readJson(store, KEY(m), {});
export const readReviews = (store) => readJson(store, REVIEWS, []);

const REVIEW_SYSTEM = `You are the quality guardian of the SAMADHI LOVE reading rooms: a tarot reading room (1909 Rider-Waite-Smith deck, Golden Dawn wisdom) and a birth chart room (Western tropical and Vedic sidereal, with an AI reader). You receive only anonymous monthly counts: readings, how many were written by the AI or from the library when the AI was unavailable, follow-up questions grouped by topic, and "felt this" / "not quite" answers. No personal data exists.
Write a short review for the owner, Samadhi, in plain warm English (he is not a programmer):
1. What the numbers show (2 to 4 sentences, only what the numbers support; say so when there is too little data).
2. Up to 4 concrete improvement proposals, each with: what to change (for example a new section in the meaning library, a better follow-up suggestion, clearer wording on the page), why the numbers point to it, and how to check it worked.
Never propose collecting personal data, predicting fate, or medical, legal or financial advice. Nothing changes until Samadhi approves.`;

// The weekly review: called by the research schedule on Sundays, or by Samadhi's button.
export async function reviewReadings(store, { stream = streamAnswer, reason = "weekly" } = {}) {
  if (!store || !keys.anthropic()) return { skipped: "no AI key or storage" };
  const room = await canSpend(store, "research");
  if (!room.ok) return { skipped: room.reason };
  const now = new Date(), prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const [cur, last] = await Promise.all([readInsight(store, MONTH(now)), readInsight(store, MONTH(prev))]);
  const model = models.deep();
  let text = "";
  const r = await stream({ model, system: REVIEW_SYSTEM, maxTokens: 900, messages: [{ role: "user", content: `This month (${MONTH(now)}): ${JSON.stringify(cur)}\nLast month (${MONTH(prev)}): ${JSON.stringify(last)}` }], onText: (t) => { text += t; } });
  const usd = costOf(model, r.usage);
  try { await recordSpend(store, "research", usd, { model, task: "reading review" }); } catch { /* counted best effort */ }
  const reviews = await readReviews(store);
  reviews.unshift({ at: now.toISOString(), reason, text: text.trim(), usd: +usd.toFixed(4), status: "waiting for Samadhi" });
  await writeJson(store, REVIEWS, reviews.slice(0, 60));
  return { ok: true, usd };
}
export async function setReviewStatus(store, at, status) {
  const reviews = await readReviews(store);
  const r = reviews.find((x) => x.at === at);
  if (r && ["approved", "set aside", "waiting for Samadhi"].includes(status)) { r.status = status; r.decided = new Date().toISOString(); await writeJson(store, REVIEWS, reviews); }
}

// Samadhi's owner page: /owner/readings. Counts only; the AI's weekly proposals wait for his decision.
const esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const pct = (a, b) => (b ? Math.round((100 * a) / b) + "%" : "–");
function roomCard(title, k) {
  if (!k) return `<section class="ai-card"><h2>${title}</h2><p>No readings yet this month.</p></section>`;
  const felt = k.felt.yes + k.felt.no;
  const topics = Object.entries(k.topics).sort((a, b) => b[1] - a[1]).map(([t, n]) => `<li>${esc(t)}: ${n}</li>`).join("") || "<li>none yet</li>";
  const detail = Object.entries(k.detail || {}).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${esc(t)} ${n}`).join(" · ");
  return `<section class="ai-card"><h2>${title}</h2>
<p><b>${k.readings}</b> readings (${k.ai} by the AI, ${k.plain} written from the library when the AI was resting) · <b>${k.followups}</b> follow-up questions${detail ? ` · ${detail}` : ""}</p>
<p>"Felt this": <b>${k.felt.yes}</b> · "Not quite": <b>${k.felt.no}</b> · felt-this rate <b>${pct(k.felt.yes, felt)}</b></p>
<p>What people asked about next:</p><ul>${topics}</ul></section>`;
}
export async function readingsPage({ store, shell, message = "" }) {
  const now = new Date(), prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const [cur, last, reviews] = store ? await Promise.all([readInsight(store, MONTH(now)), readInsight(store, MONTH(prev)), readReviews(store)]) : [{}, {}, []];
  const rev = reviews.slice(0, 8).map((r) => `<article class="ai-card"><p class="fine">${esc(new Date(r.at).toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" }))} ET · ${esc(r.reason)} review · $${Number(r.usd || 0).toFixed(3)} · <b>${esc(r.status)}</b></p>
<div class="review-text">${esc(r.text).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("")}</div>
<div class="owner-buttons"><form method="post" action="/owner/readings/decide"><input type="hidden" name="at" value="${esc(r.at)}"><input type="hidden" name="status" value="approved"><button class="btn btn-gold" type="submit">I approve these ideas</button></form>
<form method="post" action="/owner/readings/decide"><input type="hidden" name="at" value="${esc(r.at)}"><input type="hidden" name="status" value="set aside"><button class="btn btn-ghost" type="submit">Set aside</button></form></div>
<p class="fine">Approving only records your decision. Ask Claude to make the approved changes; nothing on the site changes by itself.</p></article>`).join("") || "<p>No reviews yet. The first one runs on Sunday with the research schedule, or press the button below.</p>";
  return shell("Reading rooms", `<h1>Reading rooms: how they are growing</h1>${message ? `<p class="owner-note" role="status">${esc(message)}</p>` : ""}
<p>Anonymous counts from the Tarot room and the Birth Chart room. No names, questions or birth details are ever kept.</p>
<h2>This month (${MONTH(now)})</h2>${roomCard("Tarot", cur.tarot)}${roomCard("Birth Chart", cur.chart)}
<details><summary>Last month (${MONTH(prev)})</summary>${roomCard("Tarot", last.tarot)}${roomCard("Birth Chart", last.chart)}</details>
<h2>The AI's improvement reviews</h2><p>Every Sunday the AI studies these counts and suggests improvements. Each review waits for your decision.</p>
<form method="post" action="/owner/readings/review"><button class="btn btn-gold" type="submit">Run a review now</button></form>
${rev}
<p><a href="/owner">Back to the owner page</a></p>`);
}
