// THE ZODIAC FREQUENCY readings (Samadhi, Dec 17 2026), on the site's own AI (the same key and spending limits
// as the Tarot and Sacred Day rooms):
//  1. "Your Sign's Frequency": one short message per sign per day, written once each morning (New York time),
//     saved, and shown to everyone. Samadhi can edit or hide any day's messages in the owner area.
//  2. A personal reading on each sign page, written live for the visitor's chosen area, with one follow-up.
// Rules for both: astrology is symbolism; no predictions of events, money, luck, lottery or love outcomes; no fear;
// free will first; nothing medical; no politics; never against any religion. Nothing the visitor writes is stored.
import { createHash } from "node:crypto";
import { getStore } from "../store.js";
import { readBody, parseForm, one } from "../forms.js";
import { canSpend, recordSpend, today } from "./usage.js";
import { streamAnswer, models, costOf, keys } from "./providers.js";
import { loadZodiac, pick, sectionKeys, datesText } from "../zodiac.js";
import { ELEMENTS } from "../zodiac-content.js";
import { skyFor, skyLine } from "../sky.js";

export const AREAS = {
  love: ["Love and relationships", "الحب والعلاقات"],
  work: ["Work and purpose", "العمل والرسالة"],
  growth: ["Personal and spiritual growth", "النمو الشخصي والروحي"],
  family: ["Family and home", "العائلة والبيت"],
  question: ["My own question", "سؤالي الخاص"],
};
const RULES = `Rules you never break: astrology here is artistic and cultural symbolism, a language of archetypes, never fate. Never predict events, dates, money, wealth, lottery, luck, health, pregnancy, romance outcomes or what another person will do. No fear, no warnings of misfortune, no negative stereotypes about any sign. Free will, love and the person's own choices always come first. No medical, legal or financial advice. No politics; nothing against any religion, country or people. Never use Hebrew words. Speak with "traditionally" and "one way to see this". Warm, uplifting, a little playful where it fits.`;

// ---------------- daily messages ----------------
const dailyKey = (day) => `zodiac/daily/${day}.json`;
let dailyCache = { day: "", data: null }, making = null, lastFill = 0;
async function readDaily(store, day) {
  try { const b = await store.getBytes(dailyKey(day)); return b ? JSON.parse(b.toString("utf8")) : null; } catch { return null; }
}
function dailyPrompt(list, day) {
  const signs = list.map((x) => `${x.key}: ${x.name.en} (${ELEMENTS[x.element].en}; themes: ${x.themes.en}; song: ${x.song.en})`).join("\n");
  const sky = skyLine(skyFor(day));
  return `Today is ${day}. Today's real sky (calculated): ${sky}
Write today's short message for each of the ${list.length} signs below: a theme for the day and two or three sentences of reflection that end with a gentle invitation to play its song (named in the list). About 45 to 60 words each. Then write the same message in natural, beautiful Arabic (Modern Standard Arabic, warm, easy for Lebanese readers), not a word-for-word translation; keep the song title in English.
Where it fits naturally, let the message touch on today's real sky above as traditional symbolism (for example what a full moon or the Moon in a sign traditionally invites), in one short phrase; never as a forecast, and do not repeat the same sky sentence for every sign.
Reply with ONLY a JSON object, no other text and no code fences. Inside the strings never use the double-quote character; use « » or single quotes instead. Shape: {"${list[0].key}":{"en":"...","ar":"..."}, ... one entry for every key below}.
${signs}`;
}
function readJson(text) {
  const a = text.indexOf("{"), b = text.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(text.slice(a, b + 1)); } catch { return null; }
}
// Why the last attempt did not write the messages (shown to Samadhi on the owner page).
export let dailyProblem = "";
// Written in small groups of signs so the answer is never cut short (Arabic takes many more tokens than English).
export async function makeDaily({ day = today(), stream = streamAnswer, force = false } = {}) {
  dailyProblem = "";
  const fail = (why) => { dailyProblem = why; return null; };
  const store = await getStore();
  if (!store) return fail("App Storage is not set up.");
  const have = force ? null : await readDaily(store, day);
  if (have && have.complete !== false) return have;
  if (!keys.anthropic()) return have || fail("The site has no Anthropic key (ANTHROPIC_API_KEY in Replit Secrets, also for the published site).");
  const room = await canSpend(store, "guide").catch(() => ({ ok: false }));
  if (!room.ok) return have || fail("Today's AI spending limit for the site is reached.");
  const data = await loadZodiac();
  if (data.collection.dailyOff) return have || fail("Daily messages are switched off.");
  const model = models.fast();
  const system = `You write the daily sign messages of THE ZODIAC FREQUENCY, a music album by SAMADHI LOVE that celebrates the twelve zodiac archetypes. The message is a reflection for the day, never a forecast. Keep every message short, as asked. ${RULES}`;
  const all = data.entries.filter((y) => y.kind === "sign");
  // Signs already written earlier today (or edited by Samadhi) are kept; only the missing ones are asked for.
  const signs = { ...(have?.signs || {}) };
  let lastError = "";
  const ask = async (group, maxTokens) => {
    let r;
    try { r = await stream({ model, system, messages: [{ role: "user", content: dailyPrompt(group, day) }], maxTokens }); }
    catch (err) { lastError = err.message || String(err); return; }
    try { await recordSpend(store, "guide", costOf(model, r.usage), { model, task: "zodiac daily" }); } catch { /* still counts */ }
    const parsed = readJson(r.text) || {};
    if (!Object.keys(parsed).length) lastError = r.stop === "max_tokens" ? "the answer was cut short" : "the answer was not in the expected form";
    for (const x of group) {
      const m = parsed[x.key];
      if (m && typeof m.en === "string" && m.en.trim()) signs[x.key] = { en: m.en.trim().slice(0, 900), ar: String(m.ar || "").trim().slice(0, 900) };
    }
  };
  const missing = () => all.filter((x) => !signs[x.key]);
  // First in groups of three; then any sign still missing on its own, with more room, up to twice.
  const first = missing();
  for (let i = 0; i < first.length; i += 3) await ask(first.slice(i, i + 3), 4000);
  for (let round = 0; round < 2 && missing().length; round++) for (const x of missing()) await ask([x], 3000);
  const written = Object.keys(signs).length;
  if (!written) return fail(`The AI did not answer${lastError ? " (" + lastError + ")" : ""}.`);
  const complete = written >= all.length;
  const out = { day, made: new Date().toISOString(), model, sky: skyFor(day), signs, hidden: have?.hidden || {}, complete };
  await store.putBytes(dailyKey(day), Buffer.from(JSON.stringify(out, null, 1)));
  if (!complete) dailyProblem = `${written} of ${all.length} signs are written and showing; ${all.length - written} could not be written yet (${lastError || "no answer"}). Press the button again to write only the missing ones, or type them in below.`;
  return out;
}
// For the pages: today's messages if they exist; otherwise start writing them in the background (never waits).
export async function todaysMessages() {
  const day = today();
  if (dailyCache.day === day && dailyCache.data) return dailyCache.data;
  const store = await getStore().catch(() => null);
  const have = store ? await readDaily(store, day) : null;
  if (have && have.complete !== false) { dailyCache = { day, data: have }; return have; }
  if (have && Date.now() - lastFill < 30 * 60 * 1000) return have;
  if (have) lastFill = Date.now();
  if (!making) making = makeDaily({ day }).catch((err) => { console.error("Zodiac daily messages:", err.message); return null; })
    .then((d) => { if (d && d.complete !== false) dailyCache = { day, data: d }; making = null; return d; });
  return have || null;
}
export async function saveDailyEdits(day, edits) {
  const store = await getStore();
  if (!store) throw new Error("App Storage is not set up.");
  const d = await readDaily(store, day);
  if (!d) throw new Error("There are no messages for that day yet.");
  for (const [key, v] of Object.entries(edits)) {
    const old = d.signs[key] || { en: "", ar: "" };
    const en = String(v.en ?? old.en).trim().slice(0, 900), ar = String(v.ar ?? old.ar).trim().slice(0, 900);
    if (!en && !d.signs[key]) continue;
    d.signs[key] = { en, ar };
    d.hidden[key] = Boolean(v.hidden);
  }
  d.edited = new Date().toISOString();
  await store.putBytes(dailyKey(day), Buffer.from(JSON.stringify(d, null, 1)));
  if (dailyCache.day === day) dailyCache = { day, data: d };
  return d;
}
export const readDailyFor = async (day) => { const s = await getStore(); return s ? readDaily(s, day) : null; };

// ---------------- personal readings ----------------
const PER_TEN_MINUTES = 5, PER_DAY = 15, MAX_AT_ONCE = 4;
const asked = new Map();
let busy = 0;
export function resetZodiacLimits() { asked.clear(); busy = 0; }
function allow(req, now = Date.now()) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
  const key = createHash("sha256").update("zodiac|" + ip).digest("hex").slice(0, 24);
  const times = (asked.get(key) || []).filter((t) => now - t < 86_400_000);
  if (times.filter((t) => now - t < 600_000).length >= PER_TEN_MINUTES) return "Let this reading settle for a few minutes, then ask again.";
  if (times.length >= PER_DAY) return "That is many readings for today. The stars will still be here tomorrow.";
  times.push(now); asked.set(key, times);
  if (asked.size > 20_000) for (const [k, v] of asked) if (!v.some((t) => now - t < 86_400_000)) asked.delete(k);
  return "";
}
const sameSite = (req) => { try { return new URL(req.headers.origin || req.headers.referer || "").host === String(req.headers.host || ""); } catch { return false; } };
const JSONH = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
const json = (send, res, status, body) => send(res, status, JSON.stringify(body), "application/json; charset=utf-8", JSONH);

function signFacts(data, x) {
  const sec = sectionKeys.map((k) => { const p = pick(x.sections?.[k], "en", false); return p ? `${k}: ${p.text}` : ""; }).filter(Boolean).join("\n");
  return `Sign: ${x.name.en} (${x.name.ar}), element ${ELEMENTS[x.element].en}, conventional dates ${datesText(x)}.
Traditional themes: ${x.themes.en}
Its song in the album: "${x.song.en}" (${x.musical.en})
${sec ? "Samadhi's approved words about this sign:\n" + sec : ""}
Signature wisdom of the album: ${data.collection.wisdom.en.replace(/\n/g, " ")}`;
}

// POST /zodiac-frequency/read: { sign, area, question?, lang, history? } -> a streamed reading. Nothing is stored.
export async function handleZodiacRead(req, res, send, { stream = streamAnswer } = {}) {
  if (!sameSite(req)) return json(send, res, 403, { ok: false, error: "Readings can only be asked from this site." });
  let fields; try { fields = parseForm(req.headers["content-type"], await readBody(req, 32 * 1024)).fields; } catch { return json(send, res, 413, { ok: false, error: "Too much was sent." }); }
  const data = await loadZodiac().catch(() => null);
  const x = data?.entries.find((y) => y.key === String(one(fields.sign) || "") && y.kind === "sign");
  if (!data || !data.collection.published || data.collection.readingsOff || !x || !(x.status === "published" || x.status === "soon")) return json(send, res, 404, { ok: false, error: "Readings are not open for this sign." });
  const ar = String(one(fields.lang)) === "ar";
  const area = AREAS[String(one(fields.area))] ? String(one(fields.area)) : "growth";
  const question = String(one(fields.question) || "").replace(/\s+/g, " ").trim().slice(0, 400);
  if (area === "question" && question.length < 3) return json(send, res, 400, { ok: false, error: ar ? "اكتب سؤالك من فضلك." : "Please write your question." });
  let history = []; try { history = JSON.parse(one(fields.history) || "[]"); } catch { history = []; }
  history = Array.isArray(history) ? history.filter((h) => h && typeof h.q === "string" && typeof h.a === "string").slice(-2) : [];
  const followUp = history.length > 0;
  if (history.length > 1) return json(send, res, 429, { ok: false, error: ar ? "هذا سؤال المتابعة الوحيد لهذه القراءة. تأمل فيها، ويمكنك بدء قراءة جديدة لاحقًا." : "That was this reading's one follow-up question. Sit with it; you can begin a new reading later." });
  if (followUp && question.length < 3) return json(send, res, 400, { ok: false, error: ar ? "اكتب سؤالك من فضلك." : "Please write your question." });
  const limited = allow(req);
  if (limited) return json(send, res, 429, { ok: false, error: limited });
  res.writeHead(200, { "Content-Type": "application/x-ndjson; charset=utf-8", "X-Content-Type-Options": "nosniff", ...JSONH });
  const out = (ev) => { if (!res.writableEnded) res.write(JSON.stringify(ev) + "\n"); };
  const resting = () => { out({ type: "text", text: ar ? "القارئ يستريح الآن، فلا يمكن كتابة القراءة اليوم. استمع إلى أغنية برجك، وعد لاحقًا." : "The reader is resting right now, so this reading cannot be written today. Play your sign's song, and come back later." }); out({ type: "done", plain: true }); res.end(); };
  let store = null; try { store = await getStore(); } catch { store = null; }
  if (!keys.anthropic() || busy >= MAX_AT_ONCE || !store) return resting();
  try { const ok = await canSpend(store, "guide"); if (!ok.ok) return resting(); } catch { return resting(); }
  busy++;
  try {
    const model = models.fast();
    const lang = ar ? `Write the whole reading in natural, beautiful Arabic (Modern Standard Arabic, warm and easy for Lebanese readers). Keep the song title in English.` : `Write in plain, warm English.`;
    const system = `You are the reader of THE ZODIAC FREQUENCY, a music album by SAMADHI LOVE celebrating the twelve zodiac archetypes. You give a reflective personal reading from a sign's traditional character, never a forecast. ${RULES}
${followUp ? "Answer the visitor's follow-up question about their reading in about 120 to 170 words." : "Write about 220 to 280 words: how this sign's traditional character meets the chosen area, its gifts there, one gentle growth point, and a simple practice for this week. End with an invitation to listen to the sign's song, then one line that begins exactly \"" + (ar ? "خذ هذا معك:" : "Carry this with you:") + "\"."} No headings, no lists, no markdown. ${lang}`;
    const content = `${signFacts(data, x)}\n\nToday's real sky (calculated; mention only lightly as symbolism if it fits): ${skyLine(skyFor(today()))}\n\nArea chosen: ${AREAS[area][0]}${question ? `\nThe visitor's question: ${question}` : ""}${followUp ? `\n\nThe reading they received:\n${history.map((h) => h.a.slice(0, 2500)).join("\n")}\n\nTheir follow-up question: ${question}` : ""}`;
    const r = await stream({ model, system, messages: [{ role: "user", content }], maxTokens: followUp ? 500 : 900, onText: (t) => out({ type: "text", text: t }) });
    try { await recordSpend(store, "guide", costOf(model, r.usage), { model, task: followUp ? "zodiac follow-up" : "zodiac reading" }); } catch { /* still counts */ }
    out({ type: "done", followUp: !followUp }); res.end();
  } catch (err) {
    console.error("Zodiac reading failed:", err.message);
    out({ type: "text", text: ar ? "\n\nانقطعت القراءة. حاول مرة أخرى من فضلك." : "\n\nThe reading was interrupted. Please try again." }); out({ type: "done" }); res.end();
  } finally { busy--; }
}
