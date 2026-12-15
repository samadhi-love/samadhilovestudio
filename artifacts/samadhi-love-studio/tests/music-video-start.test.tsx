// Dec 14 2026: Music Video is its own menu option, and its first screen shows the ways to make
// a video and every realistic scene (the 10 new ones first) before a song is chosen.
import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { MusicVideoStart, orderedLooks, newLookIds, startStory, emptyStartChoice, musicVideoWays } from "../app/music-video-start";
import { realisticLooks } from "../app/music-video-plan";
import { resolveLocation } from "../app/studio-routes";

test("all 30 scenes show, the 10 new ones first and marked New", () => {
  const looks = orderedLooks();
  assert.equal(looks.length, realisticLooks.length);
  assert.equal(looks.length, 30);
  assert.deepEqual(new Set(looks.slice(0, 10).map(l => l.id)), newLookIds);
  for (const id of newLookIds) assert.ok(realisticLooks.some(l => l.id === id), id);
  const html = renderToStaticMarkup(<MusicVideoStart choice={emptyStartChoice} change={() => {}} disabled={false}/>);
  for (const name of ["Cedars of Lebanon", "Pyramids at Sunset", "Northern Lights", "Misty Lake at Dawn", "Beach Sunset"]) assert.ok(html.includes(name), name);
  assert.equal(html.match(/class="mvs-new"/g)?.length, 10);
});

test("the four ways show on the first screen", () => {
  const html = renderToStaticMarkup(<MusicVideoStart choice={emptyStartChoice} change={() => {}} disabled={false}/>);
  assert.equal(musicVideoWays.length, 4);
  for (const way of musicVideoWays) assert.ok(html.includes(way.title), way.title);
});

test("describe, scene and cast choices become the maker's starting story", () => {
  assert.equal(startStory({ ...emptyStartChoice, way: "ai", story: "ignored" }), "");
  assert.equal(startStory({ ...emptyStartChoice, way: "describe", story: "  A walk home at sunset  " }), "A walk home at sunset");
  assert.equal(startStory({ ...emptyStartChoice, way: "scene", cast: "A couple", story: "Dancing" }), "Dancing Featuring a couple.");
  assert.equal(startStory({ ...emptyStartChoice, way: "scene", cast: "Just the scenery" }), "No people, just the places.");
  assert.equal(startStory({ ...emptyStartChoice, way: "cast", story: "x" }), "");
});

test("the Music Video address opens its own screen", () => {
  const r = resolveLocation("?studio=music-video");
  assert.equal(r?.screen, "music-video");
  assert.equal(r?.view, "music-video");
  assert.equal(resolveLocation("?studio=lyric-video")?.view, "lyric-video");
});
