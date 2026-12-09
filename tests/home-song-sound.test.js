import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../public/songs.js", import.meta.url), "utf8");
const saved = (gains = [6, 3, 0, 0, 0], spacious = true) => JSON.stringify({ v: 1, gains, spacious });

// Run the entire shared player with a homepage DOM (no book or Sound panel).
function homepage({ raw = saved(), blocked, unsupported, failGraph } = {}) {
  function node() {
    const events = {}, attrs = {};
    return { hidden: false, value: 1, textContent: "", classList: { add() {}, toggle() {} },
      addEventListener(name, fn) { (events[name] ||= []).push(fn); },
      emit(name, event = {}) { (events[name] || []).forEach(fn => fn(event)); },
      setAttribute(k, v) { attrs[k] = v; }, getAttribute(k) { return attrs[k]; },
      getBoundingClientRect() { return { height: 80 }; } };
  }
  const log = { contexts: [], sources: [], plays: 0, writes: 0 }, audio = node(), bar = node(), document = node(), ui = new Map(), actions = {};
  audio.paused = true; audio.currentTime = 0; audio.duration = 120;
  audio.load = () => { audio.currentTime = 0; };
  audio.pause = () => { audio.paused = true; audio.emit("pause"); };
  audio.play = () => {
    log.plays++;
    log.gainsAtPlay = log.contexts[0]?.bands.map(b => b.gain.value);
    log.wetAtPlay = log.contexts[0]?.gains[2]?.gain.value;
    audio.paused = false; audio.emit("play"); audio.emit("playing");
    return Promise.resolve();
  };
  const songs = ["a", "b"].map(id => ({ id, title: id.toUpperCase(), genre: "healing", cover: "/cover.png", audio: `/${id}.mp3` }));
  bar.querySelector = sel => { if (!ui.has(sel)) ui.set(sel, node()); return ui.get(sel); };
  document.getElementById = id => id === "songs-catalogue" ? { textContent: JSON.stringify(songs) } : id === "songs-audio" ? audio : null;
  document.querySelector = sel => sel === "[data-songs-player]" ? bar : null;
  document.querySelectorAll = () => [];
  document.body = node(); document.documentElement = { style: { setProperty() {} } };
  const context = { document, navigator: { mediaSession: { setActionHandler(k, fn) { actions[k] = fn; } } },
    MediaMetadata: class { constructor(data) { Object.assign(this, data); } },
    URL, location: { href: "https://example.test/" }, addEventListener() {} };
  const store = { getItem(k) { if (blocked === "read") throw Error("blocked"); return k === "songs-sound-v1" ? raw : null; },
    setItem() { log.writes++; throw Error("Homepage must not save sound settings"); } };
  Object.defineProperty(context, "localStorage", { get() { if (blocked === "access") throw Error("blocked"); return store; } });
  if (!unsupported) context.AudioContext = class {
    constructor() {
      if (failGraph === "constructor") throw Error("unavailable");
      this.state = "suspended"; this.currentTime = 0; this.sampleRate = 10; this.destination = {};
      this.bands = []; this.gains = []; log.contexts.push(this);
    }
    node() { return { connect() {}, gain: { value: 0 } }; }
    createGain() { if (failGraph === "nodes") throw Error("unavailable"); const n = this.node(); this.gains.push(n); return n; }
    createBiquadFilter() { const n = { ...this.node(), frequency: {}, Q: {} }; this.bands.push(n); return n; }
    createConvolver() { return this.node(); }
    createBuffer() { return { getChannelData: () => new Float32Array(16) }; }
    createMediaElementSource(element) {
      if (failGraph === "source") throw Error("unavailable");
      log.sources.push(element); return this.node();
    }
    resume() { this.state = "running"; return Promise.resolve(); }
    close() { this.closed = true; }
  };
  context.window = context;
  vm.runInNewContext(source, context);
  return { log, audio, ui, actions, session: context.navigator.mediaSession,
    clickSong(id = "a") { document.emit("click", { target: { closest: () => ({ getAttribute: () => id }) } }); } };
}

test("homepage applies saved EQ and Spacious on first play and reuses the existing audio graph", () => {
  const h = homepage();
  assert.equal(h.log.contexts.length, 0, "loading preferences does not create a context");
  assert.equal(h.log.sources.length, 0);
  h.clickSong();
  assert.deepEqual(h.log.gainsAtPlay, [6, 3, 0, 0, 0]);
  assert.equal(h.log.wetAtPlay, 0.2);
  assert.equal(h.log.contexts[0].state, "running");
  assert.equal(h.log.sources[0], h.audio);
  h.ui.get("[data-sp-toggle]").emit("click");
  assert.equal(h.audio.paused, true);
  h.ui.get("[data-sp-toggle]").emit("click");
  h.ui.get("[data-sp-next]").emit("click");
  assert.equal(h.audio.src, "/b.mp3");
  h.actions.pause(); h.actions.play(); h.actions.previoustrack();
  assert.equal(h.audio.src, "/a.mp3");
  assert.equal(h.session.metadata.title, "A");
  assert.equal(h.session.playbackState, "playing");
  h.audio.emit("ended");
  assert.equal(h.audio.src, "/b.mp3");
  assert.equal(h.log.contexts.length, 1);
  assert.equal(h.log.sources.length, 1);
  assert.equal(h.log.writes, 0);
});

test("homepage validates custom settings and applies Spacious even with zero EQ", () => {
  const custom = homepage({ raw: saved([99, -99, 2, 0, 0], false) });
  custom.clickSong();
  assert.deepEqual(custom.log.gainsAtPlay, [12, -12, 2, 0, 0]);
  assert.equal(custom.log.wetAtPlay, 0);
  const spacious = homepage({ raw: saved([0, 0, 0, 0, 0]) });
  spacious.clickSong();
  assert.deepEqual(spacious.log.gainsAtPlay, [0, 0, 0, 0, 0]);
  assert.equal(spacious.log.wetAtPlay, 0.2);
});

test("Flat, missing, malformed, future-version and blocked storage retain native homepage playback", () => {
  for (const options of [
    { raw: saved([0, 0, 0, 0, 0], false) }, { raw: null }, { raw: "{bad" },
    { raw: '{"v":2,"gains":[6,3,0,0,0]}' }, { blocked: "read" }, { blocked: "access" },
  ]) {
    const h = homepage(options);
    h.clickSong();
    assert.equal(h.audio.paused, false, JSON.stringify(options));
    assert.equal(h.log.contexts.length, 0);
    assert.equal(h.log.sources.length, 0);
    assert.equal(h.log.plays, 1);
    assert.equal(h.log.writes, 0);
  }
});

test("unsupported Web Audio or graph creation failures do not prevent native homepage playback", () => {
  for (const options of [{ unsupported: true }, ...["constructor", "nodes", "source"].map(failGraph => ({ failGraph }))]) {
    const h = homepage(options);
    h.clickSong(); h.ui.get("[data-sp-next]").emit("click");
    assert.equal(h.audio.paused, false, JSON.stringify(options));
    assert.equal(h.audio.src, "/b.mp3");
    assert.equal(h.log.plays, 2);
    assert.equal(h.log.sources.length, 0);
    assert.ok(h.log.contexts.length <= 1);
  }
});
