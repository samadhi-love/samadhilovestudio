// Samadhi's own teaching for any tarot card (Dec 10, 2026). He writes it on /owner/tarot-teachings;
// the AI reader weaves it into readings where that card appears. Stored in the site's storage.
import { DECK } from "../tarot.js";

const KEY = "tarot/samadhi-teachings.json";
let cache = null, cachedAt = 0;
export async function loadTeachings(store) {
  if (!store) return {};
  if (cache && Date.now() - cachedAt < 60_000) return cache;
  try { const b = await store.getBytes(KEY); cache = b ? JSON.parse(String(b)) : {}; } catch { cache = cache || {}; }
  cachedAt = Date.now();
  return cache;
}
export async function saveTeachings(store, fields) {
  const out = {};
  for (const c of DECK) {
    const v = String((Array.isArray(fields["t-" + c.id]) ? fields["t-" + c.id][0] : fields["t-" + c.id]) || "").replace(/\s+/g, " ").trim().slice(0, 600);
    if (v) out[c.id] = v;
  }
  await store.putBytes(KEY, Buffer.from(JSON.stringify(out)));
  cache = out; cachedAt = Date.now();
  return Object.keys(out).length;
}
const esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export async function teachingsPage({ store, shell, message = "" }) {
  const t = await loadTeachings(store);
  const group = (title, cards) => `<details${title === "Major Arcana" ? " open" : ""}><summary><b>${title}</b> (${cards.filter((c) => t[c.id]).length} of ${cards.length} written)</summary>${cards.map((c) => `<p><label for="t-${c.id}"><b>${esc(c.name)}</b> <span class="fine">${esc(c.keywords.upright.slice(0, 3).join(" · "))}</span></label><br><textarea id="t-${c.id}" name="t-${c.id}" rows="2" maxlength="600" style="width:100%">${esc(t[c.id] || "")}</textarea></p>`).join("")}</details>`;
  const suits = ["wands", "cups", "swords", "pentacles"];
  return shell("Your tarot teachings", `<h1>Your teaching for each card</h1>${message ? `<p class="owner-note" role="status">${esc(message)}</p>` : ""}
<p>Write a line or two of your own wisdom for any card. Whenever that card appears in a reading, the AI reader weaves your teaching in, in your spirit. Leave a card empty to let the tradition speak alone. Up to 600 letters each.</p>
<form method="post" action="/owner/tarot-teachings">
${group("Major Arcana", DECK.filter((c) => c.arcana === "major"))}
${suits.map((s) => group(s[0].toUpperCase() + s.slice(1), DECK.filter((c) => c.suit === s))).join("")}
<p><button class="btn btn-gold" type="submit">Save my teachings</button></p></form>
<p><a href="/owner">Back to the owner page</a></p>`);
}
