// Community: visitors share insights, teachings, channelings, podcasts and interviews, teaching videos,
// and light language healing and activation codes. Samadhi's wish (Nov 29, 2026).
// Nothing goes on the site by itself: every share waits on the owner page until Samadhi approves it.
// Kept in storage as one small JSON file; pictures and recordings are kept as separate files, like the owner's posts.
import { createHash } from "node:crypto";
import { getStore } from "./store.js";
import { newId, saveMedia, deleteMedia } from "./posts.js";
import { youtubeId } from "./media.js";
import { one } from "./forms.js";

const FILE = "site/community.json";
const TTL = 20_000;
export const MAX_SHARE_UPLOAD = 22 * 1024 * 1024; // a picture and a recording together
const AUDIO_MAX = 20 * 1024 * 1024, PHOTO_MAX = 8 * 1024 * 1024;
const MAX_WAITING = 300; // stops the waiting list from being flooded

export const shareKinds = [
  ["insight", "Insights & Teachings", "An insight, idea or teaching from your own path."],
  ["channeling", "Channelings", "A message you received in meditation, prayer or channeling."],
  ["podcast", "Podcasts & Interviews", "A talk, podcast or interview: a link or a recording."],
  ["video", "Teaching Videos", "A teaching video on YouTube."],
  ["light-language", "Light Language", "Light language healing and activation codes: spoken, sung, signed or drawn."],
];
export const kindName = Object.fromEntries(shareKinds.map(([k, n]) => [k, n]));

let snap = { items: [], loadedAt: 0, ok: true };
let loading = null;

export async function refreshCommunity({ force = false } = {}) {
  if (!force && Date.now() - snap.loadedAt < TTL) return snap;
  if (loading) return loading;
  loading = (async () => {
    try {
      const store = await getStore();
      if (!store) { snap = { ...snap, loadedAt: Date.now(), ok: false }; return snap; }
      const bytes = await store.getBytes(FILE);
      const items = bytes ? JSON.parse(bytes.toString("utf8")) : [];
      snap = { items: Array.isArray(items) ? items : [], loadedAt: Date.now(), ok: true };
    } catch (err) {
      console.error("Could not load community shares:", err.message);
      snap = { ...snap, loadedAt: Date.now(), ok: false };
    } finally { loading = null; }
    return snap;
  })();
  return loading;
}

async function saveAll(items) {
  const store = await getStore();
  if (!store) throw new Error("App Storage is not set up");
  await store.putBytes(FILE, Buffer.from(JSON.stringify(items, null, 1)));
  snap = { items, loadedAt: Date.now(), ok: true };
}

// What visitors see: approved shares only, newest first.
export function approvedShares(kind) {
  return snap.items.filter((s) => s.status === "approved" && (!kind || s.kind === kind))
    .sort((a, b) => (b.approved || b.created || "").localeCompare(a.approved || a.created || ""));
}
export function waitingShares() { return snap.items.filter((s) => s.status === "waiting").sort((a, b) => (a.created || "").localeCompare(b.created || "")); }
export function allShares() { return [...snap.items].sort((a, b) => (b.created || "").localeCompare(a.created || "")); }
export function communityOk() { return snap.ok; }

// ---- Gentle limits so the form can't be flooded: 3 shares an hour from one place, 40 a day in all. ----
const perPlace = new Map();
let dayCount = [];
const placeId = (ip) => createHash("sha256").update("sl-community:" + ip).digest("base64url").slice(0, 16); // never stored
export function tooMany(ip) {
  const now = Date.now();
  dayCount = dayCount.filter((t) => now - t < 24 * 3600 * 1000);
  const list = (perPlace.get(placeId(ip)) || []).filter((t) => now - t < 3600 * 1000);
  return list.length >= 3 || dayCount.length >= 40;
}
function counted(ip) {
  const id = placeId(ip), now = Date.now();
  perPlace.set(id, [...(perPlace.get(id) || []).filter((t) => now - t < 3600 * 1000), now]);
  dayCount.push(now);
}
export function resetCommunityForTests() { perPlace.clear(); dayCount = []; }

const httpsOrEmpty = (v) => { const s = String(v || "").trim(); return !s || /^https:\/\/[^\s<>"]+$/.test(s) ? s : null; };
const clean = (v, max) => String(one(v) || "").replace(/\r\n/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max);

// A visitor's share. Returns nothing on success; throws an Error with a kind message otherwise.
export async function addShare(fields, files, ip) {
  if (one(fields.website2)) return; // the hidden "leave this empty" box: only robots fill it in
  if (tooMany(ip)) throw new Error("Thank you! You have shared a lot today. Please wait a while before sharing again.");
  const kind = clean(fields.kind, 30);
  if (!kindName[kind]) throw new Error("Please choose what kind of share this is.");
  const s = { id: newId(), status: "waiting", kind, created: new Date().toISOString() };
  s.name = clean(fields.name, 80);
  s.title = clean(fields.title, 140);
  s.text = clean(fields.text, 6000);
  s.contact = clean(fields.contact, 120); // private: shown only to Samadhi, never on the site
  const site = httpsOrEmpty(clean(fields.site, 300));
  if (site === null) throw new Error("Your website or social link must start with https://");
  s.site = site;
  const yt = httpsOrEmpty(clean(fields.youtube, 300));
  if (yt === null || (yt && !youtubeId(yt))) throw new Error("That YouTube link doesn't look right. Copy it from the Share button on YouTube.");
  s.youtube = yt;
  const link = httpsOrEmpty(clean(fields.link, 300));
  if (link === null) throw new Error("The podcast or interview link must start with https://");
  s.link = link;
  if (!s.name || !s.title) throw new Error("Please give your name and a title.");
  if (!one(fields.agree)) throw new Error("Please tick the box to agree to the community guidelines.");
  const audio = files.audio?.[0], photo = files.photo?.[0];
  if (audio && audio.bytes.length > AUDIO_MAX) throw new Error("That recording is too large (20 MB at most).");
  if (photo && photo.bytes.length > PHOTO_MAX) throw new Error("That picture is too large (8 MB at most).");
  const hasSomething = s.text || s.youtube || s.link || audio || photo;
  if (!hasSomething) throw new Error("Please add your words, a link, a recording or a picture.");
  if (kind === "video" && !s.youtube) throw new Error("A teaching video needs a YouTube link.");
  await refreshCommunity({ force: true });
  if (waitingShares().length >= MAX_WAITING) throw new Error("Thank you! Many shares are waiting to be read right now. Please try again in a few days.");
  const saved = [];
  try {
    if (photo) { s.photo = await saveMedia("photo", photo.bytes); saved.push(s.photo); }
    if (audio) { s.audio = await saveMedia("audio", audio.bytes); saved.push(s.audio); }
    await saveAll([s, ...snap.items]);
  } catch (err) { await deleteMedia(saved); throw err; }
  counted(ip);
}

// Samadhi's choices on the owner page.
export async function decide(id, action) {
  await refreshCommunity({ force: true });
  const item = snap.items.find((s) => s.id === id);
  if (!item) return "That share is no longer there.";
  if (action === "approve" || action === "show") {
    await saveAll(snap.items.map((s) => (s.id === id ? { ...s, status: "approved", approved: s.approved || new Date().toISOString() } : s)));
    return "Approved. It is on the Community page now.";
  }
  if (action === "hide") {
    await saveAll(snap.items.map((s) => (s.id === id ? { ...s, status: "hidden" } : s)));
    return "Hidden. It is off the site but kept.";
  }
  if (action === "decline" || action === "delete") {
    await saveAll(snap.items.filter((s) => s.id !== id));
    await deleteMedia([item.photo, item.audio]);
    return action === "decline" ? "Declined and removed." : "Deleted.";
  }
  return "";
}
