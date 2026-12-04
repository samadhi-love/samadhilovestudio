// Automatic search by meaning (Samadhi, Dec 3 2026): whatever is added to the site, a new teaching,
// a published post or knowledge Samadhi approved, is given its meaning fingerprint by itself, so the
// guide can find it by meaning without anyone pressing "Build search by meaning".
//   When: a minute after the site starts (so every publish is covered), whenever the library changes
//   while the site runs, and a check every 15 minutes as a safety net.
//   Cost: only new or changed passages are read (a few cents at most), counted under "library", and
//   it never runs when the monthly AI limit is reached. AUTO_MEANING=off in Secrets turns it off.
import { getStore } from "../store.js";
import { keys } from "./providers.js";
import { canSpend } from "./usage.js";
import { meaningStatus, buildMeaning } from "./meaning.js";
import { currentLibrary, onLibraryChange } from "./vault.js";

const STATUS = "ai/library/autosync.json";
const MAX_AUTO = 3000; // a larger rebuild (for example a new model) is left for the button, so costs stay visible
let running = null;
let timer = null;

export const autoMeaningOn = () => String(process.env.AUTO_MEANING || "on").toLowerCase() !== "off";

export async function readAutoStatus(store) {
  const b = store && await store.getBytes(STATUS);
  try { return b ? JSON.parse(b.toString("utf8")) : null; } catch { return null; }
}

async function writeStatus(store, s) {
  try { await store.putBytes(STATUS, Buffer.from(JSON.stringify({ ...s, at: new Date().toISOString() }))); } catch {}
}

// One check: brings search by meaning up to date if anything is new or changed. Never throws.
export function syncMeaning({ reason = "check" } = {}) {
  if (running) return running; // one at a time
  running = (async () => {
    if (!autoMeaningOn() || !keys.voyage()) return { skipped: "off" };
    const store = await getStore();
    if (!store) return { skipped: "no storage" };
    try {
      const { library } = currentLibrary();
      const s = await meaningStatus(store, library);
      if (s.ready === s.total) return { skipped: "up to date" };
      const missing = s.total - s.ready;
      if (missing > MAX_AUTO) {
        await writeStatus(store, { ok: false, reason, note: `${missing} passages need fingerprints: too many for an automatic update, press Build search by meaning.` });
        return { skipped: "too many" };
      }
      const room = await canSpend(store, "library");
      if (!room.ok) { await writeStatus(store, { ok: false, reason, note: room.reason }); return { skipped: "limit" }; }
      const r = await buildMeaning(store, library);
      await writeStatus(store, { ok: true, reason, made: r.made, usd: r.usd });
      if (r.made) console.log(`Search by meaning updated automatically: ${r.made} new or changed passages (${reason}).`);
      return r;
    } catch (err) {
      console.error("Automatic search-by-meaning update failed:", err.message);
      await writeStatus(store, { ok: false, reason, note: err.message });
      return { error: err.message };
    }
  })().finally(() => { running = null; });
  return running;
}

// Started once by the running site (not by the tests).
export function startAutoMeaning() {
  if (timer || !autoMeaningOn()) return;
  let soon = null;
  onLibraryChange(() => { clearTimeout(soon); soon = setTimeout(() => syncMeaning({ reason: "library changed" }), 5000); soon.unref?.(); });
  setTimeout(() => syncMeaning({ reason: "site started" }), 60_000).unref?.();
  timer = setInterval(() => syncMeaning({ reason: "regular check" }), 15 * 60_000);
  timer.unref?.();
}
