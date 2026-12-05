import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

async function fixture({ reduced = false, saveData = false, effectiveType = "4g" } = {}) {
  let next = 0, analysisCalls = 0;
  const frames = new Map(), listeners = new Map();
  class Element {
    constructor(tag) { this.tag = tag; this.children = []; this.attrs = {}; this.style = {}; this.classes = new Set();
      this.classList = { add: (...c) => c.forEach(v => this.classes.add(v)), remove: (...c) => c.forEach(v => this.classes.delete(v)),
        toggle: (c, on) => on ? this.classes.add(c) : this.classes.delete(c) }; }
    setAttribute(k, v) { this.attrs[k] = v; }
    removeAttribute(k) { delete this.attrs[k]; if (k === "src") this.src = ""; }
    appendChild(n) { this.children.push(n); n.parentNode = this; return n; }
    removeChild(n) { this.children = this.children.filter(v => v !== n); n.parentNode = null; }
    get firstChild() { return this.children[0]; }
    set innerHTML(value) { this.children = []; for (const match of value.matchAll(/class="([^"]+)"/g)) this.appendChild(new Element(match[1])); }
    querySelector(selector) { return selector === "img[data-bk-cover]" ? this.img : this.children.find(n => "." + n.tag === selector) || null; }
    play() { this.plays = (this.plays || 0) + 1; this.paused = false; return Promise.resolve(); }
    pause() { this.paused = true; }
    load() { this.loads = (this.loads || 0) + 1; }
  }
  const mq = { matches: reduced, addEventListener: (_, fn) => listeners.set("motion", fn), removeEventListener: () => listeners.delete("motion") };
  const connection = { saveData, effectiveType, addEventListener: (_, fn) => listeners.set("connection", fn), removeEventListener: () => listeners.delete("connection") };
  const document = { hidden: false, createElement: tag => new Element(tag), createElementNS: (_, tag) => new Element(tag),
    addEventListener: (type, fn) => listeners.set(type, fn), removeEventListener: type => listeners.delete(type) };
  const navigator = { connection }, window = { navigator, matchMedia: () => mq };
  vm.runInNewContext(await readFile(new URL("../public/song-cover.js", import.meta.url), "utf8"), {
    window, document, navigator, Uint8Array,
    requestAnimationFrame: fn => { const id = ++next; frames.set(id, fn); return id; }, cancelAnimationFrame: id => frames.delete(id),
  });
  const figure = new Element("figure"); figure.img = new Element("img");
  const controller = new window.SamadhiSongCover.Controller(figure, {
    getAnalyser: () => ({ frequencyBinCount: 128, getByteFrequencyData: bytes => { bytes.fill(128); analysisCalls++; } }),
  });
  return { controller, mq, connection, document, listeners, frames, figure, get analysisCalls() { return analysisCalls; },
    step(time) { const current = [...frames.values()]; frames.clear(); current.forEach(fn => fn(time)); } };
}
const clip = { cover: "/images/song-default.svg", animatedCover: { video: "/media/123456789abc.mp4", poster: "/media/123456789abc.jpg" } };
test("default cover and bars move only during playback using real analyser values", async () => {
  const f = await fixture(), c = f.controller;
  c.setSong({ cover: "/images/song-default.svg" });
  assert.equal(f.frames.size, 0);
  c.sync(true); f.step(16);
  assert.equal(f.analysisCalls, 1); assert.match(c.flower.style.transform, /rotate/);
  assert.ok(c.bars.some(bar => Number(bar.style.transform.match(/[\d.]+/)[0]) > 0.1));
  c.sync(false); const angle = c.flower.style.transform;
  f.step(1000); assert.equal(c.flower.style.transform, angle); assert.equal(f.frames.size, 0);
  c.sync(true); f.document.hidden = true; f.listeners.get("visibilitychange")(); assert.equal(f.frames.size, 0);
  c.destroy(); assert.equal(f.listeners.size, 0);
});
test("clip follows play/pause and switching tracks unloads the previous video", async () => {
  const f = await fixture(), c = f.controller;
  c.setSong(clip); const video = c.video;
  assert.ok(video); assert.equal(video.plays, undefined); assert.equal(video.muted, true); assert.equal(video.playsInline, true);
  assert.ok(c.stage.children.some(node => node.tag === "img"), "poster is visible before playback");
  c.sync(true); assert.equal(video.paused, false);
  c.sync(false); assert.equal(video.paused, true);
  c.setSong({ cover: "/media/abcdef123456.jpg" });
  assert.equal(video.src, ""); assert.ok(video.loads); assert.equal(c.video, null); assert.equal(c.flower, null);
});
test("reduced motion, Save-Data and slow connections never create a video or animate", async () => {
  for (const settings of [{ reduced: true }, { saveData: true }, { effectiveType: "3g" }, { effectiveType: "2g" }]) {
    const f = await fixture(settings); f.controller.setSong(clip); f.controller.sync(true);
    assert.ok(!f.controller.video); assert.equal(f.frames.size, 0);
    f.controller.setSong({ cover: "/images/song-default.svg" }); f.controller.sync(true);
    assert.equal(f.frames.size, 0); f.controller.destroy();
  }
});
test("enabling reduced motion unloads a playing clip immediately", async () => {
  const f = await fixture(), c = f.controller;
  c.setSong(clip); c.sync(true); const video = c.video;
  f.mq.matches = true; f.listeners.get("motion")();
  assert.equal(video.paused, true); assert.equal(video.src, "");
  assert.equal(c.video, null); assert.equal(f.frames.size, 0);
});
