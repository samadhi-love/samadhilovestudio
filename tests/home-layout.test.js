import { test, mock } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { fileURLToPath } from "node:url";
import os from "node:os";
import path from "node:path";

process.env.STORE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "sl-home-layout-"));
const { pages } = await import("../lib/pages.js");
const portraitPath = fileURLToPath(new URL("../public/images/hero-portrait.jpg", import.meta.url));

// Simulate the pending upload without creating, replacing or removing any picture.
function homepageWithPortrait(available) {
  const originalExists = fs.existsSync;
  const stub = mock.method(fs, "existsSync", (file) =>
    String(file) === portraitPath ? available : originalExists(file));
  syncBuiltinESMExports();
  try {
    return pages.route("/", new URLSearchParams());
  } finally {
    stub.mock.restore();
    syncBuiltinESMExports();
  }
}

test("homepage keeps its original hero layout when the owner's portrait has not been uploaded", () => {
  const html = homepageWithPortrait(false);
  assert.match(html, /<div class="hero-text wrap"><figure class="hero-scroll">/);
  assert.doesNotMatch(html, /hero-with-portrait|class="hero-copy"|class="hero-portrait"|\/images\/hero-portrait\.jpg/);
  assert.match(html, /<article class="card family-card stone-card family-start">[\s\S]*?<h3>Start Here<\/h3>/);
  assert.equal((html.match(/class="card family-card stone-card family-start"/g) || []).length, 1);
});

test("portrait availability changes the hero layout without changing existing text, pictures or buttons", () => {
  const original = homepageWithPortrait(false);
  // The tarot door (Dec 8, 2026) is new and sits beside the portrait; everything that was there before stays identical.
  const portrait = homepageWithPortrait(true).replace(/<a class="tarot-door"[\s\S]*?<\/script>/, "");
  assert.match(portrait, /class="hero-text wrap hero-with-portrait(?: hero-with-door)?"><div class="hero-copy">/);
  assert.match(portrait, /<figure class="hero-portrait"><img src="\/images\/hero-portrait\.jpg" width="1008" height="1792" alt="An open book glowing with a golden beam of light beside a candle, in a lantern-lit room" decoding="async"><\/figure>/);
  assert.ok(portrait.indexOf('class="hero-copy"') < portrait.indexOf('class="hero-portrait"'), "title and buttons come first on phones");
  assert.ok(portrait.indexOf('class="hero-portrait"') < portrait.indexOf('class="hero-triptych wrap"'));

  const content = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  assert.equal(content(portrait), content(original), "all existing text stays identical");
  const images = (html) => [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  assert.deepEqual(images(portrait).filter((img) => !img.includes("/images/hero-portrait.jpg")), images(original));
  const anchors = (html) => [...html.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)].map((m) => m[0]);
  assert.deepEqual(anchors(portrait), anchors(original), "all existing links and buttons stay identical");
  const triptych = (html) => html.slice(html.indexOf('<div class="hero-triptych wrap">'), html.indexOf("</header>", html.indexOf('<div class="hero-triptych wrap">')));
  assert.equal(triptych(portrait), triptych(original), "the three-picture row is unchanged");
  assert.doesNotMatch(homepageWithPortrait(false), /hero-with-portrait/, "removing the file restores the fallback on the next render");
});

test("Side Book: sits under Start Here, one spread per family with its tabs, and opens large", async () => {
  const { pages } = await import("../lib/pages.js");
  const { libraryFamilies } = await import("../lib/content.js");
  const html = await pages.route("/", new URLSearchParams());
  const body = typeof html === "string" ? html : html.body;
  assert.match(body, /<div class="fam-start-col"><article class="card family-card stone-card family-start">[\s\S]*?<div class="sidebook" data-sidebook/);
  assert.equal((body.match(/data-sb-spread="/g) || []).length, libraryFamilies.length + 1, "a contents page plus one spread per family");
  assert.match(body, /data-sb-open/);
  assert.match(body, /<script src="\/sidebook\.js\?v=/);
  assert.match(body, /href="\/library\?tab=narcissism(?:#tab-content)?">The Healing Mirror<span class="sb-n">/);
  assert.ok(!/<article[^>]*>[^]*?data-sidebook[^]*?<\/article>/.test(body.slice(body.indexOf("fam-start-col"), body.indexOf("data-sidebook") + 20).replace(/<\/article>/, "")), "the book is not inside a card");
});

test("Side Book: every teaching is listed by name inside the book, and the large book can be searched", async () => {
  const { pages } = await import("../lib/pages.js");
  const html = await pages.route("/", new URLSearchParams());
  const body = typeof html === "string" ? html : html.body;
  const book = body.slice(body.indexOf("data-sidebook"), body.indexOf("data-sb-open"));
  const names = [...book.matchAll(/<a href="\/teachings\/([^"]+)" data-sb-teach/g)].map((m) => m[1]);
  assert.ok(names.length > 300, `the book names every teaching (found ${names.length})`);
  assert.ok(names.includes("sanat-kumara") || names.some((n) => n.includes("sanat")), "Sanat Kumara is in the book");
  assert.ok(names.some((n) => n.includes("narciss")), "the Narcissism teachings are in the book");
  const { readFileSync } = await import("node:fs");
  const js = readFileSync(new URL("../public/sidebook.js", import.meta.url), "utf8");
  assert.match(js, /data-sb-find/, "the large book has a search box");
  assert.match(js, /Nothing found yet/, "a search with no match says so kindly");
});
