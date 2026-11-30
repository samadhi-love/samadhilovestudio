import type { LyricProject } from "./lyric-video-data";
import type { VisualJob } from "./visual-generation-data";
import { partKey } from "./ad-photo-story";

/** One picture per kind of song part (every Chorus shares one), in the order the parts first appear. Up to eight. */
export type PartScene = { key: string; name: string; lyrics: string };

export function songPartsForScenes(project: LyricProject): PartScene[] {
  const p = project.pro;
  if (!p) return [];
  const { start, end } = p.range;
  const parts = p.sections
    .filter(s => Number.isFinite(s.time) && Number.isFinite(s.end) && s.end > s.time && s.end > start && s.time < end)
    .slice().sort((a, b) => a.time - b.time);
  const found = new Map<string, PartScene>();
  for (const part of parts) {
    const key = partKey(part.name);
    const words = project.cues.filter(c => c.time >= part.time && c.time < part.end).map(c => c.text.trim()).filter(Boolean).join(" / ");
    const known = found.get(key);
    if (known) { if (known.lyrics.length < 120 && words) known.lyrics = (known.lyrics + " / " + words).replace(/^ \/ /, ""); continue; }
    if (found.size >= 8) continue;
    found.set(key, { key, name: part.name.trim().replace(/\s*\d+$/, "") || "Part", lyrics: words });
  }
  return [...found.values()].map(part => ({ ...part, lyrics: part.lyrics.slice(0, 260) }));
}

/** Every part picture's description starts with this tag, so the Studio can find it again after the page reloads. */
export const partPromptTag = (name: string) => `Song part: ${name}.`;

/** A picture idea written from the part's own words, in Versual Studio's cosmic look. No lettering. */
export function partScenePrompt(part: PartScene, songTitle = "") {
  const words = part.lyrics ? ` The words sung here: "${part.lyrics}".` : "";
  const song = songTitle.trim() ? ` from the song "${songTitle.trim().slice(0, 80)}"` : "";
  return `${partPromptTag(part.name)} A cinematic, realistic background scene for the ${part.name.toLowerCase()}${song}.${words} Show the feeling and the images these words carry, in a deep-space palette of night blue, violet and warm starlight gold, luminous and calm, with clear open space where the lyrics can be read. No lettering, no text, no logos.`.slice(0, 1500);
}

/** The newest finished picture made for each part of this recording, or undefined while it is still missing. */
export function readyPartJobs(parts: PartScene[], jobs: VisualJob[], source: string) {
  return parts.map(part => jobs
    .filter(j => j.mode === "image" && j.status === "ready" && !!j.asset && j.source === source && j.prompt.startsWith(partPromptTag(part.name)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]);
}
