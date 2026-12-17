// THE ZODIAC FREQUENCY (Samadhi, Dec 17 2026): element filters and "Know your sign" on the visitor's own device.
// The birthday is used only to open the sign; it is never sent anywhere or saved.
(function () {
  "use strict";
  var root = document.querySelector("[data-zf]");
  if (!root) return;

  // Element filters: Fire, Earth, Air, Water, or all.
  var buttons = root.querySelectorAll("[data-zf-filter]");
  var cards = root.querySelectorAll(".zf-signs [data-zf-card]");
  buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.getAttribute("data-zf-filter");
      buttons.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      cards.forEach(function (c) { c.hidden = f !== "all" && c.getAttribute("data-element") !== f; });
    });
  });

  // Know your sign: the same conventional tropical dates as the server.
  var SIGNS = [["capricorn", 1, 19], ["aquarius", 2, 18], ["pisces", 3, 20], ["aries", 4, 19], ["taurus", 5, 20], ["gemini", 6, 20],
    ["cancer", 7, 22], ["leo", 8, 22], ["virgo", 9, 22], ["libra", 10, 22], ["scorpio", 11, 21], ["sagittarius", 12, 21], ["capricorn", 12, 31]];
  function signFor(m, d) {
    for (var i = 0; i < SIGNS.length; i++) { var s = SIGNS[i]; if (m < s[1] || (m === s[1] && d <= s[2])) return s[0]; }
    return null;
  }
  var form = root.querySelector("[data-zf-know]");
  if (form) form.addEventListener("submit", function (ev) {
    var m = Number(form.elements.month.value), d = Number(form.elements.day.value);
    if (!m || !d) return;
    var key = signFor(m, d);
    if (!key) return;
    ev.preventDefault();
    var card = document.getElementById("zf-" + key);
    var page = form.getAttribute("data-base") + "/" + key;
    if (card && card.querySelector("a")) window.location.href = page;
    else window.location.href = page;
  });

  // Mark the playing song's button, using the one Player's own state.
  var audio = document.getElementById("songs-audio");
  if (audio) {
    var sync = function () {
      root.querySelectorAll(".zf-play[data-song-play]").forEach(function (b) {
        var on = !audio.paused && audio.getAttribute("data-song-id") === b.getAttribute("data-song-play");
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    };
    ["play", "pause", "ended", "loadstart"].forEach(function (n) { audio.addEventListener(n, sync); });
  }
})();
