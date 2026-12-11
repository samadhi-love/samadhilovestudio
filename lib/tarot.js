// The SAMADHI LOVE tarot: the 78 cards, the spreads, and a reading written from the card meanings.
import { MAJOR } from "./tarot-major.js";
import { buildMinor, SUITS } from "./tarot-minor.js";
import { CARDS_AR, TAROT_DISCLAIMER_AR } from "./i18n/ar-cards.js";
import { cardNameAr, SPREADS_AR, ELEMENTS_AR } from "./i18n/ar.js";

const majors = MAJOR.map((m) => ({
  id: `major-${String(m.n).padStart(2, "0")}`,
  name: m.name,
  roman: m.roman,
  arcana: "major",
  suit: null,
  number: m.n,
  image: `rws-1909/major-${String(m.n).padStart(2, "0")}.jpg`,
  keywords: { upright: m.keyUp, reversed: m.keyRev },
  meaning: { upright: m.up, reversed: m.rev },
  symbols: m.symbols.map(([thing, meaning]) => ({ thing, meaning })),
  history: m.history,
  hidden_wisdom: { astrology: m.astro, element: m.element, tree_of_life_path: m.path },
  number_meaning: `Card ${m.roman} of the Major Arcana, the great journey of the soul from the Fool to the World.`,
  timing: m.timing,
  person: m.person,
  energy: m.energy,
  life_areas: { love: m.love, work_money: m.work, spirit: m.spirit },
  lesson: m.lesson,
  reflection_question: m.question,
  your_teachings: "",
}));

export const DECK = [...majors, ...buildMinor()];
export const BY_ID = Object.fromEntries(DECK.map((c) => [c.id, c]));
export { SUITS };

export const SPREADS = {
  one: { name: "One card", positions: ["The message"] },
  three: { name: "Three cards", positions: ["Past", "Present", "Future"] },
  celtic: { name: "Celtic Cross", positions: ["The heart of the matter", "What crosses you", "The foundation", "The recent past", "What may come", "The near future", "Yourself", "Your surroundings", "Hopes and fears", "The outcome"] },
  // Samadhi (Dec 10, 2026): two more spreads.
  love: { name: "Two Hearts", sub: "For a relationship: five cards", positions: ["You", "The other person", "The bond between you", "What helps the bond", "Where it is heading"] },
  seasons: { name: "The Year Ahead", sub: "Four seasons and the year's lesson", positions: ["Winter", "Spring", "Summer", "Autumn", "The lesson of the year"] },
};
SPREADS.one.sub = "One message for you";
SPREADS.three.sub = "Past · Present · Future";
SPREADS.celtic.sub = "Ten cards, the deepest reading";

// What the browser needs to show and turn the cards (kept small).
// Samadhi (Dec 10, 2026): the original 1909 pictures (Pamela Colman Smith, public domain, via Wikimedia Commons).
// Held back until Samadhi decides: six show unclothed figures (the site's rule: no nudity) and three are dark scenes.
export const PICTURES_HELD = new Set(["major-06", "major-13", "major-15", "major-16", "major-17", "major-19", "major-20", "major-21", "swords-10"]);
export const PICTURE_CREDIT = "Card pictures: Pamela Colman Smith, 1909, public domain, via Wikimedia Commons.";
export const PICTURE_CREDIT_AR = "صور الأوراق: باميلا كولمان سميث، 1909، ملكية عامة، عبر ويكيميديا كومنز.";
export function clientDeck() {
  return DECK.map((c) => ({
    id: c.id, name: c.name, roman: c.roman || "", arcana: c.arcana, suit: c.suit, number: c.number,
    up: c.meaning.upright, rev: c.meaning.reversed,
    kUp: c.keywords.upright.slice(0, 3), kRev: c.keywords.reversed.slice(0, 3),
    astro: c.hidden_wisdom.astrology, element: c.hidden_wisdom.element,
    pic: PICTURES_HELD.has(c.id) ? "" : `/images/${c.image.replace(/^rws-1909\/.*$/, `rws-1909/${c.id}.jpg`)}`,
  }));
}

// Check what the browser sent: a known spread, real card ids, no repeats, the right count.
export function cleanDraw(spread, cards) {
  const sp = SPREADS[spread];
  if (!sp || !Array.isArray(cards) || cards.length !== sp.positions.length) return null;
  const seen = new Set();
  const out = [];
  for (const c of cards) {
    const id = String(c && c.id || "");
    if (!BY_ID[id] || seen.has(id)) return null;
    seen.add(id);
    out.push({ card: BY_ID[id], reversed: !!(c && c.reversed) });
  }
  return { spread: sp, draw: out };
}

// The full context for the AI: every layer of every drawn card.
export function cardsForPrompt(spread, draw, teachings = {}) {
  return draw.map(({ card, reversed }, i) => {
    const h = card.hidden_wisdom;
    return [
      `${i + 1}. Position: ${spread.positions[i]}. Card: ${card.name}${reversed ? " (reversed)" : ""}.`,
      `Meaning: ${reversed ? card.meaning.reversed : card.meaning.upright}`,
      `Keywords: ${(reversed ? card.keywords.reversed : card.keywords.upright).join(", ")}`,
      `Symbols: ${card.symbols.map((s) => `${s.thing} (${s.meaning})`).join("; ")}`,
      `History: ${card.history}`,
      card.waite ? card.waite : "",
      `Hidden wisdom: ${h.astrology}; element ${h.element}; ${h.tree_of_life_path}.`,
      `Number: ${card.number_meaning}`,
      `Timing: ${card.timing} Person: ${card.person} Energy: ${card.energy}.`,
      `Love: ${card.life_areas.love} Work and money: ${card.life_areas.work_money} Spirit: ${card.life_areas.spirit}`,
      `Lesson: ${card.lesson} Question: ${card.reflection_question}`,
      (teachings[card.id] || card.your_teachings) ? `Samadhi's own teaching for this card: ${teachings[card.id] || card.your_teachings}` : "",
    ].filter(Boolean).join("\n");
  }).join("\n\n");
}

// A reading written from the cards alone, for when the AI is not available.
export function plainReading(question, spread, draw) {
  const parts = [];
  parts.push(question ? `You asked: "${question}"` : "You came with an open heart and no question; the cards speak to what you most need now.");
  draw.forEach(({ card, reversed }, i) => {
    parts.push(`${spread.positions[i]}: ${card.name}${reversed ? ", reversed" : ""}. ${reversed ? card.meaning.reversed : card.meaning.upright} ${card.lesson}`);
  });
  const majorsN = draw.filter((d) => d.card.arcana === "major").length;
  if (draw.length > 1 && majorsN >= Math.ceil(draw.length / 2)) parts.push("Many great cards of the Major Arcana have come: this is a deep chapter of the soul's journey, not a passing moment.");
  const els = {};
  draw.forEach((d) => { const e = d.card.hidden_wisdom.element; els[e] = (els[e] || 0) + 1; });
  const top = Object.entries(els).sort((a, b) => b[1] - a[1])[0];
  if (draw.length > 2 && top && top[1] >= 2) parts.push(`The element of ${top[0]} is strong in this reading.`);
  const last = draw[draw.length - 1].card;
  parts.push(`Carry this question with you: ${last.reflection_question}`);
  return parts.join("\n\n");
}

export const TAROT_DISCLAIMER = "This reading is for reflection and spiritual guidance only. It does not replace medical, legal, financial or professional advice. Your free will shapes your path.";

// Samadhi (Dec 10, 2026): the library reading in Arabic, for the Arabic room when the AI rests.
export function plainReadingAr(question, spread, draw) {
  const id = Object.keys(SPREADS).find((k) => SPREADS[k] === spread);
  const pos = (SPREADS_AR[id] || spread).positions;
  const parts = [question ? `سألت: «${question}»` : "جئت بقلب مفتوح دون سؤال؛ والأوراق تتكلم عمّا تحتاجه أكثر الآن."];
  draw.forEach(({ card, reversed }, i) => {
    const a = CARDS_AR[card.id];
    parts.push(`${pos[i]}: ${cardNameAr(card.id)}${reversed ? "، مقلوبة" : ""}. ${reversed ? a.rev : a.up} ${a.lesson}`);
  });
  const majorsN = draw.filter((d) => d.card.arcana === "major").length;
  if (draw.length > 1 && majorsN >= Math.ceil(draw.length / 2)) parts.push("ظهرت أوراق كثيرة من الأركانا الكبرى: هذا فصل عميق من رحلة الروح، لا لحظة عابرة.");
  const els = {};
  draw.forEach((d) => { const e = d.card.hidden_wisdom.element; els[e] = (els[e] || 0) + 1; });
  const top = Object.entries(els).sort((x, y) => y[1] - x[1])[0];
  if (draw.length > 2 && top && top[1] >= 2) parts.push(`عنصر ${ELEMENTS_AR[top[0]] || top[0]} قويّ في هذه القراءة.`);
  parts.push(`احمل معك هذا السؤال: ${CARDS_AR[draw[draw.length - 1].card.id].question}`);
  return parts.join("\n\n");
}
export { TAROT_DISCLAIMER_AR };
