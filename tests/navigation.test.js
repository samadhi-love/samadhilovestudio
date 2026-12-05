import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { categories, groupByFamily } from "../lib/content.js";
import { viewCategories } from "../lib/library-navigation.js";

process.env.PREVIEW_PASSWORD = "navigation-test-preview";
process.env.STORE_DIR = mkdtempSync(path.join(os.tmpdir(), "sl-navigation-"));
delete process.env.SITE_PUBLIC;
const { handle } = await import("../server.js");

function page(url) {
  return new Promise((resolve, reject) => {
    const req = {
      url, method: "GET",
      headers: { authorization: "Basic " + Buffer.from(":navigation-test-preview").toString("base64") },
    };
    const res = {
      headersSent: false,
      writeHead(status) { this.status = status; this.headersSent = true; },
      end(body) { resolve({ status: this.status, body: String(body) }); },
    };
    handle(req, res).catch(reject);
  });
}

test("Library chooser starts collapsed and retains every tab in family order", async () => {
  const { status, body } = await page("/library?tab=chakras");
  assert.equal(status, 200);
  assert.match(body, /<details class="library-chooser">/);
  assert.match(body, /<summary[^>]*aria-controls="library-tab-list"[^>]*>Library: Chakras/);
  const list = body.match(/<nav class="tabs" aria-label="Paths of knowledge">([\s\S]*?)<\/nav>/)[1];
  const tabs = [...list.matchAll(/href="\/library\?tab=([a-z0-9-]+)#tab-content"/g)].map((m) => m[1]);
  assert.deepEqual(tabs, groupByFamily(viewCategories(categories)).flatMap((g) => g.cats.map((c) => c.id)));
  assert.equal((body.match(/id="tab-content"/g) || []).length, 1);
});

test("Every Library selection has a heading target, including the illustrated default tab", async () => {
  for (const category of viewCategories(categories)) {
    const { body } = await page(`/library?tab=${category.id}`);
    assert.match(body, /<h[12] id="tab-content" tabindex="-1"/, category.id);
    assert.equal((body.match(/id="tab-content"/g) || []).length, 1, category.id);
  }
  const { body } = await page("/library");
  assert.match(body, /Library: choose a topic/);
});

test("Library entry links jump to content without changing canonical URLs", async () => {
  for (const url of ["/", "/library?tab=start", "/library?tab=chakras", `/teachings/${categories.find((c) => c.id === "chakras").items[0].slug}`]) {
    const { body } = await page(url);
    const links = [...body.matchAll(/<a\b[^>]*href="(\/library\?tab=[^"]+)"/g)].map((m) => m[1]);
    assert.ok(links.length, url);
    assert.ok(links.every((href) => href.endsWith("#tab-content")), url);
    assert.doesNotMatch(body, /rel="canonical"[^>]*#tab-content/);
  }
});

test("Community filters jump to the results, including the All filter and empty results", async () => {
  for (const url of ["/community", "/community?kind=insight"]) {
    const { body } = await page(url);
    const filters = body.match(/<nav class="tabs cm-tabs"[^>]*>([\s\S]*?)<\/nav>/)[1];
    assert.ok([...filters.matchAll(/href="([^"]+)"/g)].every((m) => m[1].endsWith("#posts-content")));
    assert.match(body, /href="\/community#posts-content"/);
    assert.match(body, /id="posts-content" tabindex="-1"><div class="(?:empty|episodes cm-list)"/);
  }
});
