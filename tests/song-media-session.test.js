import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const songsScript = readFileSync(new URL("../public/songs.js", import.meta.url), "utf8");
const defaultRasterCoverPath = new URL("../public/images/song-default.png", import.meta.url);

// Isolated fixture catalogue: never reads or mutates owner songs, database, or secrets.
const FIXTURE_SONGS = [
  {
    id: "fx-default-cover",
    title: "Morning Stillness",
    genre: "chants",
    genreName: "Chants",
    cover: "/images/song-default.svg",
    audio: "/audio/morning-stillness.mp3",
    note: "Fixture song using the default SVG cover.",
    lyrics: "Om shanti",
  },
  {
    id: "fx-jpeg-cover",
    title: "Golden Dawn",
    genre: "healing",
    genreName: "Healing",
    cover: "/media/covers/golden-dawn.jpg",
    audio: "/audio/golden-dawn.mp3",
  },
  {
    id: "fx-webp-cover",
    title: "Lotus Breath",
    genre: "chants",
    genreName: "",
    cover: "/media/covers/lotus-breath.webp",
    audio: "/audio/lotus-breath.mp3",
  },
  {
    id: "fx-png-cover",
    title: "Silver Moon",
    genre: "healing",
    genreName: "Evening",
    cover: "/media/covers/silver-moon.png",
    audio: "/audio/silver-moon.mp3",
  },
];

function createNode(attrs = {}) {
  const events = {};
  const classes = new Set();
  const node = {
    hidden: false,
    disabled: false,
    open: false,
    value: "1",
    max: "0",
    src: "",
    textContent: "",
    attributes: [],
    style: { setProperty() {}, visibility: "" },
    classList: {
      add(c) { classes.add(c); },
      remove(c) { classes.delete(c); },
      toggle(c, force) {
        if (force === undefined) {
          if (classes.has(c)) classes.delete(c); else classes.add(c);
        } else if (force) {
          classes.add(c);
        } else {
          classes.delete(c);
        }
      },
      contains(c) { return classes.has(c); },
    },
    addEventListener(name, fn) { (events[name] ||= []).push(fn); },
    removeEventListener(name, fn) {
      if (!events[name]) return;
      events[name] = events[name].filter((f) => f !== fn);
    },
    emit(name, event = {}) { (events[name] || []).slice().forEach((fn) => fn(event)); },
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return k in attrs ? attrs[k] : null; },
    removeAttribute(k) { delete attrs[k]; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    closest() { return null; },
    cloneNode() { return createNode({ ...attrs }); },
    focus() {},
    scrollIntoView() {},
    getBoundingClientRect() { return { height: 80 }; },
  };
  return node;
}

function bootSongbook({
  songs = FIXTURE_SONGS,
  origin = "https://samadhi-love.test/music",
  mediaSessionMode = "full",
  rejectActions = [],
  playBehavior = "resolve",
} = {}) {
  const audio = createNode();
  audio.paused = true;
  audio.currentTime = 0;
  audio.duration = 180;
  audio.playbackRate = 1;
  audio.volume = 1;
  audio.loadCount = 0;
  audio.playCount = 0;
  audio.pauseCount = 0;
  audio.load = () => {
    audio.loadCount++;
    audio.currentTime = 0;
  };
  audio.pause = () => {
    audio.pauseCount++;
    audio.paused = true;
    audio.emit("pause");
  };
  audio.play = () => {
    audio.playCount++;
    if (playBehavior === "throw") {
      throw new Error("Playback blocked synchronously");
    }
    if (playBehavior === "not-allowed") {
      audio.paused = true;
      return Promise.reject(Object.assign(new Error("Gesture required"), { name: "NotAllowedError" }));
    }
    audio.paused = false;
    audio.emit("play");
    audio.emit("playing");
    return Promise.resolve();
  };

  const bar = createNode();
  bar.hidden = true;
  const barEls = new Map();
  bar.querySelector = (sel) => {
    if (!barEls.has(sel)) barEls.set(sel, createNode());
    return barEls.get(sel);
  };

  const book = createNode({ "data-bk-first": songs[0]?.id || "" });
  const bookEls = new Map();
  book.querySelector = (sel) => {
    if (sel === "[data-bk-sound]" || sel === "[data-bk-playlists]" || sel === "[data-scroll-body]" || sel === "[data-scroll-rod-bottom]" || sel === "[data-scroll-rollup]") {
      return null;
    }
    if (!bookEls.has(sel)) bookEls.set(sel, createNode());
    return bookEls.get(sel);
  };

  const document = createNode();
  document.body = createNode();
  document.documentElement = createNode();
  document.getElementById = (id) => {
    if (id === "songs-catalogue") return { textContent: JSON.stringify(songs) };
    if (id === "songs-audio") return audio;
    return null;
  };
  document.querySelector = (sel) => {
    if (sel === "[data-songs-player]") return bar;
    if (sel === "[data-songbook]") return book;
    return null;
  };
  document.querySelectorAll = () => [];

  const actions = {};
  const positionUpdates = [];
  const metadataHistory = [];
  const navigator = {};

  if (mediaSessionMode !== "missing") {
    let currentMetadata = null;
    const session = {
      playbackState: "none",
      get metadata() { return currentMetadata; },
      set metadata(value) {
        currentMetadata = value;
        metadataHistory.push(value);
      },
    };
    if (mediaSessionMode !== "no-action-handler") {
      session.setActionHandler = (action, handler) => {
        if (rejectActions.includes(action)) {
          throw new TypeError(`Unsupported MediaSessionAction: ${action}`);
        }
        actions[action] = handler;
      };
    }
    if (mediaSessionMode !== "no-position-state") {
      session.setPositionState = (state) => {
        if (mediaSessionMode === "position-throws") {
          throw new TypeError("Invalid position state");
        }
        positionUpdates.push({
          duration: state.duration,
          position: state.position,
          playbackRate: state.playbackRate,
        });
      };
    }
    navigator.mediaSession = session;
  }

  const storage = { getItem: () => null, setItem() {}, removeItem() {} };
  const context = {
    document,
    navigator,
    URL,
    location: { href: origin, hash: "" },
    localStorage: storage,
    sessionStorage: storage,
    matchMedia: () => ({ matches: true }),
    addEventListener() {},
    setTimeout() {},
  };

  if (mediaSessionMode === "metadata-throws") {
    context.MediaMetadata = class {
      constructor() { throw new Error("MediaMetadata construction failed"); }
    };
  } else if (mediaSessionMode !== "no-metadata-ctor") {
    context.MediaMetadata = class MediaMetadata {
      constructor(init) {
        this.title = init.title;
        this.artist = init.artist;
        this.album = init.album;
        this.artwork = Array.isArray(init.artwork)
          ? Array.from(init.artwork, (item) => ({ src: item.src, type: item.type }))
          : [];
      }
    };
  }

  context.window = context;
  vm.runInNewContext(songsScript, context);

  return {
    audio,
    bar,
    book,
    barEls,
    bookEls,
    actions,
    positionUpdates,
    metadataHistory,
    session: navigator.mediaSession,
    clickBookSong(id) {
      book.emit("click", {
        target: {
          closest: (sel) => (sel === "[data-bk-show]" ? { getAttribute: () => id } : null),
        },
      });
    },
    clickBookNext() { bookEls.get("[data-bk-next]").emit("click"); },
    clickBookPrev() { bookEls.get("[data-bk-prev]").emit("click"); },
    clickBookToggle() { bookEls.get("[data-bk-toggle]").emit("click"); },
    clickBarToggle() { barEls.get("[data-sp-toggle]").emit("click"); },
  };
}

describe("Media Session browser API wiring (isolated fixtures; does not test physical lock-screen behaviour — see docs/phone-lock-screen-verification.md)", () => {
  test("uses raster PNG default artwork for Media Session while keeping SVG cover in page DOM", () => {
    const pngBytes = readFileSync(defaultRasterCoverPath);
    assert.deepEqual(
      [...pngBytes.subarray(0, 8)],
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
      "public/images/song-default.png must be a real raster PNG file"
    );

    const app = bootSongbook();
    app.clickBookSong("fx-default-cover");

    assert.equal(app.barEls.get("[data-sp-cover]").src, "/images/song-default.svg");
    assert.equal(app.bookEls.get("[data-bk-cover]").src, "/images/song-default.svg");
    assert.equal(app.session.metadata.title, "Morning Stillness");
    assert.equal(app.session.metadata.artist, "SAMADHI LOVE");
    assert.equal(app.session.metadata.album, "Chants");
    assert.deepEqual(app.session.metadata.artwork, [
      { src: "https://samadhi-love.test/images/song-default.png", type: "image/png" },
    ]);
    assert.equal(app.session.playbackState, "playing");
  });

  test("updates Media Session title, album, artwork MIME type, and playback state when switching songs", () => {
    const app = bootSongbook();

    app.clickBookSong("fx-default-cover");
    assert.equal(app.session.metadata.title, "Morning Stillness");
    assert.equal(app.session.metadata.artwork[0].type, "image/png");
    assert.equal(app.session.playbackState, "playing");

    // Switch via book next button -> JPEG cover
    app.clickBookNext();
    assert.equal(app.audio.src, "/audio/golden-dawn.mp3");
    assert.equal(app.bookEls.get("[data-bk-title]").textContent, "Golden Dawn");
    assert.equal(app.session.metadata.title, "Golden Dawn");
    assert.equal(app.session.metadata.album, "Healing");
    assert.deepEqual(app.session.metadata.artwork, [
      { src: "https://samadhi-love.test/media/covers/golden-dawn.jpg", type: "image/jpeg" },
    ]);
    assert.equal(app.session.playbackState, "playing");

    // Switch via Media Session nexttrack -> WebP cover and default album fallback
    app.actions.nexttrack();
    assert.equal(app.audio.src, "/audio/lotus-breath.mp3");
    assert.equal(app.session.metadata.title, "Lotus Breath");
    assert.equal(app.session.metadata.album, "Songs");
    assert.deepEqual(app.session.metadata.artwork, [
      { src: "https://samadhi-love.test/media/covers/lotus-breath.webp", type: "image/webp" },
    ]);
    assert.equal(app.session.playbackState, "playing");

    // Switch via audio ended auto-advance -> PNG cover
    app.audio.emit("ended");
    assert.equal(app.audio.src, "/audio/silver-moon.mp3");
    assert.equal(app.session.metadata.title, "Silver Moon");
    assert.equal(app.session.metadata.album, "Evening");
    assert.deepEqual(app.session.metadata.artwork, [
      { src: "https://samadhi-love.test/media/covers/silver-moon.png", type: "image/png" },
    ]);
    assert.equal(app.session.playbackState, "playing");

    // Pause and resume via UI toggle and Media Session handlers
    app.clickBookToggle();
    assert.equal(app.audio.paused, true);
    assert.equal(app.session.playbackState, "paused");

    app.actions.play();
    assert.equal(app.audio.paused, false);
    assert.equal(app.session.playbackState, "playing");

    app.actions.pause();
    assert.equal(app.audio.paused, true);
    assert.equal(app.session.playbackState, "paused");

    // Switch backwards via Media Session previoustrack -> resumes playing new song
    app.actions.previoustrack();
    assert.equal(app.audio.src, "/audio/lotus-breath.mp3");
    assert.equal(app.session.metadata.title, "Lotus Breath");
    assert.equal(app.session.playbackState, "playing");
    assert.equal(app.metadataHistory.length, 5);
  });

  test("registers seek handlers and reports bounded position state on timeupdate", () => {
    const app = bootSongbook();
    assert.deepEqual(
      Object.keys(app.actions).sort(),
      ["nexttrack", "pause", "play", "previoustrack", "seekbackward", "seekforward", "seekto"]
    );

    app.clickBookSong("fx-jpeg-cover");
    app.audio.duration = 120;
    app.audio.playbackRate = 1.25;
    app.audio.emit("loadedmetadata");

    app.actions.seekto({ seekTime: 45 });
    assert.equal(app.audio.currentTime, 45);
    app.actions.seekto({ seekTime: Number.NaN });
    assert.equal(app.audio.currentTime, 45, "non-finite seekTime is ignored");

    app.actions.seekforward({});
    assert.equal(app.audio.currentTime, 55, "default seekforward offset is 10s");
    app.actions.seekforward({ seekOffset: 500 });
    assert.equal(app.audio.currentTime, 120, "seekforward clamps to duration");

    app.actions.seekbackward({});
    assert.equal(app.audio.currentTime, 110, "default seekbackward offset is 10s");
    app.actions.seekbackward({ seekOffset: 500 });
    assert.equal(app.audio.currentTime, 0, "seekbackward clamps to 0");

    // Position state updates on timeupdate and clamps position <= duration
    app.audio.currentTime = 135;
    app.audio.emit("timeupdate");
    assert.deepEqual(app.positionUpdates.at(-1), {
      duration: 120,
      position: 120,
      playbackRate: 1.25,
    });

    // Non-finite or zero duration does not emit invalid position state
    const countBefore = app.positionUpdates.length;
    app.audio.duration = Number.NaN;
    app.audio.emit("timeupdate");
    app.actions.seekforward({ seekOffset: 10 });
    assert.equal(app.positionUpdates.length, countBefore);
    assert.equal(app.audio.currentTime, 135, "seekforward is a no-op when duration is non-finite");
  });

  test("playbackState stays paused when play is rejected or audio errors", async () => {
    const rejected = bootSongbook({ playBehavior: "not-allowed" });
    rejected.clickBookSong("fx-default-cover");
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(rejected.audio.paused, true);
    assert.equal(rejected.session.playbackState, "paused");
    assert.equal(rejected.session.metadata.title, "Morning Stillness");

    const thrown = bootSongbook({ playBehavior: "throw" });
    thrown.clickBookSong("fx-jpeg-cover");
    assert.equal(thrown.audio.paused, true);
    assert.equal(thrown.session.playbackState, "paused");
  });

  test("unsupported or partially failing Media Session APIs do not break the Songs book", () => {
    const modes = [
      { label: "no navigator.mediaSession", opts: { mediaSessionMode: "missing" } },
      { label: "no MediaMetadata constructor", opts: { mediaSessionMode: "no-metadata-ctor" } },
      { label: "MediaMetadata constructor throws", opts: { mediaSessionMode: "metadata-throws" } },
      { label: "missing setActionHandler", opts: { mediaSessionMode: "no-action-handler" } },
      { label: "missing setPositionState", opts: { mediaSessionMode: "no-position-state" } },
      { label: "setPositionState throws", opts: { mediaSessionMode: "position-throws" } },
      {
        label: "setActionHandler rejects seek actions",
        opts: { mediaSessionMode: "full", rejectActions: ["seekto", "seekbackward", "seekforward"] },
      },
    ];

    for (const { label, opts } of modes) {
      const app = bootSongbook(opts);

      // Book plays first song and updates book DOM cleanly
      app.clickBookSong("fx-default-cover");
      assert.equal(app.audio.paused, false, label);
      assert.equal(app.audio.src, "/audio/morning-stillness.mp3", label);
      assert.equal(app.bookEls.get("[data-bk-title]").textContent, "Morning Stillness", label);
      assert.equal(app.bookEls.get("[data-bk-cover]").src, "/images/song-default.svg", label);

      // Switching songs via book controls still works
      app.clickBookNext();
      assert.equal(app.audio.src, "/audio/golden-dawn.mp3", label);
      assert.equal(app.bookEls.get("[data-bk-title]").textContent, "Golden Dawn", label);

      // timeupdate still updates book clock even if setPositionState is absent or throws
      app.audio.duration = 120;
      app.audio.currentTime = 42;
      app.audio.emit("loadedmetadata");
      app.audio.emit("timeupdate");
      assert.equal(app.bookEls.get("[data-bk-now]").textContent, "0:42", label);

      // Pausing and resuming via book toggle still works
      app.clickBookToggle();
      assert.equal(app.audio.paused, true, label);
      app.clickBookToggle();
      assert.equal(app.audio.paused, false, label);

      // When only seek actions throw, core transport handlers still register and work
      if (opts.rejectActions?.length) {
        assert.deepEqual(
          Object.keys(app.actions).sort(),
          ["nexttrack", "pause", "play", "previoustrack"],
          label
        );
        app.actions.previoustrack();
        assert.equal(app.audio.src, "/audio/morning-stillness.mp3", label);
      }
    }
  });
});
