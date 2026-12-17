// Called only after the existing owner password, session and same-origin checks.
import { readBody, parseForm, one } from "./forms.js";
import { refreshSongs, uploadSongs, editSong, deleteSong, reorderSong, changeGenre, songRequestLimit } from "./songs.js";
import { ownerSongsPage, ownerSongEditor } from "./song-pages.js";
import { songModerationPage } from "./song-share-pages.js";
import { waitingSongSubmissions, readSubmissionAudio, decideSongSubmission, listenToSubmission } from "./song-sharing.js";
import { handleAudioUploads } from "./song-uploads.js";
import { songCounts } from "./song-stats.js";
import { getStore } from "./store.js";
import { databaseStatus } from "./metadata.js";
import { handleUnfinishedUploads } from "./song-upload-owner.js";
import { importLists, readImportList, importSongs } from "./song-import.js";

function servingHost(req) {
  const raw = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
  return /^[A-Za-z0-9.-]+(:\d+)?$/.test(raw) ? raw : "";
}

async function catalogueDiagnostic(req, state) {
  const store = await getStore();
  const storeKind = !store ? "unavailable" : store.metadata ? "app-storage+postgresql" : store.kind || "unknown";
  let databaseReady = null;
  if (store?.metadata) {
    try { databaseReady = Boolean((await databaseStatus()).ready); } catch { databaseReady = false; }
  }
  const genres = state.genres.map((g) => ({
    id: g.id,
    name: g.name,
    songCount: state.songs.filter((s) => s.genre === g.id).length,
  }));
  return {
    ok: true,
    host: servingHost(req),
    environment: process.env.SITE_PUBLIC === "true" ? "public" : "preview",
    storeKind,
    databaseReady,
    songCount: state.songs.length,
    genreCount: state.genres.length,
    genres,
    songIds: state.songs.map((s) => s.id),
  };
}

export async function handleSongsOwner(req, res, pathname, params, { html, go, shell, send }) {
  if (pathname === "/owner/songs/unfinished" || pathname.startsWith("/owner/songs/unfinished/")) {
    return handleUnfinishedUploads(req, res, pathname, params, { html, go, shell });
  }
  if (pathname.startsWith("/owner/songs/uploads/")) {
    return handleAudioUploads(req, res, pathname, send, { principal: "owner" });
  }
  const json = (status, value) => send(res, status, JSON.stringify(value), "application/json; charset=utf-8", {
    "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow",
  });
  const wantsJson = /application\/json/.test(req.headers.accept || "");
  let fields = {}, files = {};
  try {
    const state = await refreshSongs({ force: true });
    if (req.method !== "POST") {
      if (pathname === "/owner/songs/submissions") return html(200, shell("Shared songs waiting", songModerationPage({ submissions: await waitingSongSubmissions(), genres: state.genres, message: params.get("done") || "" }), { songs: true }));
      const preview = /^\/owner\/songs\/submissions\/([a-f0-9]{12})\/audio$/.exec(pathname);
      if (preview) {
        const bytes = await readSubmissionAudio(preview[1]);
        if (!bytes) return send(res, 404, "Recording not found.", "text/plain", { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" });
        const total = bytes.length, range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
        const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Accept-Ranges": "bytes" };
        if (range && (range[1] || range[2])) {
          const start = range[1] ? Number(range[1]) : Math.max(0, total - Number(range[2]));
          const end = range[1] && range[2] ? Math.min(Number(range[2]), total - 1) : total - 1;
          if (start >= total || start > end) return send(res, 416, "", "text/plain", { ...headers, "Content-Range": `bytes */${total}` });
          return send(res, 206, bytes.subarray(start, end + 1), "audio/mpeg", { ...headers, "Content-Range": `bytes ${start}-${end}/${total}` });
        }
        return send(res, 200, bytes, "audio/mpeg", headers);
      }
      if (pathname === "/owner/songs/diagnostic.json") {
        return send(res, 200, JSON.stringify(await catalogueDiagnostic(req, state)), "application/json; charset=utf-8", {
          "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Vary": "Cookie",
        });
      }
      if (pathname === "/owner/songs") {
        const store = await getStore();
        const source = {
          host: servingHost(req),
          environment: process.env.SITE_PUBLIC === "true" ? "public" : "preview",
          storeKind: !store ? "unavailable" : store.metadata ? "app-storage+postgresql" : store.kind || "unknown",
        };
        return html(200, shell("Songs", ownerSongsPage({ ...state, songs: await songCounts(store, state.songs), sort: params.get("sort"), message: params.get("done") || "", source }), { songs: true }));
      }
      if (pathname === "/owner/songs/import") {
        // Samadhi (Dec 17 2026): bring prepared song lists (e.g. his chosen Suno versions) into THIS site's catalogue.
        const lists = await importLists();
        const rows = await Promise.all(lists.map(async (name) => {
          let list = []; try { list = await readImportList(name); } catch {}
          const keys = new Set(state.songs.map((s) => s.uploadKey).filter(Boolean));
          const done = list.filter((x) => keys.has(x.key)).length;
          return `<li class="owner-item"><div><strong>${name.replace(/\.json$/, "").replace(/-/g, " ")}</strong><small>${list.length} songs · ${done} already in your Player</small></div>
<div class="owner-actions"><form method="post" action="/owner/songs/import"><input type="hidden" name="list" value="${name}"><button class="btn btn-gold" type="submit"${done === list.length && list.length ? " disabled" : ""}>Import into this site</button></form></div></li>`;
        }));
        const note = params.get("done") ? `<pre class="owner-note ok" style="white-space:pre-wrap">${params.get("done").replace(/[<&]/g, (c) => (c === "<" ? "&lt;" : "&amp;"))}</pre>` : "";
        return html(200, shell("Import songs", `<p><a href="/owner/songs">← Back to Songs</a></p><h1>Import songs</h1>${note}<p>Songs Claude prepared for you (for example your chosen Suno versions). Press Import once; it takes about a minute. A song already here is never added twice, and nothing is deleted.</p>${rows.length ? `<ul class="owner-list">${rows.join("")}</ul>` : `<p class="owner-empty">Nothing waiting to import.</p>`}`, { songs: true }));
      }
      if (pathname === "/owner/songs/new") return html(200, shell("Add Song", ownerSongEditor({ genres: state.genres }), { songs: true }));
      if (pathname === "/owner/songs/edit") {
        const song = state.songs.find((s) => s.id === params.get("id"));
        if (!song) return html(404, shell("Song not found", "<h1>Song not found</h1><p><a href=\"/owner/songs\">Back to Songs</a></p>", { songs: true }));
        return html(200, shell("Edit Song", ownerSongEditor({ song, genres: state.genres }), { songs: true }));
      }
      return go("/owner/songs");
    }
    if (pathname === "/owner/songs/import") {
      ({ fields } = parseForm(req.headers["content-type"], await readBody(req, 64 * 1024)));
      const result = await importSongs(await readImportList(one(fields.list)));
      return go("/owner/songs/import?done=" + encodeURIComponent(result.lines.join("\n")));
    }
    const max = pathname === "/owner/songs/upload" ? songRequestLimit : 14 * 1024 * 1024;
    ({ fields, files } = parseForm(req.headers["content-type"], await readBody(req, max)));
    let added;
    if (pathname === "/owner/songs/upload") added = await uploadSongs(fields, files);
    else if (pathname === "/owner/songs/save") await editSong(fields, files);
    else if (pathname === "/owner/songs/delete") await deleteSong(one(fields.id));
    else if (pathname === "/owner/songs/reorder") await reorderSong(one(fields.id), one(fields.direction));
    else if (pathname === "/owner/songs/genres") {
      if (one(fields.action) === "delete" && (await waitingSongSubmissions()).some((s) => s.genre === one(fields.id))) throw new Error("A song awaiting review uses this genre. Review it before deleting the genre.");
      await changeGenre(fields);
    }
    else if (pathname === "/owner/songs/submissions/listen") {
      const message = await listenToSubmission(one(fields.id));
      if (wantsJson) return json(200, { ok: true, message });
      return go("/owner/songs/submissions?done=" + encodeURIComponent(message));
    }
    else if (pathname === "/owner/songs/submissions/decide") {
      const message = await decideSongSubmission(one(fields.id), one(fields.action));
      if (wantsJson) return json(200, { ok: true, message });
      return go("/owner/songs/submissions?done=" + encodeURIComponent(message));
    }
    else throw new Error("Unknown song action.");
    if (wantsJson) return json(200, { ok: true, ...(added ? { songs: added } : {}) });
    return go("/owner/songs?done=" + encodeURIComponent(added ? `${added.length} song${added.length === 1 ? "" : "s"} added.` : "Songs saved."));
  } catch (err) {
    const tooLarge = err.code === "TOO_LARGE";
    const error = tooLarge ? "This upload is too large. Upload one WAV (150 MB maximum) or MP3 (30 MB maximum) at a time." : err.message;
    if (wantsJson) return json(tooLarge ? 413 : 400, { ok: false, error });
    let state;
    try { state = await refreshSongs(); } catch { state = { songs: [], genres: [] }; }
    const editing = ["/owner/songs/upload", "/owner/songs/save"].includes(pathname);
    const song = { ...(state.songs.find((s) => s.id === one(fields.id)) || {}), ...Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, one(value)])) };
    const body = editing ? ownerSongEditor({ song, genres: state.genres, message: error }) : ownerSongsPage({ ...state, message: error });
    return html(tooLarge ? 413 : 400, shell("Songs", body, { songs: true }));
  }
}
