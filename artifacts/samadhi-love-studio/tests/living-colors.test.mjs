// Living colors (Dec 15 2026): three looks blending every 2 minutes, gold never touched.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { createRequire } from "node:module";
import plugin, { isPurple, livingValue } from "../scripts/living-colors-postcss.mjs";
// postcss comes with the build tools (Vite); load it from there.
const fromVite = createRequire(createRequire(import.meta.url).resolve("vite"));
const postcss = (await import(fromVite.resolve("postcss"))).default;

test("only purple, violet and magenta change; gold, teal, white and pink stay", () => {
  for (const c of ["#2a1458", "#80709c", "#241a3d", "rgba(24,10,58,.55)", "rgb(160 110 255 / .16)"]) assert.equal(isPurple(c), true, c);
  for (const c of ["#e9c46a", "#ffe3a3", "#3fc8d8", "#ffffff", "#000000", "#ff6f91", "#1b2d48"]) assert.equal(isPurple(c), false, c);
  assert.equal(livingValue("1px solid #e9c46a"), null);
  assert.match(livingValue("linear-gradient(#e9c46a,#2a1458)"), /^linear-gradient\(#e9c46a,hsl\(from #2a1458 calc\(var\(--vs-target, 280\)/);
});

test("the build keeps every original color first and adds the living copy after it", async () => {
  const css = ".a{--side:#2a1458;color:#2a1458;border:1px solid #e9c46a}.cap-x{color:#2a1458}.studio-helper-panel{background:#291b40}@keyframes k{from{color:#2a1458}}";
  const out = (await postcss([plugin()]).process(css, { from: "app/x.css" })).css;
  assert.match(out, /\.a\{--side:#2a1458;color:#2a1458;color:hsl\(from #2a1458 /);
  assert.match(out, /@supports \(color: hsl\(from red h s l\)\)\{\.a\{--side:hsl\(from #2a1458 /);
  assert.match(out, /border:1px solid #e9c46a/);
  assert.match(out, /\.cap-x\{color:#2a1458\}/, "lyric caption styles never change");
  assert.match(out, /\.studio-helper-panel\{background:#291b40\}/);
  assert.match(out, /from\{color:#2a1458\}/);
  const skipped = (await postcss([plugin()]).process(".x{color:#2a1458}", { from: "app/lyric-caption-templates.css" })).css;
  assert.equal(skipped, ".x{color:#2a1458}");
});

test("the early script and the timer agree on the look", async () => {
  const { clockLook, earlyLookScript, readChoice, lookHoldMs, looks } = await import("../app/living-colors.ts");
  assert.equal(lookHoldMs, 120000);
  assert.deepEqual(looks.map(l => l.id), ["a", "b", "c"]);
  for (const now of [0, 119999, 120000, 240000, 360000, 1765800000000]) {
    const attrs = {};
    const ctx = { Date: { now: () => now }, document: { documentElement: { setAttribute: (k, v) => { attrs[k] = v; } } }, localStorage: { getItem: () => null }, window: {}, matchMedia: () => ({ matches: false }), Math };
    ctx.window = ctx;
    vm.runInNewContext(earlyLookScript, ctx);
    assert.equal(attrs["data-vs-look"], clockLook(now).id, String(now));
    assert.equal(clockLook(now).nextAt % lookHoldMs, 0);
  }
  const still = {}; vm.runInNewContext(earlyLookScript, { Date, Math, document: { documentElement: { setAttribute: (k, v) => { still[k] = v; } } }, localStorage: { getItem: () => null }, window: { matchMedia: () => ({ matches: true }) }, matchMedia: () => ({ matches: true }) });
  assert.equal(still["data-vs-look"], "a", "reduced motion keeps one look");
  const kept = {}; vm.runInNewContext(earlyLookScript, { Date, Math, document: { documentElement: { setAttribute: (k, v) => { kept[k] = v; } } }, localStorage: { getItem: () => "c" }, window: {}, matchMedia: () => ({ matches: false }) });
  assert.equal(kept["data-vs-look"], "c"); assert.equal(kept["data-vs-choice"], "c");
  assert.equal(readChoice("b"), "b"); assert.equal(readChoice("zzz"), "auto");
});

test("the looks are wired into every page and Settings", () => {
  const layout = readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");
  assert.match(layout, /import "\.\/living-colors\.css";/);
  assert.match(layout, /earlyLookScript/);
  assert.match(layout, /<LivingColors\/>/);
  assert.match(readFileSync(new URL("../app/studio.tsx", import.meta.url), "utf8"), /modal==="connections"&&<LookSetting\/>/);
  assert.match(readFileSync(new URL("../postcss.config.mjs", import.meta.url), "utf8"), /living-colors-postcss\.mjs/);
  const css = readFileSync(new URL("../app/living-colors.css", import.meta.url), "utf8");
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /transition: --vs-target 10s/);
});
