import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import vm from "node:vm";
import { dedicationSpread } from "../lib/song-dedication.js";
import { dedicationAssets } from "../lib/song-dedication-assets.js";
import { songsBody } from "../lib/song-pages.js";
import { pages, setRequest } from "../lib/pages.js";

const source = await readFile(new URL("../public/book-dedication.js", import.meta.url), "utf8");
const api = {}; vm.runInNewContext(source, api);
const D = api.SamadhiBookDedication;
const song = { id: "alpha", title: "Music", cover: "media/cover.jpg", audio: "media/a.mp3", genre: "healing", lyrics: "Preserve lyrics", note: "Preserve note" };
function storage(value = null) { return { getItem: () => value, setItem: (_key, next) => { value = next; }, value: () => value }; }

test("first opening shows dedication, merely loading the closed book does not mark it seen, and later openings show songs", () => {
  const saved = storage(), nav = D.navigation(saved, false);
  assert.equal(nav.opening(), "dedication"); assert.equal(saved.value(), null);
  nav.viewed("dedication"); assert.equal(saved.value(), "1"); assert.equal(nav.opening(), "songs");
  assert.equal(D.navigation(saved, false).opening(), "songs");
});
test("shared links always skip dedication without claiming it was read; blocked storage stays safe", () => {
  const saved = storage(), shared = D.navigation(saved, true);
  assert.equal(shared.opening(), "songs"); shared.viewed("songs"); assert.equal(saved.value(), null);
  const blocked = D.navigation({ getItem() { throw Error(); }, setItem() { throw Error(); } }, false);
  assert.equal(blocked.opening(), "dedication"); blocked.viewed("dedication"); assert.equal(blocked.opening(), "songs");
});
test("expressions rotate on different song starts, not browsing, pauses or resume", () => {
  const next = D.expressions();
  assert.equal(next(null), null); assert.deepEqual(Array.from(next("a")), Array.from(D.PAIRS[0]));
  assert.equal(next("a"), null);
  for (let i = 1; i <= 4; i++) assert.deepEqual(Array.from(next("track-" + i)), Array.from(D.PAIRS[i % 4]));
});
test("artwork existence is checked on every call without touching owner image paths", async () => {
  const dir = await mkdtemp(tmpdir() + "/dedication-assets-"), root = pathToFileURL(dir + "/");
  try {
    assert.deepEqual(dedicationAssets(root), { plate: null, share: null });
    await writeFile(new URL("four-sacred-expressions.webp", root), "fixture");
    assert.equal(dedicationAssets(root).plate, "/four-sacred-expressions.webp");
    await writeFile(new URL("four-sacred-expressions-share.jpg", root), "fixture");
    assert.equal(dedicationAssets(root).share, "/four-sacred-expressions-share.jpg");
    await rm(new URL("four-sacred-expressions.webp", root));
    assert.equal(dedicationAssets(root).plate, null);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
test("absent artwork uses typed pairs, while present artwork gets its exact alt, framed button and modal", () => {
  const fallback = dedicationSpread();
  assert.doesNotMatch(fallback, /<img|<dialog|data-dedication-art-open/);
  for (const pair of D.PAIRS) pair.forEach(text => assert.ok(fallback.includes(text)));
  assert.match(fallback, /THE FOUR SACRED EXPRESSIONS/);
  const art = dedicationSpread({ artworkAvailable: true, hidden: true });
  assert.match(art, /data-book-spread="dedication" hidden/);
  assert.match(art, /data-dedication-art-fallback hidden/);
  assert.match(art, /width="1600" height="900"/); assert.match(art, /data-dedication-art-open aria-haspopup="dialog"/);
  assert.match(art, /Tap the picture to see it full size<\/figcaption>/);
  assert.match(art, /alt="The Four Sacred Expressions: Let the music comfort your heart\. Music is the embrace\. Let the words nourish your soul\. Wisdom is the nourishment\. Let the rhythm awaken your joy\. Rhythm is the celebration\. Let love become your frequency\. Love is the foundation\. SAMADHI LOVE\."/);
  assert.match(art, /<dialog[^>]*aria-label=/); assert.match(art, /data-dedication-art-close/);
});
test("new spread surrounds unchanged song controls, queue, Sacred Heart and mobile page switching", async () => {
  const html = songsBody({ songs: [song], genres: [] }), shared = songsBody({ songs: [song], selectedId: "alpha" });
  assert.match(html, /data-book-spread="songs" hidden/); assert.match(shared, /data-book-spread="songs">/);
  assert.match(shared, /data-book-spread="dedication" hidden/);
  for (const marker of ["data-song-like", "sh-knob", "data-song-share", "data-song-queue", "data-bk-queue", "data-bk-sound", "data-bk-toggle", "data-bk-tab=\"now\"", "Preserve lyrics", "Preserve note"]) assert.ok(html.includes(marker), marker);
  assert.match(html, /data-expression-line/); assert.match(html, /data-expression-answer/);
  const player = await readFile(new URL("../public/songs.js", import.meta.url), "utf8");
  assert.match(player, /audio\.addEventListener\("play", function \(\) \{ if \(dedicationController && current\) dedicationController\.songStarted\(current.id\)/);
});
test("plain music share artwork is conditional while a shared song always retains its own cover and canonical", () => {
  setRequest("https://example.test", "/music");
  const plain = pages.route("/music", new URLSearchParams(), { music: { songs: [song], genres: [] } });
  if (dedicationAssets().share) {
    assert.match(plain, /property="og:image" content="https:\/\/example.test\/four-sacred-expressions-share.jpg"/);
    assert.match(plain, /name="twitter:image" content="https:\/\/example.test\/four-sacred-expressions-share.jpg"/);
  } else assert.doesNotMatch(plain, /four-sacred-expressions-share.jpg/);
  const shared = pages.route("/music", new URLSearchParams("song=alpha"), { music: { songs: [song], genres: [] } });
  assert.match(shared, /property="og:image" content="https:\/\/example.test\/media\/cover.jpg"/);
  assert.match(shared, /name="twitter:image" content="https:\/\/example.test\/media\/cover.jpg"/);
  assert.match(shared, /rel="canonical" href="https:\/\/example.test\/music\?song=alpha"/);
  assert.match(shared, /noindex/);
});

function fixture({ selected = false, seen = null, native = true, reduced = false } = {}) {
  const saved = storage(seen); let focused;
  function el() {
    const attrs = {}, events = {}, classes = new Set(), mapping = {};
    return { hidden: false, offsetWidth: 1, complete: false, mapping, attrs, classes,
      classList: { add: x => classes.add(x), remove: (...xs) => xs.forEach(x => classes.delete(x)) },
      querySelector: s => mapping[s] || null, setAttribute: (k, v) => { attrs[k] = v; }, getAttribute: k => attrs[k] || "",
      hasAttribute: k => Object.hasOwn(attrs, k), removeAttribute: k => { delete attrs[k]; },
      focus(options) { focused = this; this.focusOptions = options; }, addEventListener(k, fn) { (events[k] ||= []).push(fn); },
      removeEventListener(k, fn) { events[k] = (events[k] || []).filter(f => f !== fn); },
      emit(k, event = {}) { (events[k] || []).slice().forEach(fn => fn(event)); } };
  }
  const book = el(), dedication = el(), songs = el(), turn = el(), opener = el(), dialog = el(), close = el(), image = el(), plate = el(), fallback = el(), line = el(), answer = el();
  const dedicationHeading = el(), listHeading = el(), nowHeading = el(), dedLeaf = el(), songLeaf = el();
  book.setAttribute("data-bk-selected", selected ? "alpha" : ""); book.setAttribute("data-bk-view", selected ? "now" : "list");
  const tabs = ["dedication", "songs"].map(section => { const tab = el(); tab.setAttribute("data-book-section", section); return tab; });
  book.querySelectorAll = () => tabs;
  Object.assign(book.mapping, { '[data-book-spread="dedication"]': dedication, '[data-book-spread="songs"]': songs,
    "[data-book-turn-songs]": turn, "[data-dedication-art-open]": opener, "[data-dedication-dialog]": dialog,
    "[data-dedication-art-img]": image, "[data-dedication-plate]": plate, "[data-dedication-art-fallback]": fallback,
    "[data-expression-line]": line, "[data-expression-answer]": answer });
  Object.assign(dedication.mapping, { "[data-dedication-heading]": dedicationHeading, "[data-dedication-leaf]": dedLeaf });
  Object.assign(songs.mapping, { "[data-bk-list-head]": listHeading, "[data-bk-title]": nowHeading, "[data-bk-leaf]": songLeaf });
  dialog.mapping["[data-dedication-art-close]"] = close;
  if (native) { dialog.showModal = () => dialog.setAttribute("open", ""); dialog.close = () => { dialog.removeAttribute("open"); dialog.emit("close"); }; }
  fallback.hidden = true;
  const global = { localStorage: saved, matchMedia: () => ({ matches: reduced }) };
  vm.runInNewContext(source, { window: global });
  const controller = global.SamadhiBookDedication.mount(book);
  return { controller, saved, dedication, songs, tabs, turn, opener, dialog, close, image, plate, fallback, dedicationHeading, listHeading, nowHeading, dedLeaf, songLeaf, focused: () => focused, line, answer };
}
test("DOM book navigation focuses the correct page, remembers actual viewing, and permits returning to dedication", () => {
  const f = fixture();
  assert.equal(f.saved.value(), null); assert.equal(f.songs.hidden, true);
  f.controller.open(true); assert.equal(f.focused(), f.dedicationHeading); assert.equal(f.saved.value(), "1");
  f.turn.emit("click"); assert.equal(f.dedication.hidden, true); assert.equal(f.focused(), f.listHeading);
  assert.equal(f.listHeading.focusOptions.preventScroll, false, "turning from the bottom of the dedication must reveal the songs heading");
  assert.ok(f.songLeaf.classes.has("bk-turn-next")); assert.equal(f.tabs[1].attrs["aria-pressed"], "true");
  f.tabs[0].emit("click"); assert.equal(f.dedication.hidden, false); assert.ok(f.dedLeaf.classes.has("bk-turn-prev"));
  f.controller.open(false); assert.equal(f.songs.hidden, false);
  const shared = fixture({ selected: true }); shared.controller.open(true);
  assert.equal(shared.focused(), shared.nowHeading); assert.equal(shared.saved.value(), null);
  const quiet = fixture({ reduced: true }); quiet.turn.emit("click"); assert.equal(quiet.songLeaf.classes.size, 0);
});
test("artwork modal supports close/Escape, focus return and keyboard containment; a failed image reveals typed text", () => {
  for (const native of [true, false]) {
    const f = fixture({ native });
    f.opener.emit("click"); assert.equal(f.dialog.hasAttribute("open"), true); assert.equal(f.focused(), f.close);
    let prevented = false;
    f.dialog.emit("keydown", { key: "Tab", preventDefault() { prevented = true; } }); assert.equal(prevented, true);
    f.dialog.emit("keydown", { key: "Escape", preventDefault() {} });
    assert.equal(f.dialog.hasAttribute("open"), false); assert.equal(f.focused(), f.opener);
    f.opener.emit("click"); f.close.emit("click"); assert.equal(f.focused(), f.opener);
    f.image.emit("error"); assert.equal(f.plate.hidden, true); assert.equal(f.fallback.hidden, false);
  }
});
