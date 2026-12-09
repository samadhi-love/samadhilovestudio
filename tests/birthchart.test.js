// The Birth Chart room and the smarter tarot (Samadhi, Dec 9 2026).
// Reference values: Astrodienst's online Swiss Ephemeris (swetest), fetched Dec 9 2026.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

process.env.STORE_DIR = await mkdtemp(path.join(os.tmpdir(), "samadhi-chart-tests-"));
after(() => rm(process.env.STORE_DIR, { recursive: true, force: true }));
const E = await import("../lib/astro/engine.js");
const { searchPlaces, resolveBirthTime } = await import("../lib/astro/places.js");
const { readInput, buildChart, chartForPrompt, plainChartReading } = await import("../lib/astro/report.js");

const arcmin = (a, b) => Math.abs(((a - b + 540) % 360) - 180) * 60;
const SWISS = [
  { utc: "1879-03-14T10:30:00Z", lat: 48.4, lon: 9.98333, bodies: { Sun: 353.4939152, Moon: 254.3325594, Mercury: 3.1167748, Venus: 16.9679016, Mars: 296.9041025, Jupiter: 327.4809425, Saturn: 4.1881122, Uranus: 151.2891491, Neptune: 37.8715646, Pluto: 54.7253954, "North Node": 301.4810990 },
    houses: [97.4305564, 114.5333568, 133.3247525, 157.4570892, 191.8825876, 237.1476428, 277.4305564, 294.5333568, 313.3247525, 337.4570892, 11.8825876, 57.1476428] },
  { utc: "1990-06-21T22:15:00Z", lat: -33.8688, lon: 151.2093, bodies: { Sun: 90.2666569, Moon: 78.1939102, Mercury: 77.6285791, Venus: 56.3540771, Mars: 15.6370644, Jupiter: 107.2927916, Saturn: 293.6355378, Uranus: 277.9109590, Neptune: 283.5526320, Pluto: 225.2802129, "North Node": 309.3576138 },
    houses: [107.3593350, 146.8518123, 185.7968552, 217.1513843, 242.0350359, 264.1229085, 287.3593350, 326.8518123, 5.7968552, 37.1513843, 62.0350359, 84.1229085] },
];

test("planets, angles and Placidus houses match the Swiss Ephemeris", () => {
  for (const ref of SWISS) {
    const d = new Date(ref.utc), p = E.positions(d), a = E.angles(d, ref.lat, ref.lon);
    for (const [k, v] of Object.entries(ref.bodies)) assert.ok(arcmin(p[k].lon, v) < (k === "North Node" ? 0.5 : 0.2), `${k} ${ref.utc}`);
    const cusps = E.placidus(a.ramc, a.eps, ref.lat, a.asc, a.mc);
    ref.houses.forEach((h, i) => assert.ok(arcmin(cusps[i], h) < 0.05, `house ${i + 1} ${ref.utc}`));
  }
});

test("the Lahiri ayanamsa matches the Swiss Ephemeris within a second of arc", () => {
  for (const [d, ref] of [["1950-01-01T00:00:00Z", 23 + 9 / 60 + 28.1073 / 3600], ["2000-01-01T12:00:00Z", 23 + 51 / 60 + 11.6009 / 3600], ["2026-12-09T12:00:00Z", 24 + 14 / 60 + 9.5049 / 3600]]) {
    assert.ok(Math.abs(E.lahiri(new Date(d)) - ref) * 3600 < 1, d);
  }
});

test("time zones: clocks going back give two times, clocks going forward give none, old dates use local mean time", () => {
  assert.equal(E.localToUtc({ year: 2026, month: 11, day: 1, hour: 1, minute: 30 }, "America/New_York").length, 2);
  assert.equal(E.localToUtc({ year: 2026, month: 3, day: 8, hour: 2, minute: 30 }, "America/New_York").length, 0);
  const war = E.localToUtc({ year: 1945, month: 8, day: 1, hour: 12, minute: 0 }, "America/New_York");
  assert.equal(war[0].offsetMinutes, -240, "war time in 1945");
  const old = resolveBirthTime({ year: 1879, month: 3, day: 14, hour: 11, minute: 30 }, "Europe/Berlin", 9.98333);
  assert.ok(old.lmt && Math.abs(old.options[0].offsetMinutes - 39.93) < 0.01);
});

test("birthplaces are found on this server, with their time zones", () => {
  const mb = searchPlaces("Myrtle Beach")[0];
  assert.equal(mb.label, "Myrtle Beach, SC, United States");
  assert.equal(mb.tz, "America/New_York");
  assert.equal(searchPlaces("Beirut")[0].tz, "Asia/Beirut");
  assert.ok(searchPlaces("Conway").length > 3, "duplicate city names are listed to choose from");
});

const place = (q) => String(searchPlaces(q)[0].id);
test("a known-time Western chart: every planet, four angles, twelve houses, aspects with orbs", () => {
  const b = buildChart(readInput({ placeId: place("Myrtle Beach"), year: "1985", month: "5", day: "30", hour: "14", minute: "20", timeMode: "exact", zodiac: "western", houses: "placidus" }));
  assert.equal(b.report.planets.length, 12);
  assert.equal(b.report.houses.length, 12);
  assert.equal(b.report.angles.length, 4);
  assert.equal(b.meta.offset, "UTC−04:00");
  assert.equal(b.meta.houseSystem, "Placidus");
  assert.ok(b.report.aspects.every((a) => a.orb <= a.maxOrb));
  assert.match(chartForPrompt(b), /Placements:/);
});

test("far north: Placidus falls back to Whole Sign, with the reason shown", () => {
  const b = buildChart(readInput({ placeId: place("Tromsø"), year: "1990", month: "1", day: "5", hour: "10", minute: "0", timeMode: "exact", zodiac: "western", houses: "placidus" }));
  assert.equal(b.meta.houseSystem, "Whole Sign");
  assert.ok(b.notes.some((n) => /polar|poles/.test(n)));
});

test("unknown birth time: no rising sign or houses, and a Moon that changes sign shows both", () => {
  const b = buildChart(readInput({ placeId: place("Myrtle Beach"), year: "1975", month: "6", day: "10", timeMode: "unknown", zodiac: "vedic" }));
  assert.equal(b.report.angles.length, 0);
  assert.equal(b.report.houses.length, 0);
  const moon = b.report.planets.find((p) => p.name === "Moon");
  assert.deepEqual(moon.uncertainSigns, ["Taurus", "Gemini"]);
  assert.match(chartForPrompt(b), /Do not invent them/);
  assert.match(plainChartReading(b), /Taurus or Gemini/);
  assert.doesNotMatch(plainChartReading(b), /Head and heart/, "no Sun-Moon theme when the Moon sign is uncertain");
});

test("Vedic charts: Lahiri, whole-sign houses, nakshatras and the dasha periods", () => {
  const b = buildChart(readInput({ sample: "1", year: "1990", month: "6", day: "22", hour: "8", minute: "15", timeMode: "exact", zodiac: "vedic" }));
  assert.equal(b.meta.houseSystem, "Whole Sign");
  assert.equal(b.report.nakshatras.length, 9);
  assert.ok(b.report.nakshatras.every((n) => n.nakshatra && n.deity));
  assert.equal(b.report.dashas.reduce((s, d) => s + d.years, 0) >= 120, true);
  assert.equal(b.report.dashas.filter((d) => d.current).length, 1);
});

test("an impossible clock time is explained, not calculated", () => {
  const b = buildChart(readInput({ placeId: place("Myrtle Beach"), year: "2026", month: "3", day: "8", hour: "2", minute: "30", timeMode: "exact" }));
  assert.ok(b.error && /moved forward/.test(b.error));
});

// ---------- the AI readers, with a stand-in for the AI ----------
const { handleChartRead, handleChartAsk, resetChartLimits } = await import("../lib/ai/chart-reader.js");
const { handleTarotAsk, resetTarotLimits } = await import("../lib/ai/tarot-reader.js");
const { readInsight } = await import("../lib/ai/reading-insight.js");
function post(body) {
  const raw = Buffer.from(new URLSearchParams(body).toString());
  const { PassThrough } = require("node:stream");
  const req = new PassThrough();
  req.headers = { host: "site.test", origin: "https://site.test", "content-type": "application/x-www-form-urlencoded", "content-length": String(raw.length), "x-forwarded-for": "1.2.3.4" };
  req.end(raw);
  return req;
}
function collector() {
  let resolve; const done = new Promise((r) => { resolve = r; });
  const res = { chunks: [], status: 200, writableEnded: false, writeHead(s) { this.status = s; }, write(c) { this.chunks.push(String(c)); }, end(c) { if (c) this.chunks.push(String(c)); this.writableEnded = true; resolve(this); } };
  const send = (r, status, body) => { r.status = status; r.end(body); };
  return { res, send, done };
}
test("the chart reading uses the deep model and only the calculated placements", async () => {
  process.env.ANTHROPIC_API_KEY = "test-key";
  resetChartLimits();
  let seen = null;
  const stream = async ({ model, system, messages, onText }) => { seen = { model, system, user: messages[0].content }; onText("A reading."); return { usage: { input: 10, output: 5 } }; };
  const { res, send, done } = collector();
  await handleChartRead(post({ sample: "1", year: "1990", month: "6", day: "22", hour: "8", minute: "15", timeMode: "exact", zodiac: "western" }), res, send, { stream });
  await done;
  assert.match(seen.model, /sonnet/);
  assert.match(seen.system, /Use ONLY the placements/);
  assert.match(seen.user, /Sun: 0°15′ Cancer, house 12/);
  assert.ok(res.chunks.join("").includes("A reading."));
});
test("Ask your chart: three questions, then a kind stop; the topic is counted, never the words", async () => {
  resetChartLimits();
  const stream = async ({ onText }) => { onText("An answer."); return { usage: { input: 10, output: 5 } }; };
  const base = { sample: "1", year: "1990", month: "6", day: "22", hour: "8", minute: "15", timeMode: "exact", question: "What about my love life?" };
  const one = collector();
  await handleChartAsk(post({ ...base, history: "[]" }), one.res, one.send, { stream }); await one.done;
  assert.ok(one.res.chunks.join("").includes("An answer."));
  const four = collector();
  await handleChartAsk(post({ ...base, history: JSON.stringify([{ q: "a", a: "b" }, { q: "a", a: "b" }, { q: "a", a: "b" }]) }), four.res, four.send, { stream }); await four.done;
  assert.equal(four.res.status, 429);
  await new Promise((r) => setTimeout(r, 50));
  const counts = await readInsight(await (await import("../lib/store.js")).getStore());
  assert.ok(counts.chart.topics.love >= 1);
  assert.ok(!JSON.stringify(counts).includes("love life"), "the question itself is never kept");
});
test("Ask the cards more: the tarot answers follow-up questions about the same cards with the deep model", async () => {
  resetTarotLimits();
  let model = null;
  const stream = async (o) => { model = o.model; o.onText("The cards say."); return { usage: { input: 10, output: 5 } }; };
  const { res, send, done } = collector();
  await handleTarotAsk(post({ question: "What about work?", first: "my path", spread: "one", cards: JSON.stringify([{ id: "major-00", reversed: false }]), history: "[]" }), res, send, { stream });
  await done;
  assert.match(model || "", /sonnet/);
  assert.ok(res.chunks.join("").includes("The cards say."));
});
