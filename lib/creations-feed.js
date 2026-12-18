// Samadhi (Dec 18 2026): his SAMADHI CREATIONS app (creations.versualbook.com) reads his own songs from here,
// so a song uploaded once to the website can be used in his shorts ("upload once, use everywhere").
//
// Only his app can read this list. The app's Cloudflare helper forwards Samadhi's Cloudflare Access sign-in
// (a token signed by Cloudflare). This file checks that signature against Cloudflare's public keys, the
// issuer and the app's audience tag. No password or key is stored anywhere for this.
// Read only: nothing on the website is changed by this feed. Private songs stay hidden from visitors.
import crypto from "node:crypto";
import { refreshSongs, visibleSongs } from "./songs.js";

export const CREATIONS_TEAM = "https://white-night-d73b.cloudflareaccess.com";
// The Access application tag of creations.versualbook.com (an identifier, not a secret).
export const CREATIONS_AUD = "0d00c4cad4e61d38f5cd7812e6a6d94d9592b3758415ea481e87c89d26f2f0f7";

let certs = { keys: [], at: 0 };
async function publicKeys(fetchImpl = fetch, certsUrl = `${CREATIONS_TEAM}/cdn-cgi/access/certs`) {
  if (certs.keys.length && Date.now() - certs.at < 3600_000) return certs.keys;
  const res = await fetchImpl(certsUrl);
  if (!res.ok) throw new Error("Cloudflare keys unavailable");
  const body = await res.json();
  certs = { keys: Array.isArray(body.keys) ? body.keys : [], at: Date.now() };
  return certs.keys;
}
export function resetCreationsKeys() { certs = { keys: [], at: 0 }; }

const b64u = (s) => Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64");

/** Returns the signed-in email when the token is a valid Cloudflare Access token for his Creations app, else null. */
export async function verifyCreationsToken(token, { fetchImpl = fetch, certsUrl, team = CREATIONS_TEAM, aud = CREATIONS_AUD } = {}) {
  try {
    const parts = String(token || "").split(".");
    if (parts.length !== 3) return null;
    const head = JSON.parse(b64u(parts[0]).toString("utf8"));
    const body = JSON.parse(b64u(parts[1]).toString("utf8"));
    if (head.alg !== "RS256") return null;
    const auds = Array.isArray(body.aud) ? body.aud : [body.aud];
    if (!auds.includes(aud) || body.iss !== team || !(body.exp * 1000 > Date.now())) return null;
    const keys = await publicKeys(fetchImpl, certsUrl || `${team}/cdn-cgi/access/certs`);
    const jwk = keys.find((k) => k.kid === head.kid) || (keys.length === 1 ? keys[0] : null);
    if (!jwk) return null;
    const key = crypto.createPublicKey({ key: jwk, format: "jwk" });
    const ok = crypto.verify("RSA-SHA256", Buffer.from(`${parts[0]}.${parts[1]}`), key, b64u(parts[2]));
    return ok ? String(body.email || "owner") : null;
  } catch { return null; }
}

/** His songs for the Creations app: title, section, lyrics, cover and the address of the recording. */
export async function creationsSongs(origin) {
  const state = await refreshSongs();
  const shown = new Set(visibleSongs(state).songs.map((s) => s.id));
  const sections = new Map(state.genres.map((g) => [g.id, g.name]));
  const abs = (key) => (key ? (/^https?:\/\//.test(key) ? key : `${origin}/${String(key).replace(/^\/+/, "")}`) : "");
  return state.songs.filter((s) => s.audio).map((s) => ({
    id: s.id, title: s.title, artist: "SAMADHI LOVE",
    album: sections.get(s.genre) || "", section: s.genre || "",
    lyrics: String(s.lyrics || "").slice(0, 20000), note: s.note || "",
    audio: abs(s.audio), cover: abs(s.cover), private: !shown.has(s.id),
    updated: s.updated || s.created || "",
  }));
}

/** GET /api/creations/songs — answered only for his Creations app. */
export async function handleCreationsFeed(req, res, { origin, send, verify = verifyCreationsToken }) {
  const noStore = { "Cache-Control": "no-store" };
  if (req.method !== "GET") return send(res, 405, JSON.stringify({ error: "Read only." }), "application/json; charset=utf-8", noStore);
  const who = await verify(req.headers["cf-access-jwt-assertion"]);
  if (!who) return send(res, 401, JSON.stringify({ error: "Only the SAMADHI CREATIONS app can read this list." }), "application/json; charset=utf-8", noStore);
  try {
    const songs = await creationsSongs(origin);
    return send(res, 200, JSON.stringify({ songs, count: songs.length }), "application/json; charset=utf-8", noStore);
  } catch (err) {
    console.error("Creations feed:", err.message);
    return send(res, 503, JSON.stringify({ error: "Songs are temporarily unavailable." }), "application/json; charset=utf-8", noStore);
  }
}
