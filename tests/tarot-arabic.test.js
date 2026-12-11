// Samadhi (Dec 10, 2026): deeper tarot, court zodiac, new spreads, teachings and the Arabic rooms.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DECK, SPREADS, cardsForPrompt, plainReadingAr, plainReading, clientDeck } from "../lib/tarot.js";
import { CARDS_AR } from "../lib/i18n/ar-cards.js";
import { tarotRoomMain } from "../lib/tarot-page.js";
import { chartRoomMain } from "../lib/astro/chart-page.js";
import { buildChart, readInput } from "../lib/astro/report.js";
import { arabicBuilt, plainChartReadingAr } from "../lib/astro/report-ar.js";

const hebrew = /[֐-׿]/;

test("every minor card carries Waite's words and the deeper meanings", () => {
  const minors = DECK.filter((c) => c.arcana === "minor");
  assert.equal(minors.length, 56);
  for (const c of minors) { assert.match(c.waite, /^In Waite's own book \(1910\): .{20,}/, c.id); assert.ok(c.symbols.length >= 3, c.id); }
});

test("court cards follow the Golden Dawn zodiac and the Pages have none", () => {
  const king = DECK.find((c) => c.id === "wands-14"), page = DECK.find((c) => c.id === "cups-11"), queen = DECK.find((c) => c.id === "swords-13");
  assert.match(king.hidden_wisdom.astrology, /21° Cancer to 20° Leo/);
  assert.match(queen.hidden_wisdom.astrology, /21° Virgo to 20° Libra/);
  assert.doesNotMatch(page.hidden_wisdom.astrology, /zodiac/);
});

test("the new spreads and Samadhi's own teachings reach the reader", () => {
  assert.equal(SPREADS.love.positions.length, 5);
  assert.equal(SPREADS.seasons.positions.length, 5);
  const draw = [{ card: DECK[0], reversed: false }];
  assert.match(cardsForPrompt(SPREADS.one, draw, { "major-00": "Trust the first step." }), /Samadhi's own teaching for this card: Trust the first step\./);
  assert.doesNotMatch(cardsForPrompt(SPREADS.one, draw, {}), /Samadhi's own teaching/);
});

test("all 78 cards have Arabic meanings and no Hebrew", () => {
  for (const c of DECK) {
    const a = CARDS_AR[c.id]; assert.ok(a, c.id);
    const e = clientDeck().find((x) => x.id === c.id); assert.equal(a.kUp.length, e.kUp.length, c.id); assert.equal(a.kRev.length, e.kRev.length, c.id);
    for (const k of ["up", "rev", "lesson", "question"]) { assert.ok(a[k].length > 8, c.id + k); assert.doesNotMatch(a[k], hebrew); }
  }
});

test("the Arabic tarot room is right to left, with Arabic cards and the library reading in Arabic", () => {
  const html = tarotRoomMain("v", "ar");
  assert.match(html, /<section class="tarot-room" lang="ar" dir="rtl">/);
  assert.match(html, /الأحمق/);
  assert.doesNotMatch(html, hebrew);
  const draw = SPREADS.three.positions.map((_, i) => ({ card: DECK[i * 20], reversed: i === 1 }));
  const r = plainReadingAr("هل أنا على الطريق؟", SPREADS.three, draw);
  assert.match(r, /سألت/); assert.doesNotMatch(r, /[A-Za-z]{4,}/);
  assert.match(plainReading("", SPREADS.three, draw), /\w/);
  assert.match(tarotRoomMain("v"), /href="\/ar\/tarot"/);
});

test("the Arabic birth chart room and report speak Arabic over the same calculation", () => {
  const html = chartRoomMain("v", "ar");
  assert.match(html, /<section class="bc-room" lang="ar" dir="rtl">/);
  assert.match(html, /id="bc-ui"/);
  for (const zodiac of ["western", "vedic"]) {
    const built = buildChart(readInput({ sample: "1", year: "1990", month: "6", day: "22", hour: "8", minute: "15", timeMode: "exact", zodiac }));
    const a = arabicBuilt(built);
    assert.equal(a.report.planets[0].lon, built.report.planets[0].lon);
    assert.match(a.report.planets[0].reading, /الشمس/);
    const plain = plainChartReadingAr(a);
    assert.doesNotMatch(plain, hebrew);
    assert.doesNotMatch(plain.replace(/Astronomy Engine|VSOP87|NOVAS/g, ""), /\b(the|in|house|Sun|Moon)\b/);
  }
});

test("the Arabic pages have an Arabic frame and language tags; the English pages are unchanged", async () => {
  const { pages, setRequest } = await import("../lib/pages.js");
  const render = (p) => { setRequest("https://samadhi-love.com", p); const r = pages.route(p, new URLSearchParams()); return typeof r === "string" ? r : r?.html ?? r?.body ?? String(r); };
  const ar = render("/ar/tarot"), en = render("/tarot");
  assert.match(ar, /<html lang="ar" dir="rtl">/);
  assert.match(ar, /hreflang="ar" href="[^"]*\/ar\/tarot"/);
  assert.match(ar, /غرف القراءة/);
  assert.match(ar, /هذا مكان مقدّس/);
  assert.match(en, /<html lang="en">/);
  assert.match(en, /hreflang="ar"/);
  assert.match(en, />Library of Light</);
});
