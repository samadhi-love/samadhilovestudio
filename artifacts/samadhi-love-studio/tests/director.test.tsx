// Creative Director (Dec 19 2026): one idea → a plan for the song and its video. Fills in only; never charges.
import assert from "node:assert/strict";
import { test } from "node:test";
import React, { act } from "react";
import { JSDOM } from "jsdom";
import { planFromTool, firstPlan, directorTool, directorSystemPrompt, directorModel, directorNextKey } from "../app/helper/director-core";
import { realisticLooks } from "../app/music-video-plan";
import { POST } from "../app/api/studio/director/route";
import { __stub } from "director-stubs";
import { ProDirector } from "../app/pro-director";

const look = realisticLooks[0].id;
const nested = { summary: "A warm ballad for your daughter, with a golden-hour video.", song: { title: "Little Light", idea: "A father's lullaby to his daughter, soft piano growing into strings.", genres: ["cinematic ballad", "pop", "acoustic", "extra"], vocal: "warm male voice", lyrics: "[Chorus] should be dropped" }, video: { way: "scene", look, cast: "", story: "A father and daughter walk through a field at golden hour." } };
// The flat form Claude is asked for (live fix, 19 Dec 2026).
const good = { summary: nested.summary, title: "Little Light", idea: nested.song.idea, genres: nested.song.genres, vocal: "warm male voice", lyrics: "[Chorus] should be dropped",
  video_way: "scene", video_look: look, video_cast: "", video_story: nested.video.story };

test("a plan is checked: real scenes only, sizes trimmed, lyrics left to the Songwriter", () => {
  const plan = planFromTool("plan_project", good)!;
  assert.equal(plan.song.kind, "create");
  assert.equal(plan.song.title, "Little Light");
  assert.deepEqual(plan.song.genres, ["cinematic ballad", "pop", "acoustic"]);
  assert.equal(plan.song.lyrics, undefined, "the Songwriter writes the words when Begin is pressed");
  assert.deepEqual(plan.video, { kind: "music-video", choice: { way: "scene", look, cast: "", story: good.video_story } });
  const made = planFromTool("plan_project", { ...good, video_way: "hack", video_look: "made-up-place", video_cast: "A famous singer", video_story: "x" })!;
  assert.deepEqual(made.video.choice, { way: "ai", look: "", cast: "", story: "x" });
  assert.equal(planFromTool("press_make", good), undefined, "only the plan tool counts");
  assert.equal(planFromTool("plan_project", { ...good, title: "" }), undefined, "a plan needs a title");
  assert.equal(planFromTool("plan_project", { ...good, video_way: "ai", video_story: "" }), undefined, "a plan needs a story for the video");
  assert.equal(planFromTool("plan_project", { ...good, summary: "" })!.summary, 'Here\'s the plan for "Little Light".');
});

test("the real garbled answer from the live test is refused; a placeholder second call is skipped", () => {
  // Exactly what Claude Sonnet 5.5 returned live with the nested form: song fields mashed into one string, video missing.
  const live = { summary: "A tender Arabic pop song from a father to his daughter.", song: '\n<parameter name="title">Nourik Ana', idea: "Sung in Arabic (gentle Levantine dialect)...", genres: ["Arabic pop", "acoustic pop ballad"], vocal: "warm male lead", instrumental: false };
  assert.equal(planFromTool("plan_project", live), undefined, "no video story → not a plan");
  assert.equal(planFromTool("plan_project", { ...good, title: '\n<parameter name="title">x' }), undefined, "garbled text never reaches a member");
  const placeholder = { summary: "Placeholder", title: "x", idea: "x", genres: [], vocal: "x" };
  assert.equal(firstPlan([{ type: "tool_use", name: "plan_project", input: live }, { type: "tool_use", name: "plan_project", input: placeholder }]), undefined);
  assert.equal(firstPlan([{ type: "text" }, { type: "tool_use", name: "plan_project", input: good }, { type: "tool_use", name: "plan_project", input: placeholder }])?.song.title, "Little Light");
  assert.equal(planFromTool("plan_project", nested)?.song.title, "Little Light", "the older nested form still reads");
  assert.equal(planFromTool("plan_project", { ...nested, song: JSON.stringify(nested.song), video: JSON.stringify(nested.video) })?.video.choice.look, look, "nested parts sent as JSON text still read");
});

test("the plan form is flat (no nested objects) — Sonnet 5.5 garbles nested tool input", () => {
  for (const [key, schema] of Object.entries(directorTool.input_schema.properties)) assert.notEqual((schema as { type: string }).type, "object", key);
});

test("the Director's instructions keep the Studio's rules", () => {
  const prompt = directorSystemPrompt();
  assert.match(prompt, /Do not ask questions/);
  assert.match(prompt, /ALWAYS answer by calling plan_project/);
  assert.match(prompt, /Never a real singer/);
  assert.match(prompt, /Do not write lyrics/);
  assert.match(prompt, /Do not call the Studio spiritual/);
  for (const l of realisticLooks) assert.ok(prompt.includes(l.id));
  assert.equal(directorModel, "claude-sonnet-5-5");
  assert.deepEqual(directorTool.input_schema.required, ["summary", "title", "idea", "genres", "vocal", "video_way", "video_story"]);
  for (const field of ["video_way", "video_look", "video_cast", "video_story"]) assert.match(prompt, new RegExp(field));
});

const call = (body: unknown, headers: Record<string, string> = {}) => POST(new Request("https://studio.test/api/studio/director", {
  method: "POST", headers: { origin: "https://studio.test", "X-Studio-Workspace": "owner-1", "content-type": "application/json", ...headers }, body: JSON.stringify(body),
}));

test("the route: signed-in, same-origin, one provider call, counted, no temperature, plan only", async () => {
  __stub.reset();
  __stub.provider = async (_url, init) => { const sent = JSON.parse(String(init?.body)); __stub.sent.push(sent); return Response.json({ content: [{ type: "tool_use", name: "plan_project", input: good }] }); };
  const res = await call({ idea: "a lullaby for my daughter" });
  assert.equal(res.status, 200);
  const body = await res.json() as any;
  assert.equal(body.plan.song.title, "Little Light");
  assert.equal(body.remaining, 39);
  assert.equal(__stub.sent.length, 1);
  assert.equal(__stub.sent[0].model, "claude-sonnet-5-5");
  assert.equal("temperature" in __stub.sent[0], false, "newer Claude models reject temperature");
  assert.deepEqual(__stub.sent[0].tool_choice, { type: "auto" }, "Sonnet 5.5 rejects a forced tool_choice (live 400, 19 Dec 2026)");
  assert.deepEqual(__stub.sent[0].tools.map((t: { name: string }) => t.name), ["plan_project"]);
  assert.match(__stub.sent[0].messages[0].content, /lullaby for my daughter/);
  assert.equal(__stub.count(), 1, "one Helper message used");
});

test("the route refuses before calling the AI when something is wrong", async () => {
  __stub.reset(); let calls = 0; __stub.provider = async () => { calls++; return Response.json({}); };
  assert.equal((await call({ idea: "x" }, { origin: "https://evil.test" })).status, 403);
  assert.equal((await call({ idea: "x" }, { "X-Studio-Workspace": "someone-else" })).status, 409);
  assert.equal((await call({ idea: "  " })).status, 400);
  __stub.signedIn = false; assert.equal((await call({ idea: "a song" })).status, 401); __stub.signedIn = true;
  __stub.key = ""; assert.equal((await call({ idea: "a song" })).status, 503); __stub.key = "test-key";
  __stub.setCount(40); assert.equal((await call({ idea: "a song" })).status, 429);
  assert.equal(calls, 0, "no AI call for any refused request");
});

test("a failed or incomplete answer is reported once, never retried", async () => {
  __stub.reset(); let calls = 0;
  __stub.provider = async () => { calls++; return new Response("busy", { status: 529 }); };
  const res = await call({ idea: "a party song" });
  assert.equal(res.status, 502); assert.equal(calls, 1);
  __stub.provider = async () => { calls++; return Response.json({ content: [{ type: "tool_use", name: "plan_project", input: { summary: "x" } }] }); };
  const bad = await call({ idea: "a party song" });
  assert.equal(bad.status, 502); assert.match((await bad.json() as any).error, /incomplete/); assert.equal(calls, 2);
  __stub.provider = async () => { calls++; return Response.json({ content: [{ type: "text", text: "Sure! Here's my idea..." }] }); };
  const chatty = await call({ idea: "a party song" });
  assert.equal(chatty.status, 502); assert.match((await chatty.json() as any).error, /incomplete/); assert.equal(calls, 3);
});

function dom() {
  const d = new JSDOM('<div id="root"></div>', { url: "https://studio.test" });
  Object.assign(globalThis, { window: d.window, document: d.window.document, HTMLElement: d.window.HTMLElement, localStorage: d.window.localStorage, IS_REACT_ACT_ENVIRONMENT: true });
  return d;
}

test("Home box: one press = one request; Start the song fills Create and remembers the video for later", async () => {
  const d = dom(); const old = globalThis.fetch; const sent: unknown[] = []; const applied: any[] = [];
  globalThis.fetch = (async (_url: string, init?: RequestInit) => { sent.push(JSON.parse(String(init?.body))); return Response.json({ plan: planFromTool("plan_project", good), remaining: 12 }); }) as typeof fetch;
  const { createRoot } = await import("react-dom/client"); const root = createRoot(document.getElementById("root")!);
  try {
    await act(async () => root.render(<ProDirector workspace="owner-1" apply={a => applied.push(a)}/>));
    const button = () => document.querySelector<HTMLButtonElement>('[data-testid="button-director-plan"]')!;
    assert.equal(button().disabled, true, "nothing to plan yet");
    const box = document.querySelector<HTMLTextAreaElement>('[data-testid="input-director-idea"]')!;
    const setter = Object.getOwnPropertyDescriptor(d.window.HTMLTextAreaElement.prototype, "value")!.set!;
    await act(async () => { setter.call(box, "a lullaby for my daughter"); box.dispatchEvent(new d.window.Event("input", { bubbles: true })); });
    await act(async () => { button().click(); });
    assert.equal(sent.length, 1);
    assert.deepEqual(sent[0], { idea: "a lullaby for my daughter" });
    assert.equal(document.querySelector('[data-testid="text-plan-title"]')!.textContent, "Little Light");
    assert.equal(applied.length, 0, "a plan alone fills nothing in");
    await act(async () => document.querySelector<HTMLButtonElement>('[data-testid="button-plan-start-song"]')!.click());
    assert.equal(applied[0].kind, "create");
    assert.equal(JSON.parse(localStorage.getItem(directorNextKey("owner-1"))!).title, "Little Light");
    await act(async () => document.querySelector<HTMLButtonElement>('[data-testid="button-plan-change"]')!.click());
    assert.match(document.querySelector('[data-testid="button-director-next"]')!.textContent!, /Little Light/);
    await act(async () => document.querySelector<HTMLButtonElement>('[data-testid="button-director-next"]')!.click());
    assert.equal(applied[1].kind, "music-video");
    assert.equal(applied[1].choice.look, look);
    assert.equal(localStorage.getItem(directorNextKey("owner-1")), null, "used once, then cleared");
    assert.equal(sent.length, 1, "no extra requests");
    assert.equal(/credit/i.test(document.body.textContent!) && !/No credits are used/.test(document.body.textContent!), false);
  } finally { await act(async () => root.unmount()); globalThis.fetch = old; d.window.close(); }
});

test("Home box: an error shows once and is not retried", async () => {
  const d = dom(); const old = globalThis.fetch; let calls = 0;
  globalThis.fetch = (async () => { calls++; return Response.json({ error: "You've used today's 40 Helper messages. Planning is back tomorrow.", remaining: 0 }, { status: 429 }); }) as typeof fetch;
  const { createRoot } = await import("react-dom/client"); const root = createRoot(document.getElementById("root")!);
  try {
    await act(async () => root.render(<ProDirector workspace="owner-2" apply={() => {}}/>));
    const box = document.querySelector<HTMLTextAreaElement>('[data-testid="input-director-idea"]')!;
    const setter = Object.getOwnPropertyDescriptor(d.window.HTMLTextAreaElement.prototype, "value")!.set!;
    await act(async () => { setter.call(box, "a song"); box.dispatchEvent(new d.window.Event("input", { bubbles: true })); });
    await act(async () => { document.querySelector<HTMLButtonElement>('[data-testid="button-director-plan"]')!.click(); });
    await act(async () => { await new Promise(r => setTimeout(r, 50)); });
    assert.match(document.querySelector('[data-testid="text-director-error"]')!.textContent!, /back tomorrow/);
    assert.match(document.querySelector('[data-testid="text-director-note"]')!.textContent!, /0 plans left today/);
    assert.equal(calls, 1);
  } finally { await act(async () => root.unmount()); globalThis.fetch = old; d.window.close(); }
});
