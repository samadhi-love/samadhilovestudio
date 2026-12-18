import { seoFor, questionsBlock } from "./seo-questions.js";
import { site, about, vision, respect, categories, PROMISE, SAMADHI_SAYINGS, WISDOM_SAYINGS, findTeaching, truths, gallery, groupByFamily } from "./content.js";
import { TRUTHS_AR, PROMISE_AR, SACRED_TITLE_AR, SACRED_AR, UI_AR as UA, EN_ONLY } from "./i18n/ar-site.js";
import { candidates, describe, pictureFor, pictureForTeaching, placeForPage, creditFor, chosen, backdropFor, portraitFor, portraitChosen, portraitCaption, pictureSize } from "./pictures.js";
import { youtube, podcasts, youtubeId, liveSocials } from "./media.js";
import { wisdomFor } from "./wisdom.js";
import { geometryNames, geometrySprite } from "./geometry.js";
import { renderMarkdown, escapeHtml as e } from "./md.js";
import { responsiveImages } from "./responsive.js";
import { lastModFor } from "./lastmod.js";
import { published, findPublishedTeaching, savedLinks } from "./posts.js";
import { approvedShares, shareKinds, kindName } from "./community.js";
import { chakraFigure } from "./kriya.js";
import { treeArt } from "./treeoflife.js";
import { veilArt } from "./veil.js";
import { geometryArt } from "./sacredgeometry.js";
import { auraArt } from "./aura.js";
import { philosophyArt } from "./philosophy.js";
import { lotusArt } from "./lotus.js";
import { sacredTextArt } from "./sacredtexts.js";
import { prophetArt } from "./prophets.js";
import { practiceArt } from "./practices.js";
import { breathArt } from "./breath.js";
import { soundArt } from "./soundhealing.js";
import { lessonPhotoArt } from "./lessonphotos.js";
import { startArt } from "./start.js";
import { landArt } from "./sacredlands.js";
import { heartArt } from "./heart.js";
import { carryArt } from "./companion.js";
import { storyArt } from "./stories.js";
import { expansionArt } from "./expansion.js";
import { messengersArt } from "./messengers.js";
import { journeyArt } from "./journey.js";
import { attentionArt } from "./attention.js";
import { mysteryArt } from "./mysteryschools.js";
import { dailyArt } from "./dailylife.js";
import { additionsArt } from "./additions.js";
import { pathArt, stageFor, nextStage, STAGES } from "./path.js";
import { namesArt, TRADITIONS } from "./names.js";
import { replacement, replacementAt } from "./replacements.js";
import { jungMandala } from "./newteachers.js";
import { dawnArt } from "./blessing.js";
import { starArt } from "./starart.js";
import { TAROT_BUTTON, tarotRoomMain } from "./tarot-page.js";
import { pagePictureHtml, pagePictureFor } from "./pagepictures.js";
import { chartRoomMain } from "./astro/chart-page.js";
import { sacredDayMain, SACRED_DAY_BUTTON } from "./sacredday/page.js";
import { wellMain, wellMeta, WELL_BUTTON } from "./wisdomwell-page.js";
import { seedsMain, seedsMeta, seedsTeaser, SEEDS_BASE, seedUrl } from "./seeds-page.js";
import { shownSeeds } from "./seeds.js";
import { orientation, welcomeMain } from "./orientation.js";
import { zodiacMain, zodiacSignMain, zodiacMeta, albumSongs, base as zodiacBase } from "./zodiac-page.js";
import { zodiacIsOpen } from "./zodiac.js";
import { crystalArt } from "./crystals.js";
import { crossArt } from "./crosses.js";
import { violetArt, violetPanel, sgPortrait } from "./saintgermain.js";
import { starMap } from "./starmaps.js";
import { samadhiViewScroll } from "./plantmedicine.js";
import { songState } from "./songs.js";
import { songsBody, latestSongs, playerMarkup } from "./song-pages.js";
import { viewCategories, viewTabId, libraryTabRedirect as tabRedirect, welcomePaths, relatedTeachings } from "./library-navigation.js";
import { socialLinks as socialAccounts, socialRow, DEFAULT_SOCIALS } from "./social.js";
import { existsSync } from "node:fs";
import { dedicationAssets } from "./song-dedication-assets.js";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { readFileSync as readAssetSync } from "node:fs";
import { createHash as hashAsset } from "node:crypto";
// A short fingerprint of each style/script file, added to its link so browsers fetch the new copy whenever it changes.
const assetVersions = {};
export function assetVersion(name) {
  if (!assetVersions[name]) {
    try { assetVersions[name] = hashAsset("sha1").update(readAssetSync(new URL(`../public/${name}`, import.meta.url))).digest("hex").slice(0, 10); }
    catch { assetVersions[name] = "1"; }
  }
  return assetVersions[name];
}

const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");

const isPublic = () => process.env.SITE_PUBLIC === "true";
const fonts = "/fonts/fonts.css"; // the same Google fonts, hosted on the site (audit M1)
// The Sanskrit-style font: in full only on pages with Sanskrit-style lettering; elsewhere just the one ॐ glyph (a tiny file).
const sanskritFull = "/fonts/sanskrit-full.css";
const sanskritOm = "/fonts/sanskrit-om.css";

const arrow = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const note = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';
const star = '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#f2c46d" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l2.4 7.2H22l-6 4.6 2.3 7.2L12 16.6 5.7 21l2.3-7.2-6-4.6h7.6z"/></svg>';

// Music & media: Videos, Podcasts and Gallery appear only once they have content (see hasContent).
const musicMenu = [
  ["/music", "Songs", "music"],
  ["/videos", "Videos", "videos"],
  ["/podcasts", "Podcasts", "podcasts"],
  ["/gallery", "Gallery", "gallery"],
];

// A band of truths drifting across the page, each followed by a sacred-geometry sign.
function ticker(where, ar = false) {
  const list = ar ? TRUTHS_AR : truths;
  const order = where === "bottom" ? [...list].reverse() : list;
  const items = order.map((t, i) => `<li class="ticker-item"><span>${e(t)}</span><svg class="sg sg-${i % 4}" aria-hidden="true" focusable="false"><use href="#sg-${geometryNames[i % geometryNames.length]}"/></svg></li>`).join("");
  const control = where === "top" ? `<button type="button" class="ticker-toggle" aria-pressed="false" data-ticker-toggle>${ar ? UA.pause : "Pause"}</button>` : "";
  return `<div class="ticker ticker-${where}" role="region" aria-label="${ar ? UA.truths : where === "top" ? "Truths" : "Truths (lower band)"}">${control}<div class="ticker-track"><ul class="ticker-list">${items}</ul><ul class="ticker-list" aria-hidden="true">${items}</ul></div></div>`;
}

// A small golden ॐ before each teaching's name in an open Library tab (hidden from screen readers, so names are read normally).
const omMini = '<span class="om-mini" aria-hidden="true">ॐ</span>';

// Videos, Podcasts and Gallery only appear in the menus once they have something to show.
function hasContent(key) {
  if (key === "videos") return published("video").some((v) => youtubeId(v.youtube)) || youtube.some((v) => youtubeId(v.url));
  if (key === "podcasts") return published("podcast").some((p) => p.audio || /^https:\/\//.test(p.link || "")) || podcasts.some((p) => /^https:\/\//.test(p.url || ""));
  if (key === "gallery") return published("photo").length > 0;
  return true;
}
const chevron = '<svg class="nav-chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

// The menu: six items on desktop (Library and Music open panels), and the folding "Menu" on phones.
// Built with <details>/<summary> only, so it works with mouse, touch, keyboard and screen readers without scripts.
// Desktop panels share one name, so opening one closes the other in browsers that support it.
function nav(active) {
  const groups = groupByFamily(libraryCategories());
  const inLibrary = active === "library" || (active !== "masters" && groups.some((g) => g.cats.some((c) => c.id === active)));
  const cur = (key) => (key === active ? ' aria-current="page"' : "");
  const tabLink = (c) => `<a href="/library?tab=${c.id}"${cur(c.id)}>${e(c.label)}${c.subtitle ? `<span class="nav-sub"><span class="sr-only">: </span>${e(c.subtitle)}</span>` : ""}</a>`;
  const music = musicMenu.filter(([, , key]) => hasContent(key));
  const inMusic = music.some(([, , key]) => key === active);
  const musicLinks = music.map(([href, label, key]) => `<a href="${href}"${cur(key)}>${e(label)}</a>`).join("");
  const contact = `<a class="pill" href="/contact"${cur("contact")}>Contact</a>`;
  const columns = groups.map((g) => `<div class="nav-col"><p class="nav-col-title">${g.sign ? `<img class="nav-sign" src="/images/sign-${g.sign}.png" width="24" height="24" alt="" aria-hidden="true">` : ""}${e(g.label)}</p>${g.cats.map(tabLink).join("")}</div>`).join("");
  const desktop = `<div class="nav-links">
<details class="nav-drop nav-drop-library" name="site-menu"><summary${inLibrary ? ' class="is-current"' : ""}>Library ${chevron}</summary><div class="nav-panel nav-panel-library"><div class="nav-cols">${columns}</div><a class="nav-all" href="/library">See the whole Library →</a></div></details>
<a href="/masters"${cur("masters")}>Masters &amp; Angels</a>
<details class="nav-drop nav-drop-music" name="site-menu"><summary${inMusic ? ' class="is-current"' : ""}>Music ${chevron}</summary><div class="nav-panel nav-panel-music">${musicLinks}</div></details>
<a href="/studio">Versual Studio</a>
<a href="/community"${cur("community")}>Community</a>
<a href="/about"${cur("about")}>About</a>
<a class="nav-search" href="/search" aria-label="Search the Library"${cur("search")}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><span class="nav-search-text">Search</span></a>
${contact}</div>`;
  const families = groups.map((g) => `<details class="nav-family"><summary>${e(g.label)} ${chevron}</summary><div class="nav-family-links">${g.cats.map(tabLink).join("")}</div></details>`).join("");
  const phone = `<details class="nav-menu"><summary><span class="nav-menu-bars" aria-hidden="true"></span>Menu</summary><div class="nav-menu-panel"><form class="search-form" action="/search" method="get" role="search"><label for="sq-m" class="sr-only">Search the Library</label><input id="sq-m" type="search" name="q" placeholder="Search the Library" autocomplete="off"><button type="submit" class="btn">Search</button></form>${guideOpen() ? '<a class="nav-guide-link" href="/guide">Ask the guide</a>' : ""}
<p class="nav-menu-title">Library of Light</p>${families}<a class="nav-family-all" href="/library">See the whole Library →</a>
<div class="nav-menu-group"><p class="nav-menu-title">Music</p>${musicLinks}</div>
<div class="nav-menu-group nav-menu-end"><a href="/studio">Versual Studio</a><a href="/community"${cur("community")}>Community</a><a href="/about"${cur("about")}>About</a>${contact}</div></div></details>`;
  return `<nav class="nav wrap" aria-label="Main"><a class="brand" href="/"><span class="om om-coin" aria-hidden="true"><img src="/images/om-coin.png" width="44" height="44" alt=""></span>${e(site.name)}</a>
${desktop}
${phone}</nav>`;
}

// Samadhi (Dec 10, 2026): the menu on the Arabic pages. Pages that are only in English say so.
function navAr(active) {
  const cur = (key) => (key === active ? ' aria-current="page"' : "");
  const rooms = `<a href="/ar/tarot"${cur("ar-tarot")}>${UA.tarot}</a><a href="/ar/birth-chart"${cur("ar-chart")}>${UA.chart}</a>`;
  const enLinks = [["/library", UA.library], ["/masters", UA.masters], ["/music", UA.music], ["/community", UA.community], ["/about", UA.about]]
    .map(([h, l]) => `<a href="${h}" hreflang="en">${l}<span class="nav-sub">${EN_ONLY.trim()}</span></a>`).join("");
  const english = `<a class="pill" href="${active === "ar-chart" ? "/birth-chart" : "/tarot"}" lang="en" hreflang="en" dir="ltr">${UA.english}</a>`;
  const desktop = `<div class="nav-links">
<details class="nav-drop nav-drop-music" name="site-menu"><summary class="is-current">${UA.rooms} ${chevron}</summary><div class="nav-panel nav-panel-music">${rooms}</div></details>
<details class="nav-drop nav-drop-music" name="site-menu"><summary>${UA.library} ${chevron}</summary><div class="nav-panel nav-panel-music">${enLinks}</div></details>
<a href="/studio" lang="en" dir="ltr">${UA.studio}</a>
<a class="pill" href="/contact" hreflang="en">${UA.contact}</a>
${english}</div>`;
  const phone = `<details class="nav-menu"><summary><span class="nav-menu-bars" aria-hidden="true"></span>${UA.menu}</summary><div class="nav-menu-panel">
<div class="nav-menu-group"><p class="nav-menu-title">${UA.rooms}</p>${rooms}</div>
<div class="nav-menu-group"><p class="nav-menu-title">${UA.library}${EN_ONLY}</p>${enLinks}</div>
<div class="nav-menu-group nav-menu-end"><a href="/studio" lang="en" dir="ltr">${UA.studio}</a><a class="pill" href="/contact" hreflang="en">${UA.contact}</a>${english}</div></div></details>`;
  return `<nav class="nav wrap" aria-label="${UA.main}"><a class="brand" href="/" dir="ltr"><span class="om om-coin" aria-hidden="true"><img src="/images/om-coin.png" width="44" height="44" alt=""></span>${e(site.name)}</a>
${desktop}
${phone}</nav>`;
}
const SACRED_BLOCK_AR = `<div class="cl-sacred" data-sacred><h2 class="cl-sacred-title">${SACRED_TITLE_AR}</h2><p>${SACRED_AR} <a href="/about#respect" hreflang="en">${UA.readMore}${EN_ONLY}</a></p></div>`;
const PROMISE_BLOCK_AR = `<p class="promise">${PROMISE_AR} <span class="promise-sign">— Samadhi</span></p>`;
// Pages that exist in both languages, for the search engines' language tags.
const ALTERNATES = { "/tarot": "/ar/tarot", "/birth-chart": "/ar/birth-chart" };
function altLinks(path) {
  // Samadhi (Dec 17 2026): every Zodiac Frequency page has its Arabic twin under /ar.
  const zf = /^(\/ar)?(\/zodiac-frequency(?:\/[a-z-]+)?)$/.exec(path);
  if (zf) return `\n<link rel="alternate" hreflang="en" href="${e(abs(zf[2]))}">\n<link rel="alternate" hreflang="ar" href="${e(abs("/ar" + zf[2]))}">\n<link rel="alternate" hreflang="x-default" href="${e(abs(zf[2]))}">`;
  const en = Object.keys(ALTERNATES).find((k) => k === path || ALTERNATES[k] === path);
  if (!en) return "";
  return `\n<link rel="alternate" hreflang="en" href="${e(abs(en))}">\n<link rel="alternate" hreflang="ar" href="${e(abs(ALTERNATES[en]))}">\n<link rel="alternate" hreflang="x-default" href="${e(abs(en))}">`;
}

// The icon row for Samadhi's main accounts, then any other saved or listed link (Spotify and so on) as a small pill.
const MAIN_SOCIALS = new Set(DEFAULT_SOCIALS.map((x) => x.name));
const PORTRAIT_KEYS = new Set(["AboutPortrait"]);
function otherLinks() {
  const saved = savedLinks() || {};
  return liveSocials().filter((x) => !(x.name in saved) && !MAIN_SOCIALS.has(x.name)).concat(
    Object.entries(saved).filter(([name, url]) => !MAIN_SOCIALS.has(name) && !PORTRAIT_KEYS.has(name) && /^https:\/\//.test(String(url))).map(([name, url]) => ({ name, url })));
}
function socialLinks(ar = false) {
  const extra = otherLinks();
  const row = ar ? socialRow("تابِع Samadhi على") : socialRow();
  if (!row && !extra.length) return "";
  return `<div class="socials">${row}${extra.length ? `<div class="socials-more">${extra.map((x) => `<a class="social" href="${e(x.url)}" rel="me noopener" target="_blank">${e(x.name)}</a>`).join("")}</div>` : ""}</div>`;
}
// Every account, for the sameAs list in the site's structured data.
const sameAs = () => [...socialAccounts(), ...otherLinks()].map((x) => x.url);

// A sacred place softly faded in behind the page, once its picture has been chosen.
function journey(active, main) {
  const slug = placeForPage[active];
  const file = backdropFor(slug && pictureFor(slug));
  if (!file) return main;
  return `<div class="journey" style="--place:url('/${e(file)}')">${main}</div>`;
}

// Set for each request by the server: the site's address and the page's own address (for canonical and share links).
const here = { origin: "", path: "/" };
const abs = (p) => (here.origin ? here.origin + p : p);
function shareImage() {
  const file = pictureFor("orion-nebula") || pictureFor("giza");
  return abs(file ? "/" + file : "/images/breath-mountains.jpg");
}


// Search engines: titles Google shows in full (about 60 characters), descriptions it shows in full (about 155),
// a share picture for every page (the page's own first photo), and the site's own structured data.
function seoTitle(title) {
  if (!title) return `${site.name} · Wisdom, light and music`;
  let t = title.includes(site.name) ? title : `${title} · ${site.name}`;
  if (t.length > 65 && title.includes(" · Library of Light") && title.length <= 65) t = title;
  if (t.length > 65) t = t.replace(" · Library of Light", "");
  if (t.length > 65 && !title.includes(site.name)) t = title;
  return t;
}
// A summary too short for search engines gets the opening words of the teaching itself.
function fullerSummary(item) {
  const s = String(item.summary || "").trim();
  if (s.length >= 70) return s;
  const plain = String(item.body || "").replace(/\{\{[^}]+\}\}|\$\{[^}]+\}/g, " ").replace(/^\s*(#+|\||-|>|\d+\.).*$/gm, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*_`]/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  let out = s.replace(/[.!?]?$/, ".");
  for (const x of plain.match(/[^.!?]+[.!?]+["”’)]*(?=\s|$)/g) || []) { if ((out + " " + x.trim()).length <= 158) out += " " + x.trim(); else break; if (out.length >= 110) break; }
  return out;
}
export function seoDescription(text) {
  const s = String(text || "").replace(/\s+/g, " ").trim();
  if (s.length <= 160) return s;
  const sentences = s.match(/[^.!?]+[.!?]+(?=\s|$)/g) || [];
  let out = "";
  for (const x of sentences) { if ((out + x).trim().length <= 158) out += x; else break; }
  out = out.trim();
  if (out.length >= 80) return out;
  const cut = s.slice(0, 155);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:\s]+$/, "") + "…";
}
const NOT_SHARE = /\/images\/(om-coin|sign-|favicon|apple-touch|geometry|library-column|about-scroll-)/;
// Pictures repeated at the top of every page in a tab: used only when a page has no picture of its own.
const EMBLEMS = /\/images\/(daily-lamp|soul-door|heart-emblem)\./;
function pageImage(main) {
  let emblem = null;
  for (const m of String(main).matchAll(/<img\b[^>]*>/g)) {
    const src = /\bsrc="([^"]+)"/.exec(m[0]);
    if (!src || !/^\/(images|candidates)\/[^"]+\.(jpe?g|png|webp)$/i.test(src[1]) || NOT_SHARE.test(src[1])) continue;
    const alt = /\balt="([^"]*)"/.exec(m[0]);
    const pic = { src: src[1], alt: alt && alt[1] ? alt[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&") : site.name };
    if (EMBLEMS.test(src[1])) { emblem = emblem || pic; continue; }
    return pic;
  }
  return emblem;
}
// Google Search Console and Bing Webmaster codes: paste each code here (they are public, not secrets).
const VERIFY = { google: process.env.GOOGLE_SITE_VERIFICATION || "", bing: process.env.BING_SITE_VERIFICATION || "" };
function verifyTags() {
  return (VERIFY.google ? `\n<meta name="google-site-verification" content="${e(VERIFY.google)}">` : "") +
    (VERIFY.bing ? `\n<meta name="msvalidate.01" content="${e(VERIFY.bing)}">` : "");
}
function pageData(active, fullTitle, description, url, image) {
  const links = sameAs();
  const publisher = { "@type": "Organization", name: site.name, url: abs("/"), ...(links.length ? { sameAs: links } : {}) };
  const data = active === "home"
    ? { "@context": "https://schema.org", "@type": "WebSite", name: site.name, url: abs("/"), description, publisher,
        potentialAction: { "@type": "SearchAction", target: abs("/search") + "?q={search_term_string}", "query-input": "required name=search_term_string" } }
    : { "@context": "https://schema.org", "@type": /library|masters|gallery|videos|podcasts|music|community/.test(active) || url.includes("/library") ? "CollectionPage" : "WebPage",
        name: fullTitle, description, url, isPartOf: { "@type": "WebSite", name: site.name, url: abs("/") }, publisher, ...(image ? { image } : {}) };
  return `\n<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

function layout(opts) {
  // Cover every entry point, including links rendered from teaching text and study paths.
  // Only navigation links change: canonical URLs and sitemap entries stay fragment-free.
  return responsiveImages(layoutPage(opts)).replace(
    /(<a\b[^>]*\bhref="\/library\?tab=[a-z0-9-]+)"/g,
    '$1#tab-content"',
  );
}
// The sacred-space words, once, inside the one closing box at the foot of each page.
const SACRED_BLOCK = `<div class="cl-sacred" data-sacred><h2 class="cl-sacred-title">This is a sacred space</h2><p>Every path is honoured here. Take what is true for you, speak with kindness, and honour the work. Nothing here replaces medical or professional advice. Thank you for walking here gently. <a href="/about#respect">Read more<span class="sr-only"> about respect on this site</span></a></p></div>`;
function closingPage(main, ar = false) {
  if (main.includes("data-sacred")) return "";
  if (ar) return `<aside class="closing closing-page closing-one wrap narrow" aria-label="${UA.sacredAria}">${PROMISE_BLOCK_AR}${SACRED_BLOCK_AR}</aside>`;
  const withPromise = !main.includes('class="promise"');
  return `<aside class="closing closing-page closing-one wrap narrow" aria-label="${withPromise ? "A promise" : "A sacred space"}">${withPromise ? promise() : ""}${SACRED_BLOCK}</aside>`;
}
function layoutPage({ title, description, active, header, main, canonical, type = "website", backdrop = true, noindex = false, image: ownImage = null, extraHead = "", music: musicOverride = null, lang = "en", googleTitle = null }) {
  const ar = lang === "ar";
  const music = musicOverride || songState();
  const hasSongUi = active === "music" || music.songs.length > 0;
  // A search-friendly title for Google only (lib/seo-questions.js); the page heading never changes.
  const fullTitle = seoTitle(googleTitle || title);
  const url = abs(canonical || here.path);
  const pic = ownImage || pageImage(main);
  const image = pic ? abs(pic.src) : shareImage();
  const imageAlt = pic ? pic.alt : "The Orion Nebula, a cloud where new stars are born";
  const desc = seoDescription(description || site.tagline);
  return `<!doctype html>
<html lang="${ar ? "ar" : "en"}"${ar ? ' dir="rtl"' : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(fullTitle)}</title>
<meta name="description" content="${e(desc)}">
${!isPublic() ? '<meta name="robots" content="noindex, nofollow">' : noindex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}${verifyTags()}
<link rel="canonical" href="${e(url)}">${altLinks(String(url).replace(/^[a-z]+:\/\/[^/]+/i, "").split(/[?#]/)[0])}
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${e(site.name)}">${ar ? '\n<meta property="og:locale" content="ar_AR">\n<meta property="og:locale:alternate" content="en_US">' : ""}
<meta property="og:url" content="${e(url)}">
<meta property="og:title" content="${e(fullTitle)}">
<meta property="og:description" content="${e(desc)}">
${image ? `<meta property="og:image" content="${e(image)}">
<meta property="og:image:alt" content="${e(imageAlt)}">
<meta name="twitter:card" content="summary_large_image">` : '<meta name="twitter:card" content="summary">'}
<meta name="theme-color" content="#0b0906">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">${type === "article" ? articleData(title, desc, url, image) : noindex ? "" : pageData(active, fullTitle, desc, url, image)}
<link rel="stylesheet" href="${fonts}">
<link rel="stylesheet" href="${/class="(?:[^"]* )?(?:sanskritish|deva)\b/.test(main) ? sanskritFull : sanskritOm}">
<link rel="stylesheet" href="/site.css?v=${assetVersion("site.css")}">
${hasSongUi ? `<link rel="stylesheet" href="/songs.css?v=${assetVersion("songs.css")}"><link rel="stylesheet" href="/sacred-heart.css?v=${assetVersion("sacred-heart.css")}"><link rel="stylesheet" href="/song-dedication.css?v=${assetVersion("song-dedication.css")}"><link rel="stylesheet" href="/song-cover.css?v=${assetVersion("song-cover.css")}"><script src="/song-cover.js?v=${assetVersion("song-cover.js")}" defer></script><script src="/song-engagement.js?v=${assetVersion("song-engagement.js")}" defer></script><script src="/song-queue.js?v=${assetVersion("song-queue.js")}" defer></script><script src="/book-dedication.js?v=${assetVersion("book-dedication.js")}" defer></script><script src="/songs.js?v=${assetVersion("songs.js")}" defer></script><script src="/listen.js?v=${assetVersion("listen.js")}" defer></script>` : ""}
<script src="/sky.js?v=${assetVersion("sky.js")}" defer></script>
${/data-px-/.test(main) ? `<script src="/practice.js?v=${assetVersion("practice.js")}" defer></script>` : ""}
${/data-roll\b/.test(main) ? `<script src="/roll.js?v=${assetVersion("roll.js")}" defer></script>` : ""}
${/data-sidebook/.test(main) ? `<script src="/sidebook.js?v=${assetVersion("sidebook.js")}" defer></script>` : ""}
${/data-owner-form/.test(main) ? `<script src="/owner.js?v=${assetVersion("owner.js")}" defer></script>` : ""}${extraHead}
</head>
<body>
${geometrySprite}
<a class="skip" href="#main">${ar ? UA.skip : "Skip to content"}</a>
${ticker("top", ar)}
${header.replace("@@NAV@@", ar ? navAr(active) : nav(active))}
<main id="main">
${active === "home" || !backdrop ? main : journey(active, main)}
${closingPage(main, ar)}
</main>
<footer>
  <div class="foot foot-one wrap">
    ${ar ? `<nav aria-label="${UA.footer}"><a href="/ar/tarot">${UA.tarot}</a><a href="/ar/birth-chart">${UA.chart}</a>${[["/library", UA.library], ["/masters", UA.masters], ["/music", UA.music], ["/community", UA.community], ["/about", UA.about], ["/about#vision", UA.vision], ["/contact", UA.contact], ["/credits", UA.credits], ["/privacy", UA.privacy], ["/terms", UA.terms]].map(([h, l]) => `<a href="${h}" hreflang="en">${l}</a>`).join("")}<a href="/studio" lang="en" dir="ltr">${UA.studio}</a></nav><p class="fine foot-note">الصفحات خارج غرف القراءة متوفرة الآن بالإنجليزية فقط.</p>` : `<nav aria-label="Footer"><a href="/library">Library of Light</a><a href="/masters">Masters &amp; Angels</a><a href="/music">Music</a><a href="/studio">Versual Studio</a><a href="/community">Community</a><a href="/about">About</a><a href="/about#vision">My Vision</a><a href="/contact">Contact</a><a href="/credits">Picture credits</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></nav>`}
  </div>
  ${socialLinks(ar)}
  <p class="legal">${e(ar ? UA.motto : site.motto)} · © ${new Date().getFullYear()} ${e(site.name)}</p>
</footer>
${isPublic() ? "" : '<p class="preview-flag">' + (ar ? UA.preview : "Private preview") + '</p>'}
${active === "music" || music.songs.length ? playerMarkup(music) : ""}
</body>
</html>`;
}

function banner({ scene, eyebrow, title, lead, cls = "" }) {
  const desk = cls === "gold-banner" ? `<div class="banner-desk" aria-hidden="true"><img src="/images/library-desk.jpg" width="1600" height="900" alt="" fetchpriority="high" decoding="async"></div>` : "";
  return `<header class="banner${cls ? ` ${cls}` : ""}"><canvas data-sky="${e(scene)}" aria-hidden="true"></canvas>${desk}<div class="shade"></div><div class="fade"></div>
@@NAV@@
<div class="banner-text wrap">${eyebrow ? `<p class="eyebrow">${e(eyebrow)}</p>` : ""}<h1 dir="auto">${e(title)}</h1>${lead ? `<p class="lead" dir="auto">${e(lead)}</p>` : ""}</div></header>`;
}


// The wisdom tablet in the middle of the families: one saying from each tradition, in turn.
// Every saying is quoted exactly from the translation named under it (checked Nov 2026).

function wisdomTablet(skip = "") {
  const all = skip ? WISDOM_SAYINGS.filter(([t]) => !t.startsWith(skip)) : WISDOM_SAYINGS;
  const items = all.map(([t, src], i) => `<figure class="wt-item${i ? "" : " is-on"}"${i ? ' aria-hidden="true"' : ""}><blockquote>${e(t)}</blockquote><figcaption>${e(src)}</figcaption></figure>`).join("");
  // Samadhi's temple of wisdom (Nov 28, 2026): an arch carved "Wisdom of the Ages" between two columns, the arch open
  // on a small room lit by a hanging lantern and a candle; the sayings glow on the room's back wall, the button rests on the
  // steps, and old star tools stand outside (a telescope, an armillary sphere, an astrolabe, books and a star map).
  return `<aside class="wisdom-tablet wt-doorway card" aria-label="Wisdom of the Ages: a saying of wisdom"><picture><source media="(max-width: 699px)" srcset="/images/wisdom-doorway-phone.jpg" width="760" height="1288"><img class="wt-door" src="/images/wisdom-doorway.jpg" width="1100" height="1100" alt="An ancient temple doorway at night under the stars: an arch carved Wisdom of the Ages between two columns, open on a small room lit by a hanging lantern and a candle; an old brass telescope and books on the left, an armillary sphere, astrolabe and star map on the right" loading="lazy" decoding="async"></picture><div class="wt-glow" aria-hidden="true"></div><div class="wt-wall"><div class="wt-words" data-wisdom-tablet>${items}</div></div><button type="button" class="wt-more" data-wt-next>Another word of wisdom <span aria-hidden="true">›</span></button></aside>`;
}

// Small engraved geometric signs for the home page (drawn once, used many times). Each family has its own.
const FAMILY_GLYPH = { start: "compass", spiritual: "seed", breath: "sun", practice: "rosette", messengers: "sun", philosophy: "tetractys", sciences: "squared", history: "gates" };
const ring12 = Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return [Math.sin(a), -Math.cos(a)]; });
const f1 = (n) => Number(n.toFixed(2));
const GLYPHS = {
  compass: `<circle r="10.5" stroke-dasharray="1 1.6"/><circle r="4"/><path d="M0-11 1.8-1.8 11 0 1.8 1.8 0 11-1.8 1.8-11 0-1.8-1.8Z"/>`,
  seed: `<circle r="4"/>${ring12.filter((_, i) => i % 2 === 0).map(([x, y]) => `<circle cx="${f1(x * 4)}" cy="${f1(y * 4)}" r="4"/>`).join("")}<circle r="8.6"/>`,
  rosette: `${[0, 45, 90, 135].map((d) => `<ellipse rx="2.6" ry="9" transform="rotate(${d})"/>`).join("")}<circle r="1.6"/><circle r="10.8" stroke-dasharray="1 1.6"/>`,
  sun: `<circle r="4"/>${ring12.map(([x, y]) => `<path d="M${f1(x * 6.2)} ${f1(y * 6.2)}L${f1(x * 10.5)} ${f1(y * 10.5)}"/>`).join("")}<circle r="1.2"/>`,
  tetractys: `<circle r="10.8"/><path d="M0-9.5 8.2 4.75H-8.2Z"/>${[[0, -5.2], [-1.7, -2.2], [1.7, -2.2], [-3.4, .8], [0, .8], [3.4, .8], [-5.1, 3.4], [-1.7, 3.4], [1.7, 3.4], [5.1, 3.4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".7" fill="currentColor"/>`).join("")}`,
  squared: `<circle r="10.4"/><rect x="-7.3" y="-7.3" width="14.6" height="14.6"/><rect x="-7.3" y="-7.3" width="14.6" height="14.6" transform="rotate(45)"/><circle r="3.6"/>`,
  gates: `<circle r="10.6"/><circle r="6.6" stroke-dasharray="9.2 1.2"/><circle r="2.6"/><path d="M0-10.6V-6.6M10.6 0H6.6M0 10.6V6.6M-10.6 0H-6.6"/>`,
  "compass-rose": `<circle r="11.4"/><circle r="10.2" stroke-dasharray=".6 1.1"/>${ring12.map(([x, y], i) => `<path d="M${f1(x * 8.2)} ${f1(y * 8.2)}L${f1(x * (i % 3 ? 9.4 : 11.4))} ${f1(y * (i % 3 ? 9.4 : 11.4))}"/>`).join("")}<path d="M0-9 1.6-1.6 9 0 1.6 1.6 0 9-1.6 1.6-9 0-1.6-1.6Z"/><path d="M0-5.6 1-1 5.6 0 1 1 0 5.6-1 1-5.6 0-1-1Z" transform="rotate(45)"/><circle r="1.1" fill="currentColor"/>`,
};
const GLYPH_DEFS = `<svg class="glyph-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>${Object.entries(GLYPHS).map(([k, v]) => `<symbol id="gs-${k}" viewBox="-12 -12 24 24"><g fill="none" stroke="currentColor" stroke-width=".75">${v}</g></symbol>`).join("")}</defs></svg>`;
const glyph = (k, extra = "", cls = "gs") => `<svg class="${cls} gs-turn${extra}" viewBox="-12 -12 24 24" aria-hidden="true" focusable="false"><use href="#gs-${k}" x="-12" y="-12" width="24" height="24"/></svg>`;

// The Path of Study wheel: twelve points on a slowly turning gold ring, one for each stage.
function pathWheel() {
  const pts = ring12.map(([x, y]) => [x * 40, y * 40]);
  const star = pts.map((_, i) => pts[(i * 5) % 12]).map(([x, y], i) => `${i ? "L" : "M"}${f1(x)} ${f1(y)}`).join("") + "Z";
  const dots = ring12.map(([x, y], i) => `<circle cx="${f1(x * 46)}" cy="${f1(y * 46)}" r="${i === 0 ? 3.4 : 2.4}"${i === 0 ? ' fill="currentColor"' : ""}/>`).join("");
  return `<svg class="path-wheel gs-turn" viewBox="-56 -56 112 112" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width=".7"><circle r="52"/><circle r="49.5" stroke-dasharray="1 2.2"/><circle r="40"/>${dots}<path d="${star}" stroke-opacity=".75"/><circle r="17"/><circle r="9" stroke-dasharray="1.4 1.4"/><circle r="3.2" fill="currentColor"/></g></svg>`;
}

// The Side Book (Samadhi, Dec 6 2026): a small book in the space under Start Here. Each two-page spread is one
// family: its sign and name on the left page, its tabs on the right. Built from the Library, so new tabs appear by themselves.
function sideBook(groups) {
  const contents = groups.map((g, i) => `<li><a href="/library?tab=${g.cats[0].id}" data-sb-go="${i + 1}">${e(g.label)}</a></li>`).join("");
  const cover = `<section class="sb-spread" data-sb-spread="0"><div class="sb-page sb-left sb-cover"><span class="sb-orn" aria-hidden="true"></span><p class="sb-kicker">The Book of the</p><h3 class="sb-title">Library of Light</h3><p class="sb-note">Turn the pages to see every family, its tabs and every teaching, or search the book.</p></div>
<div class="sb-page sb-right"><p class="sb-head">Contents</p><ol class="sb-list sb-contents">${contents}</ol></div></section>`;
  const spreads = groups.map((g, i) => {
    const count = g.cats.reduce((n, c) => n + c.items.length, 0);
    const sign = g.sign ? `<img class="sb-sign" src="/images/sign-${g.sign}.png" width="56" height="56" alt="" loading="lazy" decoding="async">` : `<span class="sb-orn" aria-hidden="true"></span>`;
    // Each tab lists its teachings by name (shown in the large book, like the Glossary), so the hidden ones can be found.
    const tabs = g.cats.map((c) => `<li class="sb-tab"><a href="/library?tab=${c.id}">${e(c.label)}<span class="sb-n"> · ${c.items.length}</span></a><ul class="sb-items">${c.items.map((it) => `<li><a href="/teachings/${it.slug}" data-sb-teach dir="auto">${e(it.title)}</a></li>`).join("")}</ul></li>`).join("");
    return `<section class="sb-spread" data-sb-spread="${i + 1}" hidden><div class="sb-page sb-left"><p class="sb-folio">${i + 1} of ${groups.length}</p>${sign}<h3 class="sb-fam">${e(g.label)}</h3><p class="sb-count">${count} teachings</p></div>
<div class="sb-page sb-right"><p class="sb-head">Inside</p><ul class="sb-list">${tabs}</ul></div></section>`;
  }).join("\n");
  return `<div class="sidebook" data-sidebook${guideOpen() ? " data-sb-guide" : ""} role="region" aria-label="The Book of the Library: every family and its tabs"><div class="sb-book">${cover}
${spreads}</div><div class="sb-nav"><button type="button" class="sb-turn" data-sb-prev aria-label="Previous page">&#8249;</button><button type="button" class="sb-open" data-sb-open aria-label="Open the book large">Open the book</button><button type="button" class="sb-turn" data-sb-next aria-label="Next page">&#8250;</button></div></div>`;
}

function home() {
  const seenFamilies = new Set();
  const groups = groupByFamily(libraryCategories()).filter((g) => g.id !== "more" && !seenFamilies.has(g.id) && seenFamilies.add(g.id));
  const book = sideBook(groups);
  const paths = groups.map((g) => {
    const list = g.cats.map((c) => `<li><a href="/library?tab=${c.id}">${e(c.label)}</a></li>`).join("") + (g.id === "philosophy" ? `<li><a href="/well-of-wisdom">The Well of Wisdom</a></li>` : "");
    const count = g.cats.reduce((n, c) => n + c.items.length, 0);
    const art = g.sign ? `<img class="family-sign" src="/images/sign-${g.sign}.png" width="96" height="96" alt="" aria-hidden="true">` : `<canvas class="orb" data-sky="${g.orb}" aria-hidden="true"></canvas>`;
    // Samadhi (Nov 28): a gold thread down the left of the tab buttons, with small geometric signs turning slowly.
    const sign = FAMILY_GLYPH[g.id] || "compass";
    const marks = Array.from({ length: Math.max(2, Math.ceil(g.cats.length / 2) + 1) }, (_, i) => glyph(sign, i % 2 ? " gs-rev" : "")).join("");
    const fill = g.id === "start" ? `<li class="fam-fill" aria-hidden="true">${glyph("compass-rose", "", "gs-big")}</li>` : "";
    const card = `<article class="card family-card stone-card${g.id === "start" ? " family-start" : ""}${g.id === "sciences" || g.id === "history" ? " family-wide" : ""}">${art}
<h3>${e(g.label)}</h3><p>${e(g.line)}</p><div class="fam-body"><span class="fam-rail" aria-hidden="true">${marks}</span><ul class="family-tabs">${list}${fill}</ul></div>
<a class="more" href="/library?tab=${g.cats[0].id}">${count} teachings</a></article>`;
    return g.id === "start" ? `<div class="fam-start-col">${card}${book}</div>` : card;
  }).join("\n");
  const pick = [["death-is-a-doorway", "art2", "#d9c8ff"], ["the-mystery-schools", "art1", "#f2b8cf"], ["love-and-marriage", "art3", "#ffd59a"]];
  const stories = pick.map(([slug, scene, color]) => {
    const found = findTeaching(slug);
    if (!found) return "";
    const { category, item } = found;
    return `<article class="card story"><canvas data-sky="${scene}" aria-hidden="true"></canvas><div class="inner">
<p class="tag" style="color:${color}">${e(category.label)}</p><h3>${e(item.title)}</h3><p>${e(item.summary)}</p>
<a class="more" href="/teachings/${item.slug}">Read teaching</a></div></article>`;
  }).join("\n");

  // Check each render so the owner's upload appears without a code change or restart.
  // Omit the portrait and its grid entirely until the file is present.
  const heroPortrait = existsSync(path.join(publicDir, "images", "hero-portrait.jpg"))
    ? `<figure class="hero-portrait"><img src="/images/hero-portrait.jpg" width="1008" height="1792" alt="An open book glowing with a golden beam of light beside a candle, in a lantern-lit room" decoding="async"></figure>`
    : "";
  const header = `<header class="hero"><canvas data-sky="hero" aria-hidden="true"></canvas><div class="shade"></div><div class="fade"></div>
@@NAV@@
<div class="hero-text wrap${heroPortrait ? " hero-with-portrait" : ""}">${heroPortrait ? '<div class="hero-copy">' : ""}<figure class="hero-scroll"><img src="/images/hero-scroll.jpg" width="1792" height="1008" alt="An ancient parchment scroll on wooden rollers by candlelight, with an ink cup and a brush pen" fetchpriority="high" decoding="async"><div class="hero-scroll-text"><h1>${e(site.name)}</h1><p class="lead">${e(site.tagline)}</p></div></figure>
<div class="actions stone-actions"><a class="btn stone-btn stone-btn-glow" href="/library?tab=start"><svg class="btn-ico" width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" aria-hidden="true"><circle cx="16" cy="16" r="14.5"/><circle cx="16" cy="16" r="11.5" stroke-dasharray="1 2"/><path d="M16 2.5 18.2 13.8 29.5 16 18.2 18.2 16 29.5 13.8 18.2 2.5 16 13.8 13.8Z"/><path d="M16 2.5V29.5M2.5 16H29.5" stroke-width=".6"/><path d="m16 8.5 1.4 6.1 6.1 1.4-6.1 1.4-1.4 6.1-1.4-6.1-6.1-1.4 6.1-1.4Z" transform="rotate(45 16 16)" stroke-width=".8"/><circle cx="16" cy="16" r="1.6" fill="currentColor"/></svg>New here? Start Here</a><a class="btn stone-btn" href="/library"><svg class="btn-ico" width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 9C12.5 6.5 8 6 3 6.8V25c5-.8 9.5-.3 13 2.2 3.5-2.5 8-3 13-2.2V6.8C24 6 19.5 6.5 16 9Z"/><path d="M16 9v18.2"/><path d="M6 10.5c3-.4 5.6-.1 7.6 1M6 14c3-.4 5.6-.1 7.6 1M6 17.5c3-.4 5.6-.1 7.6 1M26 10.5c-3-.4-5.6-.1-7.6 1M26 14c-3-.4-5.6-.1-7.6 1M26 17.5c-3-.4-5.6-.1-7.6 1" stroke-width=".8"/><path d="M16 2.5v2.5M11 3.5l1.2 2M21 3.5l-1.2 2" stroke-width=".9"/></svg>Explore the Teachings</a><a class="btn stone-btn" href="/music"><svg class="btn-ico" width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4c-3 1.5-4 5-2.5 9.5C8 18 10 21 10.5 25M23 4c3 1.5 4 5 2.5 9.5C24 18 22 21 21.5 25"/><path d="M9 4c1 .3 1.5 1.4 1 2.4M23 4c-1 .3-1.5 1.4-1 2.4"/><path d="M8.2 9.5h15.6" stroke-width="1.6"/><path d="M10 25.5h12l-1.2 3.5h-9.6Z"/><path d="M13 9.5v16M16 9.5v16M19 9.5v16" stroke-width=".7"/></svg>Listen to the Music</a>${TAROT_BUTTON}<a class="btn stone-btn birth-chart-tab" href="/birth-chart"><svg class="btn-ico" width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" aria-hidden="true"><circle cx="16" cy="16" r="13"/><circle cx="16" cy="16" r="8.5" stroke-width=".8"/><path d="M16 3v5.5M16 23.5V29M3 16h5.5M23.5 16H29M6.8 6.8l3.9 3.9M21.3 21.3l3.9 3.9M25.2 6.8l-3.9 3.9M10.7 21.3l-3.9 3.9" stroke-width=".7"/><path d="M16 12.2 17 15 19.8 16 17 17 16 19.8 15 17 12.2 16 15 15Z" stroke-width=".8"/></svg>Your Birth Chart</a>${SACRED_DAY_BUTTON}${WELL_BUTTON}</div></div>
${heroPortrait ? `${heroPortrait}</div>` : ""}<div class="hero-triptych wrap"><figure class="triptych-panel triptych-centre"><div class="art-frame"><img class="hero-centrepiece" src="/images/home-sound-scroll.jpg" width="1400" height="788" alt="Two ancient scrolls on dark stone by candlelight, with golden waves of sound rising from the parchment. Picture shared by SAMADHI LOVE." decoding="async"></div><figcaption class="triptych-caption">${e(site.motto)}</figcaption></figure><figure class="triptych-panel triptych-left"><div class="art-frame"><img class="hero-prayer" src="/images/home-om-book.jpg" width="960" height="536" alt="" decoding="async"></div></figure><figure class="triptych-panel triptych-right"><div class="art-frame"><img class="hero-galaxy" src="/images/home-temple-stars.jpg" width="960" height="536" alt="" decoding="async"></div></figure></div></header>`;

  // Samadhi (Dec 7): the music band and the latest songs share one framed block; the promise sits beside About.
  const latest = latestSongs(songState());
  const main = `<div class="side-stars" aria-hidden="true"><span class="ss-l1"></span><span class="ss-l2"></span><span class="ss-r1"></span><span class="ss-r2"></span></div>${orientation(site.studioUrl)}<section class="home-sec home-first"><div class="wrap"><div class="fam-head"><img class="fam-col" src="/images/library-column.png" width="240" height="696" alt="" aria-hidden="true"><div class="fam-head-text"><p class="eyebrow">The Library of Light</p><h2 class="section-title">Nine families of knowledge</h2>
<p class="section-intro">Every teaching is filed under a title, and every title belongs to a family, so you can follow one path at a time or wander between them.</p></div><img class="fam-col fam-col-r" src="/images/library-column.png" width="240" height="696" alt="" aria-hidden="true"></div>
${GLYPH_DEFS}<div class="grid family-grid" data-geo-live>${paths.split("</article>").slice(0, 6).join("</article>")}</article><div class="fam-middle">${wisdomTablet("Hatred does not cease by hatred")}<div class="path-band gk-frame has-wheel fam-path" data-geo-live><div class="path-band-text"><p class="eyebrow" style="color:var(--gold)">New · The Path of Study</p><h3>Twelve stages, from the Source back to the Source</h3>
<p>Prefer to learn in order? Follow the whole Library as one story, step by step, like a school year: the soul, the human story, the messengers, wisdom, the mystics, the sacred sciences, practice, daily life, and the soul's journey home.</p>
<a class="btn btn-gold" href="/teachings/the-path-of-study">Begin the Path of Study ${arrow}</a> <a class="btn" href="/teachings/questions-people-ask">Questions People Ask ${arrow}</a></div>${pathWheel()}</div></div>${paths.split("</article>").slice(6).join("</article>")}</div>
</div></section>
<section class="quote home-sec"><div class="wrap"><figure class="quote-plaque quote-tableau-one"><img src="/images/love-tableau.jpg" width="1792" height="650" alt="" aria-hidden="true" loading="lazy" decoding="async"><figcaption class="sr-only"><blockquote>“Hatred does not cease by hatred at any time: hatred ceases by love, this is an old rule.”</blockquote><cite>The Buddha · Dhammapada, verse 5</cite><blockquote>God is seen through pure love — the love that created all things. Hatred shows us only our own creations, and those creations can obscure the path. Love is the way.</blockquote><cite>Samadhi</cite></figcaption></figure></div></section>
<section class="home-sec"><div class="wrap"><p class="eyebrow" style="color:var(--rose)">New teachings</p><h2 class="section-title">Read, reflect, remember</h2><div class="grid grid-wide">${stories}</div></div></section>
<section class="home-sec music-duo-sec"><div class="wrap"><div class="music-duo gk-frame stone-card${latest ? "" : " music-duo-single"}"><section class="band home-band"><canvas data-sky="studio" aria-hidden="true"></canvas><div class="shade"></div><div class="wrap">
<p class="eyebrow">Music &amp; Versual Studio</p><h2 class="section-title" style="max-width:660px">A unique creative platform where music, positive vibes and frequency meet</h2>
<p class="versual-tagline">Versual — where verse meets vision.</p>
<p class="section-intro" style="color:#d9d4f5">Listen to SAMADHI LOVE songs, or make your own in Versual Studio, the music app behind them.</p>
<div class="actions"><a class="btn btn-teal" href="/music">Listen to the songs</a><a class="btn btn-ghost" href="/studio">Open the Studio</a></div></div></section>
${latest ? `<span class="gk-divider" aria-hidden="true"></span>${latest}` : ""}</div></div></section>
<section class="center home-sec home-foot"><canvas data-sky="foot" aria-hidden="true"></canvas><div class="wrap"><div class="about-duo"><div class="about-box gk-frame stone-card"><p class="eyebrow" style="color:var(--gold)">About</p><h2 class="section-title">Samadhi</h2>
<p class="about-hand">A spiritual musician and lifelong student of the world's mystical traditions, with roots in Lebanon. His songs are not written down: they arrive whole and are carried in memory. SAMADHI LOVE is the home of that work, a place to listen, reflect and grow.</p>
<p class="about-hand-sign" aria-hidden="true">Samadhi</p><p><a class="btn stone-btn" href="/about">Read the full story</a></p></div><aside class="about-box promise-box gk-frame stone-card" aria-label="A promise">${promise()}${SACRED_BLOCK}</aside></div></div></section>`;
  return layout({ active: "home", header, main });
}

// Owner posts shaped like Library items.
function ownerItem(p) {
  const plain = String(p.body || "").replace(/[#*_>`\[\]()|-]+/g, " ").replace(/\s+/g, " ").trim();
  return { slug: p.slug, tag: p.lang === "ar" ? "عربي" : "New", title: p.title, summary: p.summary || (plain.length > 160 ? plain.slice(0, 157) + "…" : plain), body: p.body, lang: p.lang, cover: p.cover, youtube: p.youtube, owner: true };
}
// The Library tabs with Samadhi's own posts added (newest first), plus an Arabic tab once there are Arabic posts.
function libraryCategories() { return viewCategories(rawLibraryCategories()); }
export function libraryTabRedirect(params) { return tabRedirect(params); }
function rawLibraryCategories() {
  const mine = published("teaching");
  const list = categories.map((c) => {
    const extra = mine.filter((p) => p.tab === c.id).map(ownerItem);
    return extra.length ? { ...c, items: [...extra, ...c.items] } : c;
  });
  const arabic = mine.filter((p) => p.lang === "ar").map(ownerItem);
  if (arabic.length) list.push({ id: "arabic", label: "عربي · Arabic", accent: "#f2c46d", scene: "lib", orb: "orb-sun", blurb: "تعاليم باللغة العربية · Teachings written in Arabic.", items: arabic });
  return list;
}

// A picture standing on one side of a tab's heading (Knowledge & Insight: Krishna on the left, Shiva on the right).
const sideImg = (im) => `<img class="tab-side" src="${e(im.src)}" width="${im.width}" height="${im.height}" alt="${e(im.alt)}" loading="lazy" decoding="async">`;

// One of Samadhi's own sayings at the end of each tab. Tabs follow the Library order, so the saying
// changes from each tab to the next and the same one never sits next to itself.
function samadhiSaying(tabId) {
  const order = groupByFamily(libraryCategories()).flatMap((g) => g.cats.map((c) => c.id));
  const i = Math.max(0, order.indexOf(tabId));
  return `<figure class="samadhi-saying"><blockquote>${e(SAMADHI_SAYINGS[i % SAMADHI_SAYINGS.length])}</blockquote><figcaption>— Samadhi</figcaption></figure>`;
}

// A tab's subtitle (Knowledge & Insight: "Health, food and energy") and any "see also" link (Yoga and Kriya: Babaji).
const tabExtras = (c) => `${c.id === "wisdom" ? wisdomTablet() : ""}${c.subtitle ? `<p class="tab-subtitle">${e(c.subtitle)}</p>` : ""}${c.also ? `<p class="tab-also">See also: <a href="${e(c.also[1])}">${e(c.also[0])}</a>, ${e(c.also[2])}.</p>` : ""}`;

function library(params) {
  const cats = libraryCategories();
  const asked = params.get("tab");
  const wanted = asked ? viewTabId(asked) : asked;
  const current = cats.find((c) => c.id === wanted) || cats[0];
  const pill = (c) => {
    const on = c.id === current.id;
    const style = "";
    return `<a class="tab" href="/library?tab=${c.id}"${on ? ' aria-current="page"' : ""}${style}>${e(c.label)}${c.subtitle ? `<span class="tab-sub">&nbsp;· ${e(c.subtitle)}</span>` : ""}<span class="count">· ${c.items.length}</span></a>`;
  };
  const sign = (g) => (g.sign ? `<img class="fam-sign" src="/images/sign-${g.sign}.png" width="40" height="40" alt="" aria-hidden="true">` : "");
  const tabs = groupByFamily(cats).map((g) => `<div class="tab-family"><h2 class="tab-family-title">${sign(g)}<span>${e(g.label)}</span></h2><div class="tab-family-pills">${g.cats.map(pill).join("")}</div></div>`).join("");
  const shelf = (it) => `<a class="story-shelf-item" href="/teachings/${it.slug}" aria-label="${e(it.storyName)}, ${e(it.storyBy)}: open the story"><span class="st-wood"><img src="/images/about-scroll-top.png" width="800" height="133" alt="" aria-hidden="true"><span class="st-carve st-name${it.storyName.length > 24 ? " st-long" : ""}">${e(it.storyName)}</span></span><span class="st-wood st-shelf-bot"><img src="/images/about-scroll-bot.png" width="800" height="132" alt="" aria-hidden="true"><span class="st-carve st-by">${e(it.storyBy)}</span></span></a>`;
  const card = (it) => `<article class="card"><p class="tag" style="color:${current.accent}">${e(it.tag)}</p>
<h3 dir="auto">${omMini}${e(it.title)}</h3><p dir="auto">${e(it.summary)}</p><a class="more" href="/teachings/${it.slug}">${it.lang === "ar" ? "اقرأ · Read" : "Read"}</a></article>`;
  const sectioned = current.sections ? current.sections.map((sec, i) => `<section class="tab-section" id="section-${sec.id}" aria-labelledby="sec-${sec.id}">${i ? `<h3 class="tab-section-title" id="sec-${sec.id}">${e(sec.title)}</h3><p class="tab-section-blurb">${e(sec.blurb)}</p>` : `<h3 class="sr-only" id="sec-${sec.id}">${e(sec.title)}</h3>`}<div class="grid grid-wide">${sec.items.map(card).join("\n")}</div></section>`).join("") : "";
  const startItems = (current.id === "teachings" && !asked) || current.id === "start" ? startHereBlock(cats, current.id === "start") : "";
  const cards = current.id === "stories" ? `<div class="story-shelf">${current.items.map(shelf).join("\n")}</div>` : current.items.map((it) => `<article class="card"><p class="tag" style="color:${current.accent}">${e(it.tag)}</p>
<h3 dir="auto">${omMini}${e(it.title)}</h3><p dir="auto">${e(it.summary)}</p><a class="more" href="/teachings/${it.slug}">${it.lang === "ar" ? "اقرأ · Read" : "Read"}</a></article>`).join("\n");
  const artwork = current.id === "teachings" && (replacementAt("tab:teachings") || current.artwork);
  const header = artwork ? `<header class="banner teachings-masthead"><canvas data-sky="lib" aria-hidden="true"></canvas><div class="fade"></div>
@@NAV@@
</header>` : banner({ scene: "lib", cls: "gold-banner", eyebrow: "Teachings and wisdom", title: "The Library of Light", lead: "Every teaching filed under its title. Choose a path below." });
  const selection = cats.some((c) => c.id === wanted) ? current.label : "choose a topic";
  const chooser = `<details class="library-chooser"><summary class="tab library-chooser-toggle" aria-controls="library-tab-list">Library: ${e(selection)} ${chevron}</summary><div class="lib-frame" id="library-tab-list"><img class="lib-column" src="/images/library-column.png" width="240" height="696" alt="" aria-hidden="true"><nav class="tabs" aria-label="Paths of knowledge"><div class="tabs-families">${tabs}</div></nav></div></details>`;
  const artBanner = artwork ? `<figure class="teachings-art-banner art-frame"><img src="${e(artwork.src)}" width="${artwork.width}" height="${artwork.height}" alt="${e(artwork.alt)}" fetchpriority="high" decoding="async"></figure><div class="teachings-heading wrap"><h1 id="tab-content" tabindex="-1">${e(current.heading || current.label)}</h1><p>${e(current.blurb)}</p>${tabExtras(current)}</div>` : "";
  const main = `<section${artwork ? ' class="teachings-library"' : ""} style="padding-top:16px"><div class="wrap">${chooser}</div>${artBanner}<div class="wrap">
${artwork ? "" : current.sides ? `<div class="tab-flank">${sideImg(current.sides[0])}<div class="tab-flank-text"><h2 id="tab-content" tabindex="-1" class="section-title" style="margin-top:0">${e(current.heading || current.label)}</h2><p class="section-intro">${e(current.blurb)}</p>${tabExtras(current)}</div>${sideImg(current.sides[1])}</div>` : `<h2 id="tab-content" tabindex="-1" class="section-title" style="margin-top:36px">${e(current.heading || current.label)}</h2><p class="section-intro">${e(current.blurb)}</p>${tabExtras(current)}`}
${current.images ? `<div class="tab-pictures">${current.images.map((im) => `<img src="${e(im.src)}" width="${im.width}" height="${im.height}" alt="${e(im.alt)}" loading="lazy" decoding="async">`).join("")}</div>` : ""}
${current.wide ? `<figure class="cover tab-wide${current.id === "prayers" ? " prayer-quote-cover" : ""}">${current.id === "prayers" ? `<figcaption class="prayer-image-caption"><blockquote class="prayer-image-quote"><p><span>If we all pray to One God, share One Creator,</span>
<span>and return to that same One God—</span>
<span>why do we destroy each other</span>
<span>just to reach Him?</span>
<span>Did God ever ask for that?</span></p></blockquote><p class="prayer-image-signature">— Samadhi-Love</p></figcaption>` : ""}<img src="${e(((current.id === "prayers" && replacementAt("tab:prayers")) || current.wide).src)}" width="${current.wide.width}" height="${current.wide.height}" alt="${e(current.wide.alt)}" loading="lazy" decoding="async"></figure>` : ""}
${startItems}${current.id === "stories" ? cards : sectioned || `<div class="grid grid-wide">${cards}</div>`}${samadhiSaying(current.id)}</div></section>`;
  return layout({ title: `${current.label} · Library of Light`, description: current.blurb, active: current.id, header, main, canonical: current.id === "teachings" ? "/library" : `/library?tab=${current.id}`, backdrop: current.id !== "teachings" });
}

// Start Here on the Library: the three welcome paths and, on the main Library page, the Start Here teachings.
function startHereBlock(cats, onStartTab) {
  const start = cats.find((c) => c.id === "start");
  const list = !onStartTab && start ? `<div class="sh-items"><p class="sh-items-title">In the Start Here tab</p><ul>${start.items.map((it) => `<li><a href="/teachings/${it.slug}">${e(it.title)}</a></li>`).join("")}</ul><a class="sh-all" href="/library?tab=start">Open Start Here</a></div>` : "";
  return `<div class="start-here-panel">${welcomePaths(e)}${list}</div>`;
}

function wisdomSection(slug) {
  const list = wisdomFor[slug];
  if (!list || !list.length) return "";
  return `<section class="wisdom-from" aria-labelledby="wisdom-${slug}"><h2 id="wisdom-${slug}">Wisdom from the traditions</h2>
<div class="sayings">${list.map(([saying, who, where]) => `<figure class="saying"><blockquote>“${e(saying)}”</blockquote><figcaption><strong>${e(who)}</strong> · ${e(where)}</figcaption></figure>`).join("")}</div></section>`;
}

// "Kriya is the key and the way back home" (Samadhi's words), in Sanskrit-style letters drifting around the page.
function kriyaFloat() {
  const motto = "Kriya is the key and the way back home";
  const words = [["deva", "क्रिया"], ["motto", motto], ["deva", "ॐ"], ["motto", motto], ["deva", "क्रिया"], ["motto", motto], ["deva", "ॐ"]];
  return `<div class="kriya-motto"><span class="deva">क्रिया</span><p class="sanskritish">${e(motto)}</p><span class="who">Samadhi</span></div>
<div class="kriya-float" aria-hidden="true">${words.map(([k, t], i) => `<span class="kf kf-${i} ${k === "deva" ? "deva" : "sanskritish"}">${e(t)}</span>`).join("")}</div>`;
}

function teachingPicture(slug) {
  const subjects = [].concat(pictureForTeaching[slug] || []);
  const available = [...new Set(subjects.map((s) => pictureFor(s)).filter(Boolean))];
  // This teaching deliberately shows ruins first and the flood tablet second.
  // Other subject arrays remain alternative choices for a single picture.
  const selected = slug === "great-civilizations-and-the-fall" ? available : available.slice(0, 1);
  return selected.map((full) => {
    // Shown at most about 760px wide, so the lighter 960px copy is used when it exists (credits still name the original).
    const file = backdropFor(full);
    const c = creditFor(full);
    return `<figure class="cover"><img src="/${e(file)}" alt="${e(c?.title || "")}" loading="lazy">${c ? `<figcaption class="fine">${e(c.title)}${c.author ? " · " + e(c.author) : ""} · <a href="/credits">credits</a></figcaption>` : ""}</figure>`;
  }).join("\n");
}

// "Their home in the sky": the real telescope photo, with a star map drawn beside it where there is one.
function homeSky(slug) {
  const photo = teachingPicture(slug), map = starMap(slug);
  return photo && map ? `<div class="home-sky">${photo}${map}</div>` : photo || map;
}

// The portrait Samadhi chose for a star family (shown in place of the drawn figure).
function starPortrait(item) {
  const full = portraitFor(item.slug);
  const shown = backdropFor(full), size = pictureSize(shown);
  return `<figure class="star-art star-portrait"><img src="/${e(shown)}" alt="${e(item.title.split(":")[0])}, AI-painted artwork" loading="lazy"${size ? ` width="${size[0]}" height="${size[1]}"` : ""}><figcaption>${e(portraitCaption)}</figcaption></figure>`;
}

// Samadhi's own AI-painted artwork shown at the top of a teaching (the drawn figure stays in the code).
function painting(p) {
  return `<figure class="star-art star-portrait"><img src="/${e(p.src)}" width="${p.width}" height="${p.height}" alt="${e(p.alt)}" loading="lazy"><figcaption>${e(portraitCaption)}</figcaption></figure>`;
}

// Samadhi's own picture for a star family: public/images/star-families/<page slug>.jpg.
// When the file is there it takes the place of the drawn figure; when it is not, the drawn figure shows.
// Samadhi's decision (Nov 2026): the seven portraits show. A numbered picture in public/images/replacements/
// (slots 01-07, optional) takes a family's place if he ever adds one.
const SHOW_STAR_FAMILY_PHOTOS = true;
function familyPicture(item) {
  const rep = replacementAt(`star:${item.slug}`);
  if (rep) return `<figure class="star-art star-portrait tall"><img src="${e(rep.src)}" width="${rep.width}" height="${rep.height}" alt="${e(rep.alt)}" loading="lazy"><figcaption>${e(portraitCaption)}</figcaption></figure>`;
  if (!SHOW_STAR_FAMILY_PHOTOS) return "";
  if (!/^[a-z0-9-]+$/.test(item.slug) || !existsSync(path.join(publicDir, "images", "star-families", `${item.slug}.jpg`))) return "";
  return `<figure class="star-art star-portrait tall"><img src="/images/star-families/${item.slug}.jpg" width="896" height="1200" alt="${e(item.title.split(":")[0])}, AI-painted artwork" loading="lazy"><figcaption>${e(portraitCaption)}</figcaption></figure>`;
}

function ownerTeaching(slug) {
  const p = findPublishedTeaching(slug);
  if (!p) return null;
  const item = ownerItem(p);
  const category = rawLibraryCategories().find((c) => c.id === p.tab) || rawLibraryCategories()[0];
  return { category, item };
}

// Turns mentions of other teachings, written in italics such as "(see *Seneca and Nero*)", into links.
const titleAliases = { "the allegory of the cave": "allegory-of-the-cave", "discernment": "discernment" };
const norm = (t) => String(t).toLowerCase().replace(/&#39;|'/g, "'").replace(/^the /, "").trim();
function titleIndex() {
  const index = new Map(Object.entries(titleAliases));
  for (const c of libraryCategories()) for (const it of c.items) {
    const full = norm(it.title);
    if (!index.has(full)) index.set(full, it.slug);
    const short = norm(it.title.split(":")[0]);
    if (!index.has(short)) index.set(short, it.slug);
  }
  return index;
}
export function linkTeachingTitles(html, currentSlug) {
  const index = titleIndex();
  return html.replace(/<em>([^<]{3,120})<\/em>/g, (whole, text) => {
    const slug = titleAliases[text.toLowerCase()] || index.get(norm(text.replace(/&#39;/g, "'")));
    return slug && slug !== currentSlug ? `<a href="/teachings/${slug}"><em>${text}</em></a>` : whole;
  });
}

// Samadhi's short promise: at the foot of every page ("personal beliefs" links to his statement on /about).
function promise() {
  const [first, ...rest] = PROMISE.split("personal beliefs");
  return `<p class="promise">${e(first)}<a href="/about#statement">personal beliefs</a>${e(rest.join("personal beliefs"))} <span class="promise-sign">— Samadhi</span></p>`;
}

// Site-wide closing lines (Part E): every teaching ends with an invitation and a humble note; pages that
// touch death or the afterlife add a gentle line of care; health pages add a reminder about doctors;
// the Ages of the World end in hope.
const DEATH_TABS = new Set(["souls-journey", "beyond-the-veil"]);
const HEALTH_TABS = new Set(["knowledge", "plant-medicine", "addiction", "narcissism", "fasting"]);
const HEALTH_SLUGS = new Set(["breath-of-peace", "trataka", "fasting-across-the-traditions", "practices-and-inner-work"]);
const DEATH_WORDS = /\b(afterlife|after death|life after death|the dead|beyond death|death is a doorway|near-death|between lives|the departed|grief|grieving)\b/i;
function closing(tabId, item) {
  const lines = [];
  if (tabId === "ages-of-the-world") lines.push(`<p class="cl-hope">The cycle always turns. The Golden Age returns, and each soul that awakens brings it closer.</p>`);
  if (HEALTH_TABS.has(tabId) || HEALTH_SLUGS.has(item.slug)) lines.push(`<p class="cl-health">Spiritual guidance, not a replacement for your doctor.</p>`);
  lines.unshift(promise());
  lines.push(`<p class="cl-take">Take what resonates with your heart; leave the rest.</p>`);
  lines.push(`<p class="cl-humble">Offered with love and deep respect for every path. If you notice an error, please <a href="/contact">contact us</a>.</p>`);
  if (DEATH_TABS.has(tabId) || DEATH_WORDS.test(item.body || "")) lines.push(`<p class="cl-care">If you are struggling, please reach out. In the US, call or text 988. You are loved, and you are not alone.</p>`);
  return `<aside class="closing closing-one" aria-label="A closing word">${lines.join("")}${SACRED_BLOCK}</aside>`;
}

// Plant Medicine: the same calm safety box at the top of every page of the tab.
function plantSafetyBox(slug) {
  const more = slug === "plant-medicine-safety" ? "" : ` <a href="/teachings/plant-medicine-safety">Read the full safety page</a>.`;
  return `<aside class="pm-safety" role="note" aria-label="Before anything else"><p class="pm-safety-title">Before anything else</p><ul>
<li><strong>We do not support substance use.</strong> These pages honour sacred traditions. They are not a guide, and not medical, legal or professional advice.</li>
<li><strong>Dangerous with some medicines.</strong> Ayahuasca and other MAO inhibitors can cause life-threatening reactions with many antidepressants (SSRIs, SNRIs, MAOIs), lithium, stimulants and some foods. Never stop a prescribed medicine on your own; talk to your doctor.</li>
<li><strong>Not for everyone.</strong> Anyone with a personal or family history of psychosis, schizophrenia or bipolar disorder, or with heart disease, seizures or pregnancy, faces serious risks.</li>
<li><strong>Mostly illegal.</strong> Ayahuasca is controlled in most countries and under US federal law, with narrow religious exceptions.</li>
</ul><p class="pm-safety-more">In a crisis in the US, call or text 988; in an emergency, call 911.${more}</p></aside>`;
}

// The Path of Study sign at the foot of every teaching: which stage this tab belongs to, and the way on.
function pathStrip(tabId) {
  const st = stageFor(tabId);
  if (!st) return "";
  const nx = nextStage(st);
  return `<aside class="path-strip" aria-label="Path of Study"><a href="/teachings/the-path-of-study#stage-${st.n}"><span class="path-strip-label">Path of Study</span> Stage ${st.n} of ${STAGES.length}: ${e(st.title)}</a><a href="/teachings/${nx.begin}">Next stage: ${e(nx.title)} →</a></aside>`;
}

function teaching(slug) {
  const found = ownerTeaching(slug) || findTeaching(slug);
  if (!found) return null;
  const { category, item } = found;
  const i = category.items.indexOf(item);
  const prev = category.items[i - 1], next = category.items[i + 1];
  const viewCat = libraryCategories().find((c) => c.id === viewTabId(category.id)) || category;
  const header = banner({ scene: category.scene, eyebrow: category.label, title: item.title, lead: item.summary });
  const related = relatedTeachings(viewCat, item, [prev && prev.slug, next && next.slug].filter(Boolean));
  const social = socialRow("Follow Samadhi");
  const onward = `<aside class="journey-on" aria-labelledby="jo-${item.slug}"><h2 class="journey-on-title" id="jo-${item.slug}">Continue your journey</h2>${related.length ? `<ul class="journey-on-list">${related.map((r) => `<li><a href="/teachings/${r.slug}"><span class="jo-title">${e(r.title)}</span><span class="jo-sum">${e(r.summary || "")}</span></a></li>`).join("")}</ul>` : ""}<div class="journey-on-foot"><a class="jo-music" href="/music">${note} Listen to the music</a>${social}</div>${pathStrip(category.id)}<nav class="next" aria-label="More teachings">${prev ? `<a href="/teachings/${prev.slug}">← ${e(prev.title)}</a>` : "<span></span>"}${next ? `<a href="/teachings/${next.slug}">${e(next.title)} →</a>` : `<a href="/library?tab=${viewCat.id}">Back to ${e(viewCat.label)}</a>`}</nav></aside>`;
  const main = `<article class="article"><div class="wrap narrow">
<p class="crumbs"><a href="/library?tab=${viewCat.id}">${e(viewCat.label)}</a> / ${e(item.title)}</p>
${category.id === "plant-medicine" ? plantSafetyBox(item.slug) : ""}
${item.float === "kriya" ? kriyaFloat() : ""}
${item.figure === "chakras" && item.slug !== "meditation-and-prayer" ? chakraFigure() : ""}
${portraitFor(item.slug) ? starPortrait(item) : familyPicture(item) || (item.painting ? painting(replacementAt(`page:${item.slug}`) ? { ...item.painting, src: replacementAt(`page:${item.slug}`).src.slice(1) } : item.painting) : item.art ? starArt(item.art) : "")}
${item.image ? `<figure class="cover${item.image.small ? " cover-small" : ""}"><img src="${e((replacementAt(`page:${item.slug}`) || item.image).src)}" width="${item.image.width}" height="${item.image.height}" alt="${e(item.image.alt)}" decoding="async">${item.image.caption ? `<figcaption class="fine">${e(item.image.caption)}</figcaption>` : ""}</figure>` : ""}
${item.cover ? `<figure class="cover"><img src="/${e(item.cover)}" alt="" loading="lazy"></figure>` : item.body && item.body.includes("{{home-photo}}") ? "" : teachingPicture(item.slug)}
${portraitFor(item.slug) || item.image || item.painting || item.art || item.cover || pictureForTeaching[item.slug] ? "" : pagePictureHtml(item.slug)}
${item.lang === "ar" ? `<div class="rtl" dir="rtl" lang="ar">${renderMarkdown(item.body)}</div>` : linkTeachingTitles(renderMarkdown(item.body), item.slug).replace("<p>{{home-photo}}</p>", () => homeSky(item.slug)).replace(/<p>\{\{([a-z0-9-]+)\}\}<\/p>/g, (m, k) => (item.inline && item.inline[k] ? painting(item.inline[k]) : k.startsWith("cross-") ? crossArt(k) : k === "dawn-art" ? dawnArt(): k === "jung-mandala" ? jungMandala(): k.startsWith("tree-") ? treeArt(k): k.startsWith("veil-") ? veilArt(k): k.startsWith("geo-") ? geometryArt(k): k.startsWith("aura-") ? auraArt(k): k.startsWith("crystal-") ? crystalArt(k): k.startsWith("philo-") ? philosophyArt(k): k.startsWith("lotus-") ? lotusArt(k): k.startsWith("text-") ? sacredTextArt(k): k.startsWith("prophet-") ? prophetArt(k): k.startsWith("practice-") ? practiceArt(k, geometryArt): k.startsWith("breath-photo-") ? breathArt(k): k.startsWith("sound-photo-") ? soundArt(k): k.startsWith("lesson-photo-") ? lessonPhotoArt(k): k.startsWith("start-") ? startArt(k): k.startsWith("land-") ? landArt(k): k.startsWith("heart-") ? heartArt(k): k.startsWith("carry-") ? carryArt(k): k.startsWith("story-") ? storyArt(k): k.startsWith("xp-") ? expansionArt(k): k.startsWith("word-") ? messengersArt(k): k.startsWith("soul-") ? journeyArt(k): k.startsWith("attn-") ? attentionArt(k): k.startsWith("myst-") ? mysteryArt(k): k.startsWith("life-") ? dailyArt(k): k.startsWith("add-") || k.startsWith("num-") ? additionsArt(k): k.startsWith("path-") ? pathArt(k, rawLibraryCategories()): k.startsWith("names-") ? namesArt(k): k === "pm-view" ? samadhiViewScroll() : k === "sg-art" ? violetArt() : k === "sg-panel" ? violetPanel() : k === "sg-portrait" ? sgPortrait() : ""))}
${item.youtube && youtubeId(item.youtube) ? `<div class="frame"><iframe src="https://www.youtube-nocookie.com/embed/${youtubeId(item.youtube)}" title="${e(item.title)}" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>` : ""}
${item.slug === "meditation-and-prayer" ? chakraFigure() : ""}
${wisdomSection(item.slug)}
${questionsBlock(item.slug)}
${closing(category.id, item)}
${onward}
</div></article>`;
  return layout({ title: item.title, description: fullerSummary(item), active: viewCat.id, header, main: pictureHints(headingBridge(main)), canonical: `/teachings/${item.slug}`, type: "article", image: shareFor(item, category, main), googleTitle: (seoFor(item.slug) || {}).google || null });
}

// A one-line hint above each set of picture buttons, naming what they do (the buttons themselves are unchanged).
const HINTS = [["Show the colours", "Show the colours lets its light glow"], ["Spin", "Spin turns the wheel"], ["Gentle rotation", "Gentle rotation turns it slowly"], ["Breathe", "Breathe opens and closes it"]];
function pictureHints(html) {
  return html.replace(/<div class="sgx-controls([^"]*)">([\s\S]*?)<\/div>/g, (whole, cls, inner) => {
    const found = HINTS.filter(([k]) => new RegExp(`>${k}<`).test(inner)).map(([, t]) => t);
    if (!found.length) return whole;
    return `<p class="pic-hint">Tap to bring the picture to life: ${found.join("; ")}.</p>${whole}`;
  });
}
// The teaching's own picture for sharing: its photo, painting or portrait; null lets the page's first picture decide.
function ownPicture(item) {
  const pick = (src, alt) => (src && /\.(jpe?g|png|webp)$/i.test(src) ? { src: src.startsWith("/") ? src : "/" + src, alt: alt || item.title } : null);
  const rep = replacementAt(`page:${item.slug}`);
  if (portraitFor(item.slug)) return pick(portraitFor(item.slug), item.title);
  const star = replacementAt(`star:${item.slug}`);
  if (star) return pick(star.src, star.alt);
  if (/^[a-z0-9-]+$/.test(item.slug) && existsSync(path.join(publicDir, "images", "star-families", `${item.slug}.jpg`))) return pick(`/images/star-families/${item.slug}.jpg`, item.title);
  if (item.painting) return pick(rep ? rep.src : item.painting.src, item.painting.alt);
  if (item.image) return pick((rep || item.image).src, item.image.alt);
  if (item.cover) return pick(item.cover, item.title);
  const sub = [].concat(pictureForTeaching[item.slug] || []).map((x) => pictureFor(x)).find(Boolean);
  if (sub) { const c = creditFor(sub); return pick(sub, c?.title || item.title); }
  const own = /^[a-z0-9-]+$/.test(item.slug) && pictureFor(item.slug); // a Masters gallery portrait of the same name
  if (own) { const c = creditFor(own); return pick(own, c?.title || item.title); }
  const pp = pagePictureFor(item.slug); // Samadhi's Grok page pictures (Dec 9 2026)
  if (pp) return pick(pp.src, pp.alt);
  return null;
}

// The share picture for a teaching, most specific first: its own picture, then a picture inside the teaching,
// then its tab's picture, then a picture from a sister tab in the same family. Never the site-wide nebula.
const FAMILY_SHARE = { breath: { src: "/images/breath-ocean.jpg", alt: "A calm ocean at dawn, gentle waves rolling onto a smooth sandy beach under a soft gold and pink sky" } };
const GENERIC_SHARE = /orion-nebula|breath-mountains/;
function categoryPicture(cat) {
  if (!cat) return null;
  const tabRep = replacementAt(`tab:${cat.id}`);
  const im = (tabRep && tabRep.src && { ...tabRep }) || cat.wide || (cat.images && cat.images[0]) || (cat.sides && cat.sides[0]) || cat.artwork;
  if (im && im.src && /\.(jpe?g|png|webp)$/i.test(im.src)) return { src: im.src.startsWith("/") ? im.src : "/" + im.src, alt: im.alt || cat.heading || cat.label };
  const place = placeForPage[cat.id] && pictureFor(placeForPage[cat.id]);
  if (place && !GENERIC_SHARE.test(place)) { const c = creditFor(place); return { src: "/" + place, alt: c?.title || cat.heading || cat.label }; }
  return null;
}
export const shareTier = { own: 0, page: 0, tab: 0, family: 0, none: 0 };
function shareFor(item, category, main) {
  const own = ownPicture(item);
  if (own) { shareTier.own++; return own; }
  const svgPic = /<image\b[^>]*\bhref="(\/images\/[^"]+\.(?:jpe?g|png|webp))"/.exec(main);
  const inPage = pageImage(main) || (svgPic && !NOT_SHARE.test(svgPic[1]) ? { src: svgPic[1], alt: item.title } : null);
  if (inPage && !GENERIC_SHARE.test(inPage.src)) { shareTier.page++; return inPage; }
  const raw = rawLibraryCategories();
  const tab = categoryPicture(category) || categoryPicture(raw.find((c) => c.id === viewTabId(category.id)));
  if (tab) { shareTier.tab++; return tab; }
  // A sister teaching's own picture in the same tab (for example Shakespeare's portrait for his other teachings).
  const sib = (category.items || []).find((i) => i !== item && i.image && i.image.src && /\.(jpe?g|png|webp)$/i.test(i.image.src) && !GENERIC_SHARE.test(i.image.src));
  if (sib) { shareTier.tab++; return { src: sib.image.src.startsWith("/") ? sib.image.src : "/" + sib.image.src, alt: sib.image.alt || sib.title }; }
  const fam = groupByFamily(raw).find((g) => g.cats.some((c) => c.id === category.id || c.id === viewTabId(category.id)));
  // The breathing family's own photograph, shown in its tab (The Breath of All Creation), before a sister tab's picture.
  const familyPhoto = fam && FAMILY_SHARE[fam.id];
  if (familyPhoto && existsSync(path.join(publicDir, familyPhoto.src.slice(1)))) { shareTier.family++; return familyPhoto; }
  const sister = fam && fam.cats.map(categoryPicture).find(Boolean);
  if (sister) { shareTier.family++; return sister; }
  shareTier.none++;
  return null;
}

function simple({ key, scene, eyebrow, title, lead, body, description }) {
  return layout({ title, description: description || lead, active: key, header: banner({ scene, eyebrow, title, lead }), main: `<section style="padding-top:24px"><div class="wrap narrow">${body}</div></section>` });
}

// Site search: a plain form and a results page built on the server, so it works on every device, with no scripts.
// Nothing typed is stored or logged.
// Words shown on a page from its own lists, not its text (the sacred names in Arabic, Hebrew, Sanskrit and more,
// with their meanings), so search can find them too (audit, Dec 2026: an Arabic search found nothing).
const searchExtra = new Map(TRADITIONS.map((t) => [t.slug, [t.hero && t.hero[0], t.heroLine, ...t.names.flatMap((n) => [n[0], n[3], n[5]])].filter(Boolean).join(" ")]));
function searchPage(params) {
  const raw = String((params && params.get("q")) || "").slice(0, 120).trim();
  // Accents are set aside, and so are Arabic vowel marks, so a word is found with or without them.
  const norm = (t) => String(t).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, "").replace(/[*_`#>\[\]()|]/g, " ");
  const terms = norm(raw).split(/\s+/).filter((w) => w.length > 1).slice(0, 8);
  let results = [];
  if (terms.length) {
    for (const c of libraryCategories()) for (const it of c.items) {
      const title = norm(it.title), sum = norm(it.summary || ""), body = norm((it.body || "") + " " + (searchExtra.get(it.slug) || ""));
      let score = 0, all = true;
      for (const t of terms) {
        const s = (title.includes(t) ? 10 : 0) + (sum.includes(t) ? 4 : 0) + (body.includes(t) ? 1 + Math.min(4, body.split(t).length - 2) : 0);
        if (!s) { all = false; break; }
        score += s;
      }
      if (all) results.push({ c, it, score });
    }
    const seen = new Set();
    results = results.sort((a, b) => b.score - a.score).filter((r) => !seen.has(r.it.slug) && seen.add(r.it.slug)).slice(0, 40);
  }
  const form = `<form class="search-form search-form-big" action="/search" method="get" role="search"><label for="sq" class="sr-only">Search the Library</label><input id="sq" type="search" name="q" value="${e(raw)}" placeholder="Search a teaching, a name or a word" autocomplete="off"><button type="submit" class="btn btn-gold">Search</button></form>`;
  const list = results.map(({ c, it }) => `<li class="search-hit"><a href="/teachings/${it.slug}"><span class="eyebrow" style="color:${c.accent || "var(--gold)"}">${e(c.label)}</span><strong>${e(it.title)}</strong><span class="search-sum">${e(it.summary || "")}</span></a></li>`).join("");
  const msg = !raw ? `<p class="section-intro">Type a word, a name or a question: <em>forgiveness</em>, <em>Metatron</em>, <em>after death</em>, <em>Rumi</em>.</p>`
    : results.length ? `<p class="section-intro">${results.length === 40 ? "The first 40 teachings" : results.length === 1 ? "One teaching" : `${results.length} teachings`} for <strong>${e(raw)}</strong>.</p>`
    : `<p class="section-intro">No teaching matches <strong>${e(raw)}</strong> yet. Try a shorter or different word, look in <a href="/teachings/questions-people-ask">Questions People Ask</a>, or browse the <a href="/library">whole Library</a>.</p>`;
  const guide = guideOpen() ? `<div class="guide-panel"><p class="eyebrow">Ask the guide</p><p>Ask a question in your own words and the guide answers from the Library, with the teachings it used.</p>
<form class="search-form" action="/guide" method="get"><label for="gq" class="sr-only">Your question for the guide</label><input id="gq" name="q" maxlength="500" placeholder="For example: What is the violet flame?" value="${raw && !results.length ? e(raw) : ""}" autocomplete="off"><button type="submit" class="btn btn-gold">Ask</button></form></div>` : "";
  const askInstead = guideOpen() && raw ? `<p class="section-intro"><a href="/guide?q=${encodeURIComponent(raw)}">Ask the guide about “${e(raw)}” ${arrow}</a></p>` : "";
  return layout({ title: raw ? `Search: ${raw}` : "Search the Library", description: "Search every teaching in the SAMADHI LOVE Library of Light.", active: "search", noindex: true,
    header: banner({ scene: "lib", eyebrow: "Library of Light", title: "Search the Library", lead: "Find any teaching by a word, a name or a question." }),
    main: `<section style="padding-top:24px"><div class="wrap narrow">${guide}${form}${msg}${askInstead}<ul class="search-hits">${list}</ul><p class="fine">Nothing you type in the word search is saved.</p></div></section>` });
}

// The guide for visitors (opened Dec 4, 2026). Answers only from the Library, with its sources.
// Samadhi can close it again on the Spiritual AI page; the daily and monthly limits still apply.
let guideIsOpen = true;
export function setGuideOpen(on) { guideIsOpen = Boolean(on) && Boolean(process.env.ANTHROPIC_API_KEY); }
export function guideOpen() { return guideIsOpen && Boolean(process.env.ANTHROPIC_API_KEY); }
function guideVisitorPage(params) {
  const ask = String((params && params.get("q")) || "").slice(0, 500).trim();
  const main = guideOpen() ? `<div class="guide-log" data-guide-log aria-live="polite"></div>
<form class="guide-form" data-guide-form data-guide-public data-guide-endpoint="/guide/ask"${ask ? ` data-guide-ask="${e(ask)}"` : ""}>
<label for="guide-q" class="sr-only">Your question</label>
<textarea id="guide-q" name="question" rows="3" maxlength="1000" placeholder="Ask anything about the teachings, for example: What is the violet flame? What happens to the soul after death?" required></textarea>
<div class="guide-row"><button class="btn btn-gold" type="submit">Ask the guide</button></div></form>
<p class="fine">The guide answers only from the teachings on this site and shows where each answer comes from. It is a helper, not a teacher, and not medical, legal or professional advice. Questions it cannot answer yet are kept without any personal details, so the Library can grow; please do not type private information.</p>
<script src="/guide.js?v=${assetVersion("guide.js")}" defer></script>`
    : `<div class="empty"><p>The guide is resting right now.</p><p>You can still <a href="/search">search the Library</a>.</p></div>`;
  return layout({ title: "Ask the guide", description: "Ask a question and the SAMADHI LOVE guide answers from the Library of Light, with its sources.", active: "search", noindex: true,
    header: banner({ scene: "lib", eyebrow: "Library of Light", title: "Ask the guide", lead: "A question in your own words, answered from the teachings." }),
    main: `<section style="padding-top:24px"><div class="wrap narrow">${main}</div></section>` });
}

// Samadhi (Dec 8, 2026): the tarot reading room, behind the card door on the home page.
function tarotPage(lang = "en") {
  if (lang === "ar") return layout({ title: "غرفة قراءة التاروت", description: "قراءة تاروت مجانية بأوراق مجموعة رايدر-وايت-سميث الأصلية لعام 1909 وحكمة الفجر الذهبي، بالعربية.", active: "ar-tarot",
    header: banner({ scene: "lib", eyebrow: "غرفة القراءة", title: "التاروت", lead: "اسأل سؤالك، واخلط الأوراق، ودع الأوراق تتكلم." }),
    main: tarotRoomMain(assetVersion("tarot.js"), "ar"), lang: "ar" });
  return layout({ title: "The Tarot Reading Room", description: "A free tarot reading with the original 1909 Rider-Waite-Smith deck and the hidden wisdom of the Golden Dawn, explained in plain English.", active: "",
    header: banner({ scene: "lib", eyebrow: "The Reading Room", title: "The Tarot", lead: "Ask your question, shuffle, and let the cards speak." }),
    main: tarotRoomMain(assetVersion("tarot.js")) });
}

// Samadhi (Dec 9, 2026): the Birth Chart room, Western or Vedic, beside the tarot.
function birthChartPage(lang = "en") {
  if (lang === "ar") return layout({ title: "خريطة ميلادك", description: "خريطة ميلاد مجانية، غربية أو فيدية، محسوبة بدقة من تاريخ ووقت ومكان ميلادك، مع قراءة بالذكاء الاصطناعي بالعربية.", active: "ar-chart",
    header: banner({ scene: "lib", eyebrow: "غرفة القراءة", title: "خريطة ميلادك", lead: "السماء لحظة ولادتك، محسوبة بعناية ومقروءة بمحبة." }),
    main: chartRoomMain(assetVersion("birth-chart.js"), "ar"), lang: "ar" });
  return layout({ title: "Your Birth Chart, Explained", description: "A free natal chart, Western or Vedic, calculated accurately from your birth date, time and place, with an AI reading and answers to your questions.", active: "",
    header: banner({ scene: "lib", eyebrow: "The Reading Room", title: "Your Birth Chart", lead: "The sky at the moment you were born, calculated with care and read with love." }),
    main: chartRoomMain(assetVersion("birth-chart.js")) });
}

// Samadhi (Dec 15, 2026): the Well of Wisdom, beside the reading rooms; its quotations come from /owner/wisdom.
function wellPage(feed, selectedId = null) {
  const m = wellMeta(feed, selectedId);
  return layout({ title: m.title, description: m.description, active: "", image: m.image,
    extraHead: selectedId ? "" : `\n<link rel="stylesheet" href="/seeds.css?v=${assetVersion("seeds.css")}">`,
    canonical: selectedId ? "/well-of-wisdom/" + selectedId.toLowerCase() : "/well-of-wisdom",
    header: banner({ scene: "lib", eyebrow: "Wisdom & Philosophy", title: "The Well of Wisdom", lead: "بئر الحكمة · Draw a word of wisdom, in English and Arabic." }),
    main: (selectedId ? "" : seedsTeaser()) + wellMain(feed, selectedId, assetVersion("well-of-wisdom.js")) });
}
// Samadhi (Dec 17, 2026): Welcome to Samadhi Love, the full three-minute introduction.
function welcomePage() {
  return layout({ title: "Welcome to Samadhi Love", description: "A three-minute introduction to a journey without boundaries: begin with the music, draw from the Well of Wisdom, discover a teaching, create something of your own, explore the Library of Light.", active: "",
    canonical: "/welcome", image: { src: "/images/welcome/well.webp", alt: "A drop of golden light falling into the well's bucket" },
    header: banner({ scene: "lib", eyebrow: "Start Here", title: "Welcome to Samadhi Love", lead: "A three-minute introduction to a journey without boundaries" }),
    main: welcomeMain(site.studioUrl) });
}
// Samadhi (Dec 17, 2026): 365 Seeds of Light, one wisdom picture a day inside the Well of Wisdom.
export function seedsPage({ selected = null, owner = false, notice = "" } = {}) {
  const m = seedsMeta(selected);
  const css = `\n<link rel="stylesheet" href="/seeds.css?v=${assetVersion("seeds.css")}">`;
  return layout({ title: m.title, description: m.description, active: "", image: m.image, extraHead: css,
    noindex: owner && selected && (selected.hidden || !shownSeeds().some((x) => x.key === selected.key)),
    canonical: selected ? seedUrl(selected) : SEEDS_BASE,
    header: banner({ scene: "lib", eyebrow: "The Well of Wisdom", title: "365 Seeds of Light", lead: "One day. One wisdom. One opportunity to grow." }),
    main: seedsMain({ selected, owner, notice, version: assetVersion("seeds.js") }) });
}

// Samadhi (Dec 17, 2026): THE ZODIAC FREQUENCY, an album inside the music; its songs play in the one Player.
function zodiacPage({ data, songs, owner = false, lang = "en", entry = null, daily = null }) {
  const m = zodiacMeta({ data, entry, lang });
  const c = data.collection, ar = lang === "ar";
  const music = { songs: albumSongs(data, songs, owner), genres: songState().genres, ordered: true };
  const css = `\n<link rel="stylesheet" href="/zodiac.css?v=${assetVersion("zodiac.css")}"><script src="/zodiac.js?v=${assetVersion("zodiac.js")}" defer></script>`;
  return layout({ title: m.title, description: m.description, active: "music", lang, music, extraHead: css, noindex: !c.published,
    image: m.image ? { src: m.image, alt: entry ? `${entry.name.en} · ${entry.name.ar}` : `${c.title.en} · ${c.title.ar}` } : null,
    canonical: zodiacBase(lang) + (entry ? "/" + entry.key : ""),
    header: banner({ scene: "lib", eyebrow: ar ? "SAMADHI LOVE · الموسيقى" : "SAMADHI LOVE · Music",
      title: entry ? (ar ? entry.name.ar : entry.name.en) : (ar ? c.title.ar : c.title.en),
      lead: entry ? entry.song.en : (ar && c.slogan.showAr ? c.slogan.ar : c.slogan.en) }),
    main: `<div class="wrap">${entry ? zodiacSignMain({ data, entry, songs, lang, owner, daily }) : zodiacMain({ data, songs, lang, owner, daily })}</div>` });
}

// Samadhi (Dec 11, 2026): the Sacred Day room, beside the tarot and the birth chart.
function sacredDayPage() {
  return layout({ title: "Your Sacred Day: What a Date Means Across the Traditions", description: "Enter any date and see its Mayan galactic signature, the traditional Maya day, numerology, Western and Vedic Sun signs, Chinese zodiac, Celtic tree, world calendars and holy days, each with its source.", active: "",
    header: banner({ scene: "lib", eyebrow: "The Reading Room", title: "Your Sacred Day", lead: "One day, seen through many windows of wisdom." }),
    main: sacredDayMain(assetVersion("sacred-day.js")) });
}

function mastersPage() {
  const cards = gallery.map((m) => {
    const file = pictureFor(m.slug);
    const credit = file && creditFor(file);
    const picture = file
      ? `<figure class="portrait"><img src="/${e(backdropFor(file))}" alt="${e(m.name)}${credit && credit.title ? ", " + e(credit.title) : ""}" loading="lazy" width="600" height="750">${credit ? `<figcaption>${e(credit.title || "")}${credit.author ? " · " + e(credit.author) : ""}</figcaption>` : ""}</figure>`
      : `<div class="portrait portrait-empty" style="--ray:${m.color}"><svg class="sg" aria-hidden="true" focusable="false"><use href="#sg-flower"/></svg></div>`;
    return `<article class="card master" id="${m.slug}">${picture}<p class="tag" style="color:${m.color}">${e(m.role)}</p><h3>${e(m.name)}</h3><p>${e(m.about)}</p><a class="more" href="/teachings/${m.teaching}">Read more</a></article>`;
  }).join("\n");
  const cat = categories.find((c) => c.id === "masters");
  const links = cat.items.map((it) => `<li><a href="/teachings/${it.slug}">${e(it.title)}</a></li>`).join("");
  const header = banner({ scene: "art1", eyebrow: "Masters & Angels", title: "The Masters and the Angels", lead: "Who they are, as the traditions teach them, and how they are honoured." });
  const main = `<section style="padding-top:24px"><div class="wrap"><h2 class="sr-only">The gallery</h2><div class="grid grid-wide">${cards}</div>
<h2 class="section-title" style="margin-top:72px">Teachings on the Masters and Angels</h2><ul class="link-list">${links}</ul></div></section>`;
  return layout({ title: "The Masters and the Angels · Gallery", description: "The Ascended Masters and the Archangels: who they are, as the traditions teach them, with their pictures.", active: "masters", header, main, canonical: "/masters" });
}

function choosePage() {
  const list = candidates().map(describe).filter((c) => c.file);
  const bySubject = new Map();
  for (const c of list) { const key = c.slug || c.subject; if (!bySubject.has(key)) bySubject.set(key, { name: c.subject || key, items: [] }); bySubject.get(key).items.push(c); }
  const picked = new Set([...Object.values(chosen), ...Object.values(portraitChosen)]);
  const card = (g, c, i) => `<figure class="card choose${picked.has(c.file) ? " picked" : ""}"><img src="/${e(backdropFor(c.file))}" alt="${e(g.name)} option ${i + 1}" loading="lazy"><figcaption><strong>${e(g.name)} ${i + 1}</strong>${picked.has(c.file) ? " · chosen" : ""}<br>${e(c.title)}${c.author ? " · " + e(c.author) : ""}<br><span class="fine">${e(c.license)}</span></figcaption></figure>`;
  const isPortrait = (g) => /-portrait$/.test(g.key);
  for (const [key, g] of bySubject) g.key = key;
  const portraitGroups = [...bySubject.values()].filter(isPortrait);
  const portraits = portraitGroups.length ? `<section class="choose-group choose-portraits"><h2>Star family portraits</h2><p>Choose one portrait for each family, for example <em>Pleiadians 2</em>. Until you choose, each page keeps its present figure. Each one will carry the caption: <em>${e(portraitCaption)}</em></p>${portraitGroups.map((g) => `<h3>${e(g.name)}</h3><div class="grid grid-wide">${g.items.map((c, i) => card(g, c, i)).join("")}</div>`).join("")}</section>` : "";
  const groups = portraits + [...bySubject.values()].filter((g) => !isPortrait(g)).map((g) => `<section class="choose-group"><h2>${e(g.name)}</h2><div class="grid grid-wide">${g.items.map((c, i) => card(g, c, i)).join("")}</div></section>`).join("");
  const header = banner({ scene: "lib", eyebrow: "Private", title: "Choose your pictures", lead: "Tell Claude the name and number of each picture you love, for example Pyramids 2." });
  const main = `<section style="padding-top:24px"><div class="wrap">${groups || '<div class="empty"><p>The pictures are still being gathered.</p></div>'}</div></section>`;
  return layout({ title: "Choose your pictures", active: "choose", header, main, noindex: true });
}

function creditsPage() {
  const subjects = [...Object.values(placeForPage), ...gallery.map((m) => m.slug), ...Object.values(pictureForTeaching).flat()];
  const files = [...Object.values(chosen), ...Object.values(pictureForTeaching).map((list) => [].concat(list).map((x) => pictureFor(x)).find(Boolean)), ...subjects.filter((x) => typeof x === "string").map((x) => pictureFor(x))].filter(Boolean);
  const used = [...new Set(files)].map((f) => creditFor(f)).filter(Boolean);
  const cell = (t) => String(t || "").replace(/\|/g, "/");
  // Literal parentheses in Commons filenames would close a Markdown link early.
  const link = (url) => String(url || "").replace(/\(/g, "%28").replace(/\)/g, "%29");
  const rows = used.map((c) => `| ${cell(c.title) || "Untitled"} | ${cell(c.author) || "Unknown"} | [${cell(c.license) || "Licence"}](${link(c.licenseUrl || c.source)}) | [Source](${link(c.source)}) | ${cell(c.changes) || "None"} |`).join("\n");
  const body = used.length
    ? renderMarkdown(`Thank you to the artists and photographers whose work appears on this site, shared under free licences.\n\n| Picture | By | Licence | Where it comes from | Changes made |\n| --- | --- | --- | --- | --- |\n${rows}`)
    : "<p>Pictures and their credits will be listed here.</p>";
  return simple({ key: "credits", scene: "art3", eyebrow: "Thank you", title: "Picture credits", lead: "The artists and photographers behind the pictures on this site.", description: "Picture credits for SAMADHI LOVE: the photographers and artists behind the pictures of sacred places, masters, angels and nature on this site.", body: `<div class="article"><p>Teachings banner and home portrait: Artwork by SAMADHI LOVE.</p><p>The cedars of Lebanon (Sacred Lands): an artistic image shared by SAMADHI LOVE.</p><p>Olive trees above Jerusalem (Sacred Lands, Jerusalem: City of Peace): a picture shared by SAMADHI LOVE.</p><p>The white dove with an olive branch (Sacred Lands, Peace in the Land of God): a picture shared by SAMADHI LOVE.</p><p>The owl of Athena (Philosophy, What Is Philosophy?): a picture shared by SAMADHI LOVE.</p><p>The small lamp (Spirit in Daily Life): a picture shared by SAMADHI LOVE.</p><p>The open door of light and the stairway of light (The Soul's Journey): pictures shared by SAMADHI LOVE.</p><p>The Chart of the I AM Presence (Mystery Schools, The I AM Teachings): a picture shared by SAMADHI LOVE.</p><p>The heart of light (The Heart and the Ego, Grace, Surrender and Humility): a picture shared by SAMADHI LOVE.</p><p>Sunrise over the hills (Blessing &amp; Gratitude, Blessing God): a picture shared by SAMADHI LOVE.</p><p>The body of light and the silver cord, the tunnel and the light, the inner eye, channeling divine light, and light language (Beyond the Veil): pictures shared by SAMADHI LOVE.</p><p>The violet flame and the Maltese cross (Saint Germain and the Violet Flame): a picture shared by SAMADHI LOVE.</p><p>Light over the prairie, a symbol of Wakan Tanka (The Names of God, Indigenous Traditions): a picture shared by SAMADHI LOVE.</p><p>The rose with a heart of light (Mystery Schools, Dreams, The Divine Feminine) and the golden rose cross (The Rosicrucian Path and The Cross): pictures shared by SAMADHI LOVE.</p><p>The living cross of light, the cross of the world soul above the Earth, the sun cross carved in stone, the ankh, the tau and the Celtic cross (The Cross of Light): pictures shared by SAMADHI LOVE.</p><p>The mandala (Carl Jung), the wheel of the inner journey (The Path of Study), rings of light on still water (Sacred Sound, Mantra and Frequency; The Power of Silence), the tau and the Celtic cross (The Cross of Light), old holy books and scrolls (Sacred Texts), the scroll of light among the stars (The Torah, The Books of Enoch), the old map of the land (The Holy Land and Lebanon; names added for the site), and the great golden tree (The Ten Sefirot; the Tree of Life drawn over it for the site): pictures shared by SAMADHI LOVE.</p><p>The meditator with the seven chakra lights (The Seven Chakras) and the seven lotuses of the chakras (Root, Sacral, Solar Plexus, Heart, Throat, Third Eye and Crown): pictures shared by SAMADHI LOVE.</p><p>The Earth at sunrise with the ships of light (The Star Nations of Light), the Hathors in their temple of light, the Essassani family, and light shining through the clouds (The Shadow Side): pictures shared by SAMADHI LOVE.</p><p>Many lamps, one Light (Those Who Carried the Word); the ark and the rainbow (Noah), the well at evening (Isaac), the ladder of light (Jacob), the coat of many colours (Joseph), the house with two pillars (Solomon), the chariot of fire (Elijah), the white lily (Mary), the dove over the Jordan (John the Baptist), and the hills of Jerusalem at sunrise (The Temple in Jerusalem): pictures shared by SAMADHI LOVE.</p><p>The open doors of light (42), the pilgrim's path (Sacred Sites of the World), the Treasury of Petra, the cedars and the open book (Kahlil Gibran), the hermit's cell (The Desert Fathers and Mothers), the forest and the whistle (The Baal Shem Tov), the white temple by the river (Sri Ramakrishna), the temple on the rock (Swami Vivekananda), the garlanded doorway (Anandamayi Ma), the lotus at sunrise (Sri Aurobindo), the jar in the desert (The Gnostics), the cave above the Dead Sea (The Essenes), the weighing of the heart (The Egyptian Mysteries), the alchemist's table (Spiritual Alchemy), the lyre under the stars (Pythagoras), the river and the fire (Heraclitus), the astrolabe (Hypatia), the Persian library (Avicenna), the desert arch (al-Ghazali), the arches of Córdoba (Averroes), the study above Cairo (Maimonides), the forest pond (Emerson), the holy lights (Sacred Days), the prayer beads, the pilgrim's road (Pilgrimage), the whirling robes (Sufi Whirling), the pyramids and the Sphinx (Giza), the columns of Baalbek, Stonehenge at sunrise, the temple columns of Delphi, Machu Picchu in the clouds, and Angkor Wat in the lotus pool: pictures shared by SAMADHI LOVE.</p><p>The seven heavens rising in rings of light (The Books of Enoch): a picture shared by SAMADHI LOVE.</p><p>The nine spheres of light (Numerology; numbers added for the site): a picture shared by SAMADHI LOVE.</p><p>Many lamps, one light (Prophets and Teachers; One Source, One Message): a picture shared by SAMADHI LOVE.</p><p>The scroll and the seven rings of light (Enoch): a picture shared by SAMADHI LOVE.</p><p>Abraham's tent under the stars, the sacred fire of Zarathushtra, the burning bush, the Bodhi tree under a full moon, the new heart, the dove and the lamb, the lamp in the niche, the flute, bow and lotus, and the lotus at sunrise (the pages of the prophets and teachers): pictures shared by SAMADHI LOVE.</p><p>The hanging scroll with the misty mountains (About): a picture shared by SAMADHI LOVE.</p><p>The scrolls with golden waves of sound, the open book with the Om, and the temple arch under the stars (home page): pictures shared by SAMADHI LOVE.</p><p>The candlelit scroll (home page), the scholar's desk with the globe and the written Om (Library), the gold Om coin (the site's sign), and the gold family signs: pictures shared by SAMADHI LOVE.</p><p>The gong at dawn, the metal and crystal singing bowls and the tuning forks (Sound Healing: Frequencies and Tools): pictures shared by SAMADHI LOVE.</p><p>The man with the gold (Greed), the man alone with his supplies (Attachment), the wasted feast and the man with the empty bowl (Showing Off), and the littered river, the plastic on the shore and sea floor, and the cleared forest (We Are Visitors on This Planet): pictures shared by SAMADHI LOVE.</p><p>The woman in the egg of rainbow light (The Human Aura: The Light Around Every Soul): a picture shared by SAMADHI LOVE.</p><p>The two figures of light joining hands, and the two flames rising toward one star (Soul Mates and Twin Flames): pictures shared by SAMADHI LOVE.</p><p>One Truth, many paths; Thoth-Hermes teaching the hidden wisdom; and an artist's imagining of Helena Blavatsky at her desk (Theosophy: The Ancient Wisdom): pictures shared by SAMADHI LOVE.</p><p>The pyramids of Giza at sunrise, the Step Pyramid of Djoser, the stone gallery with two lamps and the granite chamber with its window of light (Pyramids and Sacred Temples): pictures shared by SAMADHI LOVE.</p><p>The gold sign of the breath (Breathing and the Vital Life Force): drawn for the site.</p><p>The mountains above the clouds, the ocean at dawn, the forest in the morning mist, the dewy leaf, the deer in the meadow and the family beneath the great tree (Breathing and the Vital Life Force): pictures shared by SAMADHI LOVE.</p><p>The Immaculate Heart of Mary and the Sacred Heart of Jesus (A Prayer to Mother Mary): an artistic image shared by SAMADHI LOVE.</p>${body}</div>` });
}

function videosBody() {
  const mine = published("video").map((v) => ({ url: v.youtube, title: v.title, note: v.note }));
  const list = [...mine, ...youtube].map((v) => ({ ...v, id: youtubeId(v.url) })).filter((v) => v.id);
  if (!list.length) return `<div class="empty"><p>Videos are on the way.</p><p>New YouTube videos will appear here.</p></div>`;
  return `<div class="videos">${list.map((v) => `<figure class="video"><div class="frame"><iframe src="https://www.youtube-nocookie.com/embed/${v.id}" title="${e(v.title || "Video")}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>${v.title ? `<figcaption dir="auto">${e(v.title)}${v.note ? `<br><span class="fine">${e(v.note)}</span>` : ""}</figcaption>` : ""}</figure>`).join("")}</div>`;
}

function podcastsBody() {
  const mine = published("podcast").map((p) => ({ title: p.title, note: p.note, url: p.link, audio: p.audio }));
  const list = [...mine, ...podcasts].filter((p) => /^https:\/\//.test(p.url || "") || p.audio);
  if (!list.length) return `<div class="empty"><p>Podcasts and recordings are on the way.</p><p>Talks, meditations and conversations will appear here.</p></div>`;
  return `<div class="episodes">${list.map((p) => {
    const id = p.url && youtubeId(p.url);
    const audio = p.audio ? `<audio controls preload="none" src="/${e(p.audio)}"></audio>` : "";
    const media = audio && !p.url ? audio : id
      ? `<div class="frame"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${e(p.title || "Episode")}" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>`
      : `<a class="btn btn-teal" href="${e(p.url)}" rel="noopener" target="_blank">${note} Listen</a>`;
    return `<article class="card episode"><h3 dir="auto">${e(p.title || "Episode")}</h3>${p.note ? `<p dir="auto">${e(p.note)}</p>` : ""}${audio && p.url ? audio : ""}${media}</article>`;
  }).join("")}</div>`;
}

function galleryBody() {
  const photos = published("photo");
  if (!photos.length) return `<div class="empty"><p>The gallery is on the way.</p><p>Photos and art will appear here once they are added from the owner page.</p></div>`;
  return `<div class="photo-grid">${photos.map((p) => `<figure class="photo"><a href="/${e(p.file)}" target="_blank" rel="noopener"><img src="/${e(p.file)}" alt="${e(p.caption || "Photo by SAMADHI LOVE")}" loading="lazy"></a>${p.caption ? `<figcaption dir="auto">${e(p.caption)}</figcaption>` : ""}</figure>`).join("")}</div>`;
}


// ---------- Community (Samadhi's wish, Nov 29, 2026) ----------
// Visitors share; Samadhi approves on the owner page; only approved shares appear here.
const communityGuidelines = `<ul class="cm-rules">
<li>Share in <strong>love and unity</strong>: teachings, insights and gifts that heal and uplift.</li>
<li>No politics, and no attacks on any country, faith, people or person.</li>
<li>No nudity, no violence, nothing frightening or dark.</li>
<li>Share only your own work, or work you have the right to share.</li>
<li>Nothing for sale, and no advertising.</li>
<li>What you share is your own understanding, not the view of SAMADHI LOVE. Every share is read by Samadhi before it appears, and not every share can be published.</li></ul>`;

function plainParas(text) {
  return String(text || "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).map((p) => `<p dir="auto">${e(p).replace(/\n/g, "<br>")}</p>`).join("");
}

function shareCard(s) {
  const yt = s.youtube && youtubeId(s.youtube);
  const linkYt = !yt && s.link && youtubeId(s.link);
  const vid = yt || linkYt;
  const frame = vid ? `<div class="frame"><iframe src="https://www.youtube-nocookie.com/embed/${vid}" title="${e(s.title)}" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>` : "";
  const pic = s.photo ? `<a href="/${e(s.photo)}" target="_blank" rel="noopener"><img class="cm-photo" src="/${e(s.photo)}" alt="${e(s.title)}" loading="lazy"></a>` : "";
  const audio = s.audio ? `<audio controls preload="none" src="/${e(s.audio)}"></audio>` : "";
  const listen = s.link && !linkYt ? `<a class="more" href="${e(s.link)}" rel="noopener nofollow ugc" target="_blank">Listen or watch</a>` : "";
  const by = s.site ? `<a href="${e(s.site)}" rel="noopener nofollow ugc" target="_blank">${e(s.name)}</a>` : e(s.name);
  return `<article class="card episode cm-card"><p class="tag">${e(kindName[s.kind] || "")}</p><h3 dir="auto">${e(s.title)}</h3><p class="cm-by">Shared by ${by} · ${e((s.approved || s.created || "").slice(0, 10))}</p>${pic}${plainParas(s.text)}${frame}${audio}${listen}</article>`;
}

function communityPage(params) {
  const want = String((params && params.get("kind")) || "");
  const kind = kindName[want] ? want : "";
  const list = approvedShares(kind);
  const chip = (k, label) => `<a class="tab" href="/community${k ? `?kind=${k}` : ""}#posts-content"${k === kind ? ' aria-current="page"' : ""}>${e(label)}</a>`;
  const tabs = `<nav class="tabs cm-tabs" aria-label="Kinds of shares">${chip("", "All")}${shareKinds.map(([k, label]) => chip(k, label)).join("")}</nav>`;
  const body = `<div class="cm-intro"><p>A circle of light for everyone on the path: insights and teachings, channelings, podcasts and interviews, teaching videos, and light language healing and activation codes, shared by the community. Every share is read by Samadhi before it appears.</p>
<p class="cm-songs-note">Made a song? Songs have their own place: <a href="/music/share">share it on the Songs page</a>.</p>
<div class="actions"><a class="btn btn-gold" href="/community/share">Share with the community ${arrow}</a></div></div>
${tabs}
<div id="posts-content" tabindex="-1">${list.length ? `<div class="episodes cm-list">${list.map(shareCard).join("")}</div>` : `<div class="empty"><p>${kind ? "Nothing here yet." : "The first shares are on the way."}</p><p>Be among the first to share your light. <a href="/community/share">Share with the community</a>.</p></div>`}</div>
<p class="fine" style="margin-top:28px">Shares are the sharers' own understanding and experience, not the view of SAMADHI LOVE, and not medical or professional advice.</p>`;
  return layout({ title: "Community", description: "Insights, channelings, podcasts, teaching videos and light language codes shared by the SAMADHI LOVE community.", active: "community",
    header: banner({ scene: "art2", eyebrow: "Community", title: "The Community Circle", lead: "Light shared from soul to soul." }), canonical: "/community",
    main: `<section style="padding-top:24px"><div class="wrap">${body}</div></section>` });
}

export function sharePage(message = "", values = {}, sent = false) {
  const v = (k) => e(values[k] || "");
  if (sent) return layout({ noindex: true, title: "Thank you · Community", description: "Thank you for sharing.", active: "community",
    header: banner({ scene: "art2", eyebrow: "Community", title: "Thank you", lead: "Your share has been received." }),
    main: `<section style="padding-top:24px"><div class="wrap narrow"><div class="empty"><p>Thank you for sharing your light.</p><p>Samadhi will read it, and once it is approved it will appear on the Community page.</p><div class="actions" style="justify-content:center"><a class="btn btn-gold" href="/community">Back to the Community</a></div></div></div></section>` });
  const kinds = shareKinds.map(([k, label, hint]) => `<label class="choice cm-kind"><input type="radio" name="kind" value="${k}" required${values.kind === k ? " checked" : ""}> <span><strong>${e(label)}</strong><small>${e(hint)}</small></span></label>`).join("");
  const form = `${message ? `<p class="owner-note warn" role="alert">${e(message)}</p>` : ""}
<form method="post" action="/community/share" enctype="multipart/form-data" class="owner-form cm-form" data-owner-form>
<p class="owner-note" role="note">This form is for teachings, insights, videos and light language. <strong>Songs go to the Songs page:</strong> <a href="/music/share">share your song there</a>.</p>
<fieldset class="choices"><legend>What are you sharing?</legend>${kinds}</fieldset>
<label>Your name <small>(shown with your share)</small><input name="name" required maxlength="80" autocomplete="name" value="${v("name")}"></label>
<label>Title<input name="title" required maxlength="140" dir="auto" value="${v("title")}"></label>
<label>Your words <small>(your insight, teaching or message; or a few lines about your video, podcast or light language)</small><textarea name="text" rows="10" maxlength="6000" dir="auto">${v("text")}</textarea></label>
<label>YouTube link <small>(for videos, and light language on YouTube)</small><input name="youtube" inputmode="url" placeholder="https://www.youtube.com/watch?v=..." value="${v("youtube")}"></label>
<label>Podcast or interview link <small>(Spotify, SoundCloud, YouTube…)</small><input name="link" inputmode="url" placeholder="https://..." value="${v("link")}"></label>
<label>Or upload a recording <small>(MP3, M4A, WAV or OGG, up to 20 MB; for spoken teachings or light language, not songs)</small><input type="file" name="audio" accept="audio/*"></label>
<label>A picture <small>(optional; JPG, PNG or WebP, up to 8 MB; for example drawn light codes)</small><input type="file" name="photo" accept="image/jpeg,image/png,image/webp" data-resize></label>
<label>Your website or social page <small>(optional, shown with your name)</small><input name="site" inputmode="url" placeholder="https://..." value="${v("site")}"></label>
<label>How Samadhi can reach you <small>(optional email or phone; private, never shown on the site)</small><input name="contact" maxlength="120" value="${v("contact")}"></label>
<label class="cm-hp" aria-hidden="true">Leave this empty<input name="website2" tabindex="-1" autocomplete="off"></label>
<label class="choice"><input type="checkbox" name="agree" value="1" required> I agree to the community guidelines, and I share this as my own work.</label>
<p class="owner-sending" hidden>Sending… please keep this page open.</p>
<div class="owner-buttons"><button class="btn btn-gold" type="submit">Send my share</button></div></form>`;
  return layout({ noindex: true, title: "Share with the community", description: "Share an insight, teaching, channeling, podcast, teaching video or light language code with the SAMADHI LOVE community.", active: "community",
    header: banner({ scene: "art2", eyebrow: "Community", title: "Share with the community", lead: "Every share is read by Samadhi before it appears." }), canonical: "/community/share",
    main: `<section style="padding-top:24px"><div class="wrap narrow"><h2>Community guidelines</h2>${communityGuidelines}${form}</div></section>` });
}

// Samadhi's portrait on About, once the owner has uploaded one (stored as a media path in the saved links).
function aboutPortrait() {
  const p = String((savedLinks() || {}).AboutPortrait || "").replace(/^\/+/, "");
  if (!/^media\/[A-Za-z0-9._-]+\.(jpe?g|png|webp)$/i.test(p)) return "";
  return `<figure class="about-portrait"><img src="/${e(p)}" alt="Samadhi" loading="eager" decoding="async"></figure>`;
}

// Extra Music pages (the public share form and its thank-you page): same banner and layout, never indexed.
// Adds /song-sharing.js to the head (/songs.css already loads on every Music page) (external files only, so a strict CSP is fine).
export function renderMusicExtra({ title, main, canonical, lead = "Music is for the soul." }) {
  const extraHead = `\n<script src="/song-upload.js?v=${assetVersion("song-upload.js")}" defer></script><script src="/song-sharing.js?v=${assetVersion("song-sharing.js")}" defer></script>`;
  return layout({ active: "music", title, description: lead, header: banner({ scene: "studio", eyebrow: "Music", title, lead }),
    main: `<section class="music-extra" style="padding-top:24px"><div class="wrap narrow">${main}</div></section>`, canonical, noindex: true, extraHead });
}

function studioLink() { return `<a class="btn btn-teal" href="/studio">Open Versual Studio ${arrow}</a>`; }

// The content behind an address, for its "last updated" date.
export function contentFor(path) {
  const t = /^\/teachings\/([a-z0-9-]+)$/.exec(path);
  if (t) { const f = findTeaching(t[1]); const it = f && (f.item || f); return it ? `${it.title}\n${it.summary}\n${it.body}` : path; }
  const tab = /^\/library\?tab=([a-z0-9-]+)$/.exec(path);
  if (tab) { const c = libraryCategories().find((x) => x.id === tab[1]); return c ? `${c.heading}\n${c.blurb}\n${c.items.map((i) => i.slug).join(",")}` : path; }
  if (path === "/library") return libraryCategories().map((c) => c.id + ":" + c.items.length).join(",");
  return path;
}
export function sitemapPaths() {
  const paths = ["/", "/welcome", "/library", "/tarot", "/birth-chart", "/sacred-day", "/well-of-wisdom", "/ar/tarot", "/ar/birth-chart", "/masters", "/music", "/videos", "/podcasts", "/gallery", "/community", "/about", "/contact", "/credits", "/privacy", "/terms"];
  for (const c of libraryCategories()) if (c.id !== "teachings") paths.push(`/library?tab=${c.id}`);
  for (const c of libraryCategories()) for (const it of c.items) paths.push(`/teachings/${it.slug}`);
  return [...new Set(paths)];
}
const lastModified = (p) => lastModFor(p, contentFor(p));

export function sitemapXml() {
  const paths = ["/", "/welcome", "/library", "/tarot", "/birth-chart", "/sacred-day", "/well-of-wisdom", "/ar/tarot", "/ar/birth-chart", "/masters", "/music", "/videos", "/podcasts", "/gallery", "/community", "/about", "/contact", "/credits", "/privacy", "/terms"];
  for (const c of libraryCategories()) if (c.id !== "teachings") paths.push(`/library?tab=${c.id}`);
  for (const c of libraryCategories()) for (const it of c.items) paths.push(`/teachings/${it.slug}`);
  paths.push(SEEDS_BASE);
  for (const s of shownSeeds()) paths.push(seedUrl(s));
  const urls = [...new Set(paths)].map((p) => `<url><loc>${e(abs(p))}</loc><lastmod>${lastModified(p)}</lastmod></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function robotsTxt(isPublicNow) {
  if (!isPublicNow) return "# Private preview: nothing to index yet.\nUser-agent: *\nDisallow: /\n";
  return `User-agent: *\nDisallow: /owner\nDisallow: /choose\nDisallow: /media/\nAllow: /\n\nSitemap: ${abs("/sitemap.xml")}\n`;
}

export function setRequest(origin, path) { here.origin = origin; here.path = path; }

export const pages = {
  studioUrl: () => site.studioUrl,
  choose: () => choosePage(),
  route(pathname, params, options = {}) {
    if (pathname === "/") return home();
    if (pathname === "/welcome") return welcomePage();
    if (pathname === "/library") return library(params);
    if (pathname === "/search") return searchPage(params);
    if (pathname === "/guide") return guideVisitorPage(params);
    if (pathname === "/tarot") return tarotPage();
    if (pathname === "/ar/tarot") return tarotPage("ar");
    if (pathname === "/ar/birth-chart") return birthChartPage("ar");
    if (pathname === "/birth-chart") return birthChartPage();
    if (pathname === "/sacred-day") return sacredDayPage();
    if (pathname === "/well-of-wisdom" && options.wisdom) return wellPage(options.wisdom);
    const zf = /^(\/ar)?\/zodiac-frequency(?:\/([a-z-]+))?$/.exec(pathname);
    if (zf && options.zodiac) {
      const { data, songs, owner, daily } = options.zodiac, lang = zf[1] ? "ar" : "en";
      if (!zf[2]) return zodiacPage({ data, songs, owner, lang, daily });
      const entry = data.entries.find((x) => x.key === zf[2] && (owner || (data.collection.published && (x.status === "published" || x.status === "soon"))));
      return entry ? zodiacPage({ data, songs, owner, lang, entry, daily }) : null;
    }
    const ww = /^\/well-of-wisdom\/(wow-\d{4,6})$/.exec(pathname);
    if (ww && options.wisdom) { const id = ww[1].toUpperCase(); return options.wisdom.wisdom.some((x) => x.id === id) ? wellPage(options.wisdom, id) : null; }
    const t = /^\/teachings\/([a-z0-9-]+)$/.exec(pathname);
    if (t) return teaching(t[1]);
    if (pathname === "/music") {
      const music = options.music || songState();
      const selected = music.songs.find(song => song.id === params?.get("song"));
      const title = selected ? `${selected.title} · SAMADHI LOVE` : "Songs of SAMADHI LOVE";
      const canonical = selected ? `/music?song=${encodeURIComponent(selected.id)}` : "/music";
      const src = selected?.cover ? "/" + selected.cover.replace(/^\/+/, "") : "/images/song-default.png";
      const dedicationShare = !selected && dedicationAssets().share;
      return layout({ active: "music", header: banner({ scene: "studio", eyebrow: "Music", title: "Songs of SAMADHI LOVE", lead: "Music is for the soul." }),
      description: "Songs of SAMADHI LOVE: spiritual music that arrives whole and is carried in memory, and Versual Studio, the music app behind it.",
      title, main: (zodiacIsOpen() || options.owner ? `<p class="wrap zf-music-link"><a class="btn btn-gold" href="/zodiac-frequency">✦ Zodiac Music · THE ZODIAC FREQUENCY · تردد الأبراج</a>${zodiacIsOpen() ? "" : " <small>(only you see this until the album is published)</small>"}</p>` : "") + songsBody({ ...music, owner: !!options.owner, selectedId: selected?.id || "" }), canonical, music, noindex: !!selected,
      ...(selected ? { image: { src, alt: selected.title }, extraHead: `<meta name="twitter:title" content="${e(title)}"><meta name="twitter:description" content="${e(selected.note || "Music by SAMADHI LOVE")}"><meta name="twitter:image" content="${e(abs(src))}">` } : dedicationShare ? { image: { src: dedicationShare, alt: "The Four Sacred Expressions" }, extraHead: `<meta name="twitter:image" content="${e(abs(dedicationShare))}">` } : {}) });
    }
    if (pathname === "/videos") return simple({ key: "videos", scene: "art3", eyebrow: "Videos", title: "Videos", lead: "Songs, lyric videos and visual journeys from SAMADHI LOVE on YouTube.", description: "Watch SAMADHI LOVE on YouTube: channeled spiritual songs, lyric videos and visual journeys of light, peace and healing for the awakening soul.", body: videosBody() });
    if (pathname === "/podcasts") return simple({ key: "podcasts", scene: "studio", eyebrow: "Listen", title: "Podcasts & Recordings", lead: "Talks, meditations and conversations from SAMADHI LOVE.", description: "Listen to SAMADHI LOVE: spiritual talks, guided meditations and conversations on the masters, the angels, healing, breath and the awakening soul.", body: podcastsBody() });
    if (pathname === "/community") return communityPage(params);
    if (pathname === "/community/share") return sharePage("", {}, params && params.get("sent") === "1");
    if (pathname === "/masters") return mastersPage();
    if (pathname === "/credits") return creditsPage();
    if (pathname === "/gallery") return simple({ key: "gallery", scene: "hero", eyebrow: "Gallery", title: "Gallery", lead: "Photos and sacred art.", body: galleryBody(),
      description: "The SAMADHI LOVE gallery: photos and sacred art shared by Samadhi, to bring light and peace to the eyes and the heart." });
    if (pathname === "/about") return simple({ key: "about", scene: "art1", eyebrow: "About", title: "Samadhi", lead: "Spiritual musician and student of the mystical traditions.", description: "About Samadhi: a spiritual musician and long-time student of the mystical traditions, sharing teachings and channeled music in love and unity.",
      body: `${aboutPortrait()}<figure class="about-scroll" aria-label="About Samadhi, written on an ancient scroll"><img class="as-roll" src="/images/about-scroll-top.png" width="800" height="133" alt="" aria-hidden="true"><div class="as-unroll"><div class="as-inner"><div class="as-text" id="statement">${renderMarkdown(about)}<p class="as-sign">Samadhi</p></div></div></div><img class="as-roll as-roll-bot" src="/images/about-scroll-bot.png" width="800" height="132" alt="" aria-hidden="true"></figure><div class="article"><h2 id="vision">My Vision</h2>${renderMarkdown(vision)}<h2 id="respect">Respect for this space</h2>${renderMarkdown(respect)}</div>${socialRow("Find Samadhi on")}` });
    if (pathname === "/privacy") return simple({ key: "privacy", scene: "lib", eyebrow: "Privacy", title: "Privacy Policy", lead: "No tracking, no ads, no sign-up: what this site does and does not do with your information.",
      body: `<p class="fine">Last updated: November 2026. Written in plain language. This is not legal advice.</p>
<h2>In short</h2><p>SAMADHI LOVE is a free place of teachings and music. It does not ask you to sign up, does not sell anything, does not show ads and does not track you.</p>
<h2>What this site does not do</h2><ul><li>No accounts for visitors, no sign-up and no newsletter list.</li><li>No advertising, no tracking pixels and no analytics tools.</li><li>No cookies for visitors. The only cookie is a private sign-in cookie used by the site owner on the owner page.</li><li>Nothing is sold, and no information about you is sold or shared for marketing.</li></ul>
<h2>What happens when you visit</h2><ul><li><strong>Hosting.</strong> Like every website, the server that hosts this site briefly records technical information such as your IP address, the page you asked for and the time, to keep the site working and safe.</li>
<li><strong>Fonts.</strong> Some letters on the site are loaded from Google Fonts, which means Google receives your IP address when the font is loaded.</li>
<li><strong>Videos.</strong> Videos are shown with YouTube's privacy-enhanced mode (youtube-nocookie.com). When you press play, YouTube's own privacy policy applies.</li>
<li><strong>Tools on the pages.</strong> The breathing guides, sounds, gazing meditation, glossary search and numerology calculator run only in your own browser. Nothing you type into them is sent or saved.</li></ul>
<h2>If you share with the community</h2><p>When you send a share on the <a href="/community">Community</a> page, we keep what you send: your name, your title and words, any link, recording or picture, and the optional contact you give. Samadhi reads every share before it appears. Once approved, your name, words, links and files are shown publicly on the site; your private contact is never shown and is used only to reach you about your share. Pictures have hidden location details removed. Your IP address is not saved with your share. You may ask at any time for your share to be removed, through the <a href="/contact">Contact</a> page.</p>
<h2>If you write to us</h2><p>If you send an email, we receive your email address and your message, and use them only to read and answer you. We do not add you to any list. You may ask us at any time to delete your messages.</p>
<h2>Children</h2><p>This site is for a general audience and does not knowingly collect information from children.</p>
<h2>Changes</h2><p>If this policy changes, the new version will be posted here with its date.</p>
<h2>Questions</h2><p>Please write through the <a href="/contact">Contact</a> page.</p>` });
    if (pathname === "/terms") return simple({ key: "terms", scene: "lib", eyebrow: "Terms", title: "Terms of Use", lead: "Simple terms for a place of teachings and music, offered with love.", description: "The simple terms of use for SAMADHI LOVE, a place of spiritual teachings and music offered freely with love, in unity and without dogma.",
      body: `<p class="fine">Last updated: November 2026. Written in plain language. This is not legal advice.</p>
<h2>Welcome</h2><p>By using ${e(site.address)} you agree to these simple terms. If you do not agree, please do not use the site.</p>
<h2>What this site offers</h2><p>SAMADHI LOVE shares spiritual teachings, the wisdom of the world's traditions, music and simple practices, offered with love and deep respect for every path. Samadhi's own understanding is labelled as his view. No violence, sexual content or hatred is published here. Take what resonates with your heart; leave the rest.</p>
<h2>Personal beliefs</h2>${promise()}
<h2>Not professional advice</h2><p>Nothing on this site is medical, mental-health, legal or financial advice. Spiritual guidance is not a replacement for your doctor. Practices such as breathing, fasting and gazing are optional and done at your own choice and responsibility; stop any practice that makes you feel unwell. If you are struggling, please reach out: in the US, call or text 988.</p>
<h2>Using the content</h2><p>The writing, artwork and music on this site belong to SAMADHI LOVE unless stated otherwise. Pictures from other sources are listed on the <a href="/credits">Picture credits</a> page. You are welcome to share links and short quotations with credit; please ask before copying whole pages, artwork or music.</p>
<h2>Versual Studio</h2><p>Versual Studio, at ${e(site.address)}/studio, is a separate music app and may have its own terms.</p>
<h2>Respect</h2><p>This is a sacred space. Please speak with kindness when you write to us.</p>
<h2>Accuracy</h2><p>Great care is taken to quote sacred texts and history accurately. If you notice an error, please <a href="/contact">contact us</a>.</p>
<h2>Links to other sites</h2><p>Some pages link to other websites for sources. We are not responsible for their content.</p>
<h2>Changes</h2><p>These terms may be updated from time to time; the new version will be posted here with its date.</p>` });
    if (pathname === "/contact") return simple({ key: "contact", scene: "lib", eyebrow: "Contact", title: "Contact", lead: "Messages are welcome, offered with kindness.", description: "Contact SAMADHI LOVE by email: a question about the teachings or the music, or a kind word. Every message is read with care.",
      body: site.contactEmail
        ? `<p>Write to <a href="mailto:${e(site.contactEmail)}">${e(site.contactEmail)}</a>. Every kind message is read.</p>${socialLinks()}`
        : `<div class="empty"><p>Contact details are coming soon.</p><p>A message form will open with the owner page.</p></div>${socialLinks()}` });
    return null;
  },
  notFound() {
    return simple({ key: "", scene: "art3", eyebrow: "Lost among the stars", title: "Page not found", lead: "This page does not exist, or it has moved.",
      body: `<p><a class="btn btn-gold" href="/">Return home ${arrow}</a></p>` });
  },
  askPassword() {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Private preview · SAMADHI LOVE</title></head><body style="background:#0b0906;color:#ece9ff;font-family:system-ui,sans-serif;text-align:center;padding:96px 20px"><h1>SAMADHI LOVE</h1><p>This website is a private preview. Please enter the preview password.</p></body></html>`;
  },
  locked() {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Private preview · SAMADHI LOVE</title></head><body style="background:#0b0906;color:#ece9ff;font-family:system-ui,sans-serif;text-align:center;padding:96px 20px"><h1>SAMADHI LOVE</h1><p>This website is a private preview and is locked.</p><p>The owner unlocks it by adding a secret named PREVIEW_PASSWORD.</p></body></html>`;
  },
};

// Audit L2: when a teaching's first heading is an h3, a heading only screen readers hear keeps the levels in order.
function headingBridge(html) {
  const first = html.match(/<h([2-6])[\s>]/);
  if (!first || first[1] !== "3") return html;
  return html.replace(/(<p class="crumbs">[\s\S]*?<\/p>)/, (m) => `${m}\n<h2 class="sr-only">The teaching</h2>`);
}

// Audit L6: a small description of each teaching for search engines (data only; it runs nothing).
function articleData(title, description, url, image) {
  const data = { "@context": "https://schema.org", "@type": "Article", headline: title, description: description || site.tagline, url,
    publisher: { "@type": "Organization", name: site.name }, ...(image ? { image } : {}) };
  return `\n<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}
