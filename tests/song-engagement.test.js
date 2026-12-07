import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { Readable } from "node:stream";
import { applySongEvent, reportSongEvent, songCounts, visitorFor, formatSongCount, handleSongStats, removeLocalSongCounts } from "../lib/song-stats.js";
import { songsBody, ownerSongEditor, ownerSongsPage, playerMarkup } from "../lib/song-pages.js";
import { pages, setRequest } from "../lib/pages.js";
import { metadataQuery, withStoreTransaction, exportDatabase, metadataPool } from "../lib/metadata.js";

const at = Date.UTC(2026, 11, 6), songs = [{ id: "alpha", title: "A song", genre: "healing", audio: "media/a.mp3", note: "A note", lyrics: "Words", plays: 1240, likes: 85, cover: "media/a.jpg" },
  { id: "beta", title: "B song", genre: "healing", audio: "media/b.mp3", plays: 999, likes: 2 }];
const genres = [{ id: "healing", name: "Healing" }];
const state = () => ({ songs, stats: {}, events: [] });
function memoryStore() {
  const data = new Map([["site/songs.json", Buffer.from(JSON.stringify({ songs, genres }))]]);
  return { data, getBytes: async key => data.get(key) || null, putBytes: async (key, bytes) => { data.set(key, bytes); } };
}
const play = (s, options = {}) => applySongEvent(s, { id: "alpha", hash: "anonymous", kind: "play", now: at, ...options });
const like = (s, liked, options = {}) => applySongEvent(s, { id: "alpha", hash: "anonymous", kind: "like", liked, now: at, ...options });

test("plays deduplicate per visitor/song/hour and reopen after exactly one hour", () => {
  const s = state();
  assert.equal(play(s).plays, 1); assert.equal(play(s).plays, 1);
  assert.equal(play(s, { id: "beta" }).plays, 1);
  assert.equal(play(s, { hash: "another" }).plays, 2);
  assert.equal(play(s, { now: at + 3600000 }).plays, 3);
  const precise = state();
  play(precise, { now: at + 999 });
  precise.events[0].created_at = new Date(at + 999); // PostgreSQL returns Date objects, including milliseconds.
  assert.equal(play(precise, { now: at + 3600500 }).plays, 1);
  assert.equal(play(precise, { now: at + 3600999 }).plays, 2);
});
test("all play reports, including duplicates, obey the 120/hour limit", () => {
  const s = state();
  for (let i = 0; i < 120; i++) play(s);
  assert.equal(s.stats.alpha.plays, 1);
  assert.throws(() => play(s), e => e.status === 429);
  assert.equal(play(s, { now: at + 3600000 }).plays, 2);
});
test("unknown and unapproved songs never get counters/events", () => {
  const s = state();
  assert.throws(() => play(s, { id: "pending" }), e => e.status === 404);
  assert.throws(() => like(s, true, { id: "missing" }), e => e.status === 404);
  assert.deepEqual(s.stats, {}); assert.equal(s.events.length, 0);
});
test("likes are idempotent, reversible and anonymous per song", () => {
  const s = state();
  assert.equal(like(s, false).likes, 0);
  assert.equal(like(s, true).likes, 1); assert.equal(like(s, true).likes, 1);
  assert.equal(like(s, true, { hash: "another" }).likes, 2);
  assert.equal(like(s, false).likes, 1); assert.equal(like(s, false).likes, 1);
  assert.equal(like(s, true).liked, true);
  assert.equal(s.events.filter(e => e.visitor_hash === "anonymous").length, 1);
  assert.throws(() => like(s, "true"), /valid song action/);
});
test("60 actual like changes per visitor/hour across songs; repeats are not changes", () => {
  const s = state();
  for (let i = 0; i < 60; i++) like(s, i % 2 === 0, { now: at + i });
  assert.equal(like(s, false, { now: at + 60 }).likes, 0);
  assert.throws(() => like(s, true, { id: "beta", now: at + 61 }), e => e.status === 429);
  assert.equal(like(s, true, { now: at + 3600100 }).likes, 1);
});
test("local test store serializes concurrent reports and keeps per-visitor state private", async () => {
  const store = memoryStore();
  await Promise.all(Array.from({ length: 12 }, (_, i) => reportSongEvent(store, { id: "alpha", hash: i % 2 ? "one" : "two", kind: "play", now: at })));
  await Promise.all(["one", "one", "two"].map(hash => reportSongEvent(store, { id: "alpha", hash, kind: "like", liked: true, now: at })));
  const [a] = await songCounts(store, songs, "one");
  assert.equal(a.plays, 2); assert.equal(a.likes, 2); assert.equal(a.liked, true);
  assert.equal((await songCounts(store, songs, "stranger"))[0].liked, false);
  await removeLocalSongCounts(store, "alpha");
  assert.equal((await songCounts(store, songs, "one"))[0].plays, 0);
});
test("anonymous cookie is random, httpOnly, SameSite=Lax, one year; only its HMAC is stored", async () => {
  const store = memoryStore(), req = { headers: { host: "example.test" } };
  const v = await visitorFor(req, store, "test server secret");
  assert.match(v.cookie, /Max-Age=31536000; HttpOnly; SameSite=Lax; Secure/);
  assert.match(v.hash, /^[a-f0-9]{64}$/);
  const cookie = v.cookie.split(";")[0], raw = cookie.split("=")[1];
  assert.notEqual(v.hash, raw);
  const next = await visitorFor({ headers: { cookie } }, store, "test server secret");
  assert.equal(next.hash, v.hash); assert.equal(next.cookie, null);
  assert.notEqual((await visitorFor(req, store, "test server secret")).hash, v.hash);
  await reportSongEvent(store, { id: "alpha", hash: v.hash, kind: "play", now: at });
  const saved = store.data.get("site/song-stats-local.json").toString();
  assert.ok(!saved.includes(raw)); assert.doesNotMatch(saved, /"ip"|"email"|"name"/);
});
test("missing server secret is generated once in owner settings without dropping settings", async () => {
  const store = memoryStore(); await store.putBytes("ai/settings.json", Buffer.from('{"guide":false}'));
  await Promise.all(Array.from({ length: 4 }, () => visitorFor({ headers: {} }, store, "")));
  const settings = JSON.parse(store.data.get("ai/settings.json"));
  assert.equal(settings.guide, false); assert.match(settings.songVisitorSecret, /^[a-f0-9]{64}$/);
  const previous = settings.songVisitorSecret;
  await visitorFor({ headers: {} }, store, "");
  assert.equal(JSON.parse(store.data.get("ai/settings.json")).songVisitorSecret, previous);
});
async function endpoint(path, body, headers = {}, method = "POST") {
  const req = Readable.from([Buffer.from(typeof body === "string" ? body : JSON.stringify(body || {}))]);
  req.method = method; req.headers = { host: "example.test", origin: "https://example.test", "content-type": "application/json", ...headers };
  let response;
  await handleSongStats(req, {}, path, (_res, status, bytes, _type, out) => { response = { status, body: JSON.parse(bytes), headers: out }; }, memoryStore());
  return response;
}
test("public JSON API validates IDs, JSON, like booleans, methods, size and same origin", async () => {
  assert.equal((await endpoint("/music/api/play", { id: "alpha" })).body.count, 1);
  assert.equal((await endpoint("/music/api/like", { id: "alpha", liked: true })).body.liked, true);
  assert.equal((await endpoint("/music/api/play", { id: "pending" })).status, 404);
  assert.equal((await endpoint("/music/api/play", { id: "<script>" })).status, 400);
  assert.equal((await endpoint("/music/api/like", { id: "alpha", liked: 1 })).status, 400);
  assert.equal((await endpoint("/music/api/play", "{invalid")).status, 400);
  assert.equal((await endpoint("/music/api/play", { id: "alpha" }, { origin: "https://evil.test" })).status, 403);
  assert.equal((await endpoint("/music/api/play", { id: "alpha" }, { "content-type": "text/plain" })).status, 415);
  assert.equal((await endpoint("/music/api/play", {}, {}, "GET")).status, 405);
  assert.equal((await endpoint("/music/api/play", { id: "alpha", excess: "x".repeat(5000) })).status, 400);
  const result = await endpoint("/music/api/stats", {}, {}, "GET");
  assert.equal(result.status, 200); assert.equal(result.body.songs.length, 2);
  assert.match(result.headers["Cache-Control"], /no-store/);
  assert.doesNotMatch(JSON.stringify(result.body), /visitor_hash|audio|lyrics|secret/i);
});
test("server-rendered book has compact inline counts, per-song accessible like/share and private Edit links", () => {
  const html = songsBody({ songs, genres });
  assert.match(html, /1,240/); assert.match(html, /data-song-like="alpha"/);
  assert.match(html, /data-song-share="beta"/); assert.match(html, /aria-pressed="false"/);
  assert.doesNotMatch(html, /\/owner\/songs\/edit/);
  assert.match(songsBody({ songs, genres, owner: true }), /\/owner\/songs\/edit\?id=alpha/);
  assert.equal(formatSongCount(9999), "9,999"); assert.equal(formatSongCount(12400), "12.4K");
  assert.equal(formatSongCount(10000), "10K");
});
test("shared-song SSR uses the requested cover/title/canonical, with only plain music in sitemap routing", () => {
  setRequest("https://samadhi-love.com", "/music");
  const html = pages.route("/music", new URLSearchParams("song=beta"), { music: { songs, genres } });
  assert.match(html, /data-bk-selected="beta"/); assert.match(html, /data-bk-view="now"/);
  assert.match(html, /property="og:title" content="B song/);
  assert.match(html, /property="og:image" content="https:\/\/samadhi-love.com\/images\/song-default.png"/);
  assert.match(html, /rel="canonical" href="https:\/\/samadhi-love.com\/music\?song=beta"/);
  assert.match(html, /name="twitter:title" content="B song/);
  assert.match(html, /noindex/);
  const withCover = pages.route("/music", new URLSearchParams("song=alpha"), { music: { songs, genres } });
  assert.match(withCover, /property="og:image" content="https:\/\/samadhi-love.com\/media\/a.jpg"/);
  assert.match(withCover, /song-engagement.js/);
  const catalogue = JSON.parse(playerMarkup({ songs, genres }).match(/<script[^>]*>(.*?)<\/script>/s)[1]);
  assert.equal(catalogue[0].plays, 1240);
});
test("owner replacement uses resumable uploader and preserves separate metadata editing; Most played sorts without changing chapter order", () => {
  const html = ownerSongEditor({ song: songs[0], genres });
  assert.match(html, /data-song-form="replace"/); assert.match(html, /name="replaceSongId" value="alpha"/);
  assert.match(html, /Replace recording/); assert.match(html, /Even out volume/);
  assert.match(html, /name="revision"/); assert.match(html, /data-song-audio/);
  const list = ownerSongsPage({ songs: songs.slice().reverse(), genres, sort: "plays" });
  assert.match(list, /Most played/); assert.match(list, /1,240 plays · 85 likes/);
  assert.ok(list.indexOf("A song") < list.indexOf("B song"));
});
const source = await readFile(new URL("../public/song-engagement.js", import.meta.url), "utf8");
const sandbox = { window: {}, console }; vm.runInNewContext(source, sandbox);
const meterFactory = sandbox.window.SongEngagement.createListeningMeter;
const sample = (meter, time, now = time, extra = {}) => meter.sample({ id: "alpha", time, now: now * 1000, duration: 100, playing: true, rate: 1, ...extra });
test("client only reports after 30 actual seconds, accumulates across pauses, and does not count seeks", () => {
  const meter = meterFactory();
  for (let i = 0; i < 30; i++) assert.equal(sample(meter, i), false);
  assert.equal(sample(meter, 30), true);
  meter.reported("alpha", 30000);
  assert.equal(sample(meter, 31), false);
  const seek = meterFactory();
  sample(seek, 0); assert.equal(sample(seek, 80, 1, { seeking: true }), false);
  assert.equal(sample(seek, 80, 2), false); assert.equal(sample(seek, 81, 3), false);
  const paused = meterFactory();
  for (let i = 0; i <= 15; i++) sample(paused, i);
  sample(paused, 15, 100, { playing: false });
  for (let i = 0; i < 15; i++) assert.equal(sample(paused, 15 + i, 101 + i), false);
  assert.equal(sample(paused, 30, 116), true);
});
test("short tracks count when heard completely; changing tracks cannot transfer listening time", () => {
  const meter = meterFactory();
  for (let i = 0; i < 8; i++) assert.equal(sample(meter, i, i, { duration: 8 }), false);
  assert.equal(sample(meter, 8, 8, { duration: 8 }), true);
  assert.equal(sample(meter, 0, 9, { id: "beta" }), false);
  assert.equal(sample(meter, 1, 10, { id: "beta" }), false);
});
test("listening totals survive browsing without counting away-time; blocked storage is harmless", () => {
  let saved = null;
  const storage = { getItem: () => saved, setItem: (_key, value) => { saved = value; } };
  const before = meterFactory(storage);
  for (let i = 0; i <= 20; i++) sample(before, i);
  before.flush();
  const after = meterFactory(storage);
  assert.equal(sample(after, 20, 500), false);
  for (let i = 1; i < 10; i++) assert.equal(sample(after, 20 + i, 500 + i), false);
  assert.equal(sample(after, 30, 510), true);
  after.reported("alpha", 510000);
  const another = meterFactory(storage);
  assert.equal(sample(another, 30, 511), false);
  const blocked = meterFactory({ getItem() { throw Error("blocked"); }, setItem() { throw Error("blocked"); } });
  assert.doesNotThrow(() => { sample(blocked, 0); sample(blocked, 1); blocked.flush(); });
});
test("frontend sharing has native share, clipboard fallback and no autoplay for shared links", async () => {
  assert.match(source, /navigator\.share/); assert.match(source, /clipboard\.writeText/);
  assert.match(source, /Link copied/); assert.match(source, /\/music\?song=/);
  const player = await readFile(new URL("../public/songs.js", import.meta.url), "utf8");
  assert.match(player, /SongEngagement\.attach/); assert.match(player, /data-bk-selected/);
  assert.match(player, /view\("now", false\)/);
});
test("audio event integration counts a whole short track, including the first and final sample", async () => {
  const events = {}, posts = [];
  let clock = at;
  const audio = { currentTime: 0, duration: 8, playbackRate: 1, paused: false, ended: false, seeking: false,
    addEventListener: (name, fn) => { (events[name] ||= []).push(fn); } };
  const doc = { getElementById: () => ({ textContent: JSON.stringify(songs) }), querySelectorAll: () => [], addEventListener() {}, hidden: true };
  const browser = { window: { addEventListener() {}, location: { origin: "https://example.test" } }, document: doc, console,
    navigator: {}, setInterval() {}, Date: { now: () => clock },
    fetch: async (url, options) => { posts.push({ url, body: JSON.parse(options.body) }); return { ok: true, json: async () => ({ ok: true, id: "alpha", plays: 1, likes: 0, liked: false }) }; } };
  vm.runInNewContext(source, browser);
  browser.window.SongEngagement.attach(audio, () => songs[0]);
  const emit = name => (events[name] || []).forEach(fn => fn());
  emit("play");
  for (let i = 1; i <= 7; i++) { clock += 1000; audio.currentTime = i; emit("timeupdate"); }
  assert.equal(posts.length, 0);
  clock += 1000; audio.currentTime = 8; audio.ended = true; audio.paused = true;
  emit("pause"); emit("ended");
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(posts.length, 1); assert.equal(posts[0].url, "/music/api/play"); assert.equal(posts[0].body.id, "alpha");
});

test("PostgreSQL counters/events, backups and cascading deletion use real transactions", { skip: process.env.RUN_SONG_STATS_PG !== "1" }, async () => {
  const id = "engagement-test-" + Date.now(), genre = id + "-genre";
  const song = { ...songs[0], id, genre };
  const store = { metadata: true, getBytes: async () => Buffer.from(JSON.stringify({ songs: [song] })) };
  let inserted = false;
  try {
    await withStoreTransaction(store, async () => {
      await metadataQuery("INSERT INTO website_genres(id,position,name,payload) VALUES($1,9999,'Temporary test',$2)", [genre, JSON.stringify({ id: genre, name: "Temporary test" })]);
      await metadataQuery("INSERT INTO website_songs(id,position,title,genre,audio,cover,payload) VALUES($1,9999,$2,$3,$4,$5,$6)", [id, song.title, genre, song.audio, song.cover || "", JSON.stringify(song)]);
    }); inserted = true;
    await Promise.all(Array.from({ length: 10 }, (_, i) => reportSongEvent(store, { id, hash: "test-anon-" + (i % 2), kind: "play", now: at })));
    await Promise.all(Array.from({ length: 10 }, (_, i) => reportSongEvent(store, { id, hash: "test-anon-" + (i % 2), kind: "like", liked: true, now: at })));
    const [result] = await songCounts(store, [song], "test-anon-1");
    assert.equal(result.plays, 2); assert.equal(result.likes, 2); assert.equal(result.liked, true);
    const unliked = await reportSongEvent(store, { id, hash: "test-anon-1", kind: "like", liked: false, now: at });
    assert.equal(unliked.likes, 1); assert.equal(unliked.liked, false);
    assert.equal((await reportSongEvent(store, { id, hash: "test-anon-1", kind: "like", liked: false, now: at })).likes, 1);
    const reliked = await reportSongEvent(store, { id, hash: "test-anon-1", kind: "like", liked: true, now: at });
    assert.equal(reliked.likes, 2); assert.equal(reliked.liked, true);
    const backup = await exportDatabase(store);
    assert.ok(backup.songStats.some(s => s.song_id === id));
    assert.ok(backup.songEvents.some(s => s.song_id === id));
    await metadataQuery("DELETE FROM website_songs WHERE id=$1", [id]);
    const counts = await metadataQuery("SELECT (SELECT COUNT(*) FROM song_stats WHERE song_id=$1)::int AS stats,(SELECT COUNT(*) FROM song_events WHERE song_id=$1)::int AS events", [id]);
    assert.equal(counts.rows[0].stats, 0); assert.equal(counts.rows[0].events, 0);
  } finally {
    if (inserted) {
      await metadataQuery("DELETE FROM website_songs WHERE id=$1", [id]);
      await metadataQuery("DELETE FROM website_genres WHERE id=$1", [genre]);
    }
    await metadataPool().end();
  }
});
