/**
 * Paid music benchmark (approved by Samadhi 18 Dec 2026, budget ~$13 total; music part ~$7.10).
 * Same lyrics and style to three engines, 1 take each, 2:00 where the engine allows it:
 *   A) ACE-Step 1.5 on fal (members' main engine)  B) MiniMax Music 2.6 on fal (members' backup)
 *   C) ElevenLabs music_v2_5 on the owner's own plan (owner-only reference)
 * Uses the Studio's own request builders. Keys are read from the environment and never printed.
 * Output: <out>/audio/*.mp3 (blind names), <out>/results.json (private key to the blind names).
 */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { falSongInput } from "../../app/server/fal-music";
import { minimaxSongInput } from "../../app/server/minimax-music";
import { polishChunks } from "../../app/music-quality";
import { vocalStyles } from "../../app/vocal-matching";
import { resolveLanguage, languageStyles, singingDirection, musicDialects } from "../../app/music-language";
import { applyChunkStyleCues, fitSections, maxEngineSections, notationStyles, productionLyricChunks } from "../../app/lyric-style-cues";
import { performanceWeight, songOpenings } from "../../app/song-opening";
import { productionPolish } from "../../app/production-polish";

type Test = { n: number; title: string; style: string; vocals: string; lyrics: string; language: string; dialect: string; instrumental: boolean };
const out = process.argv[2] ?? "/tmp/bench-out";
const tests: Test[] = JSON.parse(readFileSync(process.argv[3] ?? "tests.json", "utf8"));
const only = (process.env.BENCH_ONLY ?? "ace,minimax,elevenlabs").split(",");
const duration = 120;
mkdirSync(out + "/audio", { recursive: true });
const falKey = (process.env.FAL_KEY ?? process.env.Fal_Key ?? process.env.Fal_key ?? "").trim();
const elKey = (process.env.ELEVENLABS_API_KEY ?? "").trim();
const resultsFile = out + "/results.json";
const results: Record<string, unknown>[] = existsSync(resultsFile) ? JSON.parse(readFileSync(resultsFile, "utf8")) : [];
const save = () => writeFileSync(resultsFile, JSON.stringify(results, null, 1));
const log = (...a: unknown[]) => console.log(new Date().toISOString().slice(11, 19), ...a);
const done = (n: number, engine: string) => results.some(r => r.test === n && r.engine === engine && r.file);

// Blind names: a fixed shuffle per song so A/B/C never always means the same engine.
const letters = ["A", "B", "C"], engines = ["ace", "minimax", "elevenlabs"];
const blind = (n: number, engine: string) => { const shift = (n * 7) % 3; return letters[(engines.indexOf(engine) + shift) % 3]; };

function profile(t: Test) {
  return resolveLanguage({ language: t.language as never, dialect: t.dialect as never, selected: true }, t.lyrics, t.style);
}

async function falRun(endpoint: string, queue: string, input: object) {
  const headers = { Authorization: "Key " + falKey, "Content-Type": "application/json" };
  const submit = await fetch("https://queue.fal.run/" + endpoint, { method: "POST", headers, body: JSON.stringify(input) });
  if (!submit.ok) throw new Error("fal submit " + submit.status + " " + (await submit.text()).slice(0, 300));
  const { request_id } = await submit.json() as { request_id: string };
  const started = Date.now();
  for (;;) {
    await new Promise(r => setTimeout(r, 5000));
    const s = await fetch(`https://queue.fal.run/${queue}/requests/${request_id}/status`, { headers });
    const st = await s.json() as { status?: string };
    if (st.status === "COMPLETED") break;
    if (Date.now() - started > 15 * 60_000) throw new Error("fal timeout " + request_id);
  }
  const r = await fetch(`https://queue.fal.run/${queue}/requests/${request_id}`, { headers });
  if (!r.ok) throw new Error("fal result " + r.status + " " + (await r.text()).slice(0, 300));
  const body = await r.json() as { audio?: { url: string }; audios?: { audio: { url: string } }[] };
  const url = body.audio?.url ?? body.audios?.[0]?.audio.url;
  if (!url) throw new Error("fal: no audio in result");
  return { url, seconds: (Date.now() - started) / 1000, request_id };
}

function aceInput(t: Test) {
  const p = profile(t);
  return falSongInput({ prompt: t.style, lyrics: t.instrumental ? "" : t.lyrics, voice: t.instrumental ? "" : t.vocals, genres: "", instruments: "", arrangement: t.instrumental ? t.lyrics : "",
    duration, language: p.resolved, dialect: p.dialect ? musicDialects[p.dialect as keyof typeof musicDialects] : undefined, instrumental: t.instrumental, versions: 1 });
}

// Same as the Studio's create route (lyricChunks + chunkDurations + polish), for songs with supplied lyrics.
function chunkDurations(weights: number[], total: number) {
  let remaining = total, remainingWeight = weights.reduce((s, w) => s + w, 0);
  return weights.map((weight, index) => {
    const after = weights.length - index - 1;
    const ideal = remainingWeight ? Math.round(remaining * weight / remainingWeight) : remaining;
    const ms = Math.min(120000, remaining - 3000 * after, Math.max(3000, remaining - 120000 * after, ideal));
    remaining -= ms; remainingWeight -= weight; return ms;
  });
}
function elevenLabsBody(t: Test) {
  const p = profile(t), durationMs = duration * 1000;
  if (t.instrumental) return { modelId: "music_v2_5", prompt: [songOpenings.auto.direction, t.style, t.lyrics, "Production: " + productionPolish + "."].filter(Boolean).join("\n"), musicLengthMs: durationMs, forceInstrumental: true };
  const direction = ["Vocal direction: " + t.vocals, singingDirection(p), t.style, "Production: " + productionPolish + ".", "Clean, uplifting original lyrics."].filter(Boolean).join("\n");
  const parsed = productionLyricChunks(t.lyrics, true, false, undefined);
  const sections = fitSections(parsed, Math.min(maxEngineSections, Math.floor(durationMs / 3000)))!;
  const count = Math.max(sections.length, Math.ceil(durationMs / 120000));
  const positive = direction.split(/[,;\n]/).map(s => s.trim()).filter(Boolean).slice(0, 20);
  const lengths = chunkDurations(Array.from({ length: count }, (_, i) => sections[i] ? performanceWeight(sections[i].text) : 0), durationMs);
  let chunks = lengths.map((duration_ms, i) => ({
    text: sections[i] ? (/^\[/.test(sections[i].text) ? sections[i].text : "[Verse]\n" + sections[i].text) : "[Instrumental outro]",
    duration_ms, positive_styles: [...(sections[i]?.genre ? [sections[i].genre!] : []), ...notationStyles(sections[i]?.directions ?? []), ...positive].slice(0, 20),
    negative_styles: ["profanity", "sexually explicit lyrics", "graphic violence", "hateful or degrading language", "off-key vocals", "robotic or synthetic-sounding voice", "mumbled or slurred lyrics", "muddy mix"],
    context_adherence: "high",
  }));
  chunks = applyChunkStyleCues(chunks, true, undefined) as typeof chunks;
  chunks = languageStyles(vocalStyles(chunks, t.vocals), p) as typeof chunks;
  chunks = polishChunks(chunks as never) as typeof chunks;
  const camel = (v: unknown): unknown => Array.isArray(v) ? v.map(camel) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase()), camel(x)])) : v;
  return { modelId: "music_v2_5", compositionPlan: camel({ chunks }) };
}

function measure(file: string) {
  try {
    const probe = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration,bit_rate", "-of", "json", file]).toString());
    const loud = execFileSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"], { stdio: ["ignore", "ignore", "pipe"] }).toString();
    return { seconds: Number(Number(probe.format.duration).toFixed(1)), kbps: Math.round(Number(probe.format.bit_rate) / 1000),
      lufs: Number(/I:\s+(-?[\d.]+) LUFS/.exec(loud.split("Summary:")[1] ?? "")?.[1]), truePeak: Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(loud.split("Summary:")[1] ?? "")?.[1]) };
  } catch (e) { return { measureError: String(e).slice(0, 200) }; }
}
async function keep(t: Test, engine: string, bytes: Uint8Array, extra: object) {
  const name = `song${t.n}-${blind(t.n, engine)}.mp3`, path = `${out}/audio/${name}`;
  // Store everything as MP3 so files compare fairly and the listening page stays small.
  const raw = path + ".src";
  writeFileSync(raw, bytes);
  execFileSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", "-i", raw, "-codec:a", "libmp3lame", "-b:a", "192k", path]);
  execFileSync("rm", ["-f", raw]);
  results.push({ test: t.n, title: t.title, engine, blind: blind(t.n, engine), file: "audio/" + name, ...extra, ...measure(path) });
  save(); log("saved", name, engine);
}
async function fail(t: Test, engine: string, error: unknown) {
  results.push({ test: t.n, title: t.title, engine, error: String(error instanceof Error ? error.message : error).slice(0, 400) });
  save(); log("FAILED", t.n, engine, String(error).slice(0, 200));
}

async function runFal(t: Test, engine: "ace" | "minimax") {
  if (done(t.n, engine)) return;
  try {
    const ace = aceInput(t);
    const r = engine === "ace" ? await falRun("fal-ai/ace-step-1.5", "fal-ai/ace-step-1.5", ace) : await falRun("fal-ai/minimax-music/v2.6", "fal-ai/minimax-music", minimaxSongInput(ace));
    const audio = new Uint8Array(await (await fetch(r.url)).arrayBuffer());
    await keep(t, engine, audio, { waitSeconds: Math.round(r.seconds), model: engine === "ace" ? "fal-ai/ace-step-1.5" : "fal-ai/minimax-music/v2.6", estCostUsd: engine === "ace" ? +(duration * 0.0003 * 2).toFixed(3) : 0.15 });
  } catch (e) { await fail(t, engine, e); }
}
async function runElevenLabs(t: Test, client: ElevenLabsClient) {
  if (done(t.n, "elevenlabs")) return;
  const started = Date.now();
  try {
    const stream = await client.music.compose({ ...(elevenLabsBody(t) as object), outputFormat: "mp3_44100_128" } as never);
    const audio = new Uint8Array(await new Response(stream as unknown as ReadableStream).arrayBuffer());
    await keep(t, "elevenlabs", audio, { waitSeconds: Math.round((Date.now() - started) / 1000), model: "music_v2_5", estCostUsd: null, planMinutes: duration / 60 });
  } catch (e) { await fail(t, "elevenlabs", e); }
}

if (process.env.BENCH_DRY) {
  for (const t of tests) {
    const ace = aceInput(t);
    console.log(JSON.stringify({ n: t.n, ace: { ...ace, lyrics: ace.lyrics.slice(0, 60) }, minimax: { ...minimaxSongInput(ace), lyrics: minimaxSongInput(ace).lyrics.slice(0, 120) }, el: JSON.stringify(elevenLabsBody(t)).slice(0, 700) }));
  }
  process.exit(0);
}
log("benchmark start", tests.length, "songs; engines:", only.join(","), "; fal key", falKey ? "present" : "MISSING", "; ElevenLabs key", elKey ? "present" : "MISSING");
const jobs: Promise<void>[] = [];
for (const t of tests) {
  if (only.includes("ace") && falKey) jobs.push(runFal(t, "ace"));
  if (only.includes("minimax") && falKey) jobs.push(runFal(t, "minimax"));
}
if (only.includes("elevenlabs") && elKey) {
  const client = new ElevenLabsClient({ apiKey: elKey, maxRetries: 0, timeoutInSeconds: 300 });
  jobs.push((async () => { for (const t of tests) await runElevenLabs(t, client); })());
}
await Promise.all(jobs);
log("benchmark done", results.filter(r => r.file).length, "files,", results.filter(r => r.error).length, "failures");
