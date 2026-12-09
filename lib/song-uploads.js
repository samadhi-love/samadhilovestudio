// Metadata-only HTTP endpoints: audio bytes travel browser -> App Storage.
import { randomBytes } from "node:crypto";
import { readBody, parseForm, one } from "./forms.js";
import { getStore } from "./store.js";
import { requestMediaCleanup } from "./metadata.js";
import { validateStoredSongFields, storeUploadCover, saveStoredSong, replaceStoredRecording, refreshSongs } from "./songs.js";
import { recordVersion } from "./metadata.js";
import { uploadLimit, validateAudioGrant, prepareStoredRecording } from "./song-upload-media.js";
import {
  uploadRecord, createUploadRecord, leaseUpload, updateUploadLease, markUploadProcessing,
  commitUpload, expiredUploads, removeUploadRecord, uploadFailure, renewUploadLease,
  claimUploadCancellation, finishUploadCancellation, deferUploadCancellation,
} from "./song-upload-records.js";
import { createAudioUpload, inspectAudioUpload, discardAudioUpload } from "./song-upload-storage.js";
import { uploadFaultCheckpoint } from "./song-upload-faults.js";

const jobs = new Set();
let cleaning = false, lastCleanup = 0;
export async function cancelIncompleteAudioUpload(id, options) {
  const row = await claimUploadCancellation(id, options);
  if (!row) return;
  try {
    // Only this private source is ever deleted. Published media and covers
    // belong to the existing reference-aware media cleanup system.
    await discardAudioUpload(row.payload.source, row.payload.uri);
    await finishUploadCancellation(row);
  } catch {
    await deferUploadCancellation(row);
    throw uploadFailure("Cancellation is pending because storage could not respond. Retry in a minute; this upload can no longer be saved.", 503, true);
  }
}
export async function cleanExpiredAudioUploads() {
  if (cleaning) return;
  cleaning = true;
  try {
    for (const row of await expiredUploads()) {
      // Never remove published audio/covers, only this session's private original.
      try {
        await cancelIncompleteAudioUpload(row.id, { cleanup: true });
        await removeUploadRecord(row.id);
      } catch { /* Retain the work record so the next sweep retries cleanup. */ }
    }
    requestMediaCleanup(await getStore());
  } finally { cleaning = false; }
}
export function scheduleAudioUploadCleanup() {
  if (Date.now() - lastCleanup < 60_000) return;
  lastCleanup = Date.now();
  cleanExpiredAudioUploads().catch(() => console.error("Temporary audio cleanup deferred."));
}
const publicState = row => ({
  ok: true, id: row.id, state: row.state, expires: row.expires_at,
  ...(row.state === "receiving" ? { uri: row.payload.uri, size: row.payload.size, chunkSize: 4 * 1024 * 1024 } : {}),
  ...(row.state === "complete" ? { result: row.payload.result } : {}),
  ...(row.state === "failed" ? { error: row.payload.error, retryable: row.payload.retryable } : {}),
});
async function initialize(row, origin, coverFile) {
  if (row.state !== "creating") return row;
  const lease = await leaseUpload(row.id, row.principal, ["creating"], 1);
  if (!lease) return uploadRecord(row.id, row.principal);
  let uri;
  try {
    const cover = row.principal === "owner" && row.payload.purpose !== "cover" ? await storeUploadCover(coverFile) : "";
    uri = await createAudioUpload(row.payload.source, origin, row.payload.size);
    await updateUploadLease(lease, "receiving", { ...row.payload, cover, uri });
  } catch (error) {
    // An UPDATE can commit even when its response is lost. Never cancel a session
    // that the database already granted to the browser.
    const current = await uploadRecord(row.id, row.principal).catch(() => null);
    if (uri && current?.state === "receiving" && current.payload.uri === uri) return current;
    if (uri && current?.lease_token === lease.token) await discardAudioUpload(row.payload.source, uri).catch(() => {});
    await updateUploadLease(lease, "creating", { ...row.payload, error: "Storage could not start the upload. Please retry." }).catch(() => {});
    throw uploadFailure("Storage could not start the upload. Please retry; no song was created.", 503, true);
  }
  return uploadRecord(row.id, row.principal);
}
async function finish(row, persistGuest) {
  if (row.state === "complete") {
    // A worker can die after COMMIT but before deleting its private source.
    // Replaying finish must retry that cleanup without inserting anything.
    await discardAudioUpload(row.payload.source, null).catch(() => {});
    return row;
  }
  if (row.state === "creating") return row;
  if (row.state === "failed" && row.payload.retryable === false) throw uploadFailure(row.payload.error);
  if (jobs.size >= 2) return row;
  // Short lock, renewed every 30 s while working: if the site restarts mid-upload, the browser's next check takes the upload back within about 2 minutes.
  const lease = await leaseUpload(row.id, row.principal, ["receiving", "processing", "failed"], 2);
  if (!lease) return uploadRecord(row.id, row.principal);
  const stored = await inspectAudioUpload(row.payload.source).catch(() => null);
  if (!stored || stored.size !== row.payload.size || stored.size > uploadLimit(row.payload)) {
    await updateUploadLease(lease, "receiving", row.payload);
    throw uploadFailure("Your recording has not finished uploading. Please press Upload again to resume.", 409, true);
  }
  await markUploadProcessing(lease);
  // Durable lease + browser status polling: an interrupted worker is reclaimed on retry.
  // The final song and completed work record commit in the SAME PostgreSQL transaction.
  const job = (async () => {
    const heartbeat = setInterval(() => renewUploadLease(lease).catch(() => {}), 30000);
    heartbeat.unref?.();
    try {
      const prepared = await prepareStoredRecording(row.payload);
      const fields = { ...row.payload.fields, uploadKey: row.upload_key };
      if (fields.titleSource === "filename" && prepared.title) fields.title = prepared.title;
      await commitUpload(lease, () => row.payload.purpose === "cover"
        ? { ...prepared, uploadId: row.id }
        : row.principal === "owner"
          ? (fields.replaceSongId ? replaceStoredRecording(fields, prepared) : saveStoredSong(fields, { ...prepared, cover: row.payload.cover }))
          : persistGuest(fields, row.payload.reservationKey, prepared));
      await uploadFaultCheckpoint("committed");
      await discardAudioUpload(row.payload.source, null).catch(() => {});
    } catch (error) {
      const current = await uploadRecord(row.id, row.principal).catch(() => null);
      if (current?.state === "complete") {
        await discardAudioUpload(row.payload.source, null).catch(() => {});
      } else if (current?.lease_token === lease.token) {
        const known = typeof error.retryable === "boolean";
        await updateUploadLease(lease, "failed", {
          ...row.payload,
          error: known ? error.message : "We could not finish preparing the recording just now. Your upload is safe; press Upload again to retry.",
          retryable: known ? error.retryable : true,
        }).catch(() => {});
      }
    } finally {
      clearInterval(heartbeat);
      jobs.delete(job);
      scheduleAudioUploadCleanup();
    }
  })();
  jobs.add(job);
  return { ...row, state: "processing" };
}
export async function handleAudioUploads(req, res, pathname, send, { principal, reserve, validateGuest, persistGuest, checkGuestToken } = {}) {
  const json = (status, data) => send(res, status, JSON.stringify(data), "application/json; charset=utf-8", {
    "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow",
  });
  if (req.method !== "POST") return json(405, { ok: false, error: "Please use the song upload form." });
  try {
    scheduleAudioUploadCleanup();
    let fields, files = {};
    if (/multipart\/form-data/i.test(req.headers["content-type"] || "")) {
      ({ fields, files } = parseForm(req.headers["content-type"], await readBody(req, principal === "owner" ? 14 * 1024 * 1024 : 256 * 1024)));
    } else {
      fields = JSON.parse((await readBody(req, 256 * 1024)).toString("utf8"));
    }
    if (!principal) throw uploadFailure("Please sign in again before uploading.", 401);
    const action = pathname.split("/").pop();
    if (action === "start") {
      if (checkGuestToken) checkGuestToken(one(fields.token));
      let meta;
      try { meta = JSON.parse(one(fields.audioMeta)); } catch { throw uploadFailure("Please select the recording again."); }
      const audio = validateAudioGrant(meta);
      if (audio.purpose === "cover" && principal !== "owner") throw uploadFailure("Only the owner can upload animated covers.", 403);
      // Whitelist only song fields, never headers, cookies, passwords or arbitrary form data.
      const values = Object.fromEntries(["title", "titleSource", "genre", "lyrics", "note", "name", "email", "rights", "website", "animatedUploadId", "normalize", "replaceSongId", "revision"].map(key => [key, String(one(fields[key]))]));
      if (values.replaceSongId) {
        if (principal !== "owner" || audio.purpose === "cover") throw uploadFailure("Only the owner can replace a song recording.", 403);
        const song = (await refreshSongs({ force: true })).songs.find(s => s.id === values.replaceSongId);
        if (!song) throw uploadFailure("That song was not found.", 404);
        if (!values.revision || values.revision !== recordVersion(song)) throw uploadFailure("This song changed in another session. Reload it before replacing its recording.", 409);
        Object.assign(values, { title: song.title, genre: song.genre, lyrics: song.lyrics || "", note: song.note || "", titleSource: "" });
      }
      if (principal === "owner" && !values.title.trim()) {
        values.title = audio.filename.replace(/\.[^.]+$/, "").replace(/_/g, " ").trim().slice(0, 160) || "Untitled song";
        values.titleSource = "filename";
      }
      try {
        if (audio.purpose === "cover") { /* The owner is uploading an asset, not creating a song yet. */ }
        else if (principal === "owner") await validateStoredSongFields(values, files.cover?.[0]);
        else await validateGuest(values);
      } catch (error) {
        if (/^(A song needs|Lyrics must|The short note|Choose an available|The cover|Enter |Please confirm|This submission)/.test(error.message)) {
          throw uploadFailure(error.message, 400);
        }
        throw error;
      }
      const songId = randomBytes(6).toString("hex");
      let row = await createUploadRecord(principal, meta.uploadKey, {
        ...audio, fields: values, songId, audio: principal === "owner" ? `media/${songId}.mp3` : `song-submissions/audio/${songId}.mp3`,
        ...(audio.purpose === "cover" ? { video: `media/${songId}.mp4`, poster: `media/${songId}.jpg` } : {}),
      }, reserve && (() => reserve(one(fields.token))));
      row = await initialize(row, new URL(req.headers.origin || req.headers.referer).origin, files.cover?.[0]);
      return json(200, publicState(row));
    }
    let row = await uploadRecord(one(fields.id), principal);
    if (action === "finish") row = await finish(row, persistGuest);
    else if (action !== "status") throw uploadFailure("Unknown upload action.", 404);
    return json(row.state === "processing" ? 202 : 200, publicState(row));
  } catch (error) {
    // Do not echo SDK errors, SQL errors or resumable URLs to logs/responses.
    if (error.code === "TOO_LARGE") return json(413, {
      ok: false, error: "The form or cover picture is too large. Covers can be up to 12 MB; audio is uploaded separately.", retryable: false,
    });
    const known = typeof error.retryable === "boolean";
    return json(known ? error.status : 503, {
      ok: false, error: known ? error.message : "The upload service is temporarily unavailable. Please retry; your existing songs are safe.",
      retryable: known ? error.retryable : true,
    });
  }
}
