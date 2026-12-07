// Dedication spread inside the Book of Songs (/music only). Static text, no user input.
// Usage: dedicationSpread({ artworkAvailable }) placed before the songs spread.

const TITLE = "THE FREQUENCY OF LOVE";
const BYLINE = "By SAMADHI LOVE";
const TAGLINE = "Songs that accompany your spiritual journey. Enjoy.";
const PARAS = [
  "The Frequency of Love is a multicultural musical journey through emotional release, compassion, forgiveness, divine remembrance, inner balance, self-love and the celebration of existence.",
  "Through sacred instruments, soulful voices, organic rhythms and uplifting melodies, this collection invites you to reconnect with the beauty of your inner being.",
  "This music is an invitation to be gentle with yourself, embrace your humanity and recognize the sacred connection between all living beings.",
];
const PAIRS = [
  ["Let the music comfort your heart.", "Music is the embrace."],
  ["Let the words nourish your soul.", "Wisdom is the nourishment."],
  ["Let the rhythm awaken your joy.", "Rhythm is the celebration."],
  ["Let love become your frequency.", "Love is the foundation."],
];
const IAM = ["I AM LOVE.", "I AM LIGHT.", "I AM THAT I AM."];
const ART_SRC = "/four-sacred-expressions.webp";
const ART_ALT = "The Four Sacred Expressions: Let the music comfort your heart. Music is the embrace. Let the words nourish your soul. Wisdom is the nourishment. Let the rhythm awaken your joy. Rhythm is the celebration. Let love become your frequency. Love is the foundation. SAMADHI LOVE.";

const divider = `<span class="bk-ded-divider" aria-hidden="true"><span></span></span>`;

function fallback(hidden) {
  return `<div class="bk-ded-fallback" data-dedication-art-fallback${hidden ? " hidden" : ""}>
<h3 class="bk-ded-fallback-title">THE FOUR SACRED EXPRESSIONS</h3>
<ul class="bk-ded-pairs">${PAIRS.map(([l, a]) => `<li><span class="bk-ded-let">${l}</span><span class="bk-ded-answer">${a}</span></li>`).join("")}</ul>
</div>`;
}

export function dedicationSpread({ artworkAvailable = false, hidden = false } = {}) {
  const left = `<div class="bk-page bk-dedication-page bk-dedication-page-text"><div class="bk-leaf bk-ded-leaf" data-dedication-leaf>
<p class="bk-ded-kicker">A DEDICATION</p>
<h2 class="bk-ded-title" id="bk-dedication-title" tabindex="-1" data-dedication-heading>${TITLE}</h2>
<p class="bk-ded-by">${BYLINE}</p>
<span class="bk-ded-rule" aria-hidden="true"></span>
<p class="bk-ded-tag">${TAGLINE}</p>
<div class="bk-ded-prose">${PARAS.map((p) => `<p class="bk-ded-p">${p}</p>`).join("")}</div>
</div></div>`;

  const art = artworkAvailable
    ? `<figure class="bk-ded-plate" data-dedication-plate>
<button type="button" class="bk-ded-art-open" data-dedication-art-open aria-haspopup="dialog">
<img src="${ART_SRC}" alt="${ART_ALT}" data-dedication-art-img loading="lazy" decoding="async" width="1600" height="900">
</button>
<figcaption class="bk-ded-caption">Tap the picture to see it full size</figcaption>
</figure>`
    : "";

  const dialog = artworkAvailable
    ? `<dialog class="bk-ded-dialog" data-dedication-dialog aria-label="The Four Sacred Expressions, full size">
<div class="bk-ded-dialog-frame">
<button type="button" class="bk-ded-dialog-close" data-dedication-art-close aria-label="Close full size picture"><span aria-hidden="true"></span></button>
<img src="${ART_SRC}" alt="${ART_ALT}" decoding="async">
</div>
</dialog>`
    : "";

  const right = `<div class="bk-page bk-dedication-page bk-dedication-page-art"><div class="bk-leaf bk-ded-leaf" data-dedication-leaf>
${art}${fallback(artworkAvailable)}
${divider}
<p class="bk-ded-iam">${IAM.map((l) => `<span>${l}</span>`).join("")}</p>
<p class="bk-ded-freq">THIS IS THE FREQUENCY.</p>
<p class="bk-ded-sign">Samadhi Love</p>
<button type="button" class="bk-ded-turn" data-book-turn-songs>Turn the page to the songs <span aria-hidden="true">&rarr;</span></button>
${dialog}
</div></div>`;

  return `<div class="bk-spread bk-dedication-spread" data-book-spread="dedication"${hidden ? " hidden" : ""} aria-labelledby="bk-dedication-title">${left}${right}</div>`;
}
