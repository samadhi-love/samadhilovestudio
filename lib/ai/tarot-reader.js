// The tarot reading room: an AI reading woven from every layer of the drawn cards, and anonymous feedback.
// Same protections as the visitor guide: same-site only, a fair number of readings per visitor,
// a few at once, and the guide's daily and monthly spending limits. With no key or no room left,
// the visitor still gets a full reading written from the card meanings.
import { createHash } from "node:crypto";
import { getStore } from "../store.js";
import { readBody, parseForm, one } from "../forms.js";
import { canSpend, recordSpend } from "./usage.js";
import { streamAnswer, models, costOf, keys } from "./providers.js";
import { cleanDraw, cardsForPrompt, plainReading, plainReadingAr, TAROT_DISCLAIMER, TAROT_DISCLAIMER_AR } from "../tarot.js";
import { cardNameAr } from "../i18n/ar.js";
import { recordReadingEvent, topicOf } from "./reading-insight.js";
import { loadTeachings } from "./tarot-teachings.js";

const PER_TEN_MINUTES = 5, PER_DAY = 20, MAX_AT_ONCE = 4;
const asked = new Map();
let busy = 0;

const SYSTEM = `You are the tarot reader of SAMADHI LOVE, a spiritual teachings website. You read the original 1909 Rider-Waite-Smith deck with the wisdom of the Golden Dawn, explained in plain, warm English. Never use Hebrew letters or Hebrew terms; name the Tree of Life spheres in English (the Crown, Wisdom, Understanding, Mercy, Severity, Beauty, Victory, Splendor, Foundation, the Kingdom).
Write one flowing reading for the seeker's question:
- Speak to each card in its position, weaving its meaning, symbols, element, planet or sign, and number into the story; show how the cards speak to each other.
- Where it helps, mention timing, the kind of person the cards point to, and the energy around the question; touch love, work and spirit only where the question calls for it.
- Be kind, honest and hopeful without promising outcomes. Free will shapes the future. Never predict death, illness, or disaster; never give medical, legal or financial advice.
- Where a card carries "Samadhi's own teaching", weave it in faithfully as the teaching of this house.
- Close with the lesson of the reading and one question for reflection.
Plain paragraphs, no headings, no lists, no markdown. About 250 words for one card, 400 for three, 500 for five, 650 for the Celtic Cross.`;

function visitorKey(req) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
  return createHash("sha256").update("tarot|" + ip).digest("hex").slice(0, 24);
}
export function allowReading(key, now = Date.now()) {
  const times = (asked.get(key) || []).filter((t) => now - t < 86_400_000);
  if (times.filter((t) => now - t < 600_000).length >= PER_TEN_MINUTES) return { ok: false, message: "The cards ask you to pause. Sit with your reading a few minutes, then ask again." };
  if (times.length >= PER_DAY) return { ok: false, message: "You have drawn many readings today. Let them settle; the cards will be here tomorrow." };
  times.push(now); asked.set(key, times);
  if (asked.size > 20_000) for (const [k, v] of asked) if (!v.some((t) => now - t < 86_400_000)) asked.delete(k);
  return { ok: true };
}
export function resetTarotLimits() { asked.clear(); busy = 0; }

const sameSite = (req) => { try { return new URL(req.headers.origin || req.headers.referer || "").host === String(req.headers.host || ""); } catch { return false; } };
const JSONH = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };

export async function handleTarotRead(req, res, send, { stream = streamAnswer } = {}) {
  const fail = (status, error) => send(res, status, JSON.stringify({ ok: false, error }), "application/json; charset=utf-8", JSONH);
  if (!sameSite(req)) return fail(403, "Readings can only be asked from this site.");
  let fields;
  try { ({ fields } = parseForm(req.headers["content-type"], await readBody(req, 16 * 1024))); }
  catch { return fail(413, "That question is too long."); }
  const question = String(one(fields.question) || "").replace(/\s+/g, " ").trim().slice(0, 400);
  const ar = one(fields.lang) === "ar";
  let cards = [];
  try { cards = JSON.parse(one(fields.cards) || "[]"); } catch { cards = []; }
  const drawn = cleanDraw(String(one(fields.spread) || ""), cards);
  if (!drawn) return fail(400, "The cards could not be read. Please shuffle and draw again.");
  const room = allowReading(visitorKey(req));
  if (!room.ok) return fail(429, room.message);

  res.writeHead(200, { "Content-Type": "application/x-ndjson; charset=utf-8", "X-Content-Type-Options": "nosniff", ...JSONH });
  const out = (ev) => { if (!res.writableEnded) res.write(JSON.stringify(ev) + "\n"); };
  let store = null;
  const plain = () => { out({ type: "text", text: ar ? plainReadingAr(question, drawn.spread, drawn.draw) : plainReading(question, drawn.spread, drawn.draw) }); out({ type: "note", text: ar ? TAROT_DISCLAIMER_AR : TAROT_DISCLAIMER }); out({ type: "done", plain: true }); res.end(); getStore().then((s) => recordReadingEvent(s, "tarot", { type: "reading", plain: true, detail: drawn.spread.name })).catch(() => {}); };

  if (!keys.anthropic() || busy >= MAX_AT_ONCE) return plain();
  try { store = await getStore(); const ok = await canSpend(store, "guide"); if (!ok.ok) return plain(); }
  catch { return plain(); }

  busy++;
  let wrote = false;
  try {
    const model = models.deep(); // Samadhi (Dec 9, 2026): the deeper model for richer readings
    const user = `The seeker's question: ${question || "(no question; an open reading of what they most need now)"}\nSpread: ${drawn.spread.name}\n\nThe cards drawn, with everything known about each:\n\n${cardsForPrompt(drawn.spread, drawn.draw, await loadTeachings(store))}`;
    const maxTokens = drawn.draw.length === 1 ? 600 : drawn.draw.length === 3 ? 900 : drawn.draw.length === 5 ? 1150 : 1400;
    const r = await stream({ model, system: SYSTEM + (ar ? ARABIC(drawn.draw) : ""), messages: [{ role: "user", content: user }], maxTokens, onText: (t) => { wrote = true; out({ type: "text", text: t }); } });
    try { await recordSpend(store, "guide", costOf(model, r.usage), { model }); } catch { /* the reading still counts */ }
    recordReadingEvent(store, "tarot", { type: "reading", plain: false, detail: drawn.spread.name });
    out({ type: "note", text: ar ? TAROT_DISCLAIMER_AR : TAROT_DISCLAIMER });
    out({ type: "done" });
    res.end();
  } catch (err) {
    console.error("Tarot reading failed:", err.message);
    if (!wrote) return plain();
    out({ type: "note", text: ar ? TAROT_DISCLAIMER_AR : TAROT_DISCLAIMER }); out({ type: "done" }); res.end();
  } finally { busy--; }
}

// "Felt this" / "Not quite": kept by month, with no names, no addresses, nothing about the visitor.
export async function handleTarotFeedback(req, res, send) {
  const reply = (status, body) => send(res, status, JSON.stringify(body), "application/json; charset=utf-8", JSONH);
  if (!sameSite(req)) return reply(403, { ok: false });
  let fields;
  try { ({ fields } = parseForm(req.headers["content-type"], await readBody(req, 8 * 1024))); } catch { return reply(413, { ok: false }); }
  const felt = one(fields.felt) === "yes" ? "yes" : one(fields.felt) === "no" ? "no" : null;
  const spread = ["one", "three", "celtic"].includes(one(fields.spread)) ? one(fields.spread) : null;
  if (!felt || !spread) return reply(400, { ok: false });
  const ids = String(one(fields.cards) || "").split(",").filter((x) => /^[a-z]+-\d\d$/.test(x)).slice(0, 10);
  try {
    const store = await getStore();
    const month = new Date().toISOString().slice(0, 7);
    const key = `tarot/feedback-${month}.json`;
    let list = [];
    try { const b = await store.getBytes(key); if (b) list = JSON.parse(String(b)); } catch { list = []; }
    if (!Array.isArray(list)) list = [];
    if (list.length < 50_000) list.push({ at: new Date().toISOString().slice(0, 10), felt, spread, cards: ids });
    await store.putBytes(key, Buffer.from(JSON.stringify(list)));
    await recordReadingEvent(store, "tarot", { type: "felt", felt });
  } catch (err) { console.error("Tarot feedback not saved:", err.message); }
  return reply(200, { ok: true });
}

// Samadhi (Dec 9, 2026): "Ask the cards more", up to three follow-up questions about the same cards.
const ASK_SYSTEM = `You are the tarot reader of SAMADHI LOVE answering a follow-up question about a reading already given, with the same cards. You read the original 1909 Rider-Waite-Smith deck with the wisdom of the Golden Dawn, in plain, warm English.
Answer in 120 to 220 words, using only the cards drawn and what is known about them; name the card and position behind each point. Be kind, honest and hopeful without promising outcomes; free will shapes the future. Never predict death, illness or disaster; never give medical, legal or financial advice. If the question needs a new reading rather than these cards, say so gently. Plain paragraphs, no headings, no lists, no markdown.`;
const MAX_FOLLOWUPS = 3;
export async function handleTarotAsk(req, res, send, { stream = streamAnswer } = {}) {
  const fail = (status, error) => send(res, status, JSON.stringify({ ok: false, error }), "application/json; charset=utf-8", JSONH);
  if (!sameSite(req)) return fail(403, "Questions can only be asked from this site.");
  let fields;
  try { ({ fields } = parseForm(req.headers["content-type"], await readBody(req, 32 * 1024))); }
  catch { return fail(413, "That question is too long."); }
  const question = String(one(fields.question) || "").replace(/\s+/g, " ").trim().slice(0, 400);
  const ar = one(fields.lang) === "ar";
  const first = String(one(fields.first) || "").replace(/\s+/g, " ").trim().slice(0, 400);
  if (question.length < 3) return fail(400, "Please write your question.");
  let cards = [], history = [];
  try { cards = JSON.parse(one(fields.cards) || "[]"); } catch { cards = []; }
  try { history = JSON.parse(one(fields.history) || "[]"); } catch { history = []; }
  history = Array.isArray(history) ? history.filter((h) => h && typeof h.q === "string" && typeof h.a === "string").slice(-MAX_FOLLOWUPS) : [];
  if (history.length >= MAX_FOLLOWUPS) return fail(429, "That is three questions for these cards. Let them settle; you can draw a new reading any time.");
  const drawn = cleanDraw(String(one(fields.spread) || ""), cards);
  if (!drawn) return fail(400, "The cards could not be read. Please draw again.");
  const room = allowReading(visitorKey(req));
  if (!room.ok) return fail(429, room.message);
  let store = null; try { store = await getStore(); } catch { store = null; }
  recordReadingEvent(store, "tarot", { type: "followup", topic: topicOf(question) });
  res.writeHead(200, { "Content-Type": "application/x-ndjson; charset=utf-8", "X-Content-Type-Options": "nosniff", ...JSONH });
  const out = (ev) => { if (!res.writableEnded) res.write(JSON.stringify(ev) + "\n"); };
  const unavailable = () => { out({ type: "text", text: ar ? "القارئ يستريح الآن، فلا يمكن الإجابة عن هذا السؤال اليوم. أوراقك ومعانيها في الأعلى؛ يُرجى السؤال لاحقًا." : "The reader is resting right now, so this question cannot be answered today. Your cards and their meanings are above; please ask again later." }); out({ type: "done", plain: true }); res.end(); };
  if (!keys.anthropic() || busy >= MAX_AT_ONCE || !store) return unavailable();
  try { const ok = await canSpend(store, "guide"); if (!ok.ok) return unavailable(); } catch { return unavailable(); }
  busy++;
  try {
    const model = models.deep();
    const content = `The seeker's first question: ${first || "(an open reading)"}\nSpread: ${drawn.spread.name}\n\nThe cards drawn:\n\n${cardsForPrompt(drawn.spread, drawn.draw, await loadTeachings(store))}\n\nEarlier follow-up questions and answers:\n${history.map((h) => `Q: ${h.q.slice(0, 400)}\nA: ${h.a.slice(0, 1500)}`).join("\n\n") || "(none)"}\n\nThe new question: ${question}`;
    const r = await stream({ model, system: ASK_SYSTEM + (ar ? ARABIC(drawn.draw) : ""), messages: [{ role: "user", content }], maxTokens: 500, onText: (t) => out({ type: "text", text: t }) });
    try { await recordSpend(store, "guide", costOf(model, r.usage), { model, task: "tarot question" }); } catch { /* still counts */ }
    out({ type: "done", left: MAX_FOLLOWUPS - history.length - 1 }); res.end();
  } catch (err) { console.error("Tarot question failed:", err.message); out({ type: "text", text: "\n\nThe answer was interrupted. Please try again." }); out({ type: "done" }); res.end(); }
  finally { busy--; }
}

// Samadhi (Dec 10, 2026): readings in Arabic for the Arabic room.
export const ARABIC = (draw) => `\n\nLANGUAGE: Write the whole reading in clear, warm Modern Standard Arabic (فصحى بسيطة), for a reader from Lebanon and the wider Arab world. Use these Arabic card names: ${draw.map(({ card }) => `${card.name} = ${cardNameAr(card.id)}`).join("; ")}. Use Arabic names for planets, signs and elements. Never use Hebrew. Keep every rule above.`;
