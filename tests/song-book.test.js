import test from "node:test";
import assert from "node:assert/strict";
import { songsBody, playerMarkup, ownerSongsPage, latestSongs, ownerSongEditor } from "../lib/song-pages.js";
import { guestSongForm, guestSongThanks, songModerationPage } from "../lib/song-share-pages.js";

const genres = [{ id: "g1", name: "Chants" }, { id: "g2", name: "Healing" }];
const songs = [
  { id: "a", title: "Second chant", genre: "g2", audio: "songs/a.mp3", created: "2024-01-01" },
  { id: "b", title: "First chant", genre: "g1", audio: "songs/b.mp3", lyrics: "Om\nshanti", created: "2024-02-01" },
  { id: "c", title: "Guest hymn", genre: "g1", audio: "songs/c.mp3", source: "community", guestName: "Mira", email: "secret@x.io", created: "2024-03-01" },
];

test("music book: cover, chapters in genre order, community chapter last, links", () => {
  const h = songsBody({ songs, genres });
  assert.match(h, /data-book-open/); assert.match(h, /Songs of<br>SAMADHI LOVE/);
  assert.ok(h.indexOf("Chants") < h.indexOf("Healing") && h.indexOf("Healing") < h.indexOf("Songs from the Community"));
  assert.match(h, /Shared by Mira/); assert.doesNotMatch(h, /secret@x\.io/);
  assert.match(h, /https:\/\/www\.youtube\.com\/@Samadhi-love/); assert.match(h, /href="\/music\/share"/);
  assert.match(h, /data-song-filter="all"/); assert.match(h, /data-songs-list/); assert.match(h, /\/studio/);
});

test("catalogue: safe public fields only, book order", () => {
  const h = playerMarkup({ songs, genres });
  assert.doesNotMatch(h, /secret@x\.io|"email"/);
  const cat = JSON.parse(h.match(/<script[^>]*>(.*?)<\/script>/s)[1]);
  assert.deepEqual(cat.map((s) => s.id), ["b", "a", "c"]);
  assert.equal(cat[2].guestName, "Mira"); assert.equal(cat[2].source, "community"); assert.equal(cat[0].lyrics, "Om\nshanti");
  assert.equal((h.match(/<audio/g) || []).length, 1);
});

test("existing exports keep working", () => {
  assert.equal((latestSongs({ songs, genres }).match(/song-row"/g) || []).length, 3);
  assert.match(ownerSongsPage({ songs, genres }), /\/owner\/songs\/submissions/);
  assert.match(ownerSongsPage({ songs, genres }), /\/owner\/songs\/reorder/);
  assert.match(ownerSongEditor({ genres }), /\/owner\/songs\/upload/);
  assert.match(songsBody({}), /New songs are on the way/);
});

test("share form contract and moderation page", () => {
  const f = guestSongForm({ genres, token: "t<1" });
  for (const n of ["title", "genre", "name", "email", "note", "audio", "rights", "website", "token"]) assert.match(f, new RegExp(`name="${n}"`));
  assert.match(f, /enctype="multipart\/form-data"/); assert.match(f, /action="\/music\/share"/); assert.match(f, /value="t&lt;1"/);
  assert.match(f, /I made this song or have the right to share it, and it has no swearing, hateful, sexual or violent words\./);
  assert.doesNotMatch(f, /name="cover"|name="lyrics"/);
  assert.match(guestSongThanks(), /Thank you/);
  const m = songModerationPage({ submissions: [{ id: "s 1", title: "X", genre: "g1", name: "N", email: "n@x", note: "", created: "2024", status: "pending" }], genres });
  assert.match(m, /src="\/owner\/songs\/submissions\/s%201\/audio"/); assert.match(m, /preload="none"/);
  assert.match(m, /value="approve"/); assert.match(m, /value="reject"/); assert.match(m, /cannot be undone/);
});

test("Samadhi (Dec 8): a way home from the open scroll, and the music ribbon", () => {
  const h = songsBody({ songs, genres });
  assert.match(h, /class="scroll-homebtn" href="\/"[^>]*>.*Home page<\/a>/);
  assert.match(h, /data-scroll-back>&#8592; Back to the scrolls/);
  assert.match(h, /&#8592; Leave the music/, "the old way out is still there");
  const p = playerMarkup({ songs, genres });
  assert.match(p, /data-sp-like/); assert.match(p, /href="\/music#player" data-sp-open>Open the Player/); assert.match(p, /data-sp-tuck/);
  assert.equal((p.match(/<audio/g) || []).length, 1, "still one player for the whole page");
});
