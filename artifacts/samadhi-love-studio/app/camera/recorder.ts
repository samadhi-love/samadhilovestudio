/**
 * Camera studio recording: the sound mix, the recorder, and turning a finished take into an MP4
 * (H.264 video, AAC sound) that phones, Photos and social apps accept.
 */
import { createVideoFile } from "../video-export-storage";
import { putTake, readTakeFile, removeFile, type TakeMeta } from "./device-store";
import type { Quality } from "./composition";

/** Largest take kept on the device (about 40 minutes at 1080p). */
export const maxTakeBytes = 2 * 1024 * 1024 * 1024;

/** Recorder formats, best first. Real MP4 (H.264 + AAC) where the browser can make it; WebM otherwise,
 * which is converted to MP4 after recording. A WebM file is never renamed to .mp4. */
export const recorderTypes = [
  "video/mp4;codecs=avc1.640028,mp4a.40.2",
  "video/mp4;codecs=avc1.4d0028,mp4a.40.2",
  "video/mp4;codecs=avc1.42E01F,mp4a.40.2",
  "video/mp4;codecs=avc1,mp4a.40.2",
  // Chrome without an AAC encoder (Linux): H.264 picture now, sound turned into AAC afterwards where possible.
  "video/mp4;codecs=avc1.42E01F,opus",
  "video/mp4;codecs=avc1,opus",
  // Safari reports plain MP4 (H.264 + AAC). Kept after the explicit H.264 choices because some Chrome
  // versions make VP9 for plain "video/mp4".
  "video/mp4",
  "video/webm;codecs=h264,opus",
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
] as const;
export function pickRecorderType(isSupported: (type: string) => boolean) {
  for (const type of recorderTypes) {
    try { if (isSupported(type)) return { mimeType: type, extension: type.startsWith("video/mp4") ? "mp4" as const : "webm" as const }; } catch { /* try the next */ }
  }
  return null;
}
export const recorderBitrate = (quality: Quality) => (quality === 1080 ? 6_000_000 : 3_500_000);
/** Rough size of one minute of video, for the "room for about N minutes" line. */
export const bytesPerMinute = (quality: Quality) => ((recorderBitrate(quality) + 160_000) / 8) * 60;

export function formatClock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return (h ? h + ":" + String(m).padStart(2, "0") : String(m)) + ":" + String(r).padStart(2, "0");
}

// ---------------------------------------------------------------- sound mix

/**
 * Voice + background music, mixed into one track for the recorder.
 * - The voice is never sent to the speakers (no feedback howl).
 * - Music can be heard while recording (best with headphones) and is lowered automatically while you speak.
 * - A level meter and a clipping warning watch the voice.
 */
export class SoundMix {
  readonly context: AudioContext;
  readonly output: MediaStreamAudioDestinationNode;
  private mic: MediaStreamAudioSourceNode | null = null;
  private readonly voiceGain: GainNode;
  private readonly musicGain: GainNode;
  private readonly monitorGain: GainNode;
  private readonly analyser: AnalyserNode;
  private readonly samples: Float32Array<ArrayBuffer>;
  private music: AudioBuffer | null = null;
  private musicNode: AudioBufferSourceNode | null = null;
  private musicLevel = 0.25;
  private voiceLevel = 1;
  private muted = false;
  duck = true;
  private speaking = false;
  /** Highest recent voice peak (0–1); 1 means the sound is clipping. */
  peak = 0;

  constructor(context: AudioContext) {
    this.context = context;
    this.output = context.createMediaStreamDestination();
    this.voiceGain = context.createGain();
    this.musicGain = context.createGain();
    this.monitorGain = context.createGain();
    this.analyser = context.createAnalyser();
    this.analyser.fftSize = 1024;
    this.samples = new Float32Array(new ArrayBuffer(this.analyser.fftSize * 4));
    this.voiceGain.connect(this.output);
    this.musicGain.connect(this.output);
    this.musicGain.connect(this.monitorGain);
    this.monitorGain.connect(context.destination);
    this.musicGain.gain.value = this.musicLevel;
  }
  get track() { return this.output.stream.getAudioTracks()[0] ?? null; }

  setMicrophone(stream: MediaStream | null) {
    this.mic?.disconnect();
    this.mic = null;
    if (stream?.getAudioTracks().length) {
      this.mic = this.context.createMediaStreamSource(stream);
      this.mic.connect(this.analyser);
      this.mic.connect(this.voiceGain);
    }
  }
  setVoice(level: number, muted: boolean) {
    this.voiceLevel = level; this.muted = muted;
    this.voiceGain.gain.setTargetAtTime(muted ? 0 : level, this.context.currentTime, 0.02);
  }
  setMusic(buffer: AudioBuffer | null) { this.stopMusic(); this.music = buffer; }
  get hasMusic() { return !!this.music; }
  setMusicLevel(level: number) { this.musicLevel = level; this.applyMusicLevel(); }
  /** Hear the music on this device while recording (recorded either way). */
  setMonitor(on: boolean) { this.monitorGain.gain.setTargetAtTime(on ? 1 : 0, this.context.currentTime, 0.02); }
  startMusic() {
    this.stopMusic();
    if (!this.music) return;
    const node = this.context.createBufferSource();
    node.buffer = this.music;
    node.loop = true;
    node.connect(this.musicGain);
    node.start();
    this.musicNode = node;
  }
  stopMusic() {
    try { this.musicNode?.stop(); } catch { /* already stopped */ }
    this.musicNode?.disconnect();
    this.musicNode = null;
  }
  private applyMusicLevel() {
    const target = this.duck && this.speaking ? this.musicLevel * 0.35 : this.musicLevel;
    this.musicGain.gain.setTargetAtTime(target, this.context.currentTime, this.speaking ? 0.08 : 0.5);
  }
  /** Read the voice level (0–1). Call about once per frame; also drives the automatic music lowering. */
  meter() {
    if (!this.mic) { this.peak = 0; return 0; }
    this.analyser.getFloatTimeDomainData(this.samples);
    let sum = 0, peak = 0;
    for (const v of this.samples) { sum += v * v; const a = Math.abs(v); if (a > peak) peak = a; }
    const rms = Math.sqrt(sum / this.samples.length);
    this.peak = Math.max(peak, this.peak * 0.94);
    const speaking = !this.muted && this.voiceLevel > 0 && rms > 0.025;
    if (speaking !== this.speaking) { this.speaking = speaking; this.applyMusicLevel(); }
    return Math.min(1, rms * 4);
  }
  async close() { this.stopMusic(); this.mic?.disconnect(); await this.context.close().catch(() => {}); }
}

// ---------------------------------------------------------------- recorder

export type TakeSession = {
  readonly meta: TakeMeta;
  readonly state: () => "recording" | "paused" | "stopped";
  /** Seconds recorded so far, not counting pauses. */
  readonly seconds: () => number;
  readonly bytes: () => number;
  pause(): void;
  resume(): void;
  /** Stop and keep everything recorded. */
  stop(): Promise<TakeMeta>;
  /** Stop and throw the take away (Restart). */
  discard(): Promise<void>;
};

/**
 * Start recording `stream` into a file on the device. Chunks are written to disk every second,
 * so even a crash loses at most about a second.
 */
export async function startTake(stream: MediaStream, options: {
  title: string; width: number; height: number; quality: Quality; onProblem: (message: string) => void;
  /** Injectable for tests. */
  makeRecorder?: (stream: MediaStream, options: MediaRecorderOptions) => MediaRecorder;
  isTypeSupported?: (type: string) => boolean;
}): Promise<TakeSession> {
  const supported = options.isTypeSupported ?? ((t: string) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t));
  const picked = pickRecorderType(supported);
  if (!picked) throw new Error("This browser can't record video. Use Safari on iPhone/iPad, or Chrome or Edge on a computer.");
  const id = crypto.randomUUID();
  const file = `camera-take-${id}.${picked.extension === "mp4" ? "rec.mp4" : "rec.webm"}`;
  const disk = await createVideoFile(undefined, { name: file, keep: true, maxBytes: maxTakeBytes });
  const recorderOptions: MediaRecorderOptions = { mimeType: picked.mimeType, videoBitsPerSecond: recorderBitrate(options.quality), audioBitsPerSecond: 160_000 };
  let recorder: MediaRecorder;
  try {
    recorder = options.makeRecorder ? options.makeRecorder(stream, recorderOptions) : new MediaRecorder(stream, recorderOptions);
  } catch {
    // Some browsers refuse the bitrate settings; the format alone still works.
    recorder = options.makeRecorder ? options.makeRecorder(stream, { mimeType: picked.mimeType }) : new MediaRecorder(stream, { mimeType: picked.mimeType });
  }
  const type = (recorder.mimeType || picked.mimeType).split(";")[0] || "video/mp4";
  const meta: TakeMeta = {
    id, title: options.title, at: new Date().toISOString(), status: "recording", file,
    type, extension: type.includes("mp4") ? "mp4" : "webm", seconds: 0, bytes: 0, width: options.width, height: options.height,
  };
  await putTake(meta);

  let writing: Promise<void> = Promise.resolve();
  let failed: Error | null = null;
  let lastSaved = 0;
  let runningSince = performance.now(), banked = 0, state: "recording" | "paused" | "stopped" = "recording";
  const seconds = () => banked + (state === "recording" ? (performance.now() - runningSince) / 1000 : 0);
  recorder.ondataavailable = event => {
    if (!event.data?.size || failed) return;
    writing = writing.then(async () => {
      if (disk.size + event.data.size > maxTakeBytes) throw new Error("This take reached the size limit for the device and was stopped. Everything up to here is kept.");
      await disk.write(event.data);
      meta.bytes = disk.size;
      meta.seconds = seconds();
      if (performance.now() - lastSaved > 5000) { lastSaved = performance.now(); await putTake(meta).catch(() => {}); }
    }).catch(error => {
      failed = error instanceof Error ? error : new Error("Saving the recording failed. The device may be full.");
      options.onProblem(failed.message);
      try { if (recorder.state !== "inactive") recorder.stop(); } catch { /* already stopped */ }
    });
  };
  recorder.onerror = () => options.onProblem("The recording stopped unexpectedly. Everything recorded so far is kept.");
  recorder.start(1000);

  const stopped = new Promise<void>(resolve => { recorder.addEventListener("stop", () => resolve(), { once: true }); });
  async function end() {
    if (state !== "stopped") {
      banked = seconds(); state = "stopped";
      try { if (recorder.state !== "inactive") recorder.stop(); } catch { /* stopped */ }
    }
    await stopped;
    await writing;
    await disk.finish(meta.type).catch(() => undefined);
  }
  return {
    meta,
    state: () => state,
    seconds,
    bytes: () => disk.size,
    pause() {
      if (state !== "recording") return;
      banked = seconds(); state = "paused";
      try { recorder.pause(); } catch { /* browser without pause */ }
    },
    resume() {
      if (state !== "paused") return;
      runningSince = performance.now(); state = "recording";
      try { recorder.resume(); } catch { /* browser without pause */ }
    },
    async stop() {
      await end();
      meta.seconds = banked; meta.bytes = disk.size;
      if (!meta.bytes) { await removeFile(file); throw failed ?? new Error("Nothing was recorded. Check camera and microphone access, then try again."); }
      await putTake(meta);
      return meta;
    },
    async discard() {
      await end().catch(() => {});
      await disk.dispose().catch(() => {});
      const { deleteTake } = await import("./device-store");
      await deleteTake(meta).catch(() => {});
    },
  };
}

// ---------------------------------------------------------------- finishing

/**
 * Turn a recorded take into an ordinary MP4 (H.264 + AAC), the format iPhone Photos and social apps accept.
 * When the recorder already made H.264 + AAC this only rewrites the container (fast, no quality loss).
 * Otherwise the picture and/or sound are re-encoded on this device. If this browser cannot make MP4 at all,
 * the take is kept in its own format with a plain note: it is never renamed.
 */
export async function finishTake(meta: TakeMeta, progress: (fraction: number) => void, signal?: AbortSignal): Promise<TakeMeta> {
  const media = await import("mediabunny");
  const raw = await readTakeFile(meta);
  const input = new media.Input({ source: new media.BlobSource(raw), formats: media.ALL_FORMATS });
  const video = await input.getPrimaryVideoTrack().catch(() => null);
  const audio = await input.getPrimaryAudioTrack().catch(() => null);
  if (!video) throw new Error("This recording has no picture. It may have been cut off before the first second was saved.");
  const iphoneReady = video.codec === "avc" && (!audio || audio.codec === "aac");
  const formatNote = "This browser recorded in a format some iPhone apps may not accept. Recording in Safari (iPhone/iPad) or Chrome/Edge on Windows or Mac gives the best result.";
  const keepAsIs = async (note: string) => {
    const done: TakeMeta = { ...meta, status: "ready", note, bytes: raw.size };
    try { done.seconds = await input.computeDuration(); } catch { /* keep the timer's value */ }
    await putTake(done);
    return done;
  };
  const width = video.displayWidth || meta.width, height = video.displayHeight || meta.height;
  const videoOk = video.codec === "avc" || await media.canEncodeVideo("avc", { width, height }).catch(() => false);
  if (!videoOk) return keepAsIs(meta.extension === "mp4" ? (iphoneReady ? "" : formatNote) : "This browser can't make MP4. The video is saved as WebM; use Safari, Chrome or Edge for MP4.");
  const audioAac = !audio || audio.codec === "aac" || await media.canEncodeAudio("aac").catch(() => false);
  if (!audioAac && meta.extension === "mp4" && video.codec === "avc") return keepAsIs(formatNote);

  const name = `camera-take-${meta.id}.mp4`;
  const out = await createVideoFile(undefined, { name, keep: true, maxBytes: maxTakeBytes });
  const output = new media.Output({ format: new media.Mp4OutputFormat({ fastStart: false }), target: new media.StreamTarget(out.stream, { chunked: true, chunkSize: 1024 * 1024 }) });
  let conversion: Awaited<ReturnType<typeof media.Conversion.init>> | null = null;
  const cancel = () => { void conversion?.cancel(); };
  signal?.addEventListener("abort", cancel, { once: true });
  try {
    conversion = await media.Conversion.init({
      input, output,
      // Already H.264 / AAC: copied as they are (fast, no quality lost). Otherwise re-encoded here.
      video: video.codec === "avc" ? { codec: "avc" } : { codec: "avc", bitrate: recorderBitrate(height >= 1080 || width >= 1080 ? 1080 : 720) },
      audio: !audio ? { discard: true } : audio.codec === "aac" ? { codec: "aac" } : audioAac ? { codec: "aac", bitrate: 160_000 } : { codec: audio.codec === "opus" ? "opus" : "aac" },
    });
    // Never accept a result that lost the picture or the sound.
    const kept = conversion.utilizedTracks.map(track => track.type);
    if (!conversion.isValid || !kept.includes("video") || (audio && !kept.includes("audio"))) throw new Error("This recording could not be turned into an MP4 here.");
    conversion.onProgress = fraction => progress(Math.min(0.99, fraction));
    await conversion.execute();
    const file = await out.finish("video/mp4");
    let seconds = meta.seconds;
    try { seconds = await input.computeDuration(); } catch { /* timer value */ }
    const done: TakeMeta = { ...meta, status: "ready", file: name, type: "video/mp4", extension: "mp4", bytes: file.size, seconds, width, height,
      note: audioAac ? undefined : formatNote };
    await putTake(done);
    await removeFile(meta.file);
    progress(1);
    return done;
  } catch {
    await out.dispose().catch(() => {});
    if (signal?.aborted) throw new Error("Stopped. The original recording is kept.");
    // The original recording is still safe on the device.
    if (meta.extension === "mp4") return keepAsIs(iphoneReady ? "" : formatNote);
    return keepAsIs("MP4 could not be made on this browser, so the video is saved as WebM. Use Safari, Chrome or Edge for MP4.");
  } finally {
    signal?.removeEventListener("abort", cancel);
  }
}
