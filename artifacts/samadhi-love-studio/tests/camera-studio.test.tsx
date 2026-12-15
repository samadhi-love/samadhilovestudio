import "fake-indexeddb/auto";
import test from "node:test";
import assert from "node:assert/strict";
import {
  coverCrop, defaultScene, dragWindow, fitText, frameSize, hitsWindow, isRightToLeft, layoutBoxes, layouts, smallWindowRect, wrapText,
} from "../app/camera/composition";
import { formatClock, pickRecorderType, recorderTypes, startTake, finishTake } from "../app/camera/recorder";
import { listTakes, readTakeFile, resetDeviceStoreForTests, saveProject, loadProject, saveMedia, loadMedia } from "../app/camera/device-store";

// ---------------------------------------------------------------- an in-memory stand-in for the browser's private file storage
class MemoryFile {
  bytes = new Uint8Array(0);
  write(position: number, data: Uint8Array) {
    const end = position + data.byteLength;
    if (end > this.bytes.byteLength) { const grown = new Uint8Array(end); grown.set(this.bytes); this.bytes = grown; }
    this.bytes.set(data, position);
  }
}
function memoryStorage() {
  const files = new Map<string, MemoryFile>();
  const root = {
    async getFileHandle(name: string, options?: { create?: boolean }) {
      if (!files.has(name)) { if (!options?.create) throw new DOMException("missing", "NotFoundError"); files.set(name, new MemoryFile()); }
      const file = files.get(name)!;
      return {
        async createWritable() {
          return {
            async write(chunk: { type: "write"; position: number; data: Uint8Array }) { file.write(chunk.position, chunk.data); },
            async close() {}, async abort() {},
          };
        },
        async getFile() { return new File([file.bytes.slice()], name); },
      };
    },
    async removeEntry(name: string) { files.delete(name); },
  };
  return { files, root };
}
const storage = memoryStorage();
Object.defineProperty(globalThis, "navigator", { value: { storage: { getDirectory: async () => storage.root, estimate: async () => ({ quota: 1e9, usage: 0 }) } }, configurable: true });
Object.defineProperty(globalThis, "window", { value: { addEventListener() {} }, configurable: true });

// A stand-in recorder that hands out chunks the way the browser does (one per second).
class FakeRecorder extends EventTarget {
  state: "inactive" | "recording" | "paused" = "inactive";
  mimeType: string;
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(_stream: unknown, options: MediaRecorderOptions) { super(); this.mimeType = options.mimeType ?? ""; }
  start() { this.state = "recording"; }
  pause() { this.state = "paused"; }
  resume() { this.state = "recording"; }
  emit(text: string) { this.ondataavailable?.({ data: new Blob([text]) }); }
  stop() { this.emit("END"); this.state = "inactive"; queueMicrotask(() => this.dispatchEvent(new Event("stop"))); }
}

// ---------------------------------------------------------------- layout rules
test("video shapes come out at the right sizes, always even numbers", () => {
  assert.deepEqual(frameSize("vertical", 1080), { width: 1080, height: 1920 });
  assert.deepEqual(frameSize("wide", 1080), { width: 1920, height: 1080 });
  assert.deepEqual(frameSize("square", 1080), { width: 1080, height: 1080 }, "square is 1080×1080, not 1920×1920");
  assert.deepEqual(frameSize("portrait", 1080), { width: 1080, height: 1350 });
  assert.deepEqual(frameSize("vertical", 720), { width: 720, height: 1280 });
  for (const shape of ["vertical", "wide", "square", "portrait"] as const) for (const q of [720, 1080] as const) {
    const { width, height } = frameSize(shape, q);
    assert.equal(width % 2, 0); assert.equal(height % 2, 0);
  }
});

test("every layout places the picture and camera inside the frame; picture-only has no camera", () => {
  const W = 1080, H = 1920, win = { x: 0.74, y: 0.2, size: 0.38 };
  assert.equal(layouts.length, 6);
  for (const { id, camera, image } of layouts) {
    const b = layoutBoxes(id, win, "rounded", W, H);
    assert.equal(!!b.camera, camera, id + " camera");
    assert.equal(!!b.image, image, id + " picture");
    for (const r of [b.image, b.camera]) if (r) {
      assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= W + 1e-6 && r.y + r.h <= H + 1e-6, id + " stays inside");
    }
  }
  assert.equal(layoutBoxes("image-cam", win, "rounded", W, H).small, "camera");
  assert.equal(layoutBoxes("cam-image", win, "rounded", W, H).small, "image");
  const side = layoutBoxes("side", win, "rect", W, H), stack = layoutBoxes("stack", win, "rect", W, H);
  assert.equal(side.image!.w + side.camera!.w, W);
  assert.equal(stack.image!.h + stack.camera!.h, H);
  assert.equal(layoutBoxes("image-cam", win, "rect", W, H, false).camera, null, "camera off: the picture fills the frame");
});

test("the small window keeps its shape, stays inside the frame, and can be dragged but never off screen", () => {
  const circle = smallWindowRect({ x: 0.5, y: 0.5, size: 0.4 }, "circle", 1080, 1920);
  assert.equal(circle.w, circle.h, "circle is round");
  const portrait = smallWindowRect({ x: 0.5, y: 0.5, size: 0.4 }, "rounded", 1080, 1920);
  assert.ok(Math.abs(portrait.w / portrait.h - 0.75) < 1e-9, "portrait window on a phone-shaped video");
  const corner = smallWindowRect({ x: 2, y: -1, size: 0.4 }, "rect", 1080, 1920);
  assert.ok(corner.x + corner.w <= 1080 && corner.y >= 0, "clamped into the frame");
  let win = { x: 0.5, y: 0.5, size: 0.3 };
  win = dragWindow(win, 100, -50, "rect", 1080, 1920);
  const moved = smallWindowRect(win, "rect", 1080, 1920), start = smallWindowRect({ x: 0.5, y: 0.5, size: 0.3 }, "rect", 1080, 1920);
  assert.ok(Math.abs(moved.x - start.x - 100) < 1e-6 && Math.abs(moved.y - start.y + 50) < 1e-6);
  const far = smallWindowRect(dragWindow(win, 99999, 99999, "rect", 1080, 1920), "rect", 1080, 1920);
  assert.ok(Math.abs(far.x + far.w - 1080) < 1e-6 && Math.abs(far.y + far.h - 1920) < 1e-6, "stops at the edge");
  assert.ok(hitsWindow(moved.x + 5, moved.y + 5, moved));
  assert.ok(!hitsWindow(moved.x - 5, moved.y, moved));
});

test("pictures fill their box without stretching", () => {
  const crop = coverCrop(4000, 3000, { x: 0, y: 0, w: 1080, h: 1920 });
  assert.ok(Math.abs(crop.sw / crop.sh - 1080 / 1920) < 1e-9, "same shape as the box");
  assert.ok(crop.sx > 0 && crop.sy === 0, "sides trimmed, centred");
});

test("words wrap, keep the writer's line breaks, shrink to fit, and Arabic reads right to left", () => {
  const measure = (s: string) => s.length * 10;
  assert.deepEqual(wrapText("one two three four", 100, measure), ["one two", "three four"]);
  assert.deepEqual(wrapText("first line\nsecond", 1000, measure), ["first line", "second"]);
  const fit = fitText("a long teaching about love and light that needs room", 300, 60, 64, (s, size) => s.length * size * 0.5);
  assert.ok(fit.size < 64 && fit.lines.length * fit.size * 1.28 <= 60);
  assert.equal(isRightToLeft("أنا الحب، أنا النور"), true);
  assert.equal(isRightToLeft("I AM LOVE, I AM LIGHT"), false);
  assert.equal(isRightToLeft("SAMADHI LOVE · حب"), false, "mostly English stays left to right");
  assert.equal(defaultScene("SAMADHI LOVE").signature, "SAMADHI LOVE");
  assert.equal(defaultScene().signature, "", "no artist name forced on other members");
});

// ---------------------------------------------------------------- recorder format choice
test("real MP4 (H.264 + AAC) is chosen whenever the browser can make it; WebM only as a last resort", () => {
  assert.deepEqual(pickRecorderType(t => t === "video/mp4"), { mimeType: "video/mp4", extension: "mp4" }, "iPhone Safari");
  assert.equal(pickRecorderType(() => true)!.mimeType, recorderTypes[0], "best H.264 + AAC first");
  assert.deepEqual(pickRecorderType(t => t.startsWith("video/webm")), { mimeType: "video/webm;codecs=h264,opus", extension: "webm" });
  assert.equal(pickRecorderType(() => false), null);
  assert.equal(pickRecorderType(() => { throw new Error("old browser"); }), null);
  assert.equal(formatClock(0), "0:00");
  assert.equal(formatClock(65.9), "1:05");
  assert.equal(formatClock(3725), "1:02:05");
});

// ---------------------------------------------------------------- recording to the device
test("a take is written to the device while recording, survives pause, and is listed with its size", async () => {
  resetDeviceStoreForTests();
  let recorder: FakeRecorder | undefined;
  const take = await startTake({} as MediaStream, {
    title: "Love and light", width: 1080, height: 1920, quality: 1080, onProblem: message => assert.fail(message),
    isTypeSupported: t => t === "video/mp4",
    makeRecorder: (stream, options) => (recorder = new FakeRecorder(stream, options)) as unknown as MediaRecorder,
  });
  assert.equal(take.state(), "recording");
  recorder!.emit("AAA");
  recorder!.emit("BBB");
  take.pause(); assert.equal(take.state(), "paused"); assert.equal(recorder!.state, "paused");
  take.resume(); assert.equal(recorder!.state, "recording");
  recorder!.emit("CCC");
  await new Promise(r => setTimeout(r, 10));
  const onDisk = [...storage.files.keys()].find(name => name.startsWith("camera-take-"))!;
  assert.ok(onDisk.endsWith(".rec.mp4"), "named as what it is");
  assert.equal(new TextDecoder().decode(storage.files.get(onDisk)!.bytes), "AAABBBCCC", "already on disk before Stop: a crash keeps it");
  const meta = await take.stop();
  assert.equal(meta.status, "recording", "raw take waits to be finished into MP4");
  assert.equal(meta.extension, "mp4");
  assert.equal(meta.bytes, 12);
  assert.equal(await (await readTakeFile(meta)).text(), "AAABBBCCCEND");
  const listed = await listTakes();
  assert.equal(listed[0].id, meta.id);
  assert.equal(listed[0].title, "Love and light");
});

test("Restart throws the take away completely", async () => {
  let recorder: FakeRecorder | undefined;
  const take = await startTake({} as MediaStream, {
    title: "x", width: 720, height: 1280, quality: 720, onProblem() {},
    isTypeSupported: t => t.startsWith("video/webm"),
    makeRecorder: (s, o) => (recorder = new FakeRecorder(s, o)) as unknown as MediaRecorder,
  });
  recorder!.emit("123");
  const name = take.meta.file;
  assert.ok(name.endsWith(".rec.webm"), "a WebM recording is never named .mp4");
  await take.discard();
  assert.equal(storage.files.has(name), false);
  assert.ok(!(await listTakes()).some(t => t.id === take.meta.id));
});

test("a take with nothing in it is not kept", async () => {
  const take = await startTake({} as MediaStream, {
    title: "empty", width: 720, height: 1280, quality: 720, onProblem() {},
    isTypeSupported: () => true,
    makeRecorder: (s, o) => { const r = new FakeRecorder(s, o); r.stop = () => { r.state = "inactive"; queueMicrotask(() => r.dispatchEvent(new Event("stop"))); }; return r as unknown as MediaRecorder; },
  });
  await assert.rejects(take.stop(), /Nothing was recorded/);
  assert.equal(storage.files.has(take.meta.file), false);
});

test("finishing a file that isn't a video gives a plain message instead of a broken file", async () => {
  await assert.rejects(finishTake({ id: "bad", title: "bad", at: new Date().toISOString(), status: "recording", file: "camera-take-missing.rec.mp4", type: "video/mp4", extension: "mp4", seconds: 1, bytes: 1, width: 1, height: 1 }, () => {}));
});

test("the project (layout, words, pictures, music) is saved on the device and comes back", async () => {
  const scene = { ...defaultScene("SAMADHI LOVE"), layout: "side", slides: [{ id: "s1", image: "pic-1", text: "From the silence… comes the light." }] };
  await saveProject({ scene, updatedAt: "now", music: { id: "music-1", name: "song.mp3" } });
  await saveMedia("pic-1", new Blob(["picture"], { type: "image/png" }));
  const back = await loadProject();
  assert.equal((back!.scene as typeof scene).slides[0].text, "From the silence… comes the light.");
  assert.equal((back!.scene as typeof scene).layout, "side");
  assert.equal(await (await loadMedia("pic-1"))!.text(), "picture");
});
