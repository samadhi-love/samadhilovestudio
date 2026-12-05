// The automatic first check on songs shared by guests (Samadhi's wish, Dec 4, 2026).
// It only helps Samadhi decide: it never approves or rejects a song by itself.
//   1. Words check (free, instant): the title, name and note are read for explicit, sexual or hateful words.
//   2. Listening check (a few cents, needs FAL_KEY): the recording's sung words are written out by Whisper
//      on fal.ai, then read by the same words check. Singing over music is harder to hear than speech,
//      so a clean result means "nothing found", not a guarantee; Samadhi still listens before approving.
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import os from "node:os";
import path from "node:path";

const run = promisify(execFile);

// Kept short on purpose: words that are almost never innocent. Each entry also catches simple endings (s, ed, ing, er).
const EXPLICIT = [
  "fuck", "fucking", "fucker", "motherfucker", "shit", "bullshit", "bitch", "bastard", "asshole", "dick", "dickhead",
  "cock", "pussy", "cunt", "whore", "slut", "hoe", "twat", "wanker", "prick", "piss",
];
const SEXUAL = [
  "porn", "porno", "pornhub", "blowjob", "handjob", "cum", "cumming", "orgasm", "dildo", "nude", "nudes",
  "horny", "anal", "boobs", "tits", "titties", "milf", "onlyfans", "xxx", "sex", "sexy", "stripper",
];
const HATEFUL = [
  "nigger", "nigga", "faggot", "fag", "dyke", "tranny", "retard", "retarded", "kike", "spic", "chink", "gook",
  "wetback", "towelhead", "raghead", "sandnigger", "paki", "coon", "heil", "nazi", "kkk",
];
const VIOLENT = ["kill yourself", "kys", "rape", "rapist", "behead", "genocide"];

const GROUPS = [["explicit", EXPLICIT], ["sexual", SEXUAL], ["hateful", HATEFUL], ["violent", VIOLENT]];
const LABEL = { explicit: "swearing", sexual: "sexual", hateful: "hateful", violent: "violent" };

// Undo the usual disguises: sh1t, b!tch, a$$, f.u.c.k, fuuuck. A "*" stays as a wildcard letter: f*ck, sh*t.
function normalize(text) {
  return String(text || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[@4]/g, "a").replace(/3/g, "e").replace(/[1!|]/g, "i").replace(/0/g, "o").replace(/[$5]/g, "s").replace(/7/g, "t")
    .replace(/\b(?:[a-z*][.\-_ ]){2,}[a-z*]\b/g, (m) => (/^(?:[a-z*][.\-_]){2,}/.test(m) ? m.replace(/[.\-_ ]/g, "") : m)) // f.u.c.k → fuck
    .replace(/([a-z])\1{2,}/g, "$1$1"); // fuuuuck → fuuck
}
const escapeRe = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const patterns = GROUPS.map(([kind, words]) => [kind, new RegExp(`\\b(${words.map(escapeRe).join("|")})(s|es|ed|ing|er|ers|y)?\\b`, "gi")]);
const loose = [["explicit", /(?<![a-z*])(f[u*]+c?[k*]+|f\*+[ck*]+|fu+c?k+|sh[i*]+t+|b[i*]+t?ch|c[u*]nt)[a-z*]*/gi]];

// Returns { found: [{ word, kind }], kinds: [...] }, each word once.
export function checkWords(text) {
  const plain = normalize(text);
  const seen = new Map();
  for (const [kind, re] of [...patterns, ...loose]) {
    for (const m of plain.matchAll(re)) {
      const word = m[0].toLowerCase();
      if (!seen.has(word)) seen.set(word, kind);
    }
  }
  const found = [...seen].map(([word, kind]) => ({ word, kind }));
  return { found, kinds: [...new Set(found.map((f) => f.kind))] };
}

// Shows a found word half hidden on the owner page: "f**k".
export function softWord(word) {
  const w = String(word);
  return w.length <= 2 ? w[0] + "*" : w[0] + "*".repeat(w.length - 2) + w[w.length - 1];
}
export const kindLabel = (k) => LABEL[k] || k;

// The text the guest typed.
export function checkSubmissionText({ title = "", name = "", note = "" } = {}) {
  return checkWords([title, name, note].join("\n"));
}

const falKey = () => process.env.FAL_KEY || process.env.FAL_API_KEY || "";
export const listeningAvailable = () => Boolean(falKey());

// A small copy for listening: mono, 16 kHz, low bit rate, at most 8 minutes, about 1 MB for a 4-minute song.
async function smallCopy(mp3) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "samadhi-listen-"));
  try {
    const input = path.join(dir, "in.mp3"), output = path.join(dir, "out.mp3");
    await writeFile(input, mp3);
    await run("ffmpeg", ["-nostdin", "-hide_banner", "-loglevel", "error", "-protocol_whitelist", "file,pipe", "-i", input,
      "-t", "480", "-vn", "-ac", "1", "-ar", "16000", "-b:a", "32k", "-f", "mp3", output], { timeout: 120_000 });
    return await readFile(output);
  } finally { await rm(dir, { recursive: true, force: true }); }
}

async function falWhisper(audio) {
  const headers = { Authorization: `Key ${falKey()}`, "Content-Type": "application/json" };
  const body = JSON.stringify({ audio_url: `data:audio/mpeg;base64,${audio.toString("base64")}`, task: "transcribe", chunk_level: "segment" });
  const start = await fetch("https://queue.fal.run/fal-ai/whisper", { method: "POST", headers, body, signal: AbortSignal.timeout(60_000) });
  if (!start.ok) throw new Error(`fal.ai did not accept the recording (${start.status}).`);
  const job = await start.json();
  const statusUrl = job.status_url, resultUrl = job.response_url;
  if (!statusUrl || !resultUrl) throw new Error("fal.ai gave no job address.");
  const until = Date.now() + 150_000;
  while (Date.now() < until) {
    await new Promise((r) => setTimeout(r, 2500));
    const st = await fetch(statusUrl, { headers, signal: AbortSignal.timeout(20_000) });
    if (!st.ok) continue;
    const s = await st.json();
    if (s.status === "COMPLETED") break;
    if (s.status === "FAILED" || s.status === "ERROR") throw new Error("fal.ai could not listen to the recording.");
  }
  const res = await fetch(resultUrl, { headers, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`fal.ai gave no words (${res.status}).`);
  const out = await res.json();
  return String(out.text || (out.chunks || []).map((c) => c.text).join(" ") || "").trim();
}

// Listens to an MP3 and checks the words heard. Never throws: a problem becomes a plain note for Samadhi.
export async function listenAndCheck(mp3, { transcribe = falWhisper } = {}) {
  if (transcribe === falWhisper && !listeningAvailable()) return { status: "off", note: "Listening check is off (FAL_KEY is not in Replit Secrets)." };
  try {
    const words = await transcribe(await smallCopy(mp3));
    const result = checkWords(words);
    return { status: "done", heard: words.slice(0, 8000), found: result.found, kinds: result.kinds };
  } catch (err) {
    return { status: "failed", note: `Listening check could not run: ${String(err.message || err).slice(0, 160)}` };
  }
}

// One summary for a submission: "clean", "flagged" or "unchecked".
export function verdict(check) {
  if (!check) return "unchecked";
  const any = (check.text?.found?.length || 0) + (check.listen?.found?.length || 0);
  if (any) return "flagged";
  return check.listen?.status === "done" ? "clean" : "text-clean";
}
