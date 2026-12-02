"use client";
import { useEffect, useRef } from "react";

export type LockScreenTrack = { title: string; artist: string };
export type LockScreenActions = { play?: () => void; pause?: () => void; next?: () => void; previous?: () => void };

const handled = ["play", "pause", "nexttrack", "previoustrack"] as const;

/**
 * Shows the song name on the phone lock screen and in the notification shade, and makes
 * earbud / lock-screen play, pause, next and previous buttons work. Does nothing where unsupported.
 */
export function useLockScreenControls(track: LockScreenTrack | null, playing: boolean, actions: LockScreenActions) {
  const latest = useRef(actions);
  latest.current = actions;
  const supported = typeof navigator !== "undefined" && "mediaSession" in navigator;
  useEffect(() => {
    if (!supported || !track) return;
    const session = navigator.mediaSession;
    try {
      session.metadata = typeof MediaMetadata === "function"
        ? new MediaMetadata({ title: track.title, artist: track.artist, album: "Versual Studio", artwork: [{ src: "/favicon.svg", sizes: "any", type: "image/svg+xml" }] })
        : null;
    } catch { /* lock-screen details are optional */ }
    const map: Record<(typeof handled)[number], keyof LockScreenActions> = { play: "play", pause: "pause", nexttrack: "next", previoustrack: "previous" };
    for (const name of handled) {
      try { session.setActionHandler(name, latest.current[map[name]] ? () => latest.current[map[name]]?.() : null); } catch { /* not every browser supports every button */ }
    }
    return () => {
      for (const name of handled) { try { session.setActionHandler(name, null); } catch { /* ignore */ } }
      try { session.metadata = null; } catch { /* ignore */ }
    };
  }, [supported, track?.title, track?.artist]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!supported || !track) return;
    try { navigator.mediaSession.playbackState = playing ? "playing" : "paused"; } catch { /* optional */ }
  }, [supported, track?.title, playing]); // eslint-disable-line react-hooks/exhaustive-deps
}
