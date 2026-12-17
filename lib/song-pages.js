// Songs library: public /music body, home "latest songs", the shared player bar, and owner song pages.
import { escapeHtml as e } from "./md.js";
import { recordVersion } from "./metadata.js";
import { formatSongCount as count } from "./song-stats.js";
import { dedicationSpread } from "./song-dedication.js";
import { dedicationAssets } from "./song-dedication-assets.js";

export const SONG_DEFAULT_COVER = "/images/song-default.svg";
const media = (p) => (p ? "/" + String(p).replace(/^\/+/, "") : "");
const coverOf = (s) => media(s.cover) || SONG_DEFAULT_COVER;
const genreName = (genres, id) => (genres.find((g) => g.id === id) || {}).name || "";
const list = (x) => (Array.isArray(x) ? x : []);

const playIco = '<svg class="song-ico song-ico-play" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
const pauseIco = '<svg class="song-ico song-ico-pause" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';
const prevIco = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 5h2v14H6zM20 5v14L9 12z" fill="currentColor"/></svg>';
const nextIco = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M16 5h2v14h-2zM4 5v14l11-7z" fill="currentColor"/></svg>';
const shuffleIco = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>';
const homeIco = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 11 12 4l9 7M5 10v10h5v-6h4v6h5V10"/></svg>';
const tuckIco = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg>';
const volIco = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>';

function playButton(s, label = "Play") {
  return `<button type="button" class="song-play" data-song-play="${e(s.id)}" aria-pressed="false" aria-label="${e(label)} ${e(s.title)}">${playIco}${pauseIco}</button>`;
}

function songCard(s, genres) {
  const g = genreName(genres, s.genre);
  const hasMore = (s.lyrics && String(s.lyrics).trim()) || (s.note && String(s.note).trim());
  const more = hasMore ? `<details class="song-more"><summary>${s.lyrics ? "Lyrics" : "About this song"}${s.lyrics && s.note ? " &amp; note" : ""}</summary>
${s.note ? `<p class="song-note" dir="auto">${e(s.note)}</p>` : ""}${s.lyrics ? `<div class="song-lyrics" dir="auto">${e(String(s.lyrics).replace(/\r\n/g, "\n")).replace(/\n/g, "<br>")}</div>` : ""}</details>` : "";
  return `<li class="song-card" data-song-card="${e(s.id)}" data-song-genre="${e(s.genre || "")}">
<div class="song-cover"><img src="${e(coverOf(s))}" alt="" width="320" height="320" loading="lazy" decoding="async">${playButton(s)}</div>
<div class="song-info">${g ? `<p class="song-genre">${e(g)}</p>` : ""}<h3 class="song-title" dir="auto">${e(s.title)}</h3>${more}</div></li>`;
}

const isCommunity = (s) => s && s.source === "community";
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX"];
const roman = (i) => ROMAN[i] || String(i + 1);
const YOUTUBE = "https://www.youtube.com/@Samadhi-love";
const COMMUNITY_TITLE = "Songs from the Community";

// Book order: owner chapters in genre order (manual order kept inside), then songs without a known genre, then community.
function chapters(songs, genres) {
  const own = songs.filter((s) => !isCommunity(s));
  const known = new Set(genres.map((g) => g.id));
  const out = genres.map((g) => ({ key: g.id, title: g.name, songs: own.filter((s) => s.genre === g.id) })).filter((c) => c.songs.length);
  const loose = own.filter((s) => !known.has(s.genre));
  if (loose.length) out.push({ key: "other", title: "Other songs", songs: loose });
  const comm = songs.filter(isCommunity);
  if (comm.length) out.push({ key: "community", title: COMMUNITY_TITLE, songs: comm, community: true });
  return out;
}
const bookOrder = (songs, genres) => chapters(songs, genres).flatMap((c) => c.songs);

function bookEntry(s, genres, owner = false) {
  const g = genreName(genres, s.genre);
  const by = isCommunity(s) && s.guestName ? `<span class="bk-entry-by" dir="auto">Shared by ${e(s.guestName)}</span>` : "";
  return `<li class="bk-entry" data-song-card="${e(s.id)}" data-song-genre="${e(s.genre || "")}">
<span class="bk-entry-art"><img class="bk-entry-cover" src="${e(coverOf(s))}" alt="" width="40" height="40" loading="lazy" decoding="async">${playButton(s)}</span>
<button type="button" class="bk-entry-open" data-bk-show="${e(s.id)}"><span class="bk-entry-title" dir="auto">${e(s.title)}</span><span class="bk-entry-genre bk-entry-meta"><span class="bk-entry-genre-name">${e(g)}</span><span class="bk-entry-stats" data-song-counts="${e(s.id)}"><span aria-hidden="true">▶</span> <span data-song-plays>${count(s.plays)}</span> · <span aria-hidden="true">♥</span> <span data-song-likes>${count(s.likes)}</span><span class="sr-only"> plays and likes</span></span></span>${by}<span class="sr-only">, show words and details</span></button>
${owner ? `<a class="bk-entry-edit" href="/owner/songs/edit?id=${encodeURIComponent(s.id)}" aria-label="Edit ${e(s.title)}">Edit</a>` : ""}
<details class="bk-entry-actions"><summary aria-label="Like, share or queue ${e(s.title)}">⋯</summary><div>${socialButtons(s)}<span class="bk-queue-menu">${queueButtons(s)}</span></div></details>
<div class="bk-queue-hover">${queueButtons(s)}</div></li>`;
}
function queueButtons(s) {
  return `<button type="button" class="bk-queue-button" data-song-queue="next" data-queue-song="${e(s.id)}" aria-label="Play ${e(s.title)} next">Play next</button><button type="button" class="bk-queue-button" data-song-queue="add" data-queue-song="${e(s.id)}" aria-label="Add ${e(s.title)} to queue">Add to queue</button>`;
}
function socialButtons(s) {
  const id = e(s?.id || "");
  return `<button type="button" class="bk-social-btn sh-button${count(s?.likes).length >= 4 ? " sh-long-count" : ""}" data-song-like="${id}" aria-pressed="${s?.liked ? "true" : "false"}" aria-label="${s?.liked ? "Unlike" : "Like"} ${e(s?.title || "song")}, ${Math.max(0, Number(s?.likes) || 0).toLocaleString("en-US")} likes"${s ? "" : " disabled"}><span class="sh-knob" aria-hidden="true"><span class="sh-num" data-like-count>${count(s?.likes)}</span></span></button><button type="button" class="bk-social-btn" data-song-share="${id}" aria-label="Share ${e(s?.title || "song")}"${s ? "" : " disabled"}>Share</button>`;
}

// Visitor sound controls. Hidden until songs.js confirms Web Audio support; personal, stored only in the visitor's browser.
const SOUND_PRESETS = [["flat", "Flat"], ["bass", "Bass Boost"], ["warm", "Warm"], ["bright", "Bright"], ["vocal", "Vocal"], ["soft", "Meditation/Soft"]];
const SOUND_BANDS = [["60", "60 Hz"], ["230", "230 Hz"], ["910", "910 Hz"], ["3600", "3.6 kHz"], ["14000", "14 kHz"]];
const soundPanel = `<details class="bk-sound" data-bk-sound hidden>
<summary class="bk-sound-sum">Sound</summary>
<div class="bk-sound-body">
<div class="bk-sound-presets" role="group" aria-label="Sound presets">${SOUND_PRESETS.map(([k, n]) => `<button type="button" class="bk-sound-preset" data-sound-preset="${k}" aria-pressed="${k === "flat" ? "true" : "false"}">${n}</button>`).join("")}</div>
<div class="bk-sound-bands" role="group" aria-label="Equalizer">${SOUND_BANDS.map(([f, n], i) => `<label class="bk-sound-band"><span class="bk-sound-freq">${n}</span><input type="range" class="bk-sound-range" data-sound-band="${i}" min="-12" max="12" step="1" value="0" aria-label="${n}" aria-valuetext="0 dB"><output class="bk-sound-db" data-sound-out="${i}">0 dB</output></label>`).join("")}</div>
<button type="button" class="bk-sound-space" data-sound-spacious aria-pressed="false">Spacious</button>
</div></details>`;

function nowPage(s, genres) {
  const g = s ? genreName(genres, s.genre) : "";
  const lyrics = s && s.lyrics ? e(String(s.lyrics).replace(/\r\n/g, "\n")) : "";
  const disabled = s ? "" : " disabled";
  return `<div class="bk-leaf" data-bk-leaf>
<p class="bk-folio">The song now open</p>
<figure class="bk-plate"><img data-bk-cover src="${e(s ? coverOf(s) : SONG_DEFAULT_COVER)}" alt="" width="360" height="360" decoding="async"></figure>
<p class="bk-now-genre" data-bk-genre>${s ? e(isCommunity(s) ? COMMUNITY_TITLE + (g ? " · " + g : "") : g) : ""}</p>
<h3 class="bk-now-title" data-bk-title dir="auto" tabindex="-1">${s ? e(s.title) : ""}</h3>
<p class="bk-now-by" data-bk-guest dir="auto"${s && isCommunity(s) && s.guestName ? "" : " hidden"}>${s && s.guestName ? "Shared by " + e(s.guestName) : ""}</p>
<p class="bk-now-note" data-bk-note dir="auto"${s && s.note ? "" : " hidden"}>${s && s.note ? e(s.note) : ""}</p>
<details class="bk-lyrics" data-bk-lyrics-wrap${lyrics ? "" : " hidden"}><summary>Read the words</summary><div class="bk-lyrics-text" data-bk-lyrics dir="auto">${lyrics}</div></details>
</div>
<div class="bk-controls" role="group" aria-label="Book player">
<div class="bk-seek"><span class="bk-time" data-bk-now>0:00</span><input type="range" class="bk-range" data-bk-seek min="0" max="0" step="1" value="0" aria-label="Seek" aria-valuetext="0:00" disabled><span class="bk-time" data-bk-dur>--:--</span></div>
<div class="bk-buttons">
<button type="button"${disabled} class="bk-btn" data-bk-shuffle aria-pressed="false" aria-label="Shuffle">${shuffleIco}</button>
<button type="button"${disabled} class="bk-btn" data-bk-prev aria-label="Previous song">${prevIco}</button>
<button type="button"${disabled} class="bk-btn bk-btn-main" data-bk-toggle aria-label="Play">${playIco}${pauseIco}</button>
<button type="button"${disabled} class="bk-btn" data-bk-next aria-label="Next song">${nextIco}</button>
<label class="bk-vol"><span class="sr-only">Volume</span>${volIco}<input type="range"${disabled} class="bk-range" data-bk-vol min="0" max="1" step="0.05" value="1"></label>
</div>
<div class="bk-social" aria-label="Song likes and sharing">${socialButtons(s)}<span data-song-counts="${e(s?.id || "")}">▶ <span data-song-plays>${count(s?.plays)}</span><span class="sr-only"> plays</span></span></div>
<p class="bk-msg" data-bk-msg role="status" aria-live="polite"></p>
<section class="bk-up-next" data-bk-queue hidden aria-labelledby="bk-up-next-title"><div class="bk-queue-heading"><h4 class="bk-chapter-title" id="bk-up-next-title">Up next</h4><button type="button" class="bk-queue-button" data-queue-action="clear" aria-label="Clear your queue">Clear</button></div><ol class="bk-queue-list" data-bk-queue-list></ol></section><section class="bk-playlists" data-bk-playlists aria-labelledby="bk-pl-title"><h4 class="bk-chapter-title" id="bk-pl-title">My playlists</h4><div class="bk-pl-row"><label class="sr-only" for="bk-pl-select">Choose a saved playlist</label><select id="bk-pl-select" class="bk-pl-select" data-pl-select><option value="">No playlists saved yet</option></select><button type="button" class="bk-queue-button" data-pl-play disabled>Play list</button><button type="button" class="bk-queue-button" data-pl-delete disabled>Delete</button></div><form class="bk-pl-row" data-pl-save><label class="sr-only" for="bk-pl-name">Name for the new playlist</label><input id="bk-pl-name" class="bk-pl-name" data-pl-name maxlength="40" placeholder="Name a new playlist" autocomplete="off"><button type="submit" class="bk-queue-button">Save as playlist</button></form><p class="bk-pl-hint">Touch a song to play it. Use the &#8943; on any song to add it to Up next, then save Up next as a playlist.</p></section>
${soundPanel}
<p class="bk-expression-quiet"><span data-expression-line>Let the music comfort your heart.</span><em data-expression-answer>Music is the embrace.</em></p>
</div>`;
}

const bookLinks = `<div class="songbook-links"><a class="songbook-link" href="${YOUTUBE}" target="_blank" rel="noopener">Watch on YouTube<span class="sr-only"> (opens in a new tab)</span></a><a class="songbook-link" href="/music/share">Share your song</a></div>`;

export function songsBody({ songs = [], genres = [], selectedId = "", owner = false } = {}) {
  songs = list(songs); genres = list(genres);
  const chs = chapters(songs, genres);
  const ordered = chs.flatMap((c) => c.songs);
  const first = ordered.find(s => s.id === selectedId) || ordered[0] || null;
  const used = genres;
  const filters = used.length ? `<div class="songs-filters bk-filters" role="group" aria-label="Choose a kind of song">
<button type="button" class="songs-filter" data-song-filter="all" aria-pressed="true">All <span class="songs-count">${songs.length}</span></button>
${used.map((g) => `<button type="button" class="songs-filter" data-song-filter="${e(g.id)}" aria-pressed="false">${e(g.name)} <span class="songs-count">${songs.filter((s) => s.genre === g.id).length}</span></button>`).join("")}</div>` : "";
  const contents = chs.map((c, i) => `<section class="bk-chapter${c.community ? " bk-chapter-community" : ""}" data-bk-chapter="${e(c.key)}" aria-labelledby="bk-ch-${i}">
<h4 class="bk-chapter-title" id="bk-ch-${i}"><span class="bk-chapter-num">Chapter ${roman(i)}</span>${e(c.title)}</h4>
<ul class="bk-entries">${c.songs.map((s) => bookEntry(s, genres, owner)).join("")}</ul></section>`).join("");
  const book = `<div class="songbook" data-songbook data-bk-first="${e(first ? first.id : "")}" data-bk-selected="${e(selectedId)}" data-bk-view="${selectedId ? "now" : "list"}">
<button type="button" class="songbook-cover" data-book-open aria-expanded="true" aria-controls="songbook-pages">
<span class="songbook-cover-frame"><span class="songbook-cover-orn" aria-hidden="true"></span><span class="songbook-cover-kicker">The Book of</span><span class="songbook-cover-title">Songs of<br>SAMADHI LOVE</span><span class="songbook-cover-rule" aria-hidden="true"></span><span class="songbook-cover-hint">Open the book</span></span></button>
<div class="scroll-shelf" data-scroll-shelf><button type="button" class="scroll-closed" data-scroll-open="dedication" aria-controls="songbook-pages"><span class="scroll-roll"><span class="scroll-label"><b>The Dedication</b><i>by SAMADHI LOVE</i></span></span><span class="scroll-seal" aria-hidden="true">S</span><span class="scroll-hint">Touch to unroll</span></button><button type="button" class="scroll-closed" data-scroll-open="songs" aria-controls="songbook-pages"><span class="scroll-roll"><span class="scroll-label"><b>The Player</b><i>All the songs &#183; playlists</i></span></span><span class="scroll-seal" aria-hidden="true">&#9654;</span><span class="scroll-hint">Touch to unroll</span></button></div>
<div class="songbook-pages" id="songbook-pages">
<div class="scroll-homebar"><a class="scroll-homebtn" href="/">${homeIco}Home page</a><button type="button" class="scroll-homebtn" data-scroll-back>&#8592; Back to the scrolls</button></div>
<div class="bk-tabs bk-spread-tabs" role="group" aria-label="Book spreads"><button type="button" class="bk-tab" data-book-section="dedication" aria-pressed="${selectedId ? "false" : "true"}">The Dedication</button><button type="button" class="bk-tab" data-book-section="songs" aria-pressed="${selectedId ? "true" : "false"}">The Player</button><a class="bk-close bk-leave" href="/">&#8592; Leave the music</a><button type="button" class="bk-close" data-book-close>Roll up the scroll</button></div>
<button type="button" class="scroll-rod scroll-rod-top" data-scroll-rollup>Touch to roll up</button>
<div class="scroll-body" data-scroll-body>
${dedicationSpread({ artworkAvailable: !!dedicationAssets().plate, hidden: !!selectedId })}
<div data-book-spread="songs"${selectedId ? "" : " hidden"}>
<div class="bk-tabs bk-song-tabs" role="group" aria-label="Song pages"><button type="button" class="bk-tab" data-bk-tab="list" aria-pressed="true">List</button><button type="button" class="bk-tab" data-bk-tab="now" aria-pressed="false">Now playing</button></div>
<div class="bk-spread">
<div class="bk-page bk-page-left" data-bk-page="list"><h3 class="bk-page-head" tabindex="-1" data-bk-list-head>Contents</h3>
${filters}<p class="songs-status sr-only" aria-live="polite" data-songs-status></p>
<div class="bk-contents" data-songs-list>${contents || '<p class="songs-empty-title">New songs are on the way.</p>'}</div>
<p class="songs-empty-filter bk-empty" data-songs-empty hidden>No songs in this kind yet. Choose All to hear everything.</p>
</div>
<div class="bk-page bk-page-right" data-bk-page="now">${nowPage(first, genres)}</div>
</div></div></div>
<span class="scroll-rod scroll-rod-bottom" data-scroll-rod-bottom aria-hidden="true"></span></div></div>`;
  return `<section class="songs-library songs-library-book"><div class="wrap">
<p class="eyebrow">The Songs</p><h2 class="section-title">Music for the heart</h2>
${songs.length ? `<p class="section-intro">Open the Player scroll and touch any song to play it. It moves on to the next song in the chapter you have chosen.</p>` : ""}
${bookLinks}
${book}
<div class="songs-studio"><p>Want to make music of your own?</p><a class="btn btn-ghost" href="/studio">Open Versual Studio</a></div>
</div></section>`;
}

export function latestSongs({ songs = [], genres = [] } = {}) {
  songs = list(songs); genres = list(genres);
  if (!songs.length) return "";
  const newest = [...songs].sort((a, b) => String(b.created || "").localeCompare(String(a.created || ""))).slice(0, 3);
  return `<section class="songs-latest"><div class="wrap">
<p class="eyebrow">New music</p><h2 class="section-title">Latest songs</h2>
<ul class="songs-latest-list">${newest.map((s) => `<li class="song-row" data-song-card="${e(s.id)}"><img class="song-row-cover" src="${e(coverOf(s))}" alt="" width="72" height="72" loading="lazy" decoding="async">
<div class="song-row-text"><h3 class="song-title" dir="auto">${e(s.title)}</h3>${genreName(genres, s.genre) ? `<p class="song-genre">${e(genreName(genres, s.genre))}</p>` : ""}</div>${playButton(s)}</li>`).join("")}</ul>
<a class="btn btn-gold songs-all" href="/music">Listen to all songs</a></div></section>`;
}

export function playerMarkup({ songs = [], genres = [], ordered = false } = {}) {
  songs = list(songs); genres = list(genres);
  // Only safe public fields. Never include contact details such as email.
  // `ordered`: an album page (the Zodiac Frequency) plays its tracks in its own order.
  const playable = songs.filter((s) => s && s.audio);
  const catalogue = (ordered ? playable : bookOrder(playable, genres)).map((s) => {
    const o = { id: String(s.id), title: String(s.title || ""), genre: String(s.genre || ""), genreName: genreName(genres, s.genre),
      audio: media(s.audio), cover: coverOf(s), plays: Number(s.plays || 0), likes: Number(s.likes || 0), liked: !!s.liked };
    if (s.animatedCover && /^media\/[a-f0-9]{12}\.mp4$/.test(s.animatedCover.video) && /^media\/[a-f0-9]{12}\.jpg$/.test(s.animatedCover.poster)) {
      o.animatedCover = { video: media(s.animatedCover.video), poster: media(s.animatedCover.poster), type: "video/mp4" };
    }
    if (s.lyrics) o.lyrics = String(s.lyrics);
    if (s.note) o.note = String(s.note);
    if (isCommunity(s)) { o.source = "community"; if (s.guestName) o.guestName = String(s.guestName); }
    return o;
  });
  const json = JSON.stringify(catalogue).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  return `<script type="application/json" id="songs-catalogue">${json}</script>
<audio id="songs-audio" preload="none" hidden></audio>
<div class="songs-player" data-songs-player role="region" aria-label="Song player" hidden>
<img class="songs-player-cover" data-sp-cover src="${SONG_DEFAULT_COVER}" alt="" width="56" height="56">
<div class="songs-player-meta"><p class="songs-player-title" data-sp-title dir="auto"></p><p class="songs-player-sub" data-sp-sub></p></div>
<div class="songs-player-controls">
<button type="button" class="songs-pbtn" data-sp-shuffle aria-pressed="false" aria-label="Shuffle">${shuffleIco}</button>
<button type="button" class="songs-pbtn" data-sp-prev aria-label="Previous song">${prevIco}</button>
<button type="button" class="songs-pbtn songs-pbtn-main" data-sp-toggle aria-label="Play">${playIco}${pauseIco}</button>
<button type="button" class="songs-pbtn" data-sp-next aria-label="Next song">${nextIco}</button></div>
<div class="songs-player-seek"><span class="songs-time" data-sp-now>0:00</span>
<input type="range" class="songs-range" data-sp-seek min="0" max="0" step="1" value="0" aria-label="Seek" aria-valuetext="0:00" disabled>
<span class="songs-time" data-sp-dur>--:--</span></div>
<label class="songs-player-vol"><span class="sr-only">Volume</span>${volIco}<input type="range" class="songs-range" data-sp-vol min="0" max="1" step="0.05" value="1"></label>
<div class="songs-player-extra"><button type="button" class="bk-social-btn sh-button songs-player-like" data-song-like="" data-sp-like aria-pressed="false" aria-label="Like this song" disabled><span class="sh-knob" aria-hidden="true"><span class="sh-num" data-like-count>0</span></span></button><a class="songs-player-open" href="/music#player" data-sp-open>Open the Player</a><button type="button" class="songs-pbtn songs-player-tuck" data-sp-tuck aria-expanded="true" aria-label="Tuck the music ribbon away">${tuckIco}</button></div>
<p class="songs-player-msg" data-sp-msg role="status" aria-live="polite"></p>
</div>`;
}

// ---------- Owner ----------
const note = (text, kind = "ok") => (text ? `<p class="owner-note ${kind}" role="status">${e(text)}</p>` : "");

export function ownerSongsPage({ songs = [], genres = [], message = "", sort = "", source = null } = {}) {
  songs = list(songs); genres = list(genres);
  const manual = songs.slice();
  if (sort === "plays") songs = songs.slice().sort((a, b) => (b.plays || 0) - (a.plays || 0));
  const canMove = (s, direction) => {
    const chapter = manual.filter(other => s.source === "community" ? other.source === "community" : other.source !== "community" && other.genre === s.genre);
    return direction === "up" ? chapter.indexOf(s) > 0 : chapter.indexOf(s) < chapter.length - 1;
  };
  const inUse = (id) => songs.filter((s) => s.genre === id).length;
  const rows = songs.map((s, i) => `<li class="owner-item owner-songs-item">
<div class="owner-songs-row"><img src="${e(coverOf(s))}" alt="" width="64" height="64" class="owner-songs-cover"><div><span class="badge">${e(genreName(genres, s.genre) || "No genre")}</span>
<strong dir="auto">${e(s.title || "(no title)")}</strong><small>${e(String(s.updated || s.created || "").slice(0, 10))} · ${count(s.plays)} plays · ${count(s.likes)} likes</small></div></div>
<div class="owner-actions">
<form method="post" action="/owner/songs/reorder"><input type="hidden" name="id" value="${e(s.id)}"><input type="hidden" name="direction" value="up"><button type="submit"${canMove(s, "up") ? "" : " disabled"} aria-label="Move ${e(s.title)} up">Up</button></form>
<form method="post" action="/owner/songs/reorder"><input type="hidden" name="id" value="${e(s.id)}"><input type="hidden" name="direction" value="down"><button type="submit"${canMove(s, "down") ? "" : " disabled"} aria-label="Move ${e(s.title)} down">Down</button></form>
<a class="btn btn-ghost" href="/owner/songs/edit?id=${encodeURIComponent(s.id)}">Edit</a>
<form method="post" action="/owner/songs/delete" data-song-confirm="Delete &quot;${e(s.title)}&quot; and its recording forever?"><input type="hidden" name="id" value="${e(s.id)}"><button type="submit" class="danger">Delete</button></form>
</div></li>`).join("");
  const genreRows = genres.map((g) => `<li class="owner-songs-genre">
<form method="post" action="/owner/songs/genres" class="owner-songs-inline"><input type="hidden" name="action" value="rename"><input type="hidden" name="id" value="${e(g.id)}">
<label><span class="sr-only">Name for ${e(g.name)}</span><input name="name" required maxlength="60" value="${e(g.name)}"></label><button type="submit">Rename</button></form>
${inUse(g.id) ? `<small>${inUse(g.id)} song${inUse(g.id) > 1 ? "s" : ""}</small>` : `<form method="post" action="/owner/songs/genres" data-song-confirm="Delete the genre &quot;${e(g.name)}&quot;?"><input type="hidden" name="action" value="delete"><input type="hidden" name="id" value="${e(g.id)}"><button type="submit" class="danger">Delete</button></form>`}
</li>`).join("");
  const sourceLabel = source
    ? `<p class="owner-songs-source" data-owner-songs-source>Showing <strong>${songs.length} song${songs.length === 1 ? "" : "s"}</strong>${source.host ? ` on <code>${e(source.host)}</code>` : ""} (${source.environment === "public" ? "Live site" : "Preview"} · ${source.storeKind === "app-storage+postgresql" ? "PostgreSQL catalogue" : source.storeKind === "folder" ? "Test folder store" : "Storage unavailable"}). <a href="/owner/songs/diagnostic.json">Catalogue check (JSON)</a></p>`
    : "";
  return `<p><a href="/owner">← Back</a></p><h1>Songs</h1>${note(message)}${sourceLabel}
<nav class="owner-buttons" aria-label="Song order"><a class="btn btn-ghost" href="/owner/songs">Chapter order</a><a class="btn btn-ghost" href="/owner/songs?sort=plays"${sort === "plays" ? ' aria-current="true"' : ""}>Most played</a></nav>
<div class="owner-buttons"><a class="btn btn-gold" href="/owner/songs/new">New Song</a><a class="btn btn-ghost" href="/music" target="_blank" rel="noopener">See the Songs page</a><a class="btn btn-ghost" href="/owner/songs/submissions">Shared songs waiting</a><a class="btn btn-ghost" href="/owner/songs/unfinished">Unfinished uploads</a><a class="btn btn-gold" href="/owner/songs/import">Import songs</a></div>
<h2>Your songs, in playing order</h2>
${rows ? `<ul class="owner-list">${rows}</ul>` : `<p class="owner-empty">No songs yet. Start with New Song.</p>`}
<h2>Genres</h2>
<p>A genre with songs in it cannot be deleted; move those songs first.</p>
${genreRows ? `<ul class="owner-list owner-songs-genres">${genreRows}</ul>` : `<p class="owner-empty">No genres yet. Add one below before uploading songs.</p>`}
<form method="post" action="/owner/songs/genres" class="owner-form owner-songs-add"><input type="hidden" name="action" value="add">
<label>New genre<input name="name" required maxlength="60" placeholder="Devotional, Chants, Healing…"></label>
<div class="owner-buttons"><button class="btn btn-gold" type="submit">Add genre</button></div></form>`;
}

export function ownerSongEditor({ song = null, genres = [], message = "" } = {}) {
  genres = list(genres);
  const s = song || {};
  const isNew = !s.id;
  const opts = `<option value="">Choose a genre</option>` + genres.map((g) => `<option value="${e(g.id)}"${g.id === s.genre ? " selected" : ""}>${e(g.name)}</option>`).join("");
  const head = isNew ? "New Song" : "Edit Song";
  return `<p><a href="/owner/songs">← Back to Songs</a></p><h1>${head}</h1>${note(message, "warn")}
${genres.length ? "" : note("Please add a genre on the Songs page first.", "warn")}
<form method="post" action="${isNew ? "/owner/songs/upload" : "/owner/songs/save"}" enctype="multipart/form-data" class="owner-form owner-songs-form" data-song-form="${isNew ? "new" : "edit"}" novalidate>
${isNew ? "" : `<input type="hidden" name="id" value="${e(s.id)}"><input type="hidden" name="revision" value="${e(recordVersion(song))}">`}
${isNew ? `<label>Recording <small>(MP3 up to 30 MB; WAV, M4A/AAC, FLAC, OGG, AIFF or WMA up to 150 MB; MP4, MOV, WebM or MKV video up to 500 MB. MP3s are added as they are; other files become MP3 320 kbps. Choose several to upload one after another.)</small><input type="file" name="audio" accept=".mp3,.wav,.wave,.m4a,.m4b,.aac,.flac,.ogg,.oga,.opus,.aiff,.aif,.aifc,.wma,.mp4,.mov,.webm,.mkv,.m4v,.avi,.3gp" multiple required data-song-audio></label>
<label class="owner-check"><input type="checkbox" name="normalize" value="on"> Even out volume <small>(optional: makes MP3s play at the same loudness as your other songs; takes a little longer)</small></label>`
  : `<p class="current"><audio controls preload="none" src="${e(media(s.audio))}"></audio></p>`}
<label>Title <small data-song-title-hint>${isNew ? "(optional: leave blank to use the embedded title or file name; batches use embedded titles or file names)" : ""}</small><input name="title" maxlength="160" dir="auto" value="${e(s.title || "")}"${isNew ? "" : " required"} data-song-title></label>
<label>Genre<select name="genre" required>${opts}</select></label>
<label>Cover picture <small>(optional; JPG, PNG or WebP up to 12 MB)</small><input type="file" name="cover" accept="image/jpeg,image/png,image/webp" data-song-cover></label>
${s.cover ? `<p class="current"><img src="${e(media(s.cover))}" alt="" width="120"> <label class="choice"><input type="checkbox" name="removeCover" value="1"> Remove this cover</label></p>` : ""}
<label>Animated cover <small>(optional; silent looping MP4/WebM or animated GIF/WebP, up to 50 MB and 15 seconds; about 5–15 seconds works well. Converted to a small, silent video with a still poster.)</small><input type="file" name="animatedCover" accept=".mp4,.webm,.gif,.webp" data-song-animation></label>
${s.animatedCover?.poster ? `<p class="current"><img src="${e(media(s.animatedCover.poster))}" alt="Current animated cover poster" width="120"> <label class="choice"><input type="checkbox" name="removeAnimation" value="1"> Remove animated cover</label></p>` : ""}
<label>Lyrics <small>(optional)</small><textarea name="lyrics" rows="12" dir="auto">${e(s.lyrics || "")}</textarea></label>
<label>A note about it <small>(optional, up to 500 characters)</small><input name="note" maxlength="500" dir="auto" value="${e(s.note || "")}"></label>
<div class="owner-songs-progress" data-song-progress hidden><ol class="owner-songs-files" data-song-files></ol></div>
<p class="owner-songs-error owner-note warn" data-song-error role="alert" hidden></p>
<div class="owner-buttons"><button class="btn btn-gold" type="submit">${isNew ? "Upload" : "Save changes"}</button><a class="btn btn-ghost" href="/owner/songs">Cancel</a></div>
</form>${isNew ? "" : `<form method="post" action="/owner/songs/replace" enctype="multipart/form-data" class="owner-form owner-songs-form" data-song-form="replace">
<h2>Replace recording</h2><p>Keep this song’s title, cover, lyrics, plays and likes. The old recording stays safe until the replacement is saved.</p>
<input type="hidden" name="replaceSongId" value="${e(s.id)}"><input type="hidden" name="revision" value="${e(recordVersion(song))}">
<label>Replacement recording<input type="file" name="audio" required data-song-audio accept=".mp3,.wav,.wave,.m4a,.m4b,.aac,.flac,.ogg,.oga,.opus,.aiff,.aif,.aifc,.wma,.mp4,.mov,.webm,.mkv,.m4v,.avi,.3gp"></label>
<label class="owner-check"><input type="checkbox" name="normalize" value="on"> Even out volume</label>
<div data-song-progress hidden><ol class="owner-songs-files" data-song-files></ol></div><p class="owner-note warn" data-song-error role="alert" hidden></p>
<button class="btn btn-gold" type="submit">Replace recording</button><noscript><p>Enable JavaScript to use the safe resumable recording uploader.</p></noscript></form>`}`;
}
