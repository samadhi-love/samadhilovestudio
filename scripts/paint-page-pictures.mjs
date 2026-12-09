// Paints the missing page pictures for SAMADHI LOVE with Grok Imagine on fal.ai (approved by Samadhi, Dec 9 2026:
// a test of 5 first, then the rest). Realistic, the site's warm golden light, no text, nothing dark or childish.
//
//   FAL_KEY must be set in Replit Secrets.   Run:  node scripts/paint-page-pictures.mjs 1-5
//   To remake pictures already made (the old one is kept as NNN.v1.jpg):  node scripts/paint-page-pictures.mjs 13-22 --again
//
// The numbered prompts live in scripts/page-pictures.json (001 = the first page in the prompt doc).
// Pictures go to public/candidates/page-pictures/NNN.jpg and are listed in public/candidates/candidates.json
// under "page-pictures", so Samadhi sees them in "Choose your pictures" at /owner/choose. They are NOT placed
// on any page by this script: each one goes on its page only after Samadhi approves it.
// Nothing is deleted or replaced: a picture that already exists is skipped, so a second run never pays twice.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "public", "candidates");
const listFile = path.join(dir, "candidates.json");
const folder = "page-pictures";
const MODEL = "xai/grok-imagine-image";
const data = JSON.parse(readFileSync(path.join(root, "scripts", "page-pictures.json"), "utf8"));

const [from, to] = String(process.argv[2] || "").split("-").map((x) => parseInt(x, 10));
if (!from) { console.error("Say which numbers to paint, for example: node scripts/paint-page-pictures.mjs 1-5"); process.exit(1); }
const last = to || from;
const again = process.argv.includes("--again");

const key = process.env.FAL_KEY || process.env.FAL_API_KEY;
if (!key) { console.error("FAL_KEY is not set. Add your fal.ai key in Replit Secrets as FAL_KEY, then run this again."); process.exit(1); }

function readList() {
  if (!existsSync(listFile)) return { wrap: false, items: [] };
  const raw = JSON.parse(readFileSync(listFile, "utf8"));
  return Array.isArray(raw) ? { wrap: false, items: raw } : { wrap: true, raw, items: raw.images || [] };
}
function writeList(list) {
  const out = list.wrap ? { ...list.raw, images: list.items } : list.items;
  writeFileSync(listFile, JSON.stringify(out, null, 2) + "\n");
}
function smallCopy(full) {
  const small = full.replace(/\.jpg$/, ".w960.jpg");
  if (existsSync(small)) return;
  for (const cmd of ["magick", "convert"]) if (spawnSync(cmd, [full, "-resize", "960x", "-quality", "82", "-strip", small]).status === 0) return;
}
async function paint(prompt) {
  const res = await fetch(`https://fal.run/${MODEL}`, {
    method: "POST",
    headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: `${prompt} ${data.style}`, aspect_ratio: "16:9", resolution: "2k", num_images: 1, output_format: "jpeg" }),
  });
  if (!res.ok) throw new Error(`fal answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const url = (await res.json())?.images?.[0]?.url;
  if (!url) throw new Error("fal returned no picture");
  const img = await fetch(url);
  if (!img.ok) throw new Error(`could not download the picture (${img.status})`);
  return Buffer.from(await img.arrayBuffer());
}

mkdirSync(path.join(dir, folder), { recursive: true });
const list = readList();
let painted = 0, skipped = 0, failed = 0;
function remember(p, rel) {
  if (list.items.some((it) => String(it.file_path || it.file || "").replace(/^\/+|^public\//g, "") === rel)) return;
  list.items.push({ subject: "New page pictures (Grok Imagine), waiting for Samadhi's approval", subject_slug: folder, file_path: `public/${rel}`,
    title: `${String(p.n).padStart(3, "0")} · ${p.title} (for /teachings/${p.slug})`, artist_or_photographer: "Grok Imagine (xAI), made for SAMADHI LOVE",
    license_name: "Original AI artwork made for SAMADHI LOVE", license_link: "", commons_file_page_url: "", changes: "Made from the numbered prompt in scripts/page-pictures.json." });
  writeList(list); // saved after every picture, so a stopped run loses nothing
}
async function one(p) {
  const num = String(p.n).padStart(3, "0");
  const rel = `candidates/${folder}/${num}.jpg`;
  const full = path.join(root, "public", rel);
  if (existsSync(full) && again) { // --again: keep the old picture as NNN.v1.jpg and paint a new one
    for (const ext of [".jpg", ".w960.jpg"]) { const f = full.replace(/\.jpg$/, ext); if (existsSync(f)) renameSync(f, f.replace(/(\.w960)?\.jpg$/, ".v1$1.jpg")); }
  }
  if (existsSync(full)) { skipped++; smallCopy(full); remember(p, rel); return; }
  for (let attempt = 1; attempt <= 2; attempt++) {
    try { writeFileSync(full, await paint(p.prompt)); smallCopy(full); painted++; console.log(`painted ${num} ${p.title}`); remember(p, rel); return; }
    catch (err) { if (attempt === 2) { failed++; console.error(`could not paint ${num}: ${err.message}`); } }
  }
}
// Four at a time: about a quarter of the waiting.
const queue = data.pictures.filter((x) => x.n >= from && x.n <= last);
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await one(queue.shift()); }));
writeList(list);
console.log(`Done: ${painted} painted, ${skipped} already there, ${failed} failed.`);
