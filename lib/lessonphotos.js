// Samadhi's pictures for the "what goes wrong" sections (made with Grok, Dec 3 2026). Placed only inside
// those sections, never at the top of a page, each with a gentle caption that points back to the light.
const PHOTOS = {
  "greed-gold": ["greed-gold.jpg", "A man in a dark room clutching a heap of gold coins and bundles of money to his chest, his face anxious", "Holding everything, at peace with nothing. The cure is the open hand."],
  "hoarding-alone": ["hoarding-alone.jpg", "A man sitting alone beside piles of food, water and supplies at the foot of cold mountains while a group of people walks away into the valley", "Kept for himself, he sits alone. What we share keeps us together."],
  "feast-excess": ["feast-excess.jpg", "A table heaped with cakes, roast meat, fruit and wine, much of it spilled and wasted, with jewellery among the dishes", "More than anyone could eat. Gratitude asks us to waste nothing and share the table."],
  "man-without-bread": ["man-without-bread.jpg", "A man wrapped in a worn blanket sitting against a wall on an empty street at dawn, an empty bowl beside him", "Somewhere tonight, a brother waits with an empty bowl. Let our blessing become his bread."],
  "river-litter": ["river-litter.jpg", "A stream running through green woodland, its banks and water full of plastic bottles and litter", "A river that once ran clear. It can run clear again."],
  "sea-plastic": ["sea-plastic.jpg", "A shoreline covered with plastic waste, and below it the sea floor scattered with plastic bags", "The sea that gives us half our breath, carrying what we threw away."],
  "forest-cut": ["forest-cut.jpg", "A cleared patch of forest with tree stumps and stacked logs, a green forest still standing around it", "What is taken can be replanted. Every tree we plant is a prayer for those who come after us."],
  "aura-rainbow-egg": ["aura-rainbow-egg.jpg", "A woman in a flowing white robe, seen from behind with arms open, standing in a meadow of wildflowers at sunrise inside a great egg of rainbow light filled with the Flower of Life", "The egg of light: every soul shines with its own colours, and opens like a flower when it opens to the Divine."],
  "child-joy-baby": ["child-joy-baby.jpg", "A smiling baby girl in a light blue dress sitting on a white blanket in a sunny green park with wildflowers", "Every child arrives as a gift of light, trusting the world to be kind."],
  "child-joy-garden": ["child-joy-garden.jpg", "A laughing little boy in a yellow shirt playing with a wooden toy truck on a garden path among flowers", "Safe, free and laughing: this is what every child deserves."],
  "child-joy-family": ["child-joy-family.jpg", "Three young children laughing as they play with wooden toys on a rug while their smiling parents watch from the sofa", "A home where children feel safe is a temple of the Divine."],
  "theosophy-one-truth": ["theosophy-one-truth.jpg", "A great star of light at the centre of a starry sky, surrounded by Thoth with an ankh, the Buddha in meditation, Shiva, Jesus, and the symbols of many traditions: the Eye of Horus, the Dharma wheel, the Om, the cross, the yin-yang and the caduceus, with the words One Truth, Many Paths: Unity Is the Divine Law", "One Truth, many paths: the light of the One shining through the great traditions.", 1792, 1008],
  "theosophy-thoth-hermes": ["theosophy-thoth-hermes.jpg", "Thoth-Hermes, with the head of an ibis and a glowing sphere above, raising a finger and holding an ankh as he teaches robed students in an Egyptian temple, an open book of sacred diagrams before him, and a card reading: The Universe is Mental; As Above, so Below", "Thoth-Hermes, the teacher of the hidden wisdom: as above, so below; as within, so without.", 1728, 1152],
  "theosophy-blavatsky-desk": ["theosophy-blavatsky-desk.jpg", "An elderly woman with grey hair in a black shawl sitting at a desk by lamplight, beside old books titled Isis Unveiled, The Secret Doctrine and The Key to Theosophy, with a bronze ankh and an Egyptian painting behind her", "An artist's imagining of Helena Blavatsky at her desk with her great books. It is not a photograph of her.", 1728, 1152],
  "children-only-love": ["children-only-love.jpg", "Seven young children in worn clothes sitting together against an old wall, holding up a white banner that reads: Stop Abuse, Only Love, Just Love, All Is One", "Their banner says it all: stop abuse, only love, all is one. What they go through, we could go through. Let us share."],
};
// Picture rolls (Samadhi, Dec 7 2026): several pictures in one frame that roll from one to the next in a loop,
// with arrows and dots to go back and forth. Without scripts they can still be swiped or scrolled sideways.
const ROLLS = {
  theosophy: ["theosophy-one-truth", "theosophy-thoth-hermes", "theosophy-blavatsky-desk"],
};
function roll(keys) {
  const slides = keys.map((k, i) => { const p = PHOTOS[k]; return `<figure class="roll-slide" aria-roledescription="slide" aria-label="${i + 1} of ${keys.length}"><img src="/images/${p[0]}" width="${p[3] || 1600}" height="${p[4] || 900}" alt="${p[1]}"${i ? ' loading="lazy"' : ""} decoding="async"><figcaption class="fine">${p[2]} Picture shared by Samadhi.</figcaption></figure>`; }).join("");
  const dots = keys.map((k, i) => `<button type="button" class="roll-dot" data-roll-to="${i}" aria-label="Picture ${i + 1}"></button>`).join("");
  return `<div class="roll" data-roll aria-roledescription="carousel" aria-label="Pictures for this teaching"><div class="roll-track" tabindex="0">${slides}</div><div class="roll-nav"><button type="button" class="roll-btn" data-roll-prev aria-label="Previous picture">&#8249;</button>${dots}<button type="button" class="roll-btn" data-roll-next aria-label="Next picture">&#8250;</button></div></div>`;
}
export function lessonPhotoArt(key) {
  const rk = key.replace(/^lesson-photo-roll-/, "");
  if (key.startsWith("lesson-photo-roll-") && ROLLS[rk]) return roll(ROLLS[rk]);
  const p = PHOTOS[key.replace(/^lesson-photo-/, "")];
  if (!p) return "";
  return `<figure class="cross-hero sl-photo"><div class="sl-photo-frame"><img src="/images/${p[0]}" width="${p[3] || 1600}" height="${p[4] || 900}" alt="${p[1]}" loading="lazy" decoding="async"></div><figcaption class="fine">${p[2]} Picture shared by Samadhi.</figcaption></figure>`;
}
