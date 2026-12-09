// From birth details to a complete, structured chart report. Calculation stays in engine.js;
// every word here is built from the exact placements the engine returned.
import { computeChart, uncertainty, fmtOffset, signOf, SIGNS } from "./engine.js";
import { placeById, resolveBirthTime, placesSource } from "./places.js";
import { PLANETS, SIGNS as SIGN_INFO, HOUSES, ASPECT_MEANINGS, ANGLES, NAKSHATRA_INFO, DASHA_MEANINGS, ELEMENTS, MODES, CHART_LINE } from "./meanings.js";

const int = (v, lo, hi) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

// The sample chart is fictional and labelled as such: 21 June 1990, 08:15, Sydney.
export const SAMPLE = { name: "Sample chart (fictional)", year: 1990, month: 6, day: 22, timeMode: "exact", hour: 8, minute: 15, placeLabel: "Sydney, Australia", lat: -33.8688, lon: 151.2093, tz: "Australia/Sydney" };

export function readInput(f) {
  const get = (k) => (Array.isArray(f[k]) ? f[k][0] : f[k]);
  const year = int(get("year"), 1800, 2100), month = int(get("month"), 1, 12);
  const day = year && month ? int(get("day"), 1, daysIn(year, month)) : null;
  if (!year || !month || !day) return { error: "Please enter a full, real birth date (year, month and day)." };
  const timeMode = ["exact", "approx", "unknown"].includes(get("timeMode")) ? get("timeMode") : "exact";
  let hour = int(get("hour"), 0, 23), minute = int(get("minute"), 0, 59);
  if (timeMode !== "unknown" && (hour === null || minute === null)) return { error: "Please enter the birth time, or choose \"Unknown\"." };
  const range = int(get("range"), 0, 360) ?? (timeMode === "approx" ? 30 : 0);
  let place = null;
  if (get("sample") === "1") place = { label: SAMPLE.placeLabel, lat: SAMPLE.lat, lon: SAMPLE.lon, tz: SAMPLE.tz };
  else place = placeById(get("placeId"));
  if (!place) return { error: "Please choose your birthplace from the list of matching places." };
  const zodiac = get("zodiac") === "vedic" ? "sidereal" : "tropical";
  const houseSystem = zodiac === "sidereal" ? "whole-sign" : get("houses") === "whole-sign" ? "whole-sign" : "placidus";
  const occurrence = get("occurrence") === "2" ? 2 : 1;
  const name = String(get("name") || "").replace(/[<>]/g, "").trim().slice(0, 60);
  return { year, month, day, timeMode, hour: hour ?? 12, minute: minute ?? 0, range, place, zodiac, houseSystem, occurrence, name };
}

// Builds the chart and everything the page and the reader need.
export function buildChart(input) {
  const { year, month, day, timeMode, hour, minute, range, place, zodiac, houseSystem, occurrence } = input;
  const notes = [];
  const t = resolveBirthTime({ year, month, day, hour, minute }, place.tz, place.lon);
  if (t.error) return { error: t.error };
  if (t.invalid) return { error: t.notes[0], invalidTime: true };
  notes.push(...t.notes);
  const choice = t.options[Math.min(occurrence, t.options.length) - 1];
  const ambiguous = t.options.length === 2;
  const timeKnown = timeMode !== "unknown";
  const chart = computeChart({ utcMs: choice.ms, lat: place.lat, lon: place.lon, zodiac, houseSystem, timeKnown });
  let unc = null;
  if (timeMode === "unknown") {
    const start = resolveBirthTime({ year, month, day, hour: 0, minute: 0 }, place.tz, place.lon).options?.[0];
    const end = resolveBirthTime({ year, month, day, hour: 23, minute: 59 }, place.tz, place.lon).options?.slice(-1)[0];
    if (start && end) unc = uncertainty({ fromMs: start.ms, toMs: end.ms, lat: null, lon: place.lon, zodiac, houseSystem });
    notes.push("Without a birth time, the planets are shown for noon, and the rising sign, Midheaven and houses are left out, because they change every few minutes. Everything marked as certain holds for the whole day.");
  } else if (timeMode === "approx") {
    unc = uncertainty({ fromMs: choice.ms - range * 60000, toMs: choice.ms + range * 60000, lat: place.lat, lon: place.lon, zodiac, houseSystem });
    notes.push(`The birth time is approximate, so the chart was checked across ${range} minutes either side. Anything that could change in that window is marked as uncertain.`);
  }
  const meta = {
    name: input.name || "", place: place.label, lat: place.lat, lon: place.lon, tz: place.tz,
    local: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")} ${timeKnown ? `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}` : "(time unknown)"}`,
    offset: choice.label === "Local Mean Time" ? `Local Mean Time (${fmtOffset(Math.round(choice.offsetMinutes))})` : fmtOffset(choice.offsetMinutes),
    utc: chart.utc, timeMode, range: timeMode === "approx" ? range : 0, ambiguous, occurrence: ambiguous ? occurrence : 0,
    zodiac: zodiac === "sidereal" ? "Vedic (sidereal, Lahiri)" : "Western (tropical)", houseSystem: chart.houseSystem || "none (birth time unknown)",
    engine: chart.engine, places: placesSource(), orbs: chart.orbs, node: chart.node,
  };
  if (chart.houseNote) notes.push(chart.houseNote);
  return { meta, chart, uncertainty: unc, notes, report: buildReport(chart, unc, zodiac) };
}

const tradition = (z) => (z === "sidereal" ? "vedic" : "western");
// Plain-language report: every line points to an exact placement.
export function buildReport(chart, unc, zodiac) {
  const T = tradition(zodiac);
  const uncertainSign = (name) => unc && unc.signs[name] && unc.signs[name].length > 1 ? unc.signs[name] : null;
  const uncertainHouse = (name) => unc && unc.houses[name] && unc.houses[name].length > 1 ? unc.houses[name] : null;
  const planets = chart.planets.map((p) => {
    const P = PLANETS[p.name], S = SIGN_INFO[p.sign];
    const h = p.house ? HOUSES[p.house - 1] : null;
    const signs = uncertainSign(p.name);
    const aspects = chart.aspects.filter((a) => a.a === p.name || a.b === p.name).map((a) => `${a.aspect} ${a.a === p.name ? a.b : a.a} (orb ${a.orb.toFixed(1)}°)`);
    let line = `${p.name} in ${p.sign}${p.house ? ` in the ${ord(p.house)} house` : ""}: ${P.themes.split(", ").slice(0, 2).join(" and ")} expressed through ${S.words}${h ? `, in the area of ${h.themes.split(", ").slice(0, 2).join(" and ")}` : ""}.`;
    if (signs) line = `${p.name} was in ${signs.join(" or ")} on this day, depending on the birth time. ` + line.replace(/^[^:]+: /, `If ${p.sign}: `);
    return {
      name: p.name, glyph: P.glyph, sign: p.sign, signGlyph: S.glyph, rashi: p.rashi, degree: p.text, lon: p.lon, house: p.house || null, retrograde: p.retrograde,
      uncertainSigns: signs, uncertainHouses: uncertainHouse(p.name),
      meaning: T === "vedic" ? P.vedic : P.western, spirit: P.spirit, signText: `${p.sign} is ${S.text} (${S.element}, ${S.mode}, ruled by ${S.ruler}).`,
      houseText: h ? (T === "vedic" ? h.bhava : `The ${ord(p.house)} house: ${h.themes}.`) : null,
      reading: line, aspects,
      calc: `Ecliptic longitude ${p.lon.toFixed(2)}° = ${p.text}${p.retrograde ? " · apparent retrograde (moving backward as seen from Earth)" : ""} · daily motion ${p.speed.toFixed(3)}°`,
    };
  });
  const angles = chart.angles ? Object.entries({ Ascendant: chart.angles.Ascendant, Midheaven: chart.angles.Midheaven, Descendant: chart.angles.Descendant, IC: chart.angles.IC }).map(([k, v]) => ({
    name: k, sign: v.sign, rashi: v.rashi, degree: v.text, text: ANGLES[k], signText: SIGN_INFO[v.sign] ? `${v.sign} is ${SIGN_INFO[v.sign].text}.` : "",
    uncertain: k === "Ascendant" && unc && unc.rising.length > 1 ? unc.rising : null,
  })) : [];
  const houses = chart.houses ? chart.houses.map((h) => ({ ...h, themes: T === "vedic" ? HOUSES[h.house - 1].bhava : HOUSES[h.house - 1].themes, empty: !h.planets.length })) : [];
  const aspects = chart.aspects.map((a) => ({
    ...a, glyph: ASPECT_MEANINGS[a.aspect].glyph,
    text: `${a.a} ${a.aspect.toLowerCase()} ${a.b}: a ${a.aspect.toLowerCase()} ${ASPECT_MEANINGS[a.aspect].text}. Here it links ${themeOf(a.a)} with ${themeOf(a.b)}.`,
    holds: unc ? (unc.aspects.find((x) => x.a === a.a && x.b === a.b && x.aspect === a.aspect)?.holds || "some") : "all",
  }));
  // Balance of elements and modes among the ten planets.
  const tally = (key) => { const t = {}; for (const p of chart.planets.filter((x) => !x.name.includes("Node"))) { const v = SIGN_INFO[p.sign][key]; t[v] = (t[v] || 0) + 1; } return Object.entries(t).sort((a, b) => b[1] - a[1]); };
  const elements = tally("element"), modes = tally("mode");
  const big3 = ["Sun", "Moon"].map((n) => planets.find((p) => p.name === n));
  const report = {
    tradition: T, line: CHART_LINE, planets, angles, houses, aspects,
    balance: { elements, modes, text: `The strongest element is ${elements[0][0]} (${elements[0][1]} planets): ${ELEMENTS[elements[0][0]]}. The strongest mode is ${modes[0][0]}: ${MODES[modes[0][0]]}.` },
    bigThree: { sun: big3[0], moon: big3[1], rising: angles.find((a) => a.name === "Ascendant") || null },
    themes: themes(chart, planets),
  };
  if (T === "vedic") {
    report.nakshatras = chart.nakshatras.map((n) => { const [ruler, deity, symbol, quality] = NAKSHATRA_INFO[n.nakshatra]; return { planet: n.planet, nakshatra: n.nakshatra, pada: n.pada, ruler, deity, symbol, quality }; });
    const now = Date.now();
    report.dashas = chart.dashas.map((d) => ({ lord: d.lord, years: d.years, start: d.start.slice(0, 10), end: d.end.slice(0, 10), current: Date.parse(d.start) <= now && now < Date.parse(d.end), meaning: DASHA_MEANINGS[d.lord], subs: d.subs.map((s) => ({ lord: s.lord, start: s.start.slice(0, 10), end: s.end.slice(0, 10), current: Date.parse(s.start) <= now && now < Date.parse(s.end) })) }));
    if (chart.lagnaNakshatra) report.lagnaNakshatra = chart.lagnaNakshatra.name;
  }
  return report;
}
const themeOf = (name) => (PLANETS[name] ? PLANETS[name].themes.split(", ").slice(0, 2).join(" and ") : name === "Ascendant" ? "your approach to life" : name === "Midheaven" ? "your life direction" : name.toLowerCase());
const ord = (n) => n + (["th", "st", "nd", "rd"][((n % 100) - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th");

// Two or three recurring themes grounded in real placements.
function themes(chart, planets) {
  const out = [];
  const bySign = {};
  for (const p of chart.planets.filter((x) => !x.name.includes("Node"))) (bySign[p.sign] ||= []).push(p.name);
  const stellium = Object.entries(bySign).find(([, v]) => v.length >= 3);
  if (stellium) out.push({ title: `A gathering in ${stellium[0]}`, text: `${stellium[1].join(", ")} are all in ${stellium[0]}. One possible reading is that ${SIGN_INFO[stellium[0]].words} sit at the heart of this life.`, refs: stellium[1] });
  if (chart.houses) {
    const full = chart.houses.filter((h) => h.planets.filter((n) => !n.includes("Node")).length >= 3)[0];
    if (full) out.push({ title: `Focus on the ${ord(full.house)} house`, text: `${full.planets.join(", ")} are in the ${ord(full.house)} house, traditionally the area of ${HOUSES[full.house - 1].themes}. Much of life's energy may gather here.`, refs: full.planets });
  }
  const tight = chart.aspects.filter((a) => !a.a.includes("Node") && !a.b.includes("Node"))[0];
  if (tight) out.push({ title: `The closest link: ${tight.a} and ${tight.b}`, text: `The tightest aspect is ${tight.a} ${tight.aspect.toLowerCase()} ${tight.b} (orb ${tight.orb.toFixed(1)}°). It ${ASPECT_MEANINGS[tight.aspect].text}, joining ${themeOf(tight.a)} with ${themeOf(tight.b)}.`, refs: [tight.a, tight.b] });
  const sun = planets.find((p) => p.name === "Sun"), moon = planets.find((p) => p.name === "Moon");
  if (out.length < 3 && sun && moon && !moon.uncertainSigns && SIGN_INFO[sun.sign].element !== SIGN_INFO[moon.sign].element) out.push({ title: "Head and heart", text: `The Sun in ${sun.sign} (${SIGN_INFO[sun.sign].element}) and the Moon in ${moon.sign} (${SIGN_INFO[moon.sign].element}) speak different languages: one possible reading is that what you aim for and what you need to feel safe ask to be honoured in different ways.`, refs: ["Sun", "Moon"] });
  return out.slice(0, 3);
}

// Everything the AI reader may use, as plain text: only the computed facts and the library's meanings.
export function chartForPrompt(built) {
  const { meta, chart, report, uncertainty: unc } = built;
  const L = [];
  L.push(`Tradition: ${meta.zodiac}. House system: ${meta.houseSystem}. Birth time: ${meta.timeMode}${meta.range ? ` (±${meta.range} min)` : ""}. Node: mean. Orbs: ${meta.orbs}.`);
  if (chart.ayanamsa) L.push(`Ayanamsa: ${chart.ayanamsa.name} ${chart.ayanamsa.value.toFixed(4)}°.`);
  L.push("\nPlacements:");
  for (const p of report.planets) L.push(`- ${p.name}: ${p.degree}${p.house ? `, house ${p.house}` : ""}${p.retrograde ? ", retrograde" : ""}${p.uncertainSigns ? ` (sign uncertain: ${p.uncertainSigns.join(" or ")})` : ""}${p.uncertainHouses ? ` (house uncertain: ${p.uncertainHouses.join(" or ")})` : ""}. Meaning: ${p.meaning} Sign: ${p.signText}${p.houseText ? ` House: ${p.houseText}` : ""}`);
  for (const a of report.angles) L.push(`- ${a.name}: ${a.degree}${a.uncertain ? ` (uncertain: could be ${a.uncertain.join(" or ")})` : ""}. ${a.text}`);
  if (report.houses.length) L.push("\nHouses: " + report.houses.map((h) => `${h.house} ${h.sign}${h.planets.length ? ` [${h.planets.join(", ")}]` : " [empty]"}`).join("; "));
  L.push("\nAspects (tightest first): " + (report.aspects.slice(0, 25).map((a) => `${a.a} ${a.aspect} ${a.b} orb ${a.orb.toFixed(1)}°${a.holds === "some" ? " (may not hold for every possible birth time)" : ""}`).join("; ") || "none"));
  L.push(`\nBalance: ${report.balance.text}`);
  if (report.themes.length) L.push("Themes found: " + report.themes.map((t) => `${t.title}: ${t.text}`).join(" | "));
  if (report.nakshatras) L.push("\nNakshatras: " + report.nakshatras.map((n) => `${n.planet} in ${n.nakshatra} pada ${n.pada} (ruler ${n.ruler}; deity ${n.deity}; ${n.quality})`).join("; "));
  if (report.lagnaNakshatra) L.push(`Lagna nakshatra: ${report.lagnaNakshatra}.`);
  if (report.dashas) { const cur = report.dashas.find((d) => d.current); if (cur) { const sub = cur.subs.find((s) => s.current); L.push(`Current Vimshottari dasha: ${cur.lord} (${cur.start} to ${cur.end}), ${cur.meaning}${sub ? `; sub-period ${sub.lord} (${sub.start} to ${sub.end})` : ""}.`); } }
  if (unc && !chart.timeKnown) L.push("Birth time unknown: no rising sign, Midheaven or houses. Do not invent them.");
  return L.join("\n");
}

// A full reading written from the library alone, for when the AI is not available.
export function plainChartReading(built) {
  const { report, meta } = built;
  const P = [];
  const sun = report.bigThree.sun, moon = report.bigThree.moon, rising = report.bigThree.rising;
  P.push(`${meta.name ? meta.name + ", your" : "Your"} chart is read in the ${report.tradition === "vedic" ? "Vedic (Jyotish)" : "Western"} tradition.`);
  P.push(`Your Sun is in ${sun.sign}${sun.house ? `, in the ${ord(sun.house)} house` : ""}. ${sun.meaning} ${sun.signText}`);
  P.push(`Your Moon is in ${moon.uncertainSigns ? moon.uncertainSigns.join(" or ") : moon.sign}${moon.house ? `, in the ${ord(moon.house)} house` : ""}. ${moon.meaning}`);
  if (rising) P.push(`Your Rising sign is ${rising.uncertain ? rising.uncertain.join(" or ") : rising.sign}. ${rising.text} ${rising.signText}`);
  for (const t of report.themes) P.push(`${t.title}. ${t.text}`);
  P.push(report.balance.text);
  if (report.dashas) { const cur = report.dashas.find((d) => d.current); if (cur) P.push(`You are now in the ${cur.lord} dasha (${cur.start} to ${cur.end}): ${cur.meaning}.`); }
  P.push("A question to carry with you: where in your life do you already feel these themes, and what would it mean to live them with more love?");
  return P.join("\n\n");
}
export { SIGNS, signOf };
