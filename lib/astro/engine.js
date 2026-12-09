// The birth chart calculator (Samadhi, Dec 9 2026). Pure astronomy, no interpretation here.
// Positions: Astronomy Engine (Don Cross, MIT, vendored in lib/vendor), accurate to about 1 arcminute,
// apparent geocentric longitudes in the true ecliptic and equinox of date, like Astro.com's default.
// Angles and houses: standard spherical astronomy, written here and checked against the Swiss Ephemeris
// (see tests/birthchart.test.js). Local time to UT: the IANA time zone rules built into Node (Intl).
import * as A from "../vendor/astronomy.js";

export const ENGINE = "SAMADHI LOVE chart engine 1.0 · Astronomy Engine 2.1.19 (VSOP87 / NOVAS) · IANA tz via Intl";
export const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
export const RASHIS = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena"];
export const BODIES = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
export const norm = (x) => ((x % 360) + 360) % 360;
const sind = (x) => Math.sin(x * D2R), cosd = (x) => Math.cos(x * D2R), tand = (x) => Math.tan(x * D2R);
const atan2d = (y, x) => Math.atan2(y, x) * R2D, asind = (x) => Math.asin(x) * R2D, acosd = (x) => Math.acos(x) * R2D;

// ---------- time ----------
// The offset (minutes east of UTC) a time zone used at a given instant.
export function offsetAt(tz, ms) {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return Math.round((asUtc - Math.floor(ms / 1000) * 1000) / 60000);
}
export function validZone(tz) { try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return true; } catch { return false; } }

// Local wall-clock time in a zone -> the matching UTC instants: one (normal), two (clocks went back), none (clocks went forward).
export function localToUtc({ year, month, day, hour = 12, minute = 0 }, tz) {
  const wall = Date.UTC(year, month - 1, day, hour, minute);
  const offs = new Set([offsetAt(tz, wall - 36 * 3600e3), offsetAt(tz, wall), offsetAt(tz, wall + 36 * 3600e3)]);
  for (const h of [-18, -6, 6, 18]) offs.add(offsetAt(tz, wall + h * 3600e3));
  const found = [];
  for (const off of offs) {
    const ms = wall - off * 60000;
    if (offsetAt(tz, ms) === off && !found.some((f) => f.ms === ms)) found.push({ ms, offsetMinutes: off });
  }
  found.sort((a, b) => a.ms - b.ms);
  return found;
}
export const fmtOffset = (m) => `UTC${m < 0 ? "−" : "+"}${String(Math.floor(Math.abs(m) / 60)).padStart(2, "0")}:${String(Math.abs(m) % 60).padStart(2, "0")}`;

// ---------- positions ----------
function lonOf(body, date) {
  if (body === "Moon") return norm(A.EclipticGeoMoon(date).lon);
  if (body === "Sun") return norm(A.SunPosition(date).elon);
  return norm(A.Ecliptic(A.GeoVector(body, date, true)).elon);
}
// Mean lunar node (Meeus, Astronomical Algorithms 47.7), the node most Vedic and many Western astrologers use.
export function meanNode(date) {
  const T = A.MakeTime(date).tt / 36525;
  return norm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + T ** 3 / 467441 - T ** 4 / 60616000);
}
const angDiff = (a, b) => ((a - b + 540) % 360) - 180; // signed a - b in (-180, 180]
export function positions(date) {
  const out = {};
  const ms = date.getTime();
  for (const b of BODIES) {
    const lon = lonOf(b, date);
    const speed = angDiff(lonOf(b, new Date(ms + 43200e3)), lonOf(b, new Date(ms - 43200e3))); // degrees per day
    out[b] = { lon, speed, retrograde: speed < 0 };
  }
  const n = meanNode(date);
  out["North Node"] = { lon: n, speed: -0.0529539, retrograde: true };
  out["South Node"] = { lon: norm(n + 180), speed: -0.0529539, retrograde: true };
  return out;
}

// ---------- angles and houses ----------
export function angles(date, lat, lon) {
  const t = A.MakeTime(date);
  const eps = A.e_tilt(t).tobl;
  const ramc = norm(A.SiderealTime(date) * 15 + lon);
  const mc = norm(atan2d(sind(ramc), cosd(ramc) * cosd(eps)));
  const asc = norm(atan2d(cosd(ramc), -(sind(ramc) * cosd(eps) + tand(lat) * sind(eps))));
  return { asc, mc, dsc: norm(asc + 180), ic: norm(mc + 180), ramc, eps };
}
// Placidus: each intermediate cusp divides the semi-arc of its own degree into thirds. Undefined past the polar circles.
export function placidus(ramc, eps, lat, asc, mc) {
  const cusp = (frac, below) => {
    let lam = norm(ramc + (below ? 180 : 0) + 90 * frac), ok = true;
    for (let i = 0; i < 60; i++) {
      const dec = asind(sind(eps) * sind(lam));
      const x = -tand(lat) * tand(dec);
      if (Math.abs(x) > 1) { ok = false; break; }
      const dsa = acosd(x), nsa = 180 - dsa;
      const ra = below ? ramc + 180 - frac * nsa : ramc + frac * dsa;
      const next = norm(atan2d(sind(ra), cosd(ra) * cosd(eps)));
      if (Math.abs(angDiff(next, lam)) < 1e-9) { lam = next; break; }
      lam = next;
    }
    return ok ? lam : null;
  };
  const c11 = cusp(1 / 3, false), c12 = cusp(2 / 3, false), c2 = cusp(2 / 3, true), c3 = cusp(1 / 3, true);
  if ([c11, c12, c2, c3].some((c) => c === null) || Math.abs(lat) >= 66.5) return null;
  const c = [asc, c2, c3, norm(mc + 180), norm(c11 + 180), norm(c12 + 180), norm(asc + 180), norm(c2 + 180), norm(c3 + 180), mc, c11, c12];
  return c;
}
export const wholeSign = (asc) => Array.from({ length: 12 }, (_, i) => norm(Math.floor(asc / 30) * 30 + 30 * i));
export function houseOf(lon, cusps) {
  for (let i = 0; i < 12; i++) {
    const a = cusps[i], b = cusps[(i + 1) % 12];
    const span = norm(b - a), d = norm(lon - a);
    if (d < span || (span === 0 && d === 0)) return i + 1;
  }
  return 12;
}

// ---------- sidereal (Vedic) ----------
// Lahiri (Chitrapaksha) ayanamsa as the Swiss Ephemeris gives it: mean value 23°51'25.6" at J2000, plus general
// precession (IAU 2006), plus nutation in longitude, so true tropical minus ayanamsa gives the sidereal place.
export function lahiri(date) {
  const t = A.MakeTime(date), T = t.tt / 36525;
  return 23.8571222 + (5028.796195 * T + 1.1054348 * T * T + A.e_tilt(t).dpsi) / 3600;
}
export const NAKSHATRAS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"];
export const DASHA = [["Ketu", 7], ["Venus", 20], ["Sun", 6], ["Moon", 10], ["Mars", 7], ["Rahu", 18], ["Jupiter", 16], ["Saturn", 19], ["Mercury", 17]];
export function nakshatra(sidLon) {
  const span = 360 / 27, i = Math.floor(norm(sidLon) / span);
  const within = norm(sidLon) - i * span;
  return { index: i, name: NAKSHATRAS[i], pada: Math.floor(within / (span / 4)) + 1, lord: DASHA[i % 9][0], fraction: within / span };
}
const YEAR = 365.25 * 86400e3;
// Vimshottari: 120 years in nine periods, starting from the Moon's nakshatra lord, with the unspent part at birth.
export function vimshottari(moonSid, birthMs, toYear = 120) {
  const nk = nakshatra(moonSid), start = nk.index % 9;
  const out = [];
  let t = birthMs - nk.fraction * DASHA[start][1] * YEAR; // when the birth period began
  for (let k = 0; k < 10 && t < birthMs + toYear * YEAR; k++) {
    const [lord, yrs] = DASHA[(start + k) % 9];
    const end = t + yrs * YEAR;
    const subs = [];
    let s = t;
    for (let j = 0; j < 9; j++) {
      const [sl, sy] = DASHA[(start + k + j) % 9];
      const len = (yrs * sy / 120) * YEAR;
      subs.push({ lord: sl, start: s, end: s + len });
      s += len;
    }
    out.push({ lord, years: yrs, start: t, end, subs });
    t = end;
  }
  return out;
}

// ---------- aspects ----------
export const ASPECTS = [["Conjunction", 0], ["Sextile", 60], ["Square", 90], ["Trine", 120], ["Opposition", 180]];
// Orbs (disclosed on every report): 8° for conjunction, opposition, square and trine, 6° for sextile;
// +2° when the Sun or Moon is involved; angles and nodes use 5° (3° for sextiles).
export function orbFor(aspect, a, b) {
  const lum = [a, b].some((x) => x === "Sun" || x === "Moon");
  const point = [a, b].some((x) => ["Ascendant", "Midheaven", "North Node", "South Node"].includes(x));
  if (point) return aspect === "Sextile" ? 3 : 5;
  return (aspect === "Sextile" ? 6 : 8) + (lum ? 2 : 0);
}
export function aspectsBetween(points) {
  const names = Object.keys(points), out = [];
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    const a = names[i], b = names[j];
    if ((a === "North Node" && b === "South Node") || (a === "Ascendant" && b === "Midheaven")) continue;
    const sep = Math.abs(angDiff(points[a], points[b]));
    for (const [name, angle] of ASPECTS) {
      const orb = Math.abs(sep - angle), max = orbFor(name, a, b);
      if (orb <= max) out.push({ a, b, aspect: name, angle, separation: +sep.toFixed(2), orb: +orb.toFixed(2), maxOrb: max });
    }
  }
  return out.sort((x, y) => x.orb - y.orb);
}

// ---------- formatting ----------
export function signOf(lon, names = SIGNS) { const l = norm(lon); const i = Math.floor(l / 30); const d = l - i * 30; return { sign: names[i], index: i, deg: d, text: `${Math.floor(d)}°${String(Math.floor((d % 1) * 60)).padStart(2, "0")}′ ${names[i]}` }; }

// ---------- the whole chart ----------
// input: { utcMs, lat, lon, houseSystem: "placidus"|"whole-sign", zodiac: "tropical"|"sidereal", timeKnown }
export function computeChart({ utcMs, lat, lon, houseSystem = "placidus", zodiac = "tropical", timeKnown = true }) {
  const date = new Date(utcMs);
  const pos = positions(date);
  const ayan = zodiac === "sidereal" ? lahiri(date) : 0;
  const shift = (x) => norm(x - ayan);
  const planets = Object.entries(pos).map(([name, p]) => {
    const l = shift(p.lon), s = signOf(l);
    return { name, lon: +l.toFixed(4), sign: s.sign, rashi: zodiac === "sidereal" ? RASHIS[s.index] : undefined, deg: +s.deg.toFixed(4), text: s.text, speed: +p.speed.toFixed(4), retrograde: p.retrograde && !name.includes("Node") && name !== "Sun" && name !== "Moon" };
  });
  let ang = null, cusps = null, usedSystem = null, note = null;
  if (timeKnown) {
    const a = angles(date, lat, lon);
    ang = { asc: shift(a.asc), mc: shift(a.mc), dsc: shift(a.dsc), ic: shift(a.ic), ramc: a.ramc, eps: a.eps };
    if (houseSystem === "placidus" && zodiac === "tropical") {
      cusps = placidus(a.ramc, a.eps, lat, a.asc, a.mc);
      usedSystem = "Placidus";
      if (!cusps) { cusps = wholeSign(a.asc); usedSystem = "Whole Sign"; note = "Placidus houses cannot be calculated this close to the poles (beyond about 66½° latitude), because some degrees of the zodiac never rise or set there. Whole Sign houses are shown instead."; }
    } else { cusps = wholeSign(ang.asc); usedSystem = "Whole Sign"; }
    for (const p of planets) p.house = houseOf(p.lon, cusps);
  }
  const withRashi = (l) => ({ ...signOf(l), rashi: zodiac === "sidereal" ? signOf(l, RASHIS).sign : undefined });
  const pts = Object.fromEntries(planets.map((p) => [p.name, p.lon]));
  if (ang) { pts.Ascendant = ang.asc; pts.Midheaven = ang.mc; }
  const aspects = aspectsBetween(pts);
  const chart = {
    engine: ENGINE, utc: new Date(utcMs).toISOString(), lat, lon, zodiac, ayanamsa: zodiac === "sidereal" ? { name: "Lahiri (Chitrapaksha)", value: +ayan.toFixed(4) } : null,
    houseSystem: usedSystem, houseNote: note, timeKnown, node: "mean node", orbs: "8° for conjunction, opposition, square and trine, 6° for sextile; +2° with the Sun or Moon; 5° (sextile 3°) with the angles and nodes",
    planets, angles: ang && { Ascendant: withRashi(ang.asc), Midheaven: withRashi(ang.mc), Descendant: withRashi(ang.dsc), IC: withRashi(ang.ic), ascLon: +ang.asc.toFixed(4), mcLon: +ang.mc.toFixed(4) },
    houses: cusps && cusps.map((c, i) => ({ house: i + 1, cusp: +c.toFixed(4), sign: signOf(c).sign, rashi: zodiac === "sidereal" ? signOf(c, RASHIS).sign : undefined, text: signOf(c).text, planets: planets.filter((p) => p.house === i + 1).map((p) => p.name) })),
    aspects,
  };
  if (zodiac === "sidereal") {
    const moon = planets.find((p) => p.name === "Moon");
    chart.nakshatras = planets.filter((p) => !["Uranus", "Neptune", "Pluto"].includes(p.name)).map((p) => { const k = nakshatra(p.lon); return { planet: p.name, nakshatra: k.name, pada: k.pada, lord: k.lord }; });
    if (ang) chart.lagnaNakshatra = nakshatra(ang.asc);
    chart.dashas = vimshottari(moon.lon, utcMs).map((d) => ({ ...d, start: new Date(d.start).toISOString(), end: new Date(d.end).toISOString(), subs: d.subs.map((s) => ({ lord: s.lord, start: new Date(s.start).toISOString(), end: new Date(s.end).toISOString() })) }));
    chart.dashaYear = "365.25-day years";
  }
  return chart;
}

// ---------- uncertain birth time ----------
// Samples the possible birth moments and reports what holds for all of them and what may change.
export function uncertainty({ fromMs, toMs, lat, lon, zodiac, houseSystem }) {
  const step = Math.max(60e3, Math.min(4 * 60e3, (toMs - fromMs) / 200));
  const signs = {}, rising = new Set(), houses = {}, aspectSeen = {};
  let n = 0;
  for (let t = fromMs; t <= toMs + 1; t += step) {
    const c = computeChart({ utcMs: Math.min(t, toMs), lat, lon, zodiac, houseSystem, timeKnown: lat != null });
    n++;
    for (const p of c.planets) (signs[p.name] ||= new Set()).add(p.sign);
    if (c.angles) { rising.add(c.angles.Ascendant.sign); for (const p of c.planets) (houses[p.name] ||= new Set()).add(p.house); }
    for (const a of c.aspects) { const k = `${a.a}|${a.aspect}|${a.b}`; aspectSeen[k] = (aspectSeen[k] || 0) + 1; }
  }
  const order = (arr) => arr.sort((a, b) => (typeof a === "number" ? a - b : SIGNS.indexOf(a) - SIGNS.indexOf(b)));
  const list = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, order([...v])]));
  return {
    samples: n,
    signs: list(signs),
    rising: order([...rising]),
    houses: list(houses),
    aspects: Object.entries(aspectSeen).map(([k, v]) => { const [a, aspect, b] = k.split("|"); return { a, aspect, b, holds: v === n ? "all" : "some" }; }),
  };
}
