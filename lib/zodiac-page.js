// THE ZODIAC FREQUENCY pages (Samadhi, Dec 17 2026): the album gallery and one page for each sign,
// in English (/zodiac-frequency) and Arabic (/ar/zodiac-frequency). Songs play in the site's one Player.
import { pick, entryArt, wheelArt, songOf, isPublicEntry, datesText, monthNames, sectionKeys } from "./zodiac.js";
import { ELEMENTS, SECTION_LABELS } from "./zodiac-content.js";
import { AREAS } from "./ai/zodiac-reader.js";
import { skyFor, skyLine } from "./sky.js";
import { today } from "./ai/usage.js";

const e = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const paras = (text) => String(text || "").split(/\n{2,}/).map((p) => `<p>${e(p).replace(/\n/g, "<br>")}</p>`).join("");
export const base = (lang) => (lang === "ar" ? "/ar/zodiac-frequency" : "/zodiac-frequency");

const UI = {
  en: { know: "Discover My Sign", explore: "Explore All Signs", album: "Play the Album", month: "Birth month", day: "Day", find: "Show my sign",
    knowTitle: "Know your sign", knowNote: "This uses the conventional Western (tropical) dates. They are approximate and can shift by a day near the edges of each sign. It is not a birth chart; for the exact sky of your birth, visit the Birth Chart room.",
    nothingSaved: "Your birthday is not saved anywhere.", all: "All signs", signs: "The twelve signs", soon: "Coming soon", listen: "Listen", play: "Play", open: "Open", element: "Element",
    dates: "Dates", song: "Song", musical: "Sound", themes: "Themes", lyrics: "Lyrics", wisdom: "Wisdom", teaching: "A related teaching", back: "All signs", prev: "Previous sign", next: "Next sign",
    draft: "Draft · only you see this", preview: "Owner preview: drafts and unpublished signs are shown to you only, marked as drafts. Visitors see only what you published.",
    notPublished: "The whole collection is not published yet, so only you can open this page.", finale: "Bonus finale", arabic: "العربية", english: "English", noSong: "The song will play here once it is released.", today: "Today's frequency", sky: "Today's sky", skyNote: "Calculated from the real positions of the Sun and Moon; read as symbolism, not a forecast.", readTitle: "Your personal reading", area: "What would you like to explore?", yourQ: "Your question (optional)", read: "Read my frequency", more: "Ask one more question", ask: "Ask", readNote: "A reflection written by AI from this sign's traditional character. Astrology here is symbolism, not a prediction; your choices shape your path. Nothing you write is saved." },
  ar: { know: "اكتشف برجك", explore: "استكشف كل الأبراج", album: "شغّل الألبوم", month: "شهر الميلاد", day: "اليوم", find: "أظهر برجي",
    knowTitle: "اعرف برجك", knowNote: "نعتمد هنا التواريخ الغربية (الاستوائية) المعتادة. وهي تقريبية وقد تتغيّر بيوم واحد عند حدود كل برج. هذه ليست خريطة ميلاد؛ لمعرفة سماء ميلادك بدقة زر غرفة خريطة الميلاد.",
    nothingSaved: "لا يُحفظ تاريخ ميلادك في أي مكان.", all: "كل الأبراج", signs: "الأبراج الاثنا عشر", soon: "قريبًا", listen: "استمع", play: "تشغيل", open: "افتح", element: "العنصر",
    dates: "التواريخ", song: "الأغنية", musical: "الموسيقى", themes: "السمات", lyrics: "الكلمات", wisdom: "حكمة", teaching: "تعليم ذو صلة", back: "كل الأبراج", prev: "البرج السابق", next: "البرج التالي",
    draft: "مسودة · تراها أنت فقط", preview: "معاينة المالك: تظهر لك المسودات والأبراج غير المنشورة فقط، مع علامة مسودة. الزوار يرون ما نشرته فقط.",
    notPublished: "المجموعة كلها لم تُنشر بعد، لذلك أنت وحدك تستطيع فتح هذه الصفحة.", finale: "الختام", arabic: "العربية", english: "English", noSong: "ستُعزف الأغنية هنا عند صدورها.", today: "تردد اليوم", sky: "سماء اليوم", skyNote: "محسوبة من المواقع الحقيقية للشمس والقمر؛ تُقرأ رمزًا لا تنبؤًا.", readTitle: "قراءتك الشخصية", area: "ماذا تحب أن تستكشف؟", yourQ: "سؤالك (اختياري)", read: "اقرأ ترددي", more: "اسأل سؤالًا آخر", ask: "اسأل", readNote: "تأمل يكتبه الذكاء الاصطناعي من الطباع التقليدية لهذا البرج. علم الأبراج هنا رمز لا تنبؤ؛ اختياراتك هي التي تصنع طريقك. لا يُحفظ شيء مما تكتبه." },
};

// One text, in the visitor's language, with a "draft" mark for the owner when it is not approved yet.
function txt(field, lang, owner, { tag = "span", cls = "", block = false } = {}) {
  const p = pick(field, lang, owner);
  if (!p) return "";
  const attrs = `${cls ? ` class="${cls}"` : ""}${p.lang !== lang ? ` lang="${p.lang}" dir="${p.lang === "ar" ? "rtl" : "ltr"}"` : ""}`;
  const mark = p.draft ? ` <small class="zf-draft">${e(UI[lang].draft)}</small>` : "";
  return block ? `<div${attrs}${p.draft ? ' data-draft=""' : ""}>${paras(p.text)}${mark}</div>` : `<${tag}${attrs}>${e(p.text)}${mark}</${tag}>`;
}
// Today's real sky (Moon phase, Moon and Sun signs), worked out by the site itself.
function skyBox(lang) {
  let line; try { line = skyLine(skyFor(today()), lang); } catch { return ""; }
  const ui = UI[lang];
  return `<p class="zf-sky"><span class="zf-sky-ico" aria-hidden="true">☾</span> <b>${e(ui.sky)}:</b> ${e(line)} <small>${e(ui.skyNote)}</small></p>`;
}
// Today's message for a sign (written each morning by the site's AI), in the page's language.
function todayText(daily, key, lang) {
  const m = daily?.signs?.[key];
  if (!m || daily.hidden?.[key]) return "";
  return lang === "ar" && m.ar ? m.ar : m.en;
}
const bothNames = (x) => `<span class="zf-name-en" lang="en" dir="ltr">${e(x.name.en)}</span><span class="zf-name-ar" lang="ar" dir="rtl">${e(x.name.ar)}</span>`;
const symbol = (x) => (x.symbol ? `<span class="zf-symbol" aria-hidden="true">${e(x.symbol)}\ufe0e</span>` : `<span class="zf-symbol zf-symbol-all" aria-hidden="true">✦</span>`);

export function shownEntries(data, owner) { return data.entries.filter((x) => owner || isPublicEntry(data, x)); }
// The album's songs in track order: only released signs for visitors; everything linked for the owner.
export function albumSongs(data, songs, owner) {
  return shownEntries(data, owner).filter((x) => owner || x.status === "published").map((x) => songOf(x, songs)).filter(Boolean)
    .filter((s, i, all) => all.findIndex((y) => y.id === s.id) === i);
}
const playable = (x, songs, owner) => (owner || x.status === "published") ? songOf(x, songs) : null;

function wheel(data, shown, lang) {
  const signs = shown.filter((x) => x.kind === "sign");
  const art = wheelArt(data.collection);
  const items = signs.map((x) => {
    // Aries at the top, then clockwise; placed by angle inside the square wheel (percent of its size).
    // With the picture, each symbol sits in the middle of its own gold segment (Aries just right of the top).
    const a = ((x.order - 1) * 30 - 90 + (art ? 15 : 0)) * Math.PI / 180, r = art ? 32.6 : 41;
    const pos = `left:${(50 + r * Math.cos(a)).toFixed(2)}%;top:${(50 + r * Math.sin(a)).toFixed(2)}%`;
    return `<a class="zf-wheel-sign zf-el-${e(x.element)}" style="${pos}" href="${base(lang)}/${e(x.key)}" aria-label="${e(lang === "ar" ? x.name.ar : x.name.en)}"><span aria-hidden="true">${e(x.symbol)}\ufe0e</span></a>`;
  }).join("");
  return `<figure class="zf-wheel${art ? " has-art" : ""}" data-zf-wheel>${art ? `<img src="${e(art)}" alt="" width="1000" height="1000" decoding="async" fetchpriority="high">` : `<span class="zf-wheel-ring" aria-hidden="true"></span>`}
<nav class="zf-wheel-signs" aria-label="${e(UI[lang].signs)}">${items}</nav></figure>`;
}

function card(x, songs, lang, owner, daily = null) {
  const ui = UI[lang], song = playable(x, songs, owner), art = entryArt(x);
  const link = `${base(lang)}/${e(x.key)}`;
  const status = x.status !== "published" ? `<span class="zf-status">${e(x.status === "soon" ? ui.soon : ui.draft)}</span>` : "";
  const play = song ? `<button type="button" class="zf-play" data-song-play="${e(song.id)}" aria-label="${e(ui.play)}: ${e(x.song.en)}">▶ ${e(ui.listen)}</button>` : `<span class="zf-soon">${e(ui.soon)}</span>`;
  return `<article class="zf-card zf-el-${e(x.element || "all")}${x.kind === "finale" ? " zf-card-finale" : ""}" data-zf-card data-element="${e(x.element || "all")}" id="zf-${e(x.key)}">
<a class="zf-card-art" href="${link}" tabindex="-1" aria-hidden="true">${art ? `<img src="${e(art)}" alt="" width="600" height="600" loading="lazy" decoding="async">` : symbol(x)}</a>
<div class="zf-card-body">${status}<p class="zf-card-num">${x.kind === "finale" ? e(ui.finale) : String(x.order).padStart(2, "0")}${x.symbol ? ` · <span aria-hidden="true">${e(x.symbol)}\ufe0e</span>` : ""}</p>
<h3><a href="${link}">${bothNames(x)}</a></h3>
${x.element ? `<p class="zf-meta">${e(ELEMENTS[x.element][lang])} · ${e(datesText(x, lang))}</p>` : ""}
<p class="zf-song" lang="en" dir="ltr">${e(x.song.en)}</p>${txt(x.musical, lang, owner, { tag: "p", cls: "zf-musical" })}
${(() => { const t = todayText(daily, x.key, lang); return t ? `<p class="zf-today-mini"><b>${e(UI[lang].today)}:</b> ${e(t.split(/(?<=[.!؟?])\s/)[0])}</p>` : ""; })()}
<div class="zf-card-actions">${play}<a class="zf-more" href="${link}">${e(ui.open)}</a></div></div></article>`;
}

function knowForm(lang) {
  const ui = UI[lang], M = monthNames(lang);
  return `<section class="zf-know" id="zf-know" aria-labelledby="zf-know-h"><h2 id="zf-know-h">${e(ui.knowTitle)}</h2>
<form class="zf-know-form" method="get" action="${base(lang)}/sign" data-zf-know data-base="${base(lang)}">
<label>${e(ui.month)}<select name="month" required><option value=""></option>${M.map((m, i) => `<option value="${i + 1}">${e(m)}</option>`).join("")}</select></label>
<label>${e(ui.day)}<select name="day" required><option value=""></option>${Array.from({ length: 31 }, (_, i) => `<option>${i + 1}</option>`).join("")}</select></label>
<button type="submit" class="btn btn-gold">${e(ui.find)}</button></form>
<p class="zf-fine">${e(ui.knowNote)} ${e(ui.nothingSaved)}</p></section>`;
}

export function zodiacMain({ data, songs, lang = "en", owner = false, daily = null }) {
  const ui = UI[lang], c = data.collection, shown = shownEntries(data, owner);
  const signs = shown.filter((x) => x.kind === "sign"), finale = shown.find((x) => x.kind === "finale");
  const album = albumSongs(data, songs, owner);
  const other = lang === "ar" ? `<a class="zf-lang" href="/zodiac-frequency" hreflang="en" lang="en">${ui.english}</a>` : `<a class="zf-lang" href="/ar/zodiac-frequency" hreflang="ar" lang="ar">${ui.arabic}</a>`;
  const filters = ["all", "fire", "earth", "air", "water"].map((k, i) => `<button type="button" class="zf-filter${k === "all" ? "" : " zf-el-" + k}" data-zf-filter="${k}" aria-pressed="${i ? "false" : "true"}">${e(k === "all" ? ui.all : ELEMENTS[k][lang])}</button>`).join("");
  return `<div class="zf" data-zf>
${owner ? `<p class="zf-owner-note">${e(ui.preview)}${c.published ? "" : " " + e(ui.notPublished)} <a href="/owner/zodiac">Edit</a></p>` : ""}
<section class="zf-hero">${wheel(data, shown, lang)}
<div class="zf-hero-text">${other}<h2 class="zf-title"><span lang="en" dir="ltr">${e(c.title.en)}</span><span class="zf-title-ar" lang="ar" dir="rtl">${e(c.title.ar)}</span></h2>
<p class="zf-slogan">${txt(c.slogan, lang, owner)}</p>${txt(c.intro, lang, owner, { block: true, cls: "zf-intro" })}
<div class="zf-actions"><a class="btn btn-gold" href="#zf-know">${e(ui.know)}</a><a class="btn btn-ghost" href="#zf-signs">${e(ui.explore)}</a>${album.length ? `<button type="button" class="btn btn-ghost" data-song-play="${e(album[0].id)}">▶ ${e(ui.album)}</button>` : ""}</div></div></section>
${knowForm(lang)}
<section class="zf-signs" id="zf-signs" aria-labelledby="zf-signs-h"><h2 id="zf-signs-h">${e(ui.signs)}</h2>
${skyBox(lang)}
<div class="zf-filters" role="group" aria-label="${e(ui.element)}">${filters}</div>
<div class="zf-grid">${signs.map((x) => card(x, songs, lang, owner, daily)).join("")}</div></section>
<section class="zf-wisdom"><p lang="en" dir="ltr">${e(c.wisdom.en).replace(/\n/g, "<br>")}</p><p lang="ar" dir="rtl">${e(c.wisdom.ar).replace(/\n/g, "<br>")}</p></section>
${finale ? `<section class="zf-finale"><h2>${txt(c.finaleTitle, lang, owner)}</h2><p class="zf-finale-line">${txt(c.finaleLine, lang, owner)}</p>${txt(c.finaleText, lang, owner, { block: true })}
<div class="zf-grid zf-grid-one">${card(finale, songs, lang, owner)}</div></section>` : ""}
${txt(c.note, lang, owner, { block: true, cls: "zf-note" })}
</div>`;
}

export function zodiacSignMain({ data, entry: x, songs, lang = "en", owner = false, daily = null }) {
  const ui = UI[lang], shown = shownEntries(data, owner).filter((y) => y.kind === "sign");
  const song = playable(x, songs, owner), art = entryArt(x);
  const i = shown.findIndex((y) => y.key === x.key);
  const prev = x.kind === "sign" && shown.length > 1 ? shown[(i - 1 + shown.length) % shown.length] : null;
  const next = x.kind === "sign" && shown.length > 1 ? shown[(i + 1) % shown.length] : null;
  const sections = sectionKeys.map((k) => {
    const body = txt(x.sections?.[k], lang, owner, { block: true });
    return body ? `<details class="zf-sec"${k === "personality" ? " open" : ""}><summary>${e(SECTION_LABELS[k][lang === "ar" ? 1 : 0])}</summary>${body}</details>` : "";
  }).join("");
  const quote = txt(x.quote, lang, owner, { block: true, cls: "zf-quote" });
  const other = lang === "ar" ? `<a class="zf-lang" href="/zodiac-frequency/${e(x.key)}" hreflang="en" lang="en">${ui.english}</a>` : `<a class="zf-lang" href="/ar/zodiac-frequency/${e(x.key)}" hreflang="ar" lang="ar">${ui.arabic}</a>`;
  return `<div class="zf zf-one zf-el-${e(x.element || "all")}" data-zf>
${owner && !isPublicEntry(data, x) ? `<p class="zf-owner-note">${e(ui.preview)} <a href="/owner/zodiac/edit?key=${e(x.key)}">Edit</a></p>` : ""}
<p class="zf-crumbs"><a href="${base(lang)}#zf-signs">← ${e(ui.back)}</a>${other}</p>
<section class="zf-sign-hero"><figure class="zf-sign-art">${art ? `<img src="${e(art)}" alt="" width="900" height="900" decoding="async" fetchpriority="high">` : symbol(x)}</figure>
<div class="zf-sign-text"><p class="zf-card-num">${x.symbol ? `<span aria-hidden="true">${e(x.symbol)}\ufe0e</span> · ` : ""}${x.kind === "finale" ? e(ui.finale) : String(x.order).padStart(2, "0")}</p>
<h2 class="zf-sign-name">${bothNames(x)}</h2>
${x.element ? `<dl class="zf-facts"><div><dt>${e(ui.element)}</dt><dd>${e(ELEMENTS[x.element][lang])}</dd></div><div><dt>${e(ui.dates)}</dt><dd>${e(datesText(x, lang))}</dd></div></dl>` : ""}
<div class="zf-player"><p class="zf-song-label">${e(ui.song)}</p><p class="zf-song zf-song-big" lang="en" dir="ltr">${e(x.song.en)}</p>
${song ? `<button type="button" class="btn btn-gold zf-play-big" data-song-play="${e(song.id)}">▶ ${e(ui.listen)}</button>` : `<p class="zf-soon">${e(x.status === "soon" ? ui.soon : ui.noSong)}</p>`}
${txt(x.musical, lang, owner, { tag: "p", cls: "zf-musical" })}</div>
${txt(x.themes, lang, owner, { tag: "p", cls: "zf-themes" })}</div></section>
${(() => { const t = x.kind === "sign" ? todayText(daily, x.key, lang) : ""; return x.kind === "sign" ? `<section class="zf-today"><h3>${e(ui.today)}</h3>${skyBox(lang)}${t ? `<p>${e(t)}</p>` : ""}</section>` : ""; })()}
${x.kind === "sign" && !data.collection.readingsOff ? readingBox(x, lang) : ""}
${song?.lyrics ? `<details class="zf-sec zf-lyrics"><summary>${e(ui.lyrics)}</summary><div dir="auto">${paras(song.lyrics)}</div></details>` : ""}
${sections ? `<section class="zf-sections">${sections}</section>` : ""}
${quote ? `<section class="zf-wisdom-one"><h3>${e(ui.wisdom)}</h3>${quote}</section>` : ""}
${x.teaching && /^\/[a-z0-9/?=&#-]+$/i.test(x.teaching) ? `<p class="zf-teaching"><a href="${e(x.teaching)}">${e(ui.teaching)} →</a></p>` : ""}
<section class="zf-wisdom"><p lang="en" dir="ltr">${e(data.collection.wisdom.en).replace(/\n/g, "<br>")}</p><p lang="ar" dir="rtl">${e(data.collection.wisdom.ar).replace(/\n/g, "<br>")}</p></section>
${prev && next ? `<nav class="zf-nextprev" aria-label="${e(ui.signs)}"><a href="${base(lang)}/${e(prev.key)}" rel="prev">← ${e(ui.prev)}: ${e(lang === "ar" ? prev.name.ar : prev.name.en)}</a><a href="${base(lang)}/${e(next.key)}" rel="next">${e(ui.next)}: ${e(lang === "ar" ? next.name.ar : next.name.en)} →</a></nav>` : ""}
</div>`;
}

export function zodiacMeta({ data, entry = null, lang = "en" }) {
  const c = data.collection;
  if (!entry) return { title: lang === "ar" ? `${c.title.ar} · SAMADHI LOVE` : `${c.title.en} · ${c.title.ar}`, description: (lang === "ar" && c.slogan.showAr ? c.slogan.ar : c.slogan.en) + " " + (lang === "ar" ? "ألبوم موسيقي من SAMADHI LOVE يحتفي بالأبراج الاثني عشر." : "An album by SAMADHI LOVE celebrating the twelve zodiac archetypes in music."), image: wheelArt(c) };
  return { title: `${entry.name.en} · ${entry.name.ar} — ${entry.song.en}`, description: `${entry.song.en} · ${lang === "ar" ? "من ألبوم تردد الأبراج" : "from THE ZODIAC FREQUENCY by SAMADHI LOVE"}. ${entry.themes.showEn ? entry.themes.en : ""}`.trim(), image: entryArt(entry) };
}

// The personal reading form: the answer streams in below it (public/zodiac.js), then one follow-up question.
function readingBox(x, lang) {
  const ui = UI[lang], i = lang === "ar" ? 1 : 0;
  const opts = Object.entries(AREAS).map(([k, v], n) => `<label class="zf-area"><input type="radio" name="area" value="${k}"${n === 2 ? " checked" : ""}> ${e(v[i])}</label>`).join("");
  return `<section class="zf-reading" data-zf-reading data-sign="${e(x.key)}" data-lang="${lang}">
<h3>${e(ui.readTitle)}</h3><form class="zf-read-form" data-zf-read><fieldset><legend>${e(ui.area)}</legend><div class="zf-areas">${opts}</div></fieldset>
<label class="zf-q">${e(ui.yourQ)}<textarea name="question" rows="2" maxlength="400" dir="auto"></textarea></label>
<button class="btn btn-gold" type="submit">✦ ${e(ui.read)}</button></form>
<div class="zf-read-out" data-zf-out aria-live="polite" dir="auto" hidden></div>
<form class="zf-read-more" data-zf-more hidden><label>${e(ui.more)}<input name="question" maxlength="400" dir="auto" required></label><button class="btn btn-ghost" type="submit">${e(ui.ask)}</button></form>
<p class="zf-fine">${e(ui.readNote)}</p></section>`;
}
