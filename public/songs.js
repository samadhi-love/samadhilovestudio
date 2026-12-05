// One shared song player for the whole page: real HTMLAudioElement, filtered queue, MediaSession.
(function () {
  "use strict";
  var data = document.getElementById("songs-catalogue");
  var audio = document.getElementById("songs-audio");
  var bar = document.querySelector("[data-songs-player]");
  if (!data || !audio || !bar) return;
  var catalogue = [];
  try { catalogue = JSON.parse(data.textContent || "[]"); } catch (e) { catalogue = []; }
  if (!Array.isArray(catalogue)) return;
  var byId = {}; catalogue.forEach(function (s) { byId[s.id] = s; });

  var q = function (sel) { return bar.querySelector(sel); };
  var ui = { cover: q("[data-sp-cover]"), title: q("[data-sp-title]"), sub: q("[data-sp-sub]"), toggle: q("[data-sp-toggle]"),
    prev: q("[data-sp-prev]"), next: q("[data-sp-next]"), shuffle: q("[data-sp-shuffle]"), seek: q("[data-sp-seek]"),
    now: q("[data-sp-now]"), dur: q("[data-sp-dur]"), vol: q("[data-sp-vol]"), msg: q("[data-sp-msg]") };

  var filter = "all", current = null, shuffle = false, seeking = false, played = [], lastDir = 0;
  var book = document.querySelector("[data-songbook]"), bk = null, shown = null;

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

  function tryPlay() {
    var p;
    try { p = audio.play(); } catch (e) { say("This song could not start. Please press play again."); syncButtons(); return; }
    if (p && p.catch) p.catch(function (err) {
      if (err && err.name === "AbortError") return;
      say(err && err.name === "NotAllowedError" ? "Press play to start the song." : "This song could not be played right now.");
      syncButtons();
    });
  }

  function load(s, autoplay) {
    current = s; say("");
    bar.hidden = false; document.body.classList.add("songs-has-player");
    reserveSpace();
    setMeta(s);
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
  audio.addEventListener("playing", function () { say(""); syncButtons(); });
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
  function showSong(s, dir) {
    if (!bk || !s) return;
    var changed = !shown || shown.id !== s.id;
    shown = s;
    bk.cover.src = s.cover;
    var community = s.source === "community";
    bk.genre.textContent = community ? "Songs from the Community" + (s.genreName ? " \u00b7 " + s.genreName : "") : (s.genreName || "");
    bk.title.textContent = s.title;
    bk.guest.hidden = !(community && s.guestName); bk.guest.textContent = community && s.guestName ? "Shared by " + s.guestName : "";
    bk.note.hidden = !s.note; bk.note.textContent = s.note || "";
    bk.lyricsWrap.hidden = !s.lyrics; bk.lyrics.textContent = s.lyrics || ""; bk.lyricsWrap.open = false;
    if (changed && dir) {
      bk.leaf.classList.remove("bk-turn-next", "bk-turn-prev"); void bk.leaf.offsetWidth;
      bk.leaf.classList.add(dir > 0 ? "bk-turn-next" : "bk-turn-prev");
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
    document.body.classList.add("songs-book-page");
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
      if (window.matchMedia("(max-width: 767px)").matches) view("now", true); else bk.title.focus();
    });

    // Cover: closed until opened (remembered for this visit).
    var coverBtn = bq("[data-book-open]"), closeBtn = bq("[data-book-close]");
    function setOpen(open, focus) {
      book.classList.toggle("is-closed", !open);
      document.body.classList.toggle("songs-book-closed", !open);
      coverBtn.setAttribute("aria-expanded", open ? "true" : "false");
      try { sessionStorage.setItem("songbook-open", open ? "1" : "0"); } catch (e) {}
      if (focus) { if (open) { var h = bq("[data-bk-list-head]"); if (h) h.focus(); } else coverBtn.focus(); }
    }
    var wasOpen = false; try { wasOpen = sessionStorage.getItem("songbook-open") === "1"; } catch (e) {}
    setOpen(wasOpen, false);
    coverBtn.addEventListener("click", function () {
      if (!book.classList.contains("is-closed")) return;
      book.classList.add("is-opening"); setOpen(true, true);
      setTimeout(function () { book.classList.remove("is-opening"); }, 900);
    });
    if (closeBtn) closeBtn.addEventListener("click", function () { setOpen(false, true); });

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
})();
