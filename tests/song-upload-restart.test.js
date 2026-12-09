import test from "node:test";
import assert from "node:assert/strict";
import { fork, spawnSync } from "node:child_process";
import { once } from "node:events";

const moduleUrl = new URL("../lib/song-upload-faults.js", import.meta.url).href;
test("upload restart checkpoints are inert without a registered development harness", async () => {
  const { uploadFaultCheckpoint, configureUploadFaultCheck } = await import(moduleUrl);
  await uploadFaultCheckpoint("commit");
  assert.throws(() => configureUploadFaultCheck(() => {}), /isolated development worker/);
});

test("fault injection refuses production, deployed and non-opt-in IPC processes", async () => {
  for (const env of [
    { NODE_ENV: "production", SAMADHI_UPLOAD_RESTART_CHECK: "1" },
    { NODE_ENV: "development", SAMADHI_UPLOAD_RESTART_CHECK: "1", REPLIT_DEPLOYMENT: "1" },
    { NODE_ENV: "development" },
  ]) {
    const script = `import {configureUploadFaultCheck} from ${JSON.stringify(moduleUrl)};
      try { configureUploadFaultCheck(() => {}); process.exit(2); } catch { process.exit(0); }`;
    const child = fork("-e", [script], {
      execArgv: ["--input-type=module"], env: { PATH: process.env.PATH, ...env },
      stdio: ["ignore", "ignore", "pipe", "ipc"],
    });
    assert.equal((await once(child, "exit"))[0], 0);
  }
});

test("an opted-in development process still requires a private IPC parent", () => {
  const script = `import {configureUploadFaultCheck} from ${JSON.stringify(moduleUrl)};
    try { configureUploadFaultCheck(() => {}); process.exit(2); } catch { process.exit(0); }`;
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", script], {
    env: { PATH: process.env.PATH, NODE_ENV: "development", SAMADHI_UPLOAD_RESTART_CHECK: "1" },
  });
  assert.equal(result.status, 0);
});

test("an opted-in private development child can pause at exactly its selected checkpoint", async () => {
  const script = `import {configureUploadFaultCheck,uploadFaultCheckpoint} from ${JSON.stringify(moduleUrl)};
    configureUploadFaultCheck(async stage => { if (stage === "commit") process.send({stage}); });
    await uploadFaultCheckpoint("conversion");
    await uploadFaultCheckpoint("commit");
    process.disconnect();`;
  const child = fork("-e", [script], {
    execArgv: ["--input-type=module"],
    env: { PATH: process.env.PATH, NODE_ENV: "development", SAMADHI_UPLOAD_RESTART_CHECK: "1" },
    stdio: ["ignore", "ignore", "pipe", "ipc"],
  });
  const messages = [];
  child.on("message", message => messages.push(message));
  const [code] = await once(child, "exit");
  assert.equal(code, 0);
  assert.deepEqual(messages, [{ stage: "commit" }]);
});
