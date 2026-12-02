/** Shown when the server answers with a web page instead of data (for example while the Studio restarts). */
export const restartingMessage = "The Studio is restarting or busy. Try again in a minute.";

/**
 * Read a server reply safely: never shows a raw "Unexpected token '<'" error.
 * Throws a plain-language Error when the request failed or the reply is not data.
 */
export async function readReply<T>(response: Response, fallback: string): Promise<T> {
  let body: unknown = null;
  try { body = JSON.parse(await response.text()); } catch { body = null; }
  const data = body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : null;
  if (!response.ok) {
    const message = typeof data?.error === "string" && data.error.trim() ? data.error : null;
    throw new Error(message ?? (response.status >= 500 || !data ? restartingMessage : fallback));
  }
  if (!data) throw new Error(restartingMessage);
  return data as T;
}

/** Stop waiting after a time limit, and also when the caller cancels. */
export function withTimeLimit(ms: number, signal?: AbortSignal): AbortSignal {
  const limit = AbortSignal.timeout(ms);
  if (!signal) return limit;
  if (typeof AbortSignal.any === "function") return AbortSignal.any([signal, limit]);
  return signal;
}
