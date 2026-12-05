import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { validateAudioGrant, VIDEO_EXTENSIONS, AUDIO_EXTENSIONS } from "../lib/song-upload-media.js";
import { convertSongFile, convertCoverFile, probeSongFile } from "../lib/song-conversion.js";
import { prepareWebpAnimation } from "../lib/song-webp.js";
const run = promisify(execFile), MiB = 1024 * 1024;
test("universal upload grants and browser limits agree, including 500 MB video and 50 MB covers", async () => {
  const window = {};
  vm.runInNewContext(await readFile(new URL("../public/song-upload.js", import.meta.url), "utf8"), { window });
  for (const kind of [...AUDIO_EXTENSIONS, ...VIDEO_EXTENSIONS]) {
    const size = (VIDEO_EXTENSIONS.includes(kind) ? 500 : kind === "mp3" ? 30 : 150) * MiB;
    const file = { name: "fixture." + kind, size };
    const meta = { filename: file.name, size, uploadKey: randomUUID(), fingerprint: "universal-file" };
    assert.equal(validateAudioGrant(meta).kind, kind);
    assert.equal(window.SongUpload.checkFile(file), "");
    assert.throws(() => validateAudioGrant({ ...meta, size: size + 1 }), /MB/);
    assert.match(window.SongUpload.checkFile({ ...file, size: size + 1 }), /too large/);
  }
  for (const kind of ["mp4", "webm", "gif", "webp"]) {
    const meta = { filename: "cover." + kind, size: 50 * MiB, purpose: "cover", uploadKey: randomUUID(), fingerprint: "cover-file" };
    assert.equal(validateAudioGrant(meta).purpose, "cover");
    assert.equal(window.SongUpload.checkFile({ name: meta.filename, size: meta.size }, "cover"), "");
    assert.throws(() => validateAudioGrant({ ...meta, size: meta.size + 1 }), /50 MB/);
  }
  assert.throws(() => validateAudioGrant({ filename: "cover.svg", size: 20, purpose: "cover" }));
});
test("common audio/video formats really convert to 320 kbps MP3 with embedded titles", async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "samadhi-universal-tests-"));
  try {
    const fixtures = [
      ["mp3", ["-c:a", "libmp3lame"]], ["wav", ["-c:a", "pcm_s16le"]],
      ["m4a", ["-c:a", "aac"]], ["aac", ["-c:a", "aac"]], ["flac", ["-c:a", "flac"]],
      ["ogg", ["-c:a", "libvorbis"]], ["aiff", ["-c:a", "pcm_s16be"]], ["wma", ["-c:a", "wmav2"]],
      ["mp4", ["-c:v", "libx264", "-c:a", "aac"]], ["mov", ["-c:v", "libx264", "-c:a", "aac"]],
      ["webm", ["-c:v", "libvpx-vp9", "-c:a", "libopus"]], ["mkv", ["-c:v", "libx264", "-c:a", "aac"]],
    ];
    for (const [ext, codecs] of fixtures) await t.test(ext, async () => {
      const input = path.join(directory, "input." + ext), output = path.join(directory, ext + ".mp3");
      await run("ffmpeg", ["-nostdin", "-v", "error", ...(VIDEO_EXTENSIONS.includes(ext) ? ["-f", "lavfi", "-i", "testsrc2=size=64x64:rate=4"] : []),
        "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000", "-t", "1", ...codecs,
        "-metadata", "title=Quiet fixture title", input], { timeout: 15000 });
      const result = await convertSongFile(input, output), info = await probeSongFile(output);
      assert.equal(info.streams.length, 1);
      assert.equal(info.streams[0].codec_name, "mp3");
      // Raw AAC carries no ID3/container title; every format that supports it keeps it.
      if (ext !== "aac") assert.equal(result.title, "Quiet fixture title", ext);
      const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "stream=bit_rate:format_tags=title", "-of", "json", output]);
      const metadata = JSON.parse(stdout);
      assert.equal(Number(metadata.streams[0].bit_rate), 320000);
      if (result.title) assert.equal(metadata.format.tags.title, result.title);
    });
    await t.test("corrupt and video-only recordings produce friendly errors", async () => {
      const corrupt = path.join(directory, "broken.mp4");
      await writeFile(corrupt, "this is not a recording");
      await assert.rejects(convertSongFile(corrupt, path.join(directory, "bad.mp3")), /unsupported or damaged/);
      const silentVideo = path.join(directory, "no-audio.mp4");
      await run("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "color=size=64x64:rate=4", "-t", "1", silentVideo]);
      await assert.rejects(convertSongFile(silentVideo, path.join(directory, "empty.mp3")), /no audio track/);
    });
    await t.test("measured normalization produces safe loudness rather than clipping", async () => {
      const input = path.join(directory, "loud.wav"), output = path.join(directory, "normal.mp3");
      await run("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000", "-af", "volume=7", "-t", "6", input]);
      await convertSongFile(input, output);
      const { stderr } = await run("ffmpeg", ["-hide_banner", "-nostats", "-i", output, "-af", "loudnorm=I=-16:TP=-2:LRA=11:print_format=json", "-f", "null", "-"]);
      const loudness = JSON.parse(stderr.match(/\{\s*"input_i"[\s\S]*?\}/)[0]);
      assert.ok(Math.abs(Number(loudness.input_i) + 16) < 1, "normalised loudness should be near -16 LUFS");
      assert.ok(Number(loudness.input_tp) < -0.5, "decoded MP3 must retain headroom");
    });
  } finally { await rm(directory, { recursive: true, force: true }); }
});
test("MP4, WebM, GIF and animated WebP covers become small silent videos with posters", async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "samadhi-cover-tests-"));
  try {
    for (const ext of ["mp4", "webm", "gif", "webp"]) await t.test(ext, async () => {
      let input = path.join(directory, "cover." + ext);
      await run("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "testsrc2=size=96x64:rate=4", "-t", "1",
        ...(ext === "webp" ? ["-c:v", "libwebp_anim", "-loop", "0"] : []), input]);
      if (ext === "webp") input = await prepareWebpAnimation(input, directory);
      const video = path.join(directory, ext + "-playback.mp4"), poster = path.join(directory, ext + "-poster.jpg");
      const result = await convertCoverFile(input, video, poster), info = await probeSongFile(video, "mov");
      assert.equal(result.type, "video/mp4"); assert.equal(result.width, 512);
      assert.equal(info.streams.length, 1); assert.equal(info.streams[0].codec_name, "h264");
      assert.equal(info.streams[0].width, 512); assert.equal(info.streams[0].height, 512);
      assert.ok((await readFile(poster)).length > 100);
    });
  } finally { await rm(directory, { recursive: true, force: true }); }
});
