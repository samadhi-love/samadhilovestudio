"use client";
// Song Video scenes (Samadhi, Dec 2026). The Studio reads the song's parts and writes one moving scene for each
// (every chorus shares one). The creator can change any scene's words, sees how many clips will be made before
// paying, and the clips are made a few at a time. Each finished clip is saved privately as soon as it is ready,
// so nothing is ever paid for twice; when every part has its scene, they are placed on the song automatically.
import { useEffect, useRef, useState } from "react";
import { assetUrl } from "./lyric-pro-data";
import type { LyricProject } from "./lyric-video-data";
import { visualActive, type VisualJob } from "./visual-generation-data";
import { songPartsForScenes, type PartScene } from "./part-scenes";
import { defaultSceneText, partClipWaiting, readyPartClips, sceneVideoPrompt } from "./song-video";

const endpoint = "/api/studio/visual-generation";
const MAX_ACTIVE = 3; // the server lets three visual jobs run at once for a song

/** The song's parts, or three even scenes (opening, middle, ending) when the song has no part markers. */
export function songVideoParts(project: LyricProject): PartScene[] {
  const parts = songPartsForScenes(project);
  if (parts.length >= 2) return parts;
  const p = project.pro;
  if (!p) return [];
  const { start, end } = p.range, third = (end - start) / 3;
  return ["Opening", "Middle", "Ending"].map((name, i) => ({
    key: name.toLowerCase(), name,
    lyrics: project.cues.filter(c => c.time >= start + i * third && c.time < start + (i + 1) * third).map(c => c.text.trim()).filter(Boolean).join(" / ").slice(0, 260),
  }));
}

export function SongVideoScenes({ project, songTitle, applyClips, disabled, lyricsOn, setLyricsOn }: {
  project: LyricProject; songTitle: string; applyClips: (jobs: VisualJob[]) => Promise<void>; disabled: boolean;
  lyricsOn: boolean; setLyricsOn: (on: boolean) => void;
}) {
  const p = project.pro!;
  const [jobs, setJobs] = useState<VisualJob[]>([]);
  const [configured, setConfigured] = useState(false), [loaded, setLoaded] = useState(false);
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [rights, setRights] = useState(false), [billing, setBilling] = useState(false);
  const [making, setMaking] = useState(false), [working, setWorking] = useState(false);
  const [error, setError] = useState(""), [notice, setNotice] = useState("");
  const alive = useRef(true), applied = useRef("");
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const song = p.sourceSongId, source = p.sourceAudioId;
  const parts = songVideoParts(project);
  const clips = readyPartClips(parts, jobs, source);
  const missing = parts.filter((part, i) => !clips[i] && !partClipWaiting(part, jobs, source));
  const waiting = parts.filter((part, i) => !clips[i] && partClipWaiting(part, jobs, source));
  const ready = clips.filter(Boolean).length;
  const allReady = parts.length > 0 && ready === parts.length;
  const using = !!p.partClips && !p.useTemplateBackground && !p.backgroundVideo && clips.every((c, i) => c && p.partClips!.clips[i]?.asset === c.asset);
  const textFor = (part: PartScene) => texts[part.key] ?? defaultSceneText(part, songTitle);

  async function api(payload: object) {
    const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), credentials: "same-origin" });
    const result = await response.json() as { job: VisualJob; error?: string };
    if (!response.ok) throw new Error(result.error ?? "The scene request could not finish.");
    return result.job;
  }
  const merge = (job: VisualJob) => { if (alive.current && job.song === song) setJobs(old => [job, ...old.filter(j => j.id !== job.id)].sort((a, b) => b.createdAt.localeCompare(a.createdAt))); };

  // Open this song's private visual library.
  useEffect(() => {
    const task = new AbortController();
    setLoaded(false); setJobs([]); setError(""); setNotice(""); setMaking(false);
    fetch(endpoint + "?song=" + encodeURIComponent(song), { signal: task.signal, credentials: "same-origin" })
      .then(async r => { const result = await r.json() as { configured: boolean; jobs: VisualJob[]; error?: string }; if (!r.ok) throw new Error(result.error ?? "Your scenes could not open."); return result; })
      .then(result => { if (!task.signal.aborted) { setConfigured(result.configured); setJobs(result.jobs); setLoaded(true); } })
      .catch(e => { if (!task.signal.aborted) setError(e instanceof Error ? e.message : "Your scenes could not open."); });
    return () => task.abort();
  }, [song]);

  // Check scenes that are being made every eight seconds; start the next ones as places free up.
  const pendingIds = jobs.filter(visualActive).map(j => j.id).join(",");
  useEffect(() => {
    if (!loaded) return;
    let stopped = false;
    const timer = window.setTimeout(async () => {
      try {
        for (const job of jobs.filter(visualActive)) { if (stopped) return; merge(await api({ action: "refresh", song, id: job.id })); }
      } catch (e) { if (!stopped && alive.current) setError(e instanceof Error ? e.message : "Checking your scenes failed. It will try again."); }
    }, pendingIds ? 8000 : 0);
    return () => { stopped = true; window.clearTimeout(timer); };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- re-checks whenever the set of scenes being made changes
  }, [pendingIds, loaded, song]);

  // While making, keep starting missing scenes (three at a time).
  const missingKey = missing.map(m => m.key).join(",");
  useEffect(() => {
    if (!making || working || !missing.length) return;
    const free = MAX_ACTIVE - jobs.filter(visualActive).length;
    if (free <= 0) return;
    void (async () => {
      setWorking(true); setError("");
      try {
        for (const part of missing.slice(0, free)) {
          merge(await api({ action: "create", song, id: crypto.randomUUID(), source, mode: "video", prompt: sceneVideoPrompt(part, textFor(part)), format: project.format, reference: "", billingConsent: true, rightsConsent: true }));
        }
      } catch (e) { if (alive.current) { setError(e instanceof Error ? e.message : "A scene could not start."); setMaking(false); } }
      finally { if (alive.current) setWorking(false); }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the missing scenes or the number being made changes
  }, [making, missingKey, pendingIds, working]);

  // When every part has its scene, put them on the song once (and again only if a scene is remade).
  const readyKey = clips.map(c => c?.asset ?? "").join(",");
  useEffect(() => {
    if (!allReady || using || disabled || applied.current === readyKey) return;
    if (!making && !p.partClips) return; // after a reload, wait for "Use these scenes"
    applied.current = readyKey;
    void applyClips(clips as VisualJob[]).then(() => { if (alive.current) { setMaking(false); setNotice("Your Song Video is ready. Press play on the preview, then Make my video."); } })
      .catch(e => { applied.current = ""; if (alive.current) setError(e instanceof Error ? e.message : "The scenes could not be placed."); });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the finished set of scenes changes
  }, [allReady, readyKey, making, using, disabled]);

  async function remake(part: PartScene) {
    if (!rights || !billing) { setError("Tick both boxes below first: remaking a scene is a new paid clip."); return; }
    setWorking(true); setError("");
    try { merge(await api({ action: "create", song, id: crypto.randomUUID(), source, mode: "video", prompt: sceneVideoPrompt(part, textFor(part)), format: project.format, reference: "", billingConsent: true, rightsConsent: true })); setMaking(true); }
    catch (e) { setError(e instanceof Error ? e.message : "The scene could not start."); }
    finally { setWorking(false); }
  }

  const locked = disabled || working;
  if (!parts.length) return null;
  return <section className="song-video-scenes" aria-label="Song Video scenes" data-testid="song-video-scenes">
    <p className="lvp-note">Each part of your song gets its own moving scene, written from its words. Every chorus returns to its scene, and the scenes change on the beat with a soft dissolve.</p>
    <label className="lvp-check sv-lyrics"><input type="checkbox" checked={lyricsOn} disabled={disabled} onChange={e => setLyricsOn(e.target.checked)} data-testid="song-video-lyrics"/> Show the lyrics on top</label>
    <ol className="sv-parts">
      {parts.map((part, i) => {
        const clip = clips[i], busy = waiting.includes(part);
        return <li key={part.key} className="sv-part" data-testid={`song-video-part-${part.key}`}>
          <div className="sv-part-head"><strong>{part.name}</strong><span className={`sv-state ${clip ? "is-ready" : busy ? "is-making" : ""}`}>{clip ? "✓ Ready" : busy ? "Being made…" : "Not made yet"}</span></div>
          {clip ? <video className="sv-clip" src={assetUrl(song, clip.asset!)} muted loop autoPlay playsInline preload="metadata" aria-label={`${part.name} scene`}/> : null}
          <label className="sv-text">Scene<textarea rows={3} maxLength={1300} value={textFor(part)} disabled={locked || busy} onChange={e => setTexts(t => ({ ...t, [part.key]: e.target.value }))} data-testid={`song-video-text-${part.key}`}/></label>
          {clip && <button type="button" className="text-button" disabled={locked || busy} onClick={() => void remake(part)}>Make this scene again · paid</button>}
        </li>;
      })}
    </ol>
    {!loaded ? <p role="status">{error || "Opening your scenes…"}</p> : !configured ? <p className="notice">Song Video uses AI video from your own ElevenLabs account (Pro or higher, with Image &amp; Video permission). Connect your ElevenLabs key in Settings first.</p> : <>
      <p className="sv-count" role="status" data-testid="song-video-count">{ready} of {parts.length} scenes ready{waiting.length ? ` · ${waiting.length} being made` : ""}{missing.length ? ` · ${missing.length} to make` : ""}</p>
      {missing.length > 0 && <>
        <label className="lvp-check"><input type="checkbox" checked={rights} disabled={locked} onChange={e => setRights(e.target.checked)}/> I have permission to send these scene words to ElevenLabs to make the clips.</label>
        <label className="lvp-check"><input type="checkbox" checked={billing} disabled={locked} onChange={e => setBilling(e.target.checked)}/> I accept my ElevenLabs account&apos;s current charge for {missing.length} short video clip{missing.length === 1 ? "" : "s"} (one per part). Studio cannot quote the exact cost; <a href="https://elevenlabs.io/pricing" target="_blank" rel="noreferrer">see their pricing</a>.</label>
        <div className="actions"><button type="button" className="primary" disabled={locked || making || !rights || !billing} onClick={() => { setNotice(""); setMaking(true); }} data-testid="song-video-make">
          {making ? "Making your scenes…" : `🎬 Make ${missing.length} scene${missing.length === 1 ? "" : "s"} · paid`}</button></div>
      </>}
      {allReady && !using && <div className="actions"><button type="button" className="primary" disabled={locked} onClick={() => { applied.current = readyKey; void applyClips(clips as VisualJob[]).then(() => setNotice("Your Song Video is ready. Press play on the preview, then Make my video.")).catch(e => setError(e instanceof Error ? e.message : "The scenes could not be placed.")); }} data-testid="song-video-use">Use these {parts.length} scenes in my video</button></div>}
      {using && <p className="sv-on" role="status" data-testid="song-video-on">✓ Your scenes are in the video. Press play on the preview, then Make my video.</p>}
      <p className="lvp-note">Clips keep being made if you leave this page, but come back here to place them. Each finished clip is saved privately and never made twice.</p>
    </>}
    {error && <p role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}
  </section>;
}
