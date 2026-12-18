/** Quietly tells the Studio what a member did with a song (learning loop, 18 Dec 2026). Never blocks or shows errors. */
export type MemberSignal = "favorite" | "download" | "video" | "retake" | "delete";
export function sendLearningSignal(songId: string | undefined | null, signal: MemberSignal) {
  if (!songId || typeof fetch !== "function") return;
  try {
    void fetch("/api/studio/learning", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ songId, signal }) }).catch(() => {});
  } catch { /* learning must never affect the Studio */ }
}
