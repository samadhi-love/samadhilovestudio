import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { songsBody } from "../lib/song-pages.js";

const src = readFileSync(new URL("../public/songs.js", import.meta.url), "utf8");
function engineApi() {
  const ctx = { document: { getElementById: () => null, querySelector: () => null } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(src, ctx); return ctx.SamadhiSound;
}
const param = () => ({ value: 0 });
function fakeAC(log) {
  return class { constructor() { log.ctx++; this.state = "suspended"; this.currentTime = 0; this.sampleRate = 8000; this.destination = {}; }
    node(extra) { return Object.assign({ connect() {}, disconnect() {}, gain: param() }, extra); }
    createGain() { return this.node(); } createConvolver() { return this.node({}); }
    createBiquadFilter() { return this.node({ frequency: param(), Q: param() }); }
    createBuffer(c, n) { const d = [new Float32Array(n), new Float32Array(n)]; return { getChannelData: (i) => d[i] }; }
    createMediaElementSource() { log.src++; return this.node({
      connect(target) { if (log.failConnect) { log.failConnect = false; throw new Error("x"); } log.connected = target; },
      disconnect() { log.disconnected = true; },
    }); }
    resume() { log.resume++; this.state = "running"; return Promise.resolve(); } close() { log.closed++; } };
}

test("presets exact, Flat is zero, bands bounded", () => {
  const S = engineApi();
  assert.deepEqual(Object.keys(S.PRESETS), ["flat", "bass", "warm", "bright", "vocal", "soft"]);
  assert.deepEqual([...S.PRESETS.flat], [0, 0, 0, 0, 0]);
  assert.deepEqual([...S.FREQS], [60, 230, 910, 3600, 14000]);
  assert.equal(S.clamp(40), 12); assert.equal(S.clamp(-99), -12); assert.equal(S.clamp("x"), 0);
  Object.values(S.PRESETS).forEach((g) => g.forEach((v) => assert.ok(v >= -12 && v <= 12)));
  assert.ok(S.preamp([6, 3, 0, 0, 0]) < 1); assert.equal(S.preamp([0, 0, 0, 0, 0]), 1);
  assert.ok(S.preamp([12, 12, 12, 12, 12]) <= Math.pow(10, -15 / 20));
  const h = songsBody({ songs: [{ id: "a", title: "A", genre: "g", audio: "a.mp3" }], genres: [{ id: "g", name: "G" }] });
  assert.match(h, /data-bk-sound hidden/); assert.match(h, />Meditation\/Soft</);
  assert.equal((h.match(/data-sound-band=/g) || []).length, 5); assert.match(h, /min="-12" max="12"/);
});

test("the cover analyser reuses one lazy equalizer context and one media source", () => {
  const S = engineApi(), log = { ctx: 0, src: 0, resume: 0, closed: 0 };
  const AC = fakeAC(log);
  AC.prototype.createAnalyser = function () { log.analyser = (log.analyser || 0) + 1; return { getByteFrequencyData() {}, frequencyBinCount: 128 }; };
  const engine = new S.Engine({}, AC);
  assert.equal(engine.getAnalyser(), null); assert.equal(log.ctx, 0);
  assert.ok(engine.init());
  assert.equal(engine.getAnalyser(), engine.getAnalyser());
  assert.equal(log.ctx, 1); assert.equal(log.src, 1); assert.equal(log.analyser, 1);
  engine.toBypass(); assert.equal(engine.getAnalyser(), null);
});

test("persistence: versioned, validated, survives malformed or blocked storage", () => {
  const S = engineApi(); const mem = {};
  const store = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  assert.ok(S.save(store, { gains: [6, 3, 0, 0, 0], spacious: true }));
  const p = S.load(store); assert.equal(p.preset, "bass"); assert.equal(p.spacious, true);
  mem[S.KEY] = "{bad"; assert.equal(S.load(store).preset, "flat");
  mem[S.KEY] = JSON.stringify({ v: 2, gains: [1, 1, 1, 1, 1] }); assert.equal(S.load(store).preset, "flat");
  mem[S.KEY] = JSON.stringify({ v: 1, gains: [99, -99, 2, 0, 0], spacious: "yes" });
  const q = S.load(store); assert.deepEqual([...q.gains], [12, -12, 2, 0, 0]); assert.equal(q.spacious, false); assert.equal(q.preset, "custom");
  const blocked = { getItem() { throw new Error("no"); }, setItem() { throw new Error("no"); } };
  assert.equal(S.load(blocked).preset, "flat"); assert.equal(S.save(blocked, q), false);
});

test("empty book keeps Sound enabled but playback disabled", () => {
  const html = songsBody({});
  const panel = html.match(/<details class="bk-sound"[\s\S]*?<\/details>/)?.[0];
  assert.ok(panel);
  assert.doesNotMatch(panel, /\bdisabled\b/);
  assert.equal((panel.match(/data-sound-preset=/g) || []).length, 6);
  assert.equal((panel.match(/data-sound-band=/g) || []).length, 5);
  for (const control of ["shuffle", "prev", "toggle", "next", "vol", "seek"]) {
    const tag = html.match(new RegExp(`<[^>]+data-bk-${control}\\b[^>]*>`))?.[0];
    assert.ok(tag && /\bdisabled\b/.test(tag), control);
  }
});

test("empty book reveals Sound and remembers changes without creating an audio graph", () => {
  const memory = {}, log = { ctx: 0, src: 0, resume: 0, closed: 0 };
  function boot(supported = true) {
    function node(attrs = {}) {
      return { hidden: false, value: "1", textContent: "", handlers: {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
        setAttribute(k, v) { attrs[k] = v; }, getAttribute(k) { return attrs[k] || ""; },
        addEventListener(k, fn) { this.handlers[k] = fn; }, querySelectorAll() { return []; }, focus() {} };
    }
    const presetKeys = ["flat", "bass", "warm", "bright", "vocal", "soft"];
    const presets = presetKeys.map(k => node({ "data-sound-preset": k }));
    const bands = Array.from({ length: 5 }, () => node()), outputs = bands.map(() => node()), space = node();
    const panel = node(); panel.hidden = true;
    panel.querySelectorAll = sel => sel === "[data-sound-preset]" ? presets : bands;
    panel.querySelector = sel => sel === "[data-sound-spacious]" ? space : outputs[Number(sel.match(/\d/)[0])];
    const book = node(), elements = new Map();
    book.querySelector = sel => {
      if (sel === "[data-bk-sound]") return panel;
      if (!elements.has(sel)) elements.set(sel, node());
      return elements.get(sel);
    };
    const bar = node(); bar.hidden = true; bar.querySelector = () => node();
    const audio = node(); audio.paused = true;
    const document = { getElementById: id => id === "songs-catalogue" ? { textContent: "[]" } : audio,
      querySelector: sel => sel === "[data-songbook]" ? book : bar, querySelectorAll: () => [],
      addEventListener() {}, body: node() };
    const context = { document, navigator: {}, addEventListener() {}, setTimeout() {},
      localStorage: { getItem: k => memory[k] || null, setItem: (k, v) => { memory[k] = v; } },
      sessionStorage: { getItem: () => null, setItem() {} } };
    context.window = context;
    if (supported) context.AudioContext = fakeAC(log);
    vm.createContext(context); vm.runInContext(src, context);
    return { panel, presets, bands, space };
  }
  const first = boot();
  assert.equal(first.panel.hidden, false);
  first.presets[1].handlers.click();
  assert.equal(first.bands[0].value, 6);
  assert.equal(first.presets[1].getAttribute("aria-pressed"), "true");
  first.space.handlers.click();
  assert.equal(first.space.getAttribute("aria-pressed"), "true");
  assert.equal(log.ctx, 0); assert.equal(log.src, 0);
  const restored = boot();
  assert.equal(restored.bands[0].value, 6);
  assert.equal(restored.space.getAttribute("aria-pressed"), "true");
  assert.equal(boot(false).panel.hidden, true);
});

test("lazy graph, one source ever, resume, bypass on failure, unsupported", () => {
  const S = engineApi();
  const log = { ctx: 0, src: 0, resume: 0, closed: 0 }; const audio = {};
  const e = new S.Engine(audio, fakeAC(log));
  assert.equal(log.ctx, 0);
  assert.ok(e.init()); assert.ok(e.init()); assert.equal(log.ctx, 1); assert.equal(log.src, 1);
  e.resume(); assert.equal(log.resume, 1);
  e.set({ gains: [6, 3, 0, 0, 0], spacious: true, preset: "bass" });
  assert.equal(e.n.bands[0].gain.value, 6); assert.ok(e.n.wet.gain.value > 0 && e.n.wet.gain.value <= 0.25);
  assert.equal(new S.Engine(audio, fakeAC(log)).init(), false); assert.equal(log.src, 1);
  const log2 = { ctx: 0, src: 0, resume: 0, closed: 0, failConnect: true };
  const f = new S.Engine({}, fakeAC(log2)); assert.ok(f.init()); assert.ok(f.bypassed); assert.equal(log2.closed, 0);
  assert.equal(log2.connected, f.ctx.destination); assert.equal(log2.disconnected, true);
  assert.equal(new S.Engine({}, undefined).supported(), false);
});

test("resume failures are reported and retryable without rebinding; obsolete failures cannot stop a recovered context", async () => {
  const S = engineApi(), log = { ctx: 0, src: 0, resume: 0, closed: 0 };
  const engine = new S.Engine({}, fakeAC(log));
  engine.init();
  let failures = 0;
  const report = () => { failures++; };
  engine.ctx.resume = () => Promise.reject(new Error("Gesture required"));
  await engine.resume(report);
  assert.equal(failures, 1);
  engine.ctx.resume = () => { throw new Error("Interrupted"); };
  engine.resume(report);
  assert.equal(failures, 2);
  engine.ctx.resume = () => Promise.resolve(); // A fulfilled promise must actually resume sound.
  await engine.resume(report);
  assert.equal(failures, 3);
  let rejectOld;
  engine.ctx.resume = () => new Promise((resolve, reject) => { rejectOld = reject; });
  const old = engine.resume(report);
  engine.ctx.resume = async () => { engine.ctx.state = "running"; };
  await engine.resume(report);
  rejectOld(new Error("Old attempt"));
  await old;
  assert.equal(failures, 3);
  assert.equal(log.ctx, 1); assert.equal(log.src, 1); assert.equal(log.closed, 0);
});
