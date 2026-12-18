// 365 SEEDS OF LIGHT · ٣٦٥ بذرة من نور (Samadhi, Dec 17 2026): one of Samadhi's wisdom pictures each day, inside the
// Well of Wisdom. "One day. One wisdom. One opportunity to grow."
// The pictures and their English and Arabic sayings ship with the site (lib/seeds-data.json, public/images/seeds/):
// 14 new seeds for Dec 18-31 2026, then Seed 001 on Jan 1 2027 to Seed 365 on Dec 31 2027, plus 13 kept in reserve.
// Every seed is saved but stays hidden until its own day comes (New York time), then appears by itself.
// Samadhi's changes (hide a seed, move a date, replace a picture, fix a word, add new seeds after the year) are kept
// apart in App Storage under "seeds/", so the built-in list is never altered and nothing is ever deleted.
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { getStore } from "./store.js";
import { sniffMedia } from "./wisdomwell.js";

const BUILT_IN = JSON.parse(readFileSync(new URL("./seeds-data.json", import.meta.url), "utf8")).seeds;
const KEY = "seeds/changes.json";
const BACKUP = "seeds/changes-backup.json";
const FILE_PREFIX = "seeds/files/";
const IMAGE_TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const clean = (v, max = 2000) => String(v ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max);

// The site's day: New York time, the same day Samadhi sees.
export const seedDay = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
export const validDate = (s) => DATE.test(String(s || "")) && !Number.isNaN(Date.parse(s + "T12:00:00Z")) && new Date(s + "T12:00:00Z").toISOString().slice(0, 10) === s;
export function addDays(day, n) { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

// ---------------- Samadhi's changes ----------------
let changes = { edits: {}, added: [] }, loadedAt = 0, loadedOk = false;
export async function loadSeedChanges({ force = false } = {}) {
  if (!force && loadedOk && Date.now() - loadedAt < 30_000) return changes;
  const store = await getStore();
  if (!store) return changes;
  try {
    const b = await store.getBytes(KEY);
    const data = b ? JSON.parse(b.toString("utf8")) : {};
    changes = { edits: data.edits && typeof data.edits === "object" ? data.edits : {}, added: Array.isArray(data.added) ? data.added : [] };
    loadedOk = true;
  } catch (err) { console.error("365 Seeds of Light: could not read Samadhi's changes:", err.message); }
  loadedAt = Date.now();
  return changes;
}
// Every change starts from what is stored now; the copy before it is kept as a backup.
export async function mutateSeeds(fn) {
  const store = await getStore();
  if (!store) throw new Error("App Storage is not set up, so nothing can be saved yet.");
  const current = await loadSeedChanges({ force: true });
  if (!loadedOk) throw new Error("Your earlier changes could not be read just now, so nothing was changed. Please try again in a minute.");
  const copy = JSON.parse(JSON.stringify(current));
  const result = await fn(copy);
  const old = await store.getBytes(KEY);
  if (old) await store.putBytes(BACKUP, old);
  await store.putBytes(KEY, Buffer.from(JSON.stringify({ version: 1, ...copy }, null, 1)));
  changes = copy; loadedAt = Date.now();
  return result;
}

// ---------------- the list ----------------
// Every seed, built-in and added, with Samadhi's changes applied, in date order (reserve seeds last).
export function allSeeds(ch = changes) {
  const out = [];
  for (const s of [...BUILT_IN, ...(ch.added || [])]) {
    const ed = ch.edits?.[s.key] || {};
    const x = { ...s, title: { ...(s.title || {}) } };
    if (ed.date !== undefined) x.date = ed.date;
    if (ed.en) x.en = ed.en;
    if (ed.ar) x.ar = ed.ar;
    if (ed.art) x.art = ed.art;
    x.hidden = Boolean(ed.hidden);
    x.reserve = !x.date;
    x.added = Boolean(s.addedAt);
    out.push(x);
  }
  return out.sort((a, b) => (a.date || "9999-99-99").localeCompare(b.date || "9999-99-99") || a.key.localeCompare(b.key));
}
// What visitors may see: seeds whose day has come, not hidden. Newest last.
export function shownSeeds(day = seedDay(), ch = changes) {
  return allSeeds(ch).filter((s) => s.date && s.date <= day && !s.hidden);
}
export function seedOn(date, { owner = false, day = seedDay(), ch = changes } = {}) {
  if (!validDate(date)) return null;
  const s = allSeeds(ch).find((x) => x.date === date && (owner || !x.hidden));
  if (!s) return null;
  if (!owner && s.date > day) return null;
  return s;
}
// The seed of today, or (before the first one, or on a hidden day) the newest one already shown.
export function todaysSeed(day = seedDay(), ch = changes) {
  const shown = shownSeeds(day, ch);
  return shown.find((s) => s.date === day) || shown[shown.length - 1] || null;
}
export function firstDate(ch = changes) { return allSeeds(ch).find((s) => s.date && !s.hidden)?.date || ""; }
export function lastDate(ch = changes) { const d = allSeeds(ch).filter((s) => s.date).map((s) => s.date); return d.length ? d[d.length - 1] : ""; }

// ---------------- pictures ----------------
export function seedImage(s, small = false) {
  if (s.art?.key) return "/seed-media/" + s.art.key.slice(FILE_PREFIX.length);
  return `/images/seeds/${s.key}${small ? ".sm" : ""}.webp`;
}
export const builtInImageFile = (name) => (/^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.sm)?\.webp$/.test(name) ? `public/images/seeds/${name}` : null);

export async function saveSeedPicture(bytes, originalName = "") {
  const ext = sniffMedia(bytes);
  if (!IMAGE_TYPES[ext]) throw new Error(`${originalName || "That file"} is not a JPG, PNG or WebP picture.`);
  if (bytes.length > 15 * 1024 * 1024) throw new Error(`${originalName || "That picture"} is too large (15 MB at most).`);
  const store = await getStore();
  if (!store) throw new Error("App Storage is not set up, so nothing can be saved yet.");
  const key = `${FILE_PREFIX}${randomBytes(8).toString("hex")}.${ext}`;
  await store.putBytes(key, Buffer.from(bytes));
  return { key, name: clean(originalName, 120).split(/[\\/]/).pop() || "picture", size: bytes.length };
}
const fileCache = new Map();
export async function readSeedFile(name) {
  if (!/^[a-f0-9]{16}\.(jpg|png|webp)$/.test(name)) return null;
  if (fileCache.has(name)) return fileCache.get(name);
  const store = await getStore();
  if (!store) return null;
  const bytes = await store.getBytes(FILE_PREFIX + name);
  if (!bytes) return null;
  const file = { bytes, type: IMAGE_TYPES[name.split(".").pop()] };
  if (fileCache.size > 40) fileCache.delete(fileCache.keys().next().value);
  fileCache.set(name, file);
  return file;
}

// ---------------- changes Samadhi can make ----------------
const findKey = (ch, key) => allSeeds(ch).find((s) => s.key === key);
export async function setHidden(key, hidden) {
  return mutateSeeds((ch) => {
    if (!findKey(ch, key)) throw new Error("That seed was not found.");
    ch.edits[key] = { ...(ch.edits[key] || {}), hidden: Boolean(hidden) };
  });
}
// Moving a seed to a day another seed already has swaps the two, so no day is ever left empty or doubled.
export async function moveSeed(key, date) {
  if (date && !validDate(date)) throw new Error("The date must look like 2027-01-01.");
  return mutateSeeds((ch) => {
    const s = findKey(ch, key);
    if (!s) throw new Error("That seed was not found.");
    const other = date ? allSeeds(ch).find((x) => x.date === date && x.key !== key) : null;
    if (other) ch.edits[other.key] = { ...(ch.edits[other.key] || {}), date: s.date || "" };
    ch.edits[key] = { ...(ch.edits[key] || {}), date: date || "" };
    return other ? `Swapped: "${other.en.slice(0, 60)}…" moved to ${s.date || "the reserve"}.` : "";
  });
}
export async function editWords(key, en, ar) {
  return mutateSeeds((ch) => {
    if (!findKey(ch, key)) throw new Error("That seed was not found.");
    ch.edits[key] = { ...(ch.edits[key] || {}), en: clean(en, 1200), ar: clean(ar, 1200) };
  });
}
export async function replacePicture(key, file) {
  return mutateSeeds((ch) => {
    if (!findKey(ch, key)) throw new Error("That seed was not found.");
    ch.edits[key] = { ...(ch.edits[key] || {}), art: file };
  });
}
export async function restorePicture(key) {
  return mutateSeeds((ch) => { const ed = { ...(ch.edits[key] || {}) }; delete ed.art; ch.edits[key] = ed; });
}
// New seeds after the year: they go on the day after the last one, or on the day Samadhi picks.
export async function addSeed({ en, ar, date, file }) {
  if (!clean(en)) throw new Error("Please type the English saying.");
  return mutateSeeds((ch) => {
    const day = date && validDate(date) ? date : addDays(lastDate(ch) || seedDay(), 1);
    if (allSeeds(ch).some((x) => x.date === day)) throw new Error(`${day} already has a seed. Leave the date empty to add it after the last one.`);
    const key = "a" + Date.now().toString(36) + "-" + randomBytes(2).toString("hex");
    ch.added.push({ key, n: null, date: day, title: { en: "", ar: "" }, en: clean(en, 1200), ar: clean(ar, 1200), art: file, addedAt: new Date().toISOString() });
    return day;
  });
}
