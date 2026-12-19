/**
 * Video Director (approved by Samadhi, 18 Dec 2026): Claude reads the song's parts, lyrics, story and look and
 * writes a real shot list: one cinematic scene per song part, a camera move for each moving clip, and ONE cast
 * description kept in every scene so the same people appear throughout. Nothing is generated or paid for here:
 * the member reads and edits the shot list, then approves the cost of pictures and clips as before.
 * Plain-text instructions only: never put keys, account data or private notes in these prompts.
 */
import { hasExplicitWords } from "../clean-content";

export type DirectorPart = { name: string; lyrics: string };
export type DirectorInput = { title: string; style: string; story: string; kind: "lyric" | "music"; parts: DirectorPart[]; withPerson: boolean };
export type DirectorShot = { part: string; scene: string; motion: string };
export type DirectorPlan = { cast: string; shots: DirectorShot[] };
type Fetch = (input: string, init: RequestInit) => Promise<Response>;

export const directorSystem = `You are the Video Director inside Versual Studio. You turn a song into a shot list for a short, real-looking cinematic music video, like a professional music-video director.

RULES:
- One shot per song part, in the order given. Each shot follows the meaning and emotion of that part's words and the video's story, so the video tells one continuous story with a beginning, a build and a payoff (the chorus is the visual peak, the bridge changes perspective, the outro resolves).
- Each scene says WHO (by role, using the cast), WHERE, WHAT they do, the LIGHT and TIME of day, and the CAMERA framing (wide, medium, close-up, low angle...). One or two sentences, at most 280 characters. Real places, real people, photorealistic. No text, words or logos in the picture.
- Each motion is one short camera move for a 5-second clip that suits the part: verses calm (slow push-in, gentle drift), chorus lively (dynamic push, orbit, natural movement in the scene), bridge a change (slow orbit or reveal), outro a quiet pull-back. At most 150 characters.
- CAST: describe the main people ONCE (age range, look, hair, clothing colours) so every picture shows the same people. At most 280 characters. If reference photos are used, write "the person from the reference photos" plus clothing only. Describe only what can be seen (age range, hair, clothing colours, build); never say what someone is not wearing, and never name a religion, ethnicity or nationality. Adults only. No real celebrities or public figures.
- Clean and kind: no violence, weapons, nudity, drugs, alcohol close-ups or anything frightening. Respect the culture of the song (e.g. a Lebanese village, an Andalusian courtyard) with authentic, respectful details.

ANSWER WITH JSON ONLY, exactly in this shape:
{"cast":"...","shots":[{"part":"<part name exactly as given>","scene":"...","motion":"..."}]}`;

export function directorMessage(input: DirectorInput) {
  const parts = input.parts.slice(0, 8).map((p, i) => `${i + 1}. ${p.name}: ${p.lyrics ? `"${p.lyrics.slice(0, 260)}"` : "(instrumental)"}`).join("\n");
  return [
    input.title && `Song title: ${input.title.slice(0, 100)}`,
    `Video type: ${input.kind === "music" ? "cinematic music video" : "lyric video backgrounds (leave calm space where lyrics can be read)"}`,
    input.style && `Look and style: ${input.style.slice(0, 400)}`,
    input.story && `The video's story from the creator: ${input.story.slice(0, 800)}`,
    input.withPerson ? "Reference photos of the singer are attached: the main person is the person from the photos." : "No reference photos: invent an original cast.",
    `Song parts in order:\n${parts}`,
  ].filter(Boolean).join("\n").slice(0, 6000);
}

const short = (text: unknown, max: number) => typeof text === "string" ? text.replace(/\s+/g, " ").trim().slice(0, max) : "";
/** Keep only shots for the parts we asked about, cleaned, in the song's order. */
export function readDirectorPlan(text: string, parts: DirectorPart[]): DirectorPlan {
  const json = /\{[\s\S]*\}/.exec(text)?.[0];
  if (!json) throw new Error("The Video Director didn't return a shot list.");
  let raw: { cast?: unknown; shots?: unknown };
  try { raw = JSON.parse(json); } catch { throw new Error("The Video Director's shot list could not be read."); }
  const list = Array.isArray(raw.shots) ? raw.shots as { part?: unknown; scene?: unknown; motion?: unknown }[] : [];
  const shots: DirectorShot[] = [];
  for (const part of parts.slice(0, 8)) {
    const found = list.find(s => short(s.part, 60).toLowerCase() === part.name.toLowerCase());
    const scene = short(found?.scene, 280), motion = short(found?.motion, 150);
    if (scene && !hasExplicitWords(scene, motion)) shots.push({ part: part.name, scene, motion });
  }
  const cast = short(raw.cast, 280);
  if (!shots.length) throw new Error("The Video Director's shot list didn't match the song's parts.");
  return { cast: hasExplicitWords(cast) ? "" : cast, shots };
}

export async function directVideo(key: string, model: string, input: DirectorInput, fetcher: Fetch = fetch): Promise<DirectorPlan> {
  const response = await fetcher("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model, max_tokens: 2000, system: directorSystem, messages: [{ role: "user", content: directorMessage(input) }] }),
    signal: AbortSignal.timeout(60_000),
  }).catch(() => null);
  console.log(JSON.stringify({ level: response?.ok ? "info" : "warn", event: "video-director.call", status: response?.status ?? 0 }));
  if (!response?.ok) throw new Error("The Video Director couldn't answer just now. Try again in a moment.");
  const data = await response.json().catch(() => null) as { content?: { type: string; text?: string }[] } | null;
  const text = (data?.content ?? []).filter(b => b.type === "text" && b.text).map(b => b.text).join("\n");
  return readDirectorPlan(text, input.parts);
}
