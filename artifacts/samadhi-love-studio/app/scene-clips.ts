import { partKey, photoScenesForParts, photoStoryFrame } from "./ad-photo-story";
import { activeAdMedia } from "./active-visual-source";
import { soundtrackIdentity } from "./lyric-audio-identity";
import type { LyricProject } from "./lyric-video-data";

/** The moving clips a project's scenes use (one per scene at most), in scene order, without repeats. */
export function sceneClipAssets(project: LyricProject | null | undefined) {
  const p = project?.pro;
  if (!p || activeAdMedia(p).footage) return [];
  return [...new Set(activeAdMedia(p).photos.map(photo => photo.clip?.asset).filter((id): id is string => !!id))];
}

/**
 * Which clip frame to show at this moment of the song, using exactly the same scene timing as the pictures.
 * Null when this scene has no clip (its picture is drawn instead) or a background video is in use.
 */
export function activeSceneClip(project: LyricProject, sourceTime: number) {
  const p = project.pro;
  if (!p) return null;
  const media = activeAdMedia(p);
  if (media.footage || !media.photos.length || !media.photos.some(photo => photo.clip)) return null;
  const story = p.adPhotoStory!;
  const beats = p.beatGrid && p.beatGrid.source === soundtrackIdentity(project) ? p.beatGrid.beats : undefined;
  const parts = story.followSections === false ? null : photoScenesForParts(p.sections, p.range.start, p.range.end, story.photos.length, beats);
  const scene = photoStoryFrame(sourceTime, p.range.start, p.range.end, story.photos.length, false, parts);
  const photo = story.photos[scene.index], clip = photo?.clip;
  if (!clip) return null;
  if (clip.sync) {
    // Singing shot: line up with the start of this part as it was sung, not the beat-snapped scene change.
    const part = p.sections.find(s => s.time <= sourceTime && sourceTime < s.end && partKey(s.name) === partKey(photo.name));
    const offset = sourceTime - (part ? part.time : clip.start ?? p.range.start);
    return offset >= 0 && offset < clip.duration - 0.02 ? { asset: clip.asset, time: offset, fit: story.fit } : null;
  }
  // Shots on the beat (18 Dec 2026): a long part is cut into shots, clip (always forward) then the picture's slow camera move,
  // then the clip again, each cut landing on a beat. No more playing the clip backwards to fill a part.
  const span = sceneSpan(sourceTime, p.range.start, p.range.end, story.photos.length, parts);
  const sceneStart = sourceTime - scene.elapsed;
  const shot = sceneShots(span, clip.duration, (beats ?? []).map(b => b - sceneStart)).find(s => scene.elapsed >= s.start && scene.elapsed < s.end);
  if (!shot || shot.kind === "still") return null;
  return { asset: clip.asset, time: Math.min(Math.max(0, scene.elapsed - shot.start), Math.max(0, clip.duration - 0.05)), fit: story.fit };
}

/** How long the scene playing at this moment lasts (same timing as the pictures). */
function sceneSpan(time: number, start: number, end: number, count: number, parts: ReturnType<typeof photoScenesForParts>) {
  if (parts?.length) { const t = Math.max(start, Math.min(end - 1e-6, time)); const s = parts.find(x => t >= x.start && t < x.end) ?? parts[parts.length - 1]; return s.end - s.start; }
  return (end - start) / Math.max(1, count);
}

export type SceneShot = { start: number; end: number; kind: "clip" | "still" };
/**
 * Cuts one scene of `span` seconds into shots: a clip shot never runs longer than the clip (so it only plays forward),
 * picture shots fill the gaps, and every cut moves to the nearest beat (times are relative to the scene start).
 * A short part is a single clip shot.
 */
export function sceneShots(span: number, clipDuration: number, beats: readonly number[] = []): SceneShot[] {
  if (!(span > 0)) return [];
  const clipLen = Math.max(1, clipDuration - 0.05);
  if (span <= clipLen + 0.3) return [{ start: 0, end: span, kind: "clip" }];
  const inside = beats.filter(b => b > 0.2 && b < span - 0.2);
  const snapDown = (target: number, min: number) => { let best = target; for (const b of inside) if (b <= target && b >= min) best = b; return best; };
  const snapNear = (target: number, min: number, max: number) => { let best = target, gap = Infinity; for (const b of inside) if (b >= min && b <= max && Math.abs(b - target) < gap) { best = b; gap = Math.abs(b - target); } return best; };
  const stillLen = Math.max(2, Math.min(clipLen, 4));
  const shots: SceneShot[] = [];
  let t = 0, kind: SceneShot["kind"] = "clip";
  while (t < span - 0.01) {
    const remaining = span - t;
    let end: number;
    if (kind === "clip") end = remaining <= clipLen + 0.3 ? span : snapDown(t + clipLen, t + 1.5);
    else { end = remaining <= stillLen + 1.5 ? span : snapNear(t + stillLen, t + 1.5, t + stillLen + 1.5); }
    if (span - end < 1.2) {
      // Never leave a sliver at the end: a clip that can't reach the end makes room for a short picture shot; anything else runs to the end.
      if (kind === "clip" && span - t > clipLen + 0.3) end = Math.max(t + 1.5, snapDown(span - 2, t + 1.5));
      else end = span;
    }
    shots.push({ start: t, end, kind });
    t = end; kind = kind === "clip" ? "still" : "clip";
  }
  return shots;
}
