// work/bench/writer-benchmark.ts
import { writeFileSync } from "node:fs";

// work/bench/cf-stub.js
var env = process.env;

// scripts/storage/retry.mjs
function temporaryFailure(error) {
  const status = error?.status ?? error?.statusCode ?? error?.$metadata?.httpStatusCode;
  if (status !== void 0) return status === 429 || status >= 500 && status <= 599;
  if (["TimeoutError", "NetworkError"].includes(error?.name)) return true;
  if (["ECONNRESET", "ECONNREFUSED", "ETIMEDOUT", "EAI_AGAIN", "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_SOCKET"].includes(error?.code)) return true;
  if (error?.name === "TypeError" && /fetch failed|network|failed to fetch|load failed/i.test(error.message ?? "")) return true;
  return error?.cause ? temporaryFailure(error.cause) : false;
}
var wait = (ms, signal) => new Promise((resolve, reject) => {
  const abort = () => {
    clearTimeout(timer);
    reject(signal.reason);
  };
  const timer = setTimeout(() => {
    signal?.removeEventListener("abort", abort);
    resolve();
  }, ms);
  if (signal?.aborted) abort();
  else signal?.addEventListener("abort", abort, { once: true });
});
async function retryRead(operation, { signal, sleep = wait, delays = [1e3, 3e3] } = {}) {
  for (let attempt = 0; ; attempt++) {
    signal?.throwIfAborted();
    try {
      const result = await operation();
      if (result && typeof result.status === "number" && (result.status === 429 || result.status >= 500 && result.status <= 599)) {
        let permanent = false;
        if (result.headers?.get("content-type")?.includes("json")) {
          const body = await result.clone().json().catch(() => null);
          const code = body?.detail?.status ?? body?.detail?.code ?? body?.error?.code ?? body?.code;
          permanent = /quota|credit|balance|permission|invalid|unauthori|subscription|payment/i.test(String(code ?? ""));
        }
        if (!permanent && attempt < delays.length) {
          await result.body?.cancel().catch(() => {
          });
          await sleep(delays[attempt], signal);
          continue;
        }
      }
      return result;
    } catch (error) {
      if (signal?.aborted || attempt >= delays.length || !temporaryFailure(error)) throw error;
      await sleep(delays[attempt], signal);
    }
  }
}
function readOnlySql(sql) {
  return /^\s*SELECT\b/i.test(sql) && !sql.replace(/;\s*$/, "").includes(";");
}

// app/server/storage-service.ts
var wrappers = /* @__PURE__ */ new WeakMap();
function statement(value, sql) {
  return new Proxy(value, { get(target, key) {
    const member = Reflect.get(target, key, target);
    if (typeof member !== "function") return member;
    if (key === "bind") return (...args) => statement(member.apply(target, args), sql);
    if (["all", "first", "raw"].includes(String(key)) && readOnlySql(sql))
      return (...args) => retryRead(() => member.apply(target, args));
    return member.bind(target);
  } });
}
function service(value, kind) {
  let wrapped = wrappers.get(value);
  if (!wrapped) {
    wrapped = new Proxy(value, { get(target, key) {
      const member = Reflect.get(target, key, target);
      if (typeof member === "function" && kind === "DB" && key === "prepare")
        return (sql) => statement(member.call(target, sql), sql);
      if (typeof member === "function" && kind === "BUCKET" && ["get", "head", "list", "checkAccess"].includes(String(key)))
        return (...args) => retryRead(() => member.apply(target, args));
      return typeof member === "function" ? member.bind(target) : member;
    } });
    wrappers.set(value, wrapped);
  }
  return wrapped;
}
function storageBindings(source) {
  return new Proxy(source, { get(target, key) {
    const value = Reflect.get(target, key, target);
    return (key === "DB" || key === "BUCKET") && value ? service(value, String(key)) : value;
  } });
}

// app/server/request-context.ts
import { AsyncLocalStorage } from "node:async_hooks";
var store = new AsyncLocalStorage();
var historySink = () => globalThis.__studioEventHistory;
function setEventHistory(sink) {
  globalThis.__studioEventHistory = sink;
}
var keep = /^(job\.(done|failed|unconfirmed)|provider\.call|caption\.sync|lyric-sync\.(problem|crash)|api\.failure|client\.crash|owner\.action)$/;
function logEvent(event, fields = {}, level = "info") {
  const context = store.getStore();
  const entry = {
    level,
    event,
    at: (/* @__PURE__ */ new Date()).toISOString(),
    requestId: context?.requestId,
    jobId: context?.jobId,
    route: context?.route,
    ...fields
  };
  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else console.log(line);
  if (keep.test(event) || event === "api.request" && Number(fields.status) >= 500) {
    try {
      void historySink()?.(entry)?.catch(() => {
      });
    } catch {
    }
  }
}

// app/server/event-store.ts
var KEEP_DAYS = 30;
function persisted(entry) {
  const event = String(entry.event ?? "");
  return /^(job\.(done|failed|unconfirmed)|provider\.call|caption\.sync|lyric-sync\.(problem|crash)|api\.failure|client\.crash|owner\.action)$/.test(event) || event === "api.request" && Number(entry.status) >= 500;
}
var core = /* @__PURE__ */ new Set(["level", "event", "at", "requestId", "jobId", "route", "ok", "status", "ms", "actor"]);
var writes = 0;
async function recordEvent(entry) {
  const DB = serverStorage.DB;
  if (!DB || !persisted(entry)) return false;
  const detail = {};
  for (const [key, value] of Object.entries(entry))
    if (!core.has(key) && value !== void 0 && ["string", "number", "boolean"].includes(typeof value))
      detail[key] = typeof value === "string" ? value.slice(0, 200) : value;
  const text = (value, max = 100) => typeof value === "string" ? value.slice(0, max) : null;
  const number = (value) => typeof value === "number" && Number.isFinite(value) ? Math.round(value) : null;
  try {
    await DB.prepare(`INSERT INTO studio_events(at,event,level,ok,status,ms,request_id,job_id,route,actor,detail)
      VALUES(?,?,?,?,?,?,?,?,?,?,?)`).bind(
      Date.parse(String(entry.at)) || Date.now(),
      text(entry.event, 60),
      entry.level === "error" ? "error" : "info",
      typeof entry.ok === "boolean" ? entry.ok ? 1 : 0 : null,
      number(entry.status),
      number(entry.ms),
      text(entry.requestId, 64),
      text(entry.jobId, 64),
      text(entry.route, 120),
      text(entry.actor, 120),
      JSON.stringify(detail).slice(0, 1e3)
    ).run();
    if (++writes % 50 === 1)
      await DB.prepare("DELETE FROM studio_events WHERE at < ?").bind(Date.now() - KEEP_DAYS * 864e5).run();
    return true;
  } catch {
    return false;
  }
}
setEventHistory(recordEvent);

// app/server/storage.ts
var serverStorage = storageBindings(env);

// app/server/provider-check-diagnostics.ts
import { AsyncLocalStorage as AsyncLocalStorage2 } from "node:async_hooks";
var active = new AsyncLocalStorage2();

// app/server/ai-provider.ts
async function observed(provider, step, method, send) {
  const started = Date.now();
  try {
    const response = await send();
    if (method !== "GET" && method !== "HEAD" || !response.ok) {
      let providerRequestId;
      if (provider === "fal.ai" && response.ok) try {
        const id = (await response.clone().json()).request_id;
        if (typeof id === "string" && /^[\w-]{1,128}$/.test(id)) providerRequestId = id;
      } catch {
      }
      if (provider === "ElevenLabs") providerRequestId = response.headers.get("request-id") ?? response.headers.get("x-request-id") ?? void 0;
      logEvent("provider.call", { provider, step, method, status: response.status, ok: response.ok, ms: Date.now() - started, providerRequestId }, response.ok ? "info" : "error");
    }
    return response;
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    logEvent("provider.call", { provider, step, method, ok: false, ms: Date.now() - started, errorType: name === "TimeoutError" ? "timeout" : name === "AbortError" ? "aborted" : "network" }, "error");
    throw error;
  }
}
function falRequest(key, path2, init = {}) {
  if (!key.trim()) throw new Error("Connect fal.ai before using ACE-Step.");
  const known = /^\/(?:fal-ai\/(?:ace-step-1\.5|whisper|minimax-music\/v\d{1,2}(?:\.\d{1,2})?|minimax-music(?=\/requests\/))|openrouter\/router)(?:\/requests\/[\w-]+(?:\/status)?)?$/.test(path2);
  const visualSubmit = /^\/fal-ai\/(?:nano-banana(?:\/edit)?|kling-video\/v2\.5-turbo\/pro\/(?:image|text)-to-video|creatify\/aurora)$/.test(path2);
  const visualQueue = /^\/fal-ai\/(?:nano-banana|kling-video|creatify)\/requests\/[\w-]+(?:\/status)?$/.test(path2);
  if (!known && !visualSubmit && !visualQueue)
    throw new Error("Unexpected fal destination.");
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Key ${key}`);
  headers.set("Content-Type", "application/json");
  const step = path2.replace(/^\/fal-ai\//, "").replace(/^\/openrouter\/router/, "lyrics").replace(/\/requests\/[\w-]+\/status$/, "/status").replace(/\/requests\/[\w-]+$/, "/result");
  const label = visualSubmit ? "visual/submit" : visualQueue ? "visual" + (path2.endsWith("/status") ? "/status" : "/result") : step === "ace-step-1.5" || step === "lyrics" ? step + "/submit" : step;
  const send = () => observed("fal.ai", label, (init.method ?? "GET").toUpperCase(), () => fetch(`https://queue.fal.run${path2}`, { ...init, headers, redirect: "manual" }));
  return !init.method || init.method === "GET" ? retryRead(send, { signal: init.signal ?? void 0 }) : send();
}
function falMediaRequest(value) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.port || !(url.hostname === "fal.media" || url.hostname.endsWith(".fal.media")))
    throw new Error("Unexpected fal media destination.");
  return retryRead(() => fetch(url.href, { redirect: "manual", signal: AbortSignal.timeout(6e4) }));
}

// app/server/fal-music.ts
var falMusicModel = "fal-ai/ace-step-1.5";
var path = "/" + falMusicModel;
var client = { request: falRequest, media: falMediaRequest, wait: (ms) => new Promise((r) => setTimeout(r, ms)), now: () => Date.now() };
var falLyricModel = "openrouter/router";
var falLyricWriter = "google/gemini-2.5-flash";
var lyricPath = "/" + falLyricModel;
function falLyricRequest(input) {
  const minutes = Math.max(0.5, Math.min(6, input.duration / 60));
  const sections = minutes < 1.2 ? "one verse and one chorus" : minutes < 2.5 ? "two verses, a chorus after each, and an optional short bridge" : minutes < 4.5 ? "two or three verses, a repeated chorus and a bridge" : "three verses, a repeated chorus, a bridge and a final chorus";
  const system_prompt = [
    "You write original, clean song lyrics for singers.",
    "Return ONLY the lyrics. No title line, no commentary, no notes, no markdown.",
    "Start every section with a heading in square brackets on its own line, such as [Verse 1], [Chorus], [Bridge], [Outro].",
    `Structure: ${sections}. Keep lines short and singable with natural breath spaces.`,
    "Never use profanity, sexual content, graphic violence, hate or degrading language. Do not copy existing songs."
  ].join("\n");
  const prompt = [
    input.singing,
    `Song idea: ${input.description}`,
    input.genres && `Genre and mood: ${input.genres}`,
    input.voice && `Voice: ${input.voice}`,
    input.opening && `Opening: ${input.opening}`,
    input.arrangement && `Follow this section order and these cues:
${input.arrangement}`
  ].filter(Boolean).join("\n").slice(0, 4e3);
  return { prompt, system_prompt, model: falLyricWriter, temperature: 0.9, max_tokens: 1500 };
}
function cleanFalLyrics(output) {
  const lines = output.replace(/\r/g, "").replace(/^```[^\n]*\n?|```$/gm, "").split("\n").map((line) => line.replace(/^\*\*(\[.+\])\*\*$/, "$1").trimEnd());
  const first = lines.findIndex((line) => /^\s*\[[^\]]+\]\s*$/.test(line));
  const body = (first >= 0 ? lines.slice(first) : lines).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return body;
}
async function writeFalLyrics(key, input, api = client) {
  const response = await api.request(key, lyricPath, { method: "POST", body: JSON.stringify(falLyricRequest(input)), signal: AbortSignal.timeout(3e4) });
  if (!response.ok) throw new Error("The lyric writer could not start. Try again or add your own lyrics.");
  const queued = await response.json();
  if (!queued.request_id || !/^[\w-]{1,128}$/.test(queued.request_id)) throw new Error("The lyric writer did not return a valid reference. Try again or add your own lyrics.");
  const deadline = api.now() + 2 * 6e4;
  for (let polls = 0; polls < 90 && api.now() < deadline; polls++) {
    const status = await api.request(key, `${lyricPath}/requests/${queued.request_id}/status`, { signal: AbortSignal.timeout(3e4) });
    if (!status.ok) throw new Error("Could not check the lyric writer. Try again or add your own lyrics.");
    const state = await status.json();
    if (state.status === "COMPLETED") {
      const output = await api.request(key, `${lyricPath}/requests/${queued.request_id}`, { signal: AbortSignal.timeout(3e4) });
      if (!output.ok) throw new Error("The lyric writer finished, but its words could not be read. Try again or add your own lyrics.");
      const result = await output.json();
      if (result.partial === true || typeof result.error === "string" && result.error) throw new Error("The lyric writer stopped early. Try again or add your own lyrics.");
      const lyrics = typeof result.output === "string" ? cleanFalLyrics(result.output) : "";
      if (!lyrics) throw new Error("The lyric writer returned no words. Try again or add your own lyrics.");
      return lyrics;
    }
    if (state.status !== "IN_QUEUE" && state.status !== "IN_PROGRESS") throw new Error("The lyric writer didn't finish. Try again or add your own lyrics.");
    await api.wait(1500);
  }
  throw new Error("The lyric writer is taking too long. Try again or add your own lyrics.");
}

// app/server/songwriter.ts
var songwriterModel = "claude-sonnet-5-5";
var anthropicUrl = "https://api.anthropic.com/v1/messages";
function sectionPlan(seconds) {
  const minutes = Math.max(0.5, Math.min(6, seconds / 60));
  return minutes < 1.2 ? { shape: "one verse and one chorus", lines: "8 to 14" } : minutes < 2.5 ? { shape: "intro, two verses, a pre-chorus, a chorus after each verse, an optional short bridge", lines: "20 to 30" } : minutes < 4.5 ? { shape: "intro, two verses, pre-chorus, chorus (repeated), an instrumental break, a bridge, a final chorus and an outro", lines: "28 to 42" } : { shape: "intro, three verses, pre-chorus, chorus (repeated), an instrumental break, a bridge, a final chorus and an outro", lines: "40 to 56" };
}
var songwriterSystem = `You are the Studio Songwriter inside Versual Studio, a music app. You write original, clean, emotionally strong song lyrics and a matching music prompt, like a professional topline writer and producer. Never lazy, never generic.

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
function songwriterMessage(input, guidance = "") {
  const plan = sectionPlan(input.duration);
  return [
    `Song idea: ${input.description}`,
    input.singing && `Language and singing: ${input.singing}`,
    input.genres && `Genre and mood: ${input.genres}`,
    input.voice && `Voice: ${input.voice}`,
    input.opening && `Opening: ${input.opening}`,
    `Length: about ${Math.round(input.duration)} seconds. Shape: ${plan.shape}. About ${plan.lines} sung lines in total.`,
    input.arrangement && `Follow this section order and these cues exactly:
${input.arrangement}`,
    guidance && `Learned from this Studio: ${guidance.slice(0, 600)}`
  ].filter(Boolean).join("\n").slice(0, 4e3);
}
function songwriterRequest(input, revision, options = {}) {
  const messages = [{ role: "user", content: songwriterMessage(input, options.guidance) }];
  if (revision) {
    messages.push({ role: "assistant", content: `<lyrics>
${revision.lyrics}
</lyrics>` });
    messages.push({ role: "user", content: `Rewrite the whole song to fix these problems, keeping what works:
- ${revision.issues.join("\n- ")}
Answer in the same format.` });
  }
  return { model: options.model || songwriterModel, max_tokens: 2500, temperature: 0.9, system: songwriterSystem, messages };
}
var tag = (text, name) => new RegExp(`<${name}>([\\s\\S]*?)</${name}>`, "i").exec(text)?.[1]?.trim() ?? "";
function parseSongwriter(text) {
  const lyrics = cleanFalLyrics(tag(text, "lyrics") || text);
  const musicPrompt = tag(text, "music_prompt").replace(/\s+/g, " ").slice(0, 600);
  const title = tag(text, "title").replace(/[\r\n]+/g, " ").slice(0, 100);
  return { lyrics, ...musicPrompt ? { musicPrompt } : {}, ...title ? { title } : {} };
}
function lyricQualityIssues(lyrics, seconds) {
  const issues = [];
  const lines = lyrics.split("\n").map((l) => l.trim()).filter(Boolean);
  const headings = lines.filter((l) => /^\[[^\]]+\]$/.test(l));
  const sung = lines.filter((l) => !/^\[[^\]]+\]$/.test(l) && !/^\(.*\)$/.test(l));
  if (headings.length < 2) issues.push("Start every section with a heading in square brackets.");
  if (!headings.some((h) => /chorus|hook|refrain/i.test(h)) && seconds >= 45) issues.push("Add a clear chorus with the hook.");
  if (seconds >= 90 && headings.filter((h) => /chorus|hook|refrain/i.test(h) && !/pre-?chorus/i.test(h)).length < 2) issues.push("Repeat the chorus at least twice.");
  const long = sung.filter((l) => l.length > 60);
  if (long.length > 1) issues.push(`Shorten these lines so they can be sung in one breath: ${long.slice(0, 3).map((l) => `"${l.slice(0, 50)}"`).join(", ")}.`);
  const min = seconds < 72 ? 6 : seconds < 150 ? 14 : 20;
  if (sung.length < min) issues.push(`The song is too short for its length; write at least ${min} sung lines.`);
  if (lyrics.length > 4e3) issues.push("Keep the whole song under 4,000 characters.");
  const counts = /* @__PURE__ */ new Map();
  for (const l of sung) counts.set(l.toLowerCase(), (counts.get(l.toLowerCase()) ?? 0) + 1);
  const spam = [...counts].find(([, n]) => n > 6);
  if (spam) issues.push(`Do not repeat "${spam[0].slice(0, 40)}" so many times.`);
  if (/samadhi\s*love/i.test(lyrics)) issues.push("Remove the artist signature; members' songs carry no artist name.");
  return issues;
}
async function askClaude(key, body, fetcher) {
  const started = Date.now();
  const response = await fetcher(anthropicUrl, {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(6e4)
  }).catch(() => null);
  console.log(JSON.stringify({ level: response?.ok ? "info" : "warn", event: "songwriter.call", status: response?.status ?? 0, ms: Date.now() - started }));
  if (!response?.ok) throw new Error("The Songwriter could not answer.");
  const data = await response.json().catch(() => null);
  if (data?.stop_reason === "max_tokens") throw new Error("The Songwriter stopped early.");
  const text = (data?.content ?? []).filter((b) => b.type === "text" && b.text).map((b) => b.text).join("\n");
  if (!text.trim()) throw new Error("The Songwriter returned no words.");
  return text;
}
async function writeWithClaude(key, input, fetcher = fetch, options = {}) {
  const first = parseSongwriter(await askClaude(key, songwriterRequest(input, void 0, options), fetcher));
  const issues = lyricQualityIssues(first.lyrics, input.duration);
  if (!issues.length) return { ...first, writer: "claude" };
  try {
    const second = parseSongwriter(await askClaude(key, songwriterRequest(input, { lyrics: first.lyrics, issues }, options), fetcher));
    const after = lyricQualityIssues(second.lyrics, input.duration);
    return { ...after.length <= issues.length ? second : first, writer: "claude" };
  } catch {
    return { ...first, writer: "claude" };
  }
}

// app/music-language-catalog.ts
var musicLanguages = {
  en: "English",
  ar: "Arabic",
  es: "Spanish",
  fr: "French",
  hi: "Hindi",
  ja: "Japanese",
  de: "German",
  it: "Italian",
  pt: "Portuguese",
  tr: "Turkish",
  ru: "Russian",
  ko: "Korean",
  zh: "Chinese",
  uk: "Ukrainian",
  pl: "Polish",
  nl: "Dutch",
  id: "Indonesian",
  sw: "Swahili",
  he: "Hebrew",
  fa: "Persian / Farsi",
  ur: "Urdu",
  bn: "Bengali",
  pa: "Punjabi",
  ta: "Tamil",
  te: "Telugu",
  vi: "Vietnamese",
  th: "Thai",
  el: "Greek",
  ro: "Romanian",
  sv: "Swedish",
  fi: "Finnish",
  no: "Norwegian",
  da: "Danish",
  cs: "Czech",
  hu: "Hungarian",
  tl: "Filipino / Tagalog",
  yo: "Yoruba",
  tw: "Akan",
  pcm: "Pidgin",
  jam: "Jamaican Patwa",
  jv: "Javanese",
  mixed: "Mixed languages",
  other: "Other / not listed"
};
var musicDialects = {
  "ar-LB": "Lebanese Arabic \xB7 \u0644\u0628\u0646\u0627\u0646\u064A",
  "ar-EG": "Egyptian Arabic",
  "ar-x-gulf": "Khaleeji / Gulf Arabic",
  "ar-SY": "Syrian Arabic",
  "ar-IQ": "Iraqi Arabic",
  "ar-MA": "Moroccan Arabic / Darija",
  "ar-PS": "Palestinian Arabic",
  "en-US-south": "Southern US English",
  "en-US-urban": "Urban American English",
  "en-GB": "British English",
  "en-x-jamaica": "Jamaican English",
  "en-NG": "Nigerian English",
  "en-IN": "Indian English",
  "es-MX": "Mexican Spanish",
  "es-x-caribbean": "Caribbean Spanish",
  "pt-BR": "Brazilian Portuguese"
};
var dialectLanguage = {
  "ar-LB": "ar",
  "ar-EG": "ar",
  "ar-x-gulf": "ar",
  "ar-SY": "ar",
  "ar-IQ": "ar",
  "ar-MA": "ar",
  "ar-PS": "ar",
  "en-US-south": "en",
  "en-US-urban": "en",
  "en-GB": "en",
  "en-x-jamaica": "en",
  "en-NG": "en",
  "en-IN": "en",
  "es-MX": "es",
  "es-x-caribbean": "es",
  "pt-BR": "pt"
};
var accentSound = {
  "en-US-south": "relaxed Southern US vowels and warm drawn-out phrasing",
  "en-US-urban": "Black American urban English phrasing and rhythm, natural everyday delivery",
  "en-GB": "British English pronunciation, crisp consonants",
  "en-x-jamaica": "Jamaican English accent with island lilt",
  "en-NG": "Nigerian English accent with bright West African rhythm",
  "en-IN": "Indian English accent with clear melodic diction",
  "es-MX": "Mexican Spanish pronunciation and phrasing",
  "es-x-caribbean": "Caribbean Spanish (Puerto Rico, Cuba, Dominican Republic) pronunciation, relaxed consonants",
  "pt-BR": "Brazilian Portuguese pronunciation, soft open vowels"
};

// app/prompt-language.ts
var extraAliases = [
  ["en", ["english", "anglais", "ingl\xE9s"]],
  ["ar", ["arabic", "\u0627\u0644\u0639\u0631\u0628\u064A\u0629", "\u0639\u0631\u0628\u064A", "\u0639\u0631\u0628\u064A\u0629", "\u0628\u0627\u0644\u0639\u0631\u0628\u064A", "\u0628\u0627\u0644\u0639\u0631\u0628\u064A\u0629"]],
  ["es", ["spanish", "espa\xF1ol"]],
  ["fr", ["french", "fran\xE7ais"]],
  ["hi", ["hindi", "\u0939\u093F\u0928\u094D\u0926\u0940", "\u0939\u093F\u0902\u0926\u0940"]],
  ["ja", ["japanese", "\u65E5\u672C\u8A9E"]],
  ["de", ["german", "deutsch"]],
  ["it", ["italian", "italiano"]],
  ["pt", ["portuguese", "portugu\xEAs", "brazilian portuguese"]],
  ["tr", ["turkish", "t\xFCrk\xE7e"]],
  ["ru", ["russian", "\u0440\u0443\u0441\u0441\u043A\u043E\u043C"]],
  ["ko", ["korean", "\uD55C\uAD6D\uC5B4"]],
  ["zh", ["chinese", "mandarin", "\u4E2D\u6587"]],
  ["uk", ["ukrainian"]],
  ["pl", ["polish"]],
  ["nl", ["dutch"]],
  ["id", ["indonesian", "bahasa indonesia"]],
  ["sw", ["swahili"]],
  ["he", ["hebrew", "\u05E2\u05D1\u05E8\u05D9\u05EA"]],
  ["fa", ["persian", "farsi", "\u0641\u0627\u0631\u0633\u06CC"]],
  ["ur", ["urdu", "\u0627\u0631\u062F\u0648"]],
  ["bn", ["bengali", "bangla"]],
  ["pa", ["punjabi"]],
  ["ta", ["tamil"]],
  ["te", ["telugu"]],
  ["vi", ["vietnamese"]],
  ["th", ["thai"]],
  ["el", ["greek"]],
  ["ro", ["romanian"]],
  ["sv", ["swedish"]],
  ["fi", ["finnish"]],
  ["no", ["norwegian"]],
  ["da", ["danish"]],
  ["cs", ["czech"]],
  ["hu", ["hungarian"]],
  ["tl", ["filipino", "tagalog"]],
  ["mixed", ["multilingual", "mixed languages"]]
];
var dialectAliases = [
  ["ar-LB", ["lebanese arabic", "lebanese", "\u0644\u0628\u0646\u0627\u0646\u064A", "\u0644\u0628\u0646\u0627\u0646\u064A\u0629", "\u0628\u0627\u0644\u0644\u0628\u0646\u0627\u0646\u064A"]],
  ["ar-EG", ["egyptian arabic", "egyptian", "\u0645\u0635\u0631\u064A", "\u0645\u0635\u0631\u064A\u0629", "\u0628\u0627\u0644\u0645\u0635\u0631\u064A"]],
  ["ar-x-gulf", ["gulf arabic", "khaleeji", "\u062E\u0644\u064A\u062C\u064A", "\u0628\u0627\u0644\u062E\u0644\u064A\u062C\u064A"]],
  ["ar-SY", ["syrian arabic", "\u0633\u0648\u0631\u064A", "\u0628\u0627\u0644\u0633\u0648\u0631\u064A"]],
  ["ar-IQ", ["iraqi arabic", "\u0639\u0631\u0627\u0642\u064A", "\u0628\u0627\u0644\u0639\u0631\u0627\u0642\u064A"]],
  ["ar-MA", ["moroccan arabic", "moroccan darija", "\u0645\u063A\u0631\u0628\u064A", "\u0628\u0627\u0644\u0645\u063A\u0631\u0628\u064A"]],
  ["ar-PS", ["palestinian arabic", "\u0641\u0644\u0633\u0637\u064A\u0646\u064A", "\u0628\u0627\u0644\u0641\u0644\u0633\u0637\u064A\u0646\u064A"]],
  ["en-US-south", ["southern accent", "southern drawl", "southern american english"]],
  ["en-US-urban", ["urban accent", "african american english", "black american english", "aave"]],
  ["en-GB", ["british accent", "uk english", "uk accent", "london accent"]],
  ["en-x-jamaica", ["jamaican accent"]],
  ["en-NG", ["nigerian accent"]],
  ["en-IN", ["indian accent"]],
  ["es-MX", ["mexican accent", "espa\xF1ol mexicano"]],
  ["es-x-caribbean", ["puerto rican spanish", "cuban spanish", "dominican spanish", "espa\xF1ol caribe\xF1o"]],
  ["pt-BR", ["brazilian accent", "portugu\xEAs brasileiro", "portugues brasileiro"]]
];
var escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var instructionBefore = /(?:\b(?:sing|sung|singing|lyrics?|vocals?|language|chorus|verses?|write|in|en|auf)|باللغة|بلهجة|لهجة|غني|غنّي|أغنية|اغنية|غنية|كلمات|на)\s*(?:(?:in|is|are|only|the|a|an)\s*|[:=]\s*)*$/iu;
var instructionAfter = /^\s+(?:lyrics?|vocals?|singing|language|chorus|verses?)\b/iu;
var instrumentalContext = /^\s+(?:guitar|oud|piano|instruments?|instrumental|rhythm|beats?|style|influence|flavou?r)\b/iu;
var negated = /(?:\b(?:not|no|without|avoid|rather than|don't|dont)|ليس|مش|بدون)\s*(?:(?:sing|singing|use|write|lyrics?|vocals?)\s+)?(?:in\s*)?$/iu;
function promptLanguage(prompt) {
  const text = prompt.normalize("NFKC").toLowerCase();
  const candidates = [];
  const collect = (language, dialect, words) => {
    for (const alias of words) {
      const pattern = new RegExp(`(?<![\\p{L}])${escape(alias)}(?![\\p{L}])`, "giu");
      for (const match of text.matchAll(pattern)) {
        const start = match.index;
        candidates.push({ start, end: start + match[0].length, language, dialect, alias });
      }
    }
  };
  for (const [language, label] of Object.entries(musicLanguages)) {
    const words = [label, ...label.split(" / "), ...extraAliases.find(([id]) => id === language)?.[1] ?? []];
    collect(language, "", [...new Set(language === "other" ? [label] : words)]);
  }
  for (const [dialect, label] of Object.entries(musicDialects)) {
    collect(dialectLanguage[dialect], dialect, [.../* @__PURE__ */ new Set([label, ...label.split(" \xB7 "), ...dialectAliases.find(([id]) => id === dialect)?.[1] ?? []])]);
  }
  const mentions = candidates.filter((c) => !candidates.some(
    (other) => other !== c && other.start <= c.start && other.end >= c.end && other.end - other.start > c.end - c.start
  )).sort((a, b) => a.start - b.start);
  const accepted = [];
  for (const mention of mentions) {
    const before = text.slice(Math.max(0, mention.start - 60), mention.start);
    const after = text.slice(mention.end);
    if (negated.test(before) || instrumentalContext.test(after)) continue;
    if (mention.dialect && /^(?:lebanese|egyptian|khaleeji)$/u.test(mention.alias) && /^\s+(?:dabke|groove|beats?|rhythm|style)\b/u.test(after) && !instructionBefore.test(before) && !instructionAfter.test(after)) continue;
    accepted.push(mention);
  }
  if (!accepted.length) return;
  const languages = new Set(accepted.map((c) => c.language));
  const dialects = new Set(accepted.map((c) => c.dialect).filter(Boolean));
  if (languages.size > 1) return { language: "mixed", dialect: dialects.size === 1 ? accepted.find((c) => c.dialect).dialect : "" };
  return { language: accepted[0].language, dialect: dialects.size === 1 ? accepted.find((c) => c.dialect).dialect : "" };
}

// app/music-language.ts
function isLanguageChoice(value) {
  if (!value || typeof value !== "object") return false;
  const v = value;
  return (v.selected === void 0 || typeof v.selected === "boolean") && (v.language === "auto" || Object.hasOwn(musicLanguages, v.language)) && (v.dialect === "" || Object.hasOwn(musicDialects, v.dialect) && ["auto", "mixed", dialectLanguage[v.dialect]].includes(v.language));
}
function suggestLyricLanguage(lyrics) {
  const text = lyrics.replace(/\[[^\]\n]*\]|\{[^}\n]*\}/g, "");
  const count = (pattern) => (text.match(pattern) ?? []).length;
  if (count(new RegExp("\\p{L}", "gu")) < 2) return;
  const scripts = [
    ["ar", count(new RegExp("\\p{Script=Arabic}", "gu"))],
    ["hi", count(new RegExp("\\p{Script=Devanagari}", "gu"))],
    ["ja", count(/[\p{Script=Hiragana}\p{Script=Katakana}]/gu)],
    ["he", count(new RegExp("\\p{Script=Hebrew}", "gu"))],
    ["ko", count(new RegExp("\\p{Script=Hangul}", "gu"))],
    ["zh", count(new RegExp("\\p{Script=Han}", "gu"))],
    ["bn", count(new RegExp("\\p{Script=Bengali}", "gu"))],
    ["pa", count(new RegExp("\\p{Script=Gurmukhi}", "gu"))],
    ["ta", count(new RegExp("\\p{Script=Tamil}", "gu"))],
    ["te", count(new RegExp("\\p{Script=Telugu}", "gu"))],
    ["th", count(new RegExp("\\p{Script=Thai}", "gu"))],
    ["el", count(new RegExp("\\p{Script=Greek}", "gu"))],
    ["ru", count(new RegExp("\\p{Script=Cyrillic}", "gu"))]
  ];
  const hasKana = scripts.some(([id, n]) => id === "ja" && n >= 2);
  const found = scripts.filter(([id, n]) => n >= 2 && !(id === "zh" && hasKana));
  const latin = count(new RegExp("\\p{Script=Latin}", "gu"));
  if (found.length > 1 || found.length && latin >= 8) return "mixed";
  if (found.length === 1) {
    if (found[0][0] === "ar") {
      if (/[ٹڈڑںھہے]/u.test(text)) return "ur";
      if (/(?:^|\s)(?:در|را)(?:\s|$)/u.test(text) || /[پچژگ]/u.test(text)) return "fa";
    }
    return found[0][0];
  }
  const words = new Set(text.toLocaleLowerCase().match(new RegExp("\\p{L}+", "gu")) ?? []);
  const scores = [
    ["en", ["the", "and", "with", "your", "our", "through", "heart", "love"]],
    ["es", ["el", "los", "las", "una", "nuestro", "coraz\xF3n", "amor", "cielo"]],
    ["fr", ["les", "une", "notre", "dans", "avec", "c\u0153ur", "amour", "lumi\xE8re"]]
  ].map(([language, hints]) => ({ language, score: hints.filter((word) => words.has(word)).length })).sort((a, b) => b.score - a.score);
  if (scores[0].score >= 3 && scores[0].score - scores[1].score >= 2) return scores[0].language;
  return;
}
function resolveLanguage(choice, lyrics, prompt = "") {
  if (!isLanguageChoice(choice)) throw new Error("Choose a listed singing language and an optional compatible dialect.");
  const requested = promptLanguage(prompt);
  const explicit = choice.language !== "auto" && choice.selected !== false;
  const requestedLanguage = requested?.language === "auto" ? void 0 : requested?.language;
  const detected = explicit || requestedLanguage ? void 0 : suggestLyricLanguage(lyrics);
  const inferred = explicit ? void 0 : requestedLanguage ?? detected ?? (choice.dialect ? dialectLanguage[choice.dialect] : void 0);
  const resolved = explicit ? choice.language : inferred ?? "en";
  const fits = (d) => !!d && (resolved === "mixed" || dialectLanguage[d] === resolved);
  const wanted = explicit ? choice.dialect : requested?.dialect || choice.dialect;
  const dialect = fits(wanted) ? wanted : "";
  return { ...choice, language: resolved, dialect, resolved, source: explicit ? "selected" : requestedLanguage ? "prompt" : detected ? "script-suggestion" : choice.dialect ? "selected" : "default" };
}
function singingDirection(profile) {
  return [
    `Singing language: ${musicLanguages[profile.resolved]}.`,
    "This singing-language target takes priority over conflicting language references elsewhere in the production description; keep its mood, genre and instrument directions.",
    profile.resolved === "mixed" ? "Preserve every passage's original language and script, including code-switching. Do not translate or romanize any passage." : "Write original lyrics in this language when no lyrics are supplied. Preserve supplied words and script exactly; never translate or romanize them.",
    profile.dialect === "ar-LB" ? "Lebanese Arabic dialect target: natural conversational Lebanese Levantine phrasing, not formal Modern Standard Arabic or Egyptian Arabic. For newly written Arabic passages use idiomatic Lebanese vocabulary such as shu, baddi, hayda and mish where appropriate, written in Arabic script. Lebanese vocal articulation and colloquial vowel patterns; conversational phrasing, not formal case endings. Preserve any supplied lyrics, including their dialect and mixed-language passages. Dialect fidelity is not guaranteed." : "",
    profile.dialect && profile.dialect !== "ar-LB" && dialectLanguage[profile.dialect] === "ar" ? `Dialect target: ${musicDialects[profile.dialect]}; colloquial vocabulary and vocal pronunciation, not formal Modern Standard Arabic. Do not rewrite supplied lyrics. Fidelity is unverified.` : "",
    profile.dialect && dialectLanguage[profile.dialect] !== "ar" ? `Accent target: ${musicDialects[profile.dialect]}; ${accentSound[profile.dialect] ?? "natural pronunciation"}. Sing supplied lyrics exactly as written; do not rewrite them. Fidelity is unverified.` : ""
  ].filter(Boolean).join(" ");
}

// work/bench/writer-benchmark.ts
var out = process.argv[2] ?? "/tmp/writer.json";
var claudeKey = (process.env.ANTHROPIC_API_KEY ?? "").trim();
var falKey2 = (process.env.FAL_KEY ?? process.env.Fal_Key ?? "").trim();
var briefs = [
  { id: 1, description: "A summer road trip with best friends, windows down, feeling free before everyone moves to different cities", genres: "upbeat pop rock, 120 BPM", voice: "bright female lead", language: "en", dialect: "" },
  { id: 2, description: "A son far from home remembering his mother's kitchen and the mountains of his village in Lebanon", genres: "modern Lebanese pop ballad, oud and strings", voice: "warm male lead", language: "ar", dialect: "ar-LB" },
  { id: 3, description: "Coming up from nothing, working night shifts, proving the doubters wrong, staying humble", genres: "clean hip-hop, 90 BPM, hard 808s", voice: "confident male rapper", language: "en", dialect: "" },
  { id: 4, description: "Finding peace after a hard year; breathing, letting go, light coming back", genres: "gentle acoustic soul, piano", voice: "soft female", language: "en", dialect: "" },
  { id: 5, description: "Two strangers dancing at a wedding and falling in love by the end of the night", genres: "Latin pop, reggaeton beat", voice: "male and female duet", language: "es", dialect: "" },
  { id: 6, description: "Small-town Friday night football, the whole town cheering, old friends in the stands", genres: "modern country, banjo and electric guitar", voice: "male country lead", language: "en", dialect: "" }
];
var falApi = {
  request: ((key, path2, init = {}) => fetch("https://queue.fal.run" + path2, { ...init, headers: { ...init.headers, Authorization: "Key " + key, "Content-Type": "application/json" } })),
  media: fetch,
  wait: (ms) => new Promise((r) => setTimeout(r, ms)),
  now: () => Date.now()
};
var results = [];
for (const b of briefs) {
  const profile = resolveLanguage({ language: b.language, dialect: b.dialect, selected: true }, "", b.description);
  const input = { description: b.description, singing: singingDirection(profile), duration: 180, genres: b.genres, voice: b.voice };
  for (const writer of ["claude", "fal"]) {
    const started = Date.now();
    try {
      const r = writer === "claude" ? await writeWithClaude(claudeKey, input, fetch, { model: "claude-sonnet-5-5" }) : { lyrics: await writeFalLyrics(falKey2, input, falApi), writer: "fal" };
      results.push({ brief: b.id, writer, seconds: Math.round((Date.now() - started) / 1e3), issues: lyricQualityIssues(r.lyrics, 180), lines: r.lyrics.split("\n").filter((l) => l.trim() && !/^\[/.test(l.trim())).length, ...r });
    } catch (e) {
      results.push({ brief: b.id, writer, error: String(e instanceof Error ? e.message : e).slice(0, 300) });
    }
    writeFileSync(out, JSON.stringify({ briefs, results }, null, 1));
    console.log(b.id, writer, "done");
  }
}
console.log("writer test done");
