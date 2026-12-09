// No HTTP controls or environment-selected crashes. Only the opt-in development
// harness can register a checkpoint, before it starts its private worker.
let checkpoint;
export function configureUploadFaultCheck(handler) {
  if (process.env.NODE_ENV !== "development" ||
      process.env.SAMADHI_UPLOAD_RESTART_CHECK !== "1" ||
      process.env.REPLIT_DEPLOYMENT || !process.send) {
    throw new Error("Upload fault checks require an isolated development worker.");
  }
  if (checkpoint || typeof handler !== "function") throw new Error("Invalid upload fault checkpoint.");
  checkpoint = handler;
}
export async function uploadFaultCheckpoint(stage, details) {
  if (checkpoint) await checkpoint(stage, details);
}
