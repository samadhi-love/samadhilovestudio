import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { once } from "node:events";

export function launchWorker(env, stage = "") {
  const child = fork(new URL("./worker.mjs", import.meta.url), [], {
    env: { ...env, UPLOAD_FAULT_STAGE: stage }, detached: true,
    stdio: ["ignore", "ignore", "pipe", "ipc"],
  });
  // Do not echo server errors: an SDK error could contain a bearer URL.
  child.stderr.resume();
  const messages = [];
  child.on("message", message => messages.push(message));
  return {
    child,
    async waitFor(predicate) {
      const deadline = Date.now() + 90000;
      while (Date.now() < deadline) {
        const message = messages.find(predicate);
        if (message) return message;
        assert.equal(child.exitCode, null, "Fixture worker exited unexpectedly");
        assert.equal(child.signalCode, null, "Fixture worker was killed unexpectedly");
        await new Promise(resolve => setTimeout(resolve, 25));
      }
      throw Error("Fixture worker checkpoint timed out");
    },
    async kill() {
      if (child.exitCode !== null || child.signalCode !== null) return;
      const exited = once(child, "exit");
      process.kill(-child.pid, "SIGKILL"); // include the stopped real ffmpeg child
      const [, signal] = await exited;
      assert.equal(signal, "SIGKILL", "Restart must be a hard process exit");
    },
  };
}

export async function post(origin, pathname, body, cookie = "") {
  const response = await fetch(origin + pathname, {
    method: "POST", headers: {
      Origin: origin, Cookie: cookie,
      ...(body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    },
    body: body instanceof FormData ? body : JSON.stringify(body),
    redirect: "manual", signal: AbortSignal.timeout(20000),
  });
  const data = await response.json();
  assert.equal(data.ok, true, `${pathname}: ${response.status} ${data.error || ""}`);
  return data;
}

export async function credentials(origin, ownerPassword, guest) {
  if (!guest) {
    const res = await fetch(origin + "/owner/login", {
      method: "POST", headers: { Origin: origin },
      body: new URLSearchParams({ password: ownerPassword }), redirect: "manual",
    });
    assert.equal(res.status, 303);
    return { cookie: res.headers.getSetCookie().map(value => value.split(";")[0]).join("; ") };
  }
  const res = await fetch(origin + "/music/share");
  const html = await res.text();
  const token = /name="token" value="([^"]+)"/.exec(html)?.[1];
  assert.ok(token, "Guest upload form must issue a token");
  return { cookie: res.headers.getSetCookie().map(value => value.split(";")[0]).join("; "), token };
}
