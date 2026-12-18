/**
 * Paid Songwriter test (approved 18 Dec 2026, about $1): the same six song ideas to the Studio Songwriter (Claude)
 * and to the old fal writer (Gemini 2.5 Flash). Uses the Studio's own writer code. Keys come from the environment.
 */
import { writeFileSync } from "node:fs";
import { writeWithClaude } from "../../app/server/songwriter";
import { writeFalLyrics, type FalClient } from "../../app/server/fal-music";
import { lyricQualityIssues } from "../../app/server/songwriter";
import { resolveLanguage, singingDirection } from "../../app/music-language";

const out = process.argv[2] ?? "/tmp/writer.json";
const claudeKey = (process.env.ANTHROPIC_API_KEY ?? "").trim();
const falKey = (process.env.FAL_KEY ?? process.env.Fal_Key ?? "").trim();
const briefs = [
  { id: 1, description: "A summer road trip with best friends, windows down, feeling free before everyone moves to different cities", genres: "upbeat pop rock, 120 BPM", voice: "bright female lead", language: "en", dialect: "" },
  { id: 2, description: "A son far from home remembering his mother's kitchen and the mountains of his village in Lebanon", genres: "modern Lebanese pop ballad, oud and strings", voice: "warm male lead", language: "ar", dialect: "ar-LB" },
  { id: 3, description: "Coming up from nothing, working night shifts, proving the doubters wrong, staying humble", genres: "clean hip-hop, 90 BPM, hard 808s", voice: "confident male rapper", language: "en", dialect: "" },
  { id: 4, description: "Finding peace after a hard year; breathing, letting go, light coming back", genres: "gentle acoustic soul, piano", voice: "soft female", language: "en", dialect: "" },
  { id: 5, description: "Two strangers dancing at a wedding and falling in love by the end of the night", genres: "Latin pop, reggaeton beat", voice: "male and female duet", language: "es", dialect: "" },
  { id: 6, description: "Small-town Friday night football, the whole town cheering, old friends in the stands", genres: "modern country, banjo and electric guitar", voice: "male country lead", language: "en", dialect: "" },
];
const falApi: FalClient = {
  request: ((key: string, path: string, init: RequestInit = {}) => fetch("https://queue.fal.run" + path, { ...init, headers: { ...(init.headers as object), Authorization: "Key " + key, "Content-Type": "application/json" } })) as never,
  media: fetch as never, wait: ms => new Promise(r => setTimeout(r, ms)), now: () => Date.now(),
};
const results: object[] = [];
for (const b of briefs) {
  const profile = resolveLanguage({ language: b.language as never, dialect: b.dialect as never, selected: true }, "", b.description);
  const input = { description: b.description, singing: singingDirection(profile), duration: 180, genres: b.genres, voice: b.voice };
  for (const writer of ["claude", "fal"] as const) {
    const started = Date.now();
    try {
      const r = writer === "claude" ? await writeWithClaude(claudeKey, input, fetch, { model: "claude-sonnet-5-5" }) : { lyrics: await writeFalLyrics(falKey, input, falApi), writer: "fal" as const };
      results.push({ brief: b.id, writer, seconds: Math.round((Date.now() - started) / 1000), issues: lyricQualityIssues(r.lyrics, 180), lines: r.lyrics.split("\n").filter(l => l.trim() && !/^\[/.test(l.trim())).length, ...r });
    } catch (e) { results.push({ brief: b.id, writer, error: String(e instanceof Error ? e.message : e).slice(0, 300) }); }
    writeFileSync(out, JSON.stringify({ briefs, results }, null, 1));
    console.log(b.id, writer, "done");
  }
}
console.log("writer test done");
