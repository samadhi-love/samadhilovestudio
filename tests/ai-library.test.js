// Spiritual AI, Stage 1: the Knowledge Library and its owner page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtempSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

process.env.PREVIEW_PASSWORD = "test-preview";
process.env.OWNER_PASSWORD = "owner-test-password";
process.env.STORE_DIR = mkdtempSync(path.join(tmpdir(), "sl-ai-"));
delete process.env.SITE_PUBLIC;
const { handle } = await import("../server.js");
const { categories, libraryFamilies } = await import("../lib/content.js");
const { buildLibrary, passagesOf, sourcesOf, plainText, compareLibraries } = await import("../lib/ai/library.js");
const { makeIndex, searchIndex } = await import("../lib/ai/search.js");

const preview = "Basic " + Buffer.from("samadhi:test-preview").toString("base64");
const HOST = "site.test";
function call(url, { method = "GET", body, type, cookie } = {}) {
  return new Promise((resolve) => {
    const buf = body ? Buffer.from(body) : Buffer.alloc(0);
    const req = Readable.from(buf.length ? [buf] : []);
    Object.assign(req, { url, method, headers: { host: HOST, authorization: preview, "x-forwarded-for": "2.2.2.2",
      ...(type ? { "content-type": type, "content-length": String(buf.length) } : {}),
      ...(cookie ? { cookie } : {}), ...(method === "POST" ? { origin: `https://${HOST}` } : {}) } });
    const res = {
      headersSent: false, status: 0, headers: {}, body: "",
      writeHead(status, headers) { this.status = status; this.headers = headers; this.headersSent = true; },
      end(b) { this.body = b ? Buffer.from(b).toString("utf8") : ""; resolve(this); },
    };
    handle(req, res);
  });
}
const URLENC = "application/x-www-form-urlencoded";
async function signIn() {
  const res = await call("/owner/login", { method: "POST", type: URLENC, body: "password=owner-test-password" });
  return res.headers["Set-Cookie"].split(";")[0];
}

const library = buildLibrary({ categories, families: libraryFamilies });
const allItems = categories.flatMap((c) => c.items);

test("every teaching on the site is in the library, once, with its page, tab and family", () => {
  assert.equal(library.stats.teachings, allItems.length);
  assert.equal(new Set(library.teachings.map((t) => t.slug)).size, allItems.length);
  for (const t of library.teachings) {
    assert.ok(t.title && t.url === `/teachings/${t.slug}`, t.slug);
    assert.ok(t.tab?.id && t.family?.id, `${t.slug} has a tab and a family`);
    assert.match(t.hash, /^[0-9a-f]{64}$/);
  }
});

test("passages keep the words, drop picture tokens and markup, and mark Samadhi's view", () => {
  assert.ok(library.stats.passages > library.stats.teachings);
  for (const p of library.passages) {
    assert.doesNotMatch(p.text, /\{\{[a-z0-9-]+\}\}/, p.id);
    assert.ok(p.text.length <= 1800, `${p.id} is short enough`);
  }
  const ps = passagesOf("x", "X", "Intro words here, long enough to keep.\n\n## Samadhi's view\nThis is his own view, in his words.\n\n## Sources\n- A book");
  assert.deepEqual(ps.map((p) => p.label), ["teaching", "samadhi-view"]);
  assert.equal(plainText("**Bold** [link](/teachings/a) {{veil-cord}}"), "Bold link");
});

test("sources are read from each teaching, with their web links", () => {
  const ll = library.teachings.find((t) => t.slug === "light-language");
  assert.ok(ll.sources.length >= 4);
  assert.ok(ll.sources.some((s) => s.links.some((l) => l.url.startsWith("https://www.sciencedaily.com/"))));
  assert.ok(sourcesOf("## Sources and reading\n\n- [A](https://a.example/x)").length === 1);
  const withHeading = allItems.filter((it) => /^## Sources/m.test(it.body || "")).length;
  assert.equal(library.stats.withSources, withHeading, "every Sources section is read");
});

test("the knowledge map joins teachings to tabs, families, each other and their source websites", () => {
  const edges = library.graph.edges;
  assert.ok(edges.some((e) => e.from === "teaching:beyond-the-veil" && e.to === "teaching:out-of-body-travel-and-astral-projection" && e.rel === "links-to"));
  assert.ok(edges.some((e) => e.from === "teaching:light-language" && e.to === "tab:beyond-the-veil" && e.rel === "in"));
  assert.ok(edges.some((e) => e.from === "tab:beyond-the-veil" && e.to === "family:spiritual"));
  assert.ok(edges.some((e) => e.from === "teaching:light-language" && e.rel === "cites"));
  assert.equal(new Set(edges.map((e) => `${e.from}|${e.to}|${e.rel}`)).size, edges.length, "no connection is recorded twice");
  for (const f of libraryFamilies) assert.equal(edges.filter((e) => e.to === `family:${f.id}`).length, f.tabs.filter((id) => categories.some((c) => c.id === id)).length, `${f.label} tab count`);
  const ids = new Set(library.graph.nodes.map((n) => n.id));
  for (const e of edges) assert.ok(ids.has(e.from) && ids.has(e.to), `${e.from} → ${e.to}`);
});

test("word search finds the right teaching", () => {
  const index = makeIndex(library.passages);
  assert.equal(searchIndex(index, "silver cord")[0].passage.slug, "out-of-body-travel-and-astral-projection");
  assert.match(searchIndex(index, "violet flame")[0].passage.slug, /saint-germain/);
  assert.deepEqual(searchIndex(index, "the and of"), []);
});

test("changes between two saves are found by fingerprint", () => {
  const a = { teachings: [{ id: "site:a", hash: "1" }, { id: "site:b", hash: "2" }] };
  const b = { teachings: [{ id: "site:a", hash: "1" }, { id: "site:b", hash: "3" }, { id: "site:c", hash: "4" }] };
  assert.deepEqual(compareLibraries(a, b), { added: ["site:c"], changed: ["site:b"], removed: [] });
});

test("the Spiritual AI page is for the owner only", async () => {
  for (const url of ["/owner/ai", "/owner/ai/search?q=love", "/owner/ai/library.json"]) {
    const res = await call(url);
    assert.match(res.body, /Owner password/, url);
    assert.doesNotMatch(res.body, /Knowledge Library/);
  }
  const save = await call("/owner/ai/save", { method: "POST", type: URLENC, body: "" });
  assert.equal(save.status, 401);
});

test("the owner sees real library numbers, can search, save with a checked backup, and download it all", async () => {
  const cookie = await signIn();
  const page = await call("/owner/ai", { cookie });
  assert.equal(page.status, 200);
  assert.match(page.body, /Knowledge Library/);
  assert.match(page.body, new RegExp(`<strong>${allItems.length}</strong><span>teachings`));
  assert.match(page.body, /has not been saved yet/);
  assert.match(page.body, /Nothing is waiting/);

  const found = await call("/owner/ai/search?q=silver+cord", { cookie });
  assert.match(found.body, /Out-of-Body Travel and Astral Projection/);

  const saved = await call("/owner/ai/save", { method: "POST", type: URLENC, body: "", cookie });
  assert.equal(saved.status, 303);
  assert.match(decodeURIComponent(saved.headers.Location), /saved for the first time/);
  const dir = process.env.STORE_DIR;
  assert.ok(existsSync(path.join(dir, "ai/library/snapshot.json")));
  const manifest = JSON.parse(readFileSync(path.join(dir, "ai/library/manifest.json"), "utf8"));
  assert.equal(manifest.stats.teachings, allItems.length);
  assert.ok(existsSync(path.join(dir, manifest.backup)));
  const after = await call("/owner/ai", { cookie });
  assert.match(after.body, /Up to date/);

  const again = await call("/owner/ai/save", { method: "POST", type: URLENC, body: "", cookie });
  assert.match(decodeURIComponent(again.headers.Location), /0 new, 0 changed, 0 removed/);

  const dl = await call("/owner/ai/library.json", { cookie });
  assert.match(dl.headers["Content-Disposition"], /attachment; filename="samadhi-love-knowledge-library-/);
  const data = JSON.parse(dl.body);
  assert.equal(data.teachings.length, allItems.length);
  assert.ok(data.passages.length && data.graph.edges.length);
});

test("the public site does not change: no AI words on visitor pages", async () => {
  const home = await call("/");
  assert.equal(home.status, 200);
  assert.doesNotMatch(home.body, /Spiritual AI|owner\/ai/);
});
