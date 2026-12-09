// Guest song sharing: public form + thanks page, and the owner moderation body (wrapped by the owner shell).
import { escapeHtml as e } from "./md.js";
import { softWord, kindLabel, verdict, listeningAvailable } from "./song-check.js";

const list = (x) => (Array.isArray(x) ? x : []);
const genreName = (genres, id) => (genres.find((g) => g.id === id) || {}).name || "";
export const RIGHTS_LABEL = "I made this song or have the right to share it, and it has no swearing, hateful, sexual or violent words.";

export function guestSongForm({ genres = [], message = "", values = {}, token = "" } = {}) {
  genres = list(genres); const v = values || {};
  const opts = `<option value="">Choose a kind of song</option>` + genres.map((g) => `<option value="${e(g.id)}"${g.id === v.genre ? " selected" : ""}>${e(g.name)}</option>`).join("");
  return `<section class="share-song-page"><div class="wrap share-song">
<p><a href="/music">Back to the Songs</a></p>
<p class="eyebrow">Songs from the Community</p><h1 class="section-title">Share your song</h1>
<p class="share-note">Send a song you have made. It is listened to with care before it appears in the book, in the chapter for songs from the community. Your name is shown with it; your email never is.</p>
<form class="share-form" method="post" action="/music/share" enctype="multipart/form-data" data-share-form novalidate>
<input type="hidden" name="token" value="${e(token)}">
${message ? `<p class="share-error" role="alert">${e(message)}</p>` : ""}
<label>Song title<input name="title" required maxlength="160" dir="auto" value="${e(v.title || "")}"></label>
<label>Kind of song<select name="genre" required>${opts}</select></label>
<label>Your name <small>(shown with your song)</small><input name="name" required maxlength="100" dir="auto" autocomplete="name" value="${e(v.name || "")}"></label>
<label>Email <small>(optional, only if we may reply; never shown)</small><input type="email" name="email" maxlength="200" autocomplete="email" value="${e(v.email || "")}"></label>
<label>A note about it <small>(optional, up to 500 characters)</small><textarea name="note" rows="4" maxlength="500" dir="auto">${e(v.note || "")}</textarea></label>
<label>Recording <small>(MP3 up to 30 MB; WAV, M4A/AAC, FLAC, OGG, AIFF or WMA up to 150 MB; MP4, MOV, WebM or MKV video up to 500 MB. MP3s are kept as they are; other audio is converted to MP3 320 kbps.)</small><input type="file" name="audio" required accept=".mp3,.wav,.wave,.m4a,.m4b,.aac,.flac,.ogg,.oga,.opus,.aiff,.aif,.aifc,.wma,.mp4,.mov,.webm,.mkv,.m4v,.avi,.3gp" data-share-audio></label>
<div class="share-hp" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off" value=""></label></div>
<label class="share-rights"><input type="checkbox" name="rights" value="1" required${v.rights ? " checked" : ""}><span>${e(RIGHTS_LABEL)}</span></label>
<div class="share-progress" data-share-progress hidden><progress max="100" value="0" data-share-bar></progress><span data-share-stage role="status" aria-live="polite"></span></div>
<p class="share-error" data-share-error role="alert" hidden></p>
<div><button class="btn btn-gold share-submit" type="submit">Send my song</button></div>
</form></div></section>`;
}

export function guestSongThanks() {
  return `<section class="share-song-page"><div class="wrap share-song">
<p class="eyebrow">Songs from the Community</p><h1 class="section-title">Thank you for your song</h1>
<p class="share-note">It has arrived safely. Once it has been listened to, it may appear in the Songs of SAMADHI LOVE.</p>
<p><a class="btn btn-gold" href="/music">Back to the Songs</a></p></div></section>`;
}

// The automatic check, shown to Samadhi only. It marks; he decides.
function checkPanel(s) {
  const c = s.check || {}, v = verdict(s.check);
  const words = (list) => list.map((f) => `<span class="mod-word" title="${e(kindLabel(f.kind))}">${e(softWord(f.word))}</span>`).join(" ");
  const textFound = c.text?.found || [], heardFound = c.listen?.found || [];
  const badge = v === "flagged" ? `<span class="mod-check mod-check-flag">Check carefully: ${e([...new Set([...textFound, ...heardFound].map((f) => kindLabel(f.kind)))].join(", "))} words found</span>`
    : v === "clean" ? `<span class="mod-check mod-check-ok">Automatic check: no bad words found</span>`
    : v === "text-clean" ? `<span class="mod-check">Title and note are clean; the song has not been listened to yet</span>`
    : `<span class="mod-check">Not checked yet</span>`;
  const lines = [];
  if (textFound.length) lines.push(`<p class="mod-meta">In the title, name or note: ${words(textFound)}</p>`);
  if (heardFound.length) lines.push(`<p class="mod-meta">Heard in the song: ${words(heardFound)}</p>`);
  const st = c.listen?.status;
  if (st === "off" || st === "failed") lines.push(`<p class="mod-meta">${e(c.listen.note || "")}</p>`);
  if (st === "waiting") lines.push(`<p class="mod-meta">Listening for words… refresh in a minute.</p>`);
  if (c.listen?.heard) lines.push(`<details class="mod-heard"><summary>Words heard in the song</summary><p dir="auto">${e(c.listen.heard)}</p><p class="mod-meta">Sung words over music are not always heard right, so please listen too.</p></details>`);
  const again = st !== "done" && listeningAvailable() ? `<form method="post" action="/owner/songs/submissions/listen"><input type="hidden" name="id" value="${e(s.id)}"><button type="submit">Listen for words</button></form>` : "";
  return `<div class="mod-checks">${badge}${lines.join("")}${again}</div>`;
}

export function songModerationPage({ submissions = [], genres = [], message = "" } = {}) {
  submissions = list(submissions).filter((s) => s && (!s.status || s.status === "pending")); genres = list(genres);
  const items = submissions.map((s) => `<li class="mod-item">
<div><span class="badge">${e(genreName(genres, s.genre) || "No genre")}</span> <strong dir="auto">${e(s.title || "(no title)")}</strong></div>
<p class="mod-meta">From <span dir="auto">${e(s.name || "")}</span>${s.email ? ` &lt;${e(s.email)}&gt;` : ""} · ${e(String(s.created || "").slice(0, 10))}</p>
${s.note ? `<p dir="auto">${e(s.note)}</p>` : ""}
${checkPanel(s)}
<audio controls preload="none" src="/owner/songs/submissions/${encodeURIComponent(s.id)}/audio"></audio>
<div class="mod-actions">
<form method="post" action="/owner/songs/submissions/decide" data-song-confirm="Add &quot;${e(s.title)}&quot; to Songs from the Community?"><input type="hidden" name="id" value="${e(s.id)}"><input type="hidden" name="action" value="approve"><button type="submit" class="approve">Approve</button></form>
<form method="post" action="/owner/songs/submissions/decide" data-song-confirm="Reject &quot;${e(s.title)}&quot;? The recording will be removed and this cannot be undone."><input type="hidden" name="id" value="${e(s.id)}"><input type="hidden" name="action" value="reject"><button type="submit" class="danger">Reject</button></form>
</div></li>`).join("");
  return `<p><a href="/owner/songs">← Back to Songs</a></p><h1>Shared songs</h1>${message ? `<p class="owner-note ok" role="status">${e(message)}</p>` : ""}
<p class="fine">Each song gets an automatic first check for swearing, sexual, hateful or violent words, in what the guest typed and in the words sung. It only marks a song; nothing is approved or rejected without you.</p>
${items ? `<ul class="mod-list">${items}</ul>` : `<p class="owner-empty">No shared songs are waiting.</p>`}`;
}
