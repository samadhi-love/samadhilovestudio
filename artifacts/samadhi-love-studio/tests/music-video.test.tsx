import test from "node:test";
import assert from "node:assert/strict";
import { newProSettings, isMusicVideoSettings, defaultMusicVideo, type MusicVideoSettings } from "../app/lyric-pro-data";
import { freshSong } from "../app/studio-data";
import { isLyricProject, videoThemes, type LyricProject } from "../app/lyric-video-data";
import { getCaptionTemplate } from "../app/lyric-caption-templates";
import { isAdPhotoStory, sceneClipTime } from "../app/ad-photo-story";
import type { VisualJob } from "../app/visual-generation-data";
import {
  realisticLooks, describedLook, lookKey, musicScenePrompt, musicClipPrompt, sceneTag, clipTag, musicVideoCost, planStates, nextToStart,
} from "../app/music-video-plan";

const song = freshSong("mv-song", "Coming Home", 0);
const source = song.audioId ?? song.id;
function makeProject(musicVideo?: Partial<MusicVideoSettings>): LyricProject {
  const project = { theme: "cosmic", format: "wide", motion: "still", cues: [
    { time: 11, end: 14, text: "Walking the old road" }, { time: 31, end: 34, text: "I am coming home" }, { time: 46, end: 49, text: "The door is open" }, { time: 66, end: 69, text: "I am coming home again" }],
    pro: newProSettings(song, 100) } as unknown as LyricProject;
  const p = project.pro!;
  p.range = { start: 0, end: 100 };
  p.sections = [{ id: "a", name: "Verse 1", time: 10, end: 30 }, { id: "b", name: "Chorus", time: 30, end: 45 }, { id: "c", name: "Verse 2", time: 45, end: 65 }, { id: "d", name: "Chorus", time: 65, end: 100 }] as typeof p.sections;
  if (musicVideo) p.musicVideo = { ...defaultMusicVideo, ...musicVideo };
  return project;
}
const job = (over: Partial<VisualJob>): VisualJob => ({ id: crypto.randomUUID(), song: song.id, source, mode: "image", prompt: "", format: "wide", createdAt: new Date().toISOString(), status: "ready", asset: "asset-" + Math.random().toString(36).slice(2, 8), ...over });

test("twenty realistic looks, each with real lettering and a real fallback background", () => {
  assert.equal(realisticLooks.length, 30);
  assert.equal(new Set(realisticLooks.map(look => look.id)).size, 30);
  for (const look of realisticLooks) {
    assert.ok(getCaptionTemplate(look.caption), look.id + " lettering");
    assert.ok(Object.hasOwn(videoThemes, look.theme), look.id + " background");
    assert.ok(look.style.length > 30 && look.style.length <= 300);
  }
});

test("a described look picks matching lettering and background", () => {
  const look = describedLook("Golden wheat field at sunset, warm film look, handwritten words");
  assert.equal(look.caption, "ink-echo");
  assert.equal(look.theme, "sunset");
  assert.equal(look.name, "Golden wheat field at");
  assert.equal(describedLook("neon city streets at night").caption, "neon-pulse");
  assert.equal(describedLook("ocean waves").theme, "ocean");
  assert.throws(() => describedLook("   "), /Describe the look/);
});

test("each look has its own tag, so changing the look makes new pictures", () => {
  assert.equal(lookKey("beach-sunset", "x"), "beach-sunset");
  assert.equal(lookKey("custom", "Golden field"), lookKey("custom", " golden field "));
  assert.notEqual(lookKey("custom", "Golden field"), lookKey("custom", "Snowy cabin"));
});

test("scene descriptions use the part's words, the story and the look, and keep the same person when asked", () => {
  const part = { key: "chorus", name: "Chorus", lyrics: "I am coming home" };
  const prompt = musicScenePrompt(part, { title: "Coming Home", style: "an old Lebanese village", story: "A man walks home at dusk", kind: "music", withPerson: true, look: "lebanon-village" });
  assert.ok(prompt.startsWith(sceneTag("lebanon-village", "Chorus")));
  assert.match(prompt, /I am coming home/);
  assert.match(prompt, /A man walks home at dusk/);
  assert.match(prompt, /old Lebanese village/);
  assert.match(prompt, /same person shown in the reference photos/);
  assert.match(prompt, /no text/);
  assert.ok(prompt.length <= 1500);
  const long = musicScenePrompt({ ...part, lyrics: "word ".repeat(400) }, { title: "t".repeat(200), style: "s".repeat(600), story: "y".repeat(900), kind: "lyric", look: "x" });
  assert.ok(long.length <= 1500);
  assert.ok(musicClipPrompt(part, "warm", "x").startsWith(clipTag("x", "Chorus")));
});

test("cost estimate covers pictures and clips", () => {
  assert.equal(musicVideoCost(4, 0).text, "about $0.16");
  assert.equal(musicVideoCost(4, 4).text, "about $1.76–$2.56");
});

test("only three generations run at once, and failures are never retried automatically", () => {
  const plan = ["Verse", "Chorus", "Bridge", "Outro", "Intro"].map(name => ({ key: name, tag: sceneTag("k", name), mode: "image" as const, prompt: sceneTag("k", name) + " scene" }));
  assert.equal(nextToStart(plan, [], source).length, 3);
  const jobs = [job({ prompt: plan[0].prompt, status: "pending" }), job({ prompt: plan[1].prompt, status: "ready" }), job({ prompt: plan[2].prompt, status: "failed" })];
  const states = planStates(plan, jobs, source).map(s => s.state);
  assert.deepEqual(states, ["active", "ready", "failed", "missing", "missing"]);
  assert.deepEqual(nextToStart(plan, jobs, source).map(p => p.key), ["Outro", "Intro"]);
  assert.equal(planStates(plan, [job({ prompt: plan[0].prompt, source: "older-recording" })], source)[0].state, "ready", "a new take of the song keeps its paid-for pictures");
  const singPlan = [{ key: "sing", tag: "Music video singing (k): Chorus.", mode: "sing" as const, prompt: "Music video singing (k): Chorus. x" }];
  assert.equal(planStates(singPlan, [job({ prompt: singPlan[0].prompt, mode: "sing", source: "older-recording" })], source)[0].state, "missing", "a singing shot follows the exact recording");
});

test("music video settings are checked when saved", () => {
  assert.equal(isMusicVideoSettings({ ...defaultMusicVideo, kind: "music", references: ["a", "b"], images: ["c"] }), true);
  assert.equal(isMusicVideoSettings({ ...defaultMusicVideo, references: ["1", "2", "3", "4", "5", "6"] }), false);
  assert.equal(isMusicVideoSettings({ ...defaultMusicVideo, kind: "film" }), false);
  assert.equal(isLyricProject(makeProject({ kind: "music", lyrics: false, lookId: "city-night", style: "night city" })), true);
});

test("scenes can carry a moving clip that plays forward then back", () => {
  const story = { photos: [{ asset: "pic-1", name: "Verse", clip: { asset: "clip-1", duration: 4 } }], motion: "still", fit: "cover", transition: "cut", prompt: "" };
  assert.equal(isAdPhotoStory(story), true);
  assert.equal(isAdPhotoStory({ ...story, photos: [{ asset: "pic-1", name: "Verse", clip: { asset: "bad id!", duration: 4 } }] }), false);
  assert.ok(Math.abs(sceneClipTime(1, 4) - 1) < 1e-9);
  assert.ok(Math.abs(sceneClipTime(5, 4) - (3.95 - 1.05)) < 1e-6, "comes back after the end");
  assert.equal(sceneClipTime(-3, 4), 0);
});

test("the active scene's clip is chosen with the same timing as the pictures", async () => {
  const { activeSceneClip, sceneClipAssets } = await import("../app/scene-clips");
  const project = makeProject();
  project.pro!.adPhotoStory = { photos: [{ asset: "pic-verse", name: "Verse", clip: { asset: "clip-verse", duration: 4 } }, { asset: "pic-chorus", name: "Chorus" }], motion: "still", fit: "cover", transition: "cut", prompt: "", followSections: true };
  assert.deepEqual(sceneClipAssets(project), ["clip-verse"]);
  const verse = activeSceneClip(project, 2);
  assert.equal(verse?.asset, "clip-verse");assert.equal(verse?.time, 2);
  assert.equal(activeSceneClip(project, 5), null, "after the clip, the verse cuts to its picture (no backwards playback)");
  const again = activeSceneClip(project, 9);
  assert.equal(again?.asset, "clip-verse", "then cuts back to the clip");assert.ok(again!.time < 4 && again!.time >= 0, "playing forward from its start");
  assert.equal(activeSceneClip(project, 35), null, "the chorus has no clip, so its picture shows");
  assert.equal(activeSceneClip(project, 46)?.time, 1, "verse 2 starts the clip from the beginning");
  project.pro!.backgroundVideo = { asset: "footage", duration: 10, trimStart: 0, trimEnd: 10, loop: true, fit: "cover" };
  assert.equal(activeSceneClip(project, 20), null, "a background video takes over");
});

test("shots on the beat: clips only play forward, pictures fill between, every cut lands on a beat", async () => {
  const { sceneShots } = await import("../app/scene-clips");
  const beats = Array.from({ length: 80 }, (_, i) => i * 60 / 96);
  const shots = sceneShots(31, 5, beats);
  assert.ok(shots.length >= 4, "a long part becomes several shots");
  assert.equal(shots[0].kind, "clip");assert.equal(shots.at(-1)!.end, 31);
  for (const [i, s] of shots.entries()) {
    if (i) assert.equal(s.start, shots[i - 1].end, "no gaps");
    if (s.kind === "clip") assert.ok(s.end - s.start <= 4.95 + 1e-9, "a clip shot never outlasts the clip");
    if (s.end < 31) assert.ok(beats.some(b => Math.abs(b - s.end) < 1e-9), "cuts land on beats");
    assert.notEqual(s.kind, shots[i + 1]?.kind, "clip and picture alternate");
  }
  assert.deepEqual(sceneShots(4, 5), [{ start: 0, end: 4, kind: "clip" }], "a short part is one clip shot");
});

test("the plan makes each part's picture, then its clip once the picture is ready", async () => {
  const { musicVideoPlan, musicVideoScenes } = await import("../app/music-video-panel");
  const settings = { ...defaultMusicVideo, kind: "music" as const, lookId: "lebanon-village", lookName: "Old Lebanon Village", style: "old village", clips: true };
  const project = makeProject(settings);
  assert.deepEqual(musicVideoScenes(project, settings).map(s => s.name), ["Verse", "Chorus"]);
  let plan = musicVideoPlan(project, settings, [], "Coming Home");
  assert.deepEqual(plan.map(p => p.mode), ["image", "image"], "no clips before their pictures exist");
  const verse = job({ prompt: plan[0].prompt });
  plan = musicVideoPlan(project, settings, [verse], "Coming Home");
  assert.deepEqual(plan.map(p => p.key), ["picture:verse", "picture:chorus", "clip:verse"]);
  assert.equal(plan[2].reference, verse.asset);
  const withPhotos = { ...settings, images: ["my-1", "my-2", "my-3"] };
  const mine = musicVideoPlan(makeProject(withPhotos), withPhotos, []);
  assert.deepEqual(mine.map(p => [p.mode, p.reference]), [["animate", "my-1"], ["animate", "my-2"], ["animate", "my-3"]], "your own pictures are not regenerated");
  const consent = { kind: "me" as const, at: "2026-12-04T12:00:00.000Z" };
  const unconfirmed = { ...settings, clips: false, references: ["me-1", "me-2"] };
  assert.equal(musicVideoPlan(makeProject(unconfirmed), unconfirmed, [])[0].references, undefined, "photos of a person are not used until you confirm whose face it is");
  const people = { ...unconfirmed, faceConsent: consent };
  assert.deepEqual(musicVideoPlan(makeProject(people), people, [])[0].references, ["me-1", "me-2"]);
});

test("the picture service receives reference photos for pictures only", async () => {
  const { visualPayload } = await import("../app/api/studio/visual-generation/provider");
  const photo = { content_base64: "AAAA", mime_type: "image/png" };
  const image = visualPayload("image", "scene", "wide", undefined, [photo, photo]) as { images?: unknown[] };
  assert.equal(image.images?.length, 2);
  assert.deepEqual(image.images?.[0], { type: "inline_base64", content_base64: "AAAA", mime_type: "image/png" });
  assert.equal("images" in visualPayload("image", "scene", "wide"), false);
  assert.equal("images" in visualPayload("animate", "move", "wide", photo, [photo]), false);
});

test("choices made in Create set the look, story and pictures without generating anything", async () => {
  const { applyMusicVideoChoice } = await import("../app/music-video-panel");
  const real = applyMusicVideoChoice(makeProject(), { kind: "music", lookId: "city-night", describe: "", story: "A night walk", images: ["mine-1", "bad id!"] });
  assert.deepEqual({ ...real.pro!.musicVideo, references: undefined }, { ...defaultMusicVideo, kind: "music", lyrics: false, lookId: "city-night", lookName: "City Night", style: realisticLooks.find(l => l.id === "city-night")!.style, story: "A night walk", images: ["mine-1"], references: undefined });
  assert.equal(isLyricProject(real), true);
  const own = applyMusicVideoChoice(makeProject(), { kind: "lyric", lookId: "custom", describe: "Snowy cabin, handwritten words", story: "", images: [] });
  assert.equal(own.pro!.musicVideo!.lookId, "custom");
  assert.equal(own.pro!.musicVideo!.lyrics, true);
  assert.match(own.pro!.musicVideo!.style, /Snowy cabin/);
  assert.equal(applyMusicVideoChoice(makeProject(), { kind: "lyric", lookId: "", describe: "", story: "", images: [] }).pro!.musicVideo!.lookId, "", "no look chosen stays open");
});

test("a music video with lyrics off draws like a clean video", async () => {
  const { drawProFrame } = await import("../app/lyric-pro-render");
  const project = makeProject({ kind: "music", lyrics: false });
  const texts: string[] = [];
  const ctx = new Proxy({ canvas: { width: 320, height: 180 }, fillText: (t: string) => texts.push(t), measureText: (t: string) => ({ width: t.length * 6 }) } as Record<string, unknown>, {
    get: (target, key) => key in target ? target[key as string] : (key === "createLinearGradient" || key === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => undefined),
    set: (target, key, value) => { target[key as string] = value; return true; },
  }) as unknown as CanvasRenderingContext2D;
  drawProFrame(ctx, 32, project, "Coming Home", new Map());
  assert.ok(!texts.some(t => /coming home/i.test(t) && /I am/.test(t)), "no lyric line is drawn");
  texts.length = 0;
  drawProFrame(ctx, 32, makeProject({ kind: "music", lyrics: true }), "Coming Home", new Map());
  assert.ok(texts.some(t => /I am|coming|home/i.test(t)), "with lyrics on, the line is drawn");
});

test("singing shots: the first time a part is sung, up to a minute, cut to small mono audio", async () => {
  const { singRange, monoClip, maxSingSeconds } = await import("../app/music-video-plan");
  const sections = [{ name: "Verse 1", time: 10, end: 30 }, { name: "Chorus", time: 30, end: 45 }, { name: "Chorus 2", time: 65, end: 140 }];
  assert.deepEqual(singRange(sections, "Chorus"), { start: 30, end: 45 });
  assert.deepEqual(singRange([{ name: "Chorus", time: 30, end: 200 }], "Chorus"), { start: 30, end: 30 + maxSingSeconds });
  assert.deepEqual(singRange([], "Song", 12, 50), { start: 12, end: 50 });
  assert.equal(singRange([], "Song", 49.5, 50), null, "under a second is not sung");
  const left = new Float32Array(44100 * 3).fill(0.5), right = new Float32Array(44100 * 3).fill(-0.1);
  const piece = monoClip([left, right], 44100, 1, 2);
  assert.equal(piece.rate, 22050);
  assert.equal(piece.samples.length, 22050);
  assert.ok(Math.abs(piece.samples[100] - 0.2) < 1e-6, "both sides mixed to one voice");
  assert.throws(() => monoClip([left], 44100, 1, 1.5), /shorter than a second/);
});

test("singing shots join the plan after the photo exists and add their seconds to the cost", async () => {
  const { musicVideoPlan } = await import("../app/music-video-panel");
  const { musicVideoCost } = await import("../app/music-video-plan");
  const settings = { ...defaultMusicVideo, kind: "music" as const, lookId: "live-stage", lookName: "Live Stage", style: "concert", sing: ["Chorus"] };
  const project = makeProject(settings);
  let plan = musicVideoPlan(project, settings, []);
  assert.ok(!plan.some(p => p.mode === "sing"), "waits for a photo of the singer");
  const withMe = { ...settings, references: ["me-1"], faceConsent: { kind: "me" as const, at: "2026-12-04T12:00:00.000Z" } };
  plan = musicVideoPlan(makeProject(withMe), withMe, []);
  const sing = plan.find(p => p.mode === "sing")!;
  assert.equal(sing.reference, "me-1");
  assert.deepEqual(sing.audioRange, { start: 30, end: 45 });
  assert.equal(musicVideoCost(0, 0, 15).text, "about $1.05–$2.10");
  const mine = { ...withMe, images: ["pic-1"] };
  assert.ok(!musicVideoPlan(makeProject(mine), mine, []).some(p => p.mode === "sing"), "not with your own pictures");
  assert.equal(isMusicVideoSettings({ ...defaultMusicVideo, sing: ["Chorus"] }), true);
  assert.equal(isMusicVideoSettings({ ...defaultMusicVideo, sing: [""] }), false);
});

test("a singing shot lines up with every time its part is sung, and is never looped", async () => {
  const { activeSceneClip } = await import("../app/scene-clips");
  const project = makeProject();
  project.pro!.adPhotoStory = { photos: [{ asset: "pic-verse", name: "Verse" }, { asset: "pic-chorus", name: "Chorus", clip: { asset: "sing-chorus", duration: 15, sync: true, start: 30 } }], motion: "still", fit: "cover", transition: "cut", prompt: "", followSections: true };
  assert.equal(activeSceneClip(project, 33)?.time, 3, "first chorus");
  assert.equal(activeSceneClip(project, 68)?.time, 3, "second chorus starts the shot again from its beginning");
  assert.equal(activeSceneClip(project, 90), null, "after the shot ends, the chorus picture shows");
  assert.equal(activeSceneClip(project, 20), null, "verses keep their picture");
});

test("the singing model receives only the photo and the sung audio", async () => {
  const { visualPayload } = await import("../app/api/studio/visual-generation/provider");
  const photo = { content_base64: "AAAA", mime_type: "image/png" }, voice = { content_base64: "BBBB", mime_type: "audio/wav" };
  assert.deepEqual(visualPayload("sing", "Music video singing (x): Chorus.", "wide", photo, [], voice), {
    model_id: "creatify-aurora-2", image: { type: "inline_base64", ...photo }, audio: { type: "inline_base64", ...voice }, resolution: "720p" });
});

test("faces of real people: confirmed adults only, never for stories about children", async () => {
  const { mentionsChildren } = await import("../app/music-video-plan");
  const { facesAllowed, musicVideoPlan } = await import("../app/music-video-panel");
  assert.equal(mentionsChildren("A father walks home through the village"), false);
  assert.equal(mentionsChildren("Two kids play on the beach at sunset"), true);
  assert.equal(mentionsChildren("a little girl dancing"), true);
  assert.equal(mentionsChildren('Look: candles. The words sung here: "I am a child of light".'), false, "lyrics in quotes don't count");
  assert.equal(mentionsChildren("A teenager skating"), true);
  const base = { ...defaultMusicVideo, kind: "music" as const, lookId: "live-stage", lookName: "Live Stage", style: "concert", references: ["me-1"], sing: ["Chorus"] };
  assert.equal(facesAllowed(base), false, "no consent yet");
  const ok = { ...base, faceConsent: { kind: "permission" as const, at: "2026-12-04T12:00:00.000Z" } };
  assert.equal(facesAllowed(ok), true);
  const kids = { ...ok, story: "A mother and her children laugh in the kitchen" };
  assert.equal(facesAllowed(kids), false);
  const plan = musicVideoPlan(makeProject(kids), kids, []);
  assert.ok(plan.every(p => !p.references && p.mode !== "sing"), "no faces and no singing shots for a story about children");
  assert.equal(isMusicVideoSettings({ ...defaultMusicVideo, faceConsent: { kind: "me", at: "2026-12-04T12:00:00.000Z" } }), true);
  assert.equal(isMusicVideoSettings({ ...defaultMusicVideo, faceConsent: { kind: "someone", at: "x" } }), false);
});

test("your own description for one scene goes into that scene only", async () => {
  const { musicVideoPlan } = await import("../app/music-video-panel");
  const settings = { ...defaultMusicVideo, kind: "music" as const, lookId: "city-night", lookName: "City Night", style: "night city", sceneNotes: { Chorus: "dancing in the rain" } };
  const plan = musicVideoPlan(makeProject(settings), settings, []);
  assert.match(plan.find(p => p.key === "picture:chorus")!.prompt, /In this scene: dancing in the rain\./);
  assert.doesNotMatch(plan.find(p => p.key === "picture:verse")!.prompt, /dancing in the rain/);
  assert.ok(plan.find(p => p.key === "picture:chorus")!.prompt.startsWith(sceneTag("city-night", "Chorus")), "same tag, so a redo replaces the old picture");
  assert.equal(isMusicVideoSettings({ ...defaultMusicVideo, sceneNotes: { Chorus: "x".repeat(301) } }), false);
  assert.equal(isMusicVideoSettings({ ...defaultMusicVideo, sceneNotes: { Chorus: "close-up of hands" } }), true);
  const newer = job({ prompt: plan[0].prompt, createdAt: new Date(Date.now() + 1000).toISOString() });
  const older = job({ prompt: plan[0].prompt, createdAt: new Date(Date.now() - 1000).toISOString() });
  assert.equal(planStates([plan[0]], [older, newer], source)[0].job?.id, newer.id, "after a redo, the newest picture is used");
});

test("the server batch lists what is missing; clips and singing shots wait for their picture", async () => {
  const { musicVideoBatch } = await import("../app/music-video-panel");
  const settings = { ...defaultMusicVideo, kind: "music" as const, lookId: "live-stage", lookName: "Live Stage", style: "concert", clips: true, sing: ["Chorus"],
    references: ["me-1"], faceConsent: { kind: "me" as const, at: "2026-12-04T12:00:00.000Z" } };
  const project = makeProject(settings);
  const verse = job({ prompt: sceneTag("live-stage", "Verse") + " already made", asset: "pic-verse" });
  const items = musicVideoBatch(project, settings, [verse], "Coming Home");
  assert.deepEqual(items.map(i => i.key), ["picture:chorus", "clip:verse", "clip:chorus", "sing:chorus"]);
  assert.equal(items[1].reference, "pic-verse", "a clip for a finished picture starts from it");
  assert.equal(items[2].after, "picture:chorus", "a clip for a picture still to make waits for it");
  assert.equal(items[3].reference, "me-1", "the singing shot uses your photo");
  assert.deepEqual(items[3].audioRange, { start: 30, end: 45 });
  assert.equal(items[0].faceConsent, "me");
  assert.deepEqual(musicVideoBatch(project, { ...settings, faceConsent: undefined }, [verse]).map(i => i.key), ["picture:chorus", "clip:verse", "clip:chorus"], "no faces and no singing without consent");
});
