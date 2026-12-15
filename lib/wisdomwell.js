// The Well of Wisdom (Samadhi, Dec 15, 2026): one collection of Samadhi's quotations, entered once and used
// everywhere: the Well, Daily Wisdom, the gallery, downloads, sharing, and later the Mirror of the Soul,
// books, calendars and social exports (all read /api/wisdom.json or the functions below).
// The words, artwork, videos and narration are made by Samadhi with ChatGPT and uploaded by him on
// /owner/wisdom. Text and files live in the site's App Storage under "wisdom/", apart from every other
// part of the site, so nothing else is touched and nothing here is cleaned away by other tools.
import { randomBytes } from "node:crypto";
import zlib from "node:zlib";
import { getStore } from "./store.js";

const KEY = "wisdom/well.json";
const FILE_PREFIX = "wisdom/files/";
export const STATUSES = ["draft", "published", "hidden"];
export const COLLECTIONS = ["Whispers of the Soul", "The Ancient Wisdom", "The Divine Within", "The Human Heart", "The Garden of Awakening"];
// The batch file's columns, in the order the asset specification gives them.
export const COLUMNS = ["id", "status", "publish_date", "collection", "category", "keywords", "title_en", "title_ar", "quote_en", "quote_ar",
  "interpretation_en", "interpretation_ar", "reflection_en", "reflection_ar", "signature", "landscape", "portrait",
  "video_landscape", "video_portrait", "narration_en", "narration_ar"];
export const FILE_SLOTS = {
  landscape: { kind: "image", label: "Landscape artwork (1920 × 1080)" },
  portrait: { kind: "image", label: "Portrait artwork (1080 × 1920)" },
  video_landscape: { kind: "video", label: "Landscape video (MP4)" },
  video_portrait: { kind: "video", label: "Portrait video (MP4)" },
  narration_en: { kind: "audio", label: "English narration" },
  narration_ar: { kind: "audio", label: "Arabic narration" },
};
const LIMITS = { image: 12 * 1024 * 1024, audio: 10 * 1024 * 1024, video: 30 * 1024 * 1024 };
export const MEDIA_TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", mp3: "audio/mpeg", m4a: "audio/mp4", ogg: "audio/ogg", wav: "audio/wav", mp4: "video/mp4" };

const clean = (v, max) => String(v ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max);
export const validId = (id) => /^WOW-\d{4,6}$/.test(String(id || ""));
const nowIso = () => new Date().toISOString();

// ---------------- storage ----------------
let cache = null, cachedAt = 0;
export async function loadWell({ force = false } = {}) {
  if (!force && cache && Date.now() - cachedAt < 20_000) return cache;
  const store = await getStore();
  if (!store) return cache || { entries: [], ok: false };
  try {
    const b = await store.getBytes(KEY);
    const data = b ? JSON.parse(b.toString("utf8")) : { entries: [] };
    cache = { entries: Array.isArray(data.entries) ? data.entries : [], ok: true };
  } catch (err) {
    console.error("Could not read the Well of Wisdom:", err.message);
    cache = cache || { entries: [], ok: false };
  }
  cachedAt = Date.now();
  return cache;
}
async function saveWell(entries) {
  const store = await getStore();
  if (!store) throw new Error("App Storage is not set up, so nothing can be saved yet.");
  const sorted = [...entries].sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));
  await store.putBytes(KEY, Buffer.from(JSON.stringify({ version: 1, entries: sorted }, null, 1)));
  cache = { entries: sorted, ok: true }; cachedAt = Date.now();
}
// Every change starts from what is stored now, never from an old copy.
export async function mutateWell(fn) {
  const { entries } = await loadWell({ force: true });
  const copy = entries.map((e) => JSON.parse(JSON.stringify(e)));
  const result = await fn(copy);
  await saveWell(copy);
  return result;
}

export function nextId(entries) {
  const max = entries.reduce((m, e) => Math.max(m, Number(String(e.id).slice(4)) || 0), 0);
  return "WOW-" + String(max + 1).padStart(4, "0");
}

// ---------------- one entry from form fields or a batch row ----------------
const pair = (row, base, max) => ({ en: clean(row[`${base}_en`], max), ar: clean(row[`${base}_ar`], max) });
export function entryFromRow(row, existing = null) {
  const id = clean(row.id, 12).toUpperCase();
  if (!validId(id)) throw new Error(`"${row.id || "(empty)"}" is not a valid ID. Use the form WOW-0001.`);
  const status = STATUSES.includes(clean(row.status, 12).toLowerCase()) ? clean(row.status, 12).toLowerCase() : "draft";
  const date = clean(row.publish_date, 10);
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`${id}: the publish date must look like 2026-12-20.`);
  const e = {
    id, status, publish_date: date,
    collection: clean(row.collection, 80), category: clean(row.category, 60).toLowerCase(),
    keywords: clean(row.keywords, 400).split(/[;,،]/).map((k) => k.trim()).filter(Boolean).slice(0, 20),
    title: pair(row, "title", 160), quote: pair(row, "quote", 900), interpretation: pair(row, "interpretation", 2400),
    reflection: pair(row, "reflection", 900), signature: clean(row.signature, 60) || "Samadhi",
    files: existing?.files ? { ...existing.files } : {},
    created: existing?.created || nowIso(), updated: nowIso(),
  };
  if (!e.quote.en && !e.quote.ar) throw new Error(`${id}: a quotation needs its words in English or Arabic.`);
  return e;
}
export function entryToRow(e) {
  const row = { id: e.id, status: e.status, publish_date: e.publish_date || "", collection: e.collection || "", category: e.category || "",
    keywords: (e.keywords || []).join(";"), signature: e.signature || "Samadhi" };
  for (const base of ["title", "quote", "interpretation", "reflection"]) { row[`${base}_en`] = e[base]?.en || ""; row[`${base}_ar`] = e[base]?.ar || ""; }
  for (const slot of Object.keys(FILE_SLOTS)) row[slot] = e.files?.[slot]?.name || "";
  return row;
}

// ---------------- CSV (RFC 4180) ----------------
export function parseCsv(text) {
  const s = String(text).replace(/^﻿/, "");
  const rows = []; let row = [], field = "", q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((x) => x !== "")) rows.push(row);
  if (!rows.length) return [];
  const head = rows[0].map((h) => h.trim().toLowerCase());
  return rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}
const csvCell = (v) => { const t = String(v ?? ""); return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
export function toCsv(entries) {
  return "﻿" + [COLUMNS.join(","), ...entries.map((e) => { const r = entryToRow(e); return COLUMNS.map((c) => csvCell(r[c])).join(","); })].join("\r\n") + "\r\n";
}
export function toJson(entries) { return JSON.stringify({ wisdom: entries.map(entryToRow) }, null, 2); }
export function rowsFromJson(text) {
  const data = JSON.parse(String(text).replace(/^﻿/, ""));
  const list = Array.isArray(data) ? data : Array.isArray(data.wisdom) ? data.wisdom : Array.isArray(data.entries) ? data.entries : [];
  return list.map((o) => {
    if (o && typeof o.title === "object") { // our own fuller shape
      const r = { ...o, keywords: (o.keywords || []).join?.(";") ?? o.keywords };
      for (const base of ["title", "quote", "interpretation", "reflection"]) { r[`${base}_en`] = o[base]?.en; r[`${base}_ar`] = o[base]?.ar; }
      return r;
    }
    return o;
  });
}

// ---------------- reading a ZIP (stored or deflated), without outside packages ----------------
export function readZip(buf) {
  const b = Buffer.from(buf);
  let eocd = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (b.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("That file is not a ZIP.");
  const count = b.readUInt16LE(eocd + 10);
  let p = b.readUInt32LE(eocd + 16);
  const out = new Map();
  for (let n = 0; n < count; n++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error("The ZIP looks damaged.");
    const method = b.readUInt16LE(p + 10), csize = b.readUInt32LE(p + 20), usize = b.readUInt32LE(p + 24);
    const nlen = b.readUInt16LE(p + 28), xlen = b.readUInt16LE(p + 30), clen = b.readUInt16LE(p + 32), local = b.readUInt32LE(p + 42);
    const name = b.toString("utf8", p + 46, p + 46 + nlen);
    p += 46 + nlen + xlen + clen;
    if (name.endsWith("/") || name.startsWith("__MACOSX/") || /(^|\/)\./.test(name)) continue;
    if (usize > 40 * 1024 * 1024) throw new Error(`${name} is too large.`);
    const start = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28);
    const raw = b.subarray(start, start + csize);
    const data = method === 0 ? Buffer.from(raw) : method === 8 ? zlib.inflateRawSync(raw) : null;
    if (!data) throw new Error(`${name} uses a ZIP setting this site cannot open. Please zip it again.`);
    out.set(name, data);
  }
  return out;
}

// ---------------- files ----------------
export function sniffMedia(bytes) {
  const b = Buffer.from(bytes);
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8) return "jpg";
  if (b.toString("latin1", 1, 4) === "PNG") return "png";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "webp";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WAVE") return "wav";
  if (b.toString("latin1", 0, 4) === "OggS") return "ogg";
  if (b.toString("latin1", 0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return "mp3";
  if (b.toString("latin1", 4, 8) === "ftyp") return /^(M4A |M4B )/.test(b.toString("latin1", 8, 12)) ? "m4a" : "mp4";
  return null;
}
const KIND_OF = { jpg: "image", png: "image", webp: "image", mp3: "audio", m4a: "audio", ogg: "audio", wav: "audio", mp4: "video" };
export async function saveWisdomFile(slot, bytes, originalName = "") {
  const want = FILE_SLOTS[slot]?.kind;
  if (!want) throw new Error("Unknown file place.");
  const ext = sniffMedia(bytes);
  if (!ext || KIND_OF[ext] !== want) throw new Error(`${originalName || "That file"} is not ${want === "image" ? "a JPG, PNG or WebP picture" : want === "audio" ? "an MP3, M4A, OGG or WAV recording" : "an MP4 video"}.`);
  if (bytes.length > LIMITS[want]) throw new Error(`${originalName || "That file"} is too large (${Math.round(LIMITS[want] / 1048576)} MB at most).`);
  const store = await getStore();
  if (!store) throw new Error("App Storage is not set up, so nothing can be saved yet.");
  const key = `${FILE_PREFIX}${randomBytes(8).toString("hex")}.${ext}`;
  await store.putBytes(key, Buffer.from(bytes));
  return { key, name: clean(originalName, 120).split(/[\\/]/).pop() || `${slot}.${ext}`, size: bytes.length, type: MEDIA_TYPES[ext] };
}
export async function deleteWisdomFiles(keys) {
  const store = await getStore();
  if (!store) return;
  for (const key of keys) if (typeof key === "string" && key.startsWith(FILE_PREFIX) && /^[a-z0-9/._-]+$/.test(key)) await store.del(key).catch(() => {});
}
const fileCache = new Map(); let fileCacheBytes = 0;
export async function readWisdomFile(name) {
  if (!/^[a-f0-9]{16}\.(jpg|png|webp|mp3|m4a|ogg|wav|mp4)$/.test(name)) return null;
  if (fileCache.has(name)) return fileCache.get(name);
  const store = await getStore();
  if (!store) return null;
  const bytes = await store.getBytes(FILE_PREFIX + name);
  if (!bytes) return null;
  const file = { bytes, type: MEDIA_TYPES[name.split(".").pop()] };
  if (bytes.length < 4 * 1024 * 1024) {
    fileCache.set(name, file); fileCacheBytes += bytes.length;
    while (fileCacheBytes > 48 * 1024 * 1024) { const [k, f] = fileCache.entries().next().value; fileCache.delete(k); fileCacheBytes -= f.bytes.length; }
  }
  return file;
}
const fileUrl = (f) => (f?.key ? "/wisdom-media/" + f.key.slice(FILE_PREFIX.length) : "");

// ---------------- what visitors see ----------------
export const todayIso = (d = new Date()) => new Date(d.toLocaleString("en-US", { timeZone: "America/New_York" })).toISOString().slice(0, 10);
export function isLive(e, today = todayIso()) {
  return e.status === "published" && (!e.publish_date || e.publish_date <= today) && Boolean(e.quote?.en || e.quote?.ar);
}
export function publicEntry(e) {
  const f = e.files || {};
  return { id: e.id, collection: e.collection, category: e.category, keywords: e.keywords || [], date: e.publish_date || "",
    title: e.title, quote: e.quote, interpretation: e.interpretation, reflection: e.reflection, signature: e.signature || "Samadhi",
    art: { landscape: fileUrl(f.landscape), portrait: fileUrl(f.portrait) },
    video: { landscape: fileUrl(f.video_landscape), portrait: fileUrl(f.video_portrait) },
    narration: { en: fileUrl(f.narration_en), ar: fileUrl(f.narration_ar) },
    url: "/well-of-wisdom/" + e.id.toLowerCase() };
}
export async function liveWisdom() {
  const { entries } = await loadWell();
  const today = todayIso();
  return entries.filter((e) => isLive(e, today)).map(publicEntry);
}
// The same quotation for everyone on a given day; it changes at midnight (New York time).
export function dailyPick(list, day = todayIso()) {
  if (!list.length) return null;
  const n = Math.floor(Date.parse(day + "T00:00:00Z") / 86400000);
  return list[((n * 7919) % list.length + list.length) % list.length];
}
export function related(list, entry, max = 3) {
  const kw = new Set((entry.keywords || []).map((k) => k.toLowerCase()));
  return list.filter((e) => e.id !== entry.id)
    .map((e) => ({ e, score: (e.category && e.category === entry.category ? 3 : 0) + (e.collection === entry.collection ? 1 : 0) + (e.keywords || []).filter((k) => kw.has(k.toLowerCase())).length * 2 }))
    .filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.e.id.localeCompare(b.e.id)).slice(0, max).map((x) => x.e.id);
}
export async function wisdomFeed() {
  const list = await liveWisdom();
  const daily = dailyPick(list);
  return { updated: nowIso(), today: todayIso(), daily: daily ? daily.id : null,
    wisdom: list.map((e) => ({ ...e, related: related(list, e) })) };
}

// ---------------- batch import: CSV, JSON, or the whole ZIP from ChatGPT ----------------
// Existing quotations are never overwritten unless Samadhi ticks "update".
export async function importBatch(fileName, bytes, { update = false } = {}) {
  const lower = String(fileName || "").toLowerCase();
  let rows, zipFiles = null;
  if (lower.endsWith(".zip") || (bytes[0] === 0x50 && bytes[1] === 0x4b)) {
    zipFiles = readZip(bytes);
    const sheet = [...zipFiles.keys()].find((n) => /\.csv$/i.test(n)) || [...zipFiles.keys()].find((n) => /\.json$/i.test(n));
    if (!sheet) throw new Error("The ZIP has no CSV or JSON file with the quotations.");
    rows = /\.csv$/i.test(sheet) ? parseCsv(zipFiles.get(sheet).toString("utf8")) : rowsFromJson(zipFiles.get(sheet).toString("utf8"));
  } else if (lower.endsWith(".json")) rows = rowsFromJson(Buffer.from(bytes).toString("utf8"));
  else rows = parseCsv(Buffer.from(bytes).toString("utf8"));
  if (!rows.length) throw new Error("No quotations were found in that file.");

  const report = { added: [], updated: [], skipped: [], files: 0, problems: [] };
  const byName = new Map();
  if (zipFiles) for (const [n, data] of zipFiles) byName.set(n.split("/").pop().toLowerCase(), data);
  const prepared = [];
  for (const row of rows) {
    try {
      const entry = entryFromRow(row);
      const files = {};
      for (const slot of Object.keys(FILE_SLOTS)) {
        const want = clean(row[slot], 120).split(/[\\/]/).pop();
        if (!want) continue;
        const data = byName.get(want.toLowerCase());
        if (!data) { if (zipFiles) report.problems.push(`${entry.id}: ${want} was named but is not in the ZIP.`); continue; }
        try { files[slot] = await saveWisdomFile(slot, data, want); report.files++; }
        catch (err) { report.problems.push(`${entry.id}: ${err.message}`); }
      }
      prepared.push({ entry, files });
    } catch (err) { report.problems.push(err.message); }
  }
  const orphanKeys = [];
  await mutateWell((entries) => {
    for (const { entry, files } of prepared) {
      const i = entries.findIndex((e) => e.id === entry.id);
      if (i >= 0 && !update) { report.skipped.push(entry.id); orphanKeys.push(...Object.values(files).map((f) => f.key)); continue; }
      if (i >= 0) {
        const old = entries[i];
        const merged = { ...entry, created: old.created, files: { ...old.files } };
        for (const [slot, f] of Object.entries(files)) { if (old.files?.[slot]?.key) orphanKeys.push(old.files[slot].key); merged.files[slot] = f; }
        entries[i] = merged; report.updated.push(entry.id);
      } else { entries.push({ ...entry, files }); report.added.push(entry.id); }
    }
  });
  await deleteWisdomFiles(orphanKeys);
  return report;
}
