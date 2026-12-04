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
};
export function lessonPhotoArt(key) {
  const p = PHOTOS[key.replace(/^lesson-photo-/, "")];
  if (!p) return "";
  return `<figure class="cross-hero sl-photo"><div class="sl-photo-frame"><img src="/images/${p[0]}" width="1600" height="900" alt="${p[1]}" loading="lazy" decoding="async"></div><figcaption class="fine">${p[2]} Picture shared by Samadhi.</figcaption></figure>`;
}
