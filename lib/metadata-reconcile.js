// Fingerprints are an import cursor, not data copies. They distinguish a late
// legacy upload from unchanged JSON that must not resurrect a database deletion.
import { documents, recordVersion } from "./metadata.js";
import { DEFAULT_SOCIALS } from "./social.js";

export const socialDefaultsMap = () => Object.fromEntries(DEFAULT_SOCIALS.map(({ name, url }) => [name, url]));
export const effectiveLegacy = (key, value) => key === "site/links.json" ? { ...socialDefaultsMap(), ...value } : value;
const idOf = (key, row) => key === "site/song-share-limits.json" ? row.key : row.id;
const headerOf = (key, value) => Array.isArray(value) ? {} : Object.fromEntries(Object.entries(value).filter(([field]) => !Object.hasOwn(documents[key].lists, field)));
const hashes = (value) => Object.fromEntries(Object.entries(value).map(([key, v]) => [key, recordVersion(v)]));

export function legacyFingerprints(key, rawValue) {
  const value = effectiveLegacy(key, rawValue), spec = documents[key];
  if (spec.map) return { v: 1, fields: hashes(value) };
  return { v: 1, header: hashes(headerOf(key, value)), lists: Object.fromEntries(Object.keys(spec.lists).map((field) => {
    const rows = field === "$array" ? value : value[field];
    return [field, { order: rows.map((r) => idOf(key, r)), rows: Object.fromEntries(rows.map((r) => [idOf(key, r), recordVersion(r)])) }];
  })) };
}
function conflict(key, field) {
  throw new Error(`Legacy import conflict in ${key} (${field}). Both sources changed, or the original cursor is unavailable. Startup stopped without overwriting data; reconcile before publishing.`);
}
function mergeFields(key, current, incoming, previous) {
  const next = structuredClone(current);
  for (const [field, value] of Object.entries(incoming)) {
    const hash = recordVersion(value), baseline = Object.hasOwn(previous, field) ? previous[field] : undefined;
    if (hash === baseline || Object.hasOwn(current, field) && recordVersion(current[field]) === hash) continue;
    if (Object.hasOwn(current, field) ? recordVersion(current[field]) !== baseline : baseline !== undefined) conflict(key, field);
    Object.defineProperty(next, field, { value: structuredClone(value), enumerable: true, configurable: true, writable: true });
  }
  // Source removals never delete database data. Explicit SQL edits/deletions
  // remain authoritative when the old source has not changed.
  return next;
}
export function reconcileLegacy(key, currentValue, rawValue, baseline) {
  if (baseline?.v !== 1) conflict(key, "missing import cursor");
  const spec = documents[key], incoming = effectiveLegacy(key, rawValue);
  const current = key === "site/links.json" ? effectiveLegacy(key, currentValue) : currentValue;
  if (spec.map) return mergeFields(key, current, incoming, baseline.fields);
  const next = mergeFields(key, headerOf(key, current), headerOf(key, incoming), baseline.header);
  for (const field of Object.keys(spec.lists)) {
    const oldRows = field === "$array" ? current : current[field];
    const rawRows = field === "$array" ? incoming : incoming[field];
    const old = new Map(oldRows.map((r) => [idOf(key, r), r]));
    const merged = new Map(old);
    const previous = baseline.lists[field];
    for (const row of rawRows) {
      const id = idOf(key, row), hash = recordVersion(row), before = Object.hasOwn(previous.rows, id) ? previous.rows[id] : undefined;
      if (hash === before || old.has(id) && recordVersion(old.get(id)) === hash) continue;
      if (old.has(id) ? recordVersion(old.get(id)) !== before : before !== undefined) conflict(key, `${field}/${id}`);
      merged.set(id, structuredClone(row));
    }
    const rawOrder = rawRows.map((r) => idOf(key, r));
    const dbOrder = oldRows.map((r) => idOf(key, r));
    const baseIds = new Set(previous.order), rawIds = new Set(rawOrder), dbIds = new Set(dbOrder);
    const common = previous.order.filter((id) => rawIds.has(id) && dbIds.has(id));
    const commonIds = new Set(common);
    const rawCommon = rawOrder.filter((id) => commonIds.has(id)), dbCommon = dbOrder.filter((id) => commonIds.has(id));
    const rawReordered = recordVersion(rawCommon) !== recordVersion(common);
    if (rawReordered && recordVersion(dbCommon) !== recordVersion(common) && recordVersion(dbCommon) !== recordVersion(rawCommon)) conflict(key, `${field}/order`);
    // Honor the legacy ordering while the database order is untouched. If
    // independent DB additions exist, retain their placement unless legacy
    // ordering also changed (then require a human rather than moving songs).
    if (rawReordered && dbOrder.some((id) => !baseIds.has(id))) conflict(key, `${field}/independent order changes`);
    const followLegacy = rawReordered || previous.order.every((id) => rawIds.has(id)) && recordVersion(dbOrder) === recordVersion(previous.order);
    const order = followLegacy
      ? [...rawOrder.filter((id) => merged.has(id)), ...dbOrder.filter((id) => !rawIds.has(id))]
      : [...dbOrder, ...rawOrder.filter((id) => !old.has(id) && merged.has(id))];
    const rows = order.map((id) => merged.get(id));
    if (field === "$array") return rows;
    next[field] = rows;
  }
  return next;
}
