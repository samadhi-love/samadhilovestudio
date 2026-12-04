// Records today's date for every address whose content changed since the last run. Run after content edits.
import { writeFileSync } from "node:fs";
import { sitemapPaths, contentFor } from "../lib/pages.js";
import { fingerprint, savedLastMod, today } from "../lib/lastmod.js";
const saved = savedLastMod(), out = {};
let changed = 0;
for (const p of sitemapPaths()) {
  const h = fingerprint(contentFor(p));
  if (saved[p] && saved[p].h === h) out[p] = saved[p]; else { out[p] = { h, d: today() }; changed++; }
}
writeFileSync(new URL("../lib/lastmod.json", import.meta.url), JSON.stringify(out, null, 0).replace(/},"/g, '},\n"') + "\n");
console.log(`${Object.keys(out).length} addresses, ${changed} updated.`);
