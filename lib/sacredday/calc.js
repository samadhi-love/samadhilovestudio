// The Sacred Day (Samadhi, Dec 11 2026): every calculation for one calendar date, in plain code.
// Nothing here is copied from another site: these are counting methods, written out and checked against
// published reference dates (see tests/sacredday.test.js). The meanings live in ./meanings.js.
// Samadhi's wish: the Hebrew calendar is not shown.
import { positions, lahiri, norm } from "../astro/engine.js";

export const SEALS = ["Dragon", "Wind", "Night", "Seed", "Serpent", "Worldbridger", "Hand", "Star", "Moon", "Dog", "Monkey", "Human", "Skywalker", "Wizard", "Eagle", "Warrior", "Earth", "Mirror", "Storm", "Sun"];
export const COLORS = ["Red", "White", "Blue", "Yellow"];
export const TONES = ["Magnetic", "Lunar", "Electric", "Self-Existing", "Overtone", "Rhythmic", "Resonant", "Galactic", "Solar", "Planetary", "Spectral", "Crystal", "Cosmic"];
export const CASTLES = ["Red Eastern Castle of Turning", "White Northern Castle of Crossing", "Blue Western Castle of Burning", "Yellow Southern Castle of Giving", "Green Central Castle of Enchantment"];

export const MAYA_KICHE = ["Imox", "Iq'", "Aq'ab'al", "K'at", "Kan", "Kame", "Kej", "Q'anil", "Toj", "Tz'i'", "B'atz'", "E", "Aj", "I'x", "Tz'ikin", "Ajmaq", "No'j", "Tijax", "Kawoq", "Ajpu"];
export const MAYA_YUCATEC = ["Imix", "Ik'", "Ak'b'al", "K'an", "Chikchan", "Kimi", "Manik'", "Lamat", "Muluk", "Ok", "Chuwen", "Eb'", "B'en", "Ix", "Men", "Kib'", "Kab'an", "Etz'nab'", "Kawak", "Ajaw"];
export const HAAB = ["Pop", "Wo'", "Sip", "Sotz'", "Sek", "Xul", "Yaxk'in", "Mol", "Ch'en", "Yax", "Sak'", "Keh", "Mak", "K'ank'in", "Muwan", "Pax", "K'ayab'", "Kumk'u", "Wayeb'"];

export const ZODIAC = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
export const RASHI = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena"];
export const ANIMALS = ["Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake", "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"];
export const ELEMENTS_CN = ["Wood", "Wood", "Fire", "Fire", "Earth", "Earth", "Metal", "Metal", "Water", "Water"];
export const WEEKDAYS = [["Sunday", "Sun"], ["Monday", "Moon"], ["Tuesday", "Mars"], ["Wednesday", "Mercury"], ["Thursday", "Jupiter"], ["Friday", "Venus"], ["Saturday", "Saturn"]];

// Celtic tree calendar (the modern 13-month calendar popularised from Robert Graves, The White Goddess, 1948).
export const TREES = [
  ["Birch", 12, 24, 1, 20], ["Rowan", 1, 21, 2, 17], ["Ash", 2, 18, 3, 17], ["Alder", 3, 18, 4, 14], ["Willow", 4, 15, 5, 12],
  ["Hawthorn", 5, 13, 6, 9], ["Oak", 6, 10, 7, 7], ["Holly", 7, 8, 8, 4], ["Hazel", 8, 5, 9, 1], ["Vine", 9, 2, 9, 29],
  ["Ivy", 9, 30, 10, 27], ["Reed", 10, 28, 11, 24], ["Elder", 11, 25, 12, 22],
];

const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const utc = (y, m, d) => Date.UTC(y, m - 1, d);
const mod = (a, n) => ((a % n) + n) % n;

// ---------- read the date ----------
export function readDate(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text || "").trim());
  if (!m) return { error: "Please choose a date." };
  const y = +m[1], mo = +m[2], d = +m[3];
  if (y < 1800 || y > 2199) return { error: "Please choose a date between the years 1800 and 2199." };
  const t = new Date(utc(y, mo, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return { error: "That date does not exist. Please check the day and month." };
  return { y, m: mo, d };
}

// ---------- Dreamspell (José Argüelles, 1987–1990) ----------
// 365-day years: 29 February is not counted and shares the kin of 28 February.
// Anchor: 21 December 2012 = Kin 207 Blue Crystal Hand.
export function dreamspellKin({ y, m, d }) {
  if (m === 2 && d === 29) d = 28;
  const ref = utc(2012, 12, 21), t = utc(y, m, d);
  let diff = Math.round((t - ref) / 864e5);
  const a = Math.min(t, ref), b = Math.max(t, ref);
  let leaps = 0;
  for (let yy = new Date(a).getUTCFullYear(); yy <= new Date(b).getUTCFullYear(); yy++) {
    if (isLeap(yy)) { const f = utc(yy, 2, 29); if (f > a && f <= b) leaps++; }
  }
  diff += diff >= 0 ? -leaps : leaps;
  return mod(206 + diff, 260) + 1;
}
const kinOf = (seal, tone) => { for (let k = 1; k <= 260; k++) if (mod(k - 1, 20) + 1 === seal && mod(k - 1, 13) + 1 === tone) return k; return 0; };
export function kinParts(kin) {
  const seal = mod(kin - 1, 20) + 1, tone = mod(kin - 1, 13) + 1, color = COLORS[mod(seal - 1, 4)];
  return { kin, seal, tone, color, name: `${color} ${TONES[tone - 1]} ${SEALS[seal - 1]}` };
}
// The fifth-force oracle as the Dreamspell defines it, worked out by rule.
export function oracle(kin) {
  const { seal, tone } = kinParts(kin);
  const wrap = (s) => mod(s - 1, 20) + 1;
  const guideStep = [0, 12, 4, 16, 8][mod(tone - 1, 5)];
  const parts = {
    guide: kinOf(wrap(seal + guideStep), tone),
    analog: kinOf(wrap(19 - seal), tone),
    antipode: kinOf(wrap(seal + 10), tone),
    occult: kinOf(wrap(21 - seal), 14 - tone),
  };
  const out = {};
  for (const [k, v] of Object.entries(parts)) out[k] = kinParts(v);
  return out;
}
export function wavespell(kin) {
  const start = kin - (kinParts(kin).tone - 1);
  return { start, number: Math.floor((start - 1) / 13) + 1, ...kinParts(start), castle: CASTLES[Math.floor((kin - 1) / 52)], castleNumber: Math.floor((kin - 1) / 52) + 1 };
}

// ---------- the traditional Maya count (GMT correlation 584283, kept unbroken by K'iche' daykeepers) ----------
const jdn = (y, m, d) => Math.floor(utc(y, m, d) / 864e5) + 2440588;
export function mayaCount({ y, m, d }) {
  const n = jdn(y, m, d) - 584283;
  const number = mod(n + 3, 13) + 1, sign = mod(n + 19, 20);
  const h = mod(n + 348, 365);
  let r = n; const lc = [144000, 7200, 360, 20, 1].map((u) => { const q = Math.floor(r / u); r -= q * u; return q; });
  return { number, sign, kiche: MAYA_KICHE[sign], yucatec: MAYA_YUCATEC[sign], haab: `${h % 20} ${HAAB[Math.floor(h / 20)]}`, longCount: lc.join(".") };
}

// ---------- numerology (Pythagorean reduction, keeping the master numbers 11, 22 and 33) ----------
const digits = (n) => String(n).split("").reduce((s, c) => s + +c, 0);
export function reduce(n, keepMaster = true) {
  while (n > 9 && !(keepMaster && (n === 11 || n === 22 || n === 33))) n = digits(n);
  return n;
}
export function numerology({ y, m, d }, thisYear = new Date().getUTCFullYear()) {
  const parts = [reduce(m), reduce(d), reduce(digits(y))];
  const lifePath = reduce(parts.reduce((a, b) => a + b, 0));
  return {
    lifePath, steps: `${m} → ${parts[0]}, ${d} → ${parts[1]}, ${y} → ${parts[2]}; ${parts[0]} + ${parts[1]} + ${parts[2]} = ${parts[0] + parts[1] + parts[2]}${parts[0] + parts[1] + parts[2] !== lifePath ? ` → ${lifePath}` : ""}`,
    birthday: reduce(d), dayCompound: d,
    personalYear: reduce(reduce(m) + reduce(d) + reduce(digits(thisYear)), false), forYear: thisYear,
  };
}

// ---------- the Sun: Western (tropical) and Vedic (sidereal, Lahiri) ----------
// The date alone has no hour, so the Sun is checked at the start and end of the day (UTC−12 to UTC+14).
export function sunSigns({ y, m, d }) {
  const at = (ms) => { const date = new Date(ms); const trop = positions(date).Sun.lon; return { trop, sid: norm(trop - lahiri(date)) }; };
  const a = at(utc(y, m, d) - 14 * 3600e3), b = at(utc(y, m, d) + 36 * 3600e3), mid = at(utc(y, m, d) + 12 * 3600e3);
  const sign = (lon) => Math.floor(lon / 30);
  const west = { sign: ZODIAC[sign(mid.trop)], index: sign(mid.trop), changes: sign(a.trop) !== sign(b.trop) ? [ZODIAC[sign(a.trop)], ZODIAC[sign(b.trop)]] : null };
  const vedic = { sign: ZODIAC[sign(mid.sid)], rashi: RASHI[sign(mid.sid)], index: sign(mid.sid), changes: sign(a.sid) !== sign(b.sid) ? [`${RASHI[sign(a.sid)]} (${ZODIAC[sign(a.sid)]})`, `${RASHI[sign(b.sid)]} (${ZODIAC[sign(b.sid)]})`] : null };
  return { west, vedic };
}

// ---------- Chinese zodiac: the year changes at the lunar new year (Intl Chinese calendar) ----------
export function chineseYear({ y, m, d }) {
  let cy = y;
  try {
    const parts = new Intl.DateTimeFormat("en-u-ca-chinese", { timeZone: "UTC", year: "numeric" }).formatToParts(new Date(utc(y, m, d) + 12 * 3600e3));
    const rel = parts.find((p) => p.type === "relatedYear");
    if (rel) cy = +rel.value;
  } catch { /* falls back to the Western year */ }
  const animal = ANIMALS[mod(cy - 4, 12)], stem = mod(cy - 4, 10);
  return { year: cy, animal, element: ELEMENTS_CN[stem], polarity: stem % 2 === 0 ? "Yang" : "Yin", beforeNewYear: cy !== y };
}

export function celticTree({ m, d }) {
  const md = m * 100 + d;
  for (const [tree, m1, d1, m2, d2] of TREES) {
    const a = m1 * 100 + d1, b = m2 * 100 + d2;
    if (a <= b ? md >= a && md <= b : md >= a || md <= b) return tree;
  }
  return "Nameless Day"; // 23 December belongs to no tree month in this calendar
}

export function weekday({ y, m, d }) { const [day, planet] = WEEKDAYS[new Date(utc(y, m, d)).getUTCDay()]; return { day, planet }; }

// ---------- calendars of the world (Intl / ICU); the Hebrew calendar is not shown, by Samadhi's wish ----------
export const WORLD_CALENDARS = [
  ["islamic-umalqura", "Islamic (Hijri)", "Umm al-Qura calendar of Saudi Arabia; local moon sighting can differ by a day"],
  ["persian", "Persian (Solar Hijri)", "the official calendar of Iran and Afghanistan; the year begins at Nowruz"],
  ["coptic", "Coptic", "the calendar of the Coptic Orthodox Church of Egypt, the Era of the Martyrs"],
  ["ethiopic", "Ethiopian", "the calendar of Ethiopia and the Ethiopian Orthodox Tewahedo Church"],
  ["indian", "Indian National (Śaka)", "the civil calendar of India; Hindu festival calendars are lunar and vary by region"],
  ["chinese", "Chinese lunisolar", "the traditional calendar of China and East Asia"],
];
function calParts(cal, ms) {
  const f = new Intl.DateTimeFormat(`en-u-ca-${cal}`, { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date(ms));
  const get = (t) => f.find((p) => p.type === t)?.value;
  return { year: +(get("relatedYear") || get("year")), month: get("month"), day: +get("day") };
}
export function worldCalendars({ y, m, d }) {
  const ms = utc(y, m, d) + 12 * 3600e3;
  const out = [];
  for (const [cal, label, note] of WORLD_CALENDARS) {
    try { out.push({ cal, label, note, text: new Intl.DateTimeFormat(`en-u-ca-${cal}`, { timeZone: "UTC", year: "numeric", month: "long", day: "numeric", era: cal === "chinese" ? undefined : "short" }).format(new Date(ms)) }); } catch { /* skip a calendar this server lacks */ }
  }
  return out;
}

// ---------- holy days on this date ----------
// Fixed days, the two Easters (computus) and the main Islamic days from the Hijri date. Movable Hindu, Buddhist
// and Sikh lunar festivals change every year and by region, so they are not guessed here.
function easterWestern(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, mm = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * mm + 114) / 31), day = ((h + l - 7 * mm + 114) % 31) + 1;
  return utc(y, month, day);
}
function easterOrthodox(y) {
  const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31), day = ((d + e + 114) % 31) + 1; // Julian date
  const julianToGregorian = Math.floor(y / 100) - Math.floor(y / 400) - 2;
  return utc(y, month, day) + julianToGregorian * 864e5;
}
const FIXED = {
  "1-1": [["New Year's Day", "the civil calendar"]], "1-6": [["Epiphany (Theophany)", "Christianity"]], "1-7": [["Nativity of Christ", "Orthodox churches on the Julian calendar"]],
  "1-19": [["Timkat, the Baptism of Christ", "the Ethiopian Orthodox Church"]], "2-2": [["Candlemas, the Presentation of Christ", "Christianity"]],
  "3-25": [["The Annunciation", "Christianity"]], "4-22": [["Earth Day", "an international day of care for the Earth"]],
  "6-21": [["International Day of Yoga", "the United Nations"]], "8-6": [["The Transfiguration", "Christianity"]], "8-15": [["The Assumption / Dormition of Mary", "Christianity"]],
  "9-21": [["International Day of Peace", "the United Nations"]], "11-1": [["All Saints' Day", "Christianity"]], "11-2": [["All Souls' Day", "Christianity"]],
  "12-8": [["Bodhi Day, the Buddha's awakening", "Zen and Mahayana Buddhism in Japan and the West"]], "12-25": [["Christmas, the Nativity of Christ", "Christianity"]],
};
const HIJRI = { "1-1": "Islamic New Year (1 Muharram)", "1-10": "Ashura (10 Muharram)", "3-12": "Mawlid an-Nabi (12 Rabi al-Awwal, as widely observed)", "7-27": "Isra and Mi'raj (27 Rajab, as widely observed)", "9-1": "The first day of Ramadan", "9-27": "Laylat al-Qadr is widely sought on this night (27 Ramadan)", "10-1": "Eid al-Fitr (1 Shawwal)", "12-9": "The Day of Arafah (9 Dhu al-Hijjah)", "12-10": "Eid al-Adha (10 Dhu al-Hijjah)" };
export function holyDays({ y, m, d }) {
  const out = (FIXED[`${m}-${d}`] || []).map(([name, who]) => ({ name, who }));
  const t = utc(y, m, d);
  const ew = easterWestern(y), eo = easterOrthodox(y);
  const rel = (base, days, name, who) => { if (t === base + days * 864e5) out.push({ name, who }); };
  rel(ew, -46, "Ash Wednesday", "Western Christianity"); rel(ew, -7, "Palm Sunday", "Western Christianity"); rel(ew, -2, "Good Friday", "Western Christianity");
  rel(ew, 0, "Easter Sunday", "Western Christianity"); rel(ew, 49, "Pentecost", "Western Christianity");
  if (eo !== ew) { rel(eo, -2, "Holy Friday", "Orthodox Christianity"); rel(eo, 0, "Pascha, Orthodox Easter", "Orthodox Christianity"); }
  else rel(eo, 0, "Pascha: Orthodox and Western Easter fall together this year", "Orthodox Christianity");
  try { const h = calParts("islamic-umalqura", t + 12 * 3600e3); const name = HIJRI[`${h.month}-${h.day}`]; if (name) out.push({ name, who: "Islam (by the Umm al-Qura calendar; local moon sighting can differ by a day)" }); } catch { /* no Islamic calendar */ }
  // Nowruz: the March equinox day (Tehran time), shared by Persian, Kurdish, Central Asian and Bahá'í tradition.
  try { const p = calParts("persian", t + 12 * 3600e3); if (+p.month === 1 && p.day === 1) out.push({ name: "Nowruz, the Persian New Year at the spring equinox", who: "Persian, Kurdish and Central Asian peoples, and the Bahá'í Faith" }); } catch { /* none */ }
  return out;
}

// ---------- everything together ----------
export function sacredDay(date, { thisYear } = {}) {
  const kin = dreamspellKin(date);
  return {
    date, iso: `${date.y}-${String(date.m).padStart(2, "0")}-${String(date.d).padStart(2, "0")}`,
    dreamspell: { ...kinParts(kin), oracle: oracle(kin), wavespell: wavespell(kin), leapDay: date.m === 2 && date.d === 29 },
    maya: mayaCount(date),
    numerology: numerology(date, thisYear),
    sun: sunSigns(date),
    chinese: chineseYear(date),
    tree: celticTree(date),
    weekday: weekday(date),
    calendars: worldCalendars(date),
    holy: holyDays(date),
  };
}
