/**
 * Owner switchboard for members' song engines (18 Dec 2026). Stored privately, changed only by the owner.
 * - Each engine can be switched off (emergency off) without a rebuild.
 * - "primary" decides which engine goes first; the other is the automatic backup.
 * - The backup is used ONLY when the first engine clearly refuses before accepting a job, or is switched off.
 *   An unclear failure never starts a second paid request (no double charges).
 * ElevenLabs (19 Dec 2026, Samadhi's decision): members can use it under the owner's current ElevenLabs plan. It is off
 * until the owner switches it on. When it goes first and clearly refuses (for example the plan's monthly minutes are used),
 * the song moves to the next engine; an unclear failure never starts a second paid request.
 */
import { serverStorage as env } from "./storage";

export type MemberEngine = "ace-step" | "minimax" | "elevenlabs";
/**
 * Evolving models (18 Dec 2026): trialShare sends a small share of member songs to the other engine first, so
 * engines are compared on real results (see the learning scoreboard). Model versions can move forward here
 * without a rebuild, only within the same families the Studio's request formats support.
 */
export type Switchboard = { aceStep: boolean; minimax: boolean; elevenlabs: boolean; primary: MemberEngine; trialShare: number; minimaxModel: string; songwriterModel: string; updatedAt?: string };
export const defaultMinimaxModel = "fal-ai/minimax-music/v2.6";
export const defaultSongwriterModel = "claude-sonnet-5-5";
export const minimaxModelPattern = /^fal-ai\/minimax-music\/v\d{1,2}(?:\.\d{1,2})?$/;
export const songwriterModelPattern = /^claude-(?:sonnet|opus)-[a-z0-9][a-z0-9.-]{0,30}$/;
export const defaultSwitchboard: Switchboard = { aceStep: true, minimax: true, elevenlabs: false, primary: "ace-step", trialShare: 0, minimaxModel: defaultMinimaxModel, songwriterModel: defaultSongwriterModel };
const key = "private/setup/engine-switchboard-v1.json";

export function cleanSwitchboard(value: unknown): Switchboard {
  const v = (value && typeof value === "object" ? value : {}) as Partial<Switchboard>;
  return {
    aceStep: typeof v.aceStep === "boolean" ? v.aceStep : true,
    minimax: typeof v.minimax === "boolean" ? v.minimax : true,
    elevenlabs: v.elevenlabs === true,
    primary: v.primary === "minimax" || v.primary === "elevenlabs" ? v.primary : "ace-step",
    trialShare: typeof v.trialShare === "number" && Number.isFinite(v.trialShare) ? Math.max(0, Math.min(50, Math.round(v.trialShare))) : 0,
    minimaxModel: typeof v.minimaxModel === "string" && minimaxModelPattern.test(v.minimaxModel) ? v.minimaxModel : defaultMinimaxModel,
    songwriterModel: typeof v.songwriterModel === "string" && songwriterModelPattern.test(v.songwriterModel) ? v.songwriterModel : defaultSongwriterModel,
    ...(typeof v.updatedAt === "string" ? { updatedAt: v.updatedAt.slice(0, 40) } : {}),
  };
}
/** The engines to try for a member's song, in order, with switched-off engines removed.
 *  ElevenLabs is only ever used when it goes first (it is never a silent backup); MiniMax then ACE-Step back it up. */
export function memberEngineOrder(board: Switchboard, random: () => number = Math.random): MemberEngine[] {
  const on = (engine: MemberEngine) => engine === "ace-step" ? board.aceStep : engine === "minimax" ? board.minimax : board.elevenlabs;
  if (board.primary === "elevenlabs") return (["elevenlabs", "minimax", "ace-step"] as MemberEngine[]).filter(on);
  const first: MemberEngine = board.trialShare > 0 && board.aceStep && board.minimax && random() * 100 < board.trialShare
    ? (board.primary === "minimax" ? "ace-step" : "minimax") : board.primary;
  const order: MemberEngine[] = first === "minimax" ? ["minimax", "ace-step"] : ["ace-step", "minimax"];
  return order.filter(on);
}
export async function readSwitchboard(): Promise<Switchboard> {
  try {
    const saved = await env.BUCKET?.get(key);
    return saved ? cleanSwitchboard(await saved.json()) : defaultSwitchboard;
  } catch { return defaultSwitchboard; }
}
export async function saveSwitchboard(board: Switchboard) {
  if (!env.BUCKET) throw new Error("Private settings storage is unavailable.");
  const clean = { ...cleanSwitchboard(board), updatedAt: new Date().toISOString() };
  const saved = await env.BUCKET.put(key, JSON.stringify(clean), { httpMetadata: { contentType: "application/json" } });
  if (!saved) throw new Error("The switchboard could not be saved.");
  return clean;
}
