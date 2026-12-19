"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { assetUrl, defaultMusicVideo, type MusicVideoSettings } from "./lyric-pro-data";
import type { LyricProject } from "./lyric-video-data";
import { decodeProjectAudio, deleteLyricAsset, uploadLyricAsset } from "./lyric-pro-media";
import { wavAudio } from "./recording-dsp";
import { openFootage } from "./advertising-footage";
import { applyLookStyle } from "./creator-video-presets";
import { songPartsForScenes, type PartScene } from "./part-scenes";
import { visualRunning, type VisualJob } from "./visual-generation-data";
import { createVisual, loadVisualLibrary, refreshVisual, startVisualBatch, stopVisualBatch, visualCreditPrice, type BatchItemRequest, type VisualLibrary } from "./visual-api";
import {
  clipTag, describedLook, lookKey, maxSingSeconds, monoClip, musicClipPrompt, musicScenePrompt, musicVideoCost, planStates,
  mentionsChildren, realisticLookById, realisticLooks, sceneTag, singPrompt, singRange, singTag, type PlannedVisual, type RealisticLook,
} from "./music-video-plan";

type Scene = PartScene & { picture?: string };
type SavedLook = Pick<RealisticLook, "name" | "style" | "caption" | "theme">;
const savedLooksKey = "versual-my-looks";

function readSavedLooks(): SavedLook[] {
  try {
    const value = JSON.parse(window.localStorage.getItem(savedLooksKey) ?? "[]");
    return Array.isArray(value) ? value.filter(v => v && typeof v.name === "string" && typeof v.style === "string").slice(0, 20) : [];
  } catch { return []; }
}
function writeSavedLooks(looks: SavedLook[]) {
  try { window.localStorage.setItem(savedLooksKey, JSON.stringify(looks.slice(0, 20))); } catch { /* saved for this visit only */ }
}

/** The scenes of this music video: one per song part, or one per picture you added. */
export function musicVideoScenes(project: LyricProject, settings: MusicVideoSettings): Scene[] {
  if (settings.images.length) return settings.images.map((picture, i) => ({ key: "picture-" + i, name: `Picture ${i + 1}`, lyrics: "", picture }));
  const parts = songPartsForScenes(project);
  if (parts.length) return parts;
  const words = project.cues.map(cue => cue.text.trim()).filter(Boolean).join(" / ").slice(0, 260);
  return [{ key: "song", name: "Song", lyrics: words }];
}

/** Real faces (your photos, singing shots) need your confirmation, and are never used for scenes about children. */
export function facesAllowed(settings: MusicVideoSettings) {
  return !!settings.faceConsent && !mentionsChildren(`${settings.story} ${settings.style}`);
}

/** Everything still to make, in order: each scene's picture first, then (if chosen) its moving clip. */
export function musicVideoPlan(project: LyricProject, settings: MusicVideoSettings, jobs: VisualJob[], title = ""): PlannedVisual[] {
  const p = project.pro!;
  const look = lookKey(settings.lookId, settings.style);
  const scenes = musicVideoScenes(project, settings);
  const facesOk = facesAllowed(settings);
  const references = facesOk ? settings.references : [];
  const input = { title, style: settings.style || "natural, cinematic, warm light", story: settings.story, kind: settings.kind, withPerson: references.length > 0, look, cast: settings.cast };
  const pictures: PlannedVisual[] = settings.images.length ? [] : scenes.map(scene => ({
    key: "picture:" + scene.key, tag: sceneTag(look, scene.name), mode: "image", prompt: musicScenePrompt(scene, { ...input, note: settings.sceneNotes?.[scene.name] }),
    ...(references.length ? { references } : {}),
  }));
  const pictureStates = planStates(pictures, jobs, p.sourceAudioId);
  const pictureOf = (i: number) => scenes[i].picture ?? (pictureStates[i]?.state === "ready" ? pictureStates[i].job?.asset : undefined);
  const clips: PlannedVisual[] = [];
  if (settings.clips) scenes.forEach((scene, i) => {
    const picture = pictureOf(i);
    if (picture) clips.push({ key: "clip:" + scene.key, tag: clipTag(look, scene.name), mode: "animate", prompt: musicClipPrompt(scene, settings.style, look, settings.sceneMotion?.[scene.name]), reference: picture });
  });
  // Singing shots: your first photo (or the part's picture) sings the first time that part is sung.
  const sings: PlannedVisual[] = [];
  if (!settings.images.length && facesOk) for (const name of settings.sing ?? []) {
    const i = scenes.findIndex(scene => scene.name === name);
    if (i < 0) continue;
    const photo = references[0] ?? pictureOf(i);
    const firstWords = project.cues.find(cue => cue.text.trim())?.time ?? p.range.start;
    const range = singRange(p.sections, name, firstWords, p.duration);
    if (photo && range) sings.push({ key: "sing:" + scenes[i].key, tag: singTag(look, name), mode: "sing", prompt: singPrompt(name, look), reference: photo, audioRange: range });
  }
  return [...pictures, ...clips, ...sings];
}

/** Everything still missing, as one batch for the server: pictures first; clips and singing shots name the picture they wait for. */
export function musicVideoBatch(project: LyricProject, settings: MusicVideoSettings, jobs: VisualJob[], title = ""): (BatchItemRequest & { audioRange?: { start: number; end: number } })[] {
  const p = project.pro!;
  const look = lookKey(settings.lookId, settings.style);
  const scenes = musicVideoScenes(project, settings);
  const facesOk = facesAllowed(settings);
  const references = facesOk ? settings.references : [];
  const consent = facesOk && settings.faceConsent ? settings.faceConsent.kind : undefined;
  const input = { title, style: settings.style || "natural, cinematic, warm light", story: settings.story, kind: settings.kind, withPerson: references.length > 0, look, cast: settings.cast };
  const state = (tag: string, mode: PlannedVisual["mode"]) => planStates([{ key: "", tag, mode, prompt: "" }], jobs, p.sourceAudioId)[0];
  const items: (BatchItemRequest & { audioRange?: { start: number; end: number } })[] = [];
  const pictureFor = (scene: Scene) => {
    if (scene.picture) return { reference: scene.picture };
    const made = state(sceneTag(look, scene.name), "image");
    if (made.state === "ready" && made.job?.asset) return { reference: made.job.asset };
    return items.some(item => item.key === "picture:" + scene.key) ? { after: "picture:" + scene.key } : null;
  };
  if (!settings.images.length) for (const scene of scenes) {
    if (state(sceneTag(look, scene.name), "image").state !== "missing") continue;
    items.push({ key: "picture:" + scene.key, mode: "image", prompt: musicScenePrompt(scene, { ...input, note: settings.sceneNotes?.[scene.name] }),
      ...(references.length ? { references, faceConsent: consent } : {}) });
  }
  if (settings.clips) for (const scene of scenes) {
    if (state(clipTag(look, scene.name), "animate").state !== "missing") continue;
    const picture = pictureFor(scene);
    if (picture) items.push({ key: "clip:" + scene.key, mode: "animate", prompt: musicClipPrompt(scene, settings.style, look, settings.sceneMotion?.[scene.name]), ...picture });
  }
  if (!settings.images.length && facesOk) {
    const firstWords = project.cues.find(cue => cue.text.trim())?.time ?? p.range.start;
    for (const name of settings.sing ?? []) {
      const scene = scenes.find(s => s.name === name);
      if (!scene || state(singTag(look, name), "sing").state !== "missing") continue;
      const range = singRange(p.sections, name, firstWords, p.duration);
      const photo = references[0] ? { reference: references[0] } : pictureFor(scene);
      if (range && photo) items.push({ key: "sing:" + scene.key, mode: "sing", prompt: singPrompt(name, look), ...photo, faceConsent: consent, audioRange: range });
    }
  }
  return items;
}

export function MusicVideoPanel({ project, title, audioUrl, change, disabled }: { project: LyricProject; title: string; audioUrl: string; change: (next: LyricProject) => void; disabled: boolean }) {
  const p = project.pro!;
  const settings: MusicVideoSettings = useMemo(() => ({ ...defaultMusicVideo, ...p.musicVideo }), [p.musicVideo]);
  const [library, setLibrary] = useState<VisualLibrary>({ configured: false, jobs: [], images: [] });
  const [loaded, setLoaded] = useState(false);
  const [lookTab, setLookTab] = useState<"real" | "describe" | "mine">(settings.lookId === "custom" ? "describe" : "real");
  const [description, setDescription] = useState(settings.lookId === "custom" ? settings.style : "");
  const [savedLooks, setSavedLooks] = useState<SavedLook[]>([]);
  const [rights, setRights] = useState(false), [billing, setBilling] = useState(false);
  // Redo and edit one scene: a paid redo needs a second click that shows its price.
  const [confirmRedo, setConfirmRedo] = useState(""), [editing, setEditing] = useState(""), [noteDraft, setNoteDraft] = useState("");
  const [consentKind, setConsentKind] = useState<"" | "me" | "permission">(""), [adultsOk, setAdultsOk] = useState(false), [notFamous, setNotFamous] = useState(false);
  const [working, setWorking] = useState(false), [watching, setWatching] = useState(false);
  const [error, setError] = useState(""), [notice, setNotice] = useState("");
  const song = useRef(p.sourceSongId); song.current = p.sourceSongId;
  // The decoded song (voice-only when you separated it) is kept while this page is open, so each singing shot is cut quickly.
  const decoded = useRef<{ url: string; buffer: AudioBuffer } | null>(null);
  // A decoded song can take about 100 MB; let it go as soon as a batch stops (or the page closes).
  useEffect(() => () => { decoded.current = null; }, []);
  const voiceUrl = p.vocalAsset ? assetUrl(p.sourceSongId, p.vocalAsset) : audioUrl;
  async function prepareSungPart(range: { start: number; end: number }) {
    if (decoded.current?.url !== voiceUrl) decoded.current = { url: voiceUrl, buffer: await decodeProjectAudio(voiceUrl) };
    const buffer = decoded.current.buffer;
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
    const piece = monoClip(channels, buffer.sampleRate, range.start, range.end);
    const asset = await uploadLyricAsset(p.sourceSongId, "lipsync", wavAudio(piece.samples, undefined, piece.rate), undefined, p.sourceAudioId);
    return { asset, seconds: piece.samples.length / piece.rate };
  }
  async function start(item: PlannedVisual, target: string) {
    const sung = item.mode === "sing" && item.audioRange ? await prepareSungPart(item.audioRange) : undefined;
    const studio = library.credits?.funding === "studio";
    return createVisual({ song: target, source: p.sourceAudioId, id: crypto.randomUUID(), mode: item.mode, prompt: item.prompt, format: project.format, reference: item.reference, references: item.references,
      audio: sung?.asset, ...(studio ? { creditsAccepted: visualCreditPrice(library.credits, item.mode, sung?.seconds) } : {}),
      ...((item.references?.length || item.mode === "sing") && settings.faceConsent ? { faceConsent: settings.faceConsent.kind } : {}) });
  }
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { setSavedLooks(readSavedLooks()); }, []);

  const update = (patch: Partial<MusicVideoSettings>, base = project) => change({ ...base, pro: { ...base.pro!, musicVideo: { ...defaultMusicVideo, ...base.pro!.musicVideo, ...patch } } });
  const mergeJob = (job: VisualJob) => { if (alive.current && song.current === job.song) setLibrary(old => ({ ...old, jobs: [job, ...old.jobs.filter(j => j.id !== job.id)] })); };
  const fail = (e: unknown) => { if (alive.current) setError(e instanceof Error ? e.message : "This step could not finish. Try again."); };

  async function reload(signal?: AbortSignal) {
    const target = p.sourceSongId;
    const result = await loadVisualLibrary(target, signal);
    if (alive.current && song.current === target) { setLibrary({ configured: !!result.configured, jobs: Array.isArray(result.jobs) ? result.jobs : [], images: Array.isArray(result.images) ? result.images : [], credits: result.credits }); setLoaded(true); }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- reload only when the song changes
  useEffect(() => { const task = new AbortController(); setLoaded(false); void reload(task.signal).catch(e => { if (!task.signal.aborted) fail(e); }); return () => task.abort(); }, [p.sourceSongId]);

  const plan = useMemo(() => musicVideoPlan(project, settings, library.jobs, title), [project, settings, library.jobs, title]);
  const states = planStates(plan, library.jobs, p.sourceAudioId);
  const missing = plan.filter((_, i) => states[i].state === "missing");
  const failed = plan.filter((_, i) => states[i].state === "failed");
  const active = library.jobs.filter(job => visualRunning(job));
  const running = library.batch?.status === "running";
  const scenes = musicVideoScenes(project, settings);
  const picturesNeeded = settings.images.length ? 0 : scenes.length;
  const clipsNeeded = settings.clips ? scenes.length : 0;
  const readyPictures = settings.images.length ? scenes.length : states.filter((s, i) => plan[i].mode === "image" && s.state === "ready").length;
  const readyClips = states.filter((s, i) => plan[i].mode === "animate" && s.state === "ready").length;
  const missingPictures = Math.max(0, picturesNeeded - readyPictures - states.filter((s, i) => plan[i].mode === "image" && s.state !== "missing" && s.state !== "ready").length);
  const missingClips = Math.max(0, clipsNeeded - readyClips - states.filter((s, i) => plan[i].mode === "animate" && s.state !== "missing" && s.state !== "ready").length);
  const singItems = plan.filter(item => item.mode === "sing");
  const singNeeded = settings.images.length ? 0 : (settings.sing ?? []).length;
  const readySing = states.filter((s, i) => plan[i].mode === "sing" && s.state === "ready").length;
  const singSeconds = plan.reduce((sum, item, i) => sum + (item.mode === "sing" && states[i].state === "missing" && item.audioRange ? item.audioRange.end - item.audioRange.start : 0), 0);
  const missingSing = singItems.filter(item => states[plan.indexOf(item)].state === "missing").length;
  const cost = musicVideoCost(missingPictures, missingClips, singSeconds);
  const studioCredits = library.credits?.funding === "studio" ? library.credits : undefined;
  const creditsNeeded = studioCredits ? missingPictures * studioCredits.prices.picture + missingClips * studioCredits.prices.clip + Math.ceil(singSeconds * studioCredits.prices.singingPerSecond) : 0;
  const shortOfCredits = !!studioCredits && creditsNeeded > studioCredits.balance;
  // Claude checks each picture before its clip or singing shot; a clearly broken one is remade once (one more picture).
  const checkedPictures = settings.images.length ? 0 : settings.clips ? missingPictures : Math.min(missingPictures, missingSing);
  const remakeCredits = studioCredits ? checkedPictures * studioCredits.prices.picture : 0;
  const pictureCheckNote = checkedPictures ? ` Before paying for motion, Claude checks each picture; if one is clearly broken it is remade once${studioCredits ? ` (${studioCredits.prices.picture} credits each, at most ${remakeCredits})` : " (one more picture)"}, so you never pay for a clip of a bad picture.` : "";
  const everythingReady = readyPictures >= scenes.length && (!settings.clips || readyClips >= scenes.length) && readySing >= singNeeded && !!settings.style;
  const singableParts = settings.images.length ? [] : scenes.map(scene => scene.name);
  const childrenStory = mentionsChildren(`${settings.story} ${settings.style}`);

  // The server makes the batch; this page only shows progress (every 8 seconds) while it runs or while one redo finishes.
  const batchStatus = library.batch?.status;
  const previousBatch = useRef(batchStatus);
  useEffect(() => {
    if (previousBatch.current === "running" && batchStatus && batchStatus !== "running") setNotice(library.batch?.message || "Your music video batch finished.");
    previousBatch.current = batchStatus;
  }, [batchStatus]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if ((!running && !watching) || !loaded || working) return;
    const target = p.sourceSongId;
    if (watching && !running && !active.length) {
      setWatching(false);
      setNotice(failed.length ? "That one could not be made. Try again, or change its description." : "Done. Look at the new scene above.");
      return;
    }
    let stopped = false;
    const timer = window.setTimeout(async () => {
      try {
        if (running) await reload();
        else for (const job of active) { if (stopped || song.current !== target) return; mergeJob(await refreshVisual(target, job.id)); }
      } catch (e) { if (!stopped) fail(e); }
    }, 8000);
    return () => { stopped = true; window.clearTimeout(timer); };
  }, [running, watching, loaded, working, library.jobs, library.batch]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Everything still to make, handed to the server in one approved batch: missing pictures, then clips and singing shots, which wait for their picture. */
  async function startBatch() {
    setWorking(true); setError("");
    try {
      const items = musicVideoBatch(project, settings, library.jobs, title);
      if (!items.length) { setNotice("Everything is already made."); return; }
      const studio = library.credits?.funding === "studio";
      for (const item of items) {
        let seconds = 0;
        if (item.mode === "sing" && item.audioRange) { const sung = await prepareSungPart(item.audioRange); item.audio = sung.asset; seconds = sung.seconds; }
        if (studio) item.creditsAccepted = visualCreditPrice(library.credits, item.mode, seconds);
        delete item.audioRange;
      }
      const batch = await startVisualBatch({ song: p.sourceSongId, source: p.sourceAudioId, format: project.format, items });
      setLibrary(old => ({ ...old, batch }));
      decoded.current = null;
      setNotice("Your scenes are being made on our server. You can close this page; they keep going, and appear here when you come back.");
    } catch (e) { fail(e); }
    finally { if (alive.current) setWorking(false); }
  }
  async function pauseBatch() {
    setWorking(true);
    try { const batch = await stopVisualBatch(p.sourceSongId); setLibrary(old => ({ ...old, batch })); setNotice("Paused. Scenes already started will still finish."); }
    catch (e) { fail(e); }
    finally { if (alive.current) setWorking(false); }
  }

  function chooseLook(look: SavedLook & { id?: string }) {
    setBilling(false);
    update({ lookId: look.id ?? "custom", lookName: look.name, style: look.style }, applyLookStyle(project, look));
    setNotice(`Look chosen: ${look.name}. The lettering changes now; new pictures follow this look.`);
  }
  function applyDescription(save: boolean) {
    try {
      const look = describedLook(description);
      chooseLook(look);
      if (save) {
        const next = [{ name: look.name, style: look.style, caption: look.caption, theme: look.theme }, ...savedLooks.filter(s => s.style !== look.style)].slice(0, 20);
        setSavedLooks(next); writeSavedLooks(next);
        setNotice(`Saved “${look.name}” to My looks and chose it.`);
      }
    } catch (e) { fail(e); }
  }
  async function addPictures(files: FileList | null, field: "images" | "references") {
    if (!files?.length) return;
    const limit = field === "images" ? 8 : 5;
    const list = [...files].slice(0, limit - settings[field].length);
    if (!list.length) { setError(field === "images" ? "Use up to eight pictures." : "Use up to five photos of yourself."); return; }
    setWorking(true); setError("");
    try {
      const added: string[] = [];
      for (const file of list) {
        if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || !file.size || file.size > 15 * 1024 * 1024) throw new Error("Choose PNG, JPG or WebP pictures up to 15 MB each.");
        added.push(await uploadLyricAsset(p.sourceSongId, "background", file, undefined, p.sourceAudioId));
      }
      update({ [field]: [...settings[field], ...added] } as Partial<MusicVideoSettings>);
      setBilling(false);
      setNotice(field === "images" ? `${added.length} picture${added.length === 1 ? "" : "s"} added.` : `${added.length} photo${added.length === 1 ? "" : "s"} of you added. New pictures will keep the same person.`);
    } catch (e) { fail(e); }
    finally { if (alive.current) setWorking(false); }
  }
  /** Take a photo off the list, then delete the file itself (the server keeps it if the video still uses it). */
  async function removePhoto(field: "images" | "references", id: string) {
    update({ [field]: settings[field].filter(x => x !== id) } as Partial<MusicVideoSettings>);
    try { const gone = await deleteLyricAsset(p.sourceSongId, id); setNotice(gone ? "Photo removed and deleted." : "Photo removed. It is still used in your video, so the file was kept."); }
    catch (e) { fail(e); }
  }
  function confirmFaces() {
    if (!consentKind || !adultsOk || !notFamous) return;
    update({ faceConsent: { kind: consentKind, at: new Date().toISOString() } });
    setNotice(consentKind === "me" ? "Confirmed: the photos show you." : "Confirmed: the person gave you permission.");
  }
  /** Make one item now: a scene picture again, a scene's clip again, or the first picture as a sample. */
  async function makeOne(item: PlannedVisual, label: string) {
    setConfirmRedo(""); setWorking(true); setError("");
    try { mergeJob(await start(item, p.sourceSongId)); setNotice(`${label}. It appears here when it is ready; keep this page open.`); setWatching(true); }
    catch (e) { fail(e); }
    finally { if (alive.current) setWorking(false); }
  }
  async function retryFailed() {
    setWorking(true); setError("");
    try {
      for (const item of failed.slice(0, Math.max(0, 3 - active.length)))
        mergeJob(await start(item, p.sourceSongId));
      setWatching(true);
    } catch (e) { fail(e); }
    finally { if (alive.current) setWorking(false); }
  }
  async function putInVideo() {
    setWorking(true); setError("");
    try {
      const look = lookKey(settings.lookId, settings.style);
      const photos = [];
      for (const scene of scenes) {
        const picture = scene.picture ?? planStates([{ key: "", tag: sceneTag(look, scene.name), mode: "image", prompt: "" }], library.jobs, p.sourceAudioId)[0].job?.asset;
        if (!picture) throw new Error(`The picture for ${scene.name} is not ready yet.`);
        const singing = !settings.images.length && (settings.sing ?? []).includes(scene.name);
        const clipJob = singing ? planStates([{ key: "", tag: singTag(look, scene.name), mode: "sing", prompt: "" }], library.jobs, p.sourceAudioId)[0]
          : settings.clips ? planStates([{ key: "", tag: clipTag(look, scene.name), mode: "animate", prompt: "" }], library.jobs, p.sourceAudioId)[0] : undefined;
        let clip;
        if (clipJob?.state === "ready" && clipJob.job?.asset) {
          const decoder = await openFootage(assetUrl(p.sourceSongId, clipJob.job.asset));
          const range = singing ? singRange(p.sections, scene.name, project.cues.find(cue => cue.text.trim())?.time ?? p.range.start, p.duration) : null;
          clip = { asset: clipJob.job.asset, duration: decoder.duration, ...(singing ? { sync: true, start: range?.start ?? p.range.start } : {}) };
          decoder.dispose();
        }
        photos.push({ asset: picture, name: scene.name.slice(0, 100), ...(clip ? { clip } : {}) });
      }
      const followParts = !settings.images.length;
      change({ ...project, pro: { ...p, useTemplateBackground: false, backgroundVideo: undefined,
        adPhotoStory: { photos: photos.slice(0, 8), motion: settings.clips ? "still" : "zoom", fit: "cover", transition: settings.kind === "music" ? "cut" : "dissolve", prompt: "", followSections: followParts } } });
      setNotice(settings.kind === "music" ? "Your music video is in place. Press play to watch it, then export." : "Your lyric video now has a realistic scene for each part. Press play, then export.");
    } catch (e) { fail(e); }
    finally { if (alive.current) setWorking(false); }
  }

  const locked = disabled || working;
  const chosenLook = settings.lookId && settings.lookId !== "custom" ? realisticLookById(settings.lookId) : undefined;
  return <section className="music-video-panel" id="music-video-panel" aria-label="Music video maker">
    <h3>🎬 Make a music video</h3>
    <p className="lvp-note">Pick a realistic look or describe your own, then make one scene for each part of your song from a description, or from your own pictures. You can bring every scene to life with a short moving clip.</p>

    <div className="mv-step"><h4>1 · What are you making?</h4>
      <div className="actions" role="radiogroup" aria-label="Video type">
        <button type="button" role="radio" aria-checked={settings.kind === "lyric"} className={settings.kind === "lyric" ? "active" : ""} disabled={locked} onClick={() => update({ kind: "lyric", lyrics: true })}>📝 Lyric video<small>Words on screen</small></button>
        <button type="button" role="radio" aria-checked={settings.kind === "music"} className={settings.kind === "music" ? "active" : ""} disabled={locked} onClick={() => update({ kind: "music", lyrics: false })}>🎥 Music video<small>Scenes that tell the story</small></button>
      </div>
      {settings.kind === "music" && <label className="lvp-check"><input type="checkbox" checked={settings.lyrics} disabled={locked} onChange={e => update({ lyrics: e.target.checked })}/> Show the lyrics on screen too</label>}
    </div>

    <div className="mv-step"><h4>2 · The look {settings.lookName && <span className="mv-chosen">· {settings.lookName}</span>}</h4>
      <div className="actions" role="tablist" aria-label="Choose a look">
        <button type="button" role="tab" aria-selected={lookTab === "real"} disabled={locked} onClick={() => setLookTab("real")}>Realistic looks</button>
        <button type="button" role="tab" aria-selected={lookTab === "describe"} disabled={locked} onClick={() => setLookTab("describe")}>Describe a look</button>
        <button type="button" role="tab" aria-selected={lookTab === "mine"} disabled={locked} onClick={() => setLookTab("mine")}>My looks{savedLooks.length ? ` · ${savedLooks.length}` : ""}</button>
      </div>
      {lookTab === "real" && <div className="mv-look-grid">{realisticLooks.map(look =>
        <button type="button" key={look.id} className={chosenLook?.id === look.id ? "active" : ""} aria-pressed={chosenLook?.id === look.id} disabled={locked} onClick={() => chooseLook(look)}><strong>{look.name}</strong><small>{look.vibe}</small></button>)}</div>}
      {lookTab === "describe" && <div>
        <label>Describe the look you want<textarea rows={3} maxLength={400} value={description} disabled={locked} placeholder="A golden wheat field at sunset, warm film look, handwritten words" onChange={e => setDescription(e.target.value)}/></label>
        <div className="actions"><button type="button" className="primary" disabled={locked || !description.trim()} onClick={() => applyDescription(false)}>Use this look</button><button type="button" disabled={locked || !description.trim()} onClick={() => applyDescription(true)}>☆ Save to My looks</button></div>
      </div>}
      {lookTab === "mine" && (savedLooks.length ? <div className="mv-look-grid">{savedLooks.map((look, i) =>
        <span key={look.style + i} className="mv-saved-look"><button type="button" disabled={locked} onClick={() => chooseLook({ ...look, id: "custom" })}><strong>{look.name}</strong><small>{look.style.slice(0, 60)}</small></button>
          <button type="button" className="text-button" aria-label={`Remove ${look.name}`} disabled={locked} onClick={() => { const next = savedLooks.filter((_, j) => j !== i); setSavedLooks(next); writeSavedLooks(next); }}>Remove</button></span>)}</div>
        : <p className="lvp-note">No saved looks yet. Describe a look and press “Save to My looks”.</p>)}
    </div>

    <div className="mv-step"><h4>3 · The scenes</h4>
      <div className="actions" role="radiogroup" aria-label="Where the scenes come from">
        <button type="button" role="radio" aria-checked={!settings.images.length} className={!settings.images.length ? "active" : ""} disabled={locked} onClick={() => update({ images: [] })}>✍️ From a description</button>
        <label className={`mv-upload${settings.images.length ? " active" : ""}`}>🖼️ From my pictures<input type="file" accept="image/png,image/jpeg,image/webp" multiple hidden disabled={locked || settings.images.length >= 8} onChange={e => { const files = e.target.files; void addPictures(files, "images"); e.target.value = ""; }}/></label>
      </div>
      {settings.images.length ? <><div className="mv-thumbs">{settings.images.map((id, i) =>
        <figure key={id}><img src={assetUrl(p.sourceSongId, id)} alt={`Picture ${i + 1}`}/><button type="button" className="text-button" disabled={locked} onClick={() => void removePhoto("images", id)}>Remove</button></figure>)}</div>
        <p className="lvp-note">{settings.images.length} of 8 pictures · they play in this order{settings.images.length < 8 ? " · add more with “From my pictures”" : ""}.</p></>
        : <><label>The story of your video <span className="muted">· optional</span><textarea rows={3} maxLength={800} value={settings.story} disabled={locked} placeholder="A man walks home through the old village at dusk, his family waiting at the door" onChange={e => { update({ story: e.target.value }); setBilling(false); }}/></label>
          <p className="lvp-note">{scenes.length} scene{scenes.length === 1 ? "" : "s"}: {scenes.map(scene => scene.name).join(", ")}. Each one is drawn from that part’s own words, your story and your look.</p>
          <VideoDirector settings={settings} scenes={scenes} title={title} locked={locked} update={update}/>
          <div className="mv-person"><strong>Keep the same person in every scene</strong> <span className="muted">· optional</span>
            <p className="lvp-note">Add up to five clear photos of yourself (face and upper body). Every new picture will show the same person.</p>
            {childrenStory ? <p className="notice">Photos of real people and singing shots are turned off because this story or look is about children. Change the story to use them.</p>
            : !settings.faceConsent ? <div className="mv-consent" role="group" aria-label="Confirm whose face this is">
              <p className="lvp-note">Before using anyone’s face, confirm whose it is. <a href="/membership-notice#faces" target="_blank" rel="noreferrer">Faces &amp; voices rules</a></p>
              <label className="lvp-check"><input type="radio" name="face-consent" checked={consentKind === "me"} disabled={locked} onChange={() => setConsentKind("me")}/> The photos show me.</label>
              <label className="lvp-check"><input type="radio" name="face-consent" checked={consentKind === "permission"} disabled={locked} onChange={() => setConsentKind("permission")}/> They show someone who gave me permission to use their face in my videos.</label>
              <label className="lvp-check"><input type="checkbox" checked={adultsOk} disabled={locked} onChange={e => setAdultsOk(e.target.checked)}/> Everyone in the photos is 18 or older.</label>
              <label className="lvp-check"><input type="checkbox" checked={notFamous} disabled={locked} onChange={e => setNotFamous(e.target.checked)}/> They are not a celebrity or public figure.</label>
              <div className="actions"><button type="button" className="primary" disabled={locked || !consentKind || !adultsOk || !notFamous} onClick={confirmFaces}>Confirm</button></div>
            </div>
            : <p className="lvp-note">✓ {settings.faceConsent.kind === "me" ? "You confirmed the photos show you" : "You confirmed you have the person’s permission"}, all adults, not public figures. <button type="button" className="text-button" disabled={locked} onClick={() => update({ faceConsent: undefined })}>Change</button></p>}
            {!childrenStory && !!settings.faceConsent && <label className="mv-upload">📷 Add photos of me<input type="file" accept="image/png,image/jpeg,image/webp" multiple hidden disabled={locked || settings.references.length >= 5} onChange={e => { const files = e.target.files; void addPictures(files, "references"); e.target.value = ""; }}/></label>}
            {!!settings.references.length && <div className="mv-thumbs">{settings.references.map(id =>
              <figure key={id}><img src={assetUrl(p.sourceSongId, id)} alt="Reference photo"/><button type="button" className="text-button" disabled={locked} onClick={() => void removePhoto("references", id)}>Remove</button></figure>)}</div>}
          </div></>}
      <label className="lvp-check"><input type="checkbox" checked={settings.clips} disabled={locked} onChange={e => { update({ clips: e.target.checked }); setBilling(false); }}/> Bring every scene to life with a 4-second moving clip (costs more)</label>
    </div>

    <div className="mv-step"><h4>🎤 Singing shots <span className="muted">· optional</span></h4>
      {settings.images.length ? <p className="lvp-note">Singing shots work with scenes made for each song part. Choose “From a description” to use them.</p> : <>
        {(childrenStory || !settings.faceConsent) && <p className="notice">{childrenStory ? "Singing shots are off for stories about children." : "First confirm whose face it is in “Keep the same person in every scene” above."}</p>}
        <p className="lvp-note">Pick the parts where you appear singing. Your photo’s lips move to the words, and the shot plays every time that part comes back (up to {maxSingSeconds} seconds each).</p>
        <div className="actions" role="group" aria-label="Parts with a singing shot">{singableParts.map(name => {
          const on = (settings.sing ?? []).includes(name);
          return <label key={name} className="lvp-check mv-sing-part"><input type="checkbox" checked={on} disabled={locked || childrenStory || !settings.faceConsent} onChange={e => { update({ sing: e.target.checked ? [...(settings.sing ?? []), name].slice(0, 8) : (settings.sing ?? []).filter(x => x !== name) }); setBilling(false); }}/> {name}</label>;
        })}</div>
        {!!(settings.sing ?? []).length && <>
          <p className="lvp-note">{settings.references.length ? "Uses your first photo above. A clear, front-facing photo works best." : "Uses that part’s picture. For the best result, add a clear, front-facing photo of yourself above."}</p>
          <p className="lvp-note">{p.vocalAsset ? "✓ Using your separated voice, so the lips follow only the singing." : "Uses the full song. For more accurate lips, open “Analyze &amp; Improve Clarity” on this page and press “Separate vocals for analysis”."}</p>
        </>}
      </>}
    </div>

    <div className="mv-step"><h4>4 · Make it</h4>
      {!loaded ? <p role="status">{error ? "Your pictures could not load." : "Opening your saved pictures…"}</p>
        : !library.configured ? <p className="notice">Music videos need Studio credits (Plan &amp; Credits), or your own ElevenLabs key in Studio Settings (Pro plan or higher, with Image &amp; Video permission).</p>
        : <>
          <p role="status" className="lvp-note">{settings.images.length ? `${scenes.length} of your pictures` : `${readyPictures} of ${picturesNeeded} pictures ready`}{settings.clips ? ` · ${readyClips} of ${clipsNeeded} moving clips ready` : ""}{singNeeded ? ` · ${readySing} of ${singNeeded} singing shots ready` : ""}{active.length ? ` · ${active.length} being made` : ""}</p>
          {!settings.style && <p className="notice">Choose or describe a look first.</p>}
          {!!settings.style && <label className="lvp-check"><input type="checkbox" checked={rights} disabled={locked} onChange={e => setRights(e.target.checked)}/> I have permission to send my lyrics, story and pictures to the AI service to make these.</label>}
          {!!settings.style && readyPictures === 0 && picturesNeeded > 1 && !running && !active.length && plan[0]?.mode === "image" && states[0]?.state === "missing" &&
            <div className="actions"><button type="button" disabled={locked || !rights} onClick={() => void makeOne(plan[0], "Making one sample picture")}>Make 1 sample picture first{studioCredits ? ` · ${studioCredits.prices.picture} credits` : ""}</button><span className="muted">See the look before paying for every scene.</span></div>}
          {(missingPictures > 0 || missingClips > 0 || missingSing > 0) && settings.style && <>
            {studioCredits ? <p className="mv-cost"><strong>{creditsNeeded} credits</strong> for {[missingPictures && `${missingPictures} picture${missingPictures === 1 ? "" : "s"}`, missingClips && `${missingClips} moving clip${missingClips === 1 ? "" : "s"}`, missingSing && `${missingSing} singing shot${missingSing === 1 ? "" : "s"} (${Math.ceil(singSeconds)} seconds of singing)`].filter(Boolean).join(", ")}. You have {studioCredits.balance} credits. Credits are only kept for what is actually made; anything that fails is refunded.{settings.clips && !settings.images.length ? " Clips are made after their pictures are ready." : ""}{pictureCheckNote}</p>
            : <p className="mv-cost"><strong>Estimated cost: {cost.text}</strong> for {[missingPictures && `${missingPictures} picture${missingPictures === 1 ? "" : "s"}`, missingClips && `${missingClips} moving clip${missingClips === 1 ? "" : "s"}`, missingSing && `${missingSing} singing shot${missingSing === 1 ? "" : "s"} (${Math.ceil(singSeconds)} seconds of singing)`].filter(Boolean).join(", ")}. Billed to the Studio’s connected provider (fal.ai first, ElevenLabs only as a backup); the provider’s dashboard shows the exact amount.{settings.clips && !settings.images.length ? " Clips are made after their pictures are ready." : ""}{pictureCheckNote}</p>}
            <label className="lvp-check"><input type="checkbox" checked={billing} disabled={locked} onChange={e => setBilling(e.target.checked)}/> {studioCredits ? `I accept using up to ${creditsNeeded + remakeCredits} credits.` : "I accept this paid generation."}</label>
            <div className="actions">{running
              ? <button type="button" disabled={working} onClick={() => void pauseBatch()}>Pause (scenes already started will finish)</button>
              : <button type="button" className="primary" disabled={locked || !rights || !billing || shortOfCredits} onClick={() => void startBatch()}>{studioCredits ? `Start making them · ${creditsNeeded} credits` : "Start making them · paid"}</button>}</div>
            {shortOfCredits && <p className="notice">You need {creditsNeeded - studioCredits!.balance} more credits for all of this. Add credits in Plan &amp; Credits, or turn off moving clips or singing shots to lower the cost.</p>}
          </>}
          {!!failed.length && !running && <div className="actions"><button type="button" disabled={locked} onClick={() => void retryFailed()}>Try the failed ones again ({failed.length})</button></div>}
          <div className="mv-scenes">{scenes.map(scene => {
            const look = lookKey(settings.lookId, settings.style);
            const picture = scene.picture ?? planStates([{ key: "", tag: sceneTag(look, scene.name), mode: "image", prompt: "" }], library.jobs, p.sourceAudioId)[0].job;
            const asset = typeof picture === "string" ? picture : picture?.status === "ready" ? picture.asset : undefined;
            const pictureItem = plan.find(item => item.key === "picture:" + scene.key), clipItem = plan.find(item => item.key === "clip:" + scene.key);
            const remaking = library.jobs.some(job => visualRunning(job) && (job.prompt.startsWith(sceneTag(look, scene.name)) || job.prompt.startsWith(clipTag(look, scene.name))));
            const price = (item?: PlannedVisual) => studioCredits && item ? ` · ${visualCreditPrice(studioCredits, item.mode)} credits` : "";
            const redoButton = (item: PlannedVisual | undefined, key: string, label: string) => item && (confirmRedo === key
              ? <button type="button" className="small primary" disabled={locked || !rights} onClick={() => void makeOne(item, label === "Redo picture" ? `Making a new picture for ${scene.name}` : `Making a new clip for ${scene.name}`)}>Confirm{price(item)}</button>
              : <button type="button" className="small" disabled={locked || !rights || remaking} onClick={() => setConfirmRedo(key)}>{label}</button>);
            return <figure key={scene.key}>
              {asset && !scene.picture && <div className="mv-scene-tools">
                {redoButton(pictureItem, "picture:" + scene.key, "Redo picture")}
                {settings.clips && redoButton(clipItem, "clip:" + scene.key, "Redo clip")}
                <button type="button" className="small" disabled={locked} onClick={() => { setEditing(editing === scene.name ? "" : scene.name); setNoteDraft(settings.sceneNotes?.[scene.name] ?? ""); }}>Edit</button>
                {remaking && <span className="muted">making a new one…</span>}
              </div>}
              {editing === scene.name && <div className="mv-scene-edit"><textarea rows={2} maxLength={300} value={noteDraft} placeholder="Add to this scene, e.g. dancing in the rain, close-up of hands on a guitar" onChange={e => setNoteDraft(e.target.value)}/>
                <div className="actions"><button type="button" className="small primary" disabled={locked} onClick={() => { const notes = { ...settings.sceneNotes }; if (noteDraft.trim()) notes[scene.name] = noteDraft.trim(); else delete notes[scene.name]; update({ sceneNotes: notes }); setEditing(""); setNotice(`Saved. Press “Redo picture” on ${scene.name} to make it with your description.`); }}>Save description</button></div></div>}
              {asset ? <img src={assetUrl(p.sourceSongId, asset)} alt={scene.name}/> : <div className="mv-placeholder">{typeof picture === "object" && picture ? picture.status === "failed" ? "Could not be made" : "Being made…" : "Not made yet"}</div>}<figcaption>{scene.name}</figcaption></figure>;
          })}</div>
          {everythingReady && <div className="actions"><button type="button" className="primary" disabled={locked} onClick={() => void putInVideo()}>Put it in my video</button></div>}
        </>}
      {missing.length > 0 && running && <p className="lvp-note">{missing.length} still to start · up to three are made at once.</p>}
      {error && <p role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}
    </div>
  </section>;
}

/** Choices made in Create arrive here: set the look (realistic or described), the story and your pictures. Nothing is generated. */
export function applyMusicVideoChoice(project: LyricProject, choice: { kind: "lyric" | "music"; lookId: string; describe: string; story: string; images: string[] }): LyricProject {
  if (!project.pro) return project;
  const look = choice.lookId === "custom" && choice.describe.trim() ? describedLook(choice.describe) : choice.lookId ? realisticLookById(choice.lookId) : undefined;
  const styled = look ? applyLookStyle(project, look) : project;
  const musicVideo: MusicVideoSettings = {
    ...defaultMusicVideo, ...project.pro.musicVideo, kind: choice.kind, lyrics: choice.kind !== "music",
    ...(look ? { lookId: look.id, lookName: look.name, style: look.style } : {}),
    story: choice.story.slice(0, 800), images: choice.images.filter(id => /^[\w-]{1,80}$/.test(id)).slice(0, 8),
  };
  return { ...styled, pro: { ...styled.pro!, musicVideo } };
}

/**
 * 🎬 Video Director (18 Dec 2026): Claude writes a shot list for every song part, one cast for every scene, and a
 * camera move for each clip. Free (daily limit). It only fills the editable notes: nothing is made or paid for until
 * the member approves the cost as before.
 */
function VideoDirector({ settings, scenes, title, locked, update }: { settings: MusicVideoSettings; scenes: Scene[]; title: string; locked: boolean; update: (patch: Partial<MusicVideoSettings>) => void }) {
  const [busy, setBusy] = useState(false), [note, setNote] = useState("");
  const directed = !!settings.cast || scenes.some(scene => settings.sceneNotes?.[scene.name]);
  async function direct() {
    if (directed && !confirm("Replace the current shot list and cast with a new one from the Video Director?")) return;
    setBusy(true); setNote("");
    try {
      const response = await fetch("/api/studio/video-director", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, style: settings.style, story: settings.story, kind: settings.kind, withPerson: settings.references.length > 0 && !!settings.faceConsent,
          parts: scenes.map(scene => ({ name: scene.name, lyrics: scene.lyrics })) }) });
      const body = await response.json().catch(() => ({})) as { cast?: string; shots?: { part: string; scene: string; motion: string }[]; remaining?: number; error?: string };
      if (!response.ok || !body.shots?.length) throw new Error(body.error ?? "The Video Director couldn't answer just now.");
      const sceneNotes: Record<string, string> = {}, sceneMotion: Record<string, string> = {};
      for (const shot of body.shots) { sceneNotes[shot.part] = shot.scene.slice(0, 300); if (shot.motion) sceneMotion[shot.part] = shot.motion.slice(0, 160); }
      update({ sceneNotes, sceneMotion, cast: (body.cast ?? "").slice(0, 300) });
      setNote(`Your shot list is ready${typeof body.remaining === "number" ? ` (${body.remaining} plans left today)` : ""}. Read it, change anything you like, then make the pictures.`);
    } catch (error) { setNote(error instanceof Error ? error.message : "The Video Director couldn't answer just now."); }
    finally { setBusy(false); }
  }
  return <div className="mv-director" data-testid="video-director">
    <div className="actions"><button type="button" className="secondary" data-testid="button-direct-video" disabled={locked || busy} onClick={() => void direct()}>{busy ? "Directing…" : directed ? "🎬 Direct it again" : "🎬 Direct my video · free"}</button>
      <span className="muted">A shot list for every part, the same people in every scene, and a camera move for each clip.</span></div>
    {note && <p role="status" data-testid="text-director-note">{note}</p>}
    {directed && <div className="mv-shot-list" data-testid="shot-list">
      <label>Cast · the same people in every scene<textarea rows={2} maxLength={300} value={settings.cast ?? ""} disabled={locked} data-testid="input-director-cast" onChange={e => update({ cast: e.target.value })}/></label>
      {scenes.map(scene => <div key={scene.key} className="mv-shot">
        <label>{scene.name}<textarea rows={2} maxLength={300} value={settings.sceneNotes?.[scene.name] ?? ""} disabled={locked} data-testid={`input-shot-${scene.key}`}
          onChange={e => { const notes = { ...settings.sceneNotes }; if (e.target.value) notes[scene.name] = e.target.value; else delete notes[scene.name]; update({ sceneNotes: notes }); }}/></label>
        {settings.clips && settings.sceneMotion?.[scene.name] && <p className="muted">🎥 {settings.sceneMotion[scene.name]}</p>}
      </div>)}
    </div>}
  </div>;
}
