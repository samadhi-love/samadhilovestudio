import assert from "node:assert/strict";
import test from "node:test";
import React, { act } from "react";
import { JSDOM } from "jsdom";

test("redo one scene: two clicks, exactly one paid picture, the rest of the batch is never started", async () => {
  const dom = new JSDOM('<div id="root"></div>', { url: "https://studio.test/" });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, localStorage: dom.window.localStorage, IS_REACT_ACT_ENVIRONMENT: true });
  Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true });
  const { defaultMusicVideo, newProSettings } = await import("../app/lyric-pro-data");
  const { freshSong } = await import("../app/studio-data");
  const { sceneTag } = await import("../app/music-video-plan");
  const song = freshSong("mv-song", "Coming Home", 0), source = song.audioId ?? song.id;
  const project = { theme: "cosmic", format: "wide", motion: "still", cues: [{ time: 11, end: 14, text: "Walking the old road" }, { time: 31, end: 34, text: "I am coming home" }], pro: newProSettings(song, 100) } as never as import("../app/lyric-video-data").LyricProject;
  const p = project.pro!;
  p.range = { start: 0, end: 100 };
  p.sections = [{ id: "a", name: "Verse", time: 10, end: 30 }, { id: "b", name: "Chorus", time: 30, end: 60 }, { id: "c", name: "Bridge", time: 60, end: 100 }] as typeof p.sections;
  // Verse is ready; Chorus and Bridge are still missing. A redo of Verse must not start them.
  p.musicVideo = { ...defaultMusicVideo, kind: "music", lookId: "city-night", lookName: "City Night", style: "night city" };
  const jobs = [{ id: "j1", song: song.id, source, mode: "image", prompt: sceneTag("city-night", "Verse") + " x", format: "wide", createdAt: new Date(Date.now() - 60000).toISOString(), status: "ready", asset: "pic-verse" }];
  const creates: Record<string, unknown>[] = [];
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    if (!init || init.method !== "POST") return new Response(JSON.stringify({ configured: true, jobs, images: [], credits: { funding: "studio", balance: 500, prices: { picture: 10, clip: 100, singingPerSecond: 20 } } }), { headers: { "Content-Type": "application/json" } });
    const body = JSON.parse(String(init.body));
    if (body.action === "create") { creates.push(body); const job = { id: body.id, song: song.id, source, mode: body.mode, prompt: body.prompt, format: "wide", createdAt: new Date().toISOString(), status: "pending" }; return new Response(JSON.stringify({ job })); }
    return new Response(JSON.stringify({ job: { ...jobs[0], id: body.id, status: "pending", prompt: creates.at(-1)?.prompt, createdAt: new Date().toISOString() } }));
  }) as typeof fetch;
  const { MusicVideoPanel } = await import("../app/music-video-panel");
  const { createRoot } = await import("react-dom/client");
  const root = createRoot(document.getElementById("root")!);
  const click = async (el: Element | undefined) => { assert.ok(el, "button exists"); await act(async () => { (el as HTMLButtonElement).click(); }); };
  const button = (text: RegExp) => [...document.querySelectorAll("button")].find(b => text.test(b.textContent ?? "") && !(b as HTMLButtonElement).disabled);
  try {
    await act(async () => root.render(<MusicVideoPanel project={project} title="Coming Home" audioUrl="/song.mp3" change={() => {}} disabled={false}/>));
    await act(async () => { await new Promise(r => setTimeout(r, 20)); });
    assert.equal(button(/Redo picture/), undefined, "no paid redo before the permission box is ticked");
    const rightsBox = [...document.querySelectorAll("label")].find(l => /permission to send my lyrics/.test(l.textContent ?? ""))!.querySelector("input")!;
    await click(rightsBox);
    await click(button(/Redo picture/));
    assert.equal(creates.length, 0, "the first click only shows the price");
    assert.match(button(/Confirm/)!.textContent!, /10 credits/);
    await click(button(/Confirm/));
    await act(async () => { await new Promise(r => setTimeout(r, 50)); });
    assert.equal(creates.length, 1, "exactly one paid request");
    assert.match(String(creates[0].prompt), /Music video scene \(city-night\): Verse\./);
    assert.equal(creates[0].creditsAccepted, 10);
    assert.ok(!creates.some(c => /Chorus|Bridge/.test(String(c.prompt))), "the missing scenes were not started without approving the batch");
  } finally { await act(async () => root.unmount()); dom.window.close(); }
});
