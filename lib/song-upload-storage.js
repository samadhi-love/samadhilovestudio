// Direct, resumable GCS uploads. Never log the returned bearer-capability URL.
// Replit sidecar credentials follow the official App Storage client configuration.
import { Storage } from "@google-cloud/storage";

let storage;
function bucket() {
  storage ||= new Storage({
    credentials: {
      audience: "replit", subject_token_type: "access_token",
      token_url: "http://127.0.0.1:1106/token", type: "external_account",
      credential_source: { url: "http://127.0.0.1:1106/credential", format: { type: "json", subject_token_field_name: "access_token" } },
      universe_domain: "googleapis.com",
    },
    projectId: "",
  });
  const id = process.env.STORAGE_BUCKET || process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
  if (!id) throw new Error("App Storage is not configured. No recording was saved.");
  return storage.bucket(id);
}
const file = key => {
  if (!/^song-uploads\/[a-f0-9-]{36}$/.test(key)) throw new Error("Invalid temporary upload reference.");
  return bucket().file(key);
};
export async function createAudioUpload(key, origin, size) {
  const [uri] = await file(key).createResumableUpload({
    origin, metadata: { contentType: "application/octet-stream", ...(size ? { contentLength: size } : {}) },
    preconditionOpts: { ifGenerationMatch: 0 },
  });
  return uri;
}
export async function inspectAudioUpload(key) {
  try { const [meta] = await file(key).getMetadata(); return { size: Number(meta.size), generation: meta.generation }; }
  catch (error) { if (error.code === 404) return null; throw error; }
}
export async function downloadAudioUpload(key, destination, generation) {
  await bucket().file(key, { generation }).download({ destination, validation: "crc32c" });
}
export async function storePreparedAudio(key, filename) {
  if (!/^(media|song-submissions\/audio)\/[a-f0-9]{12}\.mp3$/.test(key)) throw new Error("Invalid recording destination.");
  return storePreparedMedia(key, filename, "audio/mpeg");
}
export async function storePreparedMedia(key, filename, contentType) {
  const allowed = { mp3: "audio/mpeg", mp4: "video/mp4", jpg: "image/jpeg" };
  const ext = key.split(".").pop();
  if (!/^(?:media\/[a-f0-9]{12}\.(mp3|mp4|jpg)|song-submissions\/audio\/[a-f0-9]{12}\.mp3)$/.test(key) || allowed[ext] !== contentType) throw new Error("Invalid prepared media destination.");
  await bucket().upload(filename, { destination: key, resumable: true, validation: "crc32c", metadata: { contentType } });
}
export async function discardAudioUpload(key, uri) {
  if (uri) {
    const url = new URL(uri);
    if (url.protocol !== "https:" || url.hostname !== "storage.googleapis.com") throw new Error("Invalid resumable upload endpoint.");
    // Cancels unfinished sessions. Completed sessions may already return 404/499.
    const response = await fetch(uri, { method: "DELETE", signal: AbortSignal.timeout(15000) });
    if (![200, 204, 404, 410, 499].includes(response.status)) throw new Error("Temporary recording cleanup will be retried.");
  }
  await file(key).delete({ ignoreNotFound: true });
}

// Large converted songs must not be buffered in full by each website instance.
export async function openStoredSong(key, rangeHeader, headOnly = false) {
  if (!/^media\/[a-f0-9]{12}\.mp3$/.test(key)) return null;
  const object = bucket().file(key);
  let metadata;
  try { [metadata] = await object.getMetadata(); }
  catch (error) { if (error.code === 404) return null; throw new Error("Song storage is temporarily unavailable."); }
  const total = Number(metadata.size), range = /^bytes=(\d*)-(\d*)$/.exec(String(rangeHeader || ""));
  let start = 0, end = total - 1, status = 200;
  if (range && (range[1] || range[2])) {
    start = range[1] ? Number(range[1]) : Math.max(0, total - Number(range[2]));
    end = range[1] && range[2] ? Math.min(Number(range[2]), total - 1) : total - 1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= total || start > end) return { status: 416, total };
    status = 206;
  }
  return { total, start, end, status, stream: headOnly ? null : object.createReadStream(status === 206 ? { start, end, validation: false } : { validation: "crc32c" }) };
}
