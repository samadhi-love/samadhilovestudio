"use client";
import { useEffect } from "react";
import { useAuth } from "@clerk/react";

/**
 * Right after Google (or email) sign-in, the first page can be rendered by the
 * server a moment before the browser has its sign-in cookie, so the server
 * shows the "Sign in" screen to someone who is in fact signed in (production
 * logs, Dec 14 2026: OAuth callback, then a page load with no session cookie).
 * This is placed only on those signed-out screens: once the browser knows the
 * person is signed in and the cookie is there, reload once so the server sees
 * them. A short guard stops any reload loop; it never grants access by itself,
 * because the server still verifies the session on the reload.
 */
const GUARD_KEY = "studio-session-catch-up";
const GUARD_MS = 20_000;

export function hasSessionCookie(cookie: string): boolean {
  return /(?:^|;\s*)__session=[^;]+/.test(cookie);
}

export function mayCatchUp(now: number, last: string | null): boolean {
  const at = Number(last);
  return !Number.isFinite(at) || at <= 0 || now - at > GUARD_MS;
}

export function SessionCatchUp() {
  const { isLoaded, isSignedIn } = useAuth();
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let stopped = false;
    let tries = 0;
    const attempt = () => {
      if (stopped) return;
      if (!hasSessionCookie(document.cookie)) {
        if (++tries < 40) window.setTimeout(attempt, 150);
        return;
      }
      let last: string | null = null;
      try { last = window.sessionStorage.getItem(GUARD_KEY); } catch { /* storage unavailable */ }
      if (!mayCatchUp(Date.now(), last)) return;
      try { window.sessionStorage.setItem(GUARD_KEY, String(Date.now())); } catch { /* storage unavailable */ }
      window.location.reload();
    };
    attempt();
    return () => { stopped = true; };
  }, [isLoaded, isSignedIn]);
  return null;
}
