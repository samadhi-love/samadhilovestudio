// Research tasks page: while a task is working, checks every 5 seconds and reloads when it is finished.
(function () {
  var box = document.querySelector("[data-research-status]");
  if (!box || !box.getAttribute("data-running")) return;
  var tries = 0;
  function check() {
    tries++;
    fetch("/owner/ai/research/status.json", { credentials: "same-origin", cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (s) {
        if (!s.running) { location.reload(); return; }
        if (tries < 120) setTimeout(check, 5000);
      })
      .catch(function () { if (tries < 120) setTimeout(check, 8000); });
  }
  setTimeout(check, 5000);
})();
