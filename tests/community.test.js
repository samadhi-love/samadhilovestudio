import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtempSync, readdirSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

process.env.PREVIEW_PASSWORD = "test-preview";
process.env.OWNER_PASSWORD = "owner-test-password";
process.env.STORE_DIR = mkdtempSync(path.join(tmpdir(), "sl-community-"));
delete process.env.SITE_PUBLIC;
const { handle } = await import("../server.js");
const { resetOwnerForTests } = await import("../lib/owner.js");
const { resetCommunityForTests } = await import("../lib/community.js");

const preview = "Basic " + Buffer.from("samadhi:test-preview").toString("base64");
const HOST = "site.test";

function call(url, { method = "GET", body, type, cookie, origin = `https://${HOST}`, ip = "2.2.2.2" } = {}) {
  return new Promise((resolve) => {
    const buf = body ? Buffer.from(body) : Buffer.alloc(0);
    const req = Readable.from(buf.length ? [buf] : []);
    Object.assign(req, { url, method, headers: { host: HOST, authorization: preview, "x-forwarded-for": ip,
      ...(type ? { "content-type": type, "content-length": String(buf.length) } : {}),
      ...(cookie ? { cookie } : {}), ...(method === "POST" && origin ? { origin } : {}) } });
    const res = {
      headersSent: false, status: 0, headers: {}, body: "",
      writeHead(status, headers) { this.status = status; this.headers = headers; this.headersSent = true; },
      end(b) { this.raw = b ? Buffer.from(b) : Buffer.alloc(0); this.body = this.raw.toString("utf8"); resolve(this); },
    };
    handle(req, res);
  });
}
const form = (obj) => new URLSearchParams(obj).toString();
const URLENC = "application/x-www-form-urlencoded";
function multipart(fields, files = []) {
  const boundary = "----test" + Math.random().toString(16).slice(2);
  const parts = [];
  for (const [k, v] of Object.entries(fields)) parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
  for (const f of files) parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${f.name}"; filename="${f.filename}"\r\nContent-Type: ${f.type}\r\n\r\n`), f.bytes, Buffer.from("\r\n"));
  parts.push(Buffer.from(`--${boundary}--\r\n`));
  return { body: Buffer.concat(parts), type: `multipart/form-data; boundary=${boundary}` };
}
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8]), Buffer.from([0xff, 0xe0, 0x00, 0x06, 0x4a, 0x46, 0x49, 0x46]),
  Buffer.from([0xff, 0xe1, 0x00, 0x10]), Buffer.from("Exif\0\0GPS-HERE"), Buffer.from([0xff, 0xda, 0x00, 0x02, 1, 2, 3, 0xff, 0xd9])]);

async function signIn() {
  resetOwnerForTests();
  const res = await call("/owner/login", { method: "POST", type: URLENC, body: form({ password: "owner-test-password" }) });
  return res.headers["Set-Cookie"].split(";")[0];
}
const share = (fields, files, ip) => { const m = multipart(fields, files); return call("/community/share", { method: "POST", body: m.body, type: m.type, ip }); };
const good = { kind: "light-language", name: "Asha", title: "Activation for the heart", text: "Sung in the morning light.\n\nListen with an open heart.", agree: "1" };

test("the Community page and the share form open, and Community is in the menu", async () => {
  const page = await call("/community");
  assert.equal(page.status, 200);
  assert.match(page.body, /The Community Circle/);
  assert.match(page.body, /href="\/community"/);
  const f = await call("/community/share");
  assert.equal(f.status, 200);
  assert.match(f.body, /Community guidelines/);
  assert.match(f.body, /name="website2"/);
  assert.match(f.body, /Light Language/);
});

test("a share waits for Samadhi and is not on the site until approved", async () => {
  resetCommunityForTests();
  const sent = await share(good, [{ name: "photo", filename: "code.jpg", type: "image/jpeg", bytes: jpeg }], "3.3.3.1");
  assert.equal(sent.status, 303);
  assert.equal(sent.headers.Location, "/community/share?sent=1");
  const thanks = await call("/community/share?sent=1");
  assert.match(thanks.body, /Thank you for sharing your light/);
  const before = await call("/community");
  assert.doesNotMatch(before.body, /Activation for the heart/);

  const cookie = await signIn();
  const dash = await call("/owner", { cookie });
  assert.match(dash.body, /1 community share is waiting/);
  const review = await call("/owner/community", { cookie });
  assert.match(review.body, /Activation for the heart/);
  const id = /name="id" value="([a-f0-9]+)"/.exec(review.body)[1];

  const ok = await call("/owner/community", { method: "POST", cookie, type: URLENC, body: form({ id, action: "approve" }) });
  assert.equal(ok.status, 303);
  const after = await call("/community");
  assert.match(after.body, /Activation for the heart/);
  assert.match(after.body, /Shared by Asha/);
  assert.match(after.body, /Listen with an open heart/);
  const filtered = await call("/community?kind=video");
  assert.doesNotMatch(filtered.body, /Activation for the heart/);

  // The picture is served, with its hidden location details removed.
  const pic = /src="\/(media\/[a-f0-9]{12}\.jpg)"/.exec(after.body)[1];
  const file = await call("/" + pic);
  assert.equal(file.status, 200);
  assert.ok(!file.raw.includes(Buffer.from("GPS-HERE")));

  // Hide, then delete for good: the picture file goes too.
  await call("/owner/community", { method: "POST", cookie, type: URLENC, body: form({ id, action: "hide" }) });
  assert.doesNotMatch((await call("/community")).body, /Activation for the heart/);
  await call("/owner/community", { method: "POST", cookie, type: URLENC, body: form({ id, action: "delete" }) });
  assert.ok(!existsSync(path.join(process.env.STORE_DIR, pic)));
});

test("declining removes a share and its files", async () => {
  resetCommunityForTests();
  await share({ ...good, title: "Not for the site" }, [{ name: "photo", filename: "a.jpg", type: "image/jpeg", bytes: jpeg }], "3.3.3.2");
  const cookie = await signIn();
  const review = await call("/owner/community", { cookie });
  const id = /name="id" value="([a-f0-9]+)"/.exec(review.body)[1];
  const media = readdirSync(path.join(process.env.STORE_DIR, "media")).length;
  await call("/owner/community", { method: "POST", cookie, type: URLENC, body: form({ id, action: "decline" }) });
  assert.doesNotMatch((await call("/owner/community", { cookie })).body, /Not for the site/);
  assert.equal(readdirSync(path.join(process.env.STORE_DIR, "media")).length, media - 1);
});

test("the private contact is never shown publicly, and words are shown safely", async () => {
  resetCommunityForTests();
  await share({ ...good, title: "Safe <b>words</b>", text: "<script>alert(1)</script>", contact: "asha@example.com" }, [], "3.3.3.3");
  const cookie = await signIn();
  const review = await call("/owner/community", { cookie });
  assert.match(review.body, /asha@example\.com/);
  const id = /name="id" value="([a-f0-9]+)"/.exec(review.body)[1];
  await call("/owner/community", { method: "POST", cookie, type: URLENC, body: form({ id, action: "approve" }) });
  const page = await call("/community");
  assert.doesNotMatch(page.body, /asha@example\.com/);
  assert.doesNotMatch(page.body, /<script>alert/);
  assert.match(page.body, /Safe &lt;b&gt;words&lt;\/b&gt;/);
});

test("missing details, bad links, robots and other websites are refused", async () => {
  resetCommunityForTests();
  const noAgree = await share({ ...good, agree: "" }, [], "4.4.4.1");
  assert.equal(noAgree.status, 400);
  assert.match(noAgree.body, /guidelines/);
  assert.match(noAgree.body, /Activation for the heart/); // what they typed is kept
  const badYt = await share({ ...good, kind: "video", youtube: "https://example.com/x" }, [], "4.4.4.2");
  assert.match(badYt.body, /YouTube link doesn/);
  const badSite = await share({ ...good, site: "http://insecure.test" }, [], "4.4.4.3");
  assert.match(badSite.body, /must start with https/);
  const empty = await share({ ...good, text: "" }, [], "4.4.4.4");
  assert.match(empty.body, /add your words/);

  const robot = await share({ ...good, title: "Robot spam", website2: "http://spam" }, [], "4.4.4.5");
  assert.equal(robot.status, 303);
  const cookie = await signIn();
  assert.doesNotMatch((await call("/owner/community", { cookie })).body, /Robot spam/);

  const m = multipart(good);
  const elsewhere = await call("/community/share", { method: "POST", body: m.body, type: m.type, origin: "https://evil.test" });
  assert.equal(elsewhere.status, 403);
});

test("one place can share only a few times an hour", async () => {
  resetCommunityForTests();
  for (let i = 0; i < 3; i++) assert.equal((await share({ ...good, title: "Share " + i }, [], "5.5.5.5")).status, 303);
  const fourth = await share({ ...good, title: "Share 4" }, [], "5.5.5.5");
  assert.equal(fourth.status, 400);
  assert.match(fourth.body, /wait a while/);
  assert.equal((await share({ ...good, title: "From elsewhere" }, [], "6.6.6.6")).status, 303);
});

test("only the signed-in owner can approve", async () => {
  const res = await call("/owner/community", { method: "POST", type: URLENC, body: form({ id: "abc", action: "approve" }) });
  assert.equal(res.status, 401);
  const page = await call("/owner/community");
  assert.match(page.body, /Owner password/);
});

test("the privacy page explains community sharing", async () => {
  const page = await call("/privacy");
  assert.match(page.body, /If you share with the community/);
  assert.match(page.body, /never shown/);
});
