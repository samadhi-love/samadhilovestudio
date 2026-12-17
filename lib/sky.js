// The real sky for a given day (Samadhi, Dec 17 2026): the Moon's phase and the signs the Sun and Moon are in,
// worked out here from standard astronomy formulas (Jean Meeus, "Astronomical Algorithms"), so no outside service
// is needed. Accurate to a fraction of a degree, which is plenty for naming the sign and the phase.
// Used only as symbolism for the daily zodiac messages, never as a forecast.

const RAD = Math.PI / 180;
const norm = (x) => ((x % 360) + 360) % 360;
export const SIGN_KEYS = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"];
const SIGN_NAMES = {
  en: ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"],
  ar: ["الحمل", "الثور", "الجوزاء", "السرطان", "الأسد", "العذراء", "الميزان", "العقرب", "القوس", "الجدي", "الدلو", "الحوت"],
};

// Julian centuries from J2000.0 for a JavaScript date.
const centuries = (date) => (date.getTime() / 86400000 + 2440587.5 - 2451545.0) / 36525;

// The Sun's apparent ecliptic longitude in degrees.
export function sunLongitude(date) {
  const T = centuries(date);
  const L0 = norm(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
  const M = norm(357.52911 + 35999.05029 * T - 0.0001537 * T * T) * RAD;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  const omega = (125.04 - 1934.136 * T) * RAD;
  return norm(L0 + C - 0.00569 - 0.00478 * Math.sin(omega));
}

// The Moon's ecliptic longitude in degrees (the main periodic terms of Meeus ch. 47; error well under 0.5°).
export function moonLongitude(date) {
  const T = centuries(date);
  const Lp = norm(218.3164477 + 481267.88123421 * T);
  const D = norm(297.8501921 + 445267.1114034 * T) * RAD;
  const M = norm(357.5291092 + 35999.0502909 * T) * RAD;
  const Mp = norm(134.9633964 + 477198.8675055 * T) * RAD;
  const F = norm(93.272095 + 483202.0175233 * T) * RAD;
  const terms = [
    [6.288774, Mp], [1.274027, 2 * D - Mp], [0.658314, 2 * D], [0.213618, 2 * Mp], [-0.185116, M], [-0.114332, 2 * F],
    [0.058793, 2 * D - 2 * Mp], [0.057066, 2 * D - M - Mp], [0.053322, 2 * D + Mp], [0.045758, 2 * D - M], [-0.040923, M - Mp],
    [-0.03472, D], [-0.030383, M + Mp], [0.015327, 2 * D - 2 * F], [-0.012528, Mp + 2 * F], [0.01098, Mp - 2 * F],
    [0.010675, 4 * D - Mp], [0.010034, 3 * Mp], [0.008548, 4 * D - 2 * Mp], [-0.007888, 2 * D + M - Mp], [-0.006766, 2 * D + M],
    [-0.005163, D - Mp], [0.004987, D + M], [0.004036, 2 * D - M + Mp], [0.003994, 2 * D + 2 * Mp], [0.003861, 4 * D],
    [0.003665, 2 * D - 3 * Mp], [-0.002689, M - 2 * Mp], [-0.002602, 2 * D - Mp + 2 * F], [0.00239, 2 * D - M - 2 * Mp],
    [-0.002348, D + Mp], [0.002236, 2 * D - 2 * M], [-0.00212, M + 2 * Mp], [-0.002069, 2 * M],
  ];
  let sum = 0;
  for (const [a, arg] of terms) sum += a * Math.sin(arg);
  return norm(Lp + sum);
}

const signOf = (lon) => Math.floor(norm(lon) / 30);
// Angle of the Moon ahead of the Sun: 0 new, 90 first quarter, 180 full, 270 last quarter.
const elongation = (date) => norm(moonLongitude(date) - sunLongitude(date));

const PHASES = {
  new: ["New Moon", "محاق (قمر جديد)"], waxingCrescent: ["Waxing crescent Moon", "هلال متزايد"],
  firstQuarter: ["First quarter Moon", "التربيع الأول"], waxingGibbous: ["Waxing gibbous Moon", "أحدب متزايد"],
  full: ["Full Moon", "بدر (قمر مكتمل)"], waningGibbous: ["Waning gibbous Moon", "أحدب متناقص"],
  lastQuarter: ["Last quarter Moon", "التربيع الأخير"], waningCrescent: ["Waning crescent Moon", "هلال متناقص"],
};
function phaseKey(start, end) {
  // An exact new, quarter or full moon that falls inside this day names the day.
  const crosses = (target) => { const a = norm(start - target + 180) - 180, b = norm(end - target + 180) - 180; return a <= 0 && b > 0 && b - a < 90; };
  if (crosses(0)) return "new";
  if (crosses(180)) return "full";
  if (crosses(90)) return "firstQuarter";
  if (crosses(270)) return "lastQuarter";
  const e = norm((start + end) / 2 + (end < start ? 180 : 0));
  return e < 90 ? "waxingCrescent" : e < 180 ? "waxingGibbous" : e < 270 ? "waningGibbous" : "waningCrescent";
}

// The sky over one calendar day ("YYYY-MM-DD"), measured across that day in New York time (the site's day).
export function skyFor(day) {
  const [y, m, d] = day.split("-").map(Number);
  // New York is 5 hours behind UTC in winter and 4 in summer; one hour either way changes nothing here.
  const start = new Date(Date.UTC(y, m - 1, d, 5)), end = new Date(Date.UTC(y, m - 1, d + 1, 5)), noon = new Date(Date.UTC(y, m - 1, d, 17));
  const sun = signOf(sunLongitude(start));
  const moonStart = signOf(moonLongitude(start)), moonEnd = signOf(moonLongitude(end));
  const sunStart = signOf(sunLongitude(start)), sunEnd = signOf(sunLongitude(end));
  const phase = phaseKey(elongation(start), elongation(end));
  const illumination = Math.round((1 - Math.cos(elongation(noon) * RAD)) / 2 * 100);
  return {
    day, phase, phaseName: { en: PHASES[phase][0], ar: PHASES[phase][1] }, illumination,
    sun: SIGN_KEYS[sun], sunName: { en: SIGN_NAMES.en[sun], ar: SIGN_NAMES.ar[sun] },
    sunEnters: sunStart !== sunEnd ? SIGN_KEYS[sunEnd] : null,
    sunEntersName: sunStart !== sunEnd ? { en: SIGN_NAMES.en[sunEnd], ar: SIGN_NAMES.ar[sunEnd] } : null,
    moon: SIGN_KEYS[moonStart], moonName: { en: SIGN_NAMES.en[moonStart], ar: SIGN_NAMES.ar[moonStart] },
    moonEnters: moonStart !== moonEnd ? SIGN_KEYS[moonEnd] : null,
    moonEntersName: moonStart !== moonEnd ? { en: SIGN_NAMES.en[moonEnd], ar: SIGN_NAMES.ar[moonEnd] } : null,
  };
}

// One plain sentence for the AI prompt and for the pages.
export function skyLine(sky, lang = "en") {
  if (lang === "ar") {
    let t = `${sky.phaseName.ar}، والقمر في برج ${sky.moonName.ar}`;
    if (sky.moonEntersName) t += ` ثم ينتقل إلى ${sky.moonEntersName.ar}`;
    t += sky.sunEntersName ? `، والشمس تدخل اليوم برج ${sky.sunEntersName.ar}.` : `، والشمس في برج ${sky.sunName.ar}.`;
    return t;
  }
  let t = `${sky.phaseName.en} (${sky.illumination}% lit), the Moon in ${sky.moonName.en}`;
  if (sky.moonEntersName) t += `, moving into ${sky.moonEntersName.en} later today`;
  t += sky.sunEntersName ? `, and the Sun moving into ${sky.sunEntersName.en} today.` : `, and the Sun in ${sky.sunName.en}.`;
  return t;
}
