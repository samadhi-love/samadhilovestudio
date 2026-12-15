// Dec 14 2026: sign-in only works on versualstudio.com, so www must redirect there.
import assert from "node:assert/strict";
import { test } from "node:test";
import { wwwRedirectTarget, installWwwRedirect } from "../scripts/www-redirect.mjs";

const apex = "versualstudio.com";

test("www goes to the same page on the main address", () => {
  assert.equal(wwwRedirectTarget({ host: "www.versualstudio.com" }, "/owner?studio=songs", apex), "https://versualstudio.com/owner?studio=songs");
  assert.equal(wwwRedirectTarget({ "x-forwarded-host": "WWW.versualstudio.com", host: "localhost:19551" }, "/", apex), "https://versualstudio.com/");
  assert.equal(wwwRedirectTarget({ host: "www.versualstudio.com:443" }, "/sign-in", apex), "https://versualstudio.com/sign-in");
});

test("the main address, the Replit address and other hosts are served as usual", () => {
  for (const host of ["versualstudio.com", "samadhi-love-studio.replit.app", "www.evil.example", "wwwversualstudio.com", "localhost:19551"])
    assert.equal(wwwRedirectTarget({ host }, "/", apex), null, host);
});

test("a redirect never leaves the main address", () => {
  assert.equal(wwwRedirectTarget({ host: "www.versualstudio.com" }, "//evil.example/x", apex), "https://versualstudio.com/");
  assert.equal(wwwRedirectTarget({ host: "www.versualstudio.com" }, "http://evil.example/", apex), "https://versualstudio.com/");
  assert.equal(wwwRedirectTarget({ host: "www.www.versualstudio.com" }, "/", "www.versualstudio.com"), null);
});

test("the running server answers www with a 308 and serves the main address normally", async () => {
  const restore = installWwwRedirect(apex);
  const { createServer, request } = await import("node:http");
  const server = createServer((req, res) => { res.end("studio"); });
  restore();
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();
  const get = host => new Promise((resolve, reject) => {
    const req = request({ host: "127.0.0.1", port, path: "/plans?x=1", headers: { host } }, res => {
      let body = ""; res.on("data", c => body += c); res.on("end", () => resolve({ status: res.statusCode, location: res.headers.location, body }));
    });
    req.on("error", reject); req.end();
  });
  try {
    assert.deepEqual(await get("www.versualstudio.com"), { status: 308, location: "https://versualstudio.com/plans?x=1", body: "" });
    assert.deepEqual(await get("versualstudio.com"), { status: 200, location: undefined, body: "studio" });
  } finally { await new Promise(r => server.close(r)); }
});
