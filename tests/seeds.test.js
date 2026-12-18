// Samadhi (Dec 17 2026): 365 Seeds of Light. Every seed stays hidden until its own day, then appears by itself;
// moving a seed to a taken day swaps the two; hiding never deletes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = mkdtempSync(path.join(tmpdir(), "samadhi-seeds-test-"));
process.env.STORE_DIR = path.join(dir, "storage");
const S = await import("../lib/seeds.js");
const P = await import("../lib/seeds-page.js");

test("every day from Dec 17 2026 to Dec 31 2027 has exactly one seed, and each has its picture and both languages", async () => {
  const { existsSync } = await import("node:fs");
  const all = S.allSeeds();
  const dated = all.filter((s) => s.date);
  assert.equal(dated.length, 380);
  assert.equal(new Set(dated.map((s) => s.date)).size, 380);
  for (let d = "2026-12-17"; d <= "2027-12-31"; d = S.addDays(d, 1)) assert.ok(dated.some((s) => s.date === d), "missing " + d);
  assert.equal(dated.find((s) => s.date === "2027-01-01").n, 1);
  assert.equal(dated.find((s) => s.date === "2027-12-31").n, 365);
  for (const s of all) {
    assert.ok(s.en && s.ar, "words for " + s.key);
    assert.ok(existsSync(new URL(`../public/images/seeds/${s.key}.webp`, import.meta.url)), "picture for " + s.key);
    assert.ok(existsSync(new URL(`../public/images/seeds/${s.key}.sm.webp`, import.meta.url)), "small picture for " + s.key);
  }
});

test("visitors see only seeds whose day has come; the seed of the day changes by itself", () => {
  assert.deepEqual(S.shownSeeds("2026-12-16").length, 0);
  assert.equal(S.todaysSeed("2026-12-17").key, "d17-another-morning");
  assert.equal(S.todaysSeed("2027-01-01").n, 1);
  assert.equal(S.shownSeeds("2027-01-01").length, 16);
  assert.equal(S.seedOn("2027-01-02", { day: "2027-01-01" }), null);
  assert.ok(S.seedOn("2027-01-02", { owner: true, day: "2027-01-01" }));
  assert.equal(S.seedOn("2027-02-30", { owner: true }), null);
});

test("moving swaps days, hiding hides, the reserve keeps the rest, and nothing is lost", async () => {
  const a = S.allSeeds().find((s) => s.date === "2027-05-09"), r = S.allSeeds().find((s) => s.key === "r902-mothers-prayer-beyond-last-star");
  await S.moveSeed(r.key, "2027-05-09");
  let all = S.allSeeds();
  assert.equal(all.find((s) => s.key === r.key).date, "2027-05-09");
  assert.equal(all.find((s) => s.key === a.key).date, "", "the seed that was there waits in the reserve");
  await S.setHidden(r.key, true);
  assert.equal(S.seedOn("2027-05-09", { day: "2027-06-01" }), null);
  await S.setHidden(r.key, false);
  assert.equal(S.seedOn("2027-05-09", { day: "2027-06-01" }).key, r.key);
  assert.equal(S.allSeeds().length, all.length);
  const day = await S.addSeed({ en: "A new seed.", ar: "بذرة جديدة.", file: { key: "seeds/files/0123456789abcdef.webp" } });
  assert.equal(day, "2028-01-01");
});

test("the page shows today's seed, a date search, a word search, and never a future seed to visitors", () => {
  const html = P.seedsMain({ version: "1" });
  assert.match(html, /data-sol-search/);
  assert.match(html, /name="date"/);
  for (const s of S.allSeeds()) if (s.date > S.seedDay()) assert.ok(!html.includes(s.key), "future seed leaked: " + s.key);
});
