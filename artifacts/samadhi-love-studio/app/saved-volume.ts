"use client";
import { useCallback, useEffect, useState } from "react";

/** Read a remembered volume (0–1). Safe where the browser blocks storage. */
export function readSavedVolume(key: string, fallback: number): number {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null || raw.trim() === "") return fallback;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 && value <= 1 ? value : fallback;
  } catch { return fallback; }
}

export function saveVolume(key: string, value: number) {
  try { window.localStorage.setItem(key, String(Math.round(value * 100) / 100)); } catch { /* the volume still works for this visit */ }
}

/**
 * Volume that is remembered after a reload. Starts at the default on the server and on first paint,
 * then switches to the remembered value, so the page never mismatches.
 */
export function useSavedVolume(key: string, fallback: number): [number, (value: number) => void] {
  const [volume, setVolume] = useState(fallback);
  useEffect(() => { setVolume(readSavedVolume(key, fallback)); }, [key, fallback]);
  const change = useCallback((value: number) => { setVolume(value); saveVolume(key, value); }, [key]);
  return [volume, change];
}
