// The guide for visitors: the same answers as Samadhi's private guide, from the same Library,
// with the same daily and monthly spending limits, plus a few protections for a public page:
// questions only from this site, a fair number per visitor, and an on/off switch on the Spiritual AI page.
import { createHash } from "node:crypto";
import { getStore } from "../store.js";
import { readBody, parseForm, one } from "../forms.js";
import { readSettings } from "./usage.js";
import { answer } from "./guide.js";
import { setGuideOpen } from "../pages.js";

const PER_TEN_MINUTES = 8, PER_DAY = 40;
const asked = new Map(); // visitor fingerprint → times asked (kept in memory only, never saved)
let busy = 0;
const MAX_AT_ONCE = 4;

// Reads the switch from the limits file (default: open), at most every 30 seconds.
let checkedAt = 0;
export async function syncGuideSwitch() {
  if (Date.now() - checkedAt < 30_000) return;
  checkedAt = Date.now();
  try { setGuideOpen((await readSettings(await getStore())).guidePublic !== false); } catch { /* keep the last known state */ }
}

function visitorKey(req) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
  return createHash("sha256").update("guide|" + ip).digest("hex").slice(0, 24);
}
export function allowQuestion(key, now = Date.now()) {
  const times = (asked.get(key) || []).filter((t) => now - t < 86_400_000);
  if (times.filter((t) => now - t < 600_000).length >= PER_TEN_MINUTES) return { ok: false, message: "That is many questions in a short time. Please rest a few minutes and ask again." };
  if (times.length >= PER_DAY) return { ok: false, message: "You have asked many questions today. The guide will be glad to answer more tomorrow." };
  times.push(now); asked.set(key, times);
  if (asked.size > 20_000) for (const [k, v] of asked) if (!v.some((t) => now - t < 86_400_000)) asked.delete(k);
  return { ok: true };
}
export function resetVisitorLimits() { asked.clear(); busy = 0; checkedAt = 0; }

export async function handleVisitorGuide(req, res, send, { open, ask = answer } = {}) {
  const fail = (status, error) => send(res, status, JSON.stringify({ ok: false, error }), "application/json; charset=utf-8", { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" });
  await syncGuideSwitch();
  if (!open()) return fail(503, "The guide is resting right now. You can still search the Library.");
  let sameSite = false;
  try { sameSite = new URL(req.headers.origin || req.headers.referer || "").host === String(req.headers.host || ""); } catch { sameSite = false; }
  if (!sameSite) return fail(403, "Questions can only be asked from this site.");
  let fields;
  try { ({ fields } = parseForm(req.headers["content-type"], await readBody(req, 64 * 1024))); }
  catch { return fail(413, "That question is too long."); }
  const room = allowQuestion(visitorKey(req));
  if (!room.ok) return fail(429, room.message);
  if (busy >= MAX_AT_ONCE) return fail(503, "The guide is answering other questions. Please ask again in a moment.");
  let history = [];
  try { history = JSON.parse(one(fields.history) || "[]"); if (!Array.isArray(history)) history = []; } catch { history = []; }
  busy++;
  res.writeHead(200, { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow" });
  const sendEvent = (ev) => {
    if (res.writableEnded) return;
    // Visitors never see owner details (keys, Secrets, dollar limits); they get a kind, plain message instead.
    if (ev.type === "error" && /limit/i.test(ev.message)) ev = { type: "error", message: "The guide has answered many questions today and is resting. Please come back tomorrow." };
    else if (ev.type === "error" && /Secrets|key|Anthropic|\$/.test(ev.message)) ev = { type: "error", message: "The guide could not answer right now. Please try again later." };
    res.write(JSON.stringify(ev) + "\n");
  };
  try {
    // Visitors always get "auto": the quick model for simple questions, the deeper one only when needed.
    await ask({ store: await getStore(), question: one(fields.question), history: history.slice(-6), choice: "auto", send: sendEvent });
  } catch (err) {
    console.error("Visitor guide failed:", err.message);
    sendEvent({ type: "error", message: "The guide could not answer right now. Please try again." });
  } finally { busy--; res.end(); }
}
