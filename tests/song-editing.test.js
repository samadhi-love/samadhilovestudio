import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

process.env.STORE_DIR = await mkdtemp(path.join(tmpdir(), "samadhi-recording-replacement-"));
const { getStore } = await import("../lib/store.js");
const { refreshSongs, songState, replaceStoredRecording, reorderSong, editSong } = await import("../lib/songs.js");
const { recordVersion } = await import("../lib/metadata.js");
const { reportSongEvent, songCounts } = await import("../lib/song-stats.js");
const store = await getStore();
const initial = { id: "alpha", title: "Keep this title", genre: "healing", cover: "media/cover.png", audio: "media/original.mp3",
  lyrics: "Keep these words", note: "Keep this note", created: "2026-01-01T00:00:00Z", customField: "preserved" };
async function reset(songs = [initial]) {
  await store.putBytes("site/songs.json", Buffer.from(JSON.stringify({ version: 1, genres: [{ id: "healing", name: "Healing" }, { id: "meditation", name: "Meditation" }], songs })));
  await store.putBytes(initial.audio, Buffer.from("original bytes"));
  await store.putBytes("media/replacement.mp3", Buffer.from("new bytes"));
  await refreshSongs({ force: true });
}
test("recording replacement preserves song identity, metadata, likes and plays; old audio deleted only after storage and save", async () => {
  await reset();
  await reportSongEvent(store, { id: initial.id, hash: "visitor", kind: "play" });
  await reportSongEvent(store, { id: initial.id, hash: "visitor", kind: "like", liked: true });
  const fields = { replaceSongId: initial.id, revision: recordVersion(songState().songs[0]), uploadKey: "replacement-once" };
  await assert.rejects(replaceStoredRecording(fields, { audio: "media/missing.mp3" }), /not safely stored/);
  assert.equal((await store.getBytes(initial.audio)).toString(), "original bytes");
  const result = await replaceStoredRecording(fields, { audio: "media/replacement.mp3" });
  const updated = result.songs[0];
  for (const key of ["id", "title", "genre", "cover", "lyrics", "note", "created", "customField"]) assert.equal(updated[key], initial[key]);
  assert.equal(updated.audio, "media/replacement.mp3");
  assert.equal(await store.getBytes(initial.audio), null);
  const [counts] = await songCounts(store, songState().songs, "visitor");
  assert.equal(counts.plays, 1); assert.equal(counts.likes, 1); assert.equal(counts.liked, true);
  await replaceStoredRecording(fields, { audio: "media/replacement.mp3" });
  assert.equal(songState().songs.length, 1);
});
test("replacement rejects concurrent metadata changes and never deletes the current recording on failure", async () => {
  await reset();
  const revision = recordVersion(songState().songs[0]);
  await editSong({ id: initial.id, title: "Owner's newer title", genre: "healing", lyrics: initial.lyrics, note: initial.note }, {});
  await assert.rejects(replaceStoredRecording({ replaceSongId: initial.id, revision, uploadKey: "stale-replacement" }, { audio: "media/replacement.mp3" }), /changed in another session/);
  assert.equal(songState().songs[0].title, "Owner's newer title");
  assert.equal(songState().songs[0].audio, initial.audio);
  assert.equal((await store.getBytes(initial.audio)).toString(), "original bytes");
});
test("Up/Down only changes order inside a genre/chapter, never mixes community and owner songs", async () => {
  const b = { ...initial, id: "beta", genre: "meditation" }, c = { ...initial, id: "charlie" };
  const d = { ...initial, id: "delta", source: "community" }, e = { ...initial, id: "echo", genre: "meditation", source: "community" };
  await reset([initial, b, c, d, e]);
  await reorderSong("beta", "up");
  assert.deepEqual(songState().songs.map(s => s.id), ["alpha", "beta", "charlie", "delta", "echo"]);
  await reorderSong("charlie", "up");
  assert.deepEqual(songState().songs.map(s => s.id), ["charlie", "beta", "alpha", "delta", "echo"]);
  await reorderSong("echo", "up");
  assert.deepEqual(songState().songs.map(s => s.id), ["charlie", "beta", "alpha", "echo", "delta"]);
  await reorderSong("echo", "up");
  assert.deepEqual(songState().songs.map(s => s.id), ["charlie", "beta", "alpha", "echo", "delta"]);
});
