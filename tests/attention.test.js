// Samadhi (Dec 11, 2026): the Sovereign Attention tab.
import { test } from "node:test";
import assert from "node:assert/strict";
import { categories, libraryFamilies } from "../lib/content.js";
import { attentionArt, ATTENTION_PICTURES } from "../lib/attention.js";

const slugs = ["sovereign-attention-the-first-offering", "where-your-thoughts-are-there-you-are", "one-point-of-light-the-gathered-mind",
  "the-slot-machine-in-your-pocket", "breath-letters-and-the-quiet-mind", "a-palace-in-time-the-sabbath-from-screens",
  "creating-with-ai-without-losing-your-voice", "attention-as-healing-the-gift-of-full-presence"];

test("Sovereign Attention is its own tab in Practice and Daily Life, with all eight teachings", () => {
  const tab = categories.find((c) => c.id === "sovereign-attention");
  assert.ok(tab);
  assert.deepEqual(tab.items.map((p) => p.slug), slugs);
  assert.ok(libraryFamilies.find((f) => f.id === "practice").tabs.includes("sovereign-attention"));
});

test("each teaching has its picture slot, Samadhi's view, a carry line and sources, and no Hebrew", () => {
  const tab = categories.find((c) => c.id === "sovereign-attention");
  for (const p of tab.items) {
    assert.match(p.body, /^\{\{attn-[a-z]+\}\}/, p.slug);
    assert.match(p.body, /## Samadhi's view/, p.slug);
    assert.match(p.body, /Carry this with you/, p.slug);
    assert.match(p.body, /## Sources/, p.slug);
    assert.doesNotMatch(p.body, /[֐-׿]/, `${p.slug}: no Hebrew script`);
    assert.doesNotMatch(p.body, /\b(teshuvah|kavanah|da'at|devekut|tzeruf)\b/i, `${p.slug}: English meanings, not Hebrew words`);
  }
});

test("a picture appears only once its file is on the site", () => {
  assert.equal(Object.keys(ATTENTION_PICTURES).length, 8);
  for (const key of Object.keys(ATTENTION_PICTURES)) {
    const html = attentionArt(key);
    assert.ok(html === "" || html.includes(`/images/${ATTENTION_PICTURES[key][0]}`), key);
  }
  assert.equal(attentionArt("attn-unknown"), "");
});
