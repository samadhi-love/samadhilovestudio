// Samadhi's wisdom manager (owner area only): add, edit, categorise, hide and remove quotations of the
// Well of Wisdom without programming; upload their artwork, videos and narration; import or export the
// whole collection as CSV, JSON or the ZIP that ChatGPT prepares. Nothing is ever erased by one click.
import { readBody, parseForm, one } from "./forms.js";
import { loadWell, mutateWell, nextId, entryFromRow, entryToRow, saveWisdomFile, deleteWisdomFiles, importBatch, toCsv, toJson,
  FILE_SLOTS, STATUSES, COLLECTIONS, validId, isLive, todayIso } from "./wisdomwell.js";

const MAX_UPLOAD = 41 * 1024 * 1024;
const e = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const note = (t, kind = "ok") => (t ? `<p class="owner-note ${kind}" role="status">${e(t)}</p>` : "");
const STATUS_LABEL = { draft: "Draft", published: "On the site", hidden: "Hidden" };
const flat = (fields) => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, one(v)]));

function listPage(entries, message = "") {
  const today = todayIso();
  const rows = entries.map((x) => {
    const live = isLive(x, today);
    const state = x.status === "published" && !live ? `Waits for ${e(x.publish_date)}` : STATUS_LABEL[x.status] || x.status;
    const files = Object.keys(FILE_SLOTS).filter((s) => x.files?.[s]).length;
    const toggle = x.status === "published"
      ? `<button name="to" value="hidden">Hide</button>`
      : `<button name="to" value="published">${x.status === "draft" ? "Publish" : "Show"}</button>`;
    return `<li class="owner-item"><div><span class="badge">${e(x.id)}</span><span class="state state-${e(x.status)}">${state}</span>
<strong dir="auto">${e(x.title?.en || x.quote?.en || "(no title)")}</strong> <span dir="rtl" lang="ar">${e(x.title?.ar || "")}</span>
<small>${e(x.collection || "")}${x.category ? " · " + e(x.category) : ""} · ${files} of 6 files${live ? ` · <a href="/well-of-wisdom/${e(x.id.toLowerCase())}" target="_blank" rel="noopener">View</a>` : ""}</small></div>
<div class="owner-actions"><a class="btn btn-ghost" href="/owner/wisdom/edit?id=${e(x.id)}">Edit</a>
<form method="post" action="/owner/wisdom/status"><input type="hidden" name="id" value="${e(x.id)}">${toggle}</form>
<a class="btn btn-ghost danger" href="/owner/wisdom/delete?id=${e(x.id)}">Remove</a></div></li>`;
  }).join("");
  const liveCount = entries.filter((x) => isLive(x, today)).length;
  return `<h1>The Well of Wisdom · بئر الحكمة</h1>${note(message)}
<p>Your quotations, entered once and shown everywhere: the Well, Daily Wisdom, the gallery, downloads and sharing. <b>${liveCount}</b> of ${entries.length} are on the site now. A quotation appears only when it is set to <i>Publish</i> and its date has come.</p>
<div class="owner-buttons"><a class="btn btn-gold" href="/owner/wisdom/edit">New quotation</a>
<a class="btn btn-ghost" href="/owner/wisdom/export.csv">Download all (CSV)</a><a class="btn btn-ghost" href="/owner/wisdom/export.json">Download all (JSON)</a>
<a class="btn btn-ghost" href="/well-of-wisdom" target="_blank" rel="noopener">See the Well</a></div>
<h2>Upload a batch from ChatGPT</h2>
<form method="post" action="/owner/wisdom/import" enctype="multipart/form-data" class="owner-form">
<label>The ZIP from ChatGPT (with its CSV and all the pictures and sounds), or just a CSV or JSON file (up to 40 MB)
<input type="file" name="batch" accept=".zip,.csv,.json,application/zip,text/csv,application/json" required></label>
<label class="choice"><input type="checkbox" name="update" value="1"> Update quotations that are already here (otherwise they are left exactly as they are)</label>
<button class="btn btn-gold" type="submit">Upload</button></form>
<h2>Your quotations</h2>
${rows ? `<ul class="owner-list">${rows}</ul>` : `<p class="owner-empty">No quotations yet. Upload ChatGPT's ZIP above, or start with New quotation.</p>`}
<p><a href="/owner">Back to the owner page</a></p>`;
}

function field(name, label, value, { area = false, ar = false, rows = 3, hint = "" } = {}) {
  const attrs = `name="${name}"${ar ? ' dir="rtl" lang="ar"' : ' dir="auto"'}`;
  return `<label>${label}${hint ? ` <small>${hint}</small>` : ""}${area ? `<textarea ${attrs} rows="${rows}">${e(value)}</textarea>` : `<input ${attrs} value="${e(value)}">`}</label>`;
}
function editPage(x, isNew, message = "") {
  const r = entryToRow(x);
  const pairRow = (base, label, opts = {}) => `<div class="ww-pair">${field(base + "_en", label + " (English)", r[base + "_en"], opts)}${field(base + "_ar", label + " (العربية)", r[base + "_ar"], { ...opts, ar: true })}</div>`;
  const statusOpts = STATUSES.map((s) => `<option value="${s}"${s === x.status ? " selected" : ""}>${STATUS_LABEL[s]}${s === "published" ? " (Publish)" : ""}</option>`).join("");
  const collOpts = [...new Set([...COLLECTIONS, x.collection].filter(Boolean))].map((c) => `<option${c === x.collection ? " selected" : ""}>${e(c)}</option>`).join("");
  const fileRows = isNew ? `<p>Save the words first; then you can add the pictures, videos and narration here.</p>` : Object.entries(FILE_SLOTS).map(([slot, s]) => {
    const f = x.files?.[slot];
    const url = f ? "/wisdom-media/" + f.key.split("/").pop() : "";
    const preview = !f ? "<small>None yet</small>" : s.kind === "image" ? `<img src="${url}" alt="" class="ww-thumb">` : s.kind === "audio" ? `<audio controls preload="none" src="${url}"></audio>` : `<video controls preload="none" src="${url}" class="ww-thumb"></video>`;
    const accept = s.kind === "image" ? "image/jpeg,image/png,image/webp" : s.kind === "audio" ? "audio/mpeg,audio/mp4,audio/ogg,audio/wav,.mp3,.m4a,.ogg,.wav" : "video/mp4,.mp4";
    return `<div class="ww-file"><b>${e(s.label)}</b>${f ? ` <small>${e(f.name)}, ${Math.round(f.size / 1024)} KB</small>` : ""}<div>${preview}</div>
<form method="post" action="/owner/wisdom/file" enctype="multipart/form-data" class="ww-inline"><input type="hidden" name="id" value="${e(x.id)}"><input type="hidden" name="slot" value="${slot}">
<input type="file" name="file" accept="${accept}" required><button class="btn btn-teal" type="submit">${f ? "Replace" : "Upload"}</button></form>
${f ? `<form method="post" action="/owner/wisdom/file-remove" class="ww-inline"><input type="hidden" name="id" value="${e(x.id)}"><input type="hidden" name="slot" value="${slot}"><button class="btn btn-ghost danger" type="submit">Take off</button></form>` : ""}</div>`;
  }).join("");
  return `<h1>${isNew ? "New quotation" : e(x.id)}</h1>${note(message, message && /saved|added|uploaded|taken/i.test(message) ? "ok" : "warn")}
<form method="post" action="/owner/wisdom/save" class="owner-form ww-form">
<input type="hidden" name="is_new" value="${isNew ? "1" : ""}">
<div class="ww-pair"><label>ID <input name="id" value="${e(x.id)}"${isNew ? "" : " readonly"} pattern="WOW-[0-9]{4,6}" required></label>
<label>Status <select name="status">${statusOpts}</select></label>
<label>Publication date <input type="date" name="publish_date" value="${e(x.publish_date || "")}"></label></div>
<div class="ww-pair"><label>Collection <select name="collection">${collOpts}</select></label>
${field("category", "Category", r.category, { hint: "one word, like love or patience" })}
${field("keywords", "Keywords", r.keywords, { hint: "separated by semicolons" })}</div>
${pairRow("title", "Title")}${pairRow("quote", "Quotation", { area: true, rows: 3 })}${pairRow("interpretation", "Interpretation", { area: true, rows: 5 })}
${pairRow("reflection", "Reflection question", { area: true, rows: 2 })}
${field("signature", "Signature", r.signature || "Samadhi")}
<button class="btn btn-gold" type="submit">Save the words</button></form>
<h2>Pictures, videos and narration</h2>${fileRows}
<p><a href="/owner/wisdom">Back to all quotations</a></p>`;
}
function deletePage(x) {
  return `<h1>Remove ${e(x.id)}?</h1><p dir="auto"><b>${e(x.title?.en || "")}</b> ${x.title?.ar ? `· <span dir="rtl" lang="ar">${e(x.title.ar)}</span>` : ""}</p>
<p>This removes the quotation and its pictures, videos and narration for good. If you only want it off the site, choose <b>Hide</b> instead: it stays safe and can come back any time.</p>
<p>Download a copy first if you may want it again: <a href="/owner/wisdom/export.csv">all quotations as CSV</a>.</p>
<form method="post" action="/owner/wisdom/delete" class="owner-form"><input type="hidden" name="id" value="${e(x.id)}">
<label>To confirm, type the ID <b>${e(x.id)}</b> <input name="confirm" autocomplete="off" required></label>
<button class="btn btn-ghost danger" type="submit">Remove for good</button> <a href="/owner/wisdom">Keep it</a></form>`;
}
function reportText(r) {
  const parts = [];
  if (r.added.length) parts.push(`Added ${r.added.length}: ${r.added.join(", ")}.`);
  if (r.updated.length) parts.push(`Updated ${r.updated.length}: ${r.updated.join(", ")}.`);
  if (r.skipped.length) parts.push(`Left as they were (already here): ${r.skipped.join(", ")}.`);
  if (r.files) parts.push(`${r.files} file${r.files > 1 ? "s" : ""} saved.`);
  if (r.problems.length) parts.push(`Please check: ${r.problems.join(" ")}`);
  return parts.join(" ") || "Nothing was imported.";
}

export async function handleWisdomOwner(req, res, pathname, params, { html, go, shell, send }) {
  const page = (title, body, status = 200) => html(status, shell(title, body));
  const back = (msg, id) => go(`/owner/wisdom${id ? "/edit?id=" + encodeURIComponent(id) + "&" : "?"}done=${encodeURIComponent(msg)}`);
  if (req.method !== "POST") {
    const { entries } = await loadWell({ force: true });
    if (pathname === "/owner/wisdom") return page("The Well of Wisdom", listPage(entries, params.get("done") || ""));
    if (pathname === "/owner/wisdom/edit") {
      const id = params.get("id");
      const x = id ? entries.find((y) => y.id === id) : null;
      if (id && !x) return go("/owner/wisdom" + (params.get("done") ? "?done=" + encodeURIComponent(params.get("done")) : ""));
      return page(x ? x.id : "New quotation", editPage(x || { id: nextId(entries), status: "draft", collection: COLLECTIONS[0], signature: "Samadhi", files: {} }, !x, params.get("done") || ""));
    }
    if (pathname === "/owner/wisdom/delete") {
      const x = entries.find((y) => y.id === params.get("id"));
      return x ? page("Remove " + x.id, deletePage(x)) : go("/owner/wisdom");
    }
    const stamp = new Date().toISOString().slice(0, 10);
    if (pathname === "/owner/wisdom/export.csv") return send(res, 200, toCsv(entries), "text/csv; charset=utf-8", { "Cache-Control": "no-store", "Content-Disposition": `attachment; filename="well-of-wisdom-${stamp}.csv"` });
    if (pathname === "/owner/wisdom/export.json") return send(res, 200, toJson(entries), "application/json; charset=utf-8", { "Cache-Control": "no-store", "Content-Disposition": `attachment; filename="well-of-wisdom-${stamp}.json"` });
    return go("/owner/wisdom");
  }

  let form;
  try { form = parseForm(req.headers["content-type"], await readBody(req, MAX_UPLOAD)); }
  catch { return page("Too large", `<h1>That was too large to send</h1><p>Please send files up to 40 MB at a time. Long videos can go on YouTube instead.</p><p><a href="/owner/wisdom">Back</a></p>`, 413); }
  const fields = flat(form.fields), files = form.files;
  try {
    if (pathname === "/owner/wisdom/import") {
      const f = files.batch?.[0];
      if (!f) return back("Choose the ZIP, CSV or JSON file first.");
      return back(reportText(await importBatch(f.filename, f.bytes, { update: fields.update === "1" })));
    }
    if (pathname === "/owner/wisdom/save") {
      const id = String(fields.id || "").trim().toUpperCase();
      if (!validId(id)) throw new Error("The ID must look like WOW-0001.");
      let message = "";
      await mutateWell((entries) => {
        const i = entries.findIndex((y) => y.id === id);
        if (fields.is_new === "1" && i >= 0) throw new Error(`${id} is already used. Choose another ID.`);
        if (fields.is_new !== "1" && i < 0) throw new Error(`${id} no longer exists.`);
        const entry = entryFromRow({ ...fields, id }, i >= 0 ? entries[i] : null);
        if (i >= 0) entries[i] = entry; else entries.push(entry);
        message = i >= 0 ? "Saved." : "Added. Now you can upload its pictures and sounds below.";
      });
      return back(message, id);
    }
    if (pathname === "/owner/wisdom/file") {
      const f = files.file?.[0];
      if (!f) return back("Choose a file first.", fields.id);
      if (!FILE_SLOTS[fields.slot]) return back("Unknown file place.", fields.id);
      const saved = await saveWisdomFile(fields.slot, f.bytes, f.filename);
      let old = null;
      try {
        await mutateWell((entries) => {
          const x = entries.find((y) => y.id === fields.id);
          if (!x) throw new Error("That quotation no longer exists.");
          old = x.files?.[fields.slot]?.key || null;
          x.files = { ...(x.files || {}), [fields.slot]: saved }; x.updated = new Date().toISOString();
        });
      } catch (err) { await deleteWisdomFiles([saved.key]); throw err; }
      if (old) await deleteWisdomFiles([old]);
      return back(`${FILE_SLOTS[fields.slot].label}: uploaded.`, fields.id);
    }
    if (pathname === "/owner/wisdom/file-remove") {
      let old = null;
      await mutateWell((entries) => {
        const x = entries.find((y) => y.id === fields.id);
        if (!x) throw new Error("That quotation no longer exists.");
        old = x.files?.[fields.slot]?.key || null;
        if (x.files) delete x.files[fields.slot];
      });
      if (old) await deleteWisdomFiles([old]);
      return back(`${FILE_SLOTS[fields.slot]?.label || "File"}: taken off.`, fields.id);
    }
    if (pathname === "/owner/wisdom/status") {
      const to = fields.to;
      if (!STATUSES.includes(to)) return go("/owner/wisdom");
      await mutateWell((entries) => {
        const x = entries.find((y) => y.id === fields.id);
        if (!x) throw new Error("That quotation no longer exists.");
        x.status = to; x.updated = new Date().toISOString();
      });
      return back(to === "hidden" ? `${fields.id} is hidden. It is off the site but kept safe.` : `${fields.id} is set to publish.`);
    }
    if (pathname === "/owner/wisdom/delete") {
      if (String(fields.confirm || "").trim().toUpperCase() !== fields.id) return back("Nothing was removed: the ID you typed did not match.");
      let keys = [];
      await mutateWell((entries) => {
        const i = entries.findIndex((y) => y.id === fields.id);
        if (i < 0) return;
        keys = Object.values(entries[i].files || {}).map((f) => f.key);
        entries.splice(i, 1);
      });
      await deleteWisdomFiles(keys);
      return back(`${fields.id} was removed.`);
    }
  } catch (err) {
    console.error("Wisdom manager:", err.message);
    const msg = /App Storage/.test(err.message) ? "Storage is not reachable, so this was not saved. Please try again in a minute." : err.message;
    return back(msg, pathname === "/owner/wisdom/save" || pathname.startsWith("/owner/wisdom/file") ? fields.id : "");
  }
  return go("/owner/wisdom");
}
