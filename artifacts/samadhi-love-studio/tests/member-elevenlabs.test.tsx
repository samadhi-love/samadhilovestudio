import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";
import {vmStorage} from "./vm-server-helpers.mjs";
import ts from "typescript";
import React, { act, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import * as languages from "../app/music-language";
import * as vocals from "../app/vocal-matching";
import * as family from "../app/family-voices";
import * as polish from "../app/production-polish";
import * as musicQuality from "../app/music-quality";
import * as singerTeam from "../app/singer-team";
import * as instrumentSounds from "../app/instrument-sounds";
import { MusicLanguageControl } from "../app/music-language-control";
import { promptLanguage } from "../app/prompt-language";
import { musicCatalog } from "../app/music-catalog";
import { languageChoices } from "../app/music-dna";
import * as songData from "../app/studio-data";
import * as notation from "../app/lyric-style-cues";
import * as openings from "../app/song-opening";
import * as sections from "../app/song-section-directions";
import * as clean from "../app/clean-content";
import * as duration from "../app/track-duration";
import { newProSettings, isProSettings, lrcFile } from "../app/lyric-pro-data";
import { isStudio } from "../app/studio-validation";
import { isLyricProject, type LyricProject } from "../app/lyric-video-data";
import { captionTokens, drawTemplateCaptions } from "../app/lyric-caption-render";
import { replacementLanguageChoice, sectionGenerationPayload } from "../app/song-section-generation";


/** Members, ElevenLabs first (19 Dec 2026): the real song route with no network, billing or real keys.
 *  ElevenLabs answers are scripted per test; fal (MiniMax / ACE-Step) calls are recorded, never sent. */
type ElevenAnswer = "audio" | number | "timeout";
function memberHarness(opts: { primary?: "elevenlabs" | "ace-step"; eleven?: ElevenAnswer; studioKey?: string; language?: string; dialect?: string; voice?: string } = {}) {
  let stored = structuredClone(songData.emptyCreatorStudio), revision = 0;
  const eleven: { path: string; key: string; payload: any }[] = [], fal: { endpoint: string; input: any }[] = [];
  const order = opts.primary === "ace-step" ? ["ace-step", "minimax"] : ["elevenlabs", "minimax", "ace-step"];
  const writtenArabic = "[Verse 1]\nكنتي صغيرة وإيدك بإيدي\nبالعتمة بتركضي لعندي\n[Chorus]\nأنا ضوّك يا بنتي، أنا ضوّك\nمهما طوّل الليل، أنا حدّك";
  const written = "[Verse 1]\nYou are my light when the night comes in\nI hold your hand and the stars begin\n[Chorus]\nI will always be your light\nShining through the darkest night";
  const modules: Record<string, unknown> = {
    "../../../server/rate-limit": { rateLimited: () => null },
    "../../../music-language": languages, "../../../vocal-matching": vocals, "../../../musical-ad": { isMusicalAd: () => false },
    "../../../instrument-sounds": instrumentSounds, "../../../song-cover": { titlesFromLyrics: () => [] }, "../../../music-genres": { genreTags: () => [] },
    "../../../song-opening": openings,
    "../../../credits/production": { managedProviderKey: () => null, jobExecution: new WeakMap(), withProductionUsage: (handler: (r: Request) => Promise<Response>) => handler },
    "../../../project-assets": { projectRoot: (_s: unknown, song: songData.Song) => song, attachRenderedMix: (songs: songData.Song[], _s: songData.Song, r: songData.Song) => songs.map(s => s.id === r.id ? r : s) },
    "../../../clean-content": clean, "../../../song-section-directions": sections, "../../../lyric-style-cues": notation,
    "../../../song-library": { stampSong: (song: unknown) => song },
    "cloudflare:workers": { env: { BUCKET: { put: async () => {}, delete: async () => {} }, STUDIO_MANAGED_ELEVENLABS_KEY: opts.studioKey ?? "studio-plan-fixture" } },
    "../../../studio-data": songData,
    "../../../server/audio-storage": { storePaidAudio: async (_o: string, song: unknown) => song, finishPaidAudio: async () => true },
    "../../../server/music-engine": { musicEngineStatus: async () => ({ engine: "ace-step", notice: "" }), falKey: () => "fal-fixture" },
    "../../../server/fal-music": {
      FalRejected: class extends Error { constructor(public status: number) { super("rejected"); } },
      falMusicModel: "fal-ai/ace-step-1.5", falFitNotes: new WeakMap(),
      falSongInput: (input: any) => ({ prompt: input.prompt, lyrics: input.lyrics, duration: input.duration, num_outputs: 1 }),
      generateFal: async (_key: string, input: any, accepted: (id: string) => Promise<void>, _api: unknown, endpoint = "/fal-ai/ace-step-1.5") => {
        fal.push({ endpoint, input }); await accepted("fal-req-1"); return { requestId: "fal-req-1", result: { audio: { url: "https://fal.test/a.mp3" } } };
      },
      downloadFalAudio: async () => ({ audio: new Uint8Array([73, 68, 51]).buffer, format: "mp3" }),
    },
    "../../../server/songwriter": { songwriterKey: () => "claude-fixture", writeStudioLyrics: async (input: { singing?: string }) => ({ lyrics: /Arabic/.test(input.singing ?? "") ? writtenArabic : written, writer: "claude",
      musicPrompt: "Arabic pop acoustic ballad, 76 BPM, warm male lead, nylon-string guitar, oud, warm strings, light darbuka, spacious stereo. No aggressive synths, avoid heavy EDM drums." }) },
    "../../../server/minimax-music": { minimaxSongInput: (input: any) => ({ ...input, minimax: true }), minimaxMusicModel: "fal-ai/minimax-music/v2.6", minimaxQueue: "/fal-ai/minimax-music" },
    "../../../server/engine-switchboard": {
      readSwitchboard: async () => ({ aceStep: true, minimax: true, elevenlabs: opts.primary !== "ace-step", primary: opts.primary ?? "elevenlabs", trialShare: 0, minimaxModel: "fal-ai/minimax-music/v2.6", songwriterModel: "claude-sonnet-5-5" }),
      memberEngineOrder: () => order,
    },
    "../../../server/learning": { recordSignal: async () => false, songShape: () => ({}), mainGenre: () => "", writerGuidance: async () => "" },
    "../../../server/job-runner": { saveJobDocument: async () => {} },
    "../../../track-duration": duration, "../../../family-voices": family, "../../../production-polish": polish, "../../../music-quality": musicQuality, "../../../singer-team": singerTeam,
    "../elevenlabs/provider": {
      musicModel: "music_v2_5", stemFormats: { standard: "mp3_44100_128", high: "mp3_44100_192" }, stemOutputFormat: async () => "mp3_44100_128",
      elevenLabsFailureMessage: async (r: Response) => `ElevenLabs refused (${r.status}).`,
      elevenLabsRequest: async (key: string, path: string, payload: any) => {
        eleven.push({ path, key, payload });
        const answer = opts.eleven ?? "audio";
        if (answer === "timeout") throw new Error("The operation timed out.");
        if (typeof answer === "number") return Response.json({ detail: { status: "quota_exceeded" } }, { status: answer });
        return new Response(new Uint8Array([73, 68, 51]), { headers: { "content-type": "audio/mpeg" } });
      },
    },
    "../elevenlabs/vault": { resolveElevenLabsKey: async () => { throw new Error("A member's song must never read a personal ElevenLabs key."); } },
    "../store": {
      privateHeaders: { "Cache-Control": "private, no-store" }, maxStudioBytes: 1e7,
      readStudio: async () => ({ data: structuredClone(stored), revision }),
      writeStudio: async (_id: string, _rev: number, content: string) => { stored = JSON.parse(content); return { revision: ++revision }; },
      audioKey: () => "fixture-object",
    },
    "../../../studio-access": { privateWorkspace: async () => ({ id: "member-1", role: "creator" }) },
    "../../../creator-accounts": { reserveCreatorGeneration: async () => true },
    "../request-errors": { readBoundedText: async (r: Request) => r.text(), recoverableRoute: (handler: unknown) => handler },
  };
  const exports: any = {};
  const file = readFileSync(resolve("app/api/studio/create/route.ts"), "utf8");
  vm.runInNewContext(ts.transpileModule(file, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, {
    exports, Response, Request, URL, TextEncoder, structuredClone, crypto: globalThis.crypto, console: { ...console, warn: () => {} },
    require: (name: string) => {
      if (name.endsWith("/server/storage")) return vmStorage((modules["cloudflare:workers"] as { env: object }).env);
      assert(name in modules, "Unmocked dependency " + name); return modules[name];
    },
  });
  const post = () => exports.POST(new Request("https://studio.test/api/studio/create", {
    method: "POST", headers: { Origin: "https://studio.test", "Content-Type": "application/json", "X-Samadhi-Production-Funding": "studio" },
    body: JSON.stringify({ action: "song", title: "Your Light", prompt: "A warm pop song from a father to his daughter", duration: 60, language: opts.language ?? "en", dialect: opts.dialect ?? "", ...(opts.voice ? { voice: opts.voice } : {}) }),
  })) as Promise<Response>;
  return { post, eleven, fal, stored: () => stored };
}
const music = (h: ReturnType<typeof memberHarness>) => h.eleven.filter(c => c.path.startsWith("music?"));

test("member song, ElevenLabs first: Claude writes, ElevenLabs sings once on the Studio plan key, no fal call", async () => {
  const h = memberHarness();
  const r = await h.post(); const body = await r.json() as any;
  assert.equal(r.status, 200, JSON.stringify(body));
  assert.equal(music(h).length, 1); assert.equal(h.eleven.filter(c => c.path === "music/plan").length, 0, "Claude wrote the words, not ElevenLabs' planner");
  assert.equal(music(h)[0].key, "studio-plan-fixture");
  assert.match(JSON.stringify(music(h)[0].payload.composition_plan), /always be your light/);
  assert.equal(h.fal.length, 0);
  const song = h.stored().songs.find((s: songData.Song) => s.id === body.songId)!;
  assert.equal(song.generation!.provider, "ElevenLabs"); assert.equal(song.generation!.status, "complete");
  assert.equal(body.engineNotice ?? "", "", "no ACE-Step notes on an ElevenLabs song");
});

for (const status of [401, 402, 422, 429]) test(`member song: a clear ElevenLabs refusal (${status}) moves to the backup once`, async () => {
  const h = memberHarness({ eleven: status });
  const r = await h.post(); const body = await r.json() as any;
  assert.equal(r.status, 200, JSON.stringify(body));
  assert.equal(music(h).length, 1, "ElevenLabs asked once"); assert.equal(h.fal.length, 1, "backup asked once");
  assert.match(h.fal[0].endpoint, /minimax/, "MiniMax is the first backup");
  assert.match(body.engineNotice, /ElevenLabs was unavailable just now, so the backup engine made your song/);
  assert.equal(h.stored().songs.find((s: songData.Song) => s.id === body.songId)!.generation!.provider, "fal.ai");
});

for (const answer of [500, 503, "timeout"] as const) test(`member song: an unclear ElevenLabs failure (${answer}) stops without a second paid request`, async () => {
  const h = memberHarness({ eleven: answer });
  const r = await h.post();
  assert.equal(r.status, 502);
  assert.equal(music(h).length, 1); assert.equal(h.fal.length, 0, "no backup after an unclear failure");
  assert.match((await r.json() as any).error, answer === "timeout" ? /did not answer in time/ : /No second engine was started/);
});

test("member song: ElevenLabs is not used unless the switchboard puts it first, or without the Studio key", async () => {
  const first = memberHarness({ primary: "ace-step" });
  assert.equal((await first.post()).status, 200); assert.equal(first.eleven.length, 0); assert.equal(first.fal.length, 1);
  const nokey = memberHarness({ studioKey: "" });
  assert.equal((await nokey.post()).status, 200); assert.equal(nokey.eleven.length, 0); assert.equal(nokey.fal.length, 1);
});

test("member song: Claude's sound reaches ElevenLabs after the member's own words; 'no …' phrases never become requests", async () => {
  const h = memberHarness();
  const r = await h.post(); const body = await r.json() as any;
  assert.equal(r.status, 200, JSON.stringify(body));
  const styles: string[] = music(h)[0].payload.composition_plan.chunks[0].positive_styles;
  const at = (text: string) => styles.findIndex(style => style.includes(text));
  for (const hint of ["oud", "76 BPM", "nylon-string guitar"]) assert.ok(at(hint) >= 0, `Claude's sound "${hint}" reaches ElevenLabs`);
  assert.ok(at("A warm pop song from a father to his daughter") >= 0, "the member's idea is there");
  assert.ok(at("A warm pop song from a father to his daughter") < at("oud"), "the member's own words come before the Songwriter's");
  assert.equal(styles.some(style => /aggressive synths|heavy EDM/i.test(style)), false, "'no …' and 'avoid …' are not sent as wishes");
  assert.ok(styles.length <= 20);
  assert.match(h.stored().songs.find((s: songData.Song) => s.id === body.songId)!.notes.prompt, /Studio Songwriter sound: Arabic pop acoustic ballad/);
});

test("Arabic member song with a chosen voice: the language rule goes in once, whole, and all of Claude's sound still reaches ElevenLabs", async () => {
  const h = memberHarness({ language: "ar", dialect: "ar-LB", voice: "Vocal arrangement: Solo male lead, warm and intimate, close to the microphone." });
  const r = await h.post(); const body = await r.json() as any;
  assert.equal(r.status, 200, JSON.stringify(body));
  for (const chunk of music(h)[0].payload.composition_plan.chunks) {
    const styles: string[] = chunk.positive_styles;
    assert.ok(styles.length <= 20);
    assert.equal(styles.filter(s => /Singing language: Arabic/.test(s)).length, 1, "the language rule appears once, whole");
    assert.ok(styles.some(s => /Lebanese Arabic dialect target/.test(s)), "the Lebanese dialect rule is kept");
    assert.equal(styles.filter(s => /^(shu|baddi|hayda|not formal case endings)$/i.test(s.trim())).length, 0, "no chopped pieces of the language rule");
    for (const hint of ["oud", "76 BPM", "nylon-string guitar", "warm strings", "light darbuka"]) assert.ok(styles.some(s => s.includes(hint)), `Claude's sound "${hint}" reaches ElevenLabs`);
    assert.ok(styles.some(s => /Solo male lead/.test(s)), "the member's chosen voice is kept");
  }
});
