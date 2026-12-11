// The birth chart report in Arabic (Samadhi, Dec 10 2026). The calculation is the same; only the words change.
// Planet, sign and aspect keys stay in English inside the data (the page uses them for links and symbols);
// every text a reader sees is given in Arabic, built from lib/i18n/ar-chart.js.
import { SIGNS_AR, PLANETS_AR, ASPECTS_AR, ELEMENTS_AR, MODES_AR, ORD_AR, NAKSHATRAS_AR, DASHA_LORDS_AR } from "../i18n/ar.js";
import { PLANETS_MEAN_AR, SIGNS_MEAN_AR, ELEMENTS_MEAN_AR, MODES_MEAN_AR, HOUSES_AR, ASPECT_MEAN_AR, ANGLES_MEAN_AR, NAKSHATRA_AR, DASHA_MEAN_AR } from "../i18n/ar-chart.js";
import { SIGNS as SIGN_INFO } from "./meanings.js";

export const CHART_LINE_AR = "خريطتك مرآة للتأمل ومعرفة النفس، لا قدرٌ مكتوب لا يتغير. إرادتك الحرة هي التي ترسم طريقك.";
const nm = (n) => PLANETS_AR[n] || SIGNS_AR[n] || n;
const sg = (s) => SIGNS_AR[s] || s;
const deg = (t) => String(t || "").replace(/[A-Z][a-z]+$/, (s) => sg(s));
const house = (n) => `البيت ${ORD_AR[n]}`;
const two = (themes) => themes.split("، ").slice(0, 2).join(" و");
const themeOf = (n) => PLANETS_MEAN_AR[n] ? two(PLANETS_MEAN_AR[n].themes) : n === "Ascendant" ? "طريقتك في مقاربة الحياة" : n === "Midheaven" ? "اتجاه حياتك" : nm(n);
const or = (list) => list.map(sg).join(" أو ");
const signText = (s) => { const S = SIGNS_MEAN_AR[s], E = SIGN_INFO[s]; return S ? `${sg(s)}: ${S.text} (${ELEMENTS_AR[E.element]}، ${MODES_AR[E.mode]}، يحكمه ${S.ruler}).` : ""; };

const NOTES = [
  [/^Without a birth time/, "دون وقت الميلاد تظهر الكواكب لساعة الظهر، ويُترك الطالع ووسط السماء والبيوت لأنها تتغير كل بضع دقائق. كل ما يظهر مؤكدًا يصحّ لليوم كله."],
  [/^The birth time is approximate, so the chart was checked across (\d+) minutes/, (m) => `وقت الميلاد تقريبي، فتمّ فحص الخريطة على مدى ${m[1]} دقيقة قبله وبعده. كل ما قد يتغير في هذه المدة معلَّم بأنه غير مؤكد.`],
  [/^Your birth date falls before this place adopted/, "يسبق تاريخ ميلادك اعتماد هذا المكان منطقة زمنية رسمية، فيُقرأ الوقت بالتوقيت الشمسي المحلي لخط طول مكان الميلاد، كما يفعل المنجمون."],
  [/^The clocks were moved back/, "أُعيدت الساعة إلى الوراء في هذا المكان وهذا التاريخ، فحدث هذا الوقت مرتين. اختر أيّهما تقصد شهادة الميلاد: الأولى (التوقيت الصيفي) أو الثانية (التوقيت الشتوي)."],
  [/^The clocks were moved forward/, "قُدّمت الساعة إلى الأمام في هذا المكان وهذا التاريخ، فهذا الوقت لم يحدث على الساعة. يُرجى مراجعة شهادة الميلاد: الأرجح أنه بعد ساعة بالتوقيت الصيفي."],
  [/^Time-zone records before 1970/, "سجلات المناطق الزمنية قبل عام 1970 أقل اكتمالًا في بعض الأماكن. إن بدت خريطتك مختلفة في موقع آخر، فقارن فرق التوقيت العالمي المبيَّن هنا."],
  [/Whole Sign|whole-sign|polar|66/i, "قرب الدائرتين القطبيتين لا يعمل نظام بلاسيدوس، فاستُعمل نظام البيوت البرجية الكاملة."],
];
export const noteAr = (n) => { for (const [re, ar] of NOTES) { const m = String(n).match(re); if (m) return typeof ar === "function" ? ar(m) : ar; } return n; };

export function arabicBuilt(built) {
  const { meta, report: rp, notes } = built;
  const T = rp.tradition;
  const planets = rp.planets.map((p) => {
    const P = PLANETS_MEAN_AR[p.name], S = SIGNS_MEAN_AR[p.sign], h = p.house ? HOUSES_AR[p.house - 1] : null;
    let line = `${nm(p.name)} في ${sg(p.sign)}${p.house ? ` في ${house(p.house)}` : ""}: ${two(P.themes)}، يُعبَّر عنها من خلال ${S.words.split("، ").join(" و")}${h ? `، في مجال ${two(h.themes)}` : ""}.`;
    if (p.uncertainSigns) line = `كان ${nm(p.name)} في ${or(p.uncertainSigns)} في هذا اليوم، بحسب وقت الميلاد. ` + line.replace(/^[^:]+: /, `إن كان في ${sg(p.sign)}: `);
    const asp = built.chart.aspects.filter((a) => a.a === p.name || a.b === p.name).map((a) => `${ASPECTS_AR[a.aspect]} ${nm(a.a === p.name ? a.b : a.a)} (هامش ${a.orb.toFixed(1)}°)`);
    return { ...p, degree: deg(p.degree), meaning: T === "vedic" ? P.vedic : P.western, spirit: P.spirit, signText: signText(p.sign),
      houseText: h ? (T === "vedic" ? h.bhava : `${house(p.house)}: ${h.themes}.`) : null, reading: line, aspects: asp,
      calc: `خط الطول البروجي ${p.lon.toFixed(2)}° = ${deg(p.degree)}${p.retrograde ? " · راجع ظاهريًا (يبدو متحركًا إلى الوراء كما يُرى من الأرض)" : ""}` };
  });
  const angles = rp.angles.map((a) => ({ ...a, degree: deg(a.degree), text: ANGLES_MEAN_AR[a.name], signText: signText(a.sign) }));
  const houses = rp.houses.map((h) => ({ ...h, text: deg(h.text), themes: T === "vedic" ? HOUSES_AR[h.house - 1].bhava : HOUSES_AR[h.house - 1].themes }));
  const aspects = rp.aspects.map((a) => ({ ...a, text: `${nm(a.a)} و${nm(a.b)} في ${ASPECTS_AR[a.aspect]}: ${ASPECT_MEAN_AR[a.aspect]}. وهنا تربط ${themeOf(a.a)} مع ${themeOf(a.b)}.` }));
  const [e0, m0] = [rp.balance.elements[0], rp.balance.modes[0]];
  const balance = { ...rp.balance, text: `أقوى العناصر ${ELEMENTS_AR[e0[0]]} (${e0[1]} كواكب): ${ELEMENTS_MEAN_AR[e0[0]]}. وأقوى الطبائع ${MODES_AR[m0[0]]}: ${MODES_MEAN_AR[m0[0]]}.` };
  const themes = rp.themes.map((t) => {
    if (t.title.startsWith("A gathering in ")) { const s = t.title.slice(15); return { ...t, title: `تجمّع في ${sg(s)}`, text: `${t.refs.map(nm).join("، ")} كلها في ${sg(s)}. ومن القراءات الممكنة أن ${SIGNS_MEAN_AR[s].words.split("، ").join(" و")} في قلب هذه الحياة.` }; }
    if (t.title.startsWith("Focus on the ")) { const n = Number.parseInt(t.title.slice(13), 10); return { ...t, title: `تركيز على ${house(n)}`, text: `${t.refs.map(nm).join("، ")} في ${house(n)}، وهو تقليديًا مجال ${HOUSES_AR[n - 1].themes}. وقد تتجمع هنا طاقة كبيرة من الحياة.` }; }
    if (t.title.startsWith("The closest link")) { const a = rp.aspects.find((x) => x.a === t.refs[0] && x.b === t.refs[1]) || rp.aspects[0]; return { ...t, title: `أقرب صلة: ${nm(t.refs[0])} و${nm(t.refs[1])}`, text: `أدقّ النظرات ${ASPECTS_AR[a.aspect]} بين ${nm(a.a)} و${nm(a.b)} (هامش ${a.orb.toFixed(1)}°). ${ASPECT_MEAN_AR[a.aspect]}، تجمع ${themeOf(a.a)} و${themeOf(a.b)}.` }; }
    if (t.title === "Head and heart") { const s = rp.bigThree.sun.sign, m = rp.bigThree.moon.sign; return { ...t, title: "العقل والقلب", text: `الشمس في ${sg(s)} (${ELEMENTS_AR[SIGN_INFO[s].element]}) والقمر في ${sg(m)} (${ELEMENTS_AR[SIGN_INFO[m].element]}) يتكلمان لغتين مختلفتين: ومن القراءات الممكنة أن ما تسعى إليه وما تحتاجه لتشعر بالأمان يطلبان أن يُكرَّما بطريقتين مختلفتين.` }; }
    return t;
  });
  const byName = (n) => planets.find((p) => p.name === n);
  const report = { ...rp, line: CHART_LINE_AR, planets, angles, houses, aspects, balance, themes,
    bigThree: { sun: byName("Sun"), moon: byName("Moon"), rising: angles.find((a) => a.name === "Ascendant") || null } };
  if (rp.nakshatras) report.nakshatras = rp.nakshatras.map((n) => { const [ds, q] = NAKSHATRA_AR[n.nakshatra] || [n.deity, n.quality]; return { ...n, nakshatra: NAKSHATRAS_AR[n.nakshatra] || n.nakshatra, ruler: DASHA_LORDS_AR[n.ruler] || nm(n.ruler), deity: ds, symbol: "", quality: q }; });
  if (rp.lagnaNakshatra) report.lagnaNakshatra = NAKSHATRAS_AR[rp.lagnaNakshatra] || rp.lagnaNakshatra;
  if (rp.dashas) report.dashas = rp.dashas.map((d) => ({ ...d, lordAr: DASHA_LORDS_AR[d.lord], meaning: DASHA_MEAN_AR[d.lord], subs: d.subs.map((s) => ({ ...s, lordAr: DASHA_LORDS_AR[s.lord] })) }));
  const arMeta = { ...meta,
    zodiac: meta.zodiac.startsWith("Vedic") ? "فيدية (نجمية، لاهيري)" : "غربية (استوائية)",
    houseSystem: /lacidus/.test(meta.houseSystem) ? "بلاسيدوس" : /hole/.test(meta.houseSystem) ? "البيوت البرجية الكاملة" : "بلا بيوت (وقت الميلاد غير معروف)",
    local: meta.local.replace("(time unknown)", "(الوقت غير معروف)"), offset: meta.offset.replace("Local Mean Time", "التوقيت الشمسي المحلي"),
    orbs: "8° للاقتران والمقابلة والتربيع والتثليث، و6° للتسديس؛ و+2° مع الشمس أو القمر؛ و5° (التسديس 3°) مع الأوتاد والعقدتين",
    engine: "Astronomy Engine (VSOP87 وNOVAS)",
  };
  return { ...built, meta: arMeta, notes: notes.map(noteAr), report };
}

// The library reading in Arabic, for when the AI rests.
export function plainChartReadingAr(built) {
  const { report, meta } = built;
  const P = [], sun = report.bigThree.sun, moon = report.bigThree.moon, rising = report.bigThree.rising;
  P.push(`${meta.name ? meta.name + "، " : ""}تُقرأ خريطتك في المدرسة ${report.tradition === "vedic" ? "الفيدية (جيوتيش)" : "الغربية"}.`);
  P.push(`شمسك في ${sg(sun.sign)}${sun.house ? `، في ${house(sun.house)}` : ""}. ${sun.meaning} ${sun.signText}`);
  P.push(`قمرك في ${moon.uncertainSigns ? or(moon.uncertainSigns) : sg(moon.sign)}${moon.house ? `، في ${house(moon.house)}` : ""}. ${moon.meaning}`);
  if (rising) P.push(`طالعك ${rising.uncertain ? or(rising.uncertain) : sg(rising.sign)}. ${rising.text} ${rising.signText}`);
  for (const t of report.themes) P.push(`${t.title}. ${t.text}`);
  P.push(report.balance.text);
  if (report.dashas) { const cur = report.dashas.find((d) => d.current); if (cur) P.push(`أنت الآن في دور ${cur.lordAr} (${cur.start} إلى ${cur.end}): ${cur.meaning}.`); }
  P.push("سؤال تحمله معك: أين تشعر بهذه المحاور في حياتك الآن، وماذا يعني أن تعيشها بمحبة أكبر؟");
  return P.join("\n\n");
}

// The Arabic names the page shows for the English keys in the data.
export const NAMES_AR = { ...PLANETS_AR, ...SIGNS_AR, ...ASPECTS_AR, ...DASHA_LORDS_AR };
