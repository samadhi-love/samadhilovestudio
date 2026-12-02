"use client";
import { useEffect } from "react";

/** A player that may keep sounding while another starts (for example a backing track during recording). */
export const allowOverlapAttribute = "data-allow-overlap";

function audible(media: HTMLMediaElement) {
  return !media.muted && !media.hasAttribute(allowOverlapAttribute);
}

/**
 * When one player starts, pause every other audible player on the page, so two songs never
 * play over each other. Muted background videos and players marked data-allow-overlap are left alone.
 */
export function pauseOtherPlayers(started: EventTarget | null, root: ParentNode = document) {
  if (!(started instanceof HTMLMediaElement) || !audible(started)) return 0;
  let paused = 0;
  root.querySelectorAll("audio,video").forEach(other => {
    if (other === started || !(other instanceof HTMLMediaElement) || other.paused || !audible(other)) return;
    other.pause();
    paused++;
  });
  return paused;
}

/** Mounted once in the layout: one song at a time across the whole Studio. */
export function ExclusivePlayback() {
  useEffect(() => {
    // "play" does not bubble, so listen while it travels down (capture).
    const onPlay = (event: Event) => { pauseOtherPlayers(event.target); };
    document.addEventListener("play", onPlay, true);
    return () => document.removeEventListener("play", onPlay, true);
  }, []);
  return null;
}
