/**
 * Writer check (19 Dec 2026, approved by Samadhi): 8 different ideas through the real Studio Songwriter (Claude),
 * one request each, no music made. Run in the Replit shell, where the Claude key lives:
 *   ./node_modules/.bin/esbuild scripts/checks/writer-check.ts --bundle --platform=node --format=esm --outfile=/tmp/wc.mjs --alias:cloudflare:workers=./scripts/checks/cf-env.ts && node /tmp/wc.mjs > out.json
 * The fal backup writer is turned off here so every result shows Claude's own work.
 */
import { writeStudioLyrics } from "../../app/server/songwriter";
import { resolveLanguage, singingDirection } from "../../app/music-language";

const cases = [
  { name: "Arabic Levantine father-daughter", description: "A warm Arabic pop song from a father to his daughter about always being her light", language: "ar", dialect: "ar-LB", seconds: 180, genres: "Arabic pop, acoustic ballad", voice: "warm male lead" },
  { name: "R&B duet", description: "Two lovers who lost each other in a busy city and find their way back", language: "en", dialect: "", seconds: 200, genres: "R&B, soul", voice: "male and female duet" },
  { name: "Lebanese Dabke wedding", description: "A joyful Lebanese wedding dabke for the bride and groom's first dance", language: "ar", dialect: "ar-LB", seconds: 150, genres: "Lebanese Dabke, Arabic pop", voice: "festive male lead with group chant" },
  { name: "Clean hip-hop", description: "A clean, confident hip-hop song about a kid from a small town who never gave up", language: "en", dialect: "", seconds: 160, genres: "hip-hop, boom bap", voice: "male rapper with a sung hook" },
  { name: "Meditation", description: "A slow meditative song about breathing, stillness and inner peace", language: "en", dialect: "", seconds: 240, genres: "ambient, meditative", voice: "soft female voice" },
  { name: "TikTok hook", description: "A catchy 30-second TikTok hook about Monday morning energy", language: "en", dialect: "", seconds: 30, genres: "pop, dance", voice: "bright female voice" },
  { name: "Kids song", description: "A happy song for young kids about brushing teeth before bed", language: "en", dialect: "", seconds: 90, genres: "kids pop", voice: "cheerful female voice" },
  { name: "Spanish reggaeton", description: "A summer beach love song", language: "es", dialect: "", seconds: 150, genres: "reggaeton, Latin pop", voice: "male lead" },
];

const lineIssues = (lyrics: string) => {
  const lines = lyrics.split("\n").map(l => l.trim()).filter(Boolean);
  const headings = lines.filter(l => /^\[.+\]$/.test(l));
  const sung = lines.filter(l => !/^\[.+\]$/.test(l));
  return {
    sections: headings.length, sungLines: sung.length,
    tooLong: sung.filter(l => l.length > 60).length,
    hasChorus: headings.some(h => /chorus|hook/i.test(h)),
    repeatedHook: (() => { const counts = new Map<string, number>(); for (const l of sung) counts.set(l.toLowerCase(), (counts.get(l.toLowerCase()) ?? 0) + 1); return [...counts.values()].some(n => n >= 2); })(),
    cliches: sung.filter(l => /heart of gold|fire burning|together forever|end of time|you complete me/i.test(l)).length,
    samadhi: /samadhi/i.test(lyrics),
  };
};

const out = [];
for (const c of cases) {
  const started = Date.now();
  try {
    const profile = resolveLanguage({ language: c.language, dialect: c.dialect, selected: true } as Parameters<typeof resolveLanguage>[0], "", c.description);
    const result = await writeStudioLyrics({ description: c.description, singing: singingDirection(profile), duration: c.seconds, voice: c.voice, genres: c.genres }, { falKey: "" });
    out.push({ ...c, ok: true, writer: result.writer, seconds_taken: Math.round((Date.now() - started) / 1000), title: result.title ?? "", musicPrompt: result.musicPrompt ?? "", promptLength: (result.musicPrompt ?? "").length, checks: lineIssues(result.lyrics), lyrics: result.lyrics });
  } catch (error) {
    out.push({ ...c, ok: false, error: error instanceof Error ? error.message : String(error) });
  }
  console.error(`${c.name}: done`);
}
console.log(JSON.stringify(out, null, 1));
