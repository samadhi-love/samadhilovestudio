"use client";
/**
 * Record → Camera: record yourself with your pictures, words and music in one video, on phone or computer.
 * The canvas below is the video itself; what you see is what is recorded.
 */
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Camera, CameraOff, ChevronLeft, ChevronRight, Circle, Download, ImagePlus, Maximize2, Mic, MicOff, Minimize2, Music, Pause, Play, Plus, RotateCcw, Share2, Square, SwitchCamera, Trash2, Type } from "lucide-react";
import { keepScreenAwake } from "../video-export-storage";
import {
  backdrops, clamp, defaultScene, dragWindow, drawCameraFrame, frameShapes, frameSize, hitsWindow, layoutBoxes, layouts,
  type Backdrop, type CameraScene, type FrameShape, type Layout, type Slide, type TextPlace, type WindowShape,
} from "./composition";
import { deleteMedia, deleteTake, freeSpace, keepStorage, listTakes, loadMedia, loadProject, readTakeFile, saveMedia, saveProject, type TakeMeta } from "./device-store";
import { bytesPerMinute, finishTake, formatClock, SoundMix, startTake, type TakeSession } from "./recorder";
import "./camera-studio.css";

type Phase = "off" | "starting" | "ready" | "countdown" | "recording" | "paused" | "finishing";
type Picture = { id: string; name: string; source: CanvasImageSource; width: number; height: number; thumb: string };
type Settings = { facing: "user" | "environment"; cameraId: string; micId: string; cleanVoice: boolean; voice: number; music: number; hearMusic: boolean; duck: boolean; countdown: boolean; title: string };
const defaultSettings: Settings = { facing: "user", cameraId: "", micId: "", cleanVoice: true, voice: 1, music: 0.25, hearMusic: true, duck: true, countdown: true, title: "My video" };

const uid = () => crypto.randomUUID();
const megabytes = (bytes: number) => bytes >= 1e9 ? (bytes / 1e9).toFixed(1) + " GB" : Math.max(0.1, bytes / 1e6).toFixed(1) + " MB";
export const safeFileName = (title: string, extension: string) =>
  (title.replace(/[^\p{L}\p{N} ._-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "video") + "." + extension;

async function loadPicture(id: string, blob: Blob, name: string): Promise<Picture> {
  const thumb = URL.createObjectURL(blob);
  try {
    const bitmap = await createImageBitmap(blob);
    return { id, name, source: bitmap, width: bitmap.width, height: bitmap.height, thumb };
  } catch {
    const image = new Image();
    image.src = thumb;
    await image.decode();
    return { id, name, source: image, width: image.naturalWidth, height: image.naturalHeight, thumb };
  }
}

function cameraProblem(error: unknown) {
  const name = error instanceof Error ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "Camera or microphone access is blocked. Allow access for this site in your browser settings (on iPhone: Settings → Safari → Camera / Microphone), then try again.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "That camera or microphone isn't available. Choose another one, or reconnect it.";
  if (name === "NotReadableError") return "The camera or microphone is being used by another app. Close it, then try again.";
  if (typeof navigator !== "undefined" && !navigator.mediaDevices?.getUserMedia) return "This browser can't use the camera here. Open Versual Studio in Safari (iPhone/iPad) or Chrome/Edge (computer).";
  return error instanceof Error && error.message ? error.message : "The camera could not start.";
}

export function CameraStudio({ signature = "", onCapture }: { signature?: string; onCapture?: (active: boolean) => void }) {
  const [scene, setScene] = useState<CameraScene>(() => defaultScene(signature));
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [pictures, setPictures] = useState<Record<string, Picture>>({});
  const [musicName, setMusicName] = useState<{ id: string; name: string } | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("off");
  const [cameraOn, setCameraOn] = useState(true);
  const [micMuted, setMicMuted] = useState(false);
  const [problem, setProblem] = useState("");
  const [notice, setNotice] = useState("");
  const [count, setCount] = useState(0);
  const [clock, setClock] = useState(0);
  const [level, setLevel] = useState(0);
  const [clipping, setClipping] = useState(false);
  const [focus, setFocus] = useState(false);
  const [progress, setProgress] = useState(0);
  const [takes, setTakes] = useState<TakeMeta[]>([]);
  const [current, setCurrent] = useState<{ take: TakeMeta; url: string; file: File } | null>(null);
  const [devices, setDevices] = useState<{ cameras: MediaDeviceInfo[]; mics: MediaDeviceInfo[] }>({ cameras: [], mics: [] });
  const [space, setSpace] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);

  const canvas = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const mix = useRef<SoundMix | null>(null);
  const musicBlob = useRef<Blob | null>(null);
  const session = useRef<TakeSession | null>(null);
  const wake = useRef<(() => void) | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const finishing = useRef<AbortController | null>(null);
  const countdownTimer = useRef<number | undefined>(undefined);
  // Latest values for the drawing loop without re-creating it.
  const live = useRef({ scene, pictures, slideIndex, cameraOn });
  live.current = { scene, pictures, slideIndex, cameraOn };

  const slide: Slide | undefined = scene.slides[clamp(slideIndex, 0, scene.slides.length - 1)];
  const recording = phase === "recording" || phase === "paused";
  const busy = recording || phase === "countdown" || phase === "finishing";
  const layoutInfo = layouts.find(l => l.id === scene.layout)!;
  // Tell the Studio a take is live, so switching screens doesn't cut it off.
  const capture = useRef(onCapture); capture.current = onCapture;
  useEffect(() => { capture.current?.(busy); }, [busy]);
  useEffect(() => () => capture.current?.(false), []);
  const update = (patch: Partial<CameraScene>) => setScene(s => ({ ...s, ...patch }));
  const set = (patch: Partial<Settings>) => setSettings(s => ({ ...s, ...patch }));

  // ---------------------------------------------------------------- restore the saved project
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const saved = await loadProject();
        if (saved && !cancelled) {
          const restored = { ...defaultScene(signature), ...(saved.scene as Partial<CameraScene>) };
          if (!restored.slides?.length) restored.slides = defaultScene(signature).slides;
          setScene(restored);
          if (saved.settings) setSettings(s => ({ ...s, ...(saved.settings as Partial<Settings>) }));
          const loadedPictures: Record<string, Picture> = {};
          for (const id of new Set(restored.slides.map(s => s.image).filter((v): v is string => !!v))) {
            const blob = await loadMedia(id).catch(() => undefined);
            if (blob) loadedPictures[id] = await loadPicture(id, blob, "Picture").catch(() => undefined as unknown as Picture);
          }
          if (!cancelled) setPictures(Object.fromEntries(Object.entries(loadedPictures).filter(([, v]) => v)));
          if (saved.music) {
            const blob = await loadMedia(saved.music.id).catch(() => undefined);
            if (blob && !cancelled) { musicBlob.current = blob; setMusicName(saved.music); }
          }
        }
        if (!cancelled) setTakes(await listTakes());
      } catch (error) {
        if (!cancelled) setNotice(error instanceof Error ? "Saved work could not be opened on this device: " + error.message : "Saved work could not be opened on this device.");
      } finally {
        if (!cancelled) setLoaded(true);
      }
      setSpace(await freeSpace());
    })();
    return () => { cancelled = true; };
  }, [signature]);

  // ---------------------------------------------------------------- autosave (settings, slides, layout)
  useEffect(() => {
    if (!loaded) return;
    const timer = window.setTimeout(() => {
      saveProject({ scene, settings: settings as unknown as Record<string, unknown>, music: musicName, updatedAt: new Date().toISOString() })
        .catch(() => setNotice("Your latest changes could not be saved on this device. It may be full."));
    }, 500);
    return () => window.clearTimeout(timer);
  }, [scene, settings, musicName, loaded]);

  // ---------------------------------------------------------------- drawing loop: the canvas is the video
  useEffect(() => {
    let frame = 0;
    const loop = () => {
      const c = canvas.current;
      if (c) {
        const { scene: s, pictures: p, slideIndex: i, cameraOn: on } = live.current;
        const size = frameSize(s.shape, s.quality);
        if (c.width !== size.width || c.height !== size.height) { c.width = size.width; c.height = size.height; }
        const ctx = c.getContext("2d");
        const current = s.slides[clamp(i, 0, s.slides.length - 1)];
        const pic = current?.image ? p[current.image] : undefined;
        const v = video.current;
        const cam = on && v && v.readyState >= 2 && v.videoWidth ? { source: v, width: v.videoWidth, height: v.videoHeight } : null;
        if (ctx) drawCameraFrame(ctx, s, current, { image: pic ? { source: pic.source, width: pic.width, height: pic.height } : null, camera: cam }, on);
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);

  // Meter + timer, ten times a second.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (mix.current) { setLevel(mix.current.meter()); setClipping(mix.current.peak > 0.98); }
      if (session.current) setClock(session.current.seconds());
    }, 100);
    return () => window.clearInterval(timer);
  }, []);

  // ---------------------------------------------------------------- camera + microphone
  const refreshDevices = useCallback(async () => {
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      setDevices({ cameras: all.filter(d => d.kind === "videoinput" && d.deviceId), mics: all.filter(d => d.kind === "audioinput" && d.deviceId && d.deviceId !== "default") });
    } catch { /* keep the list */ }
  }, []);

  const openDevices = useCallback(async (next: Settings, withCamera: boolean) => {
    const constraints: MediaStreamConstraints = {
      video: withCamera ? {
        ...(next.cameraId ? { deviceId: { exact: next.cameraId } } : { facingMode: { ideal: next.facing } }),
        width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 },
      } : false,
      audio: {
        ...(next.micId ? { deviceId: { exact: next.micId } } : {}),
        echoCancellation: next.cleanVoice, noiseSuppression: next.cleanVoice, autoGainControl: next.cleanVoice,
      },
    };
    const fresh = await navigator.mediaDevices.getUserMedia(constraints);
    const old = stream.current;
    stream.current = fresh;
    if (!video.current) { const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.setAttribute("playsinline", ""); video.current = v; }
    video.current.srcObject = fresh;
    await video.current.play().catch(() => {});
    mix.current?.setMicrophone(fresh);
    old?.getTracks().forEach(t => t.stop());
    void refreshDevices();
  }, [refreshDevices]);

  async function turnOn() {
    setProblem(""); setPhase("starting");
    try {
      if (!mix.current) {
        const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        mix.current = new SoundMix(new Context());
      }
      await mix.current.context.resume().catch(() => {});
      mix.current.setVoice(settings.voice, micMuted);
      mix.current.setMusicLevel(settings.music);
      mix.current.setMonitor(settings.hearMusic);
      mix.current.duck = settings.duck;
      if (musicBlob.current && !mix.current.hasMusic) {
        mix.current.setMusic(await mix.current.context.decodeAudioData(await musicBlob.current.arrayBuffer()).catch(() => { setNotice("That music file couldn't be read. Try an MP3, M4A or WAV."); return null; }));
      }
      await openDevices(settings, cameraOn && layoutInfo.camera);
      wake.current?.(); wake.current = await keepScreenAwake();
      void keepStorage();
      setPhase("ready");
    } catch (error) {
      setProblem(cameraProblem(error));
      setPhase("off");
    }
  }

  function turnOff() {
    if (recording) return;
    stream.current?.getTracks().forEach(t => t.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    mix.current?.setMicrophone(null);
    wake.current?.(); wake.current = null;
    setPhase("off");
  }

  async function reopen(next: Settings, withCamera = cameraOn && layoutInfo.camera) {
    setSettings(next);
    if (phase === "off" || phase === "starting") return;
    try { await openDevices(next, withCamera); setProblem(""); } catch (error) { setProblem(cameraProblem(error)); }
  }

  async function toggleCamera() {
    const next = !cameraOn;
    setCameraOn(next);
    if (phase !== "off" && phase !== "starting") {
      try { await openDevices(settings, next && layoutInfo.camera); } catch (error) { setProblem(cameraProblem(error)); }
    }
  }

  function toggleMic() {
    const next = !micMuted;
    setMicMuted(next);
    mix.current?.setVoice(settings.voice, next);
  }

  // Stop everything when leaving the screen.
  useEffect(() => () => {
    window.clearInterval(countdownTimer.current);
    void session.current?.stop().catch(() => {});
    stream.current?.getTracks().forEach(t => t.stop());
    void mix.current?.close();
    wake.current?.();
    finishing.current?.abort();
  }, []);

  // A phone that switches apps or locks hides the page; recording can't continue then, so pause it safely.
  useEffect(() => {
    const onVisibility = async () => {
      if (document.visibilityState === "hidden" && session.current?.state() === "recording") {
        session.current.pause();
        await mix.current?.context.suspend().catch(() => {});
        setPhase("paused");
        setNotice("Recording paused because the app went to the background. Press Resume to continue.");
      }
      // The browser drops the screen-awake lock when the page hides; take it again on return.
      if (document.visibilityState === "visible" && stream.current) { wake.current?.(); wake.current = await keepScreenAwake(); }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // ---------------------------------------------------------------- recording
  async function beginRecording() {
    const c = canvas.current, m = mix.current;
    if (!c || !m) return;
    if (typeof c.captureStream !== "function") { setProblem("This browser can't record the screen composition. Use Safari on iPhone/iPad or Chrome/Edge on a computer."); setPhase("ready"); return; }
    try {
      await m.context.resume().catch(() => {});
      const picture = c.captureStream(30);
      const tracks = [...picture.getVideoTracks(), ...(m.track ? [m.track] : [])];
      const size = frameSize(scene.shape, scene.quality);
      session.current = await startTake(new MediaStream(tracks), {
        title: settings.title.trim() || "My video", width: size.width, height: size.height, quality: scene.quality,
        onProblem: message => setNotice(message),
      });
      m.startMusic();
      setClock(0);
      setPhase("recording");
      setNotice("");
      wake.current = wake.current ?? await keepScreenAwake();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "Recording could not start.");
      setPhase("ready");
    }
  }

  function record() {
    if (phase !== "ready") return;
    startCountdown();
  }
  function startCountdown() {
    setCurrent(null); setProblem("");
    if (!settings.countdown) { void beginRecording(); return; }
    setPhase("countdown"); setCount(3);
    let n = 3;
    countdownTimer.current = window.setInterval(() => {
      n -= 1;
      if (n <= 0) { window.clearInterval(countdownTimer.current); setCount(0); void beginRecording(); }
      else setCount(n);
    }, 1000);
  }

  function cancelCountdown() { window.clearInterval(countdownTimer.current); setCount(0); setPhase("ready"); }

  async function pause() {
    session.current?.pause();
    await mix.current?.context.suspend().catch(() => {});
    setPhase("paused");
  }
  async function resume() {
    await mix.current?.context.resume().catch(() => {});
    session.current?.resume();
    setNotice("");
    setPhase("recording");
  }

  async function stop() {
    const s = session.current;
    if (!s) return;
    session.current = null;
    setPhase("finishing"); setProgress(0);
    await mix.current?.context.resume().catch(() => {});
    mix.current?.stopMusic();
    try {
      const raw = await s.stop();
      await finish(raw);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "The recording could not be saved.");
    } finally {
      setPhase(stream.current ? "ready" : "off");
      setTakes(await listTakes().catch(() => []));
      setSpace(await freeSpace());
    }
  }

  async function restart() {
    const s = session.current;
    session.current = null;
    mix.current?.stopMusic();
    await mix.current?.context.resume().catch(() => {});
    await s?.discard();
    setPhase("ready");
    setClock(0);
    setTakes(await listTakes().catch(() => []));
    startCountdown();
  }

  async function finish(raw: TakeMeta) {
    finishing.current = new AbortController();
    const done = await finishTake(raw, setProgress, finishing.current.signal);
    await show(done);
    if (done.note) setNotice(done.note);
  }

  async function show(take: TakeMeta) {
    const blob = await readTakeFile(take);
    if (current) URL.revokeObjectURL(current.url);
    const file = new File([blob], safeFileName(take.title, take.extension), { type: take.type });
    setCurrent({ take, url: URL.createObjectURL(file), file });
  }

  async function share(file: File) {
    try {
      if (!navigator.canShare?.({ files: [file] })) throw new Error("no-share");
      await navigator.share({ files: [file] });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      download(file);
      setNotice(`This device's share menu didn't take the video, so it was downloaded as “${file.name}”.`);
    }
  }
  function download(file: File) {
    const url = URL.createObjectURL(file), a = document.createElement("a");
    a.href = url; a.download = file.name; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
  async function removeTake(take: TakeMeta) {
    if (!window.confirm(`Delete “${take.title}” from this device? This can't be undone.`)) return;
    await deleteTake(take).catch(() => {});
    if (current?.take.id === take.id) { URL.revokeObjectURL(current.url); setCurrent(null); }
    setTakes(await listTakes().catch(() => []));
    setSpace(await freeSpace());
  }
  async function rescue(take: TakeMeta) {
    setPhase("finishing"); setProgress(0);
    try { await finish(take); } catch (error) { setProblem(error instanceof Error ? error.message : "That recording could not be recovered."); }
    finally { setPhase(stream.current ? "ready" : "off"); setTakes(await listTakes().catch(() => [])); }
  }

  // ---------------------------------------------------------------- pictures, words, music
  async function addPictures(files: FileList | null) {
    if (!files?.length) return;
    const added: Picture[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) continue;
      const id = "pic-" + uid();
      try {
        added.push(await loadPicture(id, file, file.name));
        await saveMedia(id, file);
      } catch { setNotice(`“${file.name}” couldn't be opened. Try a JPEG or PNG.`); }
    }
    if (!added.length) return;
    setPictures(p => ({ ...p, ...Object.fromEntries(added.map(a => [a.id, a])) }));
    setScene(s => {
      const slides = [...s.slides];
      let rest = added;
      const first = slides[0];
      if (slides.length === 1 && first && !first.image) { slides[0] = { ...first, image: added[0].id }; rest = added.slice(1); }
      return { ...s, slides: [...slides, ...rest.map(a => ({ id: "slide-" + uid(), image: a.id, text: "" }))] };
    });
    if (scene.slides.length === 1 && !scene.slides[0].image) setSlideIndex(0); else setSlideIndex(scene.slides.length);
  }

  function editSlide(patch: Partial<Slide>) {
    setScene(s => ({ ...s, slides: s.slides.map((item, i) => i === slideIndex ? { ...item, ...patch } : item) }));
  }
  function addWordsSlide() {
    setScene(s => ({ ...s, slides: [...s.slides, { id: "slide-" + uid(), text: "" }] }));
    setSlideIndex(scene.slides.length);
  }
  function removeSlide(index: number) {
    const gone = scene.slides[index];
    const slides = scene.slides.filter((_, i) => i !== index);
    update({ slides: slides.length ? slides : defaultScene(signature).slides });
    setSlideIndex(i => clamp(i >= index ? i - 1 : i, 0, Math.max(0, slides.length - 1)));
    if (gone?.image && !slides.some(s => s.image === gone.image)) { void deleteMedia(gone.image); setPictures(p => { const next = { ...p }; delete next[gone.image!]; return next; }); }
  }
  function moveSlide(index: number, by: -1 | 1) {
    const to = index + by;
    if (to < 0 || to >= scene.slides.length) return;
    const slides = [...scene.slides];
    [slides[index], slides[to]] = [slides[to], slides[index]];
    update({ slides });
    setSlideIndex(to);
  }

  async function chooseMusic(file: File | undefined) {
    if (!file) return;
    const id = "music-" + uid();
    try {
      await saveMedia(id, file);
      if (musicName) void deleteMedia(musicName.id);
      musicBlob.current = file;
      setMusicName({ id, name: file.name });
      if (mix.current) {
        const buffer = await mix.current.context.decodeAudioData(await file.arrayBuffer());
        mix.current.setMusic(buffer);
      }
    } catch { setNotice(`“${file.name}” couldn't be read. Try an MP3, M4A or WAV file.`); }
  }
  function removeMusic() {
    if (musicName) void deleteMedia(musicName.id);
    musicBlob.current = null; setMusicName(null); mix.current?.setMusic(null);
  }

  // ---------------------------------------------------------------- moving the small window
  function toFrame(event: ReactPointerEvent<HTMLCanvasElement>) {
    const c = event.currentTarget, r = c.getBoundingClientRect();
    return { x: (event.clientX - r.left) * (c.width / r.width), y: (event.clientY - r.top) * (c.height / r.height) };
  }
  function pointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    const c = event.currentTarget, p = toFrame(event);
    // Same rule as the drawing: no live camera picture means no small window to grab.
    const boxes = layoutBoxes(scene.layout, scene.window, scene.windowShape, c.width, c.height, cameraOn && !!video.current?.videoWidth);
    const small = boxes.small === "camera" ? boxes.camera : boxes.small === "image" ? boxes.image : null;
    if (small && hitsWindow(p.x, p.y, small)) { drag.current = p; c.setPointerCapture(event.pointerId); event.preventDefault(); }
  }
  function pointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (!drag.current) return;
    const c = event.currentTarget, p = toFrame(event);
    const win = dragWindow(scene.window, p.x - drag.current.x, p.y - drag.current.y, scene.windowShape, c.width, c.height);
    drag.current = p;
    update({ window: win });
  }
  function pointerUp() { drag.current = null; }

  const hasSmallWindow = scene.layout === "image-cam" || scene.layout === "cam-image";
  const minutesLeft = space !== null ? Math.floor(space / bytesPerMinute(scene.quality)) : null;
  const unfinished = takes.filter(t => t.status === "recording" && t.id !== session.current?.meta.id);
  const ready = takes.filter(t => t.status === "ready");
  const on = phase !== "off" && phase !== "starting";

  return <section className={`camera-studio${focus ? " camera-focus" : ""}`} data-testid="camera-studio">
    <header className="screen-intro camera-intro">
      <p className="eyebrow"><Camera size={14}/> CAMERA</p>
      <h1>Record yourself with your pictures and words.</h1>
      <p className="muted hologram-guide">Choose a picture, turn on your camera, and talk. Your picture, your camera, your voice, your words and your music become one video, ready to save to Photos or share.</p>
    </header>

    {unfinished.map(take => <div className="camera-notice panel" key={take.id} role="alert" data-testid={`unfinished-${take.id}`}>
      <p><strong>An unfinished recording was found</strong> · “{take.title}”, {new Date(take.at).toLocaleString()} · {megabytes(take.bytes)}. It was cut off (the app closed or the phone locked). The part recorded is safe.</p>
      <div className="actions">
        <button type="button" className="primary small" disabled={busy} onClick={() => rescue(take)}>Save what was recorded</button>
        <button type="button" className="secondary small" disabled={busy} onClick={() => removeTake(take)}><Trash2 size={14}/> Delete it</button>
      </div>
    </div>)}

    <div className="camera-layout">
      <div className="camera-stage-wrap">
        <div className={`camera-stage camera-stage-${scene.shape}`}>
          <canvas ref={canvas} className="camera-canvas" data-testid="camera-canvas" aria-label="Live video preview: this is exactly what is recorded"
            onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp}
            style={{ cursor: hasSmallWindow ? "grab" : "default", touchAction: hasSmallWindow ? "none" : "auto" }}/>
          {phase === "countdown" && <div className="camera-countdown" aria-live="assertive" data-testid="camera-countdown">{count}</div>}
          {recording && <div className={`camera-rec-badge${phase === "paused" ? " paused" : ""}`} data-testid="camera-timer"><Circle size={10} fill="currentColor"/> {phase === "paused" ? "PAUSED" : "REC"} {formatClock(clock)}</div>}
          {phase === "finishing" && <div className="camera-finishing" role="status"><p>Finishing your video…</p><progress max={1} value={progress}/><small>Keep this screen open.</small></div>}
        </div>

        <div className="camera-bar" role="toolbar" aria-label="Recording controls">
          {!on ? <button type="button" className="primary camera-big" data-testid="button-camera-on" disabled={phase === "starting"} onClick={turnOn}>
            <Camera size={18}/> {phase === "starting" ? "Starting…" : "Turn on camera & microphone"}</button> : <>
            {phase === "ready" && <button type="button" className="camera-record" data-testid="button-record" onClick={record} aria-label="Start recording"><Circle size={22} fill="currentColor"/> Record</button>}
            {phase === "countdown" && <button type="button" className="secondary" onClick={cancelCountdown}>Cancel</button>}
            {phase === "recording" && <button type="button" className="secondary" data-testid="button-pause" onClick={pause}><Pause size={16}/> Pause</button>}
            {phase === "paused" && <button type="button" className="secondary" data-testid="button-resume" onClick={resume}><Play size={16}/> Resume</button>}
            {recording && <button type="button" className="camera-stop" data-testid="button-stop" onClick={stop}><Square size={16} fill="currentColor"/> Stop & save</button>}
            {recording && <button type="button" className="secondary" data-testid="button-restart" onClick={() => { if (window.confirm("Throw this take away and start again?")) void restart(); }}><RotateCcw size={16}/> Restart</button>}
            {scene.slides.length > 1 && <span className="camera-slide-nav">
              <button type="button" className="secondary small" aria-label="Previous picture" disabled={slideIndex <= 0} onClick={() => setSlideIndex(i => Math.max(0, i - 1))}><ChevronLeft size={16}/></button>
              <small>{slideIndex + 1} / {scene.slides.length}</small>
              <button type="button" className="secondary small" aria-label="Next picture" data-testid="button-next-slide" disabled={slideIndex >= scene.slides.length - 1} onClick={() => setSlideIndex(i => Math.min(scene.slides.length - 1, i + 1))}><ChevronRight size={16}/></button>
            </span>}
            <button type="button" className="secondary small" aria-pressed={!cameraOn} onClick={toggleCamera} title={cameraOn ? "Turn camera off" : "Turn camera on"}>{cameraOn ? <Camera size={16}/> : <CameraOff size={16}/>} {cameraOn ? "Camera on" : "Camera off"}</button>
            <button type="button" className="secondary small" aria-pressed={micMuted} data-testid="button-mute" onClick={toggleMic}>{micMuted ? <MicOff size={16}/> : <Mic size={16}/>} {micMuted ? "Muted" : "Mic on"}</button>
            <button type="button" className="secondary small" onClick={() => reopen({ ...settings, facing: settings.facing === "user" ? "environment" : "user", cameraId: "" }).then(() => update({ mirror: settings.facing !== "user" }))} title="Switch between front and back camera"><SwitchCamera size={16}/> Flip</button>
            {!recording && phase !== "finishing" && <button type="button" className="text-button" onClick={turnOff}>Turn off</button>}
          </>}
          <button type="button" className="secondary small camera-focus-toggle" onClick={() => setFocus(f => !f)} aria-pressed={focus}>{focus ? <Minimize2 size={16}/> : <Maximize2 size={16}/>} {focus ? "Exit full screen" : "Full screen"}</button>
        </div>
        {on && <div className="camera-meter" aria-label="Microphone level">
          <span className="camera-meter-bar"><i style={{ width: `${Math.round(level * 100)}%` }} className={clipping ? "clip" : ""}/></span>
          <small className={clipping ? "camera-clip-warning" : "muted"}>{micMuted ? "Microphone muted" : clipping ? "Too loud: move back from the mic or lower the input" : "Voice level"}</small>
        </div>}
        {hasSmallWindow && <p className="muted camera-tip">Tip: drag the small window on the preview to move it.</p>}
        {problem && <p className="notice" role="alert" data-testid="camera-problem">{problem}</p>}
        {notice && <p className="muted" role="status" data-testid="camera-notice">{notice}</p>}
        <p className="muted camera-privacy">The camera and microphone only turn on when you press the button, and turn off when you leave this screen. Recordings stay on this device until you share them.</p>
      </div>

      <div className="camera-controls">
        {current && <section className="panel form-panel camera-result" data-testid="camera-result">
          <h2>Your video is ready</h2>
          <video src={current.url} controls playsInline preload="metadata" aria-label="Your recorded video"/>
          <p className="muted">{current.take.extension.toUpperCase()} · {formatClock(current.take.seconds)} · {megabytes(current.take.bytes)} · {current.take.width}×{current.take.height}</p>
          <div className="actions">
            <button type="button" className="primary" data-testid="button-share-take" onClick={() => share(current.file)}><Share2 size={16}/> Save to Photos / Share</button>
            <button type="button" className="secondary" data-testid="button-download-take" onClick={() => download(current.file)}><Download size={16}/> Download</button>
          </div>
          <p className="muted camera-small">On iPhone or iPad, press <strong>Save to Photos / Share</strong>, then <strong>Save Video</strong>. The same menu has AirDrop, Messages, WhatsApp and Mail.</p>
        </section>}

        <section className="panel form-panel">
          <h2>1 · Pictures and words</h2>
          <div className="camera-slides" role="list">
            {scene.slides.map((item, index) => <button type="button" role="listitem" key={item.id} className={`camera-slide${index === slideIndex ? " active" : ""}`} onClick={() => setSlideIndex(index)} aria-label={`Picture ${index + 1}`}>
              {item.image && pictures[item.image] ? <img src={pictures[item.image].thumb} alt=""/> : <span><Type size={16}/></span>}
              <small>{index + 1}</small>
            </button>)}
          </div>
          <div className="actions">
            <label className="secondary small camera-file"><ImagePlus size={15}/> Add pictures<input type="file" accept="image/*" multiple data-testid="input-pictures" onChange={event => { void addPictures(event.target.files); event.target.value = ""; }}/></label>
            <button type="button" className="secondary small" onClick={addWordsSlide}><Plus size={15}/> Words only</button>
          </div>
          {slide && <>
            <label className="field">Words on screen (optional · any language, Arabic included)
              <textarea rows={3} value={slide.text} maxLength={400} data-testid="input-slide-text" placeholder="Leave empty if your picture already has its words" dir="auto" onChange={event => editSlide({ text: event.target.value })}/></label>
            <div className="actions">
              <button type="button" className="secondary small" disabled={slideIndex === 0} onClick={() => moveSlide(slideIndex, -1)}>Move earlier</button>
              <button type="button" className="secondary small" disabled={slideIndex >= scene.slides.length - 1} onClick={() => moveSlide(slideIndex, 1)}>Move later</button>
              <button type="button" className="secondary small" onClick={() => removeSlide(slideIndex)} disabled={busy && scene.slides.length <= 1}><Trash2 size={14}/> Remove</button>
            </div>
            <div className="field-grid">
              <label className="field">Words position<select value={scene.textPlace} onChange={e => update({ textPlace: e.target.value as TextPlace })}>
                <option value="top">Top</option><option value="middle">Middle</option><option value="bottom">Bottom</option></select></label>
              <label className="field">Words size<input type="range" min={0.6} max={1.8} step={0.1} value={scene.textSize} onChange={e => update({ textSize: Number(e.target.value) })}/></label>
            </div>
          </>}
          <div className="field-grid">
            <label className="field">Background (when there&apos;s no picture)<select value={scene.backdrop} onChange={e => update({ backdrop: e.target.value as Backdrop })}>
              {Object.entries(backdrops).map(([id, b]) => <option key={id} value={id}>{b.label}</option>)}</select></label>
            <label className="field">Signature line<input value={scene.signature} maxLength={60} dir="auto" placeholder="e.g. your name" onChange={e => update({ signature: e.target.value })}/></label>
          </div>
        </section>

        <section className="panel form-panel">
          <h2>2 · Layout</h2>
          <div className="camera-choices" role="radiogroup" aria-label="Layout">
            {layouts.map(l => <button type="button" role="radio" key={l.id} aria-checked={scene.layout === l.id} data-testid={`layout-${l.id}`} className={scene.layout === l.id ? "active" : ""}
              onClick={() => { update({ layout: l.id as Layout }); if (on && l.camera !== layoutInfo.camera) void openDevices(settings, cameraOn && l.camera).catch(e => setProblem(cameraProblem(e))); }}>{l.label}</button>)}
          </div>
          {hasSmallWindow && <>
            <div className="camera-choices" role="radiogroup" aria-label="Window shape">
              {([["rect", "Rectangle"], ["rounded", "Rounded"], ["circle", "Circle"]] as [WindowShape, string][]).map(([id, label]) =>
                <button type="button" role="radio" key={id} aria-checked={scene.windowShape === id} className={scene.windowShape === id ? "active" : ""} onClick={() => update({ windowShape: id })}>{label}</button>)}
            </div>
            <label className="field">Small window size<input type="range" min={0.18} max={0.65} step={0.01} value={scene.window.size} onChange={e => update({ window: { ...scene.window, size: Number(e.target.value) } })}/></label>
            <div className="camera-toggles">
              <label><input type="checkbox" checked={scene.border} onChange={e => update({ border: e.target.checked })}/> Gold border</label>
              <label><input type="checkbox" checked={scene.shadow} onChange={e => update({ shadow: e.target.checked })}/> Shadow</label>
            </div>
          </>}
          <div className="camera-toggles">
            <label><input type="checkbox" checked={scene.mirror} onChange={e => update({ mirror: e.target.checked })}/> Mirror camera</label>
          </div>
          <div className="field-grid">
            <label className="field">Video shape<select value={scene.shape} disabled={busy} data-testid="select-shape" onChange={e => update({ shape: e.target.value as FrameShape })}>
              {Object.entries(frameShapes).map(([id, f]) => <option key={id} value={id}>{f.label}</option>)}</select></label>
            <label className="field">Quality<select value={scene.quality} disabled={busy} onChange={e => update({ quality: Number(e.target.value) as 720 | 1080 })}>
              <option value={1080}>1080p · best</option><option value={720}>720p · smaller file</option></select></label>
          </div>
        </section>

        <section className="panel form-panel">
          <h2>3 · Sound</h2>
          <div className="actions">
            <label className="secondary small camera-file"><Music size={15}/> {musicName ? "Change music" : "Add background music"}<input type="file" accept="audio/*" disabled={recording} data-testid="input-music" onChange={event => { void chooseMusic(event.target.files?.[0]); event.target.value = ""; }}/></label>
            {musicName && <><small className="muted camera-music-name">{musicName.name}</small><button type="button" className="text-button" disabled={recording} onClick={removeMusic}>Remove</button></>}
          </div>
          <div className="field-grid">
            <label className="field">Voice volume<input type="range" min={0} max={2} step={0.05} value={settings.voice} onChange={e => { const v = Number(e.target.value); set({ voice: v }); mix.current?.setVoice(v, micMuted); }}/></label>
            <label className="field">Music volume<input type="range" min={0} max={1} step={0.02} value={settings.music} disabled={!musicName} onChange={e => { const v = Number(e.target.value); set({ music: v }); mix.current?.setMusicLevel(v); }}/></label>
          </div>
          <div className="camera-toggles">
            <label><input type="checkbox" checked={settings.duck} disabled={!musicName} onChange={e => { set({ duck: e.target.checked }); if (mix.current) mix.current.duck = e.target.checked; }}/> Lower the music while I speak</label>
            <label><input type="checkbox" checked={settings.hearMusic} disabled={!musicName} onChange={e => { set({ hearMusic: e.target.checked }); mix.current?.setMonitor(e.target.checked); }}/> Hear the music while recording (use headphones for the cleanest voice)</label>
            <label><input type="checkbox" checked={settings.cleanVoice} disabled={recording} onChange={e => void reopen({ ...settings, cleanVoice: e.target.checked })}/> Voice clean-up (reduces echo and background noise; turn off for a studio mic)</label>
          </div>
        </section>

        <section className="panel form-panel">
          <h2>4 · Devices and recording</h2>
          <label className="field">Video name (used for the file)<input value={settings.title} maxLength={80} dir="auto" data-testid="input-title" onChange={e => set({ title: e.target.value })}/></label>
          {on && devices.cameras.length > 1 && <label className="field">Camera<select value={settings.cameraId} onChange={e => void reopen({ ...settings, cameraId: e.target.value })}>
            <option value="">{settings.facing === "user" ? "Front camera" : "Back camera"} (automatic)</option>
            {devices.cameras.map((d, i) => <option key={d.deviceId} value={d.deviceId}>{d.label || "Camera " + (i + 1)}</option>)}</select></label>}
          {on && <label className="field">Microphone (a plugged-in mic or audio interface shows here once connected)<select value={settings.micId} disabled={recording} onChange={e => void reopen({ ...settings, micId: e.target.value })}>
            <option value="">Automatic</option>
            {devices.mics.map((d, i) => <option key={d.deviceId} value={d.deviceId}>{d.label || "Microphone " + (i + 1)}</option>)}</select></label>}
          <div className="camera-toggles">
            <label><input type="checkbox" checked={settings.countdown} onChange={e => set({ countdown: e.target.checked })}/> 3-2-1 countdown before recording</label>
          </div>
          {minutesLeft !== null && <p className="muted camera-small">Room on this device for about {minutesLeft > 600 ? "10+ hours" : `${minutesLeft} minutes`} of {scene.quality}p video.</p>}
        </section>

        <section className="panel form-panel" data-testid="camera-takes">
          <h2>Recordings on this device</h2>
          {!ready.length ? <p className="muted">Your recordings appear here. They are kept in this browser on this device; save the ones you love to Photos so they are safe for good.</p> :
            <ul className="camera-take-list">{ready.map(take => <li key={take.id} data-testid={`take-${take.id}`}>
              <div><strong>{take.title}</strong><small className="muted">{new Date(take.at).toLocaleString()} · {formatClock(take.seconds)} · {take.extension.toUpperCase()} · {megabytes(take.bytes)}</small>{take.note && <small className="muted">{take.note}</small>}</div>
              <div className="actions">
                <button type="button" className="secondary small" onClick={() => show(take).catch(() => setProblem("That recording could not be opened."))}><Play size={14}/> Open</button>
                <button type="button" className="secondary small" aria-label={`Delete ${take.title}`} disabled={busy} onClick={() => removeTake(take)}><Trash2 size={14}/></button>
              </div>
            </li>)}</ul>}
          <p className="muted camera-small">Browsers may clear stored recordings when a device is very low on space, or if you clear website data. Adding Versual Studio to your Home Screen helps keep them.</p>
        </section>
      </div>
    </div>
  </section>;
}
