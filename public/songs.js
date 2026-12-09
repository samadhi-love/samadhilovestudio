// Sound engine: presets, validated visitor prefs and one lazy, never-rebound Web Audio graph.
(function (G) {
  "use strict";
  var FREQS = [60, 230, 910, 3600, 14000], MIN = -12, MAX = 12, KEY = "songs-sound-v1";
  var PRESETS = { flat: [0, 0, 0, 0, 0], bass: [6, 3, 0, 0, 0], warm: [3, 2, 0, -2, -3], bright: [-1, 0, 1, 3, 5], vocal: [-2, -1, 3, 4, 1], soft: [2, 1, -1, -3, -5] };
  function clamp(v) { v = Math.round(Number(v)); return isFinite(v) ? Math.max(MIN, Math.min(MAX, v)) : 0; }
  function defaults() { return { preset: "flat", gains: PRESETS.flat.slice(), spacious: false }; }
  function matchPreset(g) { for (var k in PRESETS) if (PRESETS[k].every(function (x, i) { return x === g[i]; })) return k; return "custom"; }
  function validate(o) {
    var d = defaults();
    if (!o || typeof o !== "object" || o.v !== 1 || !Array.isArray(o.gains) || o.gains.length !== 5) return d;
    d.gains = o.gains.map(clamp); d.spacious = o.spacious === true; d.preset = matchPreset(d.gains);
    return d;
  }
  function load(store) { try { var raw = store && store.getItem(KEY); return raw ? validate(JSON.parse(raw)) : defaults(); } catch (e) { return defaults(); } }
  function save(store, p) { try { store.setItem(KEY, JSON.stringify({ v: 1, gains: p.gains.map(clamp), spacious: !!p.spacious })); return true; } catch (e) { return false; } }
  function isFlat(p) { return !p.spacious && p.gains.every(function (g) { return g === 0; }); }
  function db(x) { return Math.pow(10, x / 20); }
  // Allow headroom for overlapping bands; Flat remains unity gain.
  function preamp(g) { var m = Math.max(0, Math.max.apply(null, g)); return db(m ? -m - 3 : 0); }

  function Engine(audio, AC) {
    this.audio = audio; this.AC = AC; this.ctx = null; this.failed = !AC; this.bypassed = false; this.prefs = defaults();
  }
  Engine.prototype.supported = function () { return !this.failed && !this.bypassed; };
  Engine.prototype.getAnalyser = function () {
    if (!this.ctx || this.bypassed || !this.n || !this.ctx.createAnalyser) return null;
    if (!this.n.analyser) {
      try {
        this.n.analyser = this.ctx.createAnalyser();
        this.n.analyser.fftSize = 256; this.n.analyser.smoothingTimeConstant = 0.8;
        // An unconnected analysis branch reuses the ONE media source; no second output.
        this.n.src.connect(this.n.analyser);
      } catch (e) { return null; }
    }
    return this.n.analyser;
  };
  // Build the graph. Only from a user gesture. Returns true when the graph is live.
  Engine.prototype.init = function () {
    if (this.ctx) return true;
    if (this.failed || this.audio.__slSoundBound) return false;
    var ctx, n = {};
    try {
      ctx = new this.AC();
      n.pre = ctx.createGain();
      n.bands = FREQS.map(function (f, i) {
        var b = ctx.createBiquadFilter(); b.type = i === 0 ? "lowshelf" : i === 4 ? "highshelf" : "peaking"; b.frequency.value = f; b.Q.value = 1.0; b.gain.value = 0; return b;
      });
      n.dry = ctx.createGain(); n.wet = ctx.createGain(); n.wet.gain.value = 0;
      n.verb = ctx.createConvolver(); n.verb.buffer = impulse(ctx);
      n.proc = ctx.createGain(); n.bypass = ctx.createGain(); n.bypass.gain.value = 0;
      n.pre.connect(n.bands[0]); for (var i = 0; i < 4; i++) n.bands[i].connect(n.bands[i + 1]);
      n.bands[4].connect(n.dry); n.bands[4].connect(n.verb); n.verb.connect(n.wet);
      n.dry.connect(n.proc); n.wet.connect(n.proc);
      if (ctx.createDynamicsCompressor) {
        n.limiter = ctx.createDynamicsCompressor();
        n.limiter.threshold.value = -1; n.limiter.knee.value = 3; n.limiter.ratio.value = 20;
        n.limiter.attack.value = 0.003; n.limiter.release.value = 0.15;
        n.proc.connect(n.limiter); n.limiter.connect(ctx.destination);
      } else n.proc.connect(ctx.destination);
      n.bypass.connect(ctx.destination);
    } catch (e) { this.failed = true; try { ctx && ctx.close && ctx.close(); } catch (x) {} return false; }
    try { n.src = ctx.createMediaElementSource(this.audio); }
    catch (e) { this.failed = true; try { ctx.close && ctx.close(); } catch (x) {} return false; }
    // Bound for good: from here on never close the context; failures fall back to the bypass path.
    this.audio.__slSoundBound = true; this.ctx = ctx; this.n = n;
    try { n.src.connect(n.pre); n.src.connect(n.bypass); this.apply(); }
    catch (e) { this.toBypass(); }
    return true;
  };
  Engine.prototype.toBypass = function () {
    this.bypassed = true;
    try { this.n.proc.gain.value = 0; this.n.bypass.gain.value = 1; } catch (e) {}
    try { this.n.src.disconnect(); this.n.src.connect(this.ctx.destination); } catch (e) {}
  };
  Engine.prototype.apply = function () {
    if (!this.ctx || this.bypassed) return;
    var p = this.prefs, n = this.n, t = this.ctx.currentTime, set = function (prm, v) {
      if (prm.setTargetAtTime) { prm.cancelScheduledValues && prm.cancelScheduledValues(t); prm.setTargetAtTime(v, t, 0.06); } else prm.value = v;
    };
    try {
      set(n.pre.gain, preamp(p.gains));
      n.bands.forEach(function (b, i) { set(b.gain, p.gains[i]); });
      set(n.dry.gain, p.spacious ? 0.86 : 1); set(n.wet.gain, p.spacious ? 0.2 : 0);
    } catch (e) { this.toBypass(); }
  };
  Engine.prototype.set = function (prefs) { this.prefs = validate({ v: 1, gains: prefs.gains, spacious: prefs.spacious }); if (prefs.preset && PRESETS[prefs.preset]) this.prefs.preset = prefs.preset; this.apply(); };
  Engine.prototype.resume = function (onFailure) {
    var c = this.ctx, self = this, attempt = (this.resumeAttempt || 0) + 1;
    this.resumeAttempt = attempt;
    if (!c || c.state === "running") return;
    var failed = function () {
      if (self.resumeAttempt === attempt && c.state !== "running" && onFailure) onFailure();
    };
    try {
      if (!c.resume) return failed();
      var r = c.resume();
      if (r && r.then) return r.then(function () { if (c.state !== "running") failed(); }, failed);
    } catch (e) { failed(); }
  };
  // Short, quiet, locally generated room (no downloaded recording). About 1.6 s, decays fast.
  function impulse(ctx) {
    var rate = ctx.sampleRate || 44100, len = Math.floor(rate * 1.6), buf = ctx.createBuffer(2, len, rate);
    for (var c = 0; c < 2; c++) { var d = buf.getChannelData(c), seed = c ? 7919 : 104729;
      for (var i = 0; i < len; i++) { seed = (seed * 16807) % 2147483647; d[i] = ((seed / 2147483647) * 2 - 1) * Math.pow(1 - i / len, 3.2) * 0.5; } }
    return buf;
  }
  G.SamadhiSound = { FREQS: FREQS, MIN: MIN, MAX: MAX, KEY: KEY, PRESETS: PRESETS, clamp: clamp, validate: validate, load: load, save: save, isFlat: isFlat, matchPreset: matchPreset, preamp: preamp, Engine: Engine };
})(typeof window !== "undefined" ? window : globalThis);

// One shared song player for the whole page: real HTMLAudioElement, filtered queue, MediaSession.
(function () {
  "use strict";
  var data = document.getElementById("songs-catalogue");
  var audio = document.getElementById("songs-audio");
  var bar = document.querySelector("[data-songs-player]");
  if (!data || !audio || !bar) return;
  // Samadhi (Dec 8): "read and listen". Inside the reading frame there is no second player:
  // this page's play buttons drive the one player (and its ribbon) in the main window, so the song never stops.
  var host = null;
  try { if (window.parent && window.parent !== window && window.frameElement && window.frameElement.hasAttribute("data-listen-frame")) host = window.parent.SamadhiPlayer || null; } catch (e) { host = null; }
  if (host) {
    bar.hidden = true;
    try { document.documentElement.classList.add("sl-in-frame"); } catch (e) {}
    document.addEventListener("click", function (ev) {
      var b = ev.target.closest && ev.target.closest("[data-song-play]");
      if (!b) return;
      ev.preventDefault();
      host.playId(b.getAttribute("data-song-play"));
    });
    return;
  }
  var catalogue = [];
  try { catalogue = JSON.parse(data.textContent || "[]"); } catch (e) { catalogue = []; }
  if (!Array.isArray(catalogue)) return;
  var byId = {}; catalogue.forEach(function (s) { byId[s.id] = s; });
  var queueStorage; try { queueStorage = window.localStorage; } catch (e) {}
  var visitorQueue = window.SamadhiSongQueue ? window.SamadhiSongQueue.create(catalogue, queueStorage) : null;
  if (visitorQueue) window.SamadhiSongQueue.mount(visitorQueue, document, say);

  var q = function (sel) { return bar.querySelector(sel); };
  var ui = { cover: q("[data-sp-cover]"), title: q("[data-sp-title]"), sub: q("[data-sp-sub]"), toggle: q("[data-sp-toggle]"),
    prev: q("[data-sp-prev]"), next: q("[data-sp-next]"), shuffle: q("[data-sp-shuffle]"), seek: q("[data-sp-seek]"),
    now: q("[data-sp-now]"), dur: q("[data-sp-dur]"), vol: q("[data-sp-vol]"), msg: q("[data-sp-msg]"),
    like: q("[data-sp-like]"), open: q("[data-sp-open]"), tuck: q("[data-sp-tuck]") };
  var openPlayerScroll = null, resumeNote = "";

  var filter = "all", current = null, shuffle = false, seeking = false, played = [], lastDir = 0;
  if (window.SongEngagement) window.SongEngagement.attach(audio, function () { return current; });
  var book = document.querySelector("[data-songbook]"), bk = null, shown = null, coverController = null, dedicationController = null;
  audio.addEventListener("play", function () { if (dedicationController && current) dedicationController.songStarted(current.id); });
  var SS = window.SamadhiSound, sound = null, soundResumeFailed = false;
  var store = queueStorage, prefs = SS ? SS.load(store) : null;
  try { var AC = window.AudioContext || window.webkitAudioContext; if (SS && AC) sound = new SS.Engine(audio, AC); } catch (e) { sound = null; }

  function fmt(t) { if (!isFinite(t) || t < 0) return "--:--"; t = Math.floor(t); var m = Math.floor(t / 60), s = t % 60; return m + ":" + (s < 10 ? "0" : "") + s; }
  function queue() { return catalogue.filter(function (s) { return filter === "all" || s.genre === filter; }); }
  function say(t) { ui.msg.textContent = t || ""; if (bk) bk.msg.textContent = t || ""; }
  function reserveSpace() {
    if (!bar.hidden) document.documentElement.style.setProperty("--songs-player-height", Math.ceil(bar.getBoundingClientRect().height) + "px");
  }
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(reserveSpace).observe(bar);
  window.addEventListener("resize", reserveSpace);

  function syncButtons() {
    var playing = current && !audio.paused;
    document.querySelectorAll("[data-song-play]").forEach(function (b) {
      var on = current && b.getAttribute("data-song-play") === current.id && playing;
      b.setAttribute("aria-pressed", on ? "true" : "false");
      var s = byId[b.getAttribute("data-song-play")];
      if (s) b.setAttribute("aria-label", (on ? "Pause " : "Play ") + s.title);
    });
    document.querySelectorAll("[data-song-card]").forEach(function (c) {
      c.classList.toggle("is-current", !!current && c.getAttribute("data-song-card") === current.id);
    });
    ui.toggle.classList.toggle("is-playing", !!playing);
    ui.toggle.setAttribute("aria-label", playing ? "Pause" : "Play");
    if (bk) { bk.toggle.classList.toggle("is-playing", !!playing); bk.toggle.setAttribute("aria-label", playing ? "Pause" : "Play"); bk.shuffle.setAttribute("aria-pressed", shuffle ? "true" : "false"); }
    if (coverController) coverController.sync(!!playing && !!shown && current.id === shown.id);
    if ("mediaSession" in navigator) navigator.mediaSession.playbackState = playing ? "playing" : "paused";
  }

  function setMeta(s) {
    ui.cover.src = s.cover; ui.title.textContent = s.title; ui.sub.textContent = s.genreName || "SAMADHI LOVE";
    if ("mediaSession" in navigator && typeof MediaMetadata !== "undefined") {
      try {
        // A raster version of the same cover also works on phone lock screens that reject SVG artwork.
        var artwork = s.cover === "/images/song-default.svg" ? "/images/song-default.png" : s.cover;
        var abs = new URL(artwork, location.href).href;
        navigator.mediaSession.metadata = new MediaMetadata({ title: s.title, artist: "SAMADHI LOVE", album: s.genreName || "Songs",
          artwork: [{ src: abs, type: /\.png$/.test(artwork) ? "image/png" : /\.webp$/.test(artwork) ? "image/webp" : "image/jpeg" }] });
      } catch (e) {}
    }
  }

  function resumeSound() {
    if (sound) sound.resume(function () {
      soundResumeFailed = true;
      audio.pause();
      say("Sound could not resume. Press play again to retry, or reload this page.");
      syncButtons();
    });
  }
  function tryPlay() {
    var p;
    // Apply saved sound inside the play gesture, before the existing audio starts.
    // Flat homepage playback stays native; the book may also need its cover analyser.
    if (sound && !sound.ctx && (!SS.isFlat(prefs) || (bk && coverController)) && sound.init()) sound.set(prefs);
    soundResumeFailed = false;
    resumeSound();
    if (soundResumeFailed) return;
    try { p = audio.play(); } catch (e) { say("This song could not start. Please press play again."); syncButtons(); return; }
    if (p && p.catch) p.catch(function (err) {
      if (err && err.name === "AbortError") return;
      say(err && err.name === "NotAllowedError" ? (resumeNote || "Press play to start the song.") : "This song could not be played right now.");
      syncButtons();
    });
  }

  function load(s, autoplay) {
    current = s; say("");
    bar.hidden = false; document.body.classList.add("songs-has-player");
    reserveSpace();
    setMeta(s);
    if (ui.like && ui.like.setAttribute) {
      ui.like.setAttribute("data-song-like", s.id); ui.like.disabled = false;
      if (window.SongEngagement && window.SongEngagement.paint) window.SongEngagement.paint();
    }
    audio.src = s.audio; audio.load();
    ui.seek.value = 0; ui.seek.max = 0; ui.seek.disabled = true; ui.now.textContent = "0:00"; ui.dur.textContent = "--:--";
    if (bk) { bk.seek.value = 0; bk.seek.max = 0; bk.seek.disabled = true; bk.now.textContent = "0:00"; bk.dur.textContent = "--:--"; showSong(s, lastDir); }
    lastDir = 0;
    if (played[played.length - 1] !== s.id) played.push(s.id);
    if (autoplay) tryPlay();
    syncButtons();
  }

  function step(dir, auto) {
    lastDir = dir;
    var queued = visitorQueue && window.SamadhiSongQueue.forward(visitorQueue, dir);
    if (queued) return load(queued, true);
    var list = queue();
    if (!list.length) { if (auto) { say("End of the list."); } return; }
    if (shuffle && dir > 0) {
      var rest = list.filter(function (s) { return !current || s.id !== current.id; });
      if (!rest.length) rest = list;
      return load(rest[Math.floor(Math.random() * rest.length)], true);
    }
    var i = current ? list.findIndex(function (s) { return s.id === current.id; }) : -1;
    if (i === -1) return load(list[dir > 0 ? 0 : list.length - 1], true);
    var n = i + dir;
    if (n >= list.length) { if (auto) { say("That was the last song in this list."); syncButtons(); return; } n = 0; }
    if (n < 0) n = list.length - 1;
    load(list[n], true);
  }

  function toggle() {
    if (!current) { var l = queue(); if (l.length) load(l[0], true); return; }
    if (audio.paused) tryPlay(); else audio.pause();
  }

  // Play buttons on cards and home rows (event delegation).
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest("[data-song-play]");
    if (!b) return;
    var s = byId[b.getAttribute("data-song-play")];
    if (!s) { return; }
    if (current && current.id === s.id) toggle(); else load(s, true);
  });

  ui.toggle.addEventListener("click", toggle);
  function prevAction() { if (current && audio.currentTime > 4) { audio.currentTime = 0; return; } step(-1); }
  ui.prev.addEventListener("click", function () { if (current && audio.currentTime > 4) { audio.currentTime = 0; return; } step(-1); });
  ui.next.addEventListener("click", function () { step(1); });
  ui.shuffle.addEventListener("click", function () { shuffle = !shuffle; ui.shuffle.setAttribute("aria-pressed", shuffle ? "true" : "false"); syncButtons(); });
  ui.seek.addEventListener("input", function () { seeking = true; ui.now.textContent = fmt(+ui.seek.value); ui.seek.setAttribute("aria-valuetext", fmt(+ui.seek.value)); });
  ui.seek.addEventListener("change", function () { seeking = false; if (isFinite(audio.duration)) audio.currentTime = +ui.seek.value; });
  try { var v = localStorage.getItem("songs-volume"); if (v !== null) { audio.volume = +v; ui.vol.value = v; } } catch (e) {}
  ui.vol.addEventListener("input", function () { audio.volume = +ui.vol.value; try { localStorage.setItem("songs-volume", ui.vol.value); } catch (e) {} });

  function meta() {
    var d = audio.duration;
    if (isFinite(d) && d > 0) { ui.seek.max = Math.floor(d); ui.seek.disabled = false; ui.dur.textContent = fmt(d); }
    else { ui.seek.disabled = true; ui.dur.textContent = "--:--"; }
    if (bk) { bk.seek.max = ui.seek.max; bk.seek.disabled = ui.seek.disabled; bk.dur.textContent = ui.dur.textContent; }
  }
  audio.addEventListener("loadedmetadata", meta);
  audio.addEventListener("durationchange", meta);
  audio.addEventListener("timeupdate", function () {
    if (seeking) return;
    ui.now.textContent = fmt(audio.currentTime);
    if (!ui.seek.disabled) { ui.seek.value = Math.floor(audio.currentTime); ui.seek.setAttribute("aria-valuetext", fmt(audio.currentTime) + " of " + fmt(audio.duration)); }
    if (bk) { bk.now.textContent = ui.now.textContent; if (!bk.seek.disabled) { bk.seek.value = ui.seek.value; bk.seek.setAttribute("aria-valuetext", ui.seek.getAttribute("aria-valuetext")); } }
    if ("mediaSession" in navigator && navigator.mediaSession.setPositionState && isFinite(audio.duration) && audio.duration > 0) {
      try { navigator.mediaSession.setPositionState({ duration: audio.duration, position: Math.min(audio.currentTime, audio.duration), playbackRate: audio.playbackRate || 1 }); } catch (e) {}
    }
  });
  audio.addEventListener("play", syncButtons);
  audio.addEventListener("play", resumeSound);
  audio.addEventListener("playing", function () { if (soundResumeFailed) { audio.pause(); return; } say(""); syncButtons(); });
  audio.addEventListener("pause", syncButtons);
  audio.addEventListener("waiting", function () { say("Loading…"); });
  audio.addEventListener("ended", function () { step(1, true); });
  audio.addEventListener("error", function () { if (current) { say("This song could not be loaded."); syncButtons(); } });

  if ("mediaSession" in navigator) {
    var h = function (a, f) { try { navigator.mediaSession.setActionHandler(a, f); } catch (e) {} };
    h("play", function () { tryPlay(); }); h("pause", function () { audio.pause(); });
    h("previoustrack", function () { step(-1); }); h("nexttrack", function () { step(1); });
    h("seekto", function (d) { if (d && isFinite(d.seekTime)) audio.currentTime = d.seekTime; });
    h("seekbackward", function (d) { audio.currentTime = Math.max(0, audio.currentTime - ((d && d.seekOffset) || 10)); });
    h("seekforward", function (d) { if (isFinite(audio.duration)) audio.currentTime = Math.min(audio.duration, audio.currentTime + ((d && d.seekOffset) || 10)); });
  }

  // Genre filters: update buttons, cards and the playing queue. The current song may finish even if hidden.
  var filters = document.querySelectorAll("[data-song-filter]");
  var empty = document.querySelector("[data-songs-empty]");
  var status = document.querySelector("[data-songs-status]");
  function applyFilter(f) {
    filter = f;
    filters.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-song-filter") === f ? "true" : "false"); });
    var shown = 0;
    document.querySelectorAll("[data-songs-list] [data-song-card]").forEach(function (c) {
      var on = f === "all" || c.getAttribute("data-song-genre") === f; c.hidden = !on; if (on) shown++;
    });
    if (empty) empty.hidden = shown > 0;
    if (status) status.textContent = shown + " song" + (shown === 1 ? "" : "s") + " shown";
  }
  filters.forEach(function (b) { b.addEventListener("click", function () { applyFilter(b.getAttribute("data-song-filter")); }); });
  if (filters.length) applyFilter("all");
  // ---------- The Book (only on /music). Its controls drive the same single audio element. ----------
  // Samadhi (Dec 8): a real page turn. The page you are leaving is copied onto a loose sheet that turns over the spine.
  var calmBook = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function sheetOf(leaf) {
    var c = leaf.cloneNode(true);
    [c].concat([].slice.call(c.querySelectorAll("*"))).forEach(function (el) {
      el.removeAttribute("id");
      [].slice.call(el.attributes).forEach(function (a) { if (/^data-/.test(a.name)) el.removeAttribute(a.name); });
    });
    c.removeAttribute("class"); c.className = "bk-leaf";
    return c;
  }
  function turnPage(oldSheet, dir) {
    var page = bk.leaf.closest(".bk-page") || bk.leaf.parentNode;
    page.querySelectorAll(".bk-turner").forEach(function (t) { t.remove(); });
    var t = document.createElement("div");
    t.className = "bk-turner " + (dir > 0 ? "bk-turner-next" : "bk-turner-prev");
    t.setAttribute("aria-hidden", "true"); t.inert = true;
    var face = document.createElement("div"); face.className = "bk-turner-face";
    face.appendChild(dir > 0 ? oldSheet : sheetOf(bk.leaf));
    var back = document.createElement("div"); back.className = "bk-turner-back";
    t.appendChild(face); t.appendChild(back);
    page.appendChild(t);
    if (dir < 0) { bk.leaf.style.visibility = "hidden"; }
    setTimeout(function () { t.remove(); bk.leaf.style.visibility = ""; }, 1250);
  }
  function showSong(s, dir) {
    if (!bk || !s) return;
    var changed = !shown || shown.id !== s.id;
    var oldSheet = changed && dir && !calmBook ? sheetOf(bk.leaf) : null;
    shown = s;
    if (window.SongEngagement) window.SongEngagement.showSong(s);
    bk.cover.src = s.cover;
    if (coverController) { coverController.setSong(s); coverController.sync(!!current && current.id === s.id && !audio.paused); }
    var community = s.source === "community";
    bk.genre.textContent = community ? "Songs from the Community" + (s.genreName ? " \u00b7 " + s.genreName : "") : (s.genreName || "");
    bk.title.textContent = s.title;
    bk.guest.hidden = !(community && s.guestName); bk.guest.textContent = community && s.guestName ? "Shared by " + s.guestName : "";
    bk.note.hidden = !s.note; bk.note.textContent = s.note || "";
    bk.lyricsWrap.hidden = !s.lyrics; bk.lyrics.textContent = s.lyrics || ""; bk.lyricsWrap.open = false;
    if (changed && dir && oldSheet) {
      // Samadhi (Dec 8): the book became scrolls; a scroll does not turn pages, the song simply fades in.
      bk.leaf.classList.remove("scroll-fade"); void bk.leaf.offsetWidth; bk.leaf.classList.add("scroll-fade");
    }
  }
  if (book) {
    var bq = function (sel) { return book.querySelector(sel); };
    bk = { cover: bq("[data-bk-cover]"), genre: bq("[data-bk-genre]"), title: bq("[data-bk-title]"), guest: bq("[data-bk-guest]"), note: bq("[data-bk-note]"),
      lyrics: bq("[data-bk-lyrics]"), lyricsWrap: bq("[data-bk-lyrics-wrap]"), leaf: bq("[data-bk-leaf]"), toggle: bq("[data-bk-toggle]"), prev: bq("[data-bk-prev]"),
      next: bq("[data-bk-next]"), shuffle: bq("[data-bk-shuffle]"), seek: bq("[data-bk-seek]"), now: bq("[data-bk-now]"), dur: bq("[data-bk-dur]"), vol: bq("[data-bk-vol]"), msg: bq("[data-bk-msg]") };
    if (Object.keys(bk).some(function (k) { return !bk[k]; })) { bk = null; }
  }
  if (bk) {
    if (window.SamadhiBookDedication) dedicationController = window.SamadhiBookDedication.mount(book);
    document.body.classList.add("songs-book-page");
    if (window.SamadhiSongCover) coverController = new window.SamadhiSongCover.Controller(bk.cover.closest("figure"), {
      getAnalyser: function () { return sound ? sound.getAnalyser() : null; }
    });
    shown = byId[book.getAttribute("data-bk-first")] || queue()[0] || null;
    bk.leaf.addEventListener("animationend", function () { bk.leaf.classList.remove("bk-turn-next", "bk-turn-prev"); });
    bk.toggle.addEventListener("click", function () { if (shown && (!current || current.id !== shown.id)) load(shown, true); else toggle(); });
    bk.prev.addEventListener("click", prevAction);
    bk.next.addEventListener("click", function () { step(1); });
    bk.shuffle.addEventListener("click", function () { ui.shuffle.click(); });
    bk.seek.addEventListener("input", function () { seeking = true; bk.now.textContent = fmt(+bk.seek.value); bk.seek.setAttribute("aria-valuetext", fmt(+bk.seek.value)); });
    bk.seek.addEventListener("change", function () { seeking = false; if (isFinite(audio.duration)) audio.currentTime = +bk.seek.value; });
    bk.vol.value = ui.vol.value;
    bk.vol.addEventListener("input", function () { ui.vol.value = bk.vol.value; audio.volume = +bk.vol.value; try { localStorage.setItem("songs-volume", bk.vol.value); } catch (e) {} });
    ui.vol.addEventListener("input", function () { bk.vol.value = ui.vol.value; });


    // ---------- Sound panel (visitor-only preferences, this browser only) ----------
    var sp = bq("[data-bk-sound]");
    if (sp && sound) {
      var presetBtns = sp.querySelectorAll("[data-sound-preset]"), bands = sp.querySelectorAll("[data-sound-band]"), space = sp.querySelector("[data-sound-spacious]");
      var paint = function () {
        presetBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-sound-preset") === prefs.preset ? "true" : "false"); });
        bands.forEach(function (r, i) { var g = prefs.gains[i], t = (g > 0 ? "+" : "") + g + " dB"; r.value = g; r.setAttribute("aria-valuetext", t);
          var o = sp.querySelector('[data-sound-out="' + i + '"]'); if (o) o.textContent = t; });
        space.setAttribute("aria-pressed", prefs.spacious ? "true" : "false");
      };
      var commit = function () {
        SS.save(store, prefs);
        // With an empty book, save preferences without binding an unused audio element.
        // Otherwise build only when sound differs from plain playback, inside this gesture.
        if (catalogue.length && (sound.ctx || !SS.isFlat(prefs))) { if (sound.init()) { sound.set(prefs); resumeSound(); } else if (!sound.supported()) sp.hidden = true; }
        if (!sound.supported()) sp.hidden = true;
        paint();
      };
      presetBtns.forEach(function (b) { b.addEventListener("click", function () { var k = b.getAttribute("data-sound-preset"); prefs.preset = k; prefs.gains = SS.PRESETS[k].slice(); commit(); }); });
      bands.forEach(function (r, i) { r.addEventListener("input", function () { prefs.gains[i] = SS.clamp(r.value); prefs.preset = SS.matchPreset(prefs.gains); commit(); }); });
      space.addEventListener("click", function () { prefs.spacious = !prefs.spacious; commit(); });
      paint(); sp.hidden = false;
    }
    // Phone: one page at a time.
    var tabs = book.querySelectorAll("[data-bk-tab]");
    function view(v, focus) {
      book.setAttribute("data-bk-view", v);
      tabs.forEach(function (t) { t.setAttribute("aria-pressed", t.getAttribute("data-bk-tab") === v ? "true" : "false"); });
      if (focus && window.matchMedia("(max-width: 767px)").matches) { var h = v === "now" ? bk.title : bq("[data-bk-list-head]"); if (h) h.focus({ preventScroll: false }); }
    }
    tabs.forEach(function (t) { t.addEventListener("click", function () { view(t.getAttribute("data-bk-tab"), true); }); });
    book.addEventListener("click", function (ev) {
      var b = ev.target.closest && ev.target.closest("[data-bk-show]");
      if (!b) return;
      var s = byId[b.getAttribute("data-bk-show")]; if (!s) return;
      var list = queue(), a = shown ? list.indexOf(shown) : -1, z = list.indexOf(s);
      showSong(s, a === -1 || z === -1 ? 1 : (z >= a ? 1 : -1));
      // Samadhi (Dec 8): touching a song in the library plays it right away.
      if (!current || current.id !== s.id) load(s, true);
      if (window.matchMedia("(max-width: 767px)").matches) view("now", true); else bk.title.focus();
    });

    // Samadhi (Dec 8): saved playlists, kept in this visitor's own browser. A playlist is the song now playing plus Up next.
    var plRoot = bq("[data-bk-playlists]");
    if (plRoot && visitorQueue) (function () {
      var PL_KEY = "samadhi-song-playlists-v1", sel = plRoot.querySelector("[data-pl-select]"), nameIn = plRoot.querySelector("[data-pl-name]");
      var playB = plRoot.querySelector("[data-pl-play]"), delB = plRoot.querySelector("[data-pl-delete]");
      function read() {
        try {
          var a = JSON.parse(localStorage.getItem(PL_KEY) || "[]");
          return Array.isArray(a) ? a.filter(function (p) { return p && typeof p.name === "string" && Array.isArray(p.ids); })
            .map(function (p) { return { name: p.name.slice(0, 40), ids: p.ids.filter(function (id) { return !!byId[id]; }) }; }) : [];
        } catch (e) { return []; }
      }
      function write(a) { try { localStorage.setItem(PL_KEY, JSON.stringify(a)); return true; } catch (e) { return false; } }
      function render(selected) {
        var lists = read(); sel.textContent = "";
        if (!lists.length) { var o = document.createElement("option"); o.value = ""; o.textContent = "No playlists saved yet"; sel.appendChild(o); }
        lists.forEach(function (p) { var o = document.createElement("option"); o.value = p.name; o.textContent = p.name + " (" + p.ids.length + ")"; sel.appendChild(o); });
        if (selected) sel.value = selected;
        playB.disabled = delB.disabled = !lists.length;
      }
      render();
      plRoot.querySelector("[data-pl-save]").addEventListener("submit", function (ev) {
        ev.preventDefault();
        var ids = (current ? [current.id] : []).concat(visitorQueue.items().map(function (s) { return s.id; }));
        if (!ids.length) { say("Play a song or add songs to Up next first, then save them as a playlist."); return; }
        var lists = read(), name = (nameIn.value || "").replace(/\s+/g, " ").trim().slice(0, 40) || "My playlist " + (lists.length + 1);
        lists = lists.filter(function (p) { return p.name !== name; }); lists.push({ name: name, ids: ids });
        if (!write(lists)) { say("This browser could not save the playlist."); return; }
        nameIn.value = ""; render(name); say("Saved \u201c" + name + "\u201d (" + ids.length + " songs) \u2713");
      });
      playB.addEventListener("click", function () {
        var p = read().filter(function (x) { return x.name === sel.value; })[0];
        if (!p || !p.ids.length) { say("That playlist has no songs."); return; }
        visitorQueue.clear(); p.ids.forEach(function (id) { visitorQueue.add(id, false); });
        var first = visitorQueue.takeNext(); if (first) load(first, true);
        say("Playing \u201c" + p.name + "\u201d");
      });
      delB.addEventListener("click", function () {
        var name = sel.value; if (!name) return;
        write(read().filter(function (p) { return p.name !== name; })); render(); say("Deleted \u201c" + name + "\u201d");
      });
    })();

    // Cover: closed until opened (remembered for this visit).
    var coverBtn = bq("[data-book-open]"), closeBtn = bq("[data-book-close]");
    function setOpen(open, focus) {
      book.classList.toggle("is-closed", !open);
      document.body.classList.toggle("songs-book-closed", !open);
      coverBtn.setAttribute("aria-expanded", open ? "true" : "false");
      try { sessionStorage.setItem("songbook-open", open ? "1" : "0"); } catch (e) {}
      if (open && dedicationController) dedicationController.open(!!focus);
      if (focus) { if (open) { if (!dedicationController) { var h = bq("[data-bk-list-head]"); if (h) h.focus(); } } else coverBtn.focus(); }
    }
    var wasOpen = !!book.getAttribute("data-bk-selected"); try { wasOpen = wasOpen || sessionStorage.getItem("songbook-open") === "1"; } catch (e) {}
    setOpen(wasOpen, false);
    if (book.getAttribute("data-bk-selected") && shown) { showSong(shown, 0); view("now", false); }
    // Samadhi (Dec 8): the music book became two scrolls, the Dedication and the Player.
    // Touching a rolled scroll unrolls it slowly downward; touching the top rod rolls it back up.
    var scrollBody = bq("[data-scroll-body]"), rodBottom = bq("[data-scroll-rod-bottom]");
    function unroll() {
      if (calmBook || !scrollBody || !rodBottom) return;
      book.classList.remove("is-rolling-up");
      book.style.setProperty("--unroll-h", scrollBody.offsetHeight + "px");
      book.classList.remove("is-unrolling"); void book.offsetWidth; book.classList.add("is-unrolling");
      setTimeout(function () { book.classList.remove("is-unrolling"); }, 2200);
    }
    function openScroll(section) {
      var wasClosed = book.classList.contains("is-closed");
      if (wasClosed) setOpen(true, false);
      var tab = bq('[data-book-section="' + section + '"]');
      if (tab && tab.getAttribute("aria-pressed") !== "true") tab.click();
      if (wasClosed) unroll();
      var top = bq("[data-scroll-rollup]"); if (top) top.focus({ preventScroll: true });
      book.scrollIntoView({ behavior: calmBook ? "auto" : "smooth", block: "start" });
    }
    openPlayerScroll = function () {
      openScroll("songs");
      if (current) { showSong(current, 0); view("now", false); }
    };
    [].slice.call(book.querySelectorAll("[data-scroll-open]")).forEach(function (b) {
      b.addEventListener("click", function () { openScroll(b.getAttribute("data-scroll-open")); });
    });
    coverBtn.addEventListener("click", function () {
      if (!book.classList.contains("is-closed")) return;
      setOpen(true, true); unroll();
    });
    var rollTop = bq("[data-scroll-rollup]");
    function rollUp() {
      if (calmBook || !scrollBody) { setOpen(false, false); return; }
      book.style.setProperty("--unroll-h", scrollBody.offsetHeight + "px");
      book.classList.remove("is-unrolling"); book.classList.add("is-rolling-up");
      setTimeout(function () { book.classList.remove("is-rolling-up"); setOpen(false, false); var f = bq("[data-scroll-open]"); if (f) f.focus({ preventScroll: true }); }, 1300);
    }
    if (rollTop) rollTop.addEventListener("click", rollUp);
    // Samadhi (Dec 8): "Back to the scrolls" above the open scroll rolls it back up.
    [].slice.call(book.querySelectorAll("[data-scroll-back]")).forEach(function (b) { b.addEventListener("click", rollUp); });
    if (closeBtn) closeBtn.addEventListener("click", rollUp);

    // Desktop: the bottom bar steps aside while the open book is on screen.
    if (typeof IntersectionObserver !== "undefined") {
      new IntersectionObserver(function (en) { document.body.classList.toggle("songs-book-inview", en[0].isIntersecting); reserveSpace(); }, { threshold: 0.25 }).observe(book);
    }
    // Hide chapter headings that have no songs under the chosen filter.
    document.querySelectorAll("[data-song-filter]").forEach(function (b) {
      b.addEventListener("click", function () {
        book.querySelectorAll("[data-bk-chapter]").forEach(function (c) { c.hidden = !c.querySelector("[data-song-card]:not([hidden])"); });
      });
    });
    syncButtons();
  }

  // ---------- Samadhi (Dec 8): the music ribbon ----------
  // "Open the Player": on the music page it unrolls the Player scroll; elsewhere the link goes to /music#player.
  if (ui.open && ui.open.addEventListener) ui.open.addEventListener("click", function (ev) {
    if (!openPlayerScroll) return;
    ev.preventDefault();
    if (window.SamadhiListen && window.SamadhiListen.isOpen()) window.SamadhiListen.closeHome();
    openPlayerScroll();
  });
  // Tuck the ribbon away (only the song, play and the arrow stay), remembered for this visit.
  var TUCK = "songs-ribbon-tucked";
  function tuck(on) {
    if (!ui.tuck || !bar.classList) return;
    bar.classList.toggle("is-tucked", !!on);
    ui.tuck.setAttribute("aria-expanded", on ? "false" : "true");
    ui.tuck.setAttribute("aria-label", on ? "Show the whole music ribbon" : "Tuck the music ribbon away");
    try { sessionStorage.setItem(TUCK, on ? "1" : "0"); } catch (e) {}
    reserveSpace();
  }
  if (ui.tuck && ui.tuck.addEventListener) {
    ui.tuck.addEventListener("click", function () { tuck(!(bar.classList && bar.classList.contains("is-tucked"))); });
    try { if (sessionStorage.getItem(TUCK) === "1") tuck(true); } catch (e) {}
  }

  // When the page itself changes (a reload, or a page that opens in the full window), the song carries on
  // from the same second. Browsers that ask for a touch first show the ribbon paused, ready to continue.
  var RESUME = "samadhi-song-resume-v1";
  window.addEventListener("pagehide", function () {
    if (!current) return;
    try { sessionStorage.setItem(RESUME, JSON.stringify({ id: current.id, t: audio.currentTime || 0, playing: !audio.paused, at: Date.now() })); } catch (e) {}
  });
  (function () {
    var r = null;
    try { r = JSON.parse(sessionStorage.getItem(RESUME) || "null"); sessionStorage.removeItem(RESUME); } catch (e) { r = null; }
    if (!r || typeof r.id !== "string" || !byId[r.id] || !(Date.now() - Number(r.at) < 10 * 60 * 1000)) return;
    var t = Math.max(0, Number(r.t) || 0);
    if (t > 0) audio.addEventListener("loadedmetadata", function seekOnce() {
      audio.removeEventListener("loadedmetadata", seekOnce);
      if (isFinite(audio.duration) && t < audio.duration - 1) audio.currentTime = t;
    });
    resumeNote = "Press play to continue the song.";
    load(byId[r.id], !!r.playing);
  })();
  try { if (openPlayerScroll && window.location && window.location.hash === "#player") openPlayerScroll(); } catch (e) {}

  // One handle for the reading frame (listen.js) and the pages inside it.
  window.SamadhiPlayer = {
    isPlaying: function () { return !!current && !audio.paused; },
    playId: function (id) { var s = byId[id]; if (!s) return; if (current && current.id === s.id) toggle(); else load(s, true); }
  };
})();
