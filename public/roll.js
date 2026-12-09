// Picture rolls: several pictures in one frame, rolling gently from one to the next in a loop.
// Arrows and dots go back and forth; swiping works on phones. When a reader clicks, taps or swipes, the roll waits,
// then starts rolling again by itself 12 seconds later (Samadhi, Dec 7 2026: "auto move or by click"). It pauses
// while the pointer or keyboard focus is on it, and never moves for readers who ask their device for less motion.
(function (run) { run(); document.addEventListener("samadhi:page", run); })(function () {
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-roll]").forEach(function (box) {
    var track = box.querySelector(".roll-track");
    var slides = box.querySelectorAll(".roll-slide");
    var dots = box.querySelectorAll("[data-roll-to]");
    if (!track || slides.length < 2) return;
    box.classList.add("roll-on");
    var at = 0, timer = null, held = false, wait = null;
    function mark(i) {
      at = i;
      dots.forEach(function (d, j) { if (j === i) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); });
    }
    function go(i) {
      var n = (i + slides.length) % slides.length;
      track.scrollTo({ left: n * track.clientWidth, behavior: still ? "auto" : "smooth" });
      mark(n);
    }
    function take() { pause(); clearTimeout(wait); wait = setTimeout(function () { wait = null; start(); }, 12000); }
    function start() { if (!still && !wait && !held && !timer) timer = setInterval(function () { go(at + 1); }, 6500); }
    function pause() { clearInterval(timer); timer = null; }
    box.querySelector("[data-roll-prev]").addEventListener("click", function () { take(); go(at - 1); });
    box.querySelector("[data-roll-next]").addEventListener("click", function () { take(); go(at + 1); });
    dots.forEach(function (d) { d.addEventListener("click", function () { take(); go(+d.getAttribute("data-roll-to")); }); });
    track.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowRight") { ev.preventDefault(); take(); go(at + 1); }
      if (ev.key === "ArrowLeft") { ev.preventDefault(); take(); go(at - 1); }
    });
    track.addEventListener("touchstart", take, { passive: true });
    var settle = null;
    track.addEventListener("scroll", function () {
      clearTimeout(settle);
      settle = setTimeout(function () { mark(Math.round(track.scrollLeft / track.clientWidth)); }, 120);
    }, { passive: true });
    box.addEventListener("pointerenter", function () { held = true; pause(); });
    box.addEventListener("pointerleave", function () { held = false; start(); });
    box.addEventListener("focusin", function () { held = true; pause(); });
    box.addEventListener("focusout", function () { held = false; start(); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) pause(); else start(); });
    mark(0);
    start();
  });
});
