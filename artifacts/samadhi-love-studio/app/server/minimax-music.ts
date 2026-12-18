/**
 * MiniMax Music 2.6 on fal.ai: the member backup song engine (approved by Samadhi, 18 Dec 2026).
 * Same fal account and key as ACE-Step. One song per request, MP3, $0.15 per song (fal list price).
 * It follows the lyrics for length (no length setting), reads its own section tags, and takes a
 * style description of 10-2000 characters and lyrics up to 3500 characters.
 */
import type { FalInput } from "./fal-music";

export const minimaxMusicModel = "fal-ai/minimax-music/v2.6";
export const minimaxEndpoint = "/" + minimaxMusicModel;
/** fal reads queued jobs of nested models at the app's root. */
export const minimaxQueue = "/fal-ai/minimax-music";
export type MinimaxInput = { prompt: string; lyrics: string; is_instrumental: boolean; enable_safety_checker: true };

/** Studio headings ([Verse 1 - Male], [Final Chorus - Layered Harmonies]) -> MiniMax's own tags, keeping who sings as a cue line. */
export function minimaxLyrics(lyrics: string) {
  return lyrics.split("\n").map(line => {
    const heading = /^\s*\[([^\]]+)\]\s*$/.exec(line);
    if (!heading) return line;
    const name = heading[1].toLowerCase();
    const tag = /pre[\s-]?chorus/.test(name) ? "Pre Chorus" : /post[\s-]?chorus/.test(name) ? "Post Chorus"
      : /chorus|refrain/.test(name) ? "Chorus" : /hook|chant/.test(name) ? "Hook" : /bridge/.test(name) ? "Bridge"
      : /intro/.test(name) ? "Intro" : /outro|signature|ending/.test(name) ? "Outro"
      : /instrumental|drop|interlude|break|solo/.test(name) ? "Inst" : /build/.test(name) ? "Build Up" : "Verse";
    const who = /\b(male|female|duet|both|group|choir|whisper|spoken|rap)\b/.exec(name)?.[0];
    return who ? `[${tag}]\n(${who})` : `[${tag}]`;
  }).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** Built from the same request ACE-Step would have received, so both engines get the same song. */
export function minimaxSongInput(ace: FalInput): MinimaxInput {
  const instrumental = ace.lyrics.trim() === "[Instrumental]";
  const lyrics = instrumental ? "" : minimaxLyrics(ace.lyrics);
  if (lyrics.length > 3500) throw new Error("These lyrics are longer than the backup engine accepts (3,500 characters).");
  const prompt = (ace.prompt.length >= 10 ? ace.prompt : `Song in this style: ${ace.prompt}`).slice(0, 2000);
  return { prompt, lyrics, is_instrumental: instrumental, enable_safety_checker: true };
}
