// The Sacred Day report (Samadhi, Dec 11 2026): the calculations of ./calc.js joined with the meanings of
// ./meanings.js, section by section, each with its source. Also the text the AI reads for the combined teaching,
// and a plain combined teaching for when the AI is resting.
import { sacredDay, readDate, SEALS } from "./calc.js";
import * as M from "./meanings.js";
import { SIGNS as SIGN_INFO, PLANETS } from "../astro/meanings.js";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const longDate = ({ y, m, d }) => `${d} ${MONTHS[m - 1]} ${y}`;
const kinLine = (k) => `Kin ${k.kin}, ${k.name}`;

export function buildReport(dateText, { thisYear } = {}) {
  const date = readDate(dateText);
  if (date.error) return { error: date.error };
  const r = sacredDay(date, { thisYear });
  const ds = r.dreamspell, seal = SEALS[ds.seal - 1], st = M.SEAL_TEXT[seal], tone = M.TONE_TEXT[ds.tone - 1];
  const sections = [];

  sections.push({ id: "dreamspell", title: "Mayan Dreamspell: your galactic signature", headline: kinLine(ds), source: M.SOURCES.dreamspell, pic: { ...M.signPicture(ds.seal - 1), name: `The ${ds.color} ${seal}` }, items: [
    { label: `The ${ds.color} ${seal}`, text: `${st.text} Key words: ${st.words}.` },
    { label: `Tone ${ds.tone}, ${tone.name}`, text: `${tone.text} Its question: "${tone.question}" Key words: ${tone.words}.` },
    { label: `The colour ${ds.color}`, text: M.COLOR_TEXT[ds.color] },
    { label: "Affirmation", text: M.kinAffirmation(seal, ds.tone), affirmation: true },
    ...["guide", "analog", "antipode", "occult"].map((k) => ({ label: { guide: "Guide", analog: "Supporter (analog)", antipode: "Challenger (antipode)", occult: "Hidden power (occult)" }[k], text: `${kinLine(ds.oracle[k])}. ${M.ORACLE_TEXT[k]}` })),
    { label: "Wavespell and castle", text: `Wavespell ${ds.wavespell.number} of 20, led by ${kinLine(ds.wavespell)}. ${M.WAVESPELL_TEXT} It sits in the ${ds.wavespell.castle}: ${M.CASTLE_TEXT[ds.wavespell.castle]}.` },
    ...(ds.leapDay ? [{ label: "29 February", text: "The Dreamspell counts 365 days a year, so 29 February is not given its own kin. It shares the kin of 28 February and is honoured as a day out of the count (called 0.0 Hunab Ku)." }] : []),
  ] });

  const my = r.maya;
  sections.push({ id: "maya", title: "The traditional Maya count", headline: `${my.number} ${my.kiche} (Yucatec: ${my.number} ${my.yucatec})`, source: M.SOURCES.maya, pic: { ...M.signPicture(my.sign), name: `${my.kiche} (${my.yucatec})` }, items: [
    { label: "The day sign", text: M.MAYA_SIGN_TEXT[my.sign] },
    { label: `The number ${my.number}`, text: M.MAYA_NUMBER_TEXT },
    { label: "The solar year (Haab')", text: `${my.haab}. The 365-day Haab' runs beside the 260-day count; together they make the 52-year Calendar Round.` },
    { label: "The Long Count", text: `${my.longCount}: the days counted from the Maya era of creation, 13 August 3114 BCE. The cycle 13.0.0.0.0 completed on 21 December 2012.` },
  ] });

  const n = r.numerology;
  sections.push({ id: "numerology", title: "Numerology", headline: `Life Path ${n.lifePath}`, source: M.SOURCES.numerology, items: [
    { label: `Life Path ${n.lifePath}`, text: `${M.NUMBER_TEXT[n.lifePath]} Worked out as: ${n.steps}.` },
    { label: `Birthday number ${n.birthday}`, text: `${M.NUMBER_TEXT[n.birthday]} (from the day of the month, ${n.dayCompound}${n.dayCompound > 9 ? ` → ${n.birthday}` : ""}). It shows a special gift you carry.` },
    { label: `Personal year ${n.personalYear} (${n.forYear})`, text: `For someone born on this date, ${n.forYear} is ${M.PERSONAL_YEAR_TEXT[n.personalYear]}.` },
  ] });

  const w = r.sun.west, wi = SIGN_INFO[w.sign];
  sections.push({ id: "western", title: "Western astrology: the Sun sign", headline: `${wi.glyph} ${w.sign}`, source: M.SOURCES.western, items: [
    { label: w.sign, text: `The Sun in ${w.sign} is traditionally ${wi.text}. Element: ${wi.element}; mode: ${wi.mode}; ruler: ${wi.ruler}.` },
    ...(w.changes ? [{ label: "A day of change", text: `The Sun moves from ${w.changes[0]} into ${w.changes[1]} on this day, so the sign depends on the hour and place of birth. The Birth Chart room can tell you exactly.` }] : []),
  ] });

  const v = r.sun.vedic, vi = SIGN_INFO[v.sign];
  sections.push({ id: "vedic", title: "Vedic astrology (Jyotish): the Sun sign", headline: `${v.rashi} (${v.sign})`, source: M.SOURCES.vedic, items: [
    { label: `Surya in ${v.rashi}`, text: `In Jyotish the Sun stands in ${v.rashi}, the sidereal ${v.sign}, ruled by ${M.VEDIC_LORDS[v.sign]}: ${vi.words}. ${PLANETS.Sun.vedic} The sidereal zodiac sits about 24° behind the tropical one, so the Vedic Sun sign is often one sign earlier than the Western.` },
    ...(v.changes ? [{ label: "A day of change", text: `In the sidereal zodiac the Sun moves from ${v.changes[0]} into ${v.changes[1]} on this day; the hour of birth decides which.` }] : []),
    { label: "In Jyotish", text: "Vedic astrologers usually read the Moon sign and its nakshatra (lunar mansion) before the Sun. They need the birth time and place: open the Birth Chart room for the full Vedic chart." },
  ] });

  const c = r.chinese;
  sections.push({ id: "chinese", title: "Chinese zodiac", headline: `${c.element} ${c.animal} (${c.polarity})`, source: M.SOURCES.chinese, items: [
    { label: `The ${c.animal}`, text: `The ${c.animal}: ${M.ANIMAL_TEXT[c.animal]}` },
    { label: `The element ${c.element}`, text: `${c.element} brings ${M.ELEMENT_CN_TEXT[c.element]}. This year is ${c.polarity.toLowerCase()}, in the sixty-year cycle of the Chinese calendar.` },
    ...(c.beforeNewYear ? [{ label: "Before the New Year", text: `This date falls before the Chinese New Year of ${c.year + 1}, so it still belongs to the year of the ${c.animal}.` }] : []),
  ] });

  sections.push({ id: "celtic", title: "The Celtic tree calendar", headline: r.tree, source: M.SOURCES.celtic, items: [{ label: r.tree, text: M.TREE_TEXT[r.tree] }] });

  const wd = r.weekday;
  sections.push({ id: "planetary", title: "The planetary day", headline: `${wd.day}, the day of ${wd.planet === "Sun" || wd.planet === "Moon" ? "the " : ""}${wd.planet}`, source: M.SOURCES.planetary, items: [{ label: wd.day, text: `${wd.day} is ${M.DAY_TEXT[wd.day]}` }] });

  sections.push({ id: "calendars", title: "The same day in calendars of the world", headline: `${r.calendars.length} calendars`, source: M.SOURCES.calendars, items: r.calendars.map((k) => ({ label: k.label, text: `${tidyCal(k)}: ${k.note}.` })) });

  sections.push({ id: "holy", title: "Holy days on this date", headline: r.holy.length ? `${r.holy.length} holy day${r.holy.length > 1 ? "s" : ""}` : "None of the listed holy days", source: M.SOURCES.holy,
    items: r.holy.length ? r.holy.map((h) => ({ label: h.name, text: `Kept in ${h.who}.` })) : [{ label: "A quiet day", text: "None of the holy days this room tracks falls on this date. Every day is holy to the one who lives it with love." }], link: { href: "/teachings/many-paths-to-the-sacred", text: "Many Paths to the Sacred" } });

  return { date, iso: r.iso, title: longDate(date), kin: ds.kin, kinName: ds.name, sections, line: M.SACRED_DAY_LINE };
}

// The Chinese lunisolar date reads oddly in English from the computer ("2026(bing-wu)"); write it plainly.
function tidyCal(k) {
  if (k.cal !== "chinese") return k.text;
  const m = /^(.*?) (\d+), (\d+)\(([a-z-]+)\)$/.exec(k.text);
  return m ? `${m[1]}, day ${m[2]}, in the ${m[4]} year` : k.text;
}

// What the AI reads: the calculated facts only, so it never invents a sign or a number.
export function reportForPrompt(rep) {
  return [`Date: ${rep.title}`, ...rep.sections.map((s) => `${s.title}: ${s.headline}\n${s.items.map((i) => `- ${i.label}: ${i.text}`).join("\n")}`)].join("\n\n");
}

// The library teaching, used when the AI is not available.
export function plainTeaching(rep) {
  const get = (id) => rep.sections.find((s) => s.id === id);
  const ds = get("dreamspell"), my = get("maya"), nu = get("numerology"), we = get("western"), cn = get("chinese"), tr = get("celtic");
  const aff = ds.items.find((i) => i.affirmation).text;
  return `${rep.title} carries many lights at once. In the Dreamspell it is ${ds.headline}, and in the traditional count of the Maya daykeepers it is ${my.headline}. Numerology gives it the ${nu.headline}, the Western Sun stands in ${we.headline.replace(/^\S+ /, "")}, the Chinese year is the ${cn.headline.replace(/ \(.*\)$/, "")}, and the Celtic trees give it the ${tr.headline}.\n\nRead together, they speak of one soul seen through many windows. Notice which words above touch your heart: that is where this day is speaking to you.\n\nCarry this with you: ${aff}`;
}
