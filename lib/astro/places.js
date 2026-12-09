// Birthplace search, entirely on this server: no birthplace ever goes to an outside service.
// Data: GeoNames cities of 1,000+ people (CC BY 4.0, via all-the-cities), time zones by tz-lookup (CC0).
import { readFileSync } from "node:fs";
import { localToUtc, offsetAt, validZone } from "./engine.js";

let DATA = null;
const fold = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
function load() {
  if (DATA) return DATA;
  const raw = JSON.parse(readFileSync(new URL("./cities.json", import.meta.url), "utf8"));
  const regionName = new Intl.DisplayNames(["en"], { type: "region" });
  const country = (c) => { try { return regionName.of(c) || c; } catch { return c; } };
  DATA = {
    source: raw.source,
    rows: raw.cities.map(([name, cc, admin, lat, lon, pop, zi, alt], id) => ({ id, name, cc, admin, lat, lon, pop, tz: raw.zones[zi], key: fold(name), alts: alt ? alt.split("|").map(fold) : [], country: country(cc) })),
  };
  return DATA;
}
export const placeLabel = (p) => [p.name, p.cc === "US" ? p.admin : "", p.country].filter(Boolean).join(", ");
export function searchPlaces(q, limit = 8) {
  const query = fold(q);
  if (query.length < 2) return [];
  const { rows } = load();
  const hits = [];
  for (const r of rows) {
    const exact = r.key === query || r.alts.includes(query);
    const starts = r.key.startsWith(query) || r.alts.some((a) => a.startsWith(query));
    const inLabel = !exact && !starts && query.includes(" ") && fold(placeLabel(r)).startsWith(query);
    if (exact || starts || inLabel) hits.push({ r, score: (exact ? 2e9 : 0) + r.pop });
    if (hits.length > 4000) break;
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit).map(({ r }) => ({ id: r.id, label: placeLabel(r), lat: r.lat, lon: r.lon, tz: r.tz, pop: r.pop }));
}
export function placeById(id) { const r = load().rows[Number(id)]; return r ? { id: r.id, label: placeLabel(r), lat: r.lat, lon: r.lon, tz: r.tz } : null; }
export const placesSource = () => load().source;

// Local birth time -> UTC, with the honest notes a reader needs.
// Before a zone adopted standard time, clocks kept the town's own Local Mean Time (LMT): we use the birthplace longitude.
export function resolveBirthTime({ year, month, day, hour, minute }, tz, lon) {
  if (!validZone(tz)) return { error: "That time zone is not known." };
  const notes = [];
  const probe = Date.UTC(year, month - 1, day, 12) - offsetAt(tz, Date.UTC(year, month - 1, day, 12)) * 60000;
  const zoneOff = offsetAt(tz, probe);
  const lmt = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "longOffset" }).formatToParts(new Date(probe)).find((p) => p.type === "timeZoneName")?.value || "";
  if (/\d:\d\d:\d\d/.test(lmt) || (year < 1930 && zoneOff % 15 !== 0)) {
    const offMin = lon * 4; // 4 minutes of time per degree of longitude
    const ms = Math.round(Date.UTC(year, month - 1, day, hour, minute) - offMin * 60000);
    notes.push("Your birth date falls before this place adopted a standard time zone, so the clock time is read as Local Mean Time for the birthplace's own longitude, as astrologers do.");
    return { options: [{ ms, offsetMinutes: +offMin.toFixed(2), label: "Local Mean Time" }], notes, lmt: true };
  }
  const options = localToUtc({ year, month, day, hour, minute }, tz);
  if (options.length === 0) return { options, notes: ["The clocks were moved forward at this place on this date, so this time never happened on the clock. Please check the birth record: it was probably one hour later in daylight time."], invalid: true };
  if (options.length === 2) notes.push("The clocks were moved back at this place on this date, so this time happened twice. Choose which one the birth record means: the first (daylight time) or the second (standard time).");
  if (year < 1970) notes.push("Time-zone records before 1970 are less complete in some places. If your chart looks different elsewhere, compare the UTC offset shown here.");
  return { options, notes };
}
