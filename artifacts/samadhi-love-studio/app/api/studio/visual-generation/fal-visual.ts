import { visualRatio, type VisualMode } from "../../../visual-generation-data";
import type { VideoFormat } from "../../../lyric-video-data";

/**
 * Smart routing for music-video items (approved by the owner, Dec 2026).
 * Each kind of creation has a first-choice service and a backup. The owner can change the order
 * without a rebuild through the STUDIO_VISUAL_ROUTE secret, e.g. "image=fal,elevenlabs;video=elevenlabs,fal".
 */
export type VisualService = "fal" | "elevenlabs";
export const defaultVisualRoute: Record<VisualMode, VisualService[]> = {
  image: ["fal", "elevenlabs"],
  animate: ["fal", "elevenlabs"],
  video: ["fal", "elevenlabs"],
  sing: ["fal", "elevenlabs"],
};
export function visualRoute(mode: VisualMode, setting?: string | null): VisualService[] {
  const fallback = defaultVisualRoute[mode];
  if (!setting?.trim()) return fallback;
  for (const part of setting.split(";")) {
    const [name, list] = part.split("=").map(s => s?.trim().toLowerCase());
    if (name !== mode || !list) continue;
    const services = [...new Set(list.split(",").map(s => s.trim()))].filter((s): s is VisualService => s === "fal" || s === "elevenlabs");
    return services.length ? services : fallback;
  }
  return fallback;
}

/** fal models used for each kind of creation. Kept in one place so a better model is a one-line change. */
export const falVisualModels = {
  image: "fal-ai/nano-banana",
  imageWithPhotos: "fal-ai/nano-banana/edit",
  animate: "fal-ai/kling-video/v2.5-turbo/pro/image-to-video",
  video: "fal-ai/kling-video/v2.5-turbo/pro/text-to-video",
  sing: "fal-ai/creatify/aurora",
} as const;
export const falVisualEndpoint = (mode: VisualMode, withPhotos: boolean) =>
  mode === "image" ? (withPhotos ? falVisualModels.imageWithPhotos : falVisualModels.image) : falVisualModels[mode];
/** fal keeps a job's status and result under its app ("owner/app"), not under the model's sub-path. */
export const falQueueApp = (endpoint: string) => endpoint.split("/").slice(0, 2).join("/");

type Inline = { content_base64: string; mime_type: string };
const dataUri = (file: Inline) => `data:${file.mime_type};base64,${file.content_base64}`;
const negative = "blur, distortion, low quality, text, watermark";

export function falVisualPayload(mode: VisualMode, prompt: string, format: VideoFormat, reference?: Inline, images: Inline[] = [], audio?: Inline) {
  if (mode === "sing") {
    if (!reference || !audio) throw new Error("A singing shot needs the singer's photo and the sung part.");
    return { image_url: dataUri(reference), audio_url: dataUri(audio), resolution: "720p" };
  }
  if (mode === "image") {
    const common = { prompt, aspect_ratio: visualRatio(format, mode), output_format: "png", num_images: 1 };
    return images.length ? { ...common, image_urls: images.slice(0, 5).map(dataUri) } : common;
  }
  if (mode === "animate") {
    if (!reference) throw new Error("Choose an image to animate.");
    return { prompt, image_url: dataUri(reference), duration: "5", negative_prompt: negative };
  }
  const ratio = format === "vertical" ? "9:16" : format === "square" ? "1:1" : "16:9";
  return { prompt, duration: "5", aspect_ratio: ratio, negative_prompt: negative };
}

/** Reads the finished file from a fal result: pictures come as images[0], videos as video. */
export function falVisualOutput(mode: VisualMode, result: Record<string, unknown>): { url: string; mime: string } | null {
  const file = mode === "image"
    ? (Array.isArray(result.images) ? result.images[0] : undefined)
    : result.video;
  if (!file || typeof file !== "object") return null;
  const { url, content_type } = file as { url?: unknown; content_type?: unknown };
  if (typeof url !== "string") return null;
  const guess = mode === "image" ? (/\.jpe?g(\?|$)/i.test(url) ? "image/jpeg" : /\.webp(\?|$)/i.test(url) ? "image/webp" : "image/png") : "video/mp4";
  const mime = typeof content_type === "string" && content_type ? content_type.split(";")[0].trim().toLowerCase() : guess;
  return { url, mime };
}

/** Plain words for fal answers that arrive before a job is accepted (nothing was charged by fal). */
export function falVisualFailure(status: number) {
  if (status === 401 || status === 403) return "The Studio's fal.ai key was refused. The owner should check FAL_KEY in Secrets.";
  if (status === 402) return "The Studio's fal.ai account needs more balance before it can make this.";
  if (status === 429) return "fal.ai is busy right now. Wait a moment before starting another one.";
  if ([400, 404, 422].includes(status)) return "fal.ai could not use this description or picture. Try a different description or photo.";
  return "fal.ai did not confirm this request. Check again shortly before generating again.";
}
