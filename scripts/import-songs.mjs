// Bring finished songs into the Player from download links (Samadhi, Dec 17 2026), for example Samadhi's
// chosen Suno versions for THE ZODIAC FREQUENCY. Run on the server (Replit Shell), where App Storage is:
//
//   node scripts/import-songs.mjs scripts/imports/zodiac-batch-1.json
//
// The list is JSON: [{ "key": "suno-<clip id>", "title": "...", "genre": "the-zodiac-frequency",
//   "url": "https://...mp3", "lyrics": "...", "note": "...", "cover": "public/images/zodiac/aries.webp" }]
// - Each song is saved exactly like an owner upload (same checks, same storage, MP3 kept as it is).
// - "key" makes it safe to run again: a song already brought in is never added twice.
// - Nothing is deleted or replaced. Songs in "The Zodiac Frequency" stay private until their sign is published.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { uploadSongs, refreshSongs } from "../lib/songs.js";

const list = JSON.parse(await readFile(process.argv[2] || "", "utf8").catch(() => "null"));
if (!Array.isArray(list) || !list.length) { console.error("Give the path of a JSON list of songs."); process.exit(1); }
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

let added = 0, already = 0, failed = 0;
for (const s of list) {
  const label = `${s.title || "(no title)"}`;
  try {
    if (!/^[A-Za-z0-9_-]{8,100}$/.test(String(s.key || ""))) throw new Error("missing or invalid key");
    const state = await refreshSongs({ force: true });
    if (state.songs.some((x) => x.uploadKey === s.key)) { console.log(`= ${label}: already in the Player`); already++; continue; }
    const res = await fetch(s.url, { redirect: "follow" });
    if (!res.ok) throw new Error(`download answered ${res.status}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    const files = { audio: [{ filename: `${s.title}.mp3`, bytes }] };
    if (s.cover) {
      const coverPath = path.resolve(root, s.cover);
      if (!coverPath.startsWith(path.join(root, "public") + path.sep)) throw new Error("the cover must be a picture inside public/");
      files.cover = [{ filename: path.basename(coverPath), bytes: await readFile(coverPath) }];
    }
    const [song] = await uploadSongs({ title: s.title, genre: s.genre, lyrics: s.lyrics || "", note: s.note || "", uploadKey: s.key }, files);
    console.log(`+ ${label}: added (${Math.round(bytes.length / 1024)} KB, song id ${song.id})`);
    added++;
  } catch (err) {
    console.log(`! ${label}: NOT added — ${err.message}`);
    failed++;
  }
}
console.log(`\nDone: ${added} added, ${already} already there, ${failed} not added.`);
process.exit(failed ? 2 : 0);
