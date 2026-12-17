// THE ZODIAC FREQUENCY editor (owner area only, Samadhi, Dec 17 2026): every word, picture, song link, track order
// and publishing switch of the album, without programming. Nothing is deleted: a draft simply stays private.
import { readBody, parseForm, one } from "./forms.js";
import { loadZodiac, mutateZodiac, saveZodiacArt, deleteZodiacFiles, entryArt, wheelArt, songOf, ZODIAC_GENRE, STATUSES, datesText, monthNames } from "./zodiac.js";
import { SECTION_KEYS, SECTION_LABELS, ELEMENTS } from "./zodiac-content.js";
import { refreshSongs } from "./songs.js";
import { readDailyFor, saveDailyEdits, makeDaily, dailyProblem } from "./ai/zodiac-reader.js";
import { today } from "./ai/usage.js";

const e = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const note = (t, kind = "ok") => (t ? `<p class="owner-note ${kind}" role="status">${e(t)}</p>` : "");
const flat = (fields) => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, one(v)]));
const clean = (v, max = 6000) => String(v ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max);
const STYLE = `<style>.zo-pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}.zo-pair textarea,.zo-pair input{width:100%}.zo-show{font-weight:400;font-size:.9rem;display:flex;gap:6px;align-items:center;margin-top:4px}
.zo-field{border:1px solid rgba(201,168,106,.35);border-radius:12px;padding:12px;margin:0 0 14px}.zo-field>b{display:block;margin-bottom:8px}.zo-draft{color:#e0b25a;font-size:.85rem}
.zo-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.zo-thumb{width:88px;height:88px;object-fit:cover;border-radius:10px;border:1px solid rgba(201,168,106,.5)}
.zo-list li{display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap}@media(max-width:700px){.zo-pair{grid-template-columns:1fr}}</style>`;

// One English + Arabic text, each with its "show on the site" switch.
function pairField(name, label, f = {}, { area = true, rows = 3, hint = "" } = {}) {
  const box = (lang) => {
    const v = f[lang] || "", show = lang === "en" ? f.showEn : f.showAr;
    const attrs = `name="${name}_${lang}"${lang === "ar" ? ' dir="rtl" lang="ar"' : ' dir="auto"'}`;
    return `<label>${lang === "en" ? "English" : "العربية"}${area ? `<textarea ${attrs} rows="${rows}">${e(v)}</textarea>` : `<input ${attrs} value="${e(v)}">`}
<span class="zo-show"><input type="checkbox" name="${name}_show${lang === "en" ? "En" : "Ar"}" value="1"${show ? " checked" : ""}> Show on the site${v && !show ? ' <span class="zo-draft">(draft, hidden)</span>' : ""}</span></label>`;
  };
  return `<div class="zo-field"><b>${e(label)}</b>${hint ? `<small>${e(hint)}</small>` : ""}<div class="zo-pair">${box("en")}${box("ar")}</div></div>`;
}
const readPair = (fields, name, old = {}) => ({
  en: clean(fields[`${name}_en`] ?? old.en), ar: clean(fields[`${name}_ar`] ?? old.ar),
  showEn: fields[`${name}_showEn`] === "1", showAr: fields[`${name}_showAr`] === "1",
});

function listPage(data, songs, message) {
  const c = data.collection;
  const rows = data.entries.map((x, i) => {
    const s = songOf(x, songs), art = entryArt(x);
    const opts = Object.entries(STATUSES).map(([k, v]) => `<option value="${k}"${k === x.status ? " selected" : ""}>${e(v)}</option>`).join("");
    return `<li class="owner-item"><div class="zo-row">${art ? `<img class="zo-thumb" src="${e(art)}" alt="">` : ""}<div><span class="badge">${String(x.order).padStart(2, "0")} ${e(x.symbol || "✦")}</span>
<strong>${e(x.name.en)}</strong> <span dir="rtl" lang="ar">${e(x.name.ar)}</span><br><small>${e(x.song.en)} · ${s ? `song: “${e(s.title)}”` : "no song yet"}</small></div></div>
<div class="owner-actions"><form method="post" action="/owner/zodiac/status" class="zo-row"><input type="hidden" name="key" value="${e(x.key)}"><select name="status" aria-label="Status of ${e(x.name.en)}">${opts}</select><button type="submit">Set</button></form>
<form method="post" action="/owner/zodiac/move"><input type="hidden" name="key" value="${e(x.key)}"><input type="hidden" name="direction" value="up"><button type="submit"${i ? "" : " disabled"} aria-label="Move ${e(x.name.en)} up">Up</button></form>
<form method="post" action="/owner/zodiac/move"><input type="hidden" name="key" value="${e(x.key)}"><input type="hidden" name="direction" value="down"><button type="submit"${i < data.entries.length - 1 ? "" : " disabled"} aria-label="Move ${e(x.name.en)} down">Down</button></form>
<a class="btn btn-ghost" href="/owner/zodiac/edit?key=${e(x.key)}">Edit</a><a class="btn btn-ghost" href="/zodiac-frequency/${e(x.key)}" target="_blank" rel="noopener">Preview</a></div></li>`;
  }).join("");
  const wheel = wheelArt(c);
  return `${STYLE}<p><a href="/owner">← Back</a></p><h1>The Zodiac Frequency · تردد الأبراج</h1>${note(message)}
<p>The whole album is <b>${c.published ? "published" : "private (only you can see it)"}</b>. A sign shows to visitors only when the album is published <i>and</i> the sign is set to <i>Coming soon</i> or <i>Published</i>. A song plays only when its sign is <i>Published</i>; until then it also stays out of the Player.</p>
<p>To add a song: upload it on the <a href="/owner/songs/new">Songs page</a> into the section <b>${e(ZODIAC_GENRE.name)}</b> with the title from the plan (for example CATCH ME IF YOU CAN). It joins its sign by itself; you can also choose it in the sign's Edit page.</p>
<div class="owner-buttons"><a class="btn btn-ghost" href="/zodiac-frequency" target="_blank" rel="noopener">Preview (English)</a><a class="btn btn-ghost" href="/ar/zodiac-frequency" target="_blank" rel="noopener">Preview (العربية)</a>
<form method="post" action="/owner/zodiac/publish-all" data-song-confirm="Publish the album? Every sign with a song becomes Published, the others Coming soon."><button class="btn btn-gold" type="submit">Publish the complete album</button></form>
<form method="post" action="/owner/zodiac/album"><input type="hidden" name="published" value="${c.published ? "" : "1"}"><button class="btn btn-ghost" type="submit">${c.published ? "Take the album off the site" : "Publish the album page only"}</button></form></div>
<h2>AI readings</h2>
<p><b>Today's frequency</b>: one short message per sign, written by the site's AI each morning and shown to everyone. <b>Personal readings</b>: visitors ask about love, work, growth, family or their own question on each sign page. Both follow the album's rules (symbolism, no predictions, free will first) and count toward your AI spending limits.</p>
<div class="owner-buttons"><a class="btn btn-gold" href="/owner/zodiac/daily">Read or edit today's messages</a>
<form method="post" action="/owner/zodiac/ai"><input type="hidden" name="what" value="daily"><input type="hidden" name="on" value="${c.dailyOff ? "1" : ""}"><button class="btn btn-ghost" type="submit">${c.dailyOff ? "Turn daily messages on" : "Turn daily messages off"}</button></form>
<form method="post" action="/owner/zodiac/ai"><input type="hidden" name="what" value="readings"><input type="hidden" name="on" value="${c.readingsOff ? "1" : ""}"><button class="btn btn-ghost" type="submit">${c.readingsOff ? "Turn personal readings on" : "Turn personal readings off"}</button></form></div>
<h2>Signs and track order</h2><ul class="owner-list zo-list">${rows}</ul>
<h2>The wheel picture</h2><div class="zo-row">${wheel ? `<img class="zo-thumb" src="${e(wheel)}" alt="">` : "<small>None</small>"}
<form method="post" action="/owner/zodiac/art" enctype="multipart/form-data" class="zo-row"><input type="hidden" name="key" value="wheel"><input type="file" name="file" accept="image/jpeg,image/png,image/webp" required><button class="btn btn-teal" type="submit">Replace</button></form>
<form method="post" action="/owner/zodiac/art-reset"><input type="hidden" name="key" value="wheel"><button class="btn btn-ghost" type="submit">Use the built-in picture</button></form></div>
<h2>The album's words</h2>
<form method="post" action="/owner/zodiac/collection" class="owner-form">
${pairField("title", "Album title", c.title, { area: false })}${pairField("slogan", "Slogan", c.slogan, { area: false })}
${pairField("intro", "Introduction", c.intro, { rows: 8 })}${pairField("wisdom", "Signature wisdom", c.wisdom, { rows: 4, hint: "Always shown in both languages." })}
${pairField("note", "Note about astrology as symbolism", c.note, { rows: 4 })}
${pairField("finaleTitle", "Finale title", c.finaleTitle, { area: false })}${pairField("finaleLine", "Finale line", c.finaleLine, { area: false })}${pairField("finaleText", "Finale words", c.finaleText, { rows: 4 })}
<button class="btn btn-gold" type="submit">Save the album's words</button></form>`;
}

function editPage(x, songs, message) {
  const song = songOf(x, songs);
  const songOpts = `<option value="">Automatic: the song in “${e(ZODIAC_GENRE.name)}” titled ${e(x.song.en)}</option>` + songs.filter((s) => s.audio).map((s) => `<option value="${e(s.id)}"${s.id === x.songId ? " selected" : ""}>${e(s.title)}${s.genre === ZODIAC_GENRE.id ? " (Zodiac)" : ""}</option>`).join("");
  const months = monthNames("en").map((m, i) => [i + 1, m]);
  const md = (name, v) => `<select name="${name}_m">${months.map(([n, m]) => `<option value="${n}"${v && v[0] === n ? " selected" : ""}>${m}</option>`).join("")}</select><select name="${name}_d">${Array.from({ length: 31 }, (_, i) => `<option${v && v[1] === i + 1 ? " selected" : ""}>${i + 1}</option>`).join("")}</select>`;
  const art = entryArt(x);
  return `${STYLE}<p><a href="/owner/zodiac">← Back to the album</a></p><h1>${e(x.symbol || "✦")} ${e(x.name.en)} · <span dir="rtl" lang="ar">${e(x.name.ar)}</span></h1>${note(message, /saved|uploaded|back/i.test(message) ? "ok" : "warn")}
<p><a href="/zodiac-frequency/${e(x.key)}" target="_blank" rel="noopener">Preview in English</a> · <a href="/ar/zodiac-frequency/${e(x.key)}" target="_blank" rel="noopener">Preview in Arabic</a>${song ? ` · Song now: “${e(song.title)}”` : " · No song yet"}</p>
<h2>Picture</h2><div class="zo-row">${art ? `<img class="zo-thumb" src="${e(art)}" alt="">` : "<small>No picture (the symbol shows instead)</small>"}
<form method="post" action="/owner/zodiac/art" enctype="multipart/form-data" class="zo-row"><input type="hidden" name="key" value="${e(x.key)}"><input type="file" name="file" accept="image/jpeg,image/png,image/webp" required><button class="btn btn-teal" type="submit">${art ? "Replace" : "Upload"}</button></form>
<form method="post" action="/owner/zodiac/art-reset"><input type="hidden" name="key" value="${e(x.key)}"><button class="btn btn-ghost" type="submit">Use the built-in picture</button></form></div>
<form method="post" action="/owner/zodiac/save" class="owner-form"><input type="hidden" name="key" value="${e(x.key)}">
<div class="zo-pair"><label>Status<select name="status">${Object.entries(STATUSES).map(([k, v]) => `<option value="${k}"${k === x.status ? " selected" : ""}>${e(v)}</option>`).join("")}</select></label>
<label>Song from your Player<select name="songId">${songOpts}</select></label></div>
${x.kind === "sign" ? `<div class="zo-pair"><label>Element<select name="element">${Object.entries(ELEMENTS).map(([k, v]) => `<option value="${k}"${k === x.element ? " selected" : ""}>${v.en} · ${v.ar}</option>`).join("")}</select></label>
<label>Symbol<input name="symbol" value="${e(x.symbol)}" maxlength="4"></label></div>
<div class="zo-pair"><label>From ${md("from", x.from)}</label><label>To ${md("to", x.to)}</label></div><p><small>Shown as: ${e(datesText(x))}</small></p>` : ""}
${pairField("name", "Name", x.name, { area: false })}${pairField("song", "Song title", x.song, { area: false, hint: "Song titles stay in English on both pages unless you add an Arabic one." })}
${pairField("musical", "Musical identity", x.musical, { rows: 2 })}${pairField("themes", "Personality themes", x.themes, { rows: 2 })}
${SECTION_KEYS.map((k) => pairField("sec_" + k, `${SECTION_LABELS[k][0]} · ${SECTION_LABELS[k][1]}`, x.sections?.[k], { rows: 4 })).join("")}
${pairField("quote", "Wisdom quotation (yours)", x.quote, { rows: 3 })}
<label>Link to a related teaching on this site <small>(for example /teachings/ego; optional)</small><input name="teaching" value="${e(x.teaching || "")}" pattern="/[A-Za-z0-9/?=&#-]*"></label>
<p><small>Lyrics come from the song itself: edit them on the song's page in Songs.</small></p>
<button class="btn btn-gold" type="submit">Save</button></form>
<p><small>Visual idea for this sign (for Grok): ${e(x.visual || "")}</small></p>`;
}

export async function handleZodiacOwner(req, res, pathname, params, { html, go, shell }) {
  const page = (title, body, status = 200) => html(status, shell(title, body));
  const back = (msg, key) => go(`/owner/zodiac${key ? "/edit?key=" + encodeURIComponent(key) + "&" : "?"}done=${encodeURIComponent(msg)}`);
  const songs = (await refreshSongs({ force: true }).catch(() => ({ songs: [] }))).songs;
  if (req.method !== "POST") {
    const data = await loadZodiac({ force: true });
    if (pathname === "/owner/zodiac") return page("The Zodiac Frequency", listPage(data, songs, params.get("done") || ""));
    if (pathname === "/owner/zodiac/edit") {
      const x = data.entries.find((y) => y.key === params.get("key"));
      return x ? page(x.name.en, editPage(x, songs, params.get("done") || "")) : go("/owner/zodiac");
    }
    if (pathname === "/owner/zodiac/daily") {
      const day = /^\d{4}-\d{2}-\d{2}$/.test(params.get("day") || "") ? params.get("day") : today();
      const d = await readDailyFor(day);
      const rows = d ? data.entries.filter((x) => x.kind === "sign").map((x) => {
        const m = d.signs[x.key] || { en: "", ar: "" };
        return `<div class="zo-field"><b>${e(x.symbol)} ${e(x.name.en)} · <span lang="ar" dir="rtl">${e(x.name.ar)}</span></b><div class="zo-pair">
<label>English<textarea name="${x.key}_en" rows="4" dir="auto">${e(m.en)}</textarea></label><label>العربية<textarea name="${x.key}_ar" rows="4" dir="rtl" lang="ar">${e(m.ar)}</textarea></label></div>
<label class="zo-show"><input type="checkbox" name="${x.key}_hidden" value="1"${d.hidden?.[x.key] ? " checked" : ""}> Hide this sign's message today</label></div>`;
      }).join("") : "";
      return page("Today's frequency", `${STYLE}<p><a href="/owner/zodiac">← Back to the album</a></p><h1>Today's frequency · ${e(day)}</h1>${note(params.get("done") || "")}
${d ? `<p>Written by the AI at ${e(String(d.made || "").slice(11, 16))} UTC${d.edited ? ", edited by you" : ""}. Change any words and save; tick Hide to keep a sign's message off the site today.</p>
<form method="post" action="/owner/zodiac/daily" class="owner-form"><input type="hidden" name="day" value="${e(day)}">${rows}<button class="btn btn-gold" type="submit">Save today's messages</button></form>`
  : `<p>Today's messages are not written yet. They are written the first time someone opens the album each day (after you publish it), or you can write them now.</p>
<form method="post" action="/owner/zodiac/daily-make"><button class="btn btn-gold" type="submit">Write today's messages now</button></form>`}`);
    }
    return go("/owner/zodiac");
  }
  let form;
  try { form = parseForm(req.headers["content-type"], await readBody(req, 16 * 1024 * 1024)); }
  catch { return page("Too large", `<h1>That picture was too large</h1><p>Please send pictures up to 15 MB.</p><p><a href="/owner/zodiac">Back</a></p>`, 413); }
  const f = flat(form.fields), key = String(f.key || "");
  try {
    if (pathname === "/owner/zodiac/collection") {
      await mutateZodiac((d) => { for (const n of ["title", "slogan", "intro", "wisdom", "note", "finaleTitle", "finaleLine", "finaleText"]) d.collection[n] = readPair(f, n, d.collection[n]); });
      return back("The album's words are saved.");
    }
    if (pathname === "/owner/zodiac/ai") {
      const on = f.on === "1";
      await mutateZodiac((d) => { if (f.what === "daily") d.collection.dailyOff = !on; if (f.what === "readings") d.collection.readingsOff = !on; });
      return back(`${f.what === "daily" ? "Daily messages" : "Personal readings"} are ${on ? "on" : "off"}.`);
    }
    if (pathname === "/owner/zodiac/daily") {
      const data = await loadZodiac({ force: true });
      const edits = Object.fromEntries(data.entries.filter((x) => x.kind === "sign").map((x) => [x.key, { en: f[x.key + "_en"], ar: f[x.key + "_ar"], hidden: f[x.key + "_hidden"] === "1" }]));
      await saveDailyEdits(String(f.day || ""), edits);
      return go(`/owner/zodiac/daily?day=${encodeURIComponent(f.day || "")}&done=${encodeURIComponent("Today's messages are saved.")}`);
    }
    if (pathname === "/owner/zodiac/daily-make") {
      const d = await makeDaily();
      return go(`/owner/zodiac/daily?done=${encodeURIComponent(d && !dailyProblem ? "Today's messages are written for all 12 signs." : d ? dailyProblem : "They could not be written right now: " + (dailyProblem || "the AI did not answer.") + " Please try again later.")}`);
    }
    if (pathname === "/owner/zodiac/album") {
      await mutateZodiac((d) => { d.collection.published = f.published === "1"; });
      return back(f.published === "1" ? "The album page is published. Only signs set to Coming soon or Published show." : "The album is off the site again; nothing was deleted.");
    }
    if (pathname === "/owner/zodiac/publish-all") {
      let n = 0;
      await mutateZodiac((d) => { d.collection.published = true; for (const x of d.entries) { const has = Boolean(songOf(x, songs)); x.status = has ? "published" : "soon"; if (has) n++; } });
      return back(`The album is published: ${n} song${n === 1 ? "" : "s"} playing, the other signs show Coming soon.`);
    }
    if (pathname === "/owner/zodiac/status") {
      if (!STATUSES[f.status]) throw new Error("Unknown status.");
      await mutateZodiac((d) => { const x = d.entries.find((y) => y.key === key); if (!x) throw new Error("That sign was not found."); x.status = f.status; });
      return back("Saved.");
    }
    if (pathname === "/owner/zodiac/move") {
      await mutateZodiac((d) => {
        const i = d.entries.findIndex((y) => y.key === key), j = f.direction === "up" ? i - 1 : i + 1;
        if (i < 0 || j < 0 || j >= d.entries.length) return;
        const a = d.entries[i].order; d.entries[i].order = d.entries[j].order; d.entries[j].order = a;
      });
      return back("The track order is saved.");
    }
    if (pathname === "/owner/zodiac/save") {
      await mutateZodiac((d) => {
        const x = d.entries.find((y) => y.key === key);
        if (!x) throw new Error("That sign was not found.");
        if (STATUSES[f.status]) x.status = f.status;
        x.songId = songs.some((s) => s.id === f.songId) ? f.songId : "";
        if (x.kind === "sign") {
          if (ELEMENTS[f.element]) x.element = f.element;
          x.symbol = clean(f.symbol, 4) || x.symbol;
          const m = (n) => [Number(f[n + "_m"]), Number(f[n + "_d"])];
          const from = m("from"), to = m("to");
          if (from.every((v) => v > 0) && to.every((v) => v > 0)) { x.from = from; x.to = to; }
        }
        for (const n of ["name", "song", "musical", "themes", "quote"]) x[n] = readPair(f, n, x[n]);
        x.sections = Object.fromEntries(SECTION_KEYS.map((k) => [k, readPair(f, "sec_" + k, x.sections?.[k])]));
        const link = clean(f.teaching, 200);
        x.teaching = /^\/[A-Za-z0-9/?=&#-]*$/.test(link) ? link : "";
      });
      return back("Saved.", key);
    }
    if (pathname === "/owner/zodiac/art") {
      const file = form.files.file?.[0];
      if (!file) return back("Choose a picture first.", key === "wheel" ? "" : key);
      const saved = await saveZodiacArt(file.bytes, file.filename);
      let old = null;
      try {
        await mutateZodiac((d) => {
          if (key === "wheel") { old = d.collection.wheelArt?.key; d.collection.wheelArt = saved; d.collection.noWheelArt = false; return; }
          const x = d.entries.find((y) => y.key === key);
          if (!x) throw new Error("That sign was not found.");
          old = x.art?.key; x.art = saved; x.noArt = false;
        });
      } catch (err) { await deleteZodiacFiles([saved.key]); throw err; }
      if (old) await deleteZodiacFiles([old]);
      return back("The picture is uploaded.", key === "wheel" ? "" : key);
    }
    if (pathname === "/owner/zodiac/art-reset") {
      let old = null;
      await mutateZodiac((d) => {
        if (key === "wheel") { old = d.collection.wheelArt?.key; d.collection.wheelArt = null; d.collection.noWheelArt = false; return; }
        const x = d.entries.find((y) => y.key === key); if (!x) return; old = x.art?.key; x.art = null; x.noArt = false;
      });
      if (old) await deleteZodiacFiles([old]);
      return back("Back to the built-in picture.", key === "wheel" ? "" : key);
    }
    return go("/owner/zodiac");
  } catch (err) {
    return back(err.message || "That could not be saved.", key && key !== "wheel" ? key : "");
  }
}
