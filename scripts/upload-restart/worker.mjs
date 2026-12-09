// Private child of check.mjs, never a public application entrypoint.
import http from "node:http";
import { configureUploadFaultCheck } from "../../lib/song-upload-faults.js";

configureUploadFaultCheck(async (stage, details) => {
  if (stage !== process.env.UPLOAD_FAULT_STAGE) return;
  if (stage === "conversion") {
    // Stop the actual converter, not a mocked conversion function.
    if (!details.child.kill("SIGSTOP")) throw Error("Could not stop fixture converter.");
  }
  process.send({ stage, converterStopped: stage === "conversion" });
  await new Promise(() => {}); // parent SIGKILLs us; no finally handlers run
});
const { handle } = await import("../../server.js");
const server = http.createServer((req, res) => {
  handle(req, res).catch(() => {
    if (!res.headersSent) res.writeHead(500);
    res.end("Restart fixture request failed.");
  });
});
server.listen(0, "127.0.0.1", () => {
  process.send({ origin: `http://127.0.0.1:${server.address().port}`, pid: process.pid });
});
