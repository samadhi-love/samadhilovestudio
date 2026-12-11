import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import vm from "node:vm";
import { songsBody } from "../lib/song-pages.js";
import { dedicationSpread } from "../lib/song-dedication.js";

const path = relative => new URL("../" + relative, import.meta.url);
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const song = { id: "alpha", title: "Echo <light>", genre: "healing", audio: "media/a.mp3", lyrics: "Keep these words", note: "Keep this note", likes: 1240, plays: 12345 };
const genres = [{ id: "healing", name: "Healing" }];

test("all seven exact base64 pieces are retained without whitespace and match their expected hashes", async () => {
  const expected = ["edbcd43e3cd7a3db", "dfb17f2d1f8ee4fd", "52eea6c43d07284b", "6a895df8c4f2d39f", "4066c6e6563c85b3", "400c6c8d38ce8572", "692057130c9e9733"];
  const pieces = await Promise.all(expected.map((_hash, i) => readFile(path(`tmp-heart/${String(i + 1).padStart(2, "0")}.txt`))));
  pieces.forEach((bytes, i) => { assert.equal(sha(bytes).slice(0, 16), expected[i]); assert.doesNotMatch(bytes.toString(), /\s/); });
  const decoded = Buffer.from(Buffer.concat(pieces).toString(), "base64");
  assert.equal(sha(decoded), "e3e31378063b62b4f62ca766587d4fa84cee27144a7c7cf367d7fce5993012c0");
  assert.deepEqual(await readFile(path("public/sacred-heart-disc.webp")), decoded);
});
test("verified image really decodes as a transparent 128×128 WebP", () => {
  const info = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_name,width,height,pix_fmt", "-of", "json", path("public/sacred-heart-disc.webp").pathname], { encoding: "utf8" })).streams[0];
  assert.equal(info.codec_name, "webp"); assert.equal(info.width, 128); assert.equal(info.height, 128); assert.equal(info.pix_fmt, "yuva420p");
  const pixels = execFileSync("ffmpeg", ["-v", "error", "-i", path("public/sacred-heart-disc.webp").pathname, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1"]);
  const alpha = Array.from(pixels).filter((_value, index) => index % 4 === 3);
  assert.equal(Math.min(...alpha), 0); assert.equal(Math.max(...alpha), 255);
});
test("row and now-playing heart buttons render a knob/count without text icons, preserving song content and counts", () => {
  const before = JSON.stringify(song), html = songsBody({ songs: [song], genres });
  const hearts = [...html.matchAll(/<button\b[^>]*data-song-like="alpha"[^>]*>[\s\S]*?<\/button>/g)].map(m => m[0]);
  assert.equal(hearts.length, 2);
  hearts.forEach(button => {
    assert.match(button, /sh-button sh-long-count/); assert.match(button, /class="sh-knob"/);
    assert.match(button, /class="sh-num" data-like-count>1,240/);
    assert.match(button, /aria-label="Like Echo &lt;light&gt;, 1,240 likes"/);
    assert.doesNotMatch(button, /[♥♡]|data-like-icon/);
  });
  assert.match(html, /Keep these words/); assert.match(html, /Keep this note/);
  assert.match(html, /data-song-plays>12\.3K/); assert.equal(JSON.stringify(song), before);
  assert.match(songsBody({ songs: [{ ...song, liked: true }], genres }), /aria-label="Unlike Echo &lt;light&gt;, 1,240 likes"/);
});
test("heart sizing, pressed state, gold glow and reduced-motion rules animate only the knob and number", async () => {
  const css = await readFile(path("public/sacred-heart.css"), "utf8");
  assert.match(css, /--sh-size: 44px/); assert.match(css, /\.bk-social.*--sh-size: 54px/);
  assert.match(css, /border-radius: 6%/); assert.match(css, /left: 8\.6%; top: 7\.7%; width: 82\.7%; height: 82\.7%/);
  assert.match(css, /top: 54%/); assert.match(css, /--sh-size\) \* \.24/); assert.match(css, /--sh-size\) \* \.19/);
  assert.match(css, /:active \.sh-knob \{ transform: scale\(\.9\); filter: brightness\(\.85\)/);
  assert.match(css, /aria-pressed="true"\] \.sh-knob/);
  assert.match(css, /is-beating \.sh-knob \{ animation: sh-beat 1\.1s/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/); assert.match(css, /animation: none/);
  assert.doesNotMatch(css, /\.sh-button\.is-beating\s*\{/);
});

function heartBrowser({ reduce = false, fail = false, networkFail = false } = {}) {
  const attrs = { "data-song-like": "alpha", "aria-pressed": "false" }, timers = new Map(), requests = [], listeners = {};
  const transport = { fail, networkFail };
  let timerId = 0;
  const buttons = [0, 1].map(() => {
    const classes = new Set(), count = { textContent: "1,239" }, properties = { ...attrs };
    return { properties, count, classes, disabled: false, offsetWidth: 44,
      classList: { add: x => classes.add(x), remove: x => classes.delete(x), toggle(x, on) { on ? classes.add(x) : classes.delete(x); } },
      getAttribute: x => properties[x], setAttribute: (x, v) => { properties[x] = v; },
      removeAttribute: x => { delete properties[x]; },
      querySelector(selector) { assert.equal(selector, "[data-like-count]", "no obsolete text icon lookup"); return count; } };
  });
  const plays = { textContent: "" }, likes = { textContent: "" }, message = { textContent: "" };
  const counter = { getAttribute: () => "alpha", querySelector: selector => selector === "[data-song-plays]" ? plays : likes };
  const doc = { hidden: true, getElementById: () => ({ textContent: JSON.stringify([{ ...song, likes: 1239, liked: false }]) }),
    querySelectorAll: selector => selector === "[data-song-like]" ? buttons : selector === "[data-song-counts]" ? [counter] : [],
    querySelector: () => message, addEventListener: (name, fn) => { listeners[name] = fn; } };
  const window = { addEventListener() {}, matchMedia: () => ({ matches: reduce }), location: { origin: "https://songs.test" } };
  const browser = { window, document: doc, navigator: {}, setInterval() {},
    setTimeout(fn, ms) { assert.equal(ms, 1100); const id = ++timerId; timers.set(id, fn); return id; },
    clearTimeout(id) { timers.delete(id); },
    fetch: async (url, options) => {
      const body = JSON.parse(options.body); requests.push({ url, body, options });
      if (transport.networkFail) throw TypeError("Failed to fetch");
      return { ok: !transport.fail, json: async () => transport.fail ? { ok: false, error: "Please try again." } : { ok: true, id: "alpha", likes: body.liked ? 1240 : 1239, plays: 12345, liked: body.liked } };
    } };
  return { browser, buttons, timers, requests, message, plays, transport, click: (button = buttons[0]) => listeners.click({ target: { closest: selector => selector === "[data-song-like]" ? button : null } }) };
}
test("successful like beats both copies, updates visible/accessible counts, then stops; unlike never beats", async () => {
  const b = heartBrowser();
  vm.runInNewContext(await readFile(path("public/song-engagement.js"), "utf8"), b.browser);
  b.click(); b.click(b.buttons[1]); // The existing per-song busy guard still prevents a double report.
  await new Promise(setImmediate);
  assert.equal(b.requests.length, 1); assert.equal(b.requests[0].body.liked, true);
  b.buttons.forEach(button => {
    assert.equal(button.properties["aria-pressed"], "true");
    assert.equal(button.properties["aria-label"], "Unlike Echo <light>, 1,240 likes");
    assert.equal(button.count.textContent, "1,240"); assert.ok(button.classes.has("is-beating")); assert.ok(button.classes.has("sh-long-count"));
  });
  assert.equal(b.plays.textContent, "12.3K");
  [...b.timers.values()].forEach(fn => fn());
  b.buttons.forEach(button => assert.equal(button.classes.has("is-beating"), false));
  b.click(); await new Promise(setImmediate);
  assert.equal(b.requests[1].body.liked, false);
  b.buttons.forEach(button => { assert.equal(button.properties["aria-pressed"], "false"); assert.equal(button.classes.has("is-beating"), false); assert.equal(button.disabled, false); });
});
test("reduced-motion likes still update counts without a beat, and failed requests do not invent likes", async () => {
  const source = await readFile(path("public/song-engagement.js"), "utf8");
  const quiet = heartBrowser({ reduce: true }); vm.runInNewContext(source, quiet.browser); quiet.click(); await new Promise(setImmediate);
  assert.equal(quiet.buttons[0].count.textContent, "1,240"); assert.equal(quiet.timers.size, 0);
  const failed = heartBrowser({ fail: true }); vm.runInNewContext(source, failed.browser); failed.click(); await new Promise(setImmediate);
  assert.equal(failed.buttons[0].count.textContent, "1,239"); assert.equal(failed.buttons[0].properties["aria-pressed"], "false");
  assert.equal(failed.buttons[0].disabled, false); assert.equal(failed.message.textContent, "Please try again."); assert.equal(failed.timers.size, 0);
});
test("pending likes preserve keyboard focusability and clear busy state after success", async () => {
  const b = heartBrowser();
  vm.runInNewContext(await readFile(path("public/song-engagement.js"), "utf8"), b.browser);
  b.click();
  assert.equal(b.buttons[0].disabled, false, "a focused native button must not be disabled");
  assert.equal(b.buttons[0].properties["aria-busy"], "true");
  b.click(b.buttons[1]);
  assert.equal(b.requests.length, 1, "the per-song guard protects both copies");
  await new Promise(setImmediate);
  assert.equal(b.buttons[0].properties["aria-busy"], undefined);
});
test("HTTP and network failures keep verified counts and clear their error on a successful retry", async () => {
  for (const networkFail of [false, true]) {
    const b = heartBrowser({ fail: !networkFail, networkFail });
    vm.runInNewContext(await readFile(path("public/song-engagement.js"), "utf8"), b.browser);
    b.click(); await new Promise(setImmediate);
    assert.equal(b.message.textContent, networkFail
      ? "Song counts could not be updated. Check your connection and try again." : "Please try again.");
    assert.equal(b.buttons[0].count.textContent, "1,239");
    assert.equal(b.buttons[0].properties["aria-pressed"], "false");
    assert.equal(b.buttons[0].properties["aria-busy"], undefined);
    assert.equal(b.buttons[0].disabled, false);
    b.transport.fail = false; b.transport.networkFail = false;
    b.click(); await new Promise(setImmediate);
    assert.equal(b.message.textContent, "");
    assert.equal(b.buttons[0].count.textContent, "1,240");
    assert.equal(b.buttons[0].properties["aria-pressed"], "true");
  }
});
test("dedication preserves the requested text inside the book rather than in outside scrolls", () => {
  const spread = dedicationSpread(), html = songsBody({ songs: [song], genres });
  for (const text of ["THE FREQUENCY OF LOVE", "By SAMADHI LOVE", "Songs that accompany your spiritual journey. Enjoy.",
    "The Frequency of Love is a multicultural musical journey through emotional release, compassion, forgiveness, divine remembrance, inner balance, self-love and the celebration of existence.",
    "Through sacred instruments, soulful voices, organic rhythms and uplifting melodies, this collection invites you to reconnect with the beauty of your inner being.",
    "This music is an invitation to be gentle with yourself, embrace your humanity and recognize the sacred connection between all living beings.",
    "Let the music comfort your heart.", "Let the words nourish your soul.", "Let the rhythm awaken your joy.", "Let love become your frequency.",
    "I AM LOVE.", "I AM LIGHT.", "I AM THAT I AM.", "THIS IS THE FREQUENCY."]) assert.ok(spread.includes(text), text);
  assert.match(spread, /class="bk-ded-sign">Samadhi Love<\/p>/);
  assert.doesNotMatch(html, /bk-dedication-lane|bk-dedication-compact|Read the dedication/);
  assert.ok(html.indexOf('class="songbook"') < html.indexOf('data-book-spread="dedication"'));
  assert.ok(spread.indexOf("emotional release") < spread.indexOf("Let the music comfort"));
  assert.match(spread, /aria-labelledby="bk-dedication-title"/);
});
test("dedication CSS stays scoped and provides accessible spread navigation instead of outside scrolls", async () => {
  const css = await readFile(path("public/song-dedication.css"), "utf8");
  assert.doesNotMatch(css, /bk-dedication-lane|bk-dedication-compact|position: sticky/);
  assert.match(css, /min-height: 44px/);
  assert.match(css, /display: none !important/);
  assert.match(css, /Great Vibes/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(css, /\.songbook(?:\s|[.:#])[^{}]*\{/);
});
