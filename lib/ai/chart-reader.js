// The birth chart room's server side (Samadhi, Dec 9 2026): place search, chart calculation, the AI reading,
// "Ask your chart" follow-ups and anonymous feedback. Birth details are used only to answer the request:
// they are never stored, logged or put in a web address. The chart is always recalculated here from the
// birth details, so the AI only ever reads the true calculated placements.
import { createHash } from "node:crypto";
import { getStore } from "../store.js";
import { readBody, parseForm, one } from "../forms.js";
import { canSpend, recordSpend } from "./usage.js";
import { streamAnswer, models, costOf, keys } from "./providers.js";
import { searchPlaces } from "../astro/places.js";
import { readInput, buildChart, chartForPrompt, plainChartReading } from "../astro/report.js";
import { CHART_LINE } from "../astro/meanings.js";
import { arabicBuilt, plainChartReadingAr, CHART_LINE_AR } from "../astro/report-ar.js";

// Samadhi (Dec 10, 2026): the Arabic room asks for readings in Arabic.
const isAr = (fields) => one(fields.lang) === "ar";
const ARABIC = `\n\nLANGUAGE: Write the whole answer in clear, warm Modern Standard Arabic (فصحى بسيطة), for a reader from Lebanon and the wider Arab world. Use the classical Arabic names of the planets, signs and aspects (for example الشمس، القمر، الطالع، الحمل، التربيع، التثليث) and say \"البيت الرابع\" for the 4th house. Never use Hebrew. Keep every rule above.`;
import { recordReadingEvent, topicOf } from "./reading-insight.js";

const PER_TEN_MINUTES = 6, PER_DAY = 24, MAX_AT_ONCE = 4, MAX_FOLLOWUPS = 3;
const asked = new Map();
let busy = 0;

const RULES = `- Use ONLY the placements, houses, aspects, nakshatras and dashas listed. Never invent a degree, house, aspect or period. If the birth time is unknown, never mention a rising sign, Midheaven or house.
- Where a placement is marked uncertain, say so gently and describe each possibility.
- Speak with "is traditionally associated with" and "one possible reading is". Never predict death, illness, accidents or disaster; never give medical, legal, financial or psychological diagnoses; free will always shapes the path.
- Name the placement behind each point you make (for example "your Moon in Cancer in the 4th house"), so the reader can find it in the chart.
- Plain, warm English; no jargon without a short explanation. No headings, no lists, no markdown.`;

const READER = `You are the astrologer of SAMADHI LOVE, a spiritual teachings website about love, unity and the soul's journey. You read birth charts with depth and care, in the tradition named in the chart: Western (tropical, Placidus or Whole Sign) or Vedic Jyotish (sidereal Lahiri, whole-sign houses, nakshatras and Vimshottari dashas, in the spirit of Parashara).
Write one flowing reading of this chart:
- Begin with the Sun, Moon and Rising sign (in Vedic: the Lagna, the Moon and its nakshatra first), then the strongest themes: the tightest aspects, any gathering of planets in a sign or house, the balance of elements, and the nodes as the soul's direction.
- In Vedic readings, end with the current dasha period and what it is traditionally associated with.
- Close with the soul lesson of the chart and one question for reflection.
${RULES}
About 650 words.`;

const ASKER = `You are the astrologer of SAMADHI LOVE answering a follow-up question about the seeker's own birth chart, in its tradition (Western or Vedic).
Answer in 120 to 220 words, pointing to the exact placements that speak to the question. If the chart cannot answer it (for example it asks for a date of an event, a diagnosis, or anything about another person's chart), say so kindly and offer what the chart does show.
${RULES}`;

function visitorKey(req) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
  return createHash("sha256").update("chart|" + ip).digest("hex").slice(0, 24);
}
export function allowChart(key, now = Date.now()) {
  const times = (asked.get(key) || []).filter((t) => now - t < 86_400_000);
  if (times.filter((t) => now - t < 600_000).length >= PER_TEN_MINUTES) return { ok: false, message: "The stars ask you to pause. Sit with your reading a few minutes, then ask again." };
  if (times.length >= PER_DAY) return { ok: false, message: "You have asked many questions today. Let the reading settle; the stars will be here tomorrow." };
  times.push(now); asked.set(key, times);
  if (asked.size > 20_000) for (const [k, v] of asked) if (!v.some((t) => now - t < 86_400_000)) asked.delete(k);
  return { ok: true };
}
export function resetChartLimits() { asked.clear(); busy = 0; }

const sameSite = (req) => { try { return new URL(req.headers.origin || req.headers.referer || "").host === String(req.headers.host || ""); } catch { return false; } };
const JSONH = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
const json = (send, res, status, body) => send(res, status, JSON.stringify(body), "application/json; charset=utf-8", JSONH);

export function handlePlaceSearch(req, res, send, url) {
  const q = String(url.searchParams.get("q") || "").slice(0, 80);
  return json(send, res, 200, { ok: true, places: searchPlaces(q, 8) });
}

async function readFields(req, limit = 16 * 1024) { return parseForm(req.headers["content-type"], await readBody(req, limit)).fields; }

// POST /birth-chart/chart: birth details -> the full chart and report (no AI, no cost).
export async function handleChartCalc(req, res, send) {
  if (!sameSite(req)) return json(send, res, 403, { ok: false, error: "Charts can only be made from this site." });
  let fields; try { fields = await readFields(req); } catch { return json(send, res, 413, { ok: false, error: "Too much was sent." }); }
  const input = readInput(fields);
  if (input.error) return json(send, res, 400, { ok: false, error: input.error });
  let built; try { built = buildChart(input); } catch (err) { console.error("Chart calculation failed:", err.message); return json(send, res, 500, { ok: false, error: "The chart could not be calculated right now. Please try again, or explore the sample chart." }); }
  if (built.error) return json(send, res, 400, { ok: false, error: built.error, invalidTime: !!built.invalidTime });
  if (isAr(fields)) { const a = arabicBuilt(built); return json(send, res, 200, { ok: true, meta: a.meta, notes: a.notes, report: a.report, wheel: wheelData(built), line: CHART_LINE_AR }); }
  return json(send, res, 200, { ok: true, meta: built.meta, notes: built.notes, report: built.report, wheel: wheelData(built), line: CHART_LINE });
}
const wheelData = ({ chart }) => ({ planets: chart.planets.map((p) => ({ name: p.name, lon: p.lon, retrograde: p.retrograde })), asc: chart.angles?.ascLon ?? null, mc: chart.angles?.mcLon ?? null, cusps: chart.houses ? chart.houses.map((h) => h.cusp) : null, aspects: chart.aspects.filter((a) => !["Ascendant", "Midheaven"].includes(a.a) && !["Ascendant", "Midheaven"].includes(a.b)).map((a) => ({ a: a.a, b: a.b, aspect: a.aspect })), sidereal: chart.zodiac === "sidereal" });

function streamStart(res) {
  res.writeHead(200, { "Content-Type": "application/x-ndjson; charset=utf-8", "X-Content-Type-Options": "nosniff", ...JSONH });
  return (ev) => { if (!res.writableEnded) res.write(JSON.stringify(ev) + "\n"); };
}

// POST /birth-chart/read: the AI reading (deep model), or the library reading when the AI is unavailable.
export async function handleChartRead(req, res, send, { stream = streamAnswer } = {}) {
  if (!sameSite(req)) return json(send, res, 403, { ok: false, error: "Readings can only be asked from this site." });
  let fields; try { fields = await readFields(req); } catch { return json(send, res, 413, { ok: false, error: "Too much was sent." }); }
  const input = readInput(fields);
  if (input.error) return json(send, res, 400, { ok: false, error: input.error });
  const built = buildChart(input);
  if (built.error) return json(send, res, 400, { ok: false, error: built.error });
  const room = allowChart(visitorKey(req));
  if (!room.ok) return json(send, res, 429, { ok: false, error: room.message });
  const out = streamStart(res);
  let store = null; try { store = await getStore(); } catch { store = null; }
  const ar = isAr(fields), LINE = ar ? CHART_LINE_AR : CHART_LINE;
  const plain = () => { out({ type: "text", text: ar ? plainChartReadingAr(arabicBuilt(built)) : plainChartReading(built) }); out({ type: "note", text: LINE }); out({ type: "done", plain: true }); res.end(); recordReadingEvent(store, "chart", { type: "reading", plain: true, detail: built.report.tradition }); };
  if (!keys.anthropic() || busy >= MAX_AT_ONCE || !store) return plain();
  try { const ok = await canSpend(store, "guide"); if (!ok.ok) return plain(); } catch { return plain(); }
  busy++;
  let wrote = false;
  try {
    const model = models.deep();
    const user = `${input.name ? `The seeker's name: ${input.name}\n` : ""}The calculated chart:\n\n${chartForPrompt(built)}`;
    const r = await stream({ model, system: READER + (ar ? ARABIC : ""), messages: [{ role: "user", content: user }], maxTokens: 1500, onText: (t) => { wrote = true; out({ type: "text", text: t }); } });
    try { await recordSpend(store, "guide", costOf(model, r.usage), { model, task: "chart reading" }); } catch { /* still counts */ }
    recordReadingEvent(store, "chart", { type: "reading", plain: false, detail: built.report.tradition });
    out({ type: "note", text: LINE }); out({ type: "done" }); res.end();
  } catch (err) {
    console.error("Chart reading failed:", err.message);
    if (!wrote) return plain();
    out({ type: "note", text: LINE }); out({ type: "done" }); res.end();
  } finally { busy--; }
}

// POST /birth-chart/ask: up to three follow-up questions about the same chart.
export async function handleChartAsk(req, res, send, { stream = streamAnswer } = {}) {
  if (!sameSite(req)) return json(send, res, 403, { ok: false, error: "Questions can only be asked from this site." });
  let fields; try { fields = await readFields(req, 32 * 1024); } catch { return json(send, res, 413, { ok: false, error: "Too much was sent." }); }
  const question = String(one(fields.question) || "").replace(/\s+/g, " ").trim().slice(0, 400);
  if (question.length < 3) return json(send, res, 400, { ok: false, error: "Please write your question." });
  let history = []; try { history = JSON.parse(one(fields.history) || "[]"); } catch { history = []; }
  history = Array.isArray(history) ? history.filter((h) => h && typeof h.q === "string" && typeof h.a === "string").slice(-MAX_FOLLOWUPS) : [];
  if (history.length >= MAX_FOLLOWUPS) return json(send, res, 429, { ok: false, error: "That is three questions for this chart. Sit with the answers, and you can make a new reading any time." });
  const input = readInput(fields);
  if (input.error) return json(send, res, 400, { ok: false, error: input.error });
  const built = buildChart(input);
  if (built.error) return json(send, res, 400, { ok: false, error: built.error });
  const room = allowChart(visitorKey(req));
  if (!room.ok) return json(send, res, 429, { ok: false, error: room.message });
  let store = null; try { store = await getStore(); } catch { store = null; }
  recordReadingEvent(store, "chart", { type: "followup", topic: topicOf(question) });
  const out = streamStart(res);
  const ar = isAr(fields);
  const unavailable = () => { out({ type: "text", text: ar ? "المنجّم يستريح الآن، فلا يمكن الإجابة عن هذا السؤال اليوم. خريطتك الكاملة ومعانيها في هذه الصفحة؛ يُرجى المحاولة لاحقًا." : "The astrologer is resting right now, so this question cannot be answered today. Your full chart and its meanings are on this page; please try again later." }); out({ type: "done", plain: true }); res.end(); };
  if (!keys.anthropic() || busy >= MAX_AT_ONCE || !store) return unavailable();
  try { const ok = await canSpend(store, "guide"); if (!ok.ok) return unavailable(); } catch { return unavailable(); }
  busy++;
  try {
    const model = models.deep();
    const messages = [{ role: "user", content: `The calculated chart:\n\n${chartForPrompt(built)}\n\nEarlier questions and answers:\n${history.map((h) => `Q: ${h.q.slice(0, 400)}\nA: ${h.a.slice(0, 1500)}`).join("\n\n") || "(none)"}\n\nThe new question: ${question}` }];
    const r = await stream({ model, system: ASKER + (ar ? ARABIC : ""), messages, maxTokens: 500, onText: (t) => out({ type: "text", text: t }) });
    try { await recordSpend(store, "guide", costOf(model, r.usage), { model, task: "chart question" }); } catch { /* still counts */ }
    out({ type: "done", left: MAX_FOLLOWUPS - history.length - 1 }); res.end();
  } catch (err) { console.error("Chart question failed:", err.message); out({ type: "text", text: "\n\nThe answer was interrupted. Please try again." }); out({ type: "done" }); res.end(); }
  finally { busy--; }
}

export async function handleChartFeedback(req, res, send) {
  if (!sameSite(req)) return json(send, res, 403, { ok: false });
  let fields; try { fields = await readFields(req, 4 * 1024); } catch { return json(send, res, 413, { ok: false }); }
  const felt = one(fields.felt) === "yes" ? "yes" : one(fields.felt) === "no" ? "no" : null;
  if (!felt) return json(send, res, 400, { ok: false });
  let store = null; try { store = await getStore(); } catch { store = null; }
  await recordReadingEvent(store, "chart", { type: "felt", felt });
  return json(send, res, 200, { ok: true });
}
