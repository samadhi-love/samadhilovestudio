/**
 * Creative Director (redesign P8, Dec 19 2026): one idea in, one complete plan out — the song and its video.
 * Built on Helper's safe path: it only fills things in. It never presses Begin or Make and never spends
 * credits; each plan counts as one of the member's daily Helper messages. One request per press, never retried
 * automatically.
 */
import { realisticLooks } from "../music-video-plan";
import { castChoices, musicVideoWays } from "../music-video-choices";
import { actionFromTool, type HelperCreateFill, type HelperVideoFill } from "./helper-core";

export const directorModel = "claude-sonnet-5-5";
export const directorMaxIdea = 1200;
export type DirectorPlan = { summary: string; song: HelperCreateFill; video: HelperVideoFill };
export type DirectorReply = { plan: DirectorPlan; remaining: number };

const lookIds = realisticLooks.map(l => l.id);
const wayIds = musicVideoWays.map(w => w.id);

export function directorSystemPrompt() {
  return `You are the Creative Director inside Versual Studio, where everyday creators (about 14 to 40, many beginners) go from an idea to a finished song and a video.
The member gives you one idea. In ONE answer you plan the whole piece by calling the plan_project tool. ALWAYS answer by calling plan_project, exactly once, with no other text, filling every field with real content (never placeholders). Do not ask questions: make confident, specific choices a top producer and music-video director would make, and stay faithful to every detail the member gave (names, language, who it is for, mood, style, voice).

Song:
- title: short, memorable, original.
- idea: 2 to 4 vivid sentences for the songwriter and the music engine: what it is about, who it is for, the feeling, the arc from verse to chorus, the sound (tempo feel, key instruments, production).
- genres: up to 3 real styles that fit (e.g. "Arabic pop", "cinematic ballad", "afrobeats").
- vocal: who sings and how (e.g. "warm female lead, close and intimate"). Never a real singer's or a real person's voice.
- instrumental: true only if the member asked for no singing.
- language: if the member wrote in or asked for a language or dialect, say it in the idea.
- Do not write lyrics: the Studio Songwriter writes them when the member presses Begin.

Video:
- video_way: "ai" (scenes follow the lyrics), "describe" (a story you write), "scene" (one scene plus who is in it), or "cast" (only if the member wants their own photos or people).
- video_look: the single best scene id from the list, or "" if none fits.
- video_cast: who appears, only from the list, or "".
- video_story: 2 to 3 cinematic sentences: setting, light, the main character's journey, how the chorus opens up.

summary: one warm sentence to the member describing the plan.
Keep everything original, kind and family-friendly. Do not call the Studio spiritual. Never copy or imitate a real song or artist.
Scene ids: ${lookIds.join(", ")}.
People choices: ${castChoices.join(", ")}.`;
}

// Flat form on purpose: Claude Sonnet 5.5 garbles nested objects in tool input (seen live 19 Dec 2026 — the song
// fields came back inside one string and the video part was missing). Every field sits at the top level.
export const directorTool = {
  name: "plan_project",
  description: "Plan the member's song and its video from one idea. Call it exactly once with every field filled in. The member reviews the plan and presses Begin and Make themselves.",
  input_schema: {
    type: "object",
    properties: {
      summary: { type: "string", description: "One warm sentence to the member about the plan. Up to 240 characters." },
      title: { type: "string", description: "Song title: short, memorable, original. Up to 80 characters." },
      idea: { type: "string", description: "2 to 4 vivid sentences for the songwriter and music engine: story, who it is for, feeling, verse-to-chorus arc, sound, language or dialect." },
      genres: { type: "array", items: { type: "string" }, description: "Up to 3 real music styles." },
      vocal: { type: "string", description: "Who sings and how. Never a real singer's voice." },
      instrumental: { type: "boolean", description: "True only if the member asked for no singing." },
      video_way: { type: "string", enum: wayIds, description: "How the video is made." },
      video_look: { type: "string", enum: ["", ...lookIds], description: "The single best scene id, or empty." },
      video_cast: { type: "string", enum: ["", ...castChoices], description: "Who appears, or empty." },
      video_story: { type: "string", description: "2 to 3 cinematic sentences: setting, light, the main character's journey, how the chorus opens up." },
    },
    required: ["summary", "title", "idea", "genres", "vocal", "video_way", "video_story"],
  },
} as const;

const obj = (value: unknown): Record<string, unknown> => {
  if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  if (typeof value === "string") { try { const parsed = JSON.parse(value); if (parsed && typeof parsed === "object") return parsed; } catch { /* not JSON */ } }
  return {};
};

/** Turn the AI's answer into a safe plan, or nothing when a required part is missing. Reads the flat form (and an older nested one). */
export function planFromTool(name: unknown, input: unknown): DirectorPlan | undefined {
  if (name !== directorTool.name || !input || typeof input !== "object") return undefined;
  const v = input as Record<string, unknown>;
  const nestedSong = obj(v.song), nestedVideo = obj(v.video);
  const songInput = { title: v.title ?? nestedSong.title, idea: v.idea ?? nestedSong.idea, genres: v.genres ?? nestedSong.genres, vocal: v.vocal ?? nestedSong.vocal, instrumental: v.instrumental ?? nestedSong.instrumental, seconds: v.seconds ?? nestedSong.seconds };
  const videoInput = { way: v.video_way ?? nestedVideo.way, look: v.video_look ?? nestedVideo.look, cast: v.video_cast ?? nestedVideo.cast, story: v.video_story ?? nestedVideo.story };
  const song = actionFromTool("fill_create", songInput);
  const video = actionFromTool("fill_music_video", videoInput);
  if (song?.kind !== "create" || video?.kind !== "music-video" || !song.title) return undefined;
  if (/<\/?parameter|^\s*\{/.test(`${song.title} ${song.idea}`)) return undefined; // garbled tool output never reaches a member
  if (!video.choice.story && video.choice.way !== "cast") return undefined;
  const summary = typeof v.summary === "string" ? v.summary.replace(/\u0000/g, "").trim().slice(0, 240) : "";
  return { summary: summary || `Here's the plan for "${song.title}".`, song, video };
}

/** The first tool call that makes a complete plan (the model sometimes adds a second, placeholder call). */
export function firstPlan(blocks: { type: string; name?: string; input?: unknown }[] | undefined): DirectorPlan | undefined {
  for (const block of blocks ?? []) if (block.type === "tool_use") { const plan = planFromTool(block.name, block.input); if (plan) return plan; }
  return undefined;
}

/** Where a started plan waits for its video step on this device. */
export const directorNextKey = (workspace: string) => `versual-director-next:${workspace}`;
