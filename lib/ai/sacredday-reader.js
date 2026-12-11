// The Sacred Day room's server side (Samadhi, Dec 11 2026): the date's calculations (free, no AI) and the
// combined teaching written by the AI from those exact calculations. The date is used only to answer the request:
// never stored, logged or put in a web address.
import { createHash } from "node:crypto";
import { getStore } from "../store.js";
import { readBody, parseForm, one } from "../forms.js";
import { canSpend, recordSpend } from "./usage.js";
import { streamAnswer, models, costOf, keys } from "./providers.js";
import { buildReport, reportForPrompt, plainTeaching } from "../sacredday/report.js";

const PER_TEN_MINUTES = 6, PER_DAY = 24, MAX_AT_ONCE = 4;
const asked = new Map();
let busy = 0;

const TEACHER = `You are the teacher of SAMADHI LOVE, a spiritual teachings website about love, unity and the soul's journey. Samadhi's site honours every tradition and divides no one.
A visitor has entered a date (a birthday, a wedding, a day that matters to them). You are given what that date means in several traditions, already calculated. Write one short, flowing teaching that weaves them together:
- Begin with the date's Dreamspell galactic signature and its traditional Maya day, naming both honestly as two different counts.
- Then let the other traditions speak where they agree or complete each other (the numbers, the Sun signs, the Chinese year, the tree, the planetary day, any holy day). Name the tradition behind each point, so the reader can find it on the page.
- Close with the soul lesson of this day, and end with one line that begins exactly "Carry this with you:".
Rules: use ONLY the facts given; never invent a sign, number, kin or holy day. Speak with "is traditionally associated with" and "one way to read this is". No predictions, no fate, no fear; free will always shapes the path. Never use Hebrew words or the Hebrew calendar. No politics, nothing against any religion. Plain, warm English, no headings, no lists, no markdown. About 300 words.`;

function visitorKey(req) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
  return createHash("sha256").update("sacredday|" + ip).digest("hex").slice(0, 24);
}
export function allowSacredDay(key, now = Date.now()) {
  const times = (asked.get(key) || []).filter((t) => now - t < 86_400_000);
  if (times.filter((t) => now - t < 600_000).length >= PER_TEN_MINUTES) return { ok: false, message: "Let this day settle in your heart for a few minutes, then ask again." };
  if (times.length >= PER_DAY) return { ok: false, message: "You have opened many days today. They will all be here tomorrow." };
  times.push(now); asked.set(key, times);
  if (asked.size > 20_000) for (const [k, v] of asked) if (!v.some((t) => now - t < 86_400_000)) asked.delete(k);
  return { ok: true };
}
export function resetSacredDayLimits() { asked.clear(); busy = 0; }

const sameSite = (req) => { try { return new URL(req.headers.origin || req.headers.referer || "").host === String(req.headers.host || ""); } catch { return false; } };
const JSONH = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
const json = (send, res, status, body) => send(res, status, JSON.stringify(body), "application/json; charset=utf-8", JSONH);
const MAX_FOLLOWUPS = 3;
const ASKER = `You are the teacher of SAMADHI LOVE, answering a visitor's follow-up question about one date, whose meanings in several traditions are given, already calculated, together with the teaching they have already read.
Rules: answer only from the facts given and the well-known traditional meanings of those signs, numbers and days; never invent a kin, sign, number or holy day, and if the question needs something that is not calculated here (for example a rising sign, which needs the birth hour and place), say so kindly and point to the Birth Chart page. Name the tradition behind each point. Speak with "is traditionally associated with" and "one way to read this is". No predictions, no fate, no fear; free will always shapes the path. No medical, legal or money advice. Never use Hebrew words or the Hebrew calendar. No politics, nothing against any religion. Plain, warm English, no headings, no markdown. About 150 to 220 words.`;
async function readDateField(req) { const { fields } = parseForm(req.headers["content-type"], await readBody(req, 4 * 1024)); return String(one(fields.date) || ""); }

// POST /sacred-day/calc: a date -> every tradition's meaning (no AI, no cost).
export async function handleSacredDayCalc(req, res, send) {
  if (!sameSite(req)) return json(send, res, 403, { ok: false, error: "This can only be asked from this site." });
  let date; try { date = await readDateField(req); } catch { return json(send, res, 413, { ok: false, error: "Too much was sent." }); }
  let rep; try { rep = buildReport(date); } catch (err) { console.error("Sacred Day calculation failed:", err.message); return json(send, res, 500, { ok: false, error: "This day could not be calculated right now. Please try again." }); }
  if (rep.error) return json(send, res, 400, { ok: false, error: rep.error });
  return json(send, res, 200, { ok: true, ...rep });
}

// POST /sacred-day/ask: up to three follow-up questions about the same date (AI). Nothing is stored.
export async function handleSacredDayAsk(req, res, send, { stream = streamAnswer } = {}) {
  if (!sameSite(req)) return json(send, res, 403, { ok: false, error: "Questions can only be asked from this site." });
  let fields; try { fields = parseForm(req.headers["content-type"], await readBody(req, 32 * 1024)).fields; } catch { return json(send, res, 413, { ok: false, error: "Too much was sent." }); }
  const question = String(one(fields.question) || "").replace(/\s+/g, " ").trim().slice(0, 400);
  if (question.length < 3) return json(send, res, 400, { ok: false, error: "Please write your question." });
  let history = []; try { history = JSON.parse(one(fields.history) || "[]"); } catch { history = []; }
  history = Array.isArray(history) ? history.filter((h) => h && typeof h.q === "string" && typeof h.a === "string").slice(-MAX_FOLLOWUPS) : [];
  if (history.length >= MAX_FOLLOWUPS) return json(send, res, 429, { ok: false, error: "That is three questions for this day. Sit with the answers; you can open another day any time." });
  const rep = buildReport(String(one(fields.date) || ""));
  if (rep.error) return json(send, res, 400, { ok: false, error: rep.error });
  const room = allowSacredDay(visitorKey(req));
  if (!room.ok) return json(send, res, 429, { ok: false, error: room.message });
  const teaching = String(one(fields.teaching) || "").slice(0, 4000);
  res.writeHead(200, { "Content-Type": "application/x-ndjson; charset=utf-8", "X-Content-Type-Options": "nosniff", ...JSONH });
  const out = (ev) => { if (!res.writableEnded) res.write(JSON.stringify(ev) + "\n"); };
  const unavailable = () => { out({ type: "text", text: "The teacher is resting right now, so this question cannot be answered today. Every meaning of this day is on this page; please ask again later." }); out({ type: "done", plain: true }); res.end(); };
  let store = null; try { store = await getStore(); } catch { store = null; }
  if (!keys.anthropic() || busy >= MAX_AT_ONCE || !store) return unavailable();
  try { const ok = await canSpend(store, "guide"); if (!ok.ok) return unavailable(); } catch { return unavailable(); }
  busy++;
  try {
    const model = models.deep();
    const content = `What this date means in each tradition, as calculated:\n\n${reportForPrompt(rep)}\n\nThe teaching the visitor read:\n${teaching || "(not available)"}\n\nEarlier questions and answers:\n${history.map((h) => `Q: ${h.q.slice(0, 400)}\nA: ${h.a.slice(0, 1500)}`).join("\n\n") || "(none)"}\n\nThe new question: ${question}`;
    const r = await stream({ model, system: ASKER, messages: [{ role: "user", content }], maxTokens: 500, onText: (t) => out({ type: "text", text: t }) });
    try { await recordSpend(store, "guide", costOf(model, r.usage), { model, task: "sacred day question" }); } catch { /* still counts */ }
    out({ type: "done", left: MAX_FOLLOWUPS - history.length - 1 }); res.end();
  } catch (err) { console.error("Sacred Day question failed:", err.message); out({ type: "text", text: "\n\nThe answer was interrupted. Please try again." }); out({ type: "done" }); res.end(); }
  finally { busy--; }
}

// POST /sacred-day/read: the combined teaching (AI), or the library teaching when the AI is resting.
export async function handleSacredDayRead(req, res, send, { stream = streamAnswer } = {}) {
  if (!sameSite(req)) return json(send, res, 403, { ok: false, error: "This can only be asked from this site." });
  let date; try { date = await readDateField(req); } catch { return json(send, res, 413, { ok: false, error: "Too much was sent." }); }
  const rep = buildReport(date);
  if (rep.error) return json(send, res, 400, { ok: false, error: rep.error });
  const room = allowSacredDay(visitorKey(req));
  if (!room.ok) return json(send, res, 429, { ok: false, error: room.message });
  res.writeHead(200, { "Content-Type": "application/x-ndjson; charset=utf-8", "X-Content-Type-Options": "nosniff", ...JSONH });
  const out = (ev) => { if (!res.writableEnded) res.write(JSON.stringify(ev) + "\n"); };
  const plain = () => { out({ type: "text", text: plainTeaching(rep) }); out({ type: "note", text: rep.line }); out({ type: "done", plain: true }); res.end(); };
  let store = null; try { store = await getStore(); } catch { store = null; }
  if (!keys.anthropic() || busy >= MAX_AT_ONCE || !store) return plain();
  try { const ok = await canSpend(store, "guide"); if (!ok.ok) return plain(); } catch { return plain(); }
  busy++;
  let wrote = false;
  try {
    const model = models.deep();
    const r = await stream({ model, system: TEACHER, messages: [{ role: "user", content: `What this date means in each tradition, as calculated:\n\n${reportForPrompt(rep)}` }], maxTokens: 900, onText: (t) => { wrote = true; out({ type: "text", text: t }); } });
    try { await recordSpend(store, "guide", costOf(model, r.usage), { model, task: "sacred day teaching" }); } catch { /* still counts */ }
    out({ type: "note", text: rep.line }); out({ type: "done" }); res.end();
  } catch (err) {
    console.error("Sacred Day teaching failed:", err.message);
    if (!wrote) return plain();
    out({ type: "note", text: rep.line }); out({ type: "done" }); res.end();
  } finally { busy--; }
}
