// The Well of Wisdom (Samadhi, Dec 15, 2026): one collection of quotations, uploaded by Samadhi and shown everywhere.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import zlib from "node:zlib";

process.env.PREVIEW_PASSWORD = "test-preview";
process.env.OWNER_PASSWORD = "owner-test-password";
process.env.STORE_DIR = mkdtempSync(path.join(tmpdir(), "ww-store-"));
delete process.env.SITE_PUBLIC;
const { handle } = await import("../server.js");
const W = await import("../lib/wisdomwell.js");
const { makeZip } = await import("../lib/zip.js");

const preview = "Basic " + Buffer.from("samadhi:test-preview").toString("base64");
const HOST = "site.test";

function call(url, { method = "GET", body, type, cookie, origin = `https://${HOST}`, ip = "1.1.1.1", range } = {}) {
  return new Promise((resolve) => {
    const buf = body ? Buffer.from(body) : Buffer.alloc(0);
    const req = Readable.from(buf.length ? [buf] : []);
    Object.assign(req, { url, method, headers: { host: HOST, authorization: preview, "x-forwarded-for": ip,
      ...(type ? { "content-type": type, "content-length": String(buf.length) } : {}),
      ...(cookie ? { cookie } : {}), ...(method === "POST" && origin ? { origin } : {}), ...(range ? { range } : {}) } });
    const res = {
      headersSent: false, status: 0, headers: {}, body: "", raw: null,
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

const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(40, 7), Buffer.from([0xff, 0xd9])]);
const mp3 = Buffer.concat([Buffer.from("ID3"), Buffer.alloc(60, 1)]);
async function signIn() {
  const res = await call("/owner/login", { method: "POST", type: URLENC, body: form({ password: "owner-test-password" }) });
  assert.equal(res.status, 303);
  return res.headers["Set-Cookie"].split(";")[0];
}
const today = W.todayIso();
const CSV = `\uFEFFid,status,publish_date,collection,category,keywords,title_en,title_ar,quote_en,quote_ar,interpretation_en,interpretation_ar,reflection_en,reflection_ar,signature,landscape,portrait,video_landscape,video_portrait,narration_en,narration_ar
WOW-0001,published,${today},The Ancient Wisdom,wisdom,understanding;depth,The Well of Wisdom,بئر الحكمة,"The deeper you lower the bucket of understanding, the clearer the water of wisdom becomes.","كلما أنزلت دلو الفهم إلى عمق أكبر، ازداد ماء الحكمة صفاءً.","A ""first"" meaning, with a comma.",معنى,A question?,سؤال؟,Samadhi,WOW-0001-landscape.jpg,WOW-0001-portrait.jpg,,,WOW-0001-narration-en.mp3,
WOW-0002,published,2999-01-01,The Human Heart,love,love;heart,Later,لاحقاً,Not yet.,ليس بعد.,,,,,Samadhi,,,,,,
WOW-0003,draft,,The Human Heart,love,heart,Draft,مسودة,Still a draft.,ما زالت مسودة.,,,,,Samadhi,,,,,,
`;

test("the batch reader keeps commas, quotes and Arabic exactly", () => {
  const rows = W.parseCsv(CSV);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].quote_en, "The deeper you lower the bucket of understanding, the clearer the water of wisdom becomes.");
  assert.equal(rows[0].quote_ar, "كلما أنزلت دلو الفهم إلى عمق أكبر، ازداد ماء الحكمة صفاءً.");
  assert.equal(rows[0].interpretation_en, 'A "first" meaning, with a comma.');
  const e = W.entryFromRow(rows[0]);
  assert.deepEqual(e.keywords, ["understanding", "depth"]);
  assert.throws(() => W.entryFromRow({ id: "BAD-1", quote_en: "x" }), /valid ID/);
  // Download and read back: nothing is lost.
  const back = W.parseCsv(W.toCsv([e]));
  assert.equal(back[0].quote_ar, rows[0].quote_ar);
  assert.equal(back[0].interpretation_en, rows[0].interpretation_en);
});

test("a ZIP from ChatGPT is read, stored or deflated", () => {
  const z = makeZip([{ name: "well-of-wisdom/wisdom-batch.csv", bytes: Buffer.from(CSV) }]);
  assert.equal(W.readZip(z).get("well-of-wisdom/wisdom-batch.csv").toString(), CSV);
});

test("the wisdom manager is private, imports the ZIP, and never overwrites without asking", async () => {
  const out = await call("/owner/wisdom");
  assert.doesNotMatch(out.body, /Your quotations/);
  const cookie = await signIn();
  const zip = makeZip([
    { name: "well-of-wisdom/wisdom-batch.csv", bytes: Buffer.from(CSV) },
    { name: "well-of-wisdom/WOW-0001/WOW-0001-landscape.jpg", bytes: jpg },
    { name: "well-of-wisdom/WOW-0001/WOW-0001-portrait.jpg", bytes: jpg },
    { name: "well-of-wisdom/WOW-0001/WOW-0001-narration-en.mp3", bytes: mp3 },
  ]);
  const up = multipart({}, [{ name: "batch", filename: "Claude-Well.zip", type: "application/zip", bytes: zip }]);
  const res = await call("/owner/wisdom/import", { method: "POST", ...up, cookie });
  assert.equal(res.status, 303);
  assert.match(decodeURIComponent(res.headers.Location), /Added 3: WOW-0001, WOW-0002, WOW-0003\. 3 files saved\./);
  // The same batch again changes nothing unless "update" is ticked.
  const again = await call("/owner/wisdom/import", { method: "POST", ...up, cookie });
  assert.match(decodeURIComponent(again.headers.Location), /Left as they were \(already here\): WOW-0001, WOW-0002, WOW-0003/);
  const list = await call("/owner/wisdom", { cookie });
  assert.match(list.body, /WOW-0001/);
  assert.match(list.body, /Waits for 2999-01-01/);

  // Only published quotations whose day has come reach visitors.
  const feed = JSON.parse((await call("/api/wisdom.json")).body);
  assert.deepEqual(feed.wisdom.map((x) => x.id), ["WOW-0001"]);
  assert.equal(feed.daily, "WOW-0001");
  const x = feed.wisdom[0];
  assert.match(x.art.landscape, /^\/wisdom-media\/[a-f0-9]{16}\.jpg$/);
  assert.equal(x.narration.ar, "");
  const pic = await call(x.art.landscape);
  assert.equal(pic.status, 200);
  assert.equal(pic.headers["Content-Type"], "image/jpeg");

  // The page shows the quotation in both languages, with the right Arabic direction.
  const page = await call("/well-of-wisdom");
  assert.equal(page.status, 200);
  assert.match(page.body, /Draw from the Well/);
  assert.match(page.body, /استقِ من البئر/);
  assert.match(page.body, /lang="ar" dir="rtl">«كلما أنزلت/);
  assert.match(page.body, /Today's wisdom/);
  const one = await call("/well-of-wisdom/wow-0001");
  assert.equal(one.status, 200);
  assert.match(one.body, /data-ww-card="WOW-0001"/);
  assert.equal((await call("/well-of-wisdom/wow-0003")).status, 404); // a draft has no page

  // Hide keeps it safe; removing needs the ID typed.
  await call("/owner/wisdom/status", { method: "POST", type: URLENC, body: form({ id: "WOW-0001", to: "hidden" }), cookie });
  assert.deepEqual(JSON.parse((await call("/api/wisdom.json")).body).wisdom, []);
  const wrong = await call("/owner/wisdom/delete", { method: "POST", type: URLENC, body: form({ id: "WOW-0003", confirm: "WOW-0001" }), cookie });
  assert.match(decodeURIComponent(wrong.headers.Location), /Nothing was removed/);
  const right = await call("/owner/wisdom/delete", { method: "POST", type: URLENC, body: form({ id: "WOW-0003", confirm: "wow-0003" }), cookie });
  assert.match(decodeURIComponent(right.headers.Location), /WOW-0003 was removed/);
  const csv = await call("/owner/wisdom/export.csv", { cookie });
  assert.match(csv.body, /WOW-0001/);
  assert.doesNotMatch(csv.body, /WOW-0003/);
  // Other websites cannot post into the manager.
  const foreign = await call("/owner/wisdom/status", { method: "POST", type: URLENC, body: form({ id: "WOW-0001", to: "published" }), cookie, origin: "https://evil.example" });
  assert.equal(foreign.status, 403);
});

test("a file of the wrong kind is refused", async () => {
  await assert.rejects(W.saveWisdomFile("landscape", mp3, "song.mp3"), /not a JPG, PNG or WebP picture/);
  await assert.rejects(W.saveWisdomFile("narration_en", jpg, "pic.jpg"), /not an MP3/);
});

test("daily wisdom is the same all day and related wisdom shares a theme", () => {
  const list = ["A", "B", "C", "D"].map((k, i) => ({ id: "WOW-000" + (i + 1), category: i < 2 ? "love" : "faith", collection: "x", keywords: i === 3 ? ["love"] : [] }));
  assert.equal(W.dailyPick(list, "2026-12-15").id, W.dailyPick(list, "2026-12-15").id);
  const days = new Set(["2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18"].map((d) => W.dailyPick(list, d).id));
  assert.ok(days.size > 1);
  assert.deepEqual(W.related(list, list[0]).slice(0, 1), ["WOW-0002"]);
});

test("the Well's scene pictures, sounds, font and script are all served", () => {
  const server = readFileSync("server.js", "utf8");
  for (const f of ["bg", "tree", "ground", "water", "body", "rays", "front", "rope"]) for (const s of ["", "-sm"]) {
    assert.ok(existsSync(`public/images/well/${f}${s}.webp`), f + s);
    assert.ok(server.includes(`"/images/well/${f}${s}.webp"`), f + s);
  }
  for (const f of ["bucket", "dove", "bfa", "bfb"]) assert.ok(existsSync(`public/images/well/${f}.webp`));
  for (const f of ["nature", "meditation"]) assert.ok(server.includes(`"/sounds/well/${f}-loop.mp3"`));
  assert.ok(server.includes('"/well-of-wisdom.js"') && server.includes('"/fonts/amiri-arabic-400-normal.woff2"'));
});

test("the home page invites visitors to the Well, under Wisdom & Philosophy too", async () => {
  const home = await call("/");
  assert.match(home.body, /class="btn stone-btn well-tab" href="\/well-of-wisdom"/);
  assert.ok((home.body.match(/href="\/well-of-wisdom"/g) || []).length >= 2);
});
