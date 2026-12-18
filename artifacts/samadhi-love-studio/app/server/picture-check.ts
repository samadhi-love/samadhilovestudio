/**
 * Picture check (approved by Samadhi in the build plan, 18 Dec 2026): before the Studio pays for a moving clip
 * or singing shot, Claude looks at the scene's picture. A clearly broken picture (garbled text or watermarks,
 * melted faces or hands, the wrong subject, anything unsafe) is remade once with a short fix, so nobody pays
 * for a clip of a bad picture. The check is lenient: ordinary, good-enough pictures are kept.
 * If Claude can't answer (no key, timeout, odd reply), the picture is simply kept: the check never blocks a video.
 */
import { hasExplicitWords } from "../clean-content";

export type PictureVerdict = { verdict: "keep" | "redo"; problem: string; fix: string };
type Fetch = (input: string, init: RequestInit) => Promise<Response>;

/** Claude accepts images up to 5 MB; larger pictures are kept without a check. */
export const pictureCheckMaxBytes = 3_700_000;

export const pictureCheckSystem = `You check one AI-made picture before it is turned into a paid 5-second moving clip for a music video.

Answer "redo" ONLY for a clear, serious problem a viewer would notice at once:
- readable or garbled text, letters, captions, watermarks, logos or signatures in the picture
- badly deformed people: melted or doubled faces, extra or missing limbs, broken hands in the foreground
- the main subject or place of the scene description is missing or clearly wrong
- a collage, split panels, borders or a frame instead of one single scene
- a blank, broken or almost black picture
- nudity, violence, weapons, or anything frightening or unsafe
Small flaws, a different but fitting interpretation, style differences, or background details are NOT reasons to redo. When unsure, answer "keep".

ANSWER WITH JSON ONLY: {"verdict":"keep"|"redo","problem":"<what is wrong, at most 120 characters, empty for keep>","fix":"<one short instruction for the remake, at most 160 characters, empty for keep>"}`;

const short = (value: unknown, max: number) => typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";

export function readPictureVerdict(text: string): PictureVerdict | null {
  const json = /\{[\s\S]*\}/.exec(text)?.[0];
  if (!json) return null;
  try {
    const raw = JSON.parse(json) as { verdict?: unknown; problem?: unknown; fix?: unknown };
    if (raw.verdict === "keep") return { verdict: "keep", problem: "", fix: "" };
    if (raw.verdict !== "redo") return null;
    const problem = short(raw.problem, 120), fix = short(raw.fix, 160);
    // A remake needs a usable, clean instruction; otherwise keep the picture rather than guess.
    if (!fix || hasExplicitWords(problem, fix)) return { verdict: "keep", problem: "", fix: "" };
    return { verdict: "redo", problem, fix };
  } catch { return null; }
}

/** The remake prompt keeps the scene's tag at the start (so the Studio still knows which scene it is) and adds the fix. */
export function remakePrompt(prompt: string, fix: string) {
  const add = ` Avoid this problem: ${fix}`;
  return (prompt.slice(0, 1500 - add.length) + add).slice(0, 1500);
}

export async function checkPicture(key: string, model: string, input: { prompt: string; base64: string; mime: string; size: number }, fetcher: Fetch = fetch): Promise<PictureVerdict | null> {
  if (!key || !input.base64 || input.size > pictureCheckMaxBytes || !["image/png", "image/jpeg", "image/webp"].includes(input.mime)) return null;
  try {
    const response = await fetcher("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model, max_tokens: 300, temperature: 0, system: pictureCheckSystem, messages: [{ role: "user", content: [
        { type: "image", source: { type: "base64", media_type: input.mime, data: input.base64 } },
        { type: "text", text: `Scene description the picture was made from:\n${input.prompt.slice(0, 1500)}` },
      ] }] }),
      signal: AbortSignal.timeout(40_000),
    });
    if (!response.ok) { await response.body?.cancel(); return null; }
    const body = await response.json() as { content?: { type?: string; text?: string }[] };
    return readPictureVerdict((body.content ?? []).filter(c => c.type === "text").map(c => c.text ?? "").join("\n"));
  } catch { return null; }
}
