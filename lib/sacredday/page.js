// The Sacred Day room at /sacred-day (Samadhi, Dec 11 2026): enter any date and see what it means across the
// traditions, each with its source, then one combined teaching. Beside the tarot and the birth chart.
import { SOURCES, SACRED_DAY_LINE } from "./meanings.js";

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const year = new Date().getUTCFullYear();

export function sacredDayMain(version) {
  return `<section class="bc-room sd-room"><div class="wrap">
<p class="tr-leave"><a class="btn stone-btn" href="/">&#8592; Leave the Sacred Day room</a></p>

<div class="bc-stone bc-intro">
<figure class="sd-fig sd-fig-codex"><img src="/images/sd-dresden-codex.jpg" width="640" height="1374" alt="A painted page of the Dresden Codex: seated Maya figures in red, green and black, with columns of glyphs and dot-and-bar numbers" loading="lazy" decoding="async"><figcaption>A page of the <b>Dresden Codex</b>, one of only four Maya books that survive, painted by Maya scribes about 800 years ago. The small signs beside the red and black dots and bars are day signs and numbers of the 260-day sacred count. <span class="sd-credit">Public domain, from Förstemann's 1880 edition, via Wikimedia Commons.</span></figcaption></figure>
<h2>What does a day hold?</h2>
<p>Enter any date: your birthday, a wedding, the birth of a child, or a day that changed your life. You will see what that day means in many traditions at once: its <b>Mayan galactic signature</b> (kin) and the day of the traditional Maya count, its <b>numbers</b>, its <b>Sun sign</b> in Western and Vedic astrology, its <b>Chinese</b> year, its <b>Celtic tree</b>, its <b>planetary day</b>, the same day in <b>calendars of the world</b>, and any <b>holy days</b> that fall on it. Every part says where it comes from.</p>
<p class="bc-line">${esc(SACRED_DAY_LINE)}</p>
</div>

<form class="bc-stone sd-form" data-sd-form autocomplete="off" novalidate>
<label class="sd-date">The date<input type="date" name="date" required min="1800-01-01" max="2199-12-31"></label>
<p class="bc-error" data-sd-error role="alert" hidden></p>
<div class="tr-actions"><button type="submit" class="btn stone-btn stone-btn-glow">Open this day</button><button type="button" class="btn stone-btn" data-sd-today>Today</button></div>
<p class="fine">Only the date is needed: no name, no account, no email. For your rising sign and the full Vedic chart, the hour and place of birth matter too: <a href="/birth-chart">Your Birth Chart</a>.</p>
</form>

<div class="sd-result" data-sd-result hidden aria-live="polite"></div>

<details class="bc-stone bc-help"><summary>Where these meanings come from</summary>
<ul>${Object.entries({ "Mayan Dreamspell": SOURCES.dreamspell, "Traditional Maya count": SOURCES.maya, Numerology: SOURCES.numerology, "Western astrology": SOURCES.western, "Vedic astrology": SOURCES.vedic, "Chinese zodiac": SOURCES.chinese, "Celtic trees": SOURCES.celtic, "Planetary days": SOURCES.planetary, "World calendars": SOURCES.calendars, "Holy days": SOURCES.holy }).map(([k, v]) => `<li><b>${k}</b>: ${esc(v)}</li>`).join("")}</ul>
<p>All the counting is done by this site's own code, from published methods, and checked against known dates (for example, 21 December 2012 is Kin 207 Blue Crystal Hand in the Dreamspell and 4 Ajaw, 13.0.0.0.0, in the traditional Maya count). All the meanings are written for SAMADHI LOVE. To read the Dreamspell's original words by José Argüelles, visit the <a href="https://lawoftime.org" rel="noopener" target="_blank">Foundation for the Law of Time</a>.</p>
</details>

<p class="tr-leave"><a class="btn stone-btn" href="/">&#8592; Leave the Sacred Day room</a></p>
<p class="fine tr-fine">Free. The date you enter is used only to calculate this page and write its teaching; it is not kept, not put in any web address and not used for statistics. Readings are for reflection and spiritual guidance only; they do not replace medical, legal, financial or professional advice.</p>
</div></section>
<script src="/sacred-day.js?v=${version}" defer></script>`;
}

export const SACRED_DAY_BUTTON = `<a class="btn stone-btn sacred-day-tab" href="/sacred-day"><svg class="btn-ico" width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="6.5" width="22" height="21" rx="2"/><path d="M5 12h22M11 3.5v5M21 3.5v5"/><path d="M16 15.2 17 18.6 20.4 19.6 17 20.6 16 24 15 20.6 11.6 19.6 15 18.6Z" stroke-width=".9"/></svg>Your Sacred Day</a>`;
export const SACRED_DAY_YEAR = year;
