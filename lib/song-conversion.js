// Local, bounded media conversion only. Never allow network/playlist demuxers.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { stat, copyFile } from "node:fs/promises";
import { uploadFailure } from "./song-upload-records.js";
import { uploadFaultCheckpoint } from "./song-upload-faults.js";

const run = promisify(execFile), MiB = 1024 * 1024;
const AUDIO_FORMATS = "aac,aiff,asf,avi,flac,matroska,webm,mov,mp3,ogg,wav";
const options = { timeout: 240000, maxBuffer: 262144 };
const inputArgs = (input, formats = AUDIO_FORMATS) => [
  "-protocol_whitelist", "file,pipe", "-format_whitelist", formats, "-i", input,
];
export async function probeSongFile(input, formats = AUDIO_FORMATS) {
  try {
    const { stdout } = await run("ffprobe", ["-v", "error", ...inputArgs(input, formats).filter(arg => arg !== "-i"),
      "-show_entries", "format=duration,format_name:format_tags=title:stream=codec_name,codec_type,width,height,nb_frames,r_frame_rate:stream_tags=title", "-of", "json"], { ...options, timeout: 30000 });
    return JSON.parse(stdout);
  } catch { throw uploadFailure("This file is unsupported or damaged. Please export a fresh audio or video file and try again."); }
}
function titleTag(info) {
  for (const tags of [info.format?.tags, ...(info.streams || []).map(stream => stream.tags)]) {
    const key = tags && Object.keys(tags).find(key => key.toLowerCase() === "title");
    if (key) return String(tags[key]).replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 160);
  }
  return "";
}
export async function convertSongFile(input, output) {
  const info = await probeSongFile(input);
  if (!info.streams?.some(stream => stream.codec_type === "audio")) {
    throw uploadFailure("This video has no audio track. Please choose a file that contains sound.");
  }
  const duration = Number(info.format?.duration), maxOutput = 500 * MiB;
  if (!Number.isFinite(duration) || duration <= 0) throw uploadFailure("The recording length could not be read. Please export a fresh copy.");
  if (duration * 40_000 > maxOutput - MiB) throw uploadFailure("This recording is too long to convert safely. Please split it into shorter songs.", 413);
  const title = titleTag(info), base = ["-nostdin", "-hide_banner", "-nostats", ...inputArgs(input), "-map", "0:a:0", "-vn", "-sn", "-dn"];
  let measured;
  try {
    const analysis = run("ffmpeg", [...base, "-af", "loudnorm=I=-16:TP=-2:LRA=11:print_format=json", "-f", "null", "-"], options);
    // The harness stops this real child and kills its whole worker process group.
    await uploadFaultCheckpoint("conversion", { child: analysis.child });
    const { stderr } = await analysis;
    const match = stderr.match(/\{\s*"input_i"[\s\S]*?\}/g);
    if (match) measured = JSON.parse(match.at(-1));
  } catch { throw uploadFailure("The audio could not be analysed. The file may be damaged or use an unsupported codec."); }
  const finite = measured && ["input_i", "input_tp", "input_lra", "input_thresh", "target_offset"].every(key => Number.isFinite(Number(measured[key])));
  // Silence remains silence. Otherwise use measured two-pass loudness, not peak boosting.
  const loudness = finite ? `loudnorm=I=-16:TP=-2:LRA=11:measured_I=${Number(measured.input_i)}:measured_TP=${Number(measured.input_tp)}:measured_LRA=${Number(measured.input_lra)}:measured_thresh=${Number(measured.input_thresh)}:offset=${Number(measured.target_offset)}:linear=true` : "anull";
  try {
    await run("ffmpeg", [...base, "-loglevel", "error", "-map_metadata", "-1",
      "-af", `${loudness},alimiter=limit=0.891251:level=false,aresample=48000`,
      "-codec:a", "libmp3lame", "-b:a", "320k", "-threads", "1",
      ...(title ? ["-metadata", `title=${title}`] : []),
      "-fs", String(maxOutput + 1), "-f", "mp3", output], { ...options, timeout: 480000 });
  } catch { throw uploadFailure("This audio could not be converted. Please export a fresh WAV, MP3, M4A, FLAC or video file and try again."); }
  if ((await stat(output)).size > maxOutput) throw uploadFailure("The converted recording is too large. Please split it into shorter songs.", 413);
  const prepared = await probeSongFile(output);
  if (!prepared.streams?.some(stream => stream.codec_name === "mp3")) throw uploadFailure("Conversion did not produce a readable MP3. Please try a fresh copy.");
  return { title, duration: Number(prepared.format?.duration), normalization: { targetLufs: -16, truePeakDb: -2 } };
}

// A real MP3 is kept exactly as uploaded: no re-encoding, no waiting. Returns null when the
// file is not a plain MP3 (then the caller converts it as usual).
export async function keepMp3File(input, output) {
  let info;
  try { info = await probeSongFile(input, "mp3"); } catch { return null; }
  const audio = (info.streams || []).filter(stream => stream.codec_type === "audio");
  if (audio.length !== 1 || audio[0].codec_name !== "mp3") return null;
  const duration = Number(info.format?.duration);
  if (!Number.isFinite(duration) || duration <= 0) return null;
  await copyFile(input, output);
  return { title: titleTag(info), duration, normalization: null, keptOriginal: true };
}

export async function convertCoverFile(input, video, poster) {
  const info = await probeSongFile(input, "mov,matroska,webm,gif");
  const stream = info.streams?.find(stream => stream.codec_type === "video");
  if (!stream || !(stream.width > 0 && stream.height > 0)) throw uploadFailure("This cover has no readable pictures. Please choose a short MP4, WebM, GIF or animated WebP.");
  if (stream.width > 8192 || stream.height > 8192 || stream.width * stream.height > 20_000_000) throw uploadFailure("The animated cover is too large in dimensions. Please export it at 1080p or smaller.");
  const duration = Number(info.format?.duration);
  if (duration > 15.1) throw uploadFailure("Please use an animated cover of 15 seconds or less.");
  const scale = "scale=512:512:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x0b0906,setsar=1,fps=24";
  try {
    await run("ffmpeg", ["-nostdin", "-hide_banner", "-loglevel", "error", ...inputArgs(input, "mov,matroska,webm,gif"),
      "-map", "0:v:0", "-an", "-sn", "-dn", "-map_metadata", "-1", "-t", "15", "-vf", scale,
      "-c:v", "libx264", "-preset", "fast", "-crf", "25", "-pix_fmt", "yuv420p",
      "-threads", "1", "-movflags", "+faststart", "-fs", String(8 * MiB + 1), video], options);
    if ((await stat(video)).size > 8 * MiB) throw Error("cover too complex");
    await run("ffmpeg", ["-nostdin", "-hide_banner", "-loglevel", "error", ...inputArgs(video, "mov"), "-frames:v", "1", "-q:v", "3", poster], options);
  } catch { throw uploadFailure("The animated cover could not be prepared. Try a simpler clip of 15 seconds or less."); }
  const prepared = await probeSongFile(video, "mov");
  if (prepared.streams.some(stream => stream.codec_type === "audio")) throw uploadFailure("The cover could not be made silent. Please try another clip.");
  return { type: "video/mp4", width: 512, height: 512, duration: Number(prepared.format?.duration) };
}
