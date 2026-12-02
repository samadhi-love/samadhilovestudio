"use client";
import { useEffect, useState } from "react";

/** A small banner while the internet connection is down, so failures make sense. */
export function OfflineNotice() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const update = () => setOffline(typeof navigator !== "undefined" && navigator.onLine === false);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);
  if (!offline) return null;
  return <div className="offline-notice" role="status">You’re offline. Keep this tab open and try again once your connection is back.</div>;
}
