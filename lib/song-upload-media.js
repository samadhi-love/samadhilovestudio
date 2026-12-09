// Only temporary, already-stored bytes are downloaded. Nothing large traverses HTTP.
import { mkdtemp, rm, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { getStore } from "./store.js";
import { stageMedia } from "./metadata.js";
import { uploadFailure } from "./song-upload-records.js";
import { inspectAudioUpload, downloadAudioUpload, storePreparedAudio, storePreparedMedia } from "./song-upload-storage.js";
import { convertSongFile, convertCoverFile, keepMp3File } from "./song-conversion.js";
import { prepareWebpAnimation } from "./song-webp.js";

const MiB = 1024 * 1024;
export const VIDEO_EXTENSIONS = ["mp4", "mov", "webm", "mkv", "m4v", "avi", "3gp"];
export const AUDIO_EXTENSIONS = ["mp3", "wav", "wave", "m4a", "aac", "flac", "ogg", "oga", "opus", "aiff", "aif", "aifc", "wma", "m4b"];
export const AUDIO_UPLOAD_LIMITS = Object.fromEntries([...AUDIO_EXTENSIONS.map(ext => [ext, (ext === "mp3" ? 30 : 150) * MiB]), ...VIDEO_EXTENSIONS.map(ext => [ext, 500 * MiB])]);
export const COVER_UPLOAD_LIMIT = 50 * MiB;
export const uploadLimit = payload => payload.purpose === "cover" ? COVER_UPLOAD_LIMIT : AUDIO_UPLOAD_LIMITS[payload.kind];
export function validateAudioGrant(meta) {
  const filename = String(meta.filename || "");
  const kind = /\.([a-z0-9]+)$/i.exec(filename)?.[1]?.toLowerCase();
  const purpose = meta.purpose === "cover" ? "cover" : "song";
  const size = Number(meta.size);
  const limit = purpose === "cover" ? (["mp4", "webm", "webp", "gif"].includes(kind) ? COVER_UPLOAD_LIMIT : 0) : AUDIO_UPLOAD_LIMITS[kind];
  if (!limit || !Number.isSafeInteger(size) || size < 1) throw uploadFailure(purpose === "cover" ? "Choose an MP4, WebM, GIF or animated WebP cover." : "Choose a common audio or video file, such as MP3, WAV, M4A, FLAC, MP4 or MOV.");
  if (size > limit) throw uploadFailure(`${purpose === "cover" ? "Animated cover" : kind.toUpperCase()} files can be up to ${limit / MiB} MB.`, 413);
  if (filename.length > 255 || typeof meta.fingerprint !== "string" || meta.fingerprint.length > 400) throw uploadFailure("Invalid recording information. Please select the file again.");
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(meta.uploadKey || "")) throw uploadFailure("Invalid upload reference. Reload the form and try again.");
  return { filename, kind, size, purpose, fingerprint: meta.fingerprint };
}
export async function prepareStoredRecording(payload) {
  const meta = await inspectAudioUpload(payload.source);
  if (!meta || meta.size !== payload.size) throw uploadFailure("The recording has not finished uploading. Please resume it first.", 409, true);
  if (meta.size > uploadLimit(payload)) throw uploadFailure("The stored recording exceeds the file-size limit.", 413);
  const dir = await mkdtemp(path.join(os.tmpdir(), "samadhi-direct-audio-"));
  try {
    let input = path.join(dir, `recording.${payload.kind}`);
    const output = path.join(dir, "playback.mp3");
    await downloadAudioUpload(payload.source, input, meta.generation);
    if ((await stat(input)).size !== payload.size) throw uploadFailure("The stored recording was incomplete. Please try again.", 409, true);
    if (payload.purpose === "cover") {
      if (payload.kind === "webp") input = await prepareWebpAnimation(input, dir);
      const video = path.join(dir, "cover.mp4"), poster = path.join(dir, "cover.jpg");
      const details = await convertCoverFile(input, video, poster);
      for (const key of [payload.video, payload.poster]) await stageMedia(await getStore(), key);
      await storePreparedMedia(payload.video, video, "video/mp4");
      await storePreparedMedia(payload.poster, poster, "image/jpeg");
      return { animatedCover: { video: payload.video, poster: payload.poster, ...details } };
    }
    // MP3s are added as they are, unless the owner ticked "Even out volume".
    const evenOut = payload.fields?.normalize === "on";
    const details = (payload.kind === "mp3" && !evenOut && await keepMp3File(input, output)) || await convertSongFile(input, output);
    await stageMedia(await getStore(), payload.audio);
    await storePreparedAudio(payload.audio, output);
    return { audio: payload.audio, id: payload.songId, ...details };
  } finally { await rm(dir, { recursive: true, force: true }); }
}
