// The tarot door on the home page and the reading room at /tarot.
import { clientDeck, SPREADS, TAROT_DISCLAIMER } from "./tarot.js";

const STAR = `<svg class="td-star" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="36" stroke-dasharray="2 3"/><path d="M50 8 58 42 92 50 58 58 50 92 42 58 8 50 42 42Z"/><path d="M50 22 54 46 78 50 54 54 50 78 46 54 22 50 46 46Z" transform="rotate(45 50 50)"/><circle cx="50" cy="50" r="6" fill="currentColor"/></g></svg>`;

// The door: a tall card to the right of the scroll. Touching it swings it open, a flash of light, then the room.
export const TAROT_DOOR = `<a class="tarot-door" href="/tarot" data-tarot-door aria-label="Open the door to the Tarot Reading Room"><span class="td-frame"><span class="td-card"><span class="td-num">✦</span>${STAR}<span class="td-title">The Tarot</span><span class="td-sub">Touch the card<br>to open the door</span></span></span></a><script src="/tarot.js?door" defer></script>`;

const spreadPicker = Object.entries(SPREADS).map(([id, s], i) =>
  `<label class="tr-spread"><input type="radio" name="spread" value="${id}"${i === 1 ? " checked" : ""}><span><b>${s.name}</b><small>${s.positions.length === 1 ? "One message for you" : s.positions.length === 3 ? "Past · Present · Future" : "Ten cards, the deepest reading"}</small></span></label>`).join("");

export function tarotRoomMain(version) {
  const deck = JSON.stringify(clientDeck()).replace(/</g, "\\u003c");
  const spreads = JSON.stringify(SPREADS).replace(/</g, "\\u003c");
  return `<section class="tarot-room"><div class="wrap">
<p class="tr-leave"><a class="btn stone-btn" href="/">&#8592; Leave the reading room</a></p>
<div class="tr-stone tr-ask"><p class="tr-engrave">Your question</p>
<label for="tr-q" class="sr-only">Your question</label>
<textarea id="tr-q" data-tr-question rows="2" maxlength="400" placeholder="Ask from the heart, or leave it open, for example: What do I need to know about my path right now?"></textarea>
<fieldset class="tr-spreads"><legend class="sr-only">Choose a spread</legend>${spreadPicker}</fieldset>
<div class="tr-actions"><button type="button" class="btn stone-btn stone-btn-glow" data-tr-shuffle>Shuffle the cards</button></div></div>

<div class="tr-deck" data-tr-deck hidden><p class="tr-hint" data-tr-hint aria-live="polite"></p>
<div class="tr-fan" data-tr-fan role="group" aria-label="The shuffled deck. Touch a card to draw it."></div>
<div class="tr-actions"><button type="button" class="btn stone-btn" data-tr-auto>Draw for me</button></div></div>

<div class="tr-table" data-tr-table hidden></div>

<div class="tr-stone tr-reading" data-tr-reading hidden><p class="tr-engrave">Your reading</p>
<div class="tr-text" data-tr-text aria-live="polite"></div>
<p class="tr-note" data-tr-note hidden></p>
<div class="tr-feedback" data-tr-feedback hidden><span>Did this reading speak to you?</span><button type="button" class="btn stone-btn" data-tr-felt="yes">Felt this</button><button type="button" class="btn stone-btn" data-tr-felt="no">Not quite</button></div>
<div class="tr-actions"><button type="button" class="btn stone-btn" data-tr-again hidden>A new reading</button></div></div>

<p class="tr-leave"><a class="btn stone-btn" href="/">&#8592; Leave the reading room</a></p>
<p class="fine tr-fine">The cards of the original 1909 deck drawn by Pamela Colman Smith, read with the hidden wisdom of the Golden Dawn in plain English. Readings are free. Your question is used only to write your reading and is not kept. ${TAROT_DISCLAIMER}</p>
</div></section>
<script type="application/json" id="tarot-deck">${deck}</script><script type="application/json" id="tarot-spreads">${spreads}</script>
<script src="/tarot.js?v=${version}" defer></script>`;
}
