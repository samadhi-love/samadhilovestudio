import { photoScenesForParts, photoStoryFrame, sceneClipTime } from "./ad-photo-story";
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
  const clip = story.photos[scene.index]?.clip;
  return clip ? { asset: clip.asset, time: sceneClipTime(scene.elapsed, clip.duration), fit: story.fit } : null;
}
