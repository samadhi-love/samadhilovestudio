import { test } from "node:test";
import assert from "node:assert/strict";
import { pages, libraryTabRedirect, renderMusicExtra } from "../lib/pages.js";
import { categories } from "../lib/content.js";
import { socialLinks, socialRow } from "../lib/social.js";

const get = (p) => { const [a, q] = p.split("?"); return pages.route(a, new URLSearchParams(q || "")); };

test("old merged tabs redirect, current tabs do not", () => {
  assert.equal(libraryTabRedirect(new URLSearchParams("tab=light-language-videos")), "/library?tab=light-language#tab-content");
  assert.equal(libraryTabRedirect(new URLSearchParams("tab=children")), "/library?tab=daily-life#tab-content");
  assert.equal(libraryTabRedirect(new URLSearchParams("tab=start")), null);
  assert.equal(libraryTabRedirect(new URLSearchParams("")), null);
});

test("merged tabs keep every teaching, in two titled sections", () => {
  const ll = get("/library?tab=light-language");
  assert.ok(ll.includes("/teachings/light-language\"") || ll.includes("/teachings/light-language#"));
  assert.ok(ll.includes("/teachings/light-language-healing-videos"));
  const daily = get("/library?tab=daily-life");
  for (const it of categories.find((c) => c.id === "children").items) assert.ok(daily.includes(`/teachings/${it.slug}`));
});

test("every teaching opens with Continue your journey and one closing box", () => {
  let n = 0;
  for (const c of categories) for (const it of c.items) {
    const h = get(`/teachings/${it.slug}`);
    assert.ok(h, it.slug);
    assert.match(h, /Continue your journey/);
    assert.equal((h.match(/data-sacred/g) || []).length, 1, it.slug);
    n++;
  }
  assert.ok(n > 300);
});

test("one top ticker, Search label, socials with new-tab rel, sameAs", () => {
  const h = get("/");
  assert.ok(!h.includes("ticker-bottom"));
  assert.match(h, />Search</);
  assert.equal(socialLinks().length, 5);
  assert.match(socialRow(), /rel="me noopener"/);
  assert.match(h, /"sameAs":\["https:\/\/www\.instagram\.com\/samadhilove1\/"/);
});

test("Start Here welcome paths and music extra wrapper", () => {
  const lib = get("/library?tab=start");
  for (const t of ["New to spirituality", "Seeking peace and practice", "Curious about the mysteries"]) assert.ok(lib.includes(t));
  const m = renderMusicExtra({ title: "Share a song", main: "<p>x</p>", canonical: "/music/share" });
  assert.match(m, /noindex/);
  assert.match(m, /song-sharing\.js/);
});
