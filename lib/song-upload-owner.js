// Only dispatched after the owner's session and same-origin POST checks.
import { escapeHtml as e } from "./md.js";
import { readBody, parseForm, one } from "./forms.js";
import { incompleteUploadSummaries } from "./song-upload-records.js";
import { cancelIncompleteAudioUpload } from "./song-uploads.js";

const path = "/owner/songs/unfinished";
export function unfinishedUploadsPage({ uploads = [], more = false, page = 0, confirm = "", message = "" } = {}) {
  const selected = uploads.find(row => row.id === confirm && !row.busy);
  const label = row => row.owner ? row.filename || "Owner recording" : "Guest recording";
  const states = { creating: "Starting", receiving: "Waiting for upload", processing: "Preparing recording", failed: "Preparation failed", cancelling: "Cancellation pending" };
  return `<h1>Unfinished uploads</h1>
<p><a href="/owner/songs">Back to Songs</a> · <a href="${path}?page=${page}">Refresh list</a></p>
<p>Private recordings and animated covers that have not finished saving. Guest details are hidden.
Cancelling stops an unfinished upload, even in another tab. To upload it later, select the file again.
Saved songs, public recordings and saved covers are never deleted here.</p>
${message ? `<p class="owner-notice" role="status">${e(message)}</p>` : ""}
${selected ? `<section class="owner-card" aria-labelledby="cancel-heading"><h2 id="cancel-heading">Cancel this unfinished upload?</h2>
<p>${e(label(selected))}. Any unfinished progress will be discarded. No saved song will be changed.</p>
<form method="post" action="${path}/cancel">
<input type="hidden" name="id" value="${e(selected.id)}"><input type="hidden" name="page" value="${page}">
<button class="btn btn-gold" type="submit">Confirm cancellation</button>
<a class="btn btn-ghost" href="${path}?page=${page}">Keep upload</a></form></section>` : ""}
${uploads.length ? `<ul class="owner-list">${uploads.map(row => `<li class="owner-card">
<h2 dir="auto" style="overflow-wrap:anywhere">${e(label(row))}</h2>
<p>${row.owner ? "Owner" : "Guest"} · ${row.purpose === "cover" ? "Animated cover" : "Recording"} · ${e((Number(row.size || 0) / 1048576).toFixed(1))} MB</p>
<p>${e(states[row.state] || "Unfinished")} ${row.busy ? "— currently being prepared or saved; cancellation is unavailable." : ""}
<br>${row.expired ? "Expired" : "Expires"}: <time datetime="${e(new Date(row.expires_at).toISOString())}">${e(new Date(row.expires_at).toUTCString())}</time></p>
${row.busy ? `<p>Refresh after processing finishes.</p>` : `<a class="btn btn-ghost" href="${path}?page=${page}&amp;cancel=${e(row.id)}">${row.state === "cancelling" ? "Retry cancellation" : "Cancel upload"}</a>`}
</li>`).join("")}</ul>` : "<p>No unfinished uploads on this page.</p>"}
<nav aria-label="Upload pages">${page ? `<a class="btn btn-ghost" href="${path}?page=${page - 1}">Previous page</a>` : ""}
${more ? `<a class="btn btn-ghost" href="${path}?page=${page + 1}">Next page</a>` : ""}</nav>`;
}

export async function handleUnfinishedUploads(req, res, pathname, params, { html, go, shell }) {
  let page = Math.max(0, Math.min(100000, Number.parseInt(params.get("page"), 10) || 0));
  let message = params.get("done") === "cancelled" ? "Upload cancelled. No saved song was changed." : "";
  let status = 200;
  try {
    if (req.method === "POST") {
      if (pathname !== `${path}/cancel`) return html(405, shell("Unfinished uploads", "<h1>Action not allowed</h1>"));
      const { fields } = parseForm(req.headers["content-type"], await readBody(req, 4096));
      page = Math.max(0, Math.min(100000, Number.parseInt(one(fields.page), 10) || 0));
      await cancelIncompleteAudioUpload(one(fields.id));
      return go(`${path}?page=${page}&done=cancelled`);
    }
    if (pathname !== path) return go(path);
  } catch (error) {
    const known = typeof error.retryable === "boolean";
    status = known ? error.status : 503;
    message = known ? error.message : "Unfinished uploads are temporarily unavailable. Refresh to retry. No saved song was changed.";
  }
  try {
    const data = await incompleteUploadSummaries(page);
    return html(status, shell("Unfinished uploads", unfinishedUploadsPage({
      ...data, page, message, confirm: req.method === "GET" ? params.get("cancel") || "" : "",
    }), { songs: true }));
  } catch {
    return html(503, shell("Unfinished uploads", `<h1>Unfinished uploads</h1><p role="alert">The upload list is temporarily unavailable. No saved song was changed.</p><p><a href="${path}">Try again</a> · <a href="/owner/songs">Back to Songs</a></p>`));
  }
}
