"use client";
import { useEffect, useState } from "react";

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

/** "Get the app": installs Versual Studio on the home screen like an app.
 *  Android/desktop Chrome and Edge get the real install prompt; iPhone/iPad get a one-line how-to.
 *  Shows nothing once the app is already installed, or where the browser cannot install it. */
export function InstallApp({ className = "" }: { className?: string }) {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [ios, setIos] = useState(false);
  const [hint, setHint] = useState(false);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const standalone = window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) { setInstalled(true); return; }
    const ua = navigator.userAgent;
    setIos(/iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1));
    // The Studio's single service worker (it also keeps Party Mix playable offline).
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/party-sw.js", { scope: "/" }).catch(() => {});
    const onPrompt = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPrompt); };
    const onInstalled = () => { setInstalled(true); setPrompt(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);
  if (installed || (!prompt && !ios)) return null;
  if (prompt) return <button type="button" className={`install-app ${className}`} data-testid="install-app"
    onClick={async () => { await prompt.prompt(); const choice = await prompt.userChoice; if (choice.outcome === "accepted") setInstalled(true); setPrompt(null); }}>📲 Get the app</button>;
  return <span className={`install-app-wrap ${className}`}>
    <button type="button" className="install-app" data-testid="install-app" aria-expanded={hint} onClick={() => setHint(!hint)}>📲 Get the app</button>
    {hint && <span className="install-app-hint" role="note">Tap <b>Share</b> <span aria-hidden="true">⬆︎</span> at the bottom of Safari, then <b>Add to Home Screen</b>.</span>}
  </span>;
}
