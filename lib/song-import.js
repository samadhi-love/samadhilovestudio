// Bring finished songs into the Player from download links (Samadhi, Dec 17 2026), e.g. his chosen Suno versions.
// Used by the owner area's "Import songs" button (which runs inside the LIVE site, so the songs land in the live
// catalogue) and by scripts/import-songs.mjs. Same checks and storage as an owner upload; a song already brought
// in (same key) is never added twice; nothing is deleted or replaced.
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { uploadSongs, refreshSongs } from "./songs.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const IMPORT_DIR = path.join(root, "scripts", "imports");

export async function importLists() {
  try { return (await readdir(IMPORT_DIR)).filter((f) => /^[a-z0-9-]+\.json$/.test(f)).sort(); } catch { return []; }
}
export async function readImportList(name) {
  if (!/^[a-z0-9-]+\.json$/.test(String(name || ""))) throw new Error("Unknown import list.");
  const list = JSON.parse(await readFile(path.join(IMPORT_DIR, name), "utf8"));
  if (!Array.isArray(list) || !list.length) throw new Error("That import list is empty.");
  return list;
}

export async function importSongs(list, log = () => {}) {
  const lines = [];
  const say = (t) => { lines.push(t); log(t); };
  let added = 0, already = 0, failed = 0;
  for (const s of list) {
    const label = `${s.title || "(no title)"}`;
    try {
      if (!/^[A-Za-z0-9_-]{8,100}$/.test(String(s.key || ""))) throw new Error("missing or invalid key");
      const state = await refreshSongs({ force: true });
      if (state.songs.some((x) => x.uploadKey === s.key)) { say(`= ${label}: already in the Player`); already++; continue; }
      if (!/^https:\/\//.test(String(s.url || "")) && !/^http:\/\/localhost[:/]/.test(String(s.url || ""))) throw new Error("the link must start with https://");
      const res = await fetch(s.url, { redirect: "follow" });
      if (!res.ok) throw new Error(`download answered ${res.status}${res.status === 403 ? " (the link has probably expired; ask Claude for fresh links)" : ""}`);
      const bytes = Buffer.from(await res.arrayBuffer());
      const files = { audio: [{ filename: `${s.title}.mp3`, bytes }] };
      if (s.cover) {
        const coverPath = path.resolve(root, s.cover);
        if (!coverPath.startsWith(path.join(root, "public") + path.sep)) throw new Error("the cover must be a picture inside public/");
        files.cover = [{ filename: path.basename(coverPath), bytes: await readFile(coverPath) }];
      }
      const [song] = await uploadSongs({ title: s.title, genre: s.genre, lyrics: s.lyrics || "", note: s.note || "", uploadKey: s.key }, files);
      say(`+ ${label}: added (${Math.round(bytes.length / 1024)} KB, song id ${song.id})`);
      added++;
    } catch (err) {
      say(`! ${label}: NOT added — ${err.message}`);
      failed++;
    }
  }
  say(`Done: ${added} added, ${already} already there, ${failed} not added.`);
  return { added, already, failed, lines };
}
