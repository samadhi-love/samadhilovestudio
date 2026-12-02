/**
 * After a track fails to load, pick the next track to try. Tracks that already failed in this run
 * are skipped, and null means every track failed — so a broken playlist can never loop forever.
 */
export function nextTrackAfterFailure(queue: readonly string[], failedId: string, failed: ReadonlySet<string>): string | null {
  if (!queue.length) return null;
  const start = Math.max(0, queue.indexOf(failedId));
  for (let offset = 1; offset <= queue.length; offset++) {
    const id = queue[(start + offset) % queue.length];
    if (id !== failedId && !failed.has(id)) return id;
  }
  return null;
}
