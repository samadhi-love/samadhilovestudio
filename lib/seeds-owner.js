// The 365 Seeds of Light manager (owner area only, Samadhi, Dec 17 2026): see every seed, hide one, move it to
// another day (the two swap), fix its words, replace its picture, or add new seeds after the year.
// Nothing here deletes anything: a hidden seed is only hidden, a replaced picture can be put back.
import { readBody, parseForm, one } from "./forms.js";
import { loadSeedChanges, allSeeds, seedImage, seedDay, setHidden, moveSeed, editWords, replacePicture, restorePicture, addSeed, saveSeedPicture, lastDate, addDays } from "./seeds.js";
import { dateEn } from "./seeds-page.js";

const e = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const note = (t, kind = "ok") => (t ? `<p class="owner-note ${kind}" role="status">${e(t)}</p>` : "");
const STYLE = `<style>.so-item{display:grid;grid-template-columns:96px 1fr;gap:12px;align-items:start;padding:12px 0;border-bottom:1px solid rgba(201,168,106,.25)}
.so-item img{width:96px;height:96px;object-fit:cover;border-radius:10px;border:1px solid rgba(201,168,106,.5)}.so-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px}
.so-row input[type=date]{color-scheme:dark}.so-badge{display:inline-block;border-radius:999px;padding:1px 9px;font-size:.8rem;margin-inline-end:6px;border:1px solid currentColor}
.so-live{color:#9fd59f}.so-soon{color:#e0b25a}.so-hid{color:#e08a7a}.so-res{color:#9fb8e0}.so-month>summary{cursor:pointer;font-weight:600;padding:10px 0;font-size:1.05rem}
.so-words textarea{width:100%}.so-pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media(max-width:700px){.so-pair{grid-template-columns:1fr}.so-item{grid-template-columns:64px 1fr}.so-item img{width:64px;height:64px}}</style>`;

function item(s, day) {
  const state = s.hidden ? `<span class="so-badge so-hid">hidden</span>` : !s.date ? `<span class="so-badge so-res">reserve</span>`
    : s.date <= day ? `<span class="so-badge so-live">shown</span>` : `<span class="so-badge so-soon">appears ${e(s.date)}</span>`;
  return `<div class="so-item" id="${e(s.key)}"><a href="${e(seedImage(s))}" target="_blank" rel="noopener"><img src="${e(seedImage(s, true))}" alt="" loading="lazy"></a><div>
<div>${state}${s.n ? `<b>Seed ${String(s.n).padStart(3, "0")}</b> · ` : ""}${s.date ? e(dateEn(s.date)) : "No day yet"}${s.remake ? ` <span class="so-badge so-soon">picture to remake</span>` : ""}${s.art ? ` <span class="so-badge so-res">your new picture</span>` : ""}</div>
<div>${e(s.en)}</div><div dir="rtl" lang="ar">${e(s.ar)}</div>
<div class="so-row">
<form method="post" action="/owner/seeds/hide"><input type="hidden" name="key" value="${e(s.key)}"><input type="hidden" name="hidden" value="${s.hidden ? "0" : "1"}"><button class="btn btn-ghost" type="submit">${s.hidden ? "Show again" : "Hide"}</button></form>
<form method="post" action="/owner/seeds/move" class="so-row"><input type="hidden" name="key" value="${e(s.key)}"><input type="date" name="date" value="${e(s.date || "")}"><button class="btn btn-ghost" type="submit">Move to this day</button></form>
${s.date ? `<a class="btn btn-ghost" href="/well-of-wisdom/seeds/${e(s.date)}">View</a>` : ""}</div>
<details class="so-words"><summary>Fix the words or the picture</summary>
<form method="post" action="/owner/seeds/words" class="owner-form"><input type="hidden" name="key" value="${e(s.key)}"><div class="so-pair"><label>English<textarea name="en" rows="3">${e(s.en)}</textarea></label><label>العربية<textarea name="ar" rows="3" dir="rtl" lang="ar">${e(s.ar)}</textarea></label></div><button class="btn btn-gold" type="submit">Save the words</button></form>
<form method="post" action="/owner/seeds/picture" enctype="multipart/form-data" class="so-row"><input type="hidden" name="key" value="${e(s.key)}"><input type="file" name="file" accept="image/jpeg,image/png,image/webp" required><button class="btn btn-teal" type="submit">Replace the picture</button></form>
${s.art ? `<form method="post" action="/owner/seeds/restore"><input type="hidden" name="key" value="${e(s.key)}"><button class="btn btn-ghost" type="submit">Put the original picture back</button></form>` : ""}
</details></div></div>`;
}

function listPage(message) {
  const day = seedDay(), list = allSeeds();
  const shown = list.filter((s) => s.date && s.date <= day && !s.hidden).length;
  const months = new Map();
  for (const s of list) { const m = s.date ? s.date.slice(0, 7) : "reserve"; if (!months.has(m)) months.set(m, []); months.get(m).push(s); }
  const thisMonth = day.slice(0, 7);
  const groups = [...months].map(([m, items]) => {
    const name = m === "reserve" ? "Reserve (no day yet)" : new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(m + "-15T12:00:00Z"));
    return `<details class="so-month"${m === thisMonth || m === "reserve" ? " open" : ""}><summary>${e(name)} · ${items.length} seed${items.length === 1 ? "" : "s"}</summary>${items.map((s) => item(s, day)).join("")}</details>`;
  }).join("");
  const next = addDays(lastDate() || day, 1);
  return `${STYLE}<h1>365 Seeds of Light</h1>${note(message)}
<p>${shown} seed${shown === 1 ? " is" : "s are"} showing now; ${list.filter((s) => s.date > day).length} are waiting for their day and appear by themselves (New York time). Visitors never see a seed before its day. <a href="/well-of-wisdom/seeds">Open the seeds page</a></p>
<p>Moving a seed to a day another seed already has swaps the two. "Move" with an empty date puts a seed in the reserve.</p>
<details class="so-month"><summary>Add a new seed</summary>
<form method="post" action="/owner/seeds/add" enctype="multipart/form-data" class="owner-form"><label>Picture<input type="file" name="file" accept="image/jpeg,image/png,image/webp" required></label>
<div class="so-pair"><label>English saying<textarea name="en" rows="3" required></textarea></label><label>العربية<textarea name="ar" rows="3" dir="rtl" lang="ar"></textarea></label></div>
<label>Day (leave empty for the day after the last seed, ${e(next)})<input type="date" name="date"></label><button class="btn btn-gold" type="submit">Add the seed</button></form></details>
${groups}`;
}

export async function handleSeedsOwner(req, res, pathname, params, { html, go, shell }) {
  const page = (title, body, status = 200) => html(status, shell(title, body));
  const back = (msg, key = "") => go(`/owner/seeds?done=${encodeURIComponent(msg)}${key ? "#" + encodeURIComponent(key) : ""}`);
  await loadSeedChanges({ force: true });
  if (req.method !== "POST") return pathname === "/owner/seeds" ? page("365 Seeds of Light", listPage(params.get("done") || "")) : go("/owner/seeds");
  let form;
  try { form = parseForm(req.headers["content-type"], await readBody(req, 16 * 1024 * 1024)); }
  catch { return page("Too large", `<h1>That picture was too large</h1><p>Please send pictures up to 15 MB.</p><p><a href="/owner/seeds">Back</a></p>`, 413); }
  const f = Object.fromEntries(Object.entries(form.fields).map(([k, v]) => [k, one(v)]));
  const key = String(f.key || "");
  try {
    if (pathname === "/owner/seeds/hide") { await setHidden(key, f.hidden === "1"); return back(f.hidden === "1" ? "Hidden from visitors." : "Showing again.", key); }
    if (pathname === "/owner/seeds/move") { const swapped = await moveSeed(key, String(f.date || "")); return back(`Moved${f.date ? " to " + f.date : " to the reserve"}. ${swapped || ""}`.trim(), key); }
    if (pathname === "/owner/seeds/words") { await editWords(key, f.en, f.ar); return back("The words are saved.", key); }
    if (pathname === "/owner/seeds/restore") { await restorePicture(key); return back("The original picture is back.", key); }
    if (pathname === "/owner/seeds/picture" || pathname === "/owner/seeds/add") {
      const file = form.files.file?.[0];
      if (!file) return back("Choose a picture first.", key);
      const saved = await saveSeedPicture(file.bytes, file.filename);
      if (pathname === "/owner/seeds/picture") { await replacePicture(key, saved); return back("The new picture is saved.", key); }
      const day = await addSeed({ en: f.en, ar: f.ar, date: f.date, file: saved });
      return back(`The new seed is saved for ${day}.`);
    }
  } catch (err) { return back(err.message || "That did not work. Please try again.", key); }
  return go("/owner/seeds");
}
