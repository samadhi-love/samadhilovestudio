// The daily research job, run by Replit's scheduled deployment (Spiritual AI, Stage 5):
//   node samadhilovestudio/scripts/research-job.mjs
// It runs whatever is due (daily gaps, the weekly topic, the monthly audit), waits for each research task
// to finish, writes the run to the history, and exits. Safe to run more often: each day's work runs only once.
// Nothing here publishes anything: every proposal waits for Samadhi in the Approval Center.
import { getStore } from "../lib/store.js";
import { runDue } from "../lib/ai/schedule.js";
import { loadApproved } from "../lib/ai/research.js";

const started = Date.now();
try {
  if (!process.env.STORE_DIR) {
    const { initializeWebsiteMetadata } = await import("../lib/metadata-startup.js");
    await initializeWebsiteMetadata();
  }
  const store = await getStore();
  if (!store) throw new Error("App Storage is not available");
  await loadApproved(store); // so the research team knows what Samadhi already approved
  const run = await runDue(store, { reason: "scheduled job" });
  console.log(`Research job: ${run.did.join(", ") || "nothing due"}; ${run.started.length} proposals; ${run.skipped.length} skipped; ${run.errors.length} problems; $${run.usd} (${Math.round((Date.now() - started) / 1000)}s).`);
  for (const s of run.skipped) console.log("  skipped:", s);
  for (const x of run.errors) console.log("  problem:", x);
  process.exitCode = run.errors.length && !run.started.length ? 1 : 0;
} catch (err) {
  console.error("Research job failed:", err.message);
  process.exitCode = 1;
} finally {
  setTimeout(() => process.exit(process.exitCode || 0), 500).unref();
}
