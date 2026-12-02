/** Plans approved by Samadhi on 2 Dec 2026: cheap for creators, and each still pays for itself if every credit is used.
 *  The keys stay as they were (stored accounts and Stripe prices use them); the names and numbers are new.
 *  `makes` says in plain words what a month of credits makes. 1 credit is worth about 5 US cents on the Starter plan. */
export const plans = {
  free: { name: "Free", price: 0, credits: 10, concurrent: 1, daily: 3, musicSeconds: 360, makes: "1 song and its lyric video, once" },
  creator: { name: "Starter", price: 4.99, credits: 100, concurrent: 1, daily: 20, musicSeconds: 360, makes: "About 10 songs, or 6 songs and 1 music video, every month" },
  pro: { name: "Creator", price: 9.99, credits: 220, concurrent: 2, daily: 40, musicSeconds: 360, makes: "About 22 songs, or 14 songs and 2 music videos, every month" },
  studio: { name: "Pro", price: 19.99, credits: 480, concurrent: 3, daily: 80, musicSeconds: 360, makes: "About 48 songs, or 30 songs and 5 music videos, every month" },
} as const;
/** Price in whole cents, for Stripe (4.99 * 100 is not exactly 499 in floating point). */
export const planCents = (plan: keyof typeof plans) => Math.round(plans[plan].price * 100);
export type Plan = keyof typeof plans;
export type Funding = "own" | "studio";
/** picture, clip and singing are music video items (Dec 2026); they finish minutes later, so they settle when the result arrives.
 *  "song" is a song made with the Studio voice (ACE-Step, two takes); "music" is the premium ElevenLabs voice. */
export type Operation = "song" | "music" | "lyrics" | "captions" | "stems" | "voice" | "picture" | "clip" | "singing";
export const visualOperations: readonly Operation[] = ["picture", "clip", "singing"];
/** Approved by the owner on 2 Dec 2026: 3 credits a scene picture, 20 a 4-second moving clip, 6 a second of singing shot. */
export const visualPrices = { picture: 3, clip: 20, singingPerSecond: 6 } as const;
export const operationNames: Record<Operation, string> = { song: "Song (Studio voice)", music: "Song (premium voice)", lyrics: "Lyric planning", captions: "Caption processing", stems: "Stem separation", voice: "Voice design", picture: "Scene picture", clip: "Moving clip", singing: "Singing shot" };
export function creditPrice(operation: Operation, seconds: number) {
  // Approved 2 Dec 2026. Writing lyrics and word-by-word timing are free; lyric videos are made on the creator's device.
  if (operation === "song") return seconds > 180 ? 15 : 10;
  if (operation === "music") return Math.max(1, Math.ceil(Math.max(0, seconds) / 60)) * 15;
  if (operation === "lyrics" || operation === "captions") return 0;
  if (operation === "voice") return 0; // Personal connection only; never use the business key.
  if (operation === "picture") return visualPrices.picture;
  if (operation === "clip") return visualPrices.clip;
  if (operation === "singing") return Math.ceil(Math.max(0, seconds) * visualPrices.singingPerSecond);
  return Math.ceil(seconds * 12 / 60); // stems
}
export type CreditAccount = { owner: string; plan: Plan; funding: Funding; status: "free" | "beta" | "active" | "paused"; balance: number; period_start: number; period_end: number; last_change: string };
export type UsageJob = { id: string; operation: Operation; funding: Funding; credits: number; seconds: number; status: "held" | "complete" | "refunded"; created_at: number; updated_at: number };
export type CreditsData = { account: Omit<CreditAccount, "last_change">; plans: typeof plans; managedAvailable: boolean;
  billingActive: boolean; limits: { concurrent: number; daily: number; musicSeconds: number; uploadMB: number };
  held: number; active: number; today: number; used: number; expired: boolean; jobs: UsageJob[];
  ledger: { id: string; amount: number; kind: string; note: string; created_at: number }[]; owner: boolean;
};
export type CreditQuote = { operation: Operation; seconds: number; credits: number; funding: Funding; available: number; enabled: boolean; message: string };
