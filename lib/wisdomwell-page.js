// The Well of Wisdom page (/well-of-wisdom), Samadhi, Dec 15, 2026. The scene is built from the separate
// layers ChatGPT painted, so the water ripples and the bucket rises; the words are set by the site over the
// artwork, never painted into it, so English and Arabic both read correctly.
import { dailyPick } from "./wisdomwell.js";

const e = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// Where each layer sits on the 2560 × 1440 painting (left, top, width, height), measured from ChatGPT's files.
export const LAYERS = { tree: [0, 0, 1419, 1108], ground: [0, 862, 2560, 578], water: [1026, 794, 484, 165], body: [923, 756, 716, 449],
  rays: [456, 0, 1355, 1209], front: [923, 872, 714, 333], bucket: [1185, 637, 190, 285], dove: [1490, 700, 165, 165],
  bfa: [865, 772, 80, 80], bfb: [1720, 950, 62, 62], rope: [1276, 0, 11, 692] };
const pos = ([x, y, w, h]) => `left:${(x / 25.6).toFixed(3)}%;top:${(y / 14.4).toFixed(3)}%;width:${(w / 25.6).toFixed(3)}%;height:${(h / 14.4).toFixed(3)}%`;
// Phones get the half-size pictures first; the browser script swaps in the full ones on large screens.
const layer = (key, cls = "", alt = "") => { const one = ["bucket", "dove", "bfa", "bfb"].includes(key);
  return `<img class="ww-l ww-${key}${cls ? " " + cls : ""}" src="/images/well/${key}${one ? "" : "-sm"}.webp"${one ? "" : ` data-lg="/images/well/${key}.webp"`} style="${pos(LAYERS[key])}" alt="${alt}" decoding="async"${alt ? "" : ' aria-hidden="true"'}>`; };

export const WELL_BUTTON = `<a class="btn stone-btn well-tab" href="/well-of-wisdom"><svg class="btn-ico" width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" aria-hidden="true"><ellipse cx="16" cy="18" rx="10" ry="3.2"/><path d="M6 18v6.5c0 1.8 4.5 3.2 10 3.2s10-1.4 10-3.2V18"/><path d="M6 21.5c0 1.8 4.5 3.2 10 3.2s10-1.4 10-3.2" stroke-width=".7"/><path d="M8 18V6.5h16V18M8 6.5 16 3l8 3.5" stroke-width=".9"/><path d="M16 6.5v6.2" stroke-width=".8"/><path d="M14.3 12.7h3.4l-.5 2.6h-2.4Z" stroke-width=".8"/></svg>The Well of Wisdom</a>`;

function words(x) {
  const t = x.title || {}, q = x.quote || {};
  return `<div class="ww-words">
${t.en ? `<p class="ww-title" data-l="en">${e(t.en)}</p>` : ""}${t.ar ? `<p class="ww-title ww-ar" data-l="ar" lang="ar" dir="rtl">${e(t.ar)}</p>` : ""}
${q.en ? `<blockquote class="ww-quote" data-l="en">“${e(q.en)}”</blockquote>` : ""}${q.ar ? `<blockquote class="ww-quote ww-ar" data-l="ar" lang="ar" dir="rtl">«${e(q.ar)}»</blockquote>` : ""}
<p class="ww-sign">— ${e(x.signature || "Samadhi")}</p></div>`;
}
function art(x) {
  const a = x.art || {};
  if (!a.landscape && !a.portrait) return `<div class="ww-art ww-art-empty">${words(x)}</div>`;
  return `<div class="ww-art"><picture>${a.portrait ? `<source media="(max-width: 700px)" srcset="${e(a.portrait)}">` : ""}<img src="${e(a.landscape || a.portrait)}" alt="" loading="lazy" decoding="async"></picture><div class="ww-shade" aria-hidden="true"></div>${words(x)}</div>`;
}
// The full card: artwork with the words, then the meaning, the question, and what a visitor can do with it.
export function card(x, byId = new Map()) {
  const i = x.interpretation || {}, r = x.reflection || {};
  const rel = (x.related || []).map((id) => byId.get(id)).filter(Boolean);
  return `<article class="ww-card" data-ww-card="${e(x.id)}">${art(x)}
<div class="ww-body">
${i.en ? `<p class="ww-meaning" data-l="en">${e(i.en)}</p>` : ""}${i.ar ? `<p class="ww-meaning ww-ar" data-l="ar" lang="ar" dir="rtl">${e(i.ar)}</p>` : ""}
${r.en || r.ar ? `<div class="ww-reflect"><p class="ww-label"><span data-l="en">A question to sit with</span><span class="ww-dot" data-l="both" aria-hidden="true"> · </span><span data-l="ar" lang="ar" dir="rtl">سؤال للتأمّل</span></p>${r.en ? `<p data-l="en">${e(r.en)}</p>` : ""}${r.ar ? `<p class="ww-ar" data-l="ar" lang="ar" dir="rtl">${e(r.ar)}</p>` : ""}</div>` : ""}
<div class="ww-actions" data-ww-actions>
<button type="button" class="ww-act" data-ww-fav aria-pressed="false"><span aria-hidden="true">♡</span> <span class="ww-fav-label">Keep</span></button>
${x.narration?.en ? `<button type="button" class="ww-act" data-ww-listen="${e(x.narration.en)}" data-l="en">▶ Listen</button>` : ""}${x.narration?.ar ? `<button type="button" class="ww-act" data-ww-listen="${e(x.narration.ar)}" data-l="ar" lang="ar">▶ استمع</button>` : ""}
<button type="button" class="ww-act" data-ww-download="wide">⤓ Picture (wide)</button><button type="button" class="ww-act" data-ww-download="story">⤓ Picture (phone)</button>
<button type="button" class="ww-act" data-ww-share>Share</button>
<a class="ww-act" href="${e(x.url)}">Link</a></div>
${rel.length ? `<div class="ww-related"><p class="ww-label"><span data-l="en">Related wisdom</span><span class="ww-dot" data-l="both" aria-hidden="true"> · </span><span data-l="ar" lang="ar" dir="rtl">حكمة قريبة</span></p><ul>${rel.map((y) => `<li><a href="${e(y.url)}" data-ww-open="${e(y.id)}"><span data-l="en">${e(y.title?.en || y.quote?.en || y.id)}</span><span data-l="ar" lang="ar" dir="rtl">${e(y.title?.ar || y.quote?.ar || "")}</span></a></li>`).join("")}</ul></div>` : ""}
</div></article>`;
}
function tile(x) {
  const a = x.art || {};
  const hay = [x.title?.en, x.title?.ar, x.quote?.en, x.quote?.ar, x.category, x.collection, ...(x.keywords || [])].filter(Boolean).join(" ").toLowerCase();
  return `<li class="ww-tile" data-ww-tile="${e(x.id)}" data-cat="${e(x.category || "")}" data-text="${e(hay)}"><a href="${e(x.url)}" data-ww-open="${e(x.id)}">
${a.landscape ? `<img src="${e(a.landscape)}" alt="" loading="lazy" decoding="async">` : `<span class="ww-tile-blank" aria-hidden="true"></span>`}
<span class="ww-tile-words"><b data-l="en">${e(x.title?.en || "")}</b><b data-l="ar" lang="ar" dir="rtl" class="ww-ar">${e(x.title?.ar || "")}</b>
<span data-l="en">${e(x.quote?.en || "")}</span><span data-l="ar" lang="ar" dir="rtl" class="ww-ar">${e(x.quote?.ar || "")}</span></span></a></li>`;
}

export function wellMain(feed, selectedId, version) {
  const list = feed.wisdom || [];
  const byId = new Map(list.map((x) => [x.id, x]));
  const daily = byId.get(feed.daily) || dailyPick(list);
  const chosen = selectedId ? byId.get(selectedId) : null;
  const cats = [...new Set(list.map((x) => x.category).filter(Boolean))].sort();
  const data = JSON.stringify({ wisdom: list, daily: daily?.id || null, today: feed.today, selected: chosen?.id || null }).replace(/</g, "\\u003c");
  return `<section class="ww-room" data-ww data-lang="both">
<div class="wrap"><p class="tr-leave"><a class="btn stone-btn" href="/">&#8592; Leave the Well</a></p></div>
<div class="ww-viewport" data-ww-viewport><div class="ww-stage" data-ww-stage role="img" aria-label="An ancient stone well under an old olive tree, golden light, a white dove on its edge and a valley of misty mountains and waterfalls beyond">
<img class="ww-l ww-bg" src="/images/well/bg-sm.webp" data-lg="/images/well/bg.webp" alt="" aria-hidden="true" fetchpriority="high" decoding="async">
${layer("tree")}${layer("ground")}${layer("water")}<canvas class="ww-ripples" data-ww-ripples aria-hidden="true" style="${pos([1034, 802, 468, 149])}"></canvas>
${layer("body")}<div class="ww-bucket-rig" data-ww-bucket style="${pos([1175, 0, 210, 922])}" aria-hidden="true"><span class="ww-rope" data-ww-rope></span><img class="ww-bucket-img" src="/images/well/bucket.webp" alt="" decoding="async"></div>
${layer("front")}${layer("dove")}${layer("bfa", "ww-fly")}${layer("bfb", "ww-fly ww-fly-b")}${layer("rays", "ww-glow")}
</div>
<div class="ww-sky-tools"><button type="button" class="ww-tool" data-ww-sound="nature" aria-pressed="false">♪ <span>Nature</span></button><button type="button" class="ww-tool" data-ww-sound="music" aria-pressed="false">♫ <span>Music</span></button><button type="button" class="ww-tool" data-ww-calm aria-pressed="false">◐ <span>Calm (no motion)</span></button></div>
</div>
<div class="wrap ww-center">
<h2 class="ww-h"><span>The Well of Wisdom</span> <span class="ww-ar" lang="ar" dir="rtl">بئر الحكمة</span></h2>
<p class="ww-lead">Lower the bucket, and draw a word of wisdom from Samadhi. Each draw brings one you have not seen yet, until you have drawn them all.</p>
<button type="button" class="btn btn-gold ww-draw" data-ww-draw${list.length ? "" : " disabled"}><span>Draw from the Well</span><span class="ww-bar" aria-hidden="true">|</span><span lang="ar" dir="rtl" class="ww-ar">استقِ من البئر</span></button>
<div class="ww-langs" role="radiogroup" aria-label="Language"><button type="button" data-ww-lang="en" role="radio" aria-checked="false">English</button><button type="button" data-ww-lang="ar" role="radio" aria-checked="false" lang="ar">العربية</button><button type="button" data-ww-lang="both" role="radio" aria-checked="true">Both · معاً</button></div>
${list.length ? "" : `<p class="ww-soon">The first words of wisdom are being drawn up. Please come back soon.</p>`}
</div>
<div class="wrap ww-reveal-wrap"><div class="ww-reveal" data-ww-reveal aria-live="polite" tabindex="-1">${chosen ? card(chosen, byId) : ""}</div></div>
${daily ? `<section class="wrap ww-daily" aria-labelledby="ww-daily-h"><h2 id="ww-daily-h" class="ww-h2"><span data-l="en">Today's wisdom</span><span data-l="ar" lang="ar" dir="rtl" class="ww-ar">حكمة اليوم</span></h2>${card(daily, byId)}</section>` : ""}
${list.length ? `<section class="wrap ww-gallery" aria-labelledby="ww-gal-h"><h2 id="ww-gal-h" class="ww-h2"><span data-l="en">All the wisdom</span><span data-l="ar" lang="ar" dir="rtl" class="ww-ar">كل الحكم</span></h2>
<div class="ww-filters"><label class="ww-search"><span class="sr-only">Search the wisdom</span><input type="search" data-ww-search placeholder="Search · ابحث" dir="auto"></label>
<button type="button" class="ww-chip" data-ww-cat="" aria-pressed="true">All</button>${cats.map((c) => `<button type="button" class="ww-chip" data-ww-cat="${e(c)}" aria-pressed="false">${e(c[0].toUpperCase() + c.slice(1))}</button>`).join("")}
<button type="button" class="ww-chip" data-ww-favs aria-pressed="false">♡ Kept</button></div>
<ul class="ww-tiles" data-ww-tiles>${list.map(tile).join("")}</ul><p class="ww-none" data-ww-none hidden>Nothing matches yet.</p></section>` : ""}
<script type="application/json" id="ww-data">${data}</script>
<script src="/well-of-wisdom.js?v=${e(version)}" defer></script>
</section>`;
}

export function wellMeta(feed, selectedId) {
  const x = selectedId ? (feed.wisdom || []).find((y) => y.id === selectedId) : null;
  if (!x) return { title: "The Well of Wisdom · بئر الحكمة", description: "Draw a word of wisdom from Samadhi's ancient well, in English and Arabic: a new quotation each time, wisdom for every day, and a gallery to search, keep and share.", image: null };
  const q = x.quote?.en || x.quote?.ar || "";
  return { title: `${x.title?.en || "Wisdom"} · ${x.title?.ar || "حكمة"}`, description: `“${q}” — ${x.signature || "Samadhi"}`.slice(0, 300),
    image: x.art?.landscape ? { src: x.art.landscape, alt: x.title?.en || "Wisdom from the Well" } : null };
}
