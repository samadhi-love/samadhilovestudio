(function () {
  "use strict";
  var HOUR = 3600000;
  function format(value) {
    var n = Math.max(0, Number(value) || 0);
    return n >= 10000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "K" : n.toLocaleString("en-US");
  }
  // Seeking never contributes listening time; pauses and visits to another
  // track retain the already-heard total for the current listening session.
  function createListeningMeter(storage) {
    var tracks = Object.create(null), previous = null;
    try {
      var saved = JSON.parse(storage.getItem("song-listening-v1") || "{}");
      Object.keys(saved).forEach(function (id) {
        if (/^[A-Za-z0-9_-]{1,100}$/.test(id) && saved[id] && isFinite(saved[id].seconds)) {
          tracks[id] = { seconds: Math.max(0, Math.min(30, saved[id].seconds)), reportedAt: Number(saved[id].reportedAt) || -Infinity };
        }
      });
    } catch (e) {}
    var lastSave = 0;
    function save() { try { storage.setItem("song-listening-v1", JSON.stringify(tracks)); } catch (e) {} }
    return {
      sample: function (s) {
        var t = tracks[s.id] || (tracks[s.id] = { seconds: 0, reportedAt: -Infinity });
        if (previous && previous.id === s.id && previous.playing && s.playing && !s.seeking) {
          var delta = s.time - previous.time, wall = Math.max(0, (s.now - previous.now) / 1000) * (s.rate || 1);
          if (delta > 0 && delta <= wall + 0.5) t.seconds += delta;
        }
        previous = s.seeking ? null : s;
        if (s.now - lastSave >= 1000) { save(); lastSave = s.now; }
        var threshold = Math.min(30, s.duration);
        return isFinite(threshold) && threshold > 0 && t.seconds >= threshold - 0.04 && s.now - t.reportedAt >= HOUR;
      },
      reported: function (id, now) {
        var t = tracks[id] || (tracks[id] = { seconds: 0 });
        t.reportedAt = now; t.seconds = 0; save();
      },
      resetSample: function () { previous = null; save(); },
      flush: save
    };
  }
  var api = window.SongEngagement = { format: format, createListeningMeter: createListeningMeter };
  if (typeof document === "undefined") return;
  var songs = Object.create(null), selected = null, busy = Object.create(null);
  try { JSON.parse(document.getElementById("songs-catalogue").textContent).forEach(function (s) { songs[s.id] = s; }); } catch (e) {}
  function message(text) {
    var node = document.querySelector("[data-bk-msg]") || document.querySelector("[data-songs-status]");
    if (node) node.textContent = text;
  }
  function paint() {
    document.querySelectorAll("[data-song-counts]").forEach(function (el) {
      var s = songs[el.getAttribute("data-song-counts")]; if (!s) return;
      var plays = el.querySelector("[data-song-plays]"), likes = el.querySelector("[data-song-likes]");
      if (plays) plays.textContent = format(s.plays);
      if (likes) likes.textContent = format(s.likes);
    });
    document.querySelectorAll("[data-song-like]").forEach(function (b) {
      var s = songs[b.getAttribute("data-song-like")]; if (!s) return;
      b.setAttribute("aria-pressed", s.liked ? "true" : "false");
      b.setAttribute("aria-label", (s.liked ? "Unlike " : "Like ") + s.title + ", " + Math.max(0, Number(s.likes) || 0).toLocaleString("en-US") + " likes");
      var amount = format(s.likes), number = b.querySelector("[data-like-count]");
      if (number) number.textContent = amount;
      b.classList.toggle("sh-long-count", amount.length >= 4);
      if (!s.liked) { b.classList.remove("is-beating"); clearTimeout(b._shBeatTimer); }
    });
  }
  function beat(id) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelectorAll("[data-song-like]").forEach(function (b) {
      if (b.getAttribute("data-song-like") !== id) return;
      clearTimeout(b._shBeatTimer); b.classList.remove("is-beating");
      void b.offsetWidth; // Restart only the inner-knob animation, never the frame.
      b.classList.add("is-beating");
      b._shBeatTimer = setTimeout(function () { b.classList.remove("is-beating"); }, 1100);
    });
  }
  function apply(data) {
    if (songs[data.id]) Object.assign(songs[data.id], data);
    paint();
  }
  function post(kind, body) {
    return fetch("/music/api/" + kind, {
      method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(body)
    }).catch(function () { throw Error("Song counts could not be updated. Check your connection and try again."); })
      .then(function (r) { return r.json().then(function (data) { if (!r.ok || !data.ok) throw Error(data.error || "Please try again."); return data; }); });
  }
  function refresh() {
    if (document.hidden || !Object.keys(songs).length) return;
    fetch("/music/api/stats", { credentials: "same-origin", cache: "no-store" })
      .then(function (r) { if (!r.ok) throw Error("Counts unavailable"); return r.json(); })
      .then(function (data) { if (data.ok) data.songs.forEach(apply); }).catch(function () { /* Retain last verified counts; retry on focus/poll. */ });
  }
  api.paint = function () { paint(); };
  api.showSong = function (song) {
    selected = song;
    if (!songs[song.id]) songs[song.id] = Object.assign({}, song);
    document.querySelectorAll(".bk-social [data-song-like]").forEach(function (b) { b.setAttribute("data-song-like", song.id); b.disabled = false; });
    document.querySelectorAll(".bk-social [data-song-share]").forEach(function (b) { b.setAttribute("data-song-share", song.id); b.setAttribute("aria-label", "Share " + song.title); b.disabled = false; });
    document.querySelectorAll(".bk-social [data-song-counts]").forEach(function (el) { el.setAttribute("data-song-counts", song.id); });
    paint();
  };
  api.attach = function (audio, getSong) {
    var storage; try { storage = window.sessionStorage; } catch (e) {}
    var meter = createListeningMeter(storage), pending = Object.create(null), retryAt = Object.create(null);
    window.addEventListener("pagehide", meter.flush);
    function sample() {
      var song = getSong(); if (!song) return;
      var now = Date.now();
      var ready = meter.sample({ id: song.id, time: audio.currentTime, duration: audio.duration, now: now,
        rate: audio.playbackRate || 1, playing: !audio.paused || audio.ended, seeking: audio.seeking });
      if (!ready || pending[song.id] || now < (retryAt[song.id] || 0)) return;
      pending[song.id] = true;
      post("play", { id: song.id }).then(function (data) { meter.reported(song.id, Date.now()); apply(data); })
        .catch(function () { retryAt[song.id] = Date.now() + 60000; })
        .finally(function () { pending[song.id] = false; });
    }
    audio.addEventListener("timeupdate", sample);
    audio.addEventListener("ended", sample);
    ["seeking", "emptied"].forEach(function (event) { audio.addEventListener(event, meter.resetSample); });
    ["play", "seeked"].forEach(function (event) {
      audio.addEventListener(event, function () { meter.resetSample(); sample(); });
    });
    audio.addEventListener("pause", function () { if (audio.ended) sample(); meter.resetSample(); });
    return meter;
  };
  function copyLink(url) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(url);
    var field = document.createElement("textarea"), focused = document.activeElement;
    field.value = url; field.readOnly = true; field.style.cssText = "position:fixed;left:-9999px";
    document.body.appendChild(field); field.select();
    var copied = document.execCommand && document.execCommand("copy");
    field.remove(); if (focused && focused.focus) focused.focus();
    return copied ? Promise.resolve() : Promise.reject(Error("Copy this song link: " + url));
  }
  document.addEventListener("click", function (event) {
    var like = event.target.closest && event.target.closest("[data-song-like]");
    if (like) {
      var id = like.getAttribute("data-song-like"), song = songs[id];
      if (!song || busy[id]) return;
      // Keep native keyboard focus while the per-song guard blocks duplicate
      // activation from either copy. Disabling a focused button drops focus.
      busy[id] = true; like.setAttribute("aria-busy", "true");
      var liking = !song.liked;
      post("like", { id: id, liked: liking }).then(function (data) {
        message(""); apply(data); if (liking && data.liked) beat(id);
      }).catch(function (e) { message(e.message); })
        .finally(function () { delete busy[id]; like.removeAttribute("aria-busy"); });
      return;
    }
    var share = event.target.closest && event.target.closest("[data-song-share]");
    if (!share) return;
    var shared = songs[share.getAttribute("data-song-share")]; if (!shared) return;
    var url = window.location.origin + "/music?song=" + encodeURIComponent(shared.id);
    var action = navigator.share ? navigator.share({ title: shared.title + " · SAMADHI LOVE", url: url }) :
      copyLink(url).then(function () { message("Link copied"); });
    Promise.resolve(action).catch(function (e) {
      if (e.name !== "AbortError") copyLink(url).then(function () { message("Link copied"); }).catch(function (err) { message(err.message); });
    });
  });
  window.addEventListener("focus", refresh);
  document.addEventListener("visibilitychange", refresh);
  setInterval(refresh, 30000);
  refresh(); paint();
})();
