// Guest recordings remain in a private namespace until an authenticated owner approves them.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import os from "node:os";
import path from "node:path";
import { getStore } from "./store.js";
import { readBody, parseForm, one } from "./forms.js";
import { refreshSongs, prepareSongAudio, approveCommunitySong, songRequestLimit } from "./songs.js";
import { newId, forgetMedia } from "./posts.js";
import { renderMusicExtra } from "./pages.js";
import { guestSongForm, guestSongThanks } from "./song-share-pages.js";
import { checkSubmissionText, listenAndCheck } from "./song-check.js";
import { withStoreTransaction, stageMedia, deferMediaDeletion, afterMetadataCommit, flushMediaCleanup, inMetadataTransaction } from "./metadata.js";
import { handleAudioUploads } from "./song-uploads.js";
import { uploadFailure } from "./song-upload-records.js";

const INDEX = "site/song-submissions.json", QUOTAS = "site/song-share-limits.json";
const DAY = 86_400_000, COOKIE = "sl_song_guest";
const run = promisify(execFile);
let operations = Promise.resolve();
const listeningJobs = new Set();
let activeUploads = 0;
function serial(fn) {
  if (inMetadataTransaction()) return fn();
  const result = operations.then(async () => withStoreTransaction(await store(), fn));
  operations = result.catch(() => {});
  return result;
}
async function store() {
  const s = await getStore();
  if (!s) throw new Error("Song sharing is temporarily unavailable. Please try again later.");
  return s;
}
async function read(key, fallback) {
  const bytes = await (await store()).getBytes(key);
  return bytes ? JSON.parse(bytes.toString("utf8")) : fallback;
}
const save = async (key, value) => (await store()).putBytes(key, Buffer.from(JSON.stringify(value)));
function sign(value) {
  const secret = process.env.SESSION_SECRET || process.env.OWNER_PASSWORD;
  if (!secret) throw new Error("Song sharing is temporarily unavailable.");
  return createHmac("sha256", secret).update(value).digest("hex");
}
function equal(a, b) {
  return typeof a === "string" && typeof b === "string" && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
}
function identity(req) {
  const raw = String(req.headers.cookie || "").split(/;\s*/).find((p) => p.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1) || "";
  const [id, mac] = raw.split(".");
  if (id && /^[a-f0-9]{32}$/.test(id) && equal(mac, sign(id))) return { id, cookie: "" };
  const fresh = randomBytes(16).toString("hex");
  const secure = req.socket?.encrypted || String(req.headers["x-forwarded-proto"] || "").split(",")[0] === "https";
  return { id: fresh, cookie: `${COOKIE}=${fresh}.${sign(fresh)}; Path=/music; HttpOnly; SameSite=Lax; Max-Age=2592000${secure ? "; Secure" : ""}` };
}
function tokenFor(id) {
  const value = `${Date.now() + 2 * 60 * 60_000}.${randomBytes(12).toString("hex")}`;
  return `${value}.${sign(id + "." + value)}`;
}
function checkToken(id, token) {
  const [expiry, nonce, mac] = String(token || "").split(".");
  return /^\d{13}$/.test(expiry || "") && /^[a-f0-9]{24}$/.test(nonce || "") &&
    Number(expiry) > Date.now() && Number(expiry) < Date.now() + 2 * 60 * 60_000 + 1000 &&
    equal(mac, sign(id + "." + expiry + "." + nonce));
}
const client = (req) => String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim().slice(0, 128);
function sameOrigin(req) {
  try { return new URL(req.headers.origin || req.headers.referer || "").host === req.headers.host; } catch { return false; }
}
function failure(message, status = 400) { return Object.assign(new Error(message), { status }); }
async function reserve(req, id, token) {
  return serial(async () => {
    const now = Date.now(), key = sign("upload:" + token);
    const quota = await read(QUOTAS, { attempts: [] });
    quota.attempts = quota.attempts.filter((r) => now - r.at < DAY);
    const existing = quota.attempts.find((r) => r.key === key);
    if (existing) {
      const submission = (await read(INDEX, { submissions: [] })).submissions.find((s) => s.key === key);
      if (submission) return { key, complete: true };
      throw failure("This upload was already started. Please wait for it to finish or reload the form before trying again.", 409);
    }
    const ip = sign("ip:" + client(req)), browser = sign("browser:" + id);
    if (quota.attempts.filter((r) => r.ip === ip || r.browser === browser).length >= 3) {
      throw failure("You can share up to 3 songs in 24 hours. Please try again tomorrow.", 429);
    }
    quota.attempts.push({ key, ip, browser, at: now });
    await save(QUOTAS, quota);
    return { key, complete: false };
  });
}
async function validAudio(file) {
  const bytes = await prepareSongAudio(file);
  const dir = await mkdtemp(path.join(os.tmpdir(), "samadhi-shared-song-"));
  try {
    const filePath = path.join(dir, "recording.mp3");
    await writeFile(filePath, bytes);
    const { stdout } = await run("ffprobe", ["-v", "error", "-protocol_whitelist", "file,pipe", "-show_entries", "format=duration:stream=codec_name,codec_type", "-of", "json", filePath], { timeout: 15000, maxBuffer: 65536 });
    const info = JSON.parse(stdout);
    if (!(Number(info.format?.duration) > 0) || !info.streams?.some((s) => s.codec_type === "audio" && s.codec_name === "mp3")) throw new Error("invalid audio");
    return bytes;
  } catch {
    throw failure("This recording could not be read as valid MP3 or WAV audio. Please check the file and try again.");
  } finally { await rm(dir, { recursive: true, force: true }); }
}
export async function validateSharedSongFields(fields) {
  if (one(fields.website)) throw failure("This submission could not be accepted.");
  const title = String(one(fields.title)).trim(), name = String(one(fields.name)).trim();
  const genre = String(one(fields.genre)).trim(), email = String(one(fields.email)).trim(), note = String(one(fields.note)).trim();
  if (!title || title.length > 160) throw failure("Enter a song title of 1–160 characters.");
  if (!name || name.length > 100) throw failure("Enter your name (up to 100 characters).");
  if (note.length > 500) throw failure("The short note must be at most 500 characters.");
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) throw failure("Enter a valid email address or leave it empty.");
  if (one(fields.rights) !== "1") throw failure("Please confirm that you have the right to share this song and that it meets the content rules.");
  if (!(await refreshSongs({ force: true })).genres.some((g) => g.id === genre)) throw failure("Choose an available genre.");
  return { title, name, genre, email, note };
}
export async function saveStoredSubmission(fields, key, { id, audio }) {
  const values = await validateSharedSongFields(fields);
  const s = await store();
  if (!await s.exists(audio)) throw failure("The prepared recording is not yet stored.", 503);
  await serial(async () => {
    const state = await read(INDEX, { submissions: [] });
    if (state.submissions.some(entry => entry.key === key)) return;
    const check = { text: checkSubmissionText(values), listen: { status: "waiting" } };
    state.submissions.push({ id, key, ...values, audio, status: "pending", check, created: new Date().toISOString() });
    await save(INDEX, state);
    afterMetadataCommit(() => {
      // Existing optional words check; no AI is needed for upload/conversion.
      Promise.resolve().then(() => s.getBytes(audio)).then(bytes => { if (bytes) listenLater(id, bytes); })
        .catch(() => console.error("Stored song words check deferred."));
    });
  });
  return { redirect: "/music/share/thanks" };
}
async function submit(fields, files, key) {
  const { title, name, genre, email, note } = await validateSharedSongFields(fields);
  if (files.audio?.length !== 1) throw failure("Choose one MP3 or WAV recording.");
  const bytes = await validAudio(files.audio[0]);
  const id = newId(), audio = `song-submissions/audio/${id}.mp3`, s = await store();
  await stageMedia(s, audio);
  await s.putBytes(audio, bytes);
  try {
    await serial(async () => {
      if (!(await refreshSongs({ force: true })).genres.some((g) => g.id === genre)) throw failure("This genre changed while the recording was prepared. Choose an available genre and try again.");
      const state = await read(INDEX, { submissions: [] });
      // The automatic words check: it only marks the song for Samadhi, it never decides.
      const check = { text: checkSubmissionText({ title, name, note }), listen: { status: "waiting" } };
      state.submissions.push({ id, key, title, name, genre, email, note, audio, status: "pending", check, created: new Date().toISOString() });
      await save(INDEX, state);
    });
  } catch (err) {
    // Only discard when a successful read proves an ambiguous index write did not reference it.
    try {
      const state = await read(INDEX, { submissions: [] });
      if (!state.submissions.some((entry) => entry.id === id)) await s.del(audio);
    } catch { /* preserve potentially referenced private audio for a safe retry */ }
    throw err;
  }
  listenLater(id, bytes);
}
// Listening runs after the guest is thanked, so they never wait for it. If the server sleeps first,
// Samadhi can run it from the waiting list ("Listen for words").
function listenLater(id, bytes, run = listenAndCheck) {
  const job = new Promise((resolve) => setTimeout(resolve, 50))
    .then(() => saveListening(id, bytes, run))
    .catch((err) => console.error("Song listening check failed:", err.message));
  listeningJobs.add(job);
  job.finally(() => listeningJobs.delete(job));
}
// A fixture reset must not race a deferred check left by the preceding test.
export async function settleSongChecksForTests() {
  while (listeningJobs.size) await Promise.all([...listeningJobs]);
  await operations;
}
async function saveListening(id, bytes, run = listenAndCheck) {
  const listen = await run(bytes);
  await serial(async () => {
    const state = await read(INDEX, { submissions: [] }), entry = state.submissions.find((s) => s.id === id);
    if (!entry || entry.status !== "pending") return;
    entry.check = { ...(entry.check || { text: checkSubmissionText(entry) }), listen: { ...listen, at: new Date().toISOString() } };
    await save(INDEX, state);
  });
  return listen;
}
export async function listenToSubmission(id, run = listenAndCheck) {
  const entry = (await waitingSongSubmissions()).find((s) => s.id === id);
  if (!entry) return "This submission has already been reviewed.";
  const bytes = await (await store()).getBytes(entry.audio);
  if (!bytes) throw failure("The private recording could not be read.", 503);
  const listen = await saveListening(id, bytes, run);
  return listen.status === "done" ? (listen.found.length ? "Listened: words to check were found." : "Listened: no bad words were heard.") : listen.note;
}
export async function waitingSongSubmissions() {
  const state = await read(INDEX, { submissions: [] });
  return state.submissions.filter((s) => s.status === "pending");
}
export async function readSubmissionAudio(id) {
  const entry = (await waitingSongSubmissions()).find((s) => s.id === id);
  return entry ? (await store()).getBytes(entry.audio) : null;
}
export async function decideSongSubmission(id, action) {
  if (!["approve", "reject"].includes(action)) throw failure("Choose Approve or Reject.");
  if (!/^[a-f0-9]{12}$/.test(id)) throw failure("That submission reference is not valid.");
  // Persist the public-copy cleanup intent BEFORE the approval transaction/copy.
  // It survives a rolled-back transaction or an interrupted server.
  if (action === "approve") await stageMedia(await store(), `media/${id}.mp3`);
  return serial(async () => {
    const state = await read(INDEX, { submissions: [] }), entry = state.submissions.find((s) => s.id === id);
    if (!entry) return "This submission has already been reviewed.";
    if (entry.status === "approved") return "This song has already been approved.";
    const s = await store();
    if (action === "reject") {
      const audio = `media/${entry.id}.mp3`;
      if ((await refreshSongs({ force: true })).songs.some((song) => song.submissionId === entry.id)) {
        throw failure("This song was already approved. Manage it from the Songs list.", 409);
      }
      if (s.metadata) {
        await deferMediaDeletion(s, [entry.audio, audio]);
        afterMetadataCommit(async () => { forgetMedia(audio); await flushMediaCleanup(s); });
      } else {
        await s.del(entry.audio);
        await s.del(audio); forgetMedia(audio);
      }
      state.submissions = state.submissions.filter((item) => item.id !== id);
      await save(INDEX, state);
      return s.metadata ? "Song rejected. Private details removed; storage cleanup is queued safely." : "Song rejected. Its recording and private contact details were deleted.";
    }
    const publicAudio = `media/${entry.id}.mp3`;
    const alreadyPublished = (await refreshSongs({ force: true })).songs.some((song) => song.submissionId === entry.id);
    if (!alreadyPublished) {
      const bytes = await s.getBytes(entry.audio);
      if (!bytes) throw failure("The private recording could not be read. Nothing was approved.", 503);
      await s.putBytes(publicAudio, bytes);
      await approveCommunitySong(entry, publicAudio);
    }
    // No email/name/contact index is ever passed into the public catalogue.
    if (s.metadata) {
      await deferMediaDeletion(s, [entry.audio]);
      afterMetadataCommit(() => flushMediaCleanup(s));
    } else await s.del(entry.audio);
    entry.status = "approved"; entry.audio = ""; entry.reviewed = new Date().toISOString();
    await save(INDEX, state);
    return "Song approved. It is now in Songs from the Community.";
  });
}
export async function handleSongSharing(req, res, pathname, send) {
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
  const json = (status, body) => send(res, status, JSON.stringify(body), "application/json; charset=utf-8", headers);
  const wantsJson = /application\/json/.test(req.headers.accept || "");
  let who, fields = {}, uploadSlot = false;
  try {
    who = identity(req);
    if (who.cookie) headers["Set-Cookie"] = who.cookie;
    if (pathname.startsWith("/music/share/uploads/")) {
      if (!sameOrigin(req)) throw failure("Please submit songs from this website.", 403);
      return handleAudioUploads(req, res, pathname,
        (r, status, body, type, extra) => send(r, status, body, type, { ...headers, ...extra }), {
          principal: "guest:" + who.id,
          checkGuestToken: token => {
            if (!checkToken(who.id, token)) throw uploadFailure("This form expired. Reload it, reselect the same recording and retry to resume.", 403, true);
          },
          reserve: async token => {
            try { return (await reserve(req, who.id, token)).key; }
            catch (error) {
              if ([409, 429].includes(error.status)) throw uploadFailure(error.message, error.status);
              throw error;
            }
          },
          validateGuest: validateSharedSongFields, persistGuest: saveStoredSubmission,
        });
    }
    if (req.method === "GET" && pathname === "/music/share/thanks") {
      return send(res, 200, renderMusicExtra({ title: "Thank you for sharing", main: guestSongThanks(), canonical: pathname }), undefined, headers);
    }
    if (req.method === "GET" && pathname === "/music/share") {
      const { genres } = await refreshSongs();
      return send(res, 200, renderMusicExtra({ title: "Share your song", main: guestSongForm({ genres, token: tokenFor(who.id) }), canonical: pathname }), undefined, headers);
    }
    if (req.method !== "POST" || pathname !== "/music/share") return send(res, 405, "Method not allowed.", "text/plain", headers);
    if (!sameOrigin(req)) throw failure("Please submit songs from this website.", 403);
    if (activeUploads >= 1) throw failure("Another recording is being prepared. Please try again in a few moments.", 503);
    activeUploads++; uploadSlot = true;
    // AJAX sends the form token in a header too, allowing rejection before buffering audio.
    const earlyToken = req.headers["x-song-token"];
    let reservation;
    if (earlyToken) {
      if (!checkToken(who.id, earlyToken)) throw failure("This form expired. Please reload it and try again.", 403);
      reservation = await reserve(req, who.id, earlyToken);
    }
    if (!reservation?.complete) {
      let files;
      ({ fields, files } = parseForm(req.headers["content-type"], await readBody(req, songRequestLimit)));
      if (!checkToken(who.id, one(fields.token))) throw failure("This form expired. Please reload it and try again.", 403);
      if (earlyToken && earlyToken !== one(fields.token)) throw failure("The upload reference did not match the form.", 403);
      reservation ||= await reserve(req, who.id, one(fields.token));
      if (!reservation.complete) await submit(fields, files, reservation.key);
    }
    if (wantsJson) return json(200, { ok: true, redirect: "/music/share/thanks" });
    return send(res, 303, "", "text/plain", { ...headers, Location: "/music/share/thanks" });
  } catch (err) {
    const status = err.code === "TOO_LARGE" ? 413 : err.status || 400;
    const message = status === 413 ? "Choose an MP3 up to 30 MB or WAV up to 150 MB." : err.message;
    if (status === 429) headers["Retry-After"] = "86400";
    if (wantsJson) return json(status, { ok: false, error: message, ...(who ? { token: tokenFor(who.id) } : {}) });
    const { genres } = await refreshSongs().catch(() => ({ genres: [] }));
    return send(res, status, renderMusicExtra({ title: "Share your song", main: guestSongForm({ genres, message, values: fields, token: who ? tokenFor(who.id) : "" }), canonical: "/music/share" }), undefined, headers);
  } finally { if (uploadSlot) activeUploads--; }
}
