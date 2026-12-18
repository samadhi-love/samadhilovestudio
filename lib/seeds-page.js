// The 365 Seeds of Light pages (Samadhi, Dec 17 2026): today's seed at /well-of-wisdom/seeds, each day's seed at
// /well-of-wisdom/seeds/YYYY-MM-DD, a search by date and by word, and every earlier seed below.
// Visitors only ever see seeds whose day has come; Samadhi (signed in) sees every one, marked.
import { allSeeds, shownSeeds, todaysSeed, seedOn, seedImage, seedDay, firstDate, addDays } from "./seeds.js";

const e = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const SEEDS_BASE = "/well-of-wisdom/seeds";
export const seedUrl = (s) => `${SEEDS_BASE}/${s.date}`;
const at = (date) => new Date(date + "T12:00:00Z");
export const dateEn = (date) => new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(at(date));
const dateAr = (date) => new Intl.DateTimeFormat("ar", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC", numberingSystem: "latn" }).format(at(date));
const seedNo = (s) => (s.n ? `Seed ${String(s.n).padStart(3, "0")} of 365` : "");
const short = (t, n = 150) => (t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t);

function featured(s, { owner, day, ch }) {
  const future = s.date > day, label = seedNo(s);
  const shown = shownSeeds(owner ? "9999-12-31" : day, ch).filter((x) => owner || !x.hidden);
  const i = shown.findIndex((x) => x.key === s.key);
  const prev = i > 0 ? shown[i - 1] : null, next = i >= 0 && i < shown.length - 1 ? shown[i + 1] : null;
  const ratio = s.w && s.h ? ` width="${s.w > s.h ? 1080 : Math.round(1080 * s.w / s.h)}" height="${s.w > s.h ? Math.round(1080 * s.h / s.w) : 1080}"` : "";
  return `<article class="sol-seed" data-sol-seed data-url="${e(seedUrl(s))}" data-text="${e(s.en)}">
${owner && (future || s.hidden) ? `<p class="sol-owner-note">${s.hidden ? "Hidden from visitors." : `Private until ${e(dateEn(s.date))}: only you can see this seed now.`} <a href="/owner/seeds#${e(s.key)}">Edit</a></p>` : ""}
<p class="sol-date"><span>${e(dateEn(s.date))}</span>${label ? ` <span class="sol-no">· ${e(label)}</span>` : ""}<span class="sol-date-ar" lang="ar" dir="rtl">${e(dateAr(s.date))}</span></p>
<figure class="sol-figure"><a href="${e(seedImage(s))}" class="sol-zoom" aria-label="Open the full picture"><img src="${e(seedImage(s))}" alt="${e(s.en)} — Samadhi"${ratio} decoding="async" fetchpriority="high"></a></figure>
<div class="sol-words">
<blockquote class="sol-en">“${e(s.en)}”</blockquote>
${s.ar ? `<blockquote class="sol-ar" lang="ar" dir="rtl">«${e(s.ar)}»</blockquote>` : ""}
<p class="sol-sign">— Samadhi</p></div>
<div class="sol-actions"><button type="button" class="btn btn-gold" data-sol-share>Share this seed</button>
<a class="btn btn-ghost" href="${e(seedImage(s))}" download="365-Seeds-of-Light-${e(s.date)}.webp">⤓ Save the picture</a>
<button type="button" class="btn btn-ghost" data-sol-copy>Copy link</button></div>
<p class="sol-copied" data-sol-copied role="status" hidden>Link copied.</p>
<nav class="sol-nav" aria-label="Other days">${prev ? `<a href="${e(seedUrl(prev))}" rel="prev">‹ ${e(dateEn(prev.date))}</a>` : "<span></span>"}${next ? `<a href="${e(seedUrl(next))}" rel="next">${e(dateEn(next.date))} ›</a>` : "<span></span>"}</nav>
</article>`;
}

function finder(day, owner, ch, notice) {
  const min = firstDate(ch) || day;
  return `<section class="sol-find" aria-labelledby="sol-find-h"><h2 id="sol-find-h">Find a seed <span lang="ar" dir="rtl">ابحث عن بذرة</span></h2>
${notice ? `<p class="sol-notice" role="status">${e(notice)}</p>` : ""}
<form class="sol-find-row" method="get" action="${SEEDS_BASE}/find"><label>By date<input type="date" name="date" min="${e(min)}"${owner ? "" : ` max="${e(day)}"`} required></label><button class="btn btn-gold" type="submit">Show that day</button></form>
<div class="sol-find-row"><label>By word, in English or Arabic<input type="search" data-sol-search placeholder="love, karma, الحكمة…" autocomplete="off"></label></div>
<p class="sol-count" data-sol-count aria-live="polite"></p></section>`;
}

function gallery(list, owner, day) {
  if (!list.length) return "";
  const items = [...list].reverse().map((s) => {
    const upcoming = s.date > day;
    return `<li class="sol-tile${upcoming ? " sol-upcoming" : ""}${s.hidden ? " sol-hidden" : ""}" data-sol-tile data-text="${e((s.en + " " + s.ar + " " + s.date + " " + dateEn(s.date)).toLowerCase())}">
<a href="${e(seedUrl(s))}"><img src="${e(seedImage(s, true))}" alt="" loading="lazy" decoding="async"><span class="sol-tile-date">${e(dateEn(s.date).replace(/^\w+, /, ""))}${owner && upcoming ? " · upcoming" : ""}${owner && s.hidden ? " · hidden" : ""}</span><span class="sol-tile-words">${e(short(s.en, 110))}</span></a></li>`;
  }).join("");
  return `<section class="sol-gallery" aria-labelledby="sol-all-h"><h2 id="sol-all-h">${owner ? "Every seed (you see the upcoming ones too)" : "The seeds so far"} <span lang="ar" dir="rtl">البذور حتى الآن</span></h2>
<ul class="sol-grid" data-sol-grid>${items}</ul><p class="sol-none" data-sol-none hidden>No seed matches those words yet.</p></section>`;
}

export function seedsMain({ selected = null, owner = false, ch, notice = "", version = "" }) {
  const day = seedDay();
  const s = selected || todaysSeed(day, ch);
  const list = owner ? allSeeds(ch).filter((x) => x.date) : shownSeeds(day, ch);
  const first = firstDate(ch);
  const waiting = !s ? `<article class="sol-seed sol-waiting"><p class="sol-date">${first ? `The first seed arrives on ${e(dateEn(first))}.` : "The first seed is on its way."}</p><p>One day. One wisdom. One opportunity to grow.</p></article>` : "";
  return `<div class="sol" data-sol>
<header class="sol-head"><p class="sol-eyebrow"><a href="/well-of-wisdom">‹ The Well of Wisdom</a></p>
<h2 class="sol-title" lang="ar" dir="rtl">٣٦٥ بذرة من نور</h2>
<p class="sol-slogan" lang="ar" dir="rtl">يوم واحد، حكمة واحدة، وفرصة جديدة للارتقاء.</p>
${selected && selected.date !== day && todaysSeed(day, ch) ? `<p class="sol-today-link"><a href="${SEEDS_BASE}">See today's seed ›</a></p>` : ""}</header>
${s ? featured(s, { owner, day, ch }) : waiting}
${finder(day, owner, ch, notice)}
${gallery(list, owner, day)}
</div><script src="/seeds.js?v=${e(version)}" defer></script>`;
}

export function seedsMeta(selected, ch) {
  const s = selected || todaysSeed(seedDay(), ch);
  if (!s) return { title: "365 Seeds of Light · ٣٦٥ بذرة من نور", description: "One day. One wisdom. One opportunity to grow. A new seed of wisdom by Samadhi every day, in English and Arabic.", image: null };
  return {
    title: selected ? `${short(s.en, 70)} · 365 Seeds of Light` : "365 Seeds of Light · Today's seed",
    description: `${short(s.en, 160)} — Samadhi. ${dateEn(s.date)}.`,
    image: { src: seedImage(s), alt: `${s.en} — Samadhi` },
  };
}

// The small invitation at the top of the Well of Wisdom page.
export function seedsTeaser(ch) {
  const s = todaysSeed(seedDay(), ch);
  const first = firstDate(ch);
  return `<aside class="sol-teaser"><a href="${SEEDS_BASE}">${s ? `<img src="${e(seedImage(s, true))}" alt="" loading="lazy" decoding="async">` : ""}<span><b>365 Seeds of Light</b> <span lang="ar" dir="rtl">٣٦٥ بذرة من نور</span><br>
${s ? `Today's seed: “${e(short(s.en, 120))}”` : first ? `The first seed arrives on ${e(dateEn(first))}.` : ""}<br><span class="sol-teaser-go">Open today's seed ›</span></span></a></aside>`;
}
export { addDays };
