// Anonymous first-party song engagement. No IP, name, email, or raw visitor ID
// enters either statistics table. All production mutations share song metadata's
// PostgreSQL transaction lock. STORE_DIR is the explicit local test-store mode.
import { createHmac, randomBytes } from "node:crypto";
import { metadataQuery, withStoreTransaction } from "./metadata.js";
import { readBody } from "./forms.js";

const HOUR = 3600_000, COOKIE = "sl_song_visitor", LOCAL = "site/song-stats-local.json";
const failure = (message, status = 400) => Object.assign(new Error(message), { status });
let localWrites = Promise.resolve();
export const formatSongCount = (value) => {
  const n = Math.max(0, Number(value) || 0);
  return n >= 10000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "K" : n.toLocaleString("en-US");
};
const countFor = (state, id, hash) => ({
  id, plays: Number(state.stats[id]?.plays || 0), likes: Number(state.stats[id]?.likes || 0),
  liked: state.events.some(e => e.song_id === id && e.visitor_hash === hash && e.kind === "like" && e.active),
});

// Pure domain rules are also exercised with a controllable clock in tests.
export function applySongEvent(state, { id, hash, kind, liked, now = Date.now() }) {
  if (!state.songs.some(song => song.id === id)) throw failure("That song is not available.", 404);
  const cutoff = now - HOUR;
  const mine = state.events.filter(e => e.visitor_hash === hash);
  let event = null, plays = 0, likes = 0;
  if (kind === "play") {
    const reports = mine.filter(e => e.kind === "play" && new Date(e.created_at).getTime() > cutoff);
    if (reports.length >= 120) throw failure("Too many play reports. Please try again later.", 429);
    plays = reports.some(e => e.song_id === id && e.active) ? 0 : 1;
    event = { song_id: id, visitor_hash: hash, kind, active: !!plays, created_at: new Date(now).toISOString(), changes: [] };
    state.events.push(event);
  } else if (kind === "like" && typeof liked === "boolean") {
    const prior = mine.find(e => e.song_id === id && e.kind === "like");
    if (!!prior?.active === liked) return { ...countFor(state, id, hash), count: Number(state.stats[id]?.likes || 0), event: null };
    const changes = mine.filter(e => e.kind === "like").flatMap(e => e.changes || []).filter(t => t > cutoff);
    if (changes.length >= 60) throw failure("Too many like changes. Please try again later.", 429);
    likes = liked ? 1 : -1;
    event = { song_id: id, visitor_hash: hash, kind, active: liked, created_at: new Date(now).toISOString(),
      changes: [...(prior?.changes || []).filter(t => t > cutoff), now] };
    if (prior) Object.assign(prior, event); else state.events.push(event);
  } else throw failure("Choose a valid song action.");
  state.stats[id] = { plays: Number(state.stats[id]?.plays || 0) + plays, likes: Number(state.stats[id]?.likes || 0) + likes };
  return { ...countFor(state, id, hash), count: state.stats[id][kind === "play" ? "plays" : "likes"], event, delta: { plays, likes } };
}

const readLocal = async store => JSON.parse((await store.getBytes(LOCAL))?.toString("utf8") || '{"stats":{},"events":[]}');
const readSongs = async store => JSON.parse((await store.getBytes("site/songs.json"))?.toString("utf8") || '{"songs":[]}').songs;
async function localTransaction(fn) {
  const result = localWrites.then(fn);
  localWrites = result.catch(() => {});
  return result;
}
export async function visitorFor(req, store, secret = process.env.SESSION_SECRET || process.env.OWNER_PASSWORD) {
  if (!secret) {
    const obtain = async () => {
      const settings = JSON.parse((await store.getBytes("ai/settings.json"))?.toString("utf8") || "{}");
      if (!settings.songVisitorSecret) {
        settings.songVisitorSecret = randomBytes(32).toString("hex");
        await store.putBytes("ai/settings.json", Buffer.from(JSON.stringify(settings)));
      }
      return settings.songVisitorSecret;
    };
    secret = store.metadata ? await withStoreTransaction(store, obtain) : await localTransaction(obtain);
  }
  const cookie = String(req.headers.cookie || "").split(";").map(s => s.trim()).find(s => s.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  const valid = /^[a-f0-9]{64}$/.test(cookie || "");
  const id = valid ? cookie : randomBytes(32).toString("hex");
  const hash = createHmac("sha256", secret).update("samadhi-song-visitor:" + id).digest("hex");
  const secure = String(req.headers["x-forwarded-proto"] || "https").split(",")[0].trim() !== "http";
  return { hash, cookie: valid ? null : `${COOKIE}=${id}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}` };
}
export async function songCounts(store, songs, hash = "") {
  if (!store.metadata) {
    const state = await readLocal(store);
    return songs.map(song => ({ ...song, ...countFor(state, song.id, hash) }));
  }
  const ids = songs.map(s => s.id);
  const { rows } = await metadataQuery(`SELECT s.song_id, s.plays, s.likes,
    EXISTS(SELECT 1 FROM song_events e WHERE e.song_id=s.song_id AND e.visitor_hash=$2 AND e.kind='like' AND e.active) AS liked
    FROM song_stats s WHERE s.song_id=ANY($1::text[])`, [ids, hash]);
  const byId = new Map(rows.map(row => [row.song_id, row]));
  return songs.map(song => {
    const row = byId.get(song.id);
    return { ...song, plays: Number(row?.plays || 0), likes: Number(row?.likes || 0), liked: !!row?.liked };
  });
}
export async function reportSongEvent(store, report) {
  const run = async () => {
    const songs = await readSongs(store);
    let state;
    if (store.metadata) {
      const { rows: stats } = await metadataQuery("SELECT song_id,plays,likes FROM song_stats WHERE song_id=$1", [report.id]);
      const { rows: events } = await metadataQuery("SELECT song_id,visitor_hash,kind,created_at,active,changes FROM song_events WHERE visitor_hash=$1 AND (kind='like' OR created_at>$2)", [report.hash, new Date((report.now ?? Date.now()) - HOUR)]);
      state = { songs, stats: Object.fromEntries(stats.map(s => [s.song_id, s])), events };
    } else state = { ...await readLocal(store), songs };
    const result = applySongEvent(state, report);
    if (result.event && store.metadata) {
      const e = result.event;
      if (e.kind === "like") await metadataQuery(`INSERT INTO song_events(song_id,visitor_hash,kind,active,changes,created_at)
        VALUES($1,$2,'like',$3,$4::jsonb,$5)
        ON CONFLICT(song_id,visitor_hash,kind) WHERE kind='like' DO UPDATE SET active=EXCLUDED.active,changes=EXCLUDED.changes,created_at=EXCLUDED.created_at`,
      [e.song_id, e.visitor_hash, e.active, JSON.stringify(e.changes), e.created_at]);
      else await metadataQuery("INSERT INTO song_events(song_id,visitor_hash,kind,active,created_at) VALUES($1,$2,'play',$3,$4)", [e.song_id, e.visitor_hash, e.active, e.created_at]);
      // PostgreSQL checks an INSERT's values before ON CONFLICT runs. Inserting
      // an unlike delta (-1) would violate the nonnegative constraint even for
      // an existing, correctly liked song. Create zeroes, then apply the delta
      // atomically in this same transaction instead.
      await metadataQuery("INSERT INTO song_stats(song_id,plays,likes) VALUES($1,0,0) ON CONFLICT(song_id) DO NOTHING", [report.id]);
      await metadataQuery("UPDATE song_stats SET plays=plays+$2,likes=likes+$3,updated_at=NOW() WHERE song_id=$1", [report.id, result.delta.plays, result.delta.likes]);
      await metadataQuery("DELETE FROM song_events WHERE kind='play' AND created_at<$1", [new Date((report.now ?? Date.now()) - HOUR)]);
    } else if (result.event) {
      state.events = state.events.filter(e => e.kind === "like" || new Date(e.created_at).getTime() > (report.now ?? Date.now()) - HOUR);
      await store.putBytes(LOCAL, Buffer.from(JSON.stringify({ stats: state.stats, events: state.events })));
    }
    const { event, delta, ...publicResult } = result;
    return publicResult;
  };
  return store.metadata ? withStoreTransaction(store, run) : localTransaction(run);
}
export async function removeLocalSongCounts(store, id) {
  if (store.metadata) return; // Foreign keys cascade in the song-delete transaction.
  return localTransaction(async () => {
    const state = await readLocal(store);
    delete state.stats[id]; state.events = state.events.filter(e => e.song_id !== id);
    await store.putBytes(LOCAL, Buffer.from(JSON.stringify(state)));
  });
}
export function sameSongOrigin(req) {
  try {
    return new URL(req.headers.origin || req.headers.referer).host === String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
  } catch { return false; }
}
export async function handleSongStats(req, res, pathname, send, store) {
  const headers = { "Cache-Control": "private, no-store", "Vary": "Cookie", "X-Robots-Tag": "noindex, nofollow" };
  const json = (status, value) => send(res, status, JSON.stringify(value), "application/json; charset=utf-8", headers);
  try {
    if (!store) throw failure("Song counts are temporarily unavailable.", 503);
    if (!["/music/api/play", "/music/api/like", "/music/api/stats"].includes(pathname)) throw failure("Not found.", 404);
    if (pathname.endsWith("/stats")) {
      if (req.method !== "GET") throw failure("Use GET for song counts.", 405);
    } else if (req.method !== "POST") throw failure("Use the song controls to send this action.", 405);
    else if (!sameSongOrigin(req)) throw failure("Please use the song controls on this website.", 403);
    const visitor = await visitorFor(req, store);
    if (visitor.cookie) headers["Set-Cookie"] = visitor.cookie;
    if (pathname.endsWith("/stats")) {
      const songs = await songCounts(store, await readSongs(store), visitor.hash);
      return json(200, { ok: true, songs: songs.map(({ id, plays, likes, liked }) => ({ id, plays, likes, liked })) });
    }
    if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] || "")) throw failure("Please send a JSON song action.", 415);
    let body;
    try { body = JSON.parse((await readBody(req, 4096)).toString("utf8")); } catch { throw failure("Invalid song action."); }
    if (!body || typeof body.id !== "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(body.id)) throw failure("Choose a valid song.");
    const result = await reportSongEvent(store, { id: body.id, hash: visitor.hash, kind: pathname.endsWith("/play") ? "play" : "like", liked: body.liked });
    return json(200, { ok: true, ...result });
  } catch (err) {
    if (err.status === 429) headers["Retry-After"] = "3600";
    return json(err.status || 503, { ok: false, error: err.status ? err.message : "Song counts are temporarily unavailable. Please try again." });
  }
}
