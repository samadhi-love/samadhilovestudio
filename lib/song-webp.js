// FFmpeg 7 cannot decode animated WebP. Bound it before handing it to ImageMagick.
import { open } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { uploadFailure } from "./song-upload-records.js";
const run = promisify(execFile);
export async function prepareWebpAnimation(input, directory) {
  const file = await open(input, "r");
  try {
    const header = Buffer.alloc(12);
    await file.read(header, 0, 12, 0);
    if (header.toString("ascii", 0, 4) !== "RIFF" || header.toString("ascii", 8, 12) !== "WEBP") throw Error("not WebP");
    const size = (await file.stat()).size;
    if (header.readUInt32LE(4) + 8 !== size) throw Error("incomplete WebP");
    let position = 12, frames = 0, milliseconds = 0, canvas = false;
    while (position + 8 <= size) {
      const chunk = Buffer.alloc(24);
      await file.read(chunk, 0, Math.min(24, size - position), position);
      const kind = chunk.toString("ascii", 0, 4), length = chunk.readUInt32LE(4);
      if (position + 8 + length > size) throw Error("broken WebP chunk");
      if (kind === "VP8X" && length >= 10) {
        const width = chunk.readUIntLE(12, 3) + 1, height = chunk.readUIntLE(15, 3) + 1;
        if (width > 8192 || height > 8192 || width * height > 20_000_000) throw Error("dimensions too large");
        canvas = true;
      }
      if (kind === "ANMF") {
        if (length < 16) throw Error("broken WebP frame");
        frames++;
        milliseconds += Math.max(10, chunk.readUIntLE(20, 3));
        if (frames > 450 || milliseconds > 15100) throw Error("animation too long");
      }
      position += 8 + length + (length & 1);
    }
    if (!canvas || !frames || position !== size) throw Error("not an animated WebP");
  } catch {
    throw uploadFailure("Please choose a valid animated WebP of 15 seconds or less, with at most 450 frames and dimensions of 1080p or similar.");
  } finally { await file.close(); }
  const output = path.join(directory, "webp-animation.gif");
  try {
    await run("magick", ["-limit", "thread", "1", "-limit", "memory", "128MiB", "-limit", "map", "256MiB",
      "-limit", "disk", "512MiB", "-limit", "time", "90", input, "-coalesce", "-resize", "512x512>", "-loop", "0", output],
    { timeout: 100000, maxBuffer: 65536 });
  } catch { throw uploadFailure("The animated WebP could not be prepared. Try a smaller WebP, GIF, MP4 or WebM clip."); }
  return output;
}
