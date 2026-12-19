/**
 * Member song check (19 Dec 2026, approved by Samadhi): the members' ElevenLabs-first steps with the real services,
 * run in the Replit shell, without touching any account, credits or library:
 *   Claude (Studio Songwriter) writes words + sound -> the route's own songwriterSound filter -> ElevenLabs on the
 *   Studio plan key (STUDIO_MANAGED_ELEVENLABS_KEY). One request, no retries. The MP3 is saved to ../../.benchmark/.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { writeStudioLyrics } from "../../app/server/songwriter";
import { songwriterSound } from "../../app/api/studio/create/route";
import { resolveLanguage, singingDirection } from "../../app/music-language";
import { productionLyricChunks } from "../../app/lyric-style-cues";
import { elevenLabsRequest, musicModel } from "../../app/api/studio/elevenlabs/provider";

const idea = "A warm Arabic pop song from a father to his daughter about always being her light";
const seconds = 60, voice = "warm male lead";
const profile = resolveLanguage({ language: "ar", dialect: "ar-LB", selected: true } as Parameters<typeof resolveLanguage>[0], "", idea);
const wrote = await writeStudioLyrics({ description: idea, singing: singingDirection(profile), duration: seconds, voice, genres: "Arabic pop, acoustic ballad" }, { falKey: "" });
const sound = songwriterSound(wrote.musicPrompt);
const styles = ["Vocal direction: " + voice, singingDirection(profile), idea, sound].join("\n").split(/[,;\n]/).map(s => s.trim()).filter(Boolean).slice(0, 20);
const sections = productionLyricChunks(wrote.lyrics, true, false, []).slice(0, 4);
const each = Math.floor(seconds * 1000 / sections.length);
const plan = { chunks: sections.map(s => ({ text: /^\[/.test(s.text) ? s.text : "[Verse]\n" + s.text, duration_ms: each, positive_styles: styles, negative_styles: ["profanity", "off-key vocals", "robotic or synthetic-sounding voice", "muddy mix"] })) };
console.error(`Claude wrote "${wrote.title ?? ""}" (${wrote.writer}); sound hints: ${sound}`);
const key = (process.env.STUDIO_MANAGED_ELEVENLABS_KEY ?? "").trim();
if (!key) throw new Error("STUDIO_MANAGED_ELEVENLABS_KEY is not set in this shell.");
const response = await elevenLabsRequest(key, "music?output_format=mp3_44100_128", { model_id: musicModel, composition_plan: plan }, 300_000);
console.error("ElevenLabs answered", response.status, response.headers.get("content-type"));
if (!response.ok) { console.error((await response.text()).slice(0, 300)); process.exit(1); }
const audio = Buffer.from(await response.arrayBuffer());
mkdirSync("../../.benchmark", { recursive: true });
writeFileSync("../../.benchmark/member-song-check.mp3", audio);
writeFileSync("../../.benchmark/member-song-check.txt", `Title: ${wrote.title ?? ""}\nWriter: ${wrote.writer}\nClaude sound: ${wrote.musicPrompt ?? ""}\nStyle hints sent: ${styles.join(" | ")}\n\n${wrote.lyrics}\n`);
console.error(`Saved ${audio.length} bytes to .benchmark/member-song-check.mp3`);
