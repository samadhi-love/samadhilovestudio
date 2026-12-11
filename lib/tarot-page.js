// The tarot door on the home page and the reading room at /tarot.
import { clientDeck, SPREADS, TAROT_DISCLAIMER , PICTURE_CREDIT, PICTURE_CREDIT_AR } from "./tarot.js";
import { TAROT_UI_AR, SPREADS_AR, cardNameAr, astroAr } from "./i18n/ar.js";
import { CARDS_AR } from "./i18n/ar-cards.js";

const STAR = `<svg class="td-star" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="36" stroke-dasharray="2 3"/><path d="M50 8 58 42 92 50 58 58 50 92 42 58 8 50 42 42Z"/><path d="M50 22 54 46 78 50 54 54 50 78 46 54 22 50 46 46Z" transform="rotate(45 50 50)"/><circle cx="50" cy="50" r="6" fill="currentColor"/></g></svg>`;

// Samadhi (Dec 8): the home page opens the tarot from a stone tab beside Listen to the Music, in the same style.
// Touching it, a golden line of light spreads out from the tab and the reading room opens.
export const TAROT_BUTTON = `<a class="btn stone-btn tarot-tab" href="/tarot" data-tarot-door><svg class="btn-ico" width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="3" width="16" height="26" rx="2"/><rect x="10.5" y="5.5" width="11" height="21" rx="1" stroke-width=".7"/><path d="M16 9.5 17.3 14.7 22.5 16 17.3 17.3 16 22.5 14.7 17.3 9.5 16 14.7 14.7Z" stroke-width=".9"/><circle cx="16" cy="16" r="1.2" fill="currentColor"/></svg>Open Tarot Reading</a><script src="/tarot.js?door" defer></script>`;

// (Earlier design, no longer on the home page) The door: a tall card to the right of the scroll. Touching it swings it open, a flash of light, then the room.
export const TAROT_DOOR = `<a class="tarot-door" href="/tarot" data-tarot-door aria-label="Open the door to the Tarot Reading Room"><span class="td-frame"><span class="td-card"><span class="td-num">✦</span>${STAR}<span class="td-title">The Tarot</span><span class="td-sub">Touch the card<br>to open the door</span></span></span></a><script src="/tarot.js?door" defer></script>`;

const spreadPicker = (spreads) => Object.entries(spreads).map(([id, s], i) =>
  `<label class="tr-spread"><input type="radio" name="spread" value="${id}"${i === 1 ? " checked" : ""}><span><b>${s.name}</b><small>${s.sub}</small></span></label>`).join("");

// Samadhi (Dec 10, 2026): the same room in Arabic at /ar/tarot, right to left, with Arabic card names and meanings.
function arabicDeck() {
  return clientDeck().map((c) => { const a = CARDS_AR[c.id] || {}; return { ...c, name: cardNameAr(c.id), up: a.up || c.up, rev: a.rev || c.rev, kUp: a.kUp || c.kUp, kRev: a.kRev || c.kRev, astro: astroAr(c.astro) }; });
}
const arSpreads = () => Object.fromEntries(Object.entries(SPREADS).map(([id, s]) => [id, { ...s, ...SPREADS_AR[id] }]));

export function tarotRoomMain(version, lang = "en") {
  if (lang === "ar") return tarotRoomArabic(version);
  const deck = JSON.stringify(clientDeck()).replace(/</g, "\\u003c");
  const spreads = JSON.stringify(SPREADS).replace(/</g, "\\u003c");
  return `<section class="tarot-room"><div class="wrap">
<p class="tr-leave"><a class="btn stone-btn" href="/">&#8592; Leave the reading room</a> <a class="btn stone-btn" href="/birth-chart">Your Birth Chart &#10022;</a> <a class="btn stone-btn" href="/ar/tarot" lang="ar" hreflang="ar">العربية</a></p>
<div class="tr-stone tr-ask"><p class="tr-engrave">Your question</p>
<label for="tr-q" class="sr-only">Your question</label>
<textarea id="tr-q" data-tr-question rows="2" maxlength="400" placeholder="Ask from the heart, or leave it open, for example: What do I need to know about my path right now?"></textarea>
<fieldset class="tr-spreads"><legend class="sr-only">Choose a spread</legend>${spreadPicker(SPREADS)}</fieldset>
<div class="tr-actions"><button type="button" class="btn stone-btn stone-btn-glow" data-tr-shuffle>Shuffle the cards</button></div></div>

<div class="tr-pile-wrap" data-tr-pile-wrap><button type="button" class="tr-pile" data-tr-pile aria-label="The deck of 78 cards, face down. Touch to shuffle."><span class="tr-pile-card" style="--n:0"></span><span class="tr-pile-card" style="--n:1"></span><span class="tr-pile-card" style="--n:2"></span><span class="tr-pile-card" style="--n:3"></span><span class="tr-pile-card" style="--n:4"></span><span class="tr-pile-card" style="--n:5"></span><span class="tr-pile-card" style="--n:6"></span><span class="tr-pile-card" style="--n:7"></span></button><p class="tr-pile-note">The 78 cards of the 1909 deck wait face down. Touch the deck or press Shuffle.</p></div>
<div class="tr-deck" data-tr-deck hidden><p class="tr-hint" data-tr-hint aria-live="polite"></p>
<div class="tr-fan" data-tr-fan role="group" aria-label="The shuffled deck. Touch a card to draw it."></div>
<div class="tr-actions"><button type="button" class="btn stone-btn" data-tr-auto>Draw for me</button></div></div>

<div class="tr-table" data-tr-table hidden></div>

<div class="tr-stone tr-reading" data-tr-reading hidden><p class="tr-engrave">Your reading</p>
<div class="tr-text" data-tr-text aria-live="polite"></div>
<p class="tr-note" data-tr-note hidden></p>
<div class="tr-feedback" data-tr-feedback hidden><span>Did this reading speak to you?</span><button type="button" class="btn stone-btn" data-tr-felt="yes">Felt this</button><button type="button" class="btn stone-btn" data-tr-felt="no">Not quite</button></div>
<div class="tr-more" data-tr-more hidden><p class="tr-engrave">Ask the cards more</p>
<div class="tr-qa" data-tr-qa aria-live="polite"></div>
<form class="tr-more-form" data-tr-more-form><label for="tr-more-q" class="sr-only">Your follow-up question</label>
<textarea id="tr-more-q" rows="2" maxlength="400" placeholder="For example: What do these cards say about my work? What does the middle card ask of me?"></textarea>
<div class="tr-actions"><button type="submit" class="btn stone-btn stone-btn-glow">Ask the cards</button></div>
<p class="fine" data-tr-left>You can ask up to 3 more questions about these same cards.</p></form></div>
<div class="tr-actions"><button type="button" class="btn stone-btn" data-tr-again hidden>A new reading</button></div></div>

<p class="tr-leave"><a class="btn stone-btn" href="/">&#8592; Leave the reading room</a></p>
<p class="fine tr-fine">The cards of the original 1909 deck drawn by Pamela Colman Smith, read with the hidden wisdom of the Golden Dawn in plain English. Readings are free. Your question is used only to write your reading and is not kept. ${TAROT_DISCLAIMER} ${PICTURE_CREDIT}</p>
</div></section>
<script type="application/json" id="tarot-deck">${deck}</script><script type="application/json" id="tarot-spreads">${spreads}</script>
<script src="/tarot.js?v=${version}" defer></script>`;
}

function tarotRoomArabic(version) {
  const U = TAROT_UI_AR;
  const deck = JSON.stringify(arabicDeck()).replace(/</g, "\\u003c");
  const spreads = JSON.stringify(arSpreads()).replace(/</g, "\\u003c");
  const ui = JSON.stringify(U).replace(/</g, "\\u003c");
  return `<section class="tarot-room" lang="ar" dir="rtl"><div class="wrap">
<p class="tr-leave"><a class="btn stone-btn" href="/">${U.leave}</a> <a class="btn stone-btn" href="/ar/birth-chart">${U.chartLink}</a> <a class="btn stone-btn" href="/tarot" lang="en" hreflang="en">${U.english}</a></p>
<div class="tr-stone tr-ask"><p class="tr-engrave">${U.yourQuestion}</p>
<label for="tr-q" class="sr-only">${U.yourQuestion}</label>
<textarea id="tr-q" data-tr-question rows="2" maxlength="400" placeholder="${U.placeholder}"></textarea>
<fieldset class="tr-spreads"><legend class="sr-only">${U.chooseSpread}</legend>${spreadPicker(arSpreads())}</fieldset>
<div class="tr-actions"><button type="button" class="btn stone-btn stone-btn-glow" data-tr-shuffle>${U.shuffle}</button></div></div>
<div class="tr-pile-wrap" data-tr-pile-wrap><button type="button" class="tr-pile" data-tr-pile aria-label="${U.pileLabel}"><span class="tr-pile-card" style="--n:0"></span><span class="tr-pile-card" style="--n:1"></span><span class="tr-pile-card" style="--n:2"></span><span class="tr-pile-card" style="--n:3"></span><span class="tr-pile-card" style="--n:4"></span><span class="tr-pile-card" style="--n:5"></span><span class="tr-pile-card" style="--n:6"></span><span class="tr-pile-card" style="--n:7"></span></button><p class="tr-pile-note">تنتظر أوراق مجموعة 1909 الثمانية والسبعون مقلوبة. المس المجموعة أو اضغط «اخلط الأوراق».</p></div>
<div class="tr-deck" data-tr-deck hidden><p class="tr-hint" data-tr-hint aria-live="polite"></p>
<div class="tr-fan" data-tr-fan role="group" aria-label="${U.fanLabel}"></div>
<div class="tr-actions"><button type="button" class="btn stone-btn" data-tr-auto>${U.drawForMe}</button></div></div>
<div class="tr-table" data-tr-table hidden></div>
<div class="tr-stone tr-reading" data-tr-reading hidden><p class="tr-engrave">${U.yourReading}</p>
<div class="tr-text" data-tr-text aria-live="polite"></div>
<p class="tr-note" data-tr-note hidden></p>
<div class="tr-feedback" data-tr-feedback hidden><span>${U.spoke}</span><button type="button" class="btn stone-btn" data-tr-felt="yes">${U.felt}</button><button type="button" class="btn stone-btn" data-tr-felt="no">${U.notQuite}</button></div>
<div class="tr-more" data-tr-more hidden><p class="tr-engrave">${U.askMore}</p>
<div class="tr-qa" data-tr-qa aria-live="polite"></div>
<form class="tr-more-form" data-tr-more-form><label for="tr-more-q" class="sr-only">${U.askMore}</label>
<textarea id="tr-more-q" rows="2" maxlength="400" placeholder="${U.morePlaceholder}"></textarea>
<div class="tr-actions"><button type="submit" class="btn stone-btn stone-btn-glow">${U.askCards}</button></div>
<p class="fine" data-tr-left>${U.leftStart}</p></form></div>
<div class="tr-actions"><button type="button" class="btn stone-btn" data-tr-again hidden>${U.newReading}</button></div></div>
<p class="tr-leave"><a class="btn stone-btn" href="/">${U.leave}</a></p>
<p class="fine tr-fine">${U.fine} ${U.disclaimer} ${PICTURE_CREDIT_AR}</p>
</div></section>
<script type="application/json" id="tarot-deck">${deck}</script><script type="application/json" id="tarot-spreads">${spreads}</script><script type="application/json" id="tarot-ui">${ui}</script>
<script src="/tarot.js?v=${version}" defer></script>`;
}
