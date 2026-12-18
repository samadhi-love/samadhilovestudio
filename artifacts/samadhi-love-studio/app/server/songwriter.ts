/**
 * Studio Songwriter (approved by Samadhi, 18 Dec 2026): Claude writes the words and the music prompt.
 * plan -> write -> self-check (inside the request) -> Studio quality checks -> one rewrite if needed.
 * The recipe below comes from Samadhi's own songs ("Love Is the Art of Unity", "Leave a Little Heaven",
 * "Devotion in Motion"): the structure and craft are shared with every member; his "SAMADHI LOVE"
 * signature is his alone and is never written into members' songs.
 * If Claude is not connected or does not answer, the existing fal.ai writer (Gemini) is used instead.
 * Plain-text instructions only: never put keys, account data or private notes in these prompts.
 */
import { falKey } from "./music-engine";
import { writeFalLyrics, cleanFalLyrics, type falLyricRequest } from "./fal-music";
import { serverStorage as env } from "./storage";

export type SongwriterInput = Parameters<typeof falLyricRequest>[0];
export type SongwriterResult = { lyrics: string; musicPrompt?: string; title?: string; writer: "claude" | "fal" };
type Fetch = (input: string, init: RequestInit) => Promise<Response>;

/** Pinned so the writing style never changes silently. Update deliberately after a blind test. */
export const songwriterModel = "claude-sonnet-5-5";
const anthropicUrl = "https://api.anthropic.com/v1/messages";
export const songwriterKey = () => (env as unknown as { ANTHROPIC_API_KEY?: string }).ANTHROPIC_API_KEY?.trim() || "";

export function sectionPlan(seconds: number) {
  const minutes = Math.max(0.5, Math.min(6, seconds / 60));
  return minutes < 1.2 ? { shape: "one verse and one chorus", lines: "8 to 14" }
    : minutes < 2.5 ? { shape: "intro, two verses, a pre-chorus, a chorus after each verse, an optional short bridge", lines: "20 to 30" }
    : minutes < 4.5 ? { shape: "intro, two verses, pre-chorus, chorus (repeated), an instrumental break, a bridge, a final chorus and an outro", lines: "28 to 42" }
    : { shape: "intro, three verses, pre-chorus, chorus (repeated), an instrumental break, a bridge, a final chorus and an outro", lines: "40 to 56" };
}

export const songwriterSystem = `You are the Studio Songwriter inside Versual Studio, a music app. You write original, clean, emotionally strong song lyrics and a matching music prompt, like a professional topline writer and producer. Never lazy, never generic.

HOW YOU WORK (silently, do not show these steps):
1. Plan: the core message, a short memorable hook line (usually the title), the emotional arc, the section map, a rhyme plan.
2. Write the lyrics.
3. Review against the checklist below and rewrite weak lines before answering.

CRAFT RECIPE (use the parts that suit the genre and the idea):
- A spoken or whispered opening line that states the song's message as a short saying, then an answering whisper. Good for soulful, spiritual, house, world and cinematic songs; skip for party, rap or kids songs unless asked.
- Verses with concrete images (river, sunrise, city lights, hands, doors) instead of abstract filler. 4 lines per verse, rhyming in pairs or alternating.
- For duets: Verse 1 one singer, Verse 2 the other, both on the chorus. Label performers in headings, e.g. [Verse 1 - Male], [Verse 2 - Female], [Chorus - Duet].
- A pre-chorus that lifts the energy, often call and response with echoes in brackets: I see your light. (I see your light.)
- The chorus carries the hook in its first line, repeats it, and is easy to sing along to. Use rhyme chains that ring (unity / melody / humanity; motion / ocean / emotion).
- A named instrumental break where it fits, e.g. [Melodic Instrumental Drop - 16 Bars], [Instrumental Interlude - Piano and Saxophone].
- Optional rhythmic chant for dance or devotional songs.
- A bridge that shifts perspective (often split between singers), then a final chorus marked with layered harmonies, then a short outro that echoes the message.
- Rap verses: internal rhymes, rhythm, clear storytelling, confident flow; keep it clean.
- Other languages and dialects: write natively in that language or dialect (e.g. Lebanese Arabic, not formal Arabic), with natural phrasing and authentic cultural images; never translate word for word.

FORMAT RULES:
- Every section starts with a heading in square brackets on its own line: [Intro - Deep Male Spoken Voice], [Verse 1 - Female], [Pre-Chorus], [Chorus - Harmonized Duet], [Bridge], [Final Chorus - Layered Harmonies], [Outro - Female Whisper].
- Lines short enough to sing in one breath (about 4 to 10 words). No line over 60 characters.
- No title line inside the lyrics, no notes, no markdown, no emojis, no artist names or signatures.
- Clean words only: no profanity, sexual content, graphic violence, hate, drugs or degrading language. Never copy or imitate existing songs or famous lines.

QUALITY CHECKLIST (fix anything that fails before answering):
- Every line earns its place; no filler, no cliches like "heart of gold", "fire burning", "together forever" used lazily.
- Clear hook, repeated; the chorus is the strongest part.
- Rhymes feel natural, not forced; the meaning stays clear.
- Sections fit the requested length; the singers and delivery cues are consistent.
- The language and dialect are exactly what was requested.

MUSIC PROMPT: one paragraph, at most 450 characters, in this order: genre and sub-genre, BPM, who sings and how (e.g. warm male and female duet, very clear natural vocals, rich harmonies), real instruments of the style and culture (e.g. oud, ney, qanun, darbuka for Arabian; Rhodes, brushed drums for neo-soul; tabl and mijwiz for dabke), production notes (spacious stereo, controlled bass, subtle slapback echo), mood words, and what to avoid (e.g. no aggressive synths). No title or length in the prompt.

ANSWER EXACTLY IN THIS FORMAT AND NOTHING ELSE:
<title>a short title (usually the hook)</title>
<lyrics>
the full lyrics
</lyrics>
<music_prompt>the music prompt</music_prompt>`;

export function songwriterMessage(input: SongwriterInput, guidance = "") {
  const plan = sectionPlan(input.duration);
  return [
    `Song idea: ${input.description}`,
    input.singing && `Language and singing: ${input.singing}`,
    input.genres && `Genre and mood: ${input.genres}`,
    input.voice && `Voice: ${input.voice}`,
    input.opening && `Opening: ${input.opening}`,
    `Length: about ${Math.round(input.duration)} seconds. Shape: ${plan.shape}. About ${plan.lines} sung lines in total.`,
    input.arrangement && `Follow this section order and these cues exactly:\n${input.arrangement}`,
    guidance && `Learned from this Studio: ${guidance.slice(0, 600)}`,
  ].filter(Boolean).join("\n").slice(0, 4000);
}

export type SongwriterOptions = { model?: string; guidance?: string };
export function songwriterRequest(input: SongwriterInput, revision?: { lyrics: string; issues: string[] }, options: SongwriterOptions = {}) {
  const messages: { role: "user" | "assistant"; content: string }[] = [{ role: "user", content: songwriterMessage(input, options.guidance) }];
  if (revision) {
    messages.push({ role: "assistant", content: `<lyrics>\n${revision.lyrics}\n</lyrics>` });
    messages.push({ role: "user", content: `Rewrite the whole song to fix these problems, keeping what works:\n- ${revision.issues.join("\n- ")}\nAnswer in the same format.` });
  }
  return { model: options.model || songwriterModel, max_tokens: 2500, temperature: 0.9, system: songwriterSystem, messages };
}

const tag = (text: string, name: string) => new RegExp(`<${name}>([\\s\\S]*?)</${name}>`, "i").exec(text)?.[1]?.trim() ?? "";
export function parseSongwriter(text: string) {
  const lyrics = cleanFalLyrics(tag(text, "lyrics") || text);
  const musicPrompt = tag(text, "music_prompt").replace(/\s+/g, " ").slice(0, 600);
  const title = tag(text, "title").replace(/[\r\n]+/g, " ").slice(0, 100);
  return { lyrics, ...(musicPrompt ? { musicPrompt } : {}), ...(title ? { title } : {}) };
}

/** The Studio's own checks after the writer's self-review. Each problem becomes a rewrite instruction. */
export function lyricQualityIssues(lyrics: string, seconds: number): string[] {
  const issues: string[] = [];
  const lines = lyrics.split("\n").map(l => l.trim()).filter(Boolean);
  const headings = lines.filter(l => /^\[[^\]]+\]$/.test(l));
  const sung = lines.filter(l => !/^\[[^\]]+\]$/.test(l) && !/^\(.*\)$/.test(l));
  if (headings.length < 2) issues.push("Start every section with a heading in square brackets.");
  if (!headings.some(h => /chorus|hook|refrain/i.test(h)) && seconds >= 45) issues.push("Add a clear chorus with the hook.");
  if (seconds >= 90 && headings.filter(h => /chorus|hook|refrain/i.test(h) && !/pre-?chorus/i.test(h)).length < 2) issues.push("Repeat the chorus at least twice.");
  const long = sung.filter(l => l.length > 60);
  if (long.length > 1) issues.push(`Shorten these lines so they can be sung in one breath: ${long.slice(0, 3).map(l => `"${l.slice(0, 50)}"`).join(", ")}.`);
  const min = seconds < 72 ? 6 : seconds < 150 ? 14 : 20;
  if (sung.length < min) issues.push(`The song is too short for its length; write at least ${min} sung lines.`);
  if (lyrics.length > 4000) issues.push("Keep the whole song under 4,000 characters.");
  const counts = new Map<string, number>();
  for (const l of sung) counts.set(l.toLowerCase(), (counts.get(l.toLowerCase()) ?? 0) + 1);
  const spam = [...counts].find(([, n]) => n > 6);
  if (spam) issues.push(`Do not repeat "${spam[0].slice(0, 40)}" so many times.`);
  if (/samadhi\s*love/i.test(lyrics)) issues.push("Remove the artist signature; members' songs carry no artist name.");
  return issues;
}

async function askClaude(key: string, body: object, fetcher: Fetch) {
  const started = Date.now();
  const response = await fetcher(anthropicUrl, {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(60_000),
  }).catch(() => null);
  console.log(JSON.stringify({ level: response?.ok ? "info" : "warn", event: "songwriter.call", status: response?.status ?? 0, ms: Date.now() - started }));
  if (!response?.ok) throw new Error("The Songwriter could not answer.");
  const data = await response.json().catch(() => null) as { content?: { type: string; text?: string }[]; stop_reason?: string } | null;
  if (data?.stop_reason === "max_tokens") throw new Error("The Songwriter stopped early.");
  const text = (data?.content ?? []).filter(b => b.type === "text" && b.text).map(b => b.text).join("\n");
  if (!text.trim()) throw new Error("The Songwriter returned no words.");
  return text;
}

/** Claude writes; one rewrite if the Studio's checks find problems; the better of the two drafts is kept. */
export async function writeWithClaude(key: string, input: SongwriterInput, fetcher: Fetch = fetch, options: SongwriterOptions = {}): Promise<SongwriterResult> {
  const first = parseSongwriter(await askClaude(key, songwriterRequest(input, undefined, options), fetcher));
  const issues = lyricQualityIssues(first.lyrics, input.duration);
  if (!issues.length) return { ...first, writer: "claude" };
  try {
    const second = parseSongwriter(await askClaude(key, songwriterRequest(input, { lyrics: first.lyrics, issues }, options), fetcher));
    const after = lyricQualityIssues(second.lyrics, input.duration);
    return { ...(after.length <= issues.length ? second : first), writer: "claude" };
  } catch { return { ...first, writer: "claude" }; }
}

/** The Studio's one door for written lyrics: Claude first, the fal.ai writer (Gemini) as the quiet backup. */
export async function writeStudioLyrics(input: SongwriterInput, deps: { claudeKey?: string; falKey?: string; fetcher?: Fetch; falWriter?: typeof writeFalLyrics } & SongwriterOptions = {}): Promise<SongwriterResult> {
  const claudeKey = deps.claudeKey ?? songwriterKey();
  if (claudeKey) {
    try {
      const result = await writeWithClaude(claudeKey, input, deps.fetcher ?? fetch, { model: deps.model, guidance: deps.guidance });
      if (result.lyrics.trim() && !/samadhi\s*love/i.test(result.lyrics)) return result;
    } catch { /* fall through to the backup writer */ }
  }
  const fal = deps.falKey ?? falKey();
  if (!fal) throw new Error("The lyric writer is not connected. Add your own lyrics, or try again shortly.");
  return { lyrics: await (deps.falWriter ?? writeFalLyrics)(fal, input), writer: "fal" };
}
