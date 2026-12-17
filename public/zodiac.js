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

// Personal reading (Samadhi, Dec 17 2026): streamed from the site's AI; one follow-up question. Nothing is saved.
(function () {
  "use strict";
  var box = document.querySelector("[data-zf-reading]");
  if (!box || !window.fetch) return;
  var form = box.querySelector("[data-zf-read]"), more = box.querySelector("[data-zf-more]"), out = box.querySelector("[data-zf-out]");
  var sign = box.getAttribute("data-sign"), lang = box.getAttribute("data-lang"), lastArea = "growth", reading = "";
  function run(fields, target, done) {
    var body = new URLSearchParams(fields);
    var text = "";
    target.hidden = false; target.textContent = lang === "ar" ? "…يُكتب الآن" : "Writing…";
    fetch("/zodiac-frequency/read", { method: "POST", body: body, headers: { "Content-Type": "application/x-www-form-urlencoded" } }).then(function (res) {
      var type = res.headers.get("content-type") || "";
      if (type.indexOf("ndjson") < 0) return res.json().then(function (j) { target.textContent = j.error || "Please try again."; done(false); });
      var reader = res.body.getReader(), dec = new TextDecoder(), buf = "", ended = false, follow = false;
      function pump() {
        return reader.read().then(function (r) {
          if (r.done) { done(follow); return; }
          buf += dec.decode(r.value, { stream: true });
          var nl;
          while ((nl = buf.indexOf("\n")) >= 0) {
            var line = buf.slice(0, nl); buf = buf.slice(nl + 1);
            try { var ev = JSON.parse(line); } catch (e) { continue; }
            if (ev.type === "text") { text += ev.text; target.textContent = text; }
            if (ev.type === "done") { ended = true; follow = !!ev.followUp; }
          }
          return pump();
        });
      }
      return pump().then(function () { if (!ended) done(false); });
    }).catch(function () { target.textContent = lang === "ar" ? "تعذّر الاتصال. حاول مرة أخرى." : "Could not connect. Please try again."; done(false); });
    return function () { return text; };
  }
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var area = (form.querySelector("input[name=area]:checked") || {}).value || "growth";
    lastArea = area;
    var btn = form.querySelector("button"); btn.disabled = true; more.hidden = true;
    var got = run({ sign: sign, lang: lang, area: area, question: form.elements.question.value }, out, function (canFollow) {
      btn.disabled = false; reading = got(); if (canFollow && reading) more.hidden = false;
    });
  });
  more.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var q = more.elements.question.value; if (!q.trim()) return;
    var answer = document.createElement("div"); answer.className = "zf-read-out zf-read-follow"; answer.setAttribute("dir", "auto");
    var asked = document.createElement("p"); asked.className = "zf-asked"; asked.textContent = q;
    more.parentNode.insertBefore(asked, more); more.parentNode.insertBefore(answer, more);
    more.hidden = true;
    run({ sign: sign, lang: lang, area: lastArea, question: q, history: JSON.stringify([{ q: "", a: reading }]) }, answer, function () {});
  });
})();
