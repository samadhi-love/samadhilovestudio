// Spending: every AI call is counted in dollars, by day and by month, and stopped at Samadhi's limits.
//   ai/settings.json         the limits (Samadhi can change them on the Spiritual AI page)
//   ai/usage/<YYYY-MM>.json   what was spent, per day, per kind of work
// Months and days follow Eastern Time, like Samadhi's day.
const SETTINGS = "ai/settings.json";
import { withStoreTransaction, defaultSettings, recordVersion } from "../metadata.js";
export const DEFAULTS = defaultSettings;

const easternDay = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
export const today = () => easternDay();
const monthKey = (day) => `ai/usage/${day.slice(0, 7)}.json`;

async function readJson(store, key, fallback) {
  const bytes = await store.getBytes(key);
  if (!bytes) return fallback;
  try { return JSON.parse(bytes.toString("utf8")); } catch { return fallback; }
}

export async function readSettings(store) {
  const s = store ? await readJson(store, SETTINGS, {}) : {};
  return { ...DEFAULTS, ...s };
}
export async function saveSettings(store, changes) {
  const clean = {};
  for (const k of ["monthlyCapUsd", "guideDailyCapUsd", "researchDailyCapUsd"]) {
    if (changes[k] === undefined) continue;
    const v = Number(changes[k]);
    if (!Number.isFinite(v) || v < 0 || v > 1000) throw new Error("Limits must be numbers between 0 and 1000 dollars.");
    clean[k] = Math.round(v * 100) / 100;
  }
  if (changes.guidePublic !== undefined) clean.guidePublic = changes.guidePublic === true || changes.guidePublic === "on" || changes.guidePublic === "1";
  return withStoreTransaction(store, async () => {
    const current = await readSettings(store);
    if (changes.revision && changes.revision !== recordVersion(current)) throw new Error("These settings changed in another session. Reload before saving.");
    const next = { ...current, ...clean };
    await store.putBytes(SETTINGS, Buffer.from(JSON.stringify(next, null, 1)));
    return next;
  });
}

export async function readMonth(store, day = today()) {
  return readJson(store, monthKey(day), { month: day.slice(0, 7), totalUsd: 0, days: {} });
}

// Is there room for one more call of this kind? Returns { ok, reason, spent }.
export async function canSpend(store, kind) {
  const settings = await readSettings(store);
  const day = today();
  const month = await readMonth(store, day);
  const d = month.days[day] || { totalUsd: 0, byKind: {} };
  const kindToday = d.byKind[kind] || 0;
  const dailyCap = kind === "guide" ? settings.guideDailyCapUsd : kind === "research" ? settings.researchDailyCapUsd : Infinity;
  if (month.totalUsd >= settings.monthlyCapUsd) return { ok: false, reason: `This month's AI limit ($${settings.monthlyCapUsd}) has been reached. It resets on the 1st, or the limit can be raised on the Spiritual AI page.`, month, settings };
  if (kindToday >= dailyCap) return { ok: false, reason: `Today's ${kind} limit ($${dailyCap}) has been reached. It resets at midnight Eastern Time.`, month, settings };
  return { ok: true, month, settings, warn: month.totalUsd >= settings.monthlyCapUsd * settings.warnAt };
}

export async function recordSpend(store, kind, usd, detail = {}) {
  if (!store || !(usd > 0)) return;
  const day = today();
  const month = await readMonth(store, day);
  const d = month.days[day] || (month.days[day] = { totalUsd: 0, calls: 0, byKind: {} });
  d.totalUsd = +(d.totalUsd + usd).toFixed(6);
  d.calls += 1;
  d.byKind[kind] = +((d.byKind[kind] || 0) + usd).toFixed(6);
  if (detail.model) { d.byModel = d.byModel || {}; d.byModel[detail.model] = +((d.byModel[detail.model] || 0) + usd).toFixed(6); }
  month.totalUsd = +(month.totalUsd + usd).toFixed(6);
  await store.putBytes(monthKey(day), Buffer.from(JSON.stringify(month, null, 1)));
}
