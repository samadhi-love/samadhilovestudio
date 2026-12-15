/**
 * Camera studio: how one frame is laid out and drawn.
 *
 * Everything the viewer sees in the finished video is drawn onto one canvas: the background or picture,
 * the camera, the words and the signature. The canvas itself is what gets recorded, so the preview is
 * exactly the video. Countdown, timer and buttons are page elements on top and are never recorded.
 *
 * Pure functions only (no DOM access), so the layout rules can be tested in Node.
 */

export type FrameShape = "vertical" | "wide" | "square" | "portrait";
export type Quality = 720 | 1080;
export type Layout = "image-cam" | "cam-image" | "side" | "stack" | "cam-full" | "image-full";
export type WindowShape = "rect" | "rounded" | "circle";
export type TextPlace = "top" | "middle" | "bottom";
export type Backdrop = "gold" | "ivory" | "cosmic" | "dawn" | "forest";
export type Rect = { x: number; y: number; w: number; h: number };
/** The small window: centre position (0–1 of the frame) and width (share of the frame's shorter side). */
export type SmallWindow = { x: number; y: number; size: number };

export type Slide = { id: string; image?: string; text: string };
export type CameraScene = {
  shape: FrameShape;
  quality: Quality;
  layout: Layout;
  window: SmallWindow;
  windowShape: WindowShape;
  border: boolean;
  shadow: boolean;
  mirror: boolean;
  backdrop: Backdrop;
  textPlace: TextPlace;
  textSize: number;
  signature: string;
  slides: Slide[];
};

export const frameShapes: Record<FrameShape, { label: string; ratio: [number, number] }> = {
  vertical: { label: "Phone · 9:16", ratio: [9, 16] },
  wide: { label: "YouTube · 16:9", ratio: [16, 9] },
  square: { label: "Square · 1:1", ratio: [1, 1] },
  portrait: { label: "Instagram · 4:5", ratio: [4, 5] },
};

export const layouts: { id: Layout; label: string; camera: boolean; image: boolean }[] = [
  { id: "image-cam", label: "Picture + small camera", camera: true, image: true },
  { id: "cam-image", label: "Camera + small picture", camera: true, image: true },
  { id: "side", label: "Side by side", camera: true, image: true },
  { id: "stack", label: "Top and bottom", camera: true, image: true },
  { id: "cam-full", label: "Camera full screen", camera: true, image: false },
  { id: "image-full", label: "Picture + voice only", camera: false, image: true },
];

export const backdrops: Record<Backdrop, { label: string; stops: [string, string, string]; text: string }> = {
  gold: { label: "Golden light", stops: ["#f6dfa6", "#b98a3e", "#3a2712"], text: "#fff8e6" },
  ivory: { label: "Ivory & gold", stops: ["#fffdf7", "#f3e8d2", "#d9c3a0"], text: "#5b4318" },
  cosmic: { label: "Cosmic night", stops: ["#5d78b8", "#1d2350", "#080a1c"], text: "#f6f1ff" },
  dawn: { label: "Rose dawn", stops: ["#f3c1b8", "#a2607c", "#2d1834"], text: "#fff3ef" },
  forest: { label: "Nature & peace", stops: ["#cfe3c3", "#5f8a63", "#1c2d22"], text: "#f6fff2" },
};

export const defaultScene = (signature = ""): CameraScene => ({
  shape: "vertical",
  quality: 1080,
  layout: "image-cam",
  window: { x: 0.74, y: 0.2, size: 0.38 },
  windowShape: "rounded",
  border: true,
  shadow: true,
  mirror: true,
  backdrop: "gold",
  textPlace: "bottom",
  textSize: 1,
  signature,
  slides: [{ id: "slide-1", text: "" }],
});

const even = (n: number) => Math.round(n / 2) * 2;
/** Output size in pixels. Encoders need even numbers. */
export function frameSize(shape: FrameShape, quality: Quality) {
  const [a, b] = frameShapes[shape].ratio;
  const short = quality; // 1080 or 720 on the shorter side
  return a >= b
    ? { width: even((short * a) / b), height: short }
    : { width: short, height: even((short * b) / a) };
}

export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Aspect (width ÷ height) of the small window. */
export function windowAspect(shape: WindowShape, frameW: number, frameH: number) {
  if (shape === "circle") return 1;
  return frameH > frameW ? 3 / 4 : 4 / 3;
}

/** The small window's rectangle, always kept fully inside the frame. */
export function smallWindowRect(win: SmallWindow, shape: WindowShape, frameW: number, frameH: number): Rect {
  const size = clamp(win.size, 0.15, 0.7);
  const aspect = windowAspect(shape, frameW, frameH);
  let w = Math.min(frameW, frameH) * size;
  let h = w / aspect;
  if (h > frameH * 0.9) { h = frameH * 0.9; w = h * aspect; }
  const x = clamp(win.x * frameW - w / 2, 0, frameW - w);
  const y = clamp(win.y * frameH - h / 2, 0, frameH - h);
  return { x, y, w, h };
}

export type Boxes = { image: Rect | null; camera: Rect | null; small: "camera" | "image" | null };
/** Where the picture and the camera go for each layout. */
export function layoutBoxes(layout: Layout, win: SmallWindow, shape: WindowShape, W: number, H: number, cameraOn = true): Boxes {
  const full: Rect = { x: 0, y: 0, w: W, h: H };
  if (!cameraOn && layout !== "cam-full") return { image: full, camera: null, small: null };
  switch (layout) {
    case "image-cam": return { image: full, camera: smallWindowRect(win, shape, W, H), small: "camera" };
    case "cam-image": return { image: smallWindowRect(win, shape, W, H), camera: full, small: "image" };
    case "side": return { image: { x: 0, y: 0, w: W / 2, h: H }, camera: { x: W / 2, y: 0, w: W / 2, h: H }, small: null };
    case "stack": return { image: { x: 0, y: 0, w: W, h: H / 2 }, camera: { x: 0, y: H / 2, w: W, h: H / 2 }, small: null };
    case "cam-full": return { image: null, camera: cameraOn ? full : null, small: null };
    case "image-full": return { image: full, camera: null, small: null };
  }
}

/** Crop rectangle (in source pixels) that fills `box` without stretching. */
export function coverCrop(sourceW: number, sourceH: number, box: Rect) {
  const scale = Math.max(box.w / sourceW, box.h / sourceH);
  const sw = box.w / scale, sh = box.h / scale;
  return { sx: (sourceW - sw) / 2, sy: (sourceH - sh) / 2, sw, sh };
}

/** Is a point (frame pixels) inside the small window? Used to start dragging it. */
export function hitsWindow(px: number, py: number, rect: Rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

/** Move the small window by a drag of (dx, dy) frame pixels; result stays inside the frame. */
export function dragWindow(win: SmallWindow, dx: number, dy: number, shape: WindowShape, W: number, H: number): SmallWindow {
  const rect = smallWindowRect(win, shape, W, H);
  const x = clamp(rect.x + dx, 0, W - rect.w), y = clamp(rect.y + dy, 0, H - rect.h);
  return { ...win, x: (x + rect.w / 2) / W, y: (y + rect.h / 2) / H };
}

const rtlLetters = /[֐-ࣿיִ-﷿ﹰ-﻿]/g;
const latinLetters = /[A-Za-zÀ-ɏ]/g;
/** Right-to-left when most letters are Arabic/Hebrew script. */
export function isRightToLeft(text: string) {
  const rtl = text.match(rtlLetters)?.length ?? 0, ltr = text.match(latinLetters)?.length ?? 0;
  return rtl > 0 && rtl >= ltr;
}

/** Wrap words into lines no wider than `max`, keeping the writer's own line breaks. */
export function wrapText(text: string, max: number, measure: (s: string) => number) {
  const lines: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (!words.length) { if (lines.length) lines.push(""); continue; }
    let line = "";
    for (const word of words) {
      const next = line ? line + " " + word : word;
      if (line && measure(next) > max) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line);
  }
  while (lines.at(-1) === "") lines.pop();
  return lines;
}

/** Fit wrapped text into a box: shrink the font until it fits. */
export function fitText(text: string, maxW: number, maxH: number, startSize: number, measureAt: (s: string, size: number) => number) {
  let size = startSize;
  for (let i = 0; i < 40; i++) {
    const lines = wrapText(text, maxW, s => measureAt(s, size));
    const tallEnough = lines.length * size * 1.28 <= maxH;
    const narrowEnough = lines.every(l => measureAt(l, size) <= maxW * 1.02);
    if ((tallEnough && narrowEnough) || size <= 12) return { size, lines };
    size *= 0.9;
  }
  return { size, lines: wrapText(text, maxW, s => measureAt(s, size)) };
}

/** Fonts with Arabic coverage on each system, so Arabic letters join properly. */
export const textFont = (size: number, weight = 500) =>
  `${weight} ${Math.round(size)}px "Noto Naskh Arabic", "Geeza Pro", "Arabic Typesetting", Georgia, "Times New Roman", serif`;

export type FrameSources = {
  image?: { source: CanvasImageSource; width: number; height: number } | null;
  camera?: { source: CanvasImageSource; width: number; height: number } | null;
};

function roundedPath(ctx: CanvasRenderingContext2D, r: Rect, shape: WindowShape) {
  ctx.beginPath();
  if (shape === "circle") { ctx.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2, 0, 0, Math.PI * 2); return; }
  const radius = shape === "rounded" ? Math.min(r.w, r.h) * 0.08 : 0;
  if (radius && typeof ctx.roundRect === "function") ctx.roundRect(r.x, r.y, r.w, r.h, radius);
  else ctx.rect(r.x, r.y, r.w, r.h);
}

function paintSource(ctx: CanvasRenderingContext2D, item: NonNullable<FrameSources["image"]>, box: Rect, mirror = false) {
  if (!item.width || !item.height) return;
  const { sx, sy, sw, sh } = coverCrop(item.width, item.height, box);
  if (mirror) {
    ctx.save();
    ctx.translate(box.x * 2 + box.w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(item.source, sx, sy, sw, sh, box.x, box.y, box.w, box.h);
    ctx.restore();
  } else ctx.drawImage(item.source, sx, sy, sw, sh, box.x, box.y, box.w, box.h);
}

function paintBackdrop(ctx: CanvasRenderingContext2D, backdrop: Backdrop, box: Rect) {
  const stops = backdrops[backdrop].stops;
  const g = ctx.createRadialGradient(box.x + box.w / 2, box.y + box.h * 0.32, 0, box.x + box.w / 2, box.y + box.h / 2, Math.max(box.w, box.h) * 0.78);
  g.addColorStop(0, stops[0]); g.addColorStop(0.5, stops[1]); g.addColorStop(1, stops[2]);
  ctx.fillStyle = g;
  ctx.fillRect(box.x, box.y, box.w, box.h);
}

const gold = "#e6c77f";

/** Draw one complete frame of the video. `slide` is the picture/words currently on screen. */
export function drawCameraFrame(ctx: CanvasRenderingContext2D, scene: CameraScene, slide: Slide | undefined, sources: FrameSources, cameraOn: boolean) {
  const W = ctx.canvas.width, H = ctx.canvas.height, unit = Math.min(W, H) / 1080;
  const boxes = layoutBoxes(scene.layout, scene.window, scene.windowShape, W, H, cameraOn && !!sources.camera);
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  paintBackdrop(ctx, scene.backdrop, { x: 0, y: 0, w: W, h: H });

  const paintBox = (kind: "image" | "camera", box: Rect) => {
    const small = boxes.small === kind;
    ctx.save();
    if (small) {
      if (scene.shadow) {
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 28 * unit; ctx.shadowOffsetY = 8 * unit;
        roundedPath(ctx, box, scene.windowShape); ctx.fillStyle = "#000"; ctx.fill();
        ctx.restore();
      }
      roundedPath(ctx, box, scene.windowShape);
      ctx.clip();
    }
    if (kind === "image") {
      if (sources.image) paintSource(ctx, sources.image, box);
      else paintBackdrop(ctx, scene.backdrop, box);
    } else if (sources.camera) paintSource(ctx, sources.camera, box, scene.mirror);
    ctx.restore();
    if (small && scene.border) {
      ctx.save();
      roundedPath(ctx, box, scene.windowShape);
      ctx.strokeStyle = gold; ctx.lineWidth = 6 * unit; ctx.stroke();
      ctx.restore();
    }
  };
  // Full-size box first, the small window on top.
  const order: ("image" | "camera")[] = boxes.small === "image" ? ["camera", "image"] : ["image", "camera"];
  for (const kind of order) { const box = boxes[kind]; if (box) paintBox(kind, box); }

  // Words
  const text = slide?.text.trim() ?? "";
  if (text) {
    const rtl = isRightToLeft(text);
    const maxW = W * 0.84, bandH = H * (scene.textPlace === "middle" ? 0.5 : 0.3);
    const start = 64 * unit * clamp(scene.textSize, 0.5, 2);
    const measureAt = (s: string, size: number) => { ctx.font = textFont(size); return ctx.measureText(s).width; };
    const { size, lines } = fitText(text, maxW, bandH, start, measureAt);
    const lineH = size * 1.28, blockH = lines.length * lineH;
    const centreY = scene.textPlace === "top" ? H * 0.06 + blockH / 2 + 24 * unit
      : scene.textPlace === "middle" ? H / 2 : H - H * 0.09 - blockH / 2 - 24 * unit;
    // A soft band behind the words keeps them readable over any picture.
    const pad = 26 * unit;
    const widest = Math.max(...lines.map(l => measureAt(l, size)));
    ctx.save();
    ctx.fillStyle = "rgba(10,8,4,.42)";
    const band = { x: W / 2 - widest / 2 - pad, y: centreY - blockH / 2 - pad * 0.7, w: widest + pad * 2, h: blockH + pad * 1.4 };
    if (typeof ctx.roundRect === "function") { ctx.beginPath(); ctx.roundRect(band.x, band.y, band.w, band.h, 22 * unit); ctx.fill(); }
    else ctx.fillRect(band.x, band.y, band.w, band.h);
    ctx.restore();
    ctx.font = textFont(size);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = rtl ? "rtl" : "ltr";
    ctx.fillStyle = "#fff8e6";
    ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 10 * unit;
    lines.forEach((line, i) => ctx.fillText(line, W / 2, centreY + (i - (lines.length - 1) / 2) * lineH));
    ctx.shadowBlur = 0;
  }

  // Signature
  const signature = scene.signature.trim();
  if (signature) {
    ctx.font = textFont(38 * unit, 600);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.direction = isRightToLeft(signature) ? "rtl" : "ltr";
    ctx.fillStyle = gold;
    ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 8 * unit;
    ctx.fillText(signature, W / 2, H - H * 0.035, W * 0.9);
  }
  ctx.restore();
  return boxes;
}
