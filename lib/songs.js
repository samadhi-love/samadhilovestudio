// Songs have their own index: existing teachings, podcasts and media metadata are never rewritten.
import { spawn } from "node:child_process";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { getStore } from "./store.js";
import { newId, sniff, limits, saveMedia, forgetMedia } from "./posts.js";
import { one } from "./forms.js";
import { withStoreTransaction, inMetadataTransaction, afterMetadataCommit, recordVersion, stageMedia, deferMediaDeletion, flushMediaCleanup, requestMediaCleanup } from "./metadata.js";
import { animatedCoverKeys, resolveAnimatedCover } from "./song-cover-media.js";
import { removeLocalSongCounts } from "./song-stats.js";

const INDEX = "site/songs.json";
export const songLimits = { mp3: 30 * 1024 * 1024, wav: 150 * 1024 * 1024 };
export const songRequestLimit = 164 * 1024 * 1024;
// Samadhi (Dec 17 2026): "Songs of Wisdom" is a standing section of the Player, for the songs
// made from his wisdom sayings. Added only when missing; nothing else in the index is touched.
export const WISDOM_GENRE = { id: "songs-of-wisdom", name: "Songs of Wisdom" };
// Samadhi (Dec 17 2026): THE ZODIAC FREQUENCY album keeps its thirteen songs in this one section.
export const ZODIAC_SECTION = { id: "the-zodiac-frequency", name: "The Zodiac Frequency" };
const STANDING = [WISDOM_GENRE, ZODIAC_SECTION];
const defaults = () => ({
  version: 1, songs: [],
  genres: [...["Meditation", "Healing", "Devotional", "Uplifting"].map((name) => ({ id: name.toLowerCase(), name })), ...STANDING.map((g) => ({ ...g }))],
});
export function withWisdomGenre(state) {
  for (const g of STANDING) {
    const has = state.genres.some((x) => x.id === g.id || String(x.name || "").trim().toLowerCase() === g.name.toLowerCase());
    if (!has) state.genres.push({ ...g });
  }
  return state;
}
// Songs a part of the site keeps private for now (the Zodiac Frequency's unpublished tracks). Visitors never
// see them in the Player; the owner pages read the full list through refreshSongs().
let privateIds = () => new Set();
export function setPrivateSongs(fn) { privateIds = typeof fn === "function" ? fn : () => new Set(); }
export function visibleSongs(state) {
  let hide = new Set();
  try { hide = privateIds(state.songs) || new Set(); } catch { hide = new Set(); }
  return { ...state, songs: state.songs.filter((s) => !hide.has(s.id)) };
}
let cached = defaults(), loadedAt = 0, loading = null;
let writes = Promise.resolve(), conversions = Promise.resolve();
const copy = (state) => structuredClone(state);
const now = () => new Date().toISOString();

async function storage() {
  const store = await getStore();
  if (!store) throw new Error("App Storage is not available. No songs were saved.");
  return store;
}
async function readState() {
  const store = await storage();
  const bytes = await store.getBytes(INDEX);
  if (!bytes) return defaults();
  const state = JSON.parse(bytes.toString("utf8"));
  if (state.version !== 1 || !Array.isArray(state.songs) || !Array.isArray(state.genres)) {
    throw new Error("The Songs index could not be read safely. No data was changed.");
  }
  return withWisdomGenre(state);
}
export async function refreshSongs({ force = false } = {}) {
  // Never share an uncommitted transaction's state or an unrelated loading promise.
  if (inMetadataTransaction()) return readState();
  requestMediaCleanup(await storage());
  if (force) {
    const state = await readState();
    cached = state;
    loadedAt = Date.now();
    return copy(state);
  }
  if (loadedAt && Date.now() - loadedAt < 20_000) return copy(cached);
  if (loading) return loading;
  loading = readState().then((state) => {
    cached = state; loadedAt = Date.now(); return copy(state);
  }).finally(() => { loading = null; });
  return loading;
}
export function songState() { return visibleSongs(copy(cached)); }
function mutate(fn) {
  const run = async () => withStoreTransaction(await storage(), async () => {
    const state = await readState();
    const value = await fn(state);
    await (await storage()).putBytes(INDEX, Buffer.from(JSON.stringify(state, null, 1)));
    afterMetadataCommit(() => { cached = state; loadedAt = Date.now(); });
    return value;
  });
  // Approval already owns the transaction. Waiting on another queued writer here
  // could deadlock that writer on the PostgreSQL advisory lock we currently own.
  if (inMetadataTransaction()) return run();
  const result = writes.then(run);
  writes = result.catch(() => {});
  return result;
}
function genreIn(state, id) {
  if (!state.genres.some((g) => g.id === id)) throw new Error("Choose an available genre.");
}
function details(fields, fallbackTitle = "") {
  const title = String(one(fields.title) || fallbackTitle).trim();
  const genre = String(one(fields.genre)).trim();
  const lyrics = String(one(fields.lyrics)).trim(), note = String(one(fields.note)).trim();
  if (!title || title.length > 160) throw new Error("A song needs a title of 1–160 characters.");
  if (lyrics.length > 100_000) throw new Error("Lyrics must be at most 100,000 characters.");
  if (note.length > 500) throw new Error("The short note must be at most 500 characters.");
  return { title, genre, lyrics, note };
}
export function titleFromFilename(filename) {
  return String(filename || "").split(/[\\/]/).pop().replace(/\.(mp3|wav)$/i, "").replace(/[_-]+/g, " ").trim().slice(0, 160) || "Untitled song";
}
export async function validateStoredSongFields(fields, coverFile) {
  const data = details(fields);
  genreIn(await refreshSongs({ force: true }), data.genre);
  validCover(coverFile);
  return data;
}
export async function storeUploadCover(file) {
  validCover(file);
  return file ? saveMedia("photo", file.bytes, { stage: true }) : "";
}
export async function saveStoredSong(fields, { id, audio, cover = "" }) {
  const data = await validateStoredSongFields(fields);
  const animatedCover = await resolveAnimatedCover(one(fields.animatedUploadId));
  if (!(await storage()).exists || !await (await storage()).exists(audio)) throw new Error("The prepared recording is not yet stored.");
  return mutate(state => {
    genreIn(state, data.genre);
    const duplicate = state.songs.find(song => song.uploadKey === one(fields.uploadKey));
    if (duplicate) return { songs: [copy(duplicate)] };
    const song = { id, ...data, audio, cover, ...(animatedCover ? { animatedCover } : {}), created: now(), updated: now(), uploadKey: one(fields.uploadKey) };
    state.songs.push(song);
    return { songs: [copy(song)] };
  });
}
export async function replaceStoredRecording(fields, { audio }) {
  const store = await storage();
  const stored = store.exists ? await store.exists(audio) : Boolean(await store.getBytes(audio));
  if (!stored) throw new Error("The replacement recording is not safely stored yet.");
  let oldAudio;
  const result = await mutate(async state => {
    const song = state.songs.find(s => s.id === one(fields.replaceSongId));
    if (!song) throw new Error("That song was not found.");
    if (song.recordingUploadKey === one(fields.uploadKey)) return { songs: [copy(song)] };
    if (!one(fields.revision) || one(fields.revision) !== recordVersion(song)) {
      throw new Error("This song changed in another session. Reload it before replacing its recording.");
    }
    oldAudio = song.audio;
    // Deliberately leave identity, metadata, cover, original creation date and
    // engagement rows unchanged. The new bytes already exist before this commit.
    song.audio = audio; song.updated = now(); song.recordingUploadKey = one(fields.uploadKey);
    if (store.metadata) await discard([oldAudio]);
    return { songs: [copy(song)] };
  });
  if (oldAudio && !store.metadata) await discard([oldAudio]);
  return result;
}
function audioKind(file) {
  const found = sniff("audio", file?.bytes);
  if (!found || !["mp3", "wav"].includes(found.ext)) throw new Error("Songs accept MP3 or WAV audio files only.");
  if (file.bytes.length > songLimits[found.ext]) throw new Error(`${found.ext.toUpperCase()} files must be at most ${found.ext === "wav" ? 150 : 30} MB each.`);
  return found.ext;
}
function validCover(file) {
  if (file && (!sniff("photo", file.bytes) || file.bytes.length > limits.photo)) {
    throw new Error("The cover must be a JPG, PNG or WebP picture, at most 12 MB.");
  }
}
async function convertWav(bytes) {
  // Serialize conversion to avoid concurrent large WAV files exhausting the server.
  const job = conversions.then(async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "samadhi-song-"));
    try {
      const input = path.join(dir, "input.wav"), output = path.join(dir, "output.mp3");
      await writeFile(input, bytes);
      await new Promise((resolve, reject) => {
        const ffmpeg = spawn("ffmpeg", [
          "-nostdin", "-hide_banner", "-loglevel", "error", "-protocol_whitelist", "file,pipe",
          "-i", input, "-map", "0:a:0", "-vn", "-map_metadata", "-1",
          "-codec:a", "libmp3lame", "-b:a", "320k", "-threads", "1",
          "-fs", String(songLimits.wav + 1), "-f", "mp3", output,
        ], { stdio: ["ignore", "ignore", "pipe"] });
        let error = "", settled = false;
        const done = (err) => {
          if (settled) return; settled = true; clearTimeout(timer);
          if (err) reject(err); else resolve();
        };
        const timer = setTimeout(() => {
          ffmpeg.kill("SIGKILL");
          done(new Error("WAV conversion took too long. Please try a shorter WAV or upload an MP3."));
        }, 180_000);
        ffmpeg.stderr.on("data", (chunk) => { if (error.length < 4000) error += chunk.toString(); });
        ffmpeg.on("error", (err) => done(new Error(err.code === "ENOENT"
          ? "WAV conversion is unavailable: ffmpeg is not installed. You can still upload an MP3."
          : "WAV conversion could not start.")));
        ffmpeg.on("close", (code) => done(code === 0 ? null : new Error("This WAV could not be converted. Please check that it is a valid recording.")));
      });
      const mp3 = await readFile(output);
      if (mp3.length > songLimits.wav) throw new Error("The converted recording is too large. Please upload a shorter recording.");
      if (sniff("audio", mp3)?.ext !== "mp3") throw new Error("WAV conversion did not produce a valid MP3.");
      return mp3;
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
  conversions = job.catch(() => {});
  return job;
}
// The guest intake reuses the same format checks, size limits and bounded conversion.
export async function prepareSongAudio(file) {
  return audioKind(file) === "wav" ? convertWav(file.bytes) : file.bytes;
}
export async function approveCommunitySong(submission, audio) {
  return mutate((state) => {
    const existing = state.songs.find((s) => s.submissionId === submission.id);
    if (existing) return existing;
    genreIn(state, submission.genre);
    const song = {
      id: submission.id, title: submission.title, genre: submission.genre,
      note: submission.note, lyrics: "", cover: "", audio,
      source: "community", guestName: submission.name, submissionId: submission.id,
      created: now(), updated: now(),
    };
    state.songs.push(song);
    return song;
  });
}
async function discard(keys) {
  const store = await storage();
  if (store.metadata) {
    await deferMediaDeletion(store, keys);
    afterMetadataCommit(async () => {
      keys.filter(Boolean).forEach(forgetMedia);
      await flushMediaCleanup(store);
    });
    return;
  }
  await Promise.all(keys.filter(Boolean).map(async (key) => {
    try { await store.del(key); forgetMedia(key); } catch (err) { console.error("Song media cleanup failed:", err.message); }
  }));
}
export async function uploadSongs(fields, files) {
  const audio = files.audio || [];
  if (!audio.length) throw new Error("Choose at least one MP3 or WAV file.");
  const genre = String(one(fields.genre));
  const state = await refreshSongs({ force: true });
  genreIn(state, genre);
  const uploadKey = audio.length === 1 ? String(one(fields.uploadKey)) : "";
  if (uploadKey && !/^[A-Za-z0-9_-]{8,100}$/.test(uploadKey)) throw new Error("Invalid upload reference. Please reload the upload form.");
  const alreadySaved = uploadKey && state.songs.find((s) => s.uploadKey === uploadKey);
  if (alreadySaved) return [alreadySaved];
  const coverFile = files.cover?.[0];
  validCover(coverFile);
  const records = audio.map((file) => ({
    file, kind: audioKind(file),
    data: details({ ...fields, title: audio.length > 1 ? titleFromFilename(file.filename) : one(fields.title) }),
  }));
  const saved = [];
  try {
    const store = await storage();
    const cover = coverFile ? await saveMedia("photo", coverFile.bytes, { stage: true }) : "";
    if (cover) saved.push(cover);
    const songs = [];
    for (const record of records) {
      const bytes = record.kind === "wav" ? await convertWav(record.file.bytes) : record.file.bytes;
      const audioKey = `media/${newId()}.mp3`;
      await stageMedia(store, audioKey);
      saved.push(audioKey);
      await store.putBytes(audioKey, bytes);
      songs.push({ id: newId(), ...record.data, cover, audio: audioKey, created: now(), updated: now(), ...(uploadKey ? { uploadKey } : {}) });
    }
    const result = await mutate((latest) => {
      genreIn(latest, genre);
      const duplicate = uploadKey && latest.songs.find((s) => s.uploadKey === uploadKey);
      if (duplicate) return { songs: [duplicate], duplicate: true };
      latest.songs.push(...songs); return { songs, duplicate: false };
    });
    if (result.duplicate) await discard(saved);
    return result.songs;
  } catch (err) {
    // A storage timeout can occur after a successful write. Never remove referenced
    // recordings, or guess that an unreadable index means the write did not happen.
    try {
      const latest = await readState();
      const referenced = new Set(latest.songs.flatMap((s) => [s.audio, s.cover]));
      await discard(saved.filter((key) => !referenced.has(key)));
    } catch { console.error("Songs cleanup deferred because the index could not be read safely."); }
    throw err;
  }
}
export async function editSong(fields, files) {
  const data = details(fields), coverFile = files.cover?.[0];
  validCover(coverFile);
  let newCover = "", oldCover = "", keepOld = false, oldAnimation = [];
  const newAnimation = await resolveAnimatedCover(one(fields.animatedUploadId));
  try {
    if (coverFile) newCover = await saveMedia("photo", coverFile.bytes, { stage: true });
    const song = await mutate(async (state) => {
      const song = state.songs.find((s) => s.id === one(fields.id));
      if (!song) throw new Error("That song was not found.");
      if (one(fields.revision) && one(fields.revision) !== recordVersion(song)) throw new Error("This song changed in another session. Reload it before saving so newer edits are not overwritten.");
      genreIn(state, data.genre);
      if (newCover || one(fields.removeCover)) {
        oldCover = song.cover; song.cover = newCover;
        keepOld = state.songs.some((s) => s.id !== song.id && s.cover === oldCover);
      }
      if (newAnimation || one(fields.removeAnimation)) {
        oldAnimation = animatedCoverKeys(song);
        if (newAnimation) song.animatedCover = newAnimation;
        else delete song.animatedCover;
        oldAnimation = oldAnimation.filter(key => !state.songs.some(other => animatedCoverKeys(other).includes(key)));
      }
      Object.assign(song, data, { updated: now() });
      if (oldCover && !keepOld && (await storage()).metadata) await discard([oldCover]);
      if (oldAnimation.length && (await storage()).metadata) await discard(oldAnimation);
      return copy(song);
    });
    if (oldCover && !keepOld && !(await storage()).metadata) await discard([oldCover]);
    if (oldAnimation.length && !(await storage()).metadata) await discard(oldAnimation);
    return song;
  } catch (err) {
    // Reference-checked in PostgreSQL, including an ambiguous successful commit.
    if (newCover) await discard([newCover]).catch(() => {});
    throw err;
  }
}
export async function deleteSong(id) {
  const orphaned = await mutate(async (state) => {
    const song = state.songs.find((s) => s.id === id);
    if (!song) throw new Error("That song was not found.");
    state.songs = state.songs.filter((s) => s.id !== id);
    const keys = [song.audio, ...(state.songs.some((s) => s.cover && s.cover === song.cover) ? [] : [song.cover]),
      ...animatedCoverKeys(song).filter(key => !state.songs.some(other => animatedCoverKeys(other).includes(key)))];
    if ((await storage()).metadata) await discard(keys);
    return keys;
  });
  if (!(await storage()).metadata) await discard(orphaned);
  await removeLocalSongCounts(await storage(), id);
}
export async function reorderSong(id, direction) {
  if (!["up", "down"].includes(direction)) throw new Error("Choose up or down.");
  await mutate((state) => {
    const index = state.songs.findIndex((s) => s.id === id);
    if (index < 0) throw new Error("That song was not found.");
    const current = state.songs[index];
    const chapter = state.songs.map((s, i) => ({ s, i })).filter(({ s }) => current.source === "community"
      ? s.source === "community" : s.source !== "community" && s.genre === current.genre).map(({ i }) => i);
    const position = chapter.indexOf(index), next = chapter[position + (direction === "up" ? -1 : 1)];
    if (next !== undefined) [state.songs[index], state.songs[next]] = [state.songs[next], state.songs[index]];
  });
}
export async function changeGenre(fields) {
  const action = one(fields.action), id = one(fields.id), name = String(one(fields.name)).trim().replace(/\s+/g, " ");
  await mutate(async (state) => {
    if (action === "delete") {
      if (!state.genres.some((g) => g.id === id)) throw new Error("That genre was not found.");
      if (state.songs.some((s) => s.genre === id)) throw new Error("Move this genre's songs to another genre before deleting it.");
      const pending = await (await storage()).getBytes("site/song-submissions.json");
      if (pending && JSON.parse(pending.toString("utf8")).submissions?.some((s) => s.genre === id && s.status === "pending")) throw new Error("A song awaiting review uses this genre. Review it before deleting the genre.");
      state.genres = state.genres.filter((g) => g.id !== id);
      return;
    }
    if (!["add", "rename"].includes(action)) throw new Error("Unknown genre action.");
    if (!name || name.length > 80) throw new Error("A genre needs a name of 1–80 characters.");
    if (state.genres.some((g) => g.id !== id && g.name.toLowerCase() === name.toLowerCase())) throw new Error("A genre with that name already exists.");
    if (action === "add") state.genres.push({ id: newId(), name });
    else {
      const genre = state.genres.find((g) => g.id === id);
      if (!genre) throw new Error("That genre was not found.");
      genre.name = name;
    }
  });
}
