// The page pictures (Samadhi, Dec 9 2026): 208 realistic pictures made with Grok Imagine for the teaching pages
// that had none, numbered 001-208 in scripts/page-pictures.json. Samadhi saw them all and said to place them.
// Each one sits at the top of its own page, frameless, its edges fading softly into the page ("the least frame
// the better"). A picture shows only if its file is really there, so a missing file never breaks a page.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const list = JSON.parse(readFileSync(path.join(root, "scripts", "page-pictures.json"), "utf8")).pictures;
const bySlug = new Map(list.map((p) => [p.slug, p]));
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// { src, small, alt } for a teaching's page picture, or null.
// Held back: the Names of God pages keep their rule "No images of God; no images of any prophet. Light,
// geometry and calligraphy only" (lib/names.js, Nov 27 2026). Pictures 013-022 wait unless Samadhi asks for them.
const HELD = new Set(list.filter((p) => p.slug === "the-names-of-god" || /^the-names-of-|^the-way-and-its-names-in-taoism$/.test(p.slug)).map((p) => p.slug));

export function pagePictureFor(slug) {
  const p = bySlug.get(slug);
  if (!p || HELD.has(slug)) return null;
  const num = String(p.n).padStart(3, "0");
  const src = `candidates/page-pictures/${num}.jpg`;
  if (!existsSync(path.join(root, "public", src))) return null;
  const small = `candidates/page-pictures/${num}.w960.jpg`;
  return { src: `/${src}`, small: existsSync(path.join(root, "public", small)) ? `/${small}` : `/${src}`, alt: `${p.title.split(":")[0]}: artwork for SAMADHI LOVE` };
}

export function pagePictureHtml(slug) {
  const p = pagePictureFor(slug);
  if (!p) return "";
  return `<figure class="blend-pic"><img src="${esc(p.small)}" srcset="${esc(p.small)} 960w, ${esc(p.src)} 2048w" sizes="(max-width: 800px) 100vw, 760px" width="960" height="540" alt="${esc(p.alt)}" decoding="async"></figure>`;
}
