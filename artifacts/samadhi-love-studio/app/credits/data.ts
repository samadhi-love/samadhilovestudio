/**
 * Plans approved by the owner on 2 Dec 2026. One credit is worth about one cent.
 * The internal keys (creator/pro/studio) stay the same so existing Stripe secret names
 * (STRIPE_PRICE_CREATOR/PRO/STUDIO) and saved accounts keep working; only names, prices and credits changed.
 * priceCents is the exact Stripe amount, so checkout never compares floating-point dollars.
 */
export const plans = {
  free: { name: "Explorer", price: 0, priceCents: 0, credits: 60, concurrent: 1, daily: 3, musicSeconds: 360, makes: "2 songs and their lyric videos, once, free" },
  creator: { name: "Starter", price: 4.99, priceCents: 499, credits: 400, concurrent: 1, daily: 20, musicSeconds: 360, makes: "About 16 songs, or 8 songs and 1 short music video, every month" },
  pro: { name: "Creator", price: 9.99, priceCents: 999, credits: 900, concurrent: 2, daily: 60, musicSeconds: 360, makes: "About 36 songs, or 20 songs and 2 short music videos, every month" },
  studio: { name: "Pro", price: 19.99, priceCents: 1999, credits: 2000, concurrent: 3, daily: 100, musicSeconds: 360, makes: "About 80 songs, or 48 songs and 5 short music videos, every month" },
} as const;
/** One-time credit top-ups for members who run out. Top-up credits never expire; monthly credits renew each billing month. */
export const topUps = {
  small: { credits: 500, price: 5.99, priceCents: 599 },
  large: { credits: 1200, price: 11.99, priceCents: 1199 },
} as const;
export type TopUp = keyof typeof topUps;
export const isTopUp = (value: unknown): value is TopUp => typeof value === "string" && Object.hasOwn(topUps, value);
export type Plan = keyof typeof plans;
export type Funding = "own" | "studio";
/** picture, clip and singing are music video items (Dec 2026); they finish minutes later, so they settle when the result arrives. */
export type Operation = "music" | "lyrics" | "captions" | "stems" | "voice" | "picture" | "clip" | "singing";
export const visualOperations: readonly Operation[] = ["picture", "clip", "singing"];
/** 1-cent credits, approved by the owner on 2 Dec 2026: 10 a scene picture, 100 a 4-second moving clip, 20 a second of singing shot. */
export const visualPrices = { picture: 10, clip: 100, singingPerSecond: 20 } as const;
/** A song is one take by default (18 Dec 2026): 25 credits per three minutes; a second take, when asked for, doubles it. */
export const songPrice = { twoTakesPerThreeMinutes: 50, minimum: 5 } as const;
export const operationNames: Record<Operation, string> = { music: "Song generation", lyrics: "Lyric planning", captions: "Caption processing", stems: "Stem separation", voice: "Voice design", picture: "Scene picture", clip: "Moving clip", singing: "Singing shot" };
export function creditPrice(operation: Operation, seconds: number, takes: 1 | 2 = 2) {
  const s = Math.max(0, seconds);
  if (operation === "lyrics") return 2;
  if (operation === "voice") return 0; // Personal connection only; never use the business key.
  if (operation === "picture") return visualPrices.picture;
  if (operation === "clip") return visualPrices.clip;
  if (operation === "singing") return Math.ceil(s * visualPrices.singingPerSecond);
  if (operation === "music") return Math.max(songPrice.minimum, Math.ceil(s * songPrice.twoTakesPerThreeMinutes / 180 * (takes === 1 ? 0.5 : 1)));
  if (operation === "captions") return Math.max(1, Math.ceil(s * 5 / 180)); // word-by-word timing, about 5 for a 3-minute song
  return Math.max(1, Math.ceil(s * 60 / 60)); // stems: 60 credits a minute
}
export type CreditAccount = { owner: string; plan: Plan; funding: Funding; status: "free" | "beta" | "active" | "paused"; balance: number; topup?: number; period_start: number; period_end: number; last_change: string };
export type UsageJob = { id: string; operation: Operation; funding: Funding; credits: number; seconds: number; status: "held" | "complete" | "refunded"; created_at: number; updated_at: number };
export type CreditsData = { account: Omit<CreditAccount, "last_change">; plans: typeof plans; managedAvailable: boolean;
  billingActive: boolean; limits: { concurrent: number; daily: number; musicSeconds: number; uploadMB: number };
  held: number; active: number; today: number; used: number; expired: boolean; jobs: UsageJob[];
  ledger: { id: string; amount: number; kind: string; note: string; created_at: number }[]; owner: boolean;
};
export type CreditQuote = { operation: Operation; seconds: number; credits: number; funding: Funding; available: number; enabled: boolean; message: string };
