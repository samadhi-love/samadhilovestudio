/**
 * Music Video choices shared by the page and the server (Studio Helper). Kept out of the
 * "use client" page file: a server route that imports from a client file gets placeholders
 * instead of these lists (Dec 15 2026: Helper's route failed with "map is not a function").
 */
import { realisticLooks } from "./music-video-plan";

/** The ten scenes added on Dec 14 2026, marked "New" so they are easy to find. */
export const newLookIds = new Set([
  "cedars-lebanon", "pyramids-sunset", "temple-ruins", "milky-way-desert", "northern-lights",
  "waterfall-valley", "lavender-fields", "mediterranean-coast", "cherry-blossom", "misty-lake",
]);

/** New scenes first, then the rest in their usual order. */
export function orderedLooks() {
  return [...realisticLooks.filter(l => newLookIds.has(l.id)), ...realisticLooks.filter(l => !newLookIds.has(l.id))];
}

export type MusicVideoWay = "ai" | "describe" | "scene" | "cast";
export const musicVideoWays: { id: MusicVideoWay; icon: string; title: string; text: string }[] = [
  { id: "ai", icon: "✨", title: "Let AI make it from my lyrics", text: "Each part of the song gets a scene that follows its words." },
  { id: "describe", icon: "✍️", title: "Describe it", text: "Tell the story or the idea in your own words." },
  { id: "scene", icon: "🎭", title: "Choose a scene and characters", text: "Pick one of the real-world scenes and who is in it." },
  { id: "cast", icon: "🧑‍🎤", title: "Use my own people", text: "Your photos or your cast in the video. You add them in the next step." },
];
export const castChoices = ["A singer", "A couple", "A family", "Friends", "A dancer", "A traveler", "Just the scenery"] as const;

export type MusicVideoStartChoice = { way: MusicVideoWay; look: string; story: string; cast: string };
export const emptyStartChoice: MusicVideoStartChoice = { way: "ai", look: "", story: "", cast: "" };

/** The story the maker starts with: the user's own words, plus who is in it when they chose characters. */
export function startStory(choice: MusicVideoStartChoice) {
  const own = choice.way === "describe" || choice.way === "scene" ? choice.story.trim() : "";
  const cast = choice.way !== "scene" || !choice.cast ? "" : choice.cast === "Just the scenery" ? "No people, just the places." : `Featuring ${choice.cast.toLowerCase()}.`;
  return [own, cast].filter(Boolean).join(" ").slice(0, 800);
}

