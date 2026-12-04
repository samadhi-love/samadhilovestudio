// "Last updated" dates for the site map. lib/lastmod.json keeps, for each address, a fingerprint of its
// content and the day that content last changed. Run `node scripts/update-lastmod.js` after changing content
// (a test checks that it is up to date). An address whose content changed but was not recorded shows today.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

let saved = {};
try { saved = JSON.parse(readFileSync(new URL("./lastmod.json", import.meta.url), "utf8")); } catch { saved = {}; }

export const today = () => new Date().toISOString().slice(0, 10);
export const fingerprint = (text) => createHash("sha1").update(String(text)).digest("hex").slice(0, 12);
export function lastModFor(path, content) {
  const r = saved[path];
  return r && r.h === fingerprint(content) ? r.d : today();
}
export function savedLastMod() { return saved; }
