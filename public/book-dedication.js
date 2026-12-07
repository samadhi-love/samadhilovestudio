(function (global) {
  "use strict";
  var KEY = "songbook-dedication-seen-v1";
  var PAIRS = [
    ["Let the music comfort your heart.", "Music is the embrace."],
    ["Let the words nourish your soul.", "Wisdom is the nourishment."],
    ["Let the rhythm awaken your joy.", "Rhythm is the celebration."],
    ["Let love become your frequency.", "Love is the foundation."]
  ];
  function navigation(storage, shared) {
    var seen = false;
    try { seen = storage.getItem(KEY) === "1"; } catch (e) {}
    return {
      opening: function () { return shared || seen ? "songs" : "dedication"; },
      viewed: function (section) {
        if (section !== "dedication") return;
        seen = true; try { storage.setItem(KEY, "1"); } catch (e) {}
      }
    };
  }
  function expressions() {
    var last = null, index = -1;
    return function (id) {
      if (!id || id === last) return null;
      last = id; index = (index + 1) % PAIRS.length;
      return PAIRS[index].slice();
    };
  }
  function mount(book) {
    var dedication = book.querySelector('[data-book-spread="dedication"]');
    var songs = book.querySelector('[data-book-spread="songs"]');
    if (!dedication || !songs) return null;
    var storage; try { storage = global.localStorage; } catch (e) {}
    var nav = navigation(storage, !!book.getAttribute("data-bk-selected"));
    var tabs = book.querySelectorAll("[data-book-section]");
    var nextExpression = expressions();
    function show(section, animate, focus, viewed) {
      var onSongs = section === "songs", target = onSongs ? songs : dedication;
      dedication.hidden = onSongs; songs.hidden = !onSongs;
      book.setAttribute("data-book-section", section);
      tabs.forEach(function (tab) { tab.setAttribute("aria-pressed", tab.getAttribute("data-book-section") === section ? "true" : "false"); });
      if (viewed) nav.viewed(section);
      var leaf = target.querySelector(onSongs ? "[data-bk-leaf]" : "[data-dedication-leaf]");
      var reduced = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (leaf && animate && !reduced) {
        leaf.classList.remove("bk-turn-next", "bk-turn-prev"); void leaf.offsetWidth;
        leaf.classList.add(onSongs ? "bk-turn-next" : "bk-turn-prev");
        leaf.addEventListener("animationend", function end() {
          leaf.classList.remove("bk-turn-next", "bk-turn-prev"); leaf.removeEventListener("animationend", end);
        });
      }
      if (focus) {
        var heading = onSongs ? songs.querySelector(book.getAttribute("data-bk-view") === "now" ? "[data-bk-title]" : "[data-bk-list-head]") : dedication.querySelector("[data-dedication-heading]");
        if (heading) heading.focus({ preventScroll: false });
      }
    }
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () { show(tab.getAttribute("data-book-section"), true, true, true); });
    });
    var turn = book.querySelector("[data-book-turn-songs]");
    if (turn) turn.addEventListener("click", function () { show("songs", true, true, true); });
    show(nav.opening(), false, false, false); // Closed covers must not mark the dedication as read.

    var opener = book.querySelector("[data-dedication-art-open]");
    var dialog = book.querySelector("[data-dedication-dialog]");
    if (opener && dialog) {
      var close = dialog.querySelector("[data-dedication-art-close]");
      function restore() { opener.focus({ preventScroll: true }); }
      function dismiss() {
        if (typeof dialog.close === "function") dialog.close();
        else { dialog.removeAttribute("open"); restore(); }
      }
      opener.addEventListener("click", function () {
        if (typeof dialog.showModal === "function") dialog.showModal();
        else { dialog.setAttribute("open", ""); dialog.setAttribute("role", "dialog"); dialog.setAttribute("aria-modal", "true"); }
        if (close) close.focus();
      });
      if (close) close.addEventListener("click", dismiss);
      dialog.addEventListener("close", restore);
      dialog.addEventListener("keydown", function (event) {
        if (event.key === "Escape") { event.preventDefault(); dismiss(); }
        // Only the close button is interactive; keep fallback dialogs modal too.
        if (event.key === "Tab") { event.preventDefault(); if (close) close.focus(); }
      });
      var image = book.querySelector("[data-dedication-art-img]");
      function missing() {
        var plate = book.querySelector("[data-dedication-plate]"), fallback = book.querySelector("[data-dedication-art-fallback]");
        if (plate) plate.hidden = true;
        if (fallback) fallback.hidden = false;
        if (dialog.hasAttribute("open")) dismiss();
      }
      if (image) {
        image.addEventListener("error", missing);
        if (image.complete && !image.naturalWidth) missing();
      }
    }
    return {
      open: function (focus) { show(nav.opening(), false, focus, true); },
      songStarted: function (id) {
        var pair = nextExpression(id), line = book.querySelector("[data-expression-line]"), answer = book.querySelector("[data-expression-answer]");
        if (pair && line && answer) { line.textContent = pair[0]; answer.textContent = pair[1]; }
      }
    };
  }
  global.SamadhiBookDedication = { KEY: KEY, PAIRS: PAIRS, navigation: navigation, expressions: expressions, mount: mount };
})(typeof window !== "undefined" ? window : globalThis);
