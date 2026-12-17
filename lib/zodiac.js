// THE ZODIAC FREQUENCY · تردد الأبراج (Samadhi, Dec 17 2026): a special album inside the existing music.
// The words and settings live in App Storage under "zodiac/", apart from everything else; the songs stay
// in the one Player (lib/songs.js) and are only referenced here by their id, so no recording is ever copied.
// Pictures come from Samadhi (made in Grok) and are kept under "zodiac/files/".
import { randomBytes } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { getStore } from "./store.js";
import { sniffMedia } from "./wisdomwell.js";
import { setPrivateSongs } from "./songs.js";
import { DEFAULT_COLLECTION, defaultEntries, SECTION_KEYS, t } from "./zodiac-content.js";

const KEY = "zodiac/collection.json";
const FILE_PREFIX = "zodiac/files/";
export const ZODIAC_GENRE = { id: "the-zodiac-frequency", name: "The Zodiac Frequency" };
export const STATUSES = { draft: "Draft (only you)", soon: "Coming soon (shown without a song)", published: "Published" };
const IMAGE_TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const clean = (v, max = 4000) => String(v ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max);

// ---------------- storage ----------------
function merged(stored) {
  const base = { collection: JSON.parse(JSON.stringify(DEFAULT_COLLECTION)), entries: defaultEntries() };
  if (!stored) return base;
  const collection = { ...base.collection, ...(stored.collection || {}) };
  const byKey = new Map((Array.isArray(stored.entries) ? stored.entries : []).map((x) => [x.key, x]));
  const entries = base.entries.map((d) => {
    const s = byKey.get(d.key);
    if (!s) return d;
    return { ...d, ...s, sections: { ...d.sections, ...(s.sections || {}) } };
  }).sort((a, b) => a.order - b.order);
  return { collection, entries };
}
let cache = null, cachedAt = 0;
export async function loadZodiac({ force = false } = {}) {
  if (!force && cache && Date.now() - cachedAt < 20_000) return JSON.parse(JSON.stringify(cache));
  const store = await getStore();
  let stored = null;
  if (store) {
    try { const b = await store.getBytes(KEY); stored = b ? JSON.parse(b.toString("utf8")) : null; }
    catch (err) { console.error("Could not read the Zodiac Frequency:", err.message); if (cache) return JSON.parse(JSON.stringify(cache)); }
  }
  cache = merged(stored); cachedAt = Date.now();
  return JSON.parse(JSON.stringify(cache));
}
// Every change starts from what is stored now, and the old version is kept as a backup first.
export async function mutateZodiac(fn) {
  const store = await getStore();
  if (!store) throw new Error("App Storage is not set up, so nothing can be saved yet.");
  const data = await loadZodiac({ force: true });
  const result = await fn(data);
  const old = await store.getBytes(KEY).catch(() => null);
  if (old) await store.putBytes("zodiac/backup.json", old);
  data.entries.sort((a, b) => a.order - b.order).forEach((x, i) => { x.order = i + 1; });
  await store.putBytes(KEY, Buffer.from(JSON.stringify({ version: 1, saved: new Date().toISOString(), ...data }, null, 1)));
  cache = data; cachedAt = Date.now();
  return result;
}

// ---------------- pictures ----------------
function run(cmd, args) {
  return new Promise((resolve, reject) => execFile(cmd, args, { timeout: 60_000 }, (err) => (err ? reject(err) : resolve())));
}
// Grok pictures are large; keep a light WebP (1400 px at most) when ffmpeg can make one, otherwise the original.
async function lighten(bytes, ext) {
  let dir = "";
  try {
    dir = await mkdtemp(path.join(tmpdir(), "zodiac-art-"));
    const src = path.join(dir, "in." + ext), out = path.join(dir, "out.webp");
    await writeFile(src, bytes);
    await run("ffmpeg", ["-nostdin", "-hide_banner", "-loglevel", "error", "-i", src, "-vf", "scale='min(1400,iw)':-2", "-quality", "82", "-y", out]);
    const small = await readFile(out);
    return small.length > 1000 && small.length < bytes.length ? { bytes: small, ext: "webp" } : { bytes, ext };
  } catch { return { bytes, ext }; }
  finally { if (dir) await rm(dir, { recursive: true, force: true }).catch(() => {}); }
}
export async function saveZodiacArt(bytes, originalName = "") {
  const ext = sniffMedia(bytes);
  if (!IMAGE_TYPES[ext]) throw new Error(`${originalName || "That file"} is not a JPG, PNG or WebP picture.`);
  if (bytes.length > 15 * 1024 * 1024) throw new Error(`${originalName || "That picture"} is too large (15 MB at most).`);
  const light = await lighten(Buffer.from(bytes), ext);
  const store = await getStore();
  if (!store) throw new Error("App Storage is not set up, so nothing can be saved yet.");
  const key = `${FILE_PREFIX}${randomBytes(8).toString("hex")}.${light.ext}`;
  await store.putBytes(key, light.bytes);
  return { key, name: clean(originalName, 120).split(/[\\/]/).pop() || "picture", size: light.bytes.length };
}
export async function deleteZodiacFiles(keys) {
  const store = await getStore();
  if (!store) return;
  for (const key of keys) if (typeof key === "string" && /^zodiac\/files\/[a-f0-9]{16}\.(jpg|png|webp)$/.test(key)) await store.del(key).catch(() => {});
}
const fileCache = new Map();
export async function readZodiacFile(name) {
  if (!/^[a-f0-9]{16}\.(jpg|png|webp)$/.test(name)) return null;
  if (fileCache.has(name)) return fileCache.get(name);
  const store = await getStore();
  if (!store) return null;
  const bytes = await store.getBytes(FILE_PREFIX + name);
  if (!bytes) return null;
  const file = { bytes, type: IMAGE_TYPES[name.split(".").pop()] };
  if (fileCache.size > 60) fileCache.delete(fileCache.keys().next().value);
  fileCache.set(name, file);
  return file;
}
export const artUrl = (f) => (f?.key ? "/zodiac-media/" + f.key.slice(FILE_PREFIX.length) : "");
// Samadhi's Grok pictures (Dec 17 2026) ship with the site; a picture uploaded in the owner area replaces one.
const BUILT_IN = new Set(["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces", "one-universe"]);
export const entryArt = (x) => artUrl(x.art) || (BUILT_IN.has(x.key) && !x.noArt ? `/images/zodiac/${x.key}.webp` : "");
export const wheelArt = (c) => artUrl(c.wheelArt) || (c.noWheelArt ? "" : "/images/zodiac/wheel.webp");

// ---------------- words ----------------
// Which side of a text to show. Visitors see only approved words; the owner preview shows drafts, marked.
export function pick(field, lang = "en", owner = false) {
  const f = field || t();
  const en = f.en && (f.showEn || owner) ? { text: f.en, draft: !f.showEn, lang: "en" } : null;
  const ar = f.ar && (f.showAr || owner) ? { text: f.ar, draft: !f.showAr, lang: "ar" } : null;
  return (lang === "ar" ? ar || en : en) || null;
}
export const sectionKeys = SECTION_KEYS;

// ---------------- signs and dates ----------------
export function signFor(month, day) {
  const m = Number(month), d = Number(day);
  if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
  const v = m * 100 + d;
  return defaultEntries().filter((x) => x.kind === "sign").find((x) => {
    const a = x.from[0] * 100 + x.from[1], b = x.to[0] * 100 + x.to[1];
    return a <= b ? v >= a && v <= b : v >= a || v <= b;
  })?.key || null;
}
const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_AR = ["كانون الثاني (يناير)", "شباط (فبراير)", "آذار (مارس)", "نيسان (أبريل)", "أيار (مايو)", "حزيران (يونيو)", "تموز (يوليو)", "آب (أغسطس)", "أيلول (سبتمبر)", "تشرين الأول (أكتوبر)", "تشرين الثاني (نوفمبر)", "كانون الأول (ديسمبر)"];
export const monthNames = (lang) => (lang === "ar" ? MONTHS_AR : MONTHS_EN);
export function datesText(x, lang = "en") {
  if (!x.from || !x.to) return "";
  const M = monthNames(lang);
  return lang === "ar" ? `${x.from[1]} ${M[x.from[0] - 1]} – ${x.to[1]} ${M[x.to[0] - 1]}` : `${M[x.from[0] - 1]} ${x.from[1]} – ${M[x.to[0] - 1]} ${x.to[1]}`;
}

// ---------------- songs ----------------
const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, " ").trim();
// The song of an entry: the one Samadhi chose, or else a song in "The Zodiac Frequency" with the same title.
export function songOf(x, songs) {
  if (x.songId) { const s = songs.find((y) => y.id === x.songId && y.audio); if (s) return s; }
  const title = norm(x.song?.en);
  // "CATCH ME IF YOU CAN" also finds "ARIES - CATCH ME IF YOU CAN", the way the album's Suno titles are written.
  const sign = norm(x.name?.en);
  return title ? songs.find((y) => y.genre === ZODIAC_GENRE.id && y.audio && [title, `${sign} ${title}`].includes(norm(y.title))) || null : null;
}
export const isPublicEntry = (data, x) => Boolean(data.collection.published) && (x.status === "published" || x.status === "soon");
// Songs filed under "The Zodiac Frequency" stay off the public Player until their sign is published.
export function hiddenZodiacSongIds(data, songs) {
  const shown = new Set();
  if (data.collection.published) for (const x of data.entries) if (x.status === "published") { const s = songOf(x, songs); if (s) shown.add(s.id); }
  return new Set(songs.filter((s) => s.genre === ZODIAC_GENRE.id && !shown.has(s.id)).map((s) => s.id));
}
// Until the collection is read, every song in "The Zodiac Frequency" counts as unpublished.
setPrivateSongs((songs) => (cache ? hiddenZodiacSongIds(cache, songs) : new Set(songs.filter((s) => s.genre === ZODIAC_GENRE.id).map((s) => s.id))));

// For the Music page's "Zodiac Music" button.
export const zodiacIsOpen = () => Boolean(cache?.collection?.published);
