// Bring finished songs into the Player from download links (see lib/song-import.js). Note: run from the Replit
// Shell this writes to the WORKSPACE (development) catalogue; for the live site use the owner area's
// Songs → Import songs button, which runs inside the live site.
//   node scripts/import-songs.mjs scripts/imports/zodiac-batch-1.json
import { readFile } from "node:fs/promises";
import { importSongs } from "../lib/song-import.js";

const list = JSON.parse(await readFile(process.argv[2] || "", "utf8").catch(() => "null"));
if (!Array.isArray(list) || !list.length) { console.error("Give the path of a JSON list of songs."); process.exit(1); }
const { failed } = await importSongs(list, (t) => console.log(t));
process.exit(failed ? 2 : 0);
