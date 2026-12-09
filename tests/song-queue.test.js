import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile } from "node:fs/promises";
import { songsBody } from "../lib/song-pages.js";
import { pages, setRequest } from "../lib/pages.js";

const source = await readFile(new URL("../public/song-queue.js", import.meta.url), "utf8");
const global = {}; vm.runInNewContext(source, global);
const Q = global.SamadhiSongQueue;
const songs = [{ id: "a", title: "First <song>", audio: "media/a.mp3", genre: "healing" },
  { id: "b", title: "Second", audio: "media/b.mp3", genre: "healing" },
  { id: "c", title: "Third", audio: "media/c.mp3", genre: "meditation" }];
function storage(initial = "[]") {
  let value = initial;
  return { getItem: () => value, setItem: (_key, v) => { value = v; }, read: () => value };
}
const ids = q => Array.from(q.items(), s => s.id);
test("Play next prepends, Add to queue appends; only forward steps consume the visitor queue", () => {
  const q = Q.create(songs, storage());
  q.add("a"); q.add("b"); q.add("c", true);
  assert.deepEqual(ids(q), ["c", "a", "b"]);
  assert.equal(Q.forward(q, -1), null);
  assert.deepEqual(ids(q), ["c", "a", "b"]);
  assert.equal(Q.forward(q, 1).id, "c");
  assert.equal(Q.forward(q, 1).id, "a");
  assert.equal(Q.forward(q, 1).id, "b");
  assert.equal(Q.forward(q, 1), null);
});
test("queue reorders, removes and clears, handles repeated songs and rejects invalid operations", () => {
  const q = Q.create(songs, storage());
  assert.equal(q.add("missing"), false);
  q.add("a"); q.add("b"); q.add("a");
  assert.equal(q.move(0, -1), false); assert.equal(q.move(2, 1), false);
  assert.equal(q.move(0, 2), false); assert.equal(q.remove(NaN), false);
  assert.equal(q.move(1, -1), true); assert.deepEqual(ids(q), ["b", "a", "a"]);
  assert.equal(q.move(0, 1), true); assert.deepEqual(ids(q), ["a", "b", "a"]);
  q.remove(1); assert.deepEqual(ids(q), ["a", "a"]);
  q.clear(); assert.deepEqual(ids(q), []);
});
test("queue survives navigation and removes deleted/unknown ids from localStorage", () => {
  const saved = storage();
  const q = Q.create(songs, saved);
  q.add("b"); q.add("a", true); q.add("c");
  assert.deepEqual(ids(Q.create(songs, saved)), ["a", "b", "c"]);
  assert.deepEqual(ids(Q.create(songs.slice(0, 2), saved)), ["a", "b"]);
  assert.deepEqual(JSON.parse(saved.read()), ["a", "b"]);
  Q.create(songs, saved).takeNext();
  assert.deepEqual(ids(Q.create(songs, saved)), ["b"]);
  Q.create(songs, saved).clear();
  assert.equal(saved.read(), "[]");
});
test("invalid, malformed or blocked localStorage never breaks playback", () => {
  for (const initial of ['{"a":true}', "[null,42,{},\"missing\",\"a\"]", "not json"]) {
    const q = Q.create(songs, storage(initial));
    assert.deepEqual(ids(q), initial.startsWith("[null") ? ["a"] : []);
  }
  const q = Q.create(songs, { getItem() { throw Error("blocked"); }, setItem() { throw Error("blocked"); } });
  q.add("a"); assert.equal(q.takeNext().id, "a"); assert.equal(q.takeNext(), null);
});
test("server renders touch/hover queue actions without changing existing counts, lyrics or song data", () => {
  const snapshot = JSON.stringify(songs);
  const html = songsBody({ songs, genres: [{ id: "healing", name: "Healing" }] });
  assert.match(html, /class="bk-queue-hover"/); assert.match(html, /class="bk-queue-menu"/);
  assert.match(html, /data-song-queue="next" data-queue-song="a"/);
  assert.match(html, /data-song-queue="add" data-queue-song="b"/);
  assert.match(html, /Play First &lt;song&gt; next/);
  assert.match(html, /data-bk-queue hidden/); assert.match(html, /Up next/);
  assert.match(html, /data-queue-action="clear"/); assert.match(html, /data-bk-queue-list/);
  assert.match(html, /class="sh-knob"/); assert.match(html, /data-song-counts=/);
  assert.equal(JSON.stringify(songs), snapshot);
  setRequest("https://example.test", "/music");
  assert.match(pages.route("/music", new URLSearchParams(), { music: { songs, genres: [] } }), /song-queue.js/);
});
test("shared player consumes queued songs before filtering/shuffle, with Previous and immediate play unchanged", async () => {
  const player = await readFile(new URL("../public/songs.js", import.meta.url), "utf8");
  const step = player.slice(player.indexOf("function step(dir, auto)"), player.indexOf("function step(dir, auto)") + 650);
  assert.ok(step.indexOf("SamadhiSongQueue.forward(visitorQueue, dir)") < step.indexOf("var list = queue()"));
  assert.ok(step.indexOf("if (queued) return load(queued, true)") < step.indexOf("if (shuffle"));
  assert.match(player, /SamadhiSongQueue\.create\(catalogue, queueStorage\)/);
  assert.match(player, /SamadhiSongQueue\.mount\(visitorQueue, document, say\)/);
  // Existing ended/Next/MediaSession handlers share step(); the previous-history
  // and immediate-load branches remain independent of the visitor queue.
  assert.match(player, /audio\.addEventListener\("ended", function \(\) \{ step\(1, true\); \}\)/);
});
test("queue controls are out of row flow, hover/focus accessible, touch menu retained, and targets stay 44px", async () => {
  const css = await readFile(new URL("../public/songs.css", import.meta.url), "utf8");
  assert.match(css, /\.bk-entry \{[^}]*gap: 10px; padding: 2px 4px/);
  assert.match(css, /\.bk-queue-hover \{[^}]*display: none; position: absolute/);
  assert.match(css, /@media \(hover: hover\) and \(pointer: fine\)/);
  assert.match(css, /\.bk-entry:focus-within \.bk-queue-hover/);
  assert.match(css, /\.bk-queue-button \{ min-width: 44px; min-height: 44px/);
  assert.match(css, /\.bk-queue-button:focus-visible/);
  assert.match(css, /\.bk-entry-actions\[open\] \+ \.bk-queue-hover \{ display: none/);
});
test("actual shared-player Next, ended and lock-screen Next honor queue; Previous, immediate play, filters and shuffle retain fallback", async () => {
  function node() {
    const events = {}, attrs = {};
    return { value: 1, textContent: "", hidden: false, classList: { add() {}, remove() {}, toggle() {} },
      addEventListener(name, fn) { (events[name] ||= []).push(fn); },
      emit(name, event = {}) { (events[name] || []).forEach(fn => fn(event)); },
      setAttribute(key, value) { attrs[key] = value; }, getAttribute(key) { return attrs[key]; },
      getBoundingClientRect() { return { height: 80 }; } };
  }
  const ui = new Map(), bar = node(), audio = node(), doc = node(), handlers = {};
  audio.paused = true; audio.currentTime = 0; audio.loads = 0;
  audio.load = () => { audio.loads++; audio.currentTime = 0; };
  audio.play = () => { audio.paused = false; return Promise.resolve(); };
  audio.pause = () => { audio.paused = true; };
  bar.querySelector = selector => { if (!ui.has(selector)) ui.set(selector, node()); return ui.get(selector); };
  const filters = ["all", "healing"].map(id => { const b = node(); b.setAttribute("data-song-filter", id); return b; });
  doc.getElementById = id => id === "songs-catalogue" ? { textContent: JSON.stringify(songs) } : id === "songs-audio" ? audio : null;
  doc.querySelector = selector => selector === "[data-songs-player]" ? bar : null;
  doc.querySelectorAll = selector => selector === "[data-song-filter]" ? filters : [];
  doc.body = node(); doc.documentElement = { style: { setProperty() {} } };
  let queue;
  const window = { addEventListener() {}, SamadhiSongQueue: { ...Q, create(...args) { queue = Q.create(...args); return queue; } } };
  const browser = { window, document: doc, navigator: { mediaSession: { setActionHandler(name, fn) { handlers[name] = fn; } } }, console };
  vm.runInNewContext(await readFile(new URL("../public/songs.js", import.meta.url), "utf8"), browser);
  function clickSong(id) { doc.emit("click", { target: { closest: () => ({ getAttribute: () => id }) } }); }
  clickSong("a"); assert.equal(audio.src, "media/a.mp3");
  queue.add("b"); queue.add("c", true);
  ui.get("[data-sp-next]").emit("click"); assert.equal(audio.src, "media/c.mp3");
  audio.emit("ended"); assert.equal(audio.src, "media/b.mp3"); assert.deepEqual(ids(queue), []);
  ui.get("[data-sp-next]").emit("click"); assert.equal(audio.src, "media/c.mp3", "empty queue returns to book order");
  queue.add("a"); audio.currentTime = 0;
  ui.get("[data-sp-prev]").emit("click"); assert.equal(audio.src, "media/b.mp3"); assert.deepEqual(ids(queue), ["a"]);
  clickSong("c"); assert.equal(audio.src, "media/c.mp3"); assert.deepEqual(ids(queue), ["a"], "direct play does not consume queue");
  handlers.nexttrack(); assert.equal(audio.src, "media/a.mp3");
  filters[1].emit("click"); queue.add("c");
  audio.emit("ended"); assert.equal(audio.src, "media/c.mp3", "explicit queue may cross the genre filter");
  ui.get("[data-sp-next]").emit("click"); assert.equal(audio.src, "media/a.mp3", "genre fallback resumes after queued song");
  ui.get("[data-sp-shuffle]").emit("click"); queue.add("b");
  ui.get("[data-sp-next]").emit("click"); assert.equal(audio.src, "media/b.mp3", "queue wins over shuffle");
  ui.get("[data-sp-next]").emit("click"); assert.equal(audio.src, "media/a.mp3", "shuffle resumes with empty queue");
  ui.get("[data-sp-shuffle]").emit("click"); clickSong("b");
  const loads = audio.loads; audio.emit("ended");
  assert.equal(audio.loads, loads, "the original end-of-filter behavior is unchanged");
});

function fakeDom() {
  let focus = null;
  class Element {
    constructor(tag) { this.tag = tag; this.children = []; this.attrs = {}; this.disabled = false; this.hidden = false; this._text = ""; }
    set textContent(value) { this._text = value; this.children = []; }
    get textContent() { return this._text; }
    appendChild(child) { this.children.push(child); child.parent = this; return child; }
    setAttribute(name, value) { this.attrs[name] = value; }
    getAttribute(name) { return this.attrs[name] ?? null; }
    focus() { focus = this; }
    querySelector(selector) {
      const all = this.children.flatMap(c => [c, ...c.all()]);
      return all.find(el => selector === "button:not(:disabled)" ? el.tag === "button" && !el.disabled :
        selector === "summary" ? el.tag === "summary" : Object.hasOwn(el.attrs, selector.slice(1, -1))) || null;
    }
    all() { return this.children.flatMap(c => [c, ...c.all()]); }
    closest(selector) {
      if (selector === ".bk-entry-actions" && this.className === "bk-entry-actions") return this;
      if (selector.startsWith("[") && Object.hasOwn(this.attrs, selector.slice(1, -1))) return this;
      return this.parent?.closest(selector) || null;
    }
  }
  const root = new Element("div"), section = root.appendChild(new Element("section")), list = section.appendChild(new Element("ol"));
  section.setAttribute("data-bk-queue", ""); list.setAttribute("data-bk-queue-list", "");
  const heading = root.appendChild(new Element("h3")); heading.setAttribute("data-bk-list-head", "");
  root.addEventListener = (_name, fn) => { root.click = target => fn({ target }); };
  return { root, section, list, heading, focused: () => focus, doc: { querySelector: () => root, createElement: tag => new Element(tag) }, Element };
}
test("DOM queue shows/hides, uses safe text, announces adds, and keeps keyboard focus after move/remove/clear", () => {
  const dom = fakeDom(), q = Q.create(songs, storage()), messages = [];
  Q.mount(q, dom.doc, text => messages.push(text));
  assert.equal(dom.section.hidden, true);
  const add = new dom.Element("button"); add.setAttribute("data-song-queue", "add"); add.setAttribute("data-queue-song", "a");
  dom.root.click(add);
  assert.equal(dom.section.hidden, false); assert.equal(dom.list.children.length, 1);
  assert.equal(dom.list.children[0].children[0].textContent, "First <song>");
  assert.equal(messages[0], "Added to your queue ✓");
  add.setAttribute("data-queue-song", "b"); add.setAttribute("data-song-queue", "next"); dom.root.click(add);
  assert.equal(messages[1], "Will play next ✓"); assert.deepEqual(ids(q), ["b", "a"]);
  let controls = dom.list.children[1].children[1].children;
  assert.equal(controls[0].getAttribute("aria-label"), "Move First <song> up in queue");
  dom.root.click(controls[0]); assert.deepEqual(ids(q), ["a", "b"]); assert.ok(dom.focused());
  dom.root.click(dom.list.children[0].children[1].children[2]); assert.deepEqual(ids(q), ["b"]);
  const clear = new dom.Element("button"); clear.setAttribute("data-queue-action", "clear"); dom.root.click(clear);
  assert.equal(dom.section.hidden, true); assert.equal(dom.focused(), dom.heading);
});
