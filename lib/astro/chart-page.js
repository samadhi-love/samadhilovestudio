// The Birth Chart room at /birth-chart (Samadhi, Dec 9 2026): a free natal chart, Western or Vedic,
// calculated on this server and read by the AI from the exact placements.
import { CHART_LINE, READING_KEY } from "./meanings.js";
import { CHART_UI_AR, ORD_AR } from "../i18n/ar.js";
import { NAMES_AR } from "./report-ar.js";

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const year = new Date().getUTCFullYear();

export function chartRoomMain(version, lang = "en") {
  if (lang === "ar") return chartRoomArabic(version);
  return `<section class="bc-room"><div class="wrap">
<p class="tr-leave"><a class="btn stone-btn" href="/">&#8592; Leave the birth chart room</a> <a class="btn stone-btn" href="/ar/birth-chart" lang="ar" hreflang="ar">العربية</a></p>

<div class="bc-stone bc-intro">
<h2>What do I need to get my birth chart?</h2>
<p>Three things: your <b>birth date</b>, your <b>local birth time</b> (as written on the birth record, if you have it) and your <b>birthplace</b>. No account, no email and no street address. Your name is optional and only labels your report.</p>
<p class="bc-line">${esc(CHART_LINE)}</p>
</div>

<form class="bc-stone bc-form" data-bc-form autocomplete="off" novalidate>
<div class="bc-grid">
<label>Name (optional)<input name="name" maxlength="60" placeholder="Only used as a label on your report"></label>
<label>Birth date<input type="date" name="date" required min="1800-01-01" max="${year}-12-31"></label>
<fieldset class="bc-time"><legend>Birth time</legend>
<div class="bc-certain">
<label><input type="radio" name="timeMode" value="exact" checked> Exact</label>
<label><input type="radio" name="timeMode" value="approx"> Approximate</label>
<label><input type="radio" name="timeMode" value="unknown"> Unknown</label>
</div>
<div class="bc-time-row" data-bc-time-row>
<label>Local time<input type="time" name="time" step="60"></label>
<label data-bc-range hidden>Could be off by<select name="range"><option value="15">15 minutes</option><option value="30" selected>30 minutes</option><option value="60">1 hour</option><option value="120">2 hours</option><option value="180">3 hours</option><option value="360">6 hours</option></select></label>
</div>
<p class="fine">Use the time shown on the birth record. Even a few minutes can move the rising sign or a house cusp, especially near a sign boundary. If you know only "morning" or "evening", choose Approximate and a wide window.</p>
</fieldset>
<div class="bc-place">
<label for="bc-place-q">Birthplace (city or town)</label>
<input id="bc-place-q" data-bc-place-q role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="bc-place-list" placeholder="Start typing, for example Beirut or Myrtle Beach">
<input type="hidden" name="placeId" data-bc-place-id>
<ul id="bc-place-list" class="bc-place-list" role="listbox" data-bc-place-list hidden></ul>
<p class="fine" data-bc-place-picked>Choose your birthplace from the list. Places are searched on this site only; nothing is sent to another service. If your village is not listed, choose the nearest town.</p>
</div>
<fieldset class="bc-tradition"><legend>Tradition</legend>
<label><input type="radio" name="zodiac" value="western" checked> Western (tropical zodiac)</label>
<label><input type="radio" name="zodiac" value="vedic"> Vedic, Jyotish (sidereal zodiac, Lahiri)</label>
<div data-bc-houses><label>House system<select name="houses"><option value="placidus" selected>Placidus (most common in the West)</option><option value="whole-sign">Whole Sign (the oldest system)</option></select></label></div>
</fieldset>
</div>
<p class="bc-error" data-bc-error role="alert" hidden></p>
<div class="tr-actions"><button type="submit" class="btn stone-btn stone-btn-glow">Generate my birth chart</button><button type="button" class="btn stone-btn" data-bc-sample>Explore a sample chart</button></div>
</form>

<div class="bc-result" data-bc-result hidden aria-live="polite"></div>

<details class="bc-stone bc-help"><summary>How a birth chart works</summary>
<p>A natal chart, also called a birth chart, maps the apparent positions of the Sun, Moon and planets at the moment of birth, and, when the birth time is known, how they stood toward the horizon and the meridian of the birthplace. The calculator turns your local birth time into Universal Time using the time-zone rules in force at that place and date, then calculates the positions, the Ascendant and Midheaven, and the houses you see on the wheel.</p>
<p>In Western astrology the tropical zodiac divides the Sun's path into twelve equal signs, beginning at the March equinox. Vedic astrology (Jyotish) measures the signs against the fixed stars, the sidereal zodiac, which today sits about 24° behind the tropical one, so many planets fall one sign earlier. Houses divide the chart into areas of life, with boundaries set by the chosen house system. Aspects are the angles between placements.</p>
<p>The positions and angles are astronomy and can be checked. Their meanings come from the astrological traditions, as symbols for reflection. ${esc(CHART_LINE)}</p>
<p><b>A quick reading key:</b></p><ul>${READING_KEY.map(([k, v]) => `<li><b>${k}</b>: ${v}</li>`).join("")}</ul>
</details>

<details class="bc-stone bc-help"><summary>Why do two charts differ?</summary>
<ol>
<li><b>Birth time.</b> The rising sign moves about one degree every four minutes.</li>
<li><b>Birthplace.</b> A different town changes the angles and houses.</li>
<li><b>Historical time zone.</b> Daylight saving, war time and old local mean time change the clock. This report shows the exact UTC offset used.</li>
<li><b>Zodiac.</b> Western (tropical) and Vedic (sidereal) differ by about 24°.</li>
<li><b>House system.</b> Placidus and Whole Sign can put the same planet in different houses. In Whole Sign, the Midheaven can fall outside the 10th house.</li>
<li><b>Lunar node.</b> This site uses the mean node; some sites use the true node, which can differ by up to about 1½°.</li>
<li><b>Aspect orbs.</b> Astrologers use different allowances, so one site may list an aspect another leaves out.</li>
</ol></details>

<p class="tr-leave"><a class="btn stone-btn" href="/">&#8592; Leave the birth chart room</a></p>
<p class="fine tr-fine">Free. Your birth details are used only to calculate your chart and write your reading; they are not kept, not put in any web address and not used for statistics. Positions are calculated with Astronomy Engine (VSOP87 and NOVAS models, accurate to about one arcminute) and checked against the Swiss Ephemeris of Astrodienst; places from GeoNames (CC BY 4.0); historical time zones from the IANA Time Zone Database. Readings are for reflection and spiritual guidance only; they do not replace medical, legal, financial or professional advice.</p>
</div></section>
<script src="/birth-chart.js?v=${version}" defer></script>`;
}

export const CHART_BUTTON = `<a class="btn stone-btn" href="/birth-chart">Your Birth Chart</a>`;

// Samadhi (Dec 10, 2026): the same room in Arabic, right to left. Same calculation, Arabic words.
const AR_EXTRA = { lang: "ar", min: "دقيقة", occurrence: "المرة {n} من 2", inW: "في", orW: "أو", orJoin: " أو ", comma: "،", R: "ر", retroT: "راجع ظاهريًا", aspectsL: "النظرات",
  retroNote: "الرجوع يعني أن الكوكب يبدو متحركًا إلى الوراء كما يُرى من الأرض؛ ويُقرأ تقليديًا محورًا يعمل في الداخل أو يطلب أن يُراجَع.", chartAngle: "وتد من أوتاد الخريطة",
  of: "من", placementH: "الموقع", orbsUsed: "الهوامش المستعملة:", dashaShift: "مع وقت ميلاد غير مؤكد قد تتغير التواريخ.", errMake: "تعذّر إنشاء الخريطة.", errAsk: "تعذّرت الإجابة الآن. يُرجى المحاولة مرة أخرى.", errLine: "انقطع الاتصال. يُرجى المحاولة مرة أخرى.",
  tzW: "المنطقة الزمنية", wheelLabel: "دائرة خريطتك. كل موقع مذكور أيضًا في الجداول أدناه.", houseT: "البيت", noAsc: "(دون وقت الميلاد تبدأ الدائرة من 0° الحمل.)", askDasha: "في أيّ دور أنا؟", useOther: "استعمل المرة الأخرى" };

function chartRoomArabic(version) {
  const U = CHART_UI_AR, opts = [15, 30, 60, 120, 180, 360];
  const ui = JSON.stringify({ ...U, ...AR_EXTRA, ord: ORD_AR, names: NAMES_AR }).replace(/</g, "\\u003c");
  return `<section class="bc-room" lang="ar" dir="rtl"><div class="wrap">
<p class="tr-leave"><a class="btn stone-btn" href="/">${esc(U.leave)}</a> <a class="btn stone-btn" href="/birth-chart" lang="en" hreflang="en" dir="ltr">${esc(U.english)}</a></p>

<div class="bc-stone bc-intro">
<h2>${esc(U.needTitle)}</h2>
<p>${U.needText}</p>
<p class="bc-line">${esc(U.line)}</p>
</div>

<form class="bc-stone bc-form" data-bc-form autocomplete="off" novalidate>
<div class="bc-grid">
<label>${esc(U.name)}<input name="name" maxlength="60" placeholder="${esc(U.namePh)}"></label>
<label>${esc(U.date)}<input type="date" name="date" required min="1800-01-01" max="${year}-12-31" dir="ltr"></label>
<fieldset class="bc-time"><legend>${esc(U.time)}</legend>
<div class="bc-certain">
<label><input type="radio" name="timeMode" value="exact" checked> ${esc(U.exact)}</label>
<label><input type="radio" name="timeMode" value="approx"> ${esc(U.approx)}</label>
<label><input type="radio" name="timeMode" value="unknown"> ${esc(U.unknown)}</label>
</div>
<div class="bc-time-row" data-bc-time-row>
<label>${esc(U.localTime)}<input type="time" name="time" step="60" dir="ltr"></label>
<label data-bc-range hidden>${esc(U.offBy)}<select name="range">${opts.map((m, i) => `<option value="${m}"${m === 30 ? " selected" : ""}>${esc(U.ranges[i])}</option>`).join("")}</select></label>
</div>
<p class="fine">${esc(U.timeNote)}</p>
</fieldset>
<div class="bc-place">
<label for="bc-place-q">${esc(U.place)}</label>
<input id="bc-place-q" data-bc-place-q role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="bc-place-list" placeholder="${esc(U.placePh)}">
<input type="hidden" name="placeId" data-bc-place-id>
<ul id="bc-place-list" class="bc-place-list" role="listbox" data-bc-place-list hidden dir="ltr"></ul>
<p class="fine" data-bc-place-picked>${esc(U.placeNote)}</p>
</div>
<fieldset class="bc-tradition"><legend>${esc(U.tradition)}</legend>
<label><input type="radio" name="zodiac" value="western" checked> ${esc(U.western)}</label>
<label><input type="radio" name="zodiac" value="vedic"> ${esc(U.vedic)}</label>
<div data-bc-houses><label>${esc(U.houses)}<select name="houses"><option value="placidus" selected>${esc(U.placidus)}</option><option value="whole-sign">${esc(U.wholeSign)}</option></select></label></div>
</fieldset>
</div>
<p class="bc-error" data-bc-error role="alert" hidden></p>
<div class="tr-actions"><button type="submit" class="btn stone-btn stone-btn-glow">${esc(U.generate)}</button><button type="button" class="btn stone-btn" data-bc-sample>${esc(U.sample)}</button></div>
</form>

<div class="bc-result" data-bc-result hidden aria-live="polite"></div>

<details class="bc-stone bc-help"><summary>${esc(U.howTitle)}</summary>${U.how}</details>
<details class="bc-stone bc-help"><summary>${esc(U.whyTitle)}</summary><ol>${U.why.map((w) => `<li>${w}</li>`).join("")}</ol></details>

<p class="tr-leave"><a class="btn stone-btn" href="/">${esc(U.leave)}</a></p>
<p class="fine tr-fine">${esc(U.fine)}</p>
</div></section>
<script type="application/json" id="bc-ui">${ui}</script>
<script src="/birth-chart.js?v=${version}" defer></script>`;
}
