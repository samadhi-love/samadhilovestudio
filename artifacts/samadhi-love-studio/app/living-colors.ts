/**
 * Living colors (Samadhi approved Dec 15 2026): the Studio drifts through three looks, each held for
 * about 2 minutes and blended into the next over about 10 seconds. Gold stays in every look.
 * The look follows the clock, so moving between pages never restarts it. People who ask their
 * device for reduced motion get one steady look, and anyone can keep one look in Settings.
 */
export const looks = [
  { id: "a", name: "Midnight & Gold", target: 222, spread: 0.3, sat: 0.72, light: 0.95, tint: "#1d3a6e" },
  { id: "b", name: "Studio Night", target: 185, spread: 0.2, sat: 0.14, light: 0.86, tint: "#2a2f35" },
  { id: "c", name: "Sunset Stage", target: 352, spread: 0.3, sat: 0.78, light: 0.95, tint: "#7a2e3e" },
] as const;
export type LookId = (typeof looks)[number]["id"];
export type LookChoice = "auto" | LookId;
export const lookHoldMs = 2 * 60 * 1000;
export const lookStorageKey = "versual:look";

/** Which look the clock is on, and when the next one starts. */
export function clockLook(now: number) {
  const slot = Math.floor(now / lookHoldMs);
  return { id: looks[((slot % looks.length) + looks.length) % looks.length].id as LookId, nextAt: (slot + 1) * lookHoldMs };
}
export function readChoice(value: string | null | undefined): LookChoice {
  return value === "a" || value === "b" || value === "c" ? value : "auto";
}

/**
 * Runs in <head> before the page paints, so there is no flash of the old purple. It mirrors
 * clockLook/readChoice; tests check that the two agree.
 */
export const earlyLookScript = `(function(){try{var d=document.documentElement,c=null;try{c=localStorage.getItem(${JSON.stringify(lookStorageKey)})}catch(e){}
var ids=["a","b","c"],still=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
var id=ids.indexOf(c)>=0?c:still?"a":ids[Math.floor(Date.now()/${lookHoldMs})%3];d.setAttribute("data-vs-look",id);d.setAttribute("data-vs-choice",ids.indexOf(c)>=0?c:"auto")}catch(e){}})();`;
