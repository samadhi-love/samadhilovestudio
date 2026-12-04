import { readReply } from "./read-reply";
import type { VisualJob, VisualMode } from "./visual-generation-data";
import type { VideoFormat } from "./lyric-video-data";

export const visualEndpoint = "/api/studio/visual-generation";
/** How music video items are paid: Studio credits (with prices) or the member's own ElevenLabs account. */
export type VisualCredits = { funding: "studio"; balance: number; prices: { picture: number; clip: number; singingPerSecond: number } } | { funding: "own" };
export type VisualLibrary = { configured: boolean; jobs: VisualJob[]; images: { id: string; label: string }[]; credits?: VisualCredits };
/** The exact credits one item costs; singing is priced by the seconds of the prepared audio. */
export function visualCreditPrice(credits: VisualCredits | undefined, mode: VisualMode, singSeconds = 0) {
  if (credits?.funding !== "studio") return 0;
  return mode === "image" ? credits.prices.picture : mode === "sing" ? Math.ceil(Math.max(0, singSeconds) * credits.prices.singingPerSecond) : credits.prices.clip;
}

export async function loadVisualLibrary(song: string, signal?: AbortSignal) {
  const response = await fetch(visualEndpoint + "?song=" + encodeURIComponent(song), { signal, credentials: "same-origin" });
  return readReply<VisualLibrary>(response, "Your saved pictures could not load.");
}

export type CreateVisual = {
  song: string; source: string; id: string; mode: VisualMode; prompt: string; format: VideoFormat;
  reference?: string; references?: string[];
  /** Singing shots: the prepared piece of the song (a private WAV). */
  audio?: string;
  /** When paying with Studio credits: the exact credits the member approved for this item. */
  creditsAccepted?: number;
  /** Required for photos of a person and singing shots: the person is the member, or an adult who gave permission. */
  faceConsent?: "me" | "permission";
};

/** Starts one paid generation. The id makes it safe to retry: the server never charges twice for the same id. */
export async function createVisual(input: CreateVisual) {
  const response = await fetch(visualEndpoint, {
    method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
    body: JSON.stringify({ action: "create", ...input, reference: input.reference ?? "", ...(input.references?.length ? { references: input.references } : {}), ...(input.audio ? { audio: input.audio } : {}), ...(input.creditsAccepted !== undefined ? { creditsAccepted: input.creditsAccepted } : {}), ...(input.faceConsent ? { faceConsent: input.faceConsent } : {}), billingConsent: true, rightsConsent: true }),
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
