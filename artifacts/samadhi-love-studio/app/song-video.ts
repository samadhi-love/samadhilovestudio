// Song Video (Samadhi, Dec 2026): a moving AI scene for each part of the song (every chorus shares its scene),
// cut on the beat with a soft dissolve, with the lyrics shown or hidden. The clips are short (about four seconds),
// so each one plays forward and back slowly while its part lasts, which reads as a calm, continuous shot.
import type { LyricProject } from "./lyric-video-data";
import type { ProSettings } from "./lyric-pro-data";
import type { VisualJob } from "./visual-generation-data";
import type { AdFootage, FootageDecoder, VideoFrameImage } from "./advertising-footage";
import { photoScenesForParts, photoStoryFrame } from "./ad-photo-story";
import { partPromptTag, type PartScene } from "./part-scenes";
import { soundtrackIdentity } from "./lyric-audio-identity";

export type PartClip = { asset: string; name: string; duration: number };
export type PartClips = { clips: PartClip[] };

const assetPattern = /^[\w-]{1,80}$/;
export function isPartClips(value: unknown): value is PartClips {
  const v = value as PartClips;
  return !!v && typeof v === "object" && Array.isArray(v.clips) && v.clips.length >= 1 && v.clips.length <= 8 &&
    v.clips.every(c => !!c && typeof c.asset === "string" && assetPattern.test(c.asset) && typeof c.name === "string" && c.name.length <= 100 &&
      Number.isFinite(c.duration) && c.duration > 0 && c.duration <= 60.1);
}

/** The words a moving scene starts from: the part's own lyrics, in the Studio's calm cosmic look. Editable before paying. */
export function defaultSceneText(part: PartScene, songTitle = "") {
  const words = part.lyrics ? `The feeling of these words: "${part.lyrics.slice(0, 200)}".` : `The feeling of the ${part.name.toLowerCase()}${songTitle ? ` of "${songTitle.slice(0, 80)}"` : ""}.`;
  return `${words} A slow, cinematic camera move through a realistic, luminous scene in night blue, violet and warm starlight gold. Calm, beautiful, no text or letters.`;
}
/** Every scene prompt starts with the part tag, so a reload finds which part each finished clip belongs to. */
export const sceneVideoPrompt = (part: PartScene, text: string) => `${partPromptTag(part.name)} Moving scene. ${text.trim()}`.slice(0, 1500);
/** The text the creator sees and edits, without the part tag. */
export const sceneTextOf = (prompt: string, part: PartScene) => prompt.startsWith(partPromptTag(part.name)) ? prompt.slice(partPromptTag(part.name).length).replace(/^ Moving scene\. /, "") : prompt;

/** The newest finished clip made for each part of this recording, or undefined while it is still missing. */
export function readyPartClips(parts: PartScene[], jobs: VisualJob[], source: string) {
  return parts.map(part => jobs
    .filter(j => j.mode === "video" && j.status === "ready" && !!j.asset && j.source === source && j.prompt.startsWith(partPromptTag(part.name)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]);
}
export const partClipWaiting = (part: PartScene, jobs: VisualJob[], source: string) =>
  jobs.some(j => j.mode === "video" && ["submitting", "pending", "generating", "importing"].includes(j.status) && j.source === source && j.prompt.startsWith(partPromptTag(part.name)));

/** Put the moving scenes on the song's parts. Any single background video or photo story steps aside. */
export function applyPartClips(project: LyricProject, jobs: VisualJob[], durations: number[]): LyricProject {
  const p = project.pro;
  if (!p || !jobs.length || jobs.length > 8 || durations.length !== jobs.length) throw new Error("Make a moving scene for each song part first.");
  for (const job of jobs) if (job.mode !== "video" || job.status !== "ready" || !job.asset || job.song !== p.sourceSongId || job.source !== p.sourceAudioId)
    throw new Error("Reopen the recording these scenes belong to before using them.");
  const partClips: PartClips = { clips: jobs.map((job, i) => ({ asset: job.asset!, name: job.prompt.replace(/^Song part: /, "").slice(0, 100), duration: durations[i] })) };
  if (!isPartClips(partClips)) throw new Error("A scene clip could not be read. Refresh its status and try again.");
  return { ...project, pro: { ...p, useTemplateBackground: false, backgroundVideo: undefined, adPhotoStory: undefined, partClips } };
}

/** What the video maker treats as "the footage" while part scenes are on: the whole song span, never looped. */
export function partClipsFootage(pro: ProSettings): AdFootage | undefined {
  const clips = pro.partClips?.clips;
  if (!clips?.length) return undefined;
  const span = Math.max(0.1, pro.range.end - pro.range.start);
  // The asset name is only a change marker for the preview; part scenes are opened with openPartFootage.
  return { asset: "parts-" + clips.map(c => c.asset).join("-").slice(0, 70), duration: span, trimStart: 0, trimEnd: span, loop: false, fit: "cover" };
}

/** Plays a short clip slowly forward and back for as long as the part lasts. */
export function clipTime(local: number, duration: number, speed = 0.8) {
  const d = Math.max(0.05, duration - 0.05), t = Math.max(0, local) * speed, cycle = t % (2 * d);
  return cycle <= d ? cycle : 2 * d - cycle;
}

type Scene = { start: number; end: number; photo: number };
/** Which clip shows at a moment of the song, how far into its part, and how much of the next one dissolves in. */
export function partClipMoment(pro: ProSettings, project: Pick<LyricProject, "pro" | "cues">, sourceTime: number) {
  const count = pro.partClips?.clips.length ?? 0;
  const { start, end } = pro.range;
  const beats = pro.beatGrid && pro.beatGrid.source === soundtrackIdentity(project as LyricProject) ? pro.beatGrid.beats : undefined;
  const scenes = photoScenesForParts(pro.sections, start, end, count, beats) as Scene[] | null;
  const frame = photoStoryFrame(sourceTime, start, end, count, true, scenes);
  let sceneStart = start;
  if (scenes?.length) {
    const t = Math.max(start, Math.min(end - 0.000001, sourceTime));
    sceneStart = (scenes.find(s => t >= s.start && t < s.end) ?? scenes[scenes.length - 1]).start;
  } else {
    const span = (end - start) / Math.max(1, count);
    sceneStart = start + frame.index * span;
  }
  return { index: frame.index, next: frame.next, blend: frame.blend, local: Math.max(0, sourceTime - sceneStart) };
}

/** One decoder for all the part scenes. frameAt takes seconds since the video starts (as footageTime gives). */
export async function openPartFootage(project: LyricProject, open: (asset: string, signal?: AbortSignal) => Promise<FootageDecoder>, signal?: AbortSignal): Promise<FootageDecoder> {
  const pro = project.pro!;
  const clips = pro.partClips!.clips;
  const decoders: FootageDecoder[] = [];
  try {
    for (const clip of clips) decoders.push(await open(clip.asset, signal));
  } catch (error) { decoders.forEach(d => d.dispose()); throw error; }
  const span = Math.max(0.1, pro.range.end - pro.range.start);
  const frameAt = async (elapsed: number, task?: AbortSignal): Promise<VideoFrameImage> => {
    const moment = partClipMoment(pro, project, pro.range.start + elapsed);
    const now = decoders[moment.index] ?? decoders[0];
    const current = await now.frameAt(clipTime(moment.local, now.duration), task);
    const result: VideoFrameImage = { ...current, fit: "cover" };
    if (moment.blend > 0 && moment.next !== moment.index && decoders[moment.next]) {
      const following = await decoders[moment.next].frameAt(0, task);
      result.nextFrame = following.frame; result.nextWidth = following.width; result.nextHeight = following.height; result.blend = moment.blend;
    }
    return result;
  };
  return { duration: span, frameAt, dispose: () => decoders.forEach(d => d.dispose()) };
}
