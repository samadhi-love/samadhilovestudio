import { readReply } from "./read-reply";
import type { VisualJob, VisualMode } from "./visual-generation-data";
import type { VideoFormat } from "./lyric-video-data";

export const visualEndpoint = "/api/studio/visual-generation";
export type VisualLibrary = { configured: boolean; jobs: VisualJob[]; images: { id: string; label: string }[] };

export async function loadVisualLibrary(song: string, signal?: AbortSignal) {
  const response = await fetch(visualEndpoint + "?song=" + encodeURIComponent(song), { signal, credentials: "same-origin" });
  return readReply<VisualLibrary>(response, "Your saved pictures could not load.");
}

export type CreateVisual = {
  song: string; source: string; id: string; mode: VisualMode; prompt: string; format: VideoFormat;
  reference?: string; references?: string[];
  /** Singing shots: the prepared piece of the song (a private WAV). */
  audio?: string;
};

/** Starts one paid generation. The id makes it safe to retry: the server never charges twice for the same id. */
export async function createVisual(input: CreateVisual) {
  const response = await fetch(visualEndpoint, {
    method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
    body: JSON.stringify({ action: "create", ...input, reference: input.reference ?? "", ...(input.references?.length ? { references: input.references } : {}), ...(input.audio ? { audio: input.audio } : {}), billingConsent: true, rightsConsent: true }),
  });
  return (await readReply<{ job: VisualJob }>(response, "This picture could not start.")).job;
}

export async function refreshVisual(song: string, id: string) {
  const response = await fetch(visualEndpoint, {
    method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
    body: JSON.stringify({ action: "refresh", song, id }),
  });
  return (await readReply<{ job: VisualJob }>(response, "This picture's status could not be checked.")).job;
}
