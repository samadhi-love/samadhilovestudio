import { test } from "node:test";
import assert from "node:assert/strict";
import { pages } from "../lib/pages.js";
import { categories } from "../lib/content.js";

const og = (slug) => /<meta property="og:image" content="([^"]+)">/.exec(pages.route(`/teachings/${slug}`, new URLSearchParams()))?.[1] || "";

test("every teaching shares its own or a contextual picture, never the site-wide nebula", () => {
  for (const c of categories) for (const it of c.items) {
    const src = og(it.slug);
    assert.ok(src, `${it.slug}: has og:image`);
    assert.doesNotMatch(src, /orion-nebula|breath-mountains/, `${it.slug}: not the generic picture`);
  }
});

test("a teaching with its own picture shares that picture", () => {
  for (const c of categories) for (const it of c.items) {
    if (it.image && /\.(jpe?g|png|webp)$/i.test(it.image.src) && !it.painting) assert.ok(og(it.slug).endsWith(it.image.src.replace(/^\//, "")) || og(it.slug).includes("/replacements/"), it.slug);
  }
  assert.match(og("the-pyramids-of-giza"), /candidates\/giza\//);
});

test("an unillustrated teaching falls back to its tab or family picture", () => {
  assert.match(og("the-perfect-breath"), /breath-ocean\.jpg$/);
});
