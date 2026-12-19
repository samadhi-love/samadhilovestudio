// Dec 15 2026: Helper's server route imported lists from a "use client" file and crashed in production.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
test("server-side Helper code never imports from a client file", () => {
  for (const file of ["../app/helper/helper-core.ts", "../app/api/studio/helper/route.ts", "../app/music-video-choices.ts", "../app/helper/director-core.ts", "../app/api/studio/director/route.ts"]) {
    const src = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.doesNotMatch(src, /^"use client"/m, file);
    for (const [, from] of src.matchAll(/from\s+"([^"]+)"/g)) {
      if (!from.startsWith(".")) continue;
      const target = new URL(file.replace(/[^/]+$/, "") + from, import.meta.url);
      let text = "";
      for (const ext of [".ts", ".tsx", "/index.ts"]) { try { text = readFileSync(new URL(target.href + ext), "utf8"); break; } catch {} }
      assert.doesNotMatch(text, /^\s*"use client"/, `${file} imports client file ${from}`);
    }
  }
});
