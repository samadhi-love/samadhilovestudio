/**
 * Learning loop (approved by Samadhi, 18 Dec 2026): the Studio learns from what members keep.
 * - Each made song records its engine, model, writer, genre, language and SONG-SHAPE NUMBERS only
 *   (sections, chorus repeats, words per line, duet, spoken intro). Lyrics and descriptions are never stored here.
 * - Later actions on the song (favourite, download, video, new take, delete) are recorded once each.
 * - The owner's scoreboard compares engines and genres; the Songwriter is told which song shapes members kept.
 * - Nothing changes engines by itself: the Studio suggests, the owner approves with one tap.
 * The table is created only by the owner's "Start learning" button (startup never creates tables). Until then
 * every call here quietly does nothing, so making songs never depends on it.
 */
import { serverStorage as env } from "./storage";

export const learningSignals = ["made", "favorite", "download", "video", "retake", "delete"] as const;
export type LearningSignal = typeof learningSignals[number];
export type SongShape = { sections: number; choruses: number; wordsPerLine: number; lines: number; duet: boolean; spokenIntro: boolean; callResponse: boolean };
export type SongFacts = { model: string; genre: string; language: string; writer: string; shape?: SongShape };

const db = () => env.DB;
let ready: boolean | undefined;
async function tableReady() {
  if (ready !== undefined) return ready;
  const database = db();
  if (!database) return false;
  try { await database.prepare("select 1 from song_signals limit 1").first(); ready = true; } catch { ready = false; }
  return ready;
}
/** Owner's "Start learning" button. Additive and safe to run again. */
export async function setupLearning() {
  const database = db();
  if (!database) throw new Error("The Studio database is not connected.");
  await database.batch([
    database.prepare(`create table if not exists song_signals (
      owner_hash text not null, song_id text not null, signal text not null, at integer not null,
      model text not null default '', genre text not null default '', language text not null default '', writer text not null default '',
      shape text not null default '{}', primary key (owner_hash, song_id, signal))`),
    database.prepare("create index if not exists song_signals_signal_at on song_signals(signal, at)"),
  ]);
  ready = true;
}
export async function learningEnabled() { return tableReady(); }

/** A one-way fingerprint, so the scoreboard never holds member account ids. */
export async function ownerHash(owner: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("versual-learning:" + owner)));
  return [...bytes.slice(0, 12)].map(b => b.toString(16).padStart(2, "0")).join("");
}

/** Numbers about the song's shape only; the words themselves are not kept. */
export function songShape(lyrics: string): SongShape {
  const lines = lyrics.split("\n").map(l => l.trim()).filter(Boolean);
  const headings = lines.filter(l => /^\[[^\]]+\]$/.test(l));
  const sung = lines.filter(l => !/^\[[^\]]+\]$/.test(l) && !/^\(.*\)$/.test(l));
  const words = sung.reduce((sum, l) => sum + l.split(/\s+/).filter(Boolean).length, 0);
  return {
    sections: headings.length,
    choruses: headings.filter(h => /chorus|hook|refrain/i.test(h) && !/pre-?chorus/i.test(h)).length,
    wordsPerLine: sung.length ? Math.round(words / sung.length * 10) / 10 : 0,
    lines: sung.length,
    duet: headings.some(h => /duet|both|male.*female|female.*male/i.test(h)) || (headings.some(h => /\bmale\b/i.test(h)) && headings.some(h => /female/i.test(h))),
    spokenIntro: headings.slice(0, 2).some(h => /spoken|whisper/i.test(h)),
    callResponse: /call and response|call-and-response/i.test(headings.join(" ")) || lines.some(l => /^\(.*\)$/.test(l)),
  };
}
const clip = (text: string, max = 60) => text.replace(/[^\p{L}\p{N} &+/.-]/gu, "").trim().slice(0, max).toLowerCase();
/** The main genre word, from the Studio's own genre tags (never free text descriptions). */
export function mainGenre(genres: string) { return clip(genres.split(/[,;]/)[0] ?? "", 40); }

/** Record a signal once per song. Never throws: songs and videos must never fail because of learning. */
export async function recordSignal(owner: string, songId: string, signal: LearningSignal, facts?: Partial<SongFacts>) {
  try {
    if (!learningSignals.includes(signal) || !/^[\w-]{1,80}$/.test(songId) || !await tableReady()) return false;
    await db()!.prepare(`insert into song_signals (owner_hash,song_id,signal,at,model,genre,language,writer,shape) values (?,?,?,?,?,?,?,?,?)
      on conflict do nothing`).bind(await ownerHash(owner), songId, signal, Date.now(), clip(facts?.model ?? "", 80), clip(facts?.genre ?? "", 40),
      clip(facts?.language ?? "", 12), clip(facts?.writer ?? "", 20), JSON.stringify(facts?.shape ?? {})).run();
    return true;
  } catch { return false; }
}

export type ScoreRow = { model: string; genre: string; made: number; kept: number; deleted: number; keptRate: number };
/** "Kept" = favourited, downloaded or turned into a video. Last 90 days. */
export async function scoreboard(days = 90): Promise<{ enabled: boolean; byModel: ScoreRow[]; byGenre: ScoreRow[] }> {
  if (!await tableReady()) return { enabled: false, byModel: [], byGenre: [] };
  const since = Date.now() - days * 86400000;
  const rows = await db()!.prepare(`select m.model as model, m.genre as genre,
      count(*) as made,
      sum(case when exists(select 1 from song_signals k where k.owner_hash=m.owner_hash and k.song_id=m.song_id and k.signal in ('favorite','download','video')) then 1 else 0 end) as kept,
      sum(case when exists(select 1 from song_signals d where d.owner_hash=m.owner_hash and d.song_id=m.song_id and d.signal='delete') then 1 else 0 end) as deleted
    from song_signals m where m.signal='made' and m.at>=? group by m.model, m.genre`).bind(since).all<{ model: string; genre: string; made: number; kept: number; deleted: number }>();
  const combine = (key: "model" | "genre") => {
    const map = new Map<string, ScoreRow>();
    for (const r of rows.results ?? []) {
      const k = key === "model" ? r.model : `${r.genre}|${r.model}`;
      const row = map.get(k) ?? { model: r.model, genre: key === "model" ? "" : r.genre, made: 0, kept: 0, deleted: 0, keptRate: 0 };
      row.made += r.made; row.kept += r.kept; row.deleted += r.deleted; map.set(k, row);
    }
    return [...map.values()].map(r => ({ ...r, keptRate: r.made ? Math.round(r.kept / r.made * 1000) / 10 : 0 })).sort((a, b) => b.made - a.made);
  };
  return { enabled: true, byModel: combine("model"), byGenre: combine("genre") };
}

/** Suggest, never switch: another engine with enough songs and a clearly higher kept rate. */
export function engineSuggestion(byModel: ScoreRow[], primaryModel: string, minimum = 30, margin = 5) {
  const current = byModel.find(r => r.model === primaryModel);
  const better = byModel.filter(r => r.model !== primaryModel && r.made >= minimum)
    .sort((a, b) => b.keptRate - a.keptRate)[0];
  if (!current || current.made < minimum || !better || better.keptRate < current.keptRate + margin) return null;
  return { model: better.model, keptRate: better.keptRate, currentRate: current.keptRate,
    message: `${better.model} songs are kept ${better.keptRate}% of the time vs ${current.keptRate}% for ${primaryModel} (${better.made} vs ${current.made} songs).` };
}

const guidanceCache = new Map<string, { at: number; text: string }>();
/** For the Songwriter: the song shapes members kept most in this genre (needs at least 10 kept songs). */
export async function writerGuidance(genres: string): Promise<string> {
  const genre = mainGenre(genres);
  if (!genre || !await tableReady()) return "";
  const cached = guidanceCache.get(genre);
  if (cached && Date.now() - cached.at < 3600000) return cached.text;
  let text = "";
  try {
    const rows = await db()!.prepare(`select m.shape as shape from song_signals m where m.signal='made' and m.genre=? and m.writer!='' and
        exists(select 1 from song_signals k where k.owner_hash=m.owner_hash and k.song_id=m.song_id and k.signal in ('favorite','download','video'))
        order by m.at desc limit 200`).bind(genre).all<{ shape: string }>();
    const shapes = (rows.results ?? []).map(r => { try { return JSON.parse(r.shape) as SongShape; } catch { return null; } }).filter((s): s is SongShape => !!s && typeof s.lines === "number" && s.lines > 0);
    if (shapes.length >= 10) {
      const median = (values: number[]) => { const v = [...values].sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };
      const share = (pick: (s: SongShape) => boolean) => Math.round(shapes.filter(pick).length / shapes.length * 100);
      text = `What members kept most in ${genre} (${shapes.length} songs): about ${median(shapes.map(s => s.lines))} sung lines, ${median(shapes.map(s => s.choruses))} chorus repeats, about ${median(shapes.map(s => s.wordsPerLine))} words per line; ${share(s => s.duet)}% duets, ${share(s => s.spokenIntro)}% open with a spoken or whispered line, ${share(s => s.callResponse)}% use call and response. Use this as a guide, not a rule.`;
    }
  } catch { text = ""; }
  guidanceCache.set(genre, { at: Date.now(), text });
  return text;
}
