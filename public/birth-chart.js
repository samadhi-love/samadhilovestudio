// SAMADHI LOVE birth chart room (Samadhi, Dec 9 2026): form, wheel, tables, the AI reading and "Ask your chart".
(() => {
  const room = document.querySelector(".bc-room"); if (!room) return;
  const $ = (s, el = room) => el.querySelector(s);
  const form = $("[data-bc-form]"), result = $("[data-bc-result]"), errBox = $("[data-bc-error]");
  const placeQ = $("[data-bc-place-q]"), placeId = $("[data-bc-place-id]"), placeList = $("[data-bc-place-list]"), placePicked = $("[data-bc-place-picked]");
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const T = "\uFE0E"; // show zodiac and planet symbols as text, not emoji
  const GLYPH = { Sun: "☉", Moon: "☽", Mercury: "☿", Venus: "♀", Mars: "♂", Jupiter: "♃", Saturn: "♄", Uranus: "♅", Neptune: "♆", Pluto: "♇", "North Node": "☊", "South Node": "☋" };
  const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
  const SG = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];
  const ord = (n) => n + (["th", "st", "nd", "rd"][((n % 100) - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th");
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let fields = null, history = [], busy = false;
  // Samadhi (Dec 10, 2026): the words of the page, English by default, Arabic in the Arabic room.
  const EN = { lang: "en", min: "min", localTimeSuffix: "local time", born: "Born", placeL: "Place", tz: "Time zone", occurrence: "occurrence {n} of 2", ut: "Universal Time", zodiac: "Zodiac", housesL: "Houses", node: "Lunar node", meanNode: "mean node", orbs: "Aspect orbs", calc: "Calculation",
    inW: "in", orW: "or", orJoin: " or ", comma: ",", R: "R", retroT: "apparent retrograde", uncertainHouse: "House uncertain with this birth time:", aspectsL: "Aspects", retroNote: "Retrograde means the planet appears to move backward from Earth's point of view; it is traditionally read as a theme that works inward or asks to be revisited.", chartAngle: "chart angle",
    twelve: "The twelve houses", houseH: "House", beginsIn: "Begins in", planets: "Planets", area: "Area of life", empty: "empty", emptyNote: "An empty house is not empty of meaning: it is still an area of life, shaped by the sign on its cusp and that sign's ruler.", noHouses: "Houses need a birth time, so they are not shown.",
    of: "of", mayChange: "may change", major: "Major aspects", sortTight: "Sort: tightest first", sortPlanet: "Sort: by planet", placementH: "Placement", aspectH: "Aspect", angleH: "Angle", orbH: "Orb", orbNote: "The orb is how far an aspect is from exact.", orbsUsed: "Orbs used:", noAspects: "No major aspects within the orbs used.", aspectsT: "The aspects",
    nakT: "Nakshatras, the lunar mansions", planetH: "Planet", nakH: "Nakshatra", pada: "Pada", ruler: "Ruler", deity: "Deity and symbol", qualities: "Qualities", lagnaNak: "Lagna (rising) nakshatra:", dashaT: "Vimshottari dasha periods", dashaNote: "The 120-year cycle of planetary periods, starting from the Moon's nakshatra at birth (365.25-day years).", dashaShift: "With an uncertain birth time the dates can shift.", to: "to", now: "now", subs: "Sub-periods",
    twiceA: "The clocks went back on this day, so this time happened twice. This chart uses the", first: "first (daylight time)", second: "second (standard time)", useOther: "Use the other one instead",
    yourChart: "Your birth chart", print: "Print or save as PDF", tapNote: "Tap a planet or a house number to read about it. The left side of the wheel is the eastern horizon.", noAsc: "(Without a birth time the wheel starts at 0° Aries.)",
    start: "Start here: your Sun, Moon and Rising sign", sun: "Sun", moon: "Moon", rising: "Rising", needsTime: "Needs a birth time", readingT: "Your reading", spoke: "Did this reading speak to you?", felt: "Felt this", notQuite: "Not quite", thanks: "Thank you. Your answer helps the reading room grow.",
    askChart: "Ask your chart", askPh: "For example: What does my chart say about love? What is my path of service?", askDasha: "Which dasha am I in?", ask: "Ask", left3: "You can ask up to 3 questions about this chart.", leftN: "You can ask {n} more question{s} about this chart.", leftNone: "That is three questions for this chart. Sit with the answers; you can make a new chart any time.",
    themes: "The main themes", noTheme: "No single theme stands out above the rest: a chart of many sides.", everyPlanet: "Every planet", everyNote: "Each planet tells you what theme is being read, its sign how it is expressed, its house the area of life, and its aspects how it works with the others.", allPlacements: "All placements", signDeg: "Sign and degree", angle: "angle", could: "could be",
    errDate: "Please enter your birth date.", errTime: "Please enter the birth time, or choose \"Unknown\".", errPlace: "Please choose your birthplace from the list of matching places.", errLost: "The connection was lost. Please try again, or explore the sample chart.", errMake: "The chart could not be made.", errAsk: "This could not be answered right now. Please try again.", errLine: "The connection was lost. Please try again.",
    chosen: "Chosen:", tzW: "time zone", choose: "Choose your birthplace from the list.", none: "No place found. Try the nearest town, or another spelling.", calculating: "Calculating the sky at your birth…", sampleName: "Sample chart (fictional)", wheelLabel: "Your chart wheel. Every placement is also listed in the tables below.", houseT: "House", ord: null, names: {} };
  let U = EN; try { const el = document.getElementById("bc-ui"); if (el) U = { ...EN, ...JSON.parse(el.textContent) }; } catch { U = EN; }
  const fill = (t, o) => String(t).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? "");
  const N = (x) => (U.names && U.names[x]) || x;
  const houseL = (n) => (U.ord ? `${U.houseT} ${U.ord[n]}` : `${ord(n)} house`);

  // ---------- form ----------
  const syncForm = () => {
    const mode = form.timeMode.value;
    $("[data-bc-time-row]").hidden = mode === "unknown";
    $("[data-bc-range]").hidden = mode !== "approx";
    $("[data-bc-houses]").hidden = form.zodiac.value === "vedic";
  };
  form.addEventListener("change", syncForm); syncForm();

  let timer = null, lastQ = "";
  placeQ.addEventListener("input", () => {
    placeId.value = ""; placePicked.textContent = U.choose;
    clearTimeout(timer);
    const q = placeQ.value.trim();
    if (q.length < 2) { placeList.hidden = true; placeQ.setAttribute("aria-expanded", "false"); return; }
    timer = setTimeout(async () => {
      lastQ = q;
      try {
        const r = await fetch("/birth-chart/places?q=" + encodeURIComponent(q)); const d = await r.json();
        if (q !== lastQ) return;
        placeList.innerHTML = d.places.length ? d.places.map((p, i) => `<li role="option" id="bc-opt-${i}" tabindex="-1" data-id="${p.id}" data-label="${esc(p.label)}" data-tz="${esc(p.tz)}" data-ll="${p.lat.toFixed(2)}, ${p.lon.toFixed(2)}">${esc(p.label)}<small>${esc(p.tz)} · ${p.lat.toFixed(2)}°, ${p.lon.toFixed(2)}°</small></li>`).join("") : `<li class="bc-none">${U.none}</li>`;
        placeList.hidden = false; placeQ.setAttribute("aria-expanded", "true");
      } catch { /* quiet */ }
    }, 220);
  });
  const choose = (li) => {
    if (!li || !li.dataset.id) return;
    placeId.value = li.dataset.id; placeQ.value = li.dataset.label;
    placePicked.textContent = `${U.chosen} ${li.dataset.label} (${li.dataset.ll}; ${U.tzW} ${li.dataset.tz}).`;
    placeList.hidden = true; placeQ.setAttribute("aria-expanded", "false");
  };
  placeList.addEventListener("mousedown", (e) => { e.preventDefault(); choose(e.target.closest("li")); });
  placeQ.addEventListener("keydown", (e) => {
    const items = [...placeList.querySelectorAll("li[data-id]")]; if (placeList.hidden || !items.length) return;
    let i = items.findIndex((x) => x.classList.contains("is-on"));
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); i = e.key === "ArrowDown" ? Math.min(items.length - 1, i + 1) : Math.max(0, i - 1); items.forEach((x, k) => x.classList.toggle("is-on", k === i)); placeQ.setAttribute("aria-activedescendant", items[i].id); }
    else if (e.key === "Enter") { e.preventDefault(); choose(items[Math.max(0, i)]); }
    else if (e.key === "Escape") { placeList.hidden = true; }
  });
  placeQ.addEventListener("blur", () => setTimeout(() => { placeList.hidden = true; }, 150));

  const showError = (m) => { errBox.textContent = m; errBox.hidden = !m; if (m) errBox.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" }); };

  function gather() {
    const d = form.date.value; if (!/^\d{4}-\d\d-\d\d$/.test(d)) return { error: U.errDate };
    const [year, month, day] = d.split("-");
    const mode = form.timeMode.value;
    const f = { lang: U.lang, name: form.name.value.trim(), year, month: String(+month), day: String(+day), timeMode: mode, range: form.range.value, zodiac: form.zodiac.value, houses: form.houses.value };
    if (mode !== "unknown") { const t = form.time.value; if (!/^\d\d:\d\d/.test(t)) return { error: U.errTime }; f.hour = String(+t.slice(0, 2)); f.minute = String(+t.slice(3, 5)); }
    if (!placeId.value) return { error: U.errPlace };
    f.placeId = placeId.value;
    return f;
  }
  form.addEventListener("submit", (e) => { e.preventDefault(); const f = gather(); if (f.error) return showError(f.error); showError(""); make(f); });
  $("[data-bc-sample]").addEventListener("click", () => { showError(""); make({ lang: U.lang, sample: "1", name: U.sampleName, year: "1990", month: "6", day: "22", hour: "8", minute: "15", timeMode: "exact", zodiac: form.zodiac.value, houses: form.houses.value }); });

  async function make(f) {
    if (busy) return;
    busy = true; fields = f; history = [];
    result.hidden = false; result.innerHTML = `<div class="bc-stone"><p class="bc-wait">${U.calculating}</p></div>`;
    result.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    try {
      const r = await fetch("/birth-chart/chart", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(f) });
      const d = await r.json();
      if (!d.ok) { result.innerHTML = ""; result.hidden = true; busy = false; return showError(d.error || U.errMake); }
      render(d);
      busy = false;
      read();
    } catch { result.innerHTML = ""; result.hidden = true; busy = false; showError(U.errLost); }
  }

  // ---------- the wheel ----------
  function wheel(w) {
    const S = 600, C = 300, R1 = 288, R2 = 246, R3 = 206, R4 = 120;
    const base = w.asc != null ? w.asc : 0; // the Ascendant on the left, as astrologers draw it
    const ang = (lon) => (180 + (lon - base)) * Math.PI / 180; // counterclockwise from the left
    const pt = (lon, r) => [C + r * Math.cos(ang(lon)), C - r * Math.sin(ang(lon))];
    const line = (lon, r1, r2, cls) => { const [x1, y1] = pt(lon, r1), [x2, y2] = pt(lon, r2); return `<line class="${cls}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`; };
    let g = `<circle class="bc-w-ring" cx="${C}" cy="${C}" r="${R1}"/><circle class="bc-w-ring" cx="${C}" cy="${C}" r="${R2}"/><circle class="bc-w-ring" cx="${C}" cy="${C}" r="${R3}"/><circle class="bc-w-in" cx="${C}" cy="${C}" r="${R4}"/>`;
    for (let i = 0; i < 12; i++) {
      g += line(i * 30, R2, R1, "bc-w-tick");
      const [x, y] = pt(i * 30 + 15, (R1 + R2) / 2);
      g += `<text class="bc-w-sign el-${["fire", "earth", "air", "water"][i % 4]}" x="${x.toFixed(1)}" y="${(y + 7).toFixed(1)}" text-anchor="middle"><title>${N(SIGNS[i])}</title>${SG[i]}${T}</text>`;
    }
    for (let d = 0; d < 360; d += 5) g += line(d, R2, R2 - (d % 10 ? 4 : 7), "bc-w-deg");
    if (w.cusps) w.cusps.forEach((c, i) => {
      g += line(c, R4, R3, i % 3 === 0 ? "bc-w-angle" : "bc-w-cusp");
      const mid = c + (((w.cusps[(i + 1) % 12] - c) + 360) % 360) / 2, [x, y] = pt(mid, R4 + 14);
      g += `<a href="#h-${i + 1}"><text class="bc-w-hnum" x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle">${i + 1}<title>${U.houseT} ${i + 1}</title></text></a>`;
    });
    if (w.asc != null) { const [x, y] = pt(w.asc + 4, R3 - 52); g += `<text class="bc-w-axis" x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle">ASC</text>`; }
    if (w.mc != null) { const [x, y] = pt(w.mc - 5, R3 - 52); g += `<text class="bc-w-axis" x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle">MC</text>`; }
    // planets, spread apart where they crowd
    const ps = w.planets.slice().sort((a, b) => a.lon - b.lon).map((p) => ({ ...p, show: p.lon }));
    for (let pass = 0; pass < 6; pass++) for (let i = 0; i < ps.length; i++) {
      const a = ps[i], b = ps[(i + 1) % ps.length]; const gap = ((b.show - a.show) + 360) % 360;
      if (gap < 8 && ps.length > 1) { a.show -= (8 - gap) / 2; b.show += (8 - gap) / 2; }
    }
    const where = {};
    for (const p of ps) {
      where[p.name] = p.lon;
      g += line(p.lon, R3, R3 - 8, "bc-w-mark");
      const [x, y] = pt(p.show, R3 - 26);
      g += `<a href="#p-${slug(p.name)}" class="bc-w-planet"><text x="${x.toFixed(1)}" y="${(y + 8).toFixed(1)}" text-anchor="middle">${GLYPH[p.name] || "•"}${T}${p.retrograde ? '<tspan class="bc-w-r" dx="1" dy="-8">R</tspan>' : ""}<title>${esc(N(p.name))}${p.retrograde ? ` (${U.retroT})` : ""}</title></text></a>`;
    }
    for (const a of w.aspects) {
      if (a.aspect === "Conjunction" || where[a.a] == null || where[a.b] == null) continue;
      const [x1, y1] = pt(where[a.a], R4), [x2, y2] = pt(where[a.b], R4);
      g += `<line class="bc-w-asp asp-${a.aspect.toLowerCase()}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"><title>${esc(N(a.a))} ${esc(N(a.aspect))} ${esc(N(a.b))}</title></line>`;
    }
    return `<svg class="bc-wheel" viewBox="0 0 ${S} ${S}" role="img" aria-label="${U.wheelLabel}">${g}</svg>`;
  }

  // ---------- the report ----------
  function render(d) {
    const { meta, report: rp, notes, wheel: w } = d;
    const vedic = rp.tradition === "vedic";
    const orList = (l) => l.map(N).join(U.orJoin);
    const settings = [
      [U.born, `${meta.local} ${U.localTimeSuffix}${meta.timeMode === "approx" ? ` (±${meta.range} ${U.min})` : ""}`], [U.placeL, `${meta.place} (${meta.lat.toFixed(2)}°, ${meta.lon.toFixed(2)}°)`],
      [U.tz, `${meta.tz} · ${meta.offset}${meta.ambiguous ? ` · ${fill(U.occurrence, { n: meta.occurrence })}` : ""}`], [U.ut, meta.utc.replace("T", " ").slice(0, 16)],
      [U.zodiac, meta.zodiac], [U.housesL, meta.houseSystem], [U.node, U.meanNode], [U.orbs, meta.orbs], [U.calc, meta.engine],
    ];
    const big = (label, x, extra = "") => x ? `<div class="bc-big"><p class="bc-big-l">${label}</p><p class="bc-big-s">${SG[SIGNS.indexOf(x.sign)] || ""}${T} ${esc(x.uncertainSigns ? orList(x.uncertainSigns) : x.uncertain ? orList(x.uncertain) : N(x.sign))}${vedic && x.rashi && !x.uncertainSigns && !x.uncertain ? ` <small>(${esc(x.rashi)})</small>` : ""}</p><p class="fine">${esc(x.degree)}${x.house ? ` · ${houseL(x.house)}` : ""}${extra}</p></div>` : "";
    const planetCards = rp.planets.map((p) => `<article class="bc-card" id="p-${slug(p.name)}"><h4>${GLYPH[p.name]}${T} ${esc(N(p.name))} ${U.inW} ${esc(p.uncertainSigns ? orList(p.uncertainSigns) : N(p.sign))}${vedic && p.rashi ? ` (${esc(p.rashi)})` : ""}${p.house ? `، ${houseL(p.house)}`.replace("،", U.comma) : ""}${p.retrograde ? ` <span class="bc-r" title="${U.retroT}">${U.R}</span>` : ""}</h4>
<p>${esc(p.reading)}</p><p>${esc(p.meaning)}</p><p>${esc(p.signText)}</p>${p.houseText ? `<p>${esc(p.houseText)}</p>` : ""}
${p.uncertainHouses ? `<p class="bc-unc">${U.uncertainHouse} ${p.uncertainHouses.map(houseL).join(U.orJoin)}.</p>` : ""}
${p.aspects.length ? `<p class="fine"><b>${U.aspectsL}:</b> ${esc(p.aspects.join(" · "))}</p>` : ""}
<p class="fine bc-calc">${esc(p.calc)}${p.retrograde ? " " + U.retroNote : ""}</p></article>`).join("");
    const angleCards = rp.angles.map((a) => `<article class="bc-card" id="p-${slug(a.name)}"><h4>${esc(N(a.name))} ${U.inW} ${esc(a.uncertain ? orList(a.uncertain) : N(a.sign))} <small class="fine">${U.chartAngle}</small></h4><p>${esc(a.text)}</p><p>${esc(a.signText)}</p><p class="fine bc-calc">${esc(a.degree)}</p></article>`).join("");
    const housesTable = rp.houses.length ? `<table class="bc-table"><caption>${U.twelve} (${esc(meta.houseSystem)})</caption><thead><tr><th>${U.houseH}</th><th>${U.beginsIn}</th><th>${U.planets}</th><th>${U.area}</th></tr></thead><tbody>${rp.houses.map((h) => `<tr id="h-${h.house}"><td>${h.house}</td><td>${esc(h.text)}</td><td>${h.planets.length ? h.planets.map((n) => `<a href="#p-${slug(n)}">${esc(N(n))}</a>`).join(U.comma + " ") : `<span class="fine">${U.empty}</span>`}</td><td>${esc(h.themes)}</td></tr>`).join("")}</tbody></table><p class="fine">${U.emptyNote}</p>` : `<p class="fine">${U.noHouses}</p>`;
    const aspRows = (list) => list.map((a, i) => `<tr id="a-${i}"><td><a href="#p-${slug(a.a)}">${esc(N(a.a))}</a></td><td>${a.glyph}${T} ${esc(N(a.aspect))}</td><td><a href="#p-${slug(a.b)}">${esc(N(a.b))}</a></td><td>${a.separation.toFixed(1)}°</td><td>${a.orb.toFixed(1)}° ${U.of} ${a.maxOrb}°</td><td>${a.holds === "some" ? `<span class="bc-unc">${U.mayChange}</span>` : ""}</td></tr><tr class="bc-asp-text"><td colspan="6">${esc(a.text)}</td></tr>`).join("");
    const aspects = rp.aspects.length ? `<table class="bc-table" data-bc-aspects><caption>${U.major} <button type="button" class="bc-sort" data-bc-sort>${U.sortTight}</button></caption><thead><tr><th>${U.placementH}</th><th>${U.aspectH}</th><th>${U.placementH}</th><th>${U.angleH}</th><th>${U.orbH}</th><th></th></tr></thead><tbody>${aspRows(rp.aspects)}</tbody></table><p class="fine">${U.orbNote} ${U.orbsUsed} ${esc(meta.orbs)}.</p>` : `<p>${U.noAspects}</p>`;
    const lord = (x) => esc(x.lordAr || N(x.lord));
    const vedicPart = vedic ? `<h3 id="nakshatras">${U.nakT}</h3><table class="bc-table"><thead><tr><th>${U.planetH}</th><th>${U.nakH}</th><th>${U.pada}</th><th>${U.ruler}</th><th>${U.deity}</th><th>${U.qualities}</th></tr></thead><tbody>${rp.nakshatras.map((n) => `<tr><td>${esc(N(n.planet))}</td><td>${esc(n.nakshatra)}</td><td>${n.pada}</td><td>${esc(n.ruler)}</td><td>${esc(n.deity)}${n.symbol ? "; " + esc(n.symbol) : ""}</td><td>${esc(n.quality)}</td></tr>`).join("")}</tbody></table>${rp.lagnaNakshatra ? `<p>${U.lagnaNak} <b>${esc(rp.lagnaNakshatra)}</b>.</p>` : ""}
<h3 id="dashas">${U.dashaT}</h3><p class="fine">${U.dashaNote}${meta.timeMode !== "exact" ? " " + U.dashaShift : ""}</p><ol class="bc-dashas">${rp.dashas.map((x) => `<li class="${x.current ? "is-now" : ""}"><b>${lord(x)}</b> ${x.start} ${U.to} ${x.end}${x.current ? ` · <b>${U.now}</b>` : ""}<br><span class="fine">${esc(x.meaning)}</span>${x.current ? `<details open><summary>${U.subs}</summary><ul>${x.subs.map((s) => `<li class="${s.current ? "is-now" : ""}">${lord(s)}: ${s.start} ${U.to} ${s.end}${s.current ? ` · ${U.now}` : ""}</li>`).join("")}</ul></details>` : ""}</li>`).join("")}</ol>` : "";
    const themes = rp.themes.map((t) => `<li><b>${esc(t.title)}.</b> ${esc(t.text)} ${t.refs.map((n) => `<a href="#p-${slug(n)}">${esc(N(n))}</a>`).join(" · ")}</li>`).join("");
    const ambiguity = meta.ambiguous ? `<div class="bc-stone bc-notes"><p>${U.twiceA} ${meta.occurrence === 2 ? U.second : U.first}.</p><button type="button" class="btn stone-btn" data-bc-other>${U.useOther}</button></div>` : "";
    result.innerHTML = `<div class="bc-stone bc-head"><h2>${esc(meta.name || U.yourChart)}</h2>
<dl class="bc-settings">${settings.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
${notes.length ? `<ul class="bc-notes">${notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : ""}
<p class="bc-line">${esc(d.line)}</p>
<div class="tr-actions"><button type="button" class="btn stone-btn" data-bc-print>${U.print}</button></div></div>
${ambiguity}
<div class="bc-stone bc-wheel-wrap">${wheel(w)}<p class="fine">${U.tapNote}${w.asc == null ? " " + U.noAsc : ""}</p></div>
<div class="bc-stone"><h3>${U.start}</h3><div class="bc-bigs">${big(U.sun, rp.bigThree.sun)}${big(U.moon, rp.bigThree.moon)}${rp.bigThree.rising ? big(U.rising, rp.bigThree.rising) : `<div class="bc-big"><p class="bc-big-l">${U.rising}</p><p class="fine">${U.needsTime}</p></div>`}</div></div>
<div class="bc-stone bc-reading"><h3>${U.readingT}</h3><div class="tr-text" data-bc-text></div><p class="tr-note" data-bc-note hidden></p>
<div class="tr-feedback" data-bc-feedback hidden><span>${U.spoke}</span><button type="button" class="btn stone-btn" data-bc-felt="yes">${U.felt}</button><button type="button" class="btn stone-btn" data-bc-felt="no">${U.notQuite}</button></div>
<div class="tr-more" data-bc-more hidden><p class="tr-engrave">${U.askChart}</p><div data-bc-qa aria-live="polite"></div>
<form data-bc-ask><label for="bc-ask-q" class="sr-only">${U.askChart}</label><textarea id="bc-ask-q" rows="2" maxlength="400" placeholder="${esc(U.askPh)}${vedic ? " " + esc(U.askDasha) : ""}"></textarea>
<div class="tr-actions"><button type="submit" class="btn stone-btn stone-btn-glow">${U.ask}</button></div><p class="fine" data-bc-left>${U.left3}</p></form></div></div>
<div class="bc-stone"><h3>${U.themes}</h3><ul class="bc-themes">${themes || `<li>${U.noTheme}</li>`}</ul><p>${esc(rp.balance.text)}</p></div>
<div class="bc-stone"><h3>${U.everyPlanet}</h3><p class="fine">${U.everyNote}</p>
<table class="bc-table"><caption>${U.allPlacements}</caption><thead><tr><th>${U.planetH}</th><th>${U.signDeg}</th><th>${U.houseH}</th><th></th></tr></thead><tbody>${rp.planets.map((p) => `<tr><td><a href="#p-${slug(p.name)}">${GLYPH[p.name]}${T} ${esc(N(p.name))}</a></td><td>${esc(p.degree)}${p.uncertainSigns ? ` <span class="bc-unc">${U.orW} ${esc(p.uncertainSigns.filter((s) => s !== p.sign).map(N).join(U.comma + " "))}</span>` : ""}</td><td>${p.house || "–"}${p.uncertainHouses ? ' <span class="bc-unc">?</span>' : ""}</td><td>${p.retrograde ? U.R : ""}</td></tr>`).join("")}${rp.angles.map((a) => `<tr><td><a href="#p-${slug(a.name)}">${esc(N(a.name))}</a></td><td>${esc(a.degree)}${a.uncertain ? ` <span class="bc-unc">${U.could} ${esc(orList(a.uncertain))}</span>` : ""}</td><td>${U.angle}</td><td></td></tr>`).join("")}</tbody></table>
${planetCards}${angleCards}</div>
<div class="bc-stone"><h3>${U.twelve}</h3>${housesTable}</div>
<div class="bc-stone"><h3>${U.aspectsT}</h3>${aspects}</div>
${vedic ? `<div class="bc-stone">${vedicPart}</div>` : ""}`;
    // Wide tables scroll inside their own box on phones.
    result.querySelectorAll("table.bc-table").forEach((t) => { const box = document.createElement("div"); box.className = "bc-scroll"; t.replaceWith(box); box.appendChild(t); });
    result.querySelector("[data-bc-print]").addEventListener("click", () => window.print());
    const other = result.querySelector("[data-bc-other]"); if (other) other.addEventListener("click", () => make({ ...fields, occurrence: meta.occurrence === 2 ? "1" : "2" }));
    const sort = result.querySelector("[data-bc-sort]");
    if (sort) { let byOrb = true; sort.addEventListener("click", () => { byOrb = !byOrb; const list = rp.aspects.slice().sort((a, b) => byOrb ? a.orb - b.orb : (a.a + a.b).localeCompare(b.a + b.b)); result.querySelector("[data-bc-aspects] tbody").innerHTML = aspRows(list); sort.textContent = byOrb ? U.sortTight : U.sortPlanet; }); }
    result.querySelector("[data-bc-feedback]").addEventListener("click", (e) => { const b = e.target.closest("[data-bc-felt]"); if (!b) return; fetch("/birth-chart/feedback", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ felt: b.dataset.bcFelt }) }).catch(() => {}); e.currentTarget.innerHTML = `<span>${U.thanks}</span>`; });
    result.querySelector("[data-bc-ask]").addEventListener("submit", ask);
  }

  async function streamInto(url, body, out, onDone) {
    let text = "";
    const show = () => { out.innerHTML = text.split(/\n{2,}/).map((p) => `<p>${esc(p.trim())}</p>`).join(""); };
    out.classList.add("waiting");
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
      if (!r.ok) { let m = U.errAsk; try { m = (await r.json()).error || m; } catch {} text = m; show(); return text; }
      const reader = r.body.getReader(), dec = new TextDecoder(); let buf = "";
      for (;;) {
        const { value, done } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true }); let nl;
        while ((nl = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, nl); buf = buf.slice(nl + 1); let e; try { e = JSON.parse(line); } catch { continue; } if (e.type === "text") { out.classList.remove("waiting"); text += e.text; show(); } else if (onDone) onDone(e); }
      }
    } catch { text = text || U.errLine; show(); }
    finally { out.classList.remove("waiting"); }
    return text;
  }
  async function read() {
    const out = result.querySelector("[data-bc-text]");
    busy = true;
    await streamInto("/birth-chart/read", fields, out, (e) => {
      if (e.type === "note") { const n = result.querySelector("[data-bc-note]"); n.textContent = e.text; n.hidden = false; }
      if (e.type === "done") { result.querySelector("[data-bc-feedback]").hidden = false; if (!e.plain) result.querySelector("[data-bc-more]").hidden = false; }
    });
    busy = false;
  }
  async function ask(e) {
    e.preventDefault();
    const box = e.currentTarget.querySelector("textarea"), q = box.value.trim(), left = result.querySelector("[data-bc-left]");
    if (!q || busy || history.length >= 3) return;
    busy = true; box.value = "";
    const item = document.createElement("div"); item.className = "tr-qa-item";
    item.innerHTML = `<p class="tr-qa-q">${esc(q)}</p><div class="tr-text tr-qa-a"></div>`;
    result.querySelector("[data-bc-qa]").appendChild(item);
    const a = await streamInto("/birth-chart/ask", { ...fields, question: q, history: JSON.stringify(history) }, item.querySelector(".tr-qa-a"));
    history.push({ q, a });
    busy = false;
    const n = 3 - history.length;
    left.textContent = n > 0 ? fill(U.leftN, { n, s: n === 1 ? "" : "s" }) : U.leftNone;
    if (n <= 0) { box.disabled = true; e.currentTarget.querySelector("button").disabled = true; }
  }
})();
