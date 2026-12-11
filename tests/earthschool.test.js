// Samadhi (Dec 11, 2026): the Earth School pages and additions.
import { test } from "node:test";
import assert from "node:assert/strict";
import { categories } from "../lib/content.js";

const all = categories.flatMap((c) => c.items || []);
const page = (slug) => all.find((p) => p.slug === slug);

test("the four new Earth School pages are in The Soul's Journey, with Samadhi's view and sources", () => {
  const tab = categories.find((c) => c.id === "souls-journey");
  for (const slug of ["repeating-the-lesson", "releasing-old-contracts", "remembering-the-way-home", "many-peoples-one-return"]) {
    const p = tab.items.find((x) => x.slug === slug);
    assert.ok(p, slug);
    assert.match(p.body, /## Samadhi's view/);
    assert.match(p.body, /## Sources/);
    assert.doesNotMatch(p.body, /[֐-׿]/, "no Hebrew script");
  }
});

test("the old texts are kept and the new sections are added after them", () => {
  const es = page("earth-school");
  assert.match(es.body, /^A modern spiritual teaching, popular in many New Age/);
  assert.match(es.body, /## Why we forget: the veil at birth/);
  const t = page("the-grandfathers-letter");
  assert.match(t.body, /^Imagine that your family has kept a letter for you/);
  assert.match(t.body, /## A popular claim that history does not support/);
});

test("the rebirth page covers the traditions Samadhi asked for", () => {
  const p = page("many-peoples-one-return");
  for (const w of ["Druze", "Kabbalah", "Isaac Luria", "Hinduism", "Wheel of Life", "Tlingit", "Inuit", "Yoruba", "Druids", "Spiritism"]) assert.ok(p.body.includes(w), w);
});
