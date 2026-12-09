// "The music never stops" (Samadhi, Dec 8 2026): while a song is playing, moving to another page of the site
// changes only the page, like a music app on the web. The song, the player bar at the bottom and Up next stay.
// When no song is playing, links work exactly as before (a normal page load). Anything unusual also falls back
// to a normal page load, so a visitor can never be stuck.
(function () {
  "use strict";
  if (window.SamadhiNav || !window.fetch || !window.DOMParser || !history.pushState) return;

  // Scripts that know how to start again on a new page ("samadhi:page"). A page that needs any other script loads normally.
  var REDO = /^\/(sky|practice|roll|sidebook|guide|tarot|songs|song-queue|song-engagement|song-cover|book-dedication|navkeep)\.js$/;
  var SKIP = /^\/(owner|media|music\/api|studio|tarot\/read|tarot\/feedback|share|uploads?)(\/|$)/;
  var FILE = /\.(pdf|mp3|m4a|wav|ogg|zip|jpe?g|png|webp|gif|svg|xml|txt|json|ics)$/i;
  var busy = null, soft = false, lastPage = location.pathname + location.search;

  function playing() { return !!(window.SamadhiPlayer && window.SamadhiPlayer.isPlaying()); }
  function loaded() {
    var have = {};
    [].slice.call(document.scripts).forEach(function (s) { if (s.src) { try { have[new URL(s.src).pathname] = true; } catch (e) {} } });
    return have;
  }
  function usable(url) {
    return url.origin === location.origin && !SKIP.test(url.pathname) && !FILE.test(url.pathname);
  }

  function hard(href, replace) { if (replace) location.replace(href); else location.href = href; }

  function swap(doc, url, push) {
    var have = loaded(), need = [];
    // Every script the new page asks for must be one that can start again, or already be here.
    var scripts = [].slice.call(doc.querySelectorAll("script[src]"));
    for (var i = 0; i < scripts.length; i++) {
      var p; try { p = new URL(scripts[i].getAttribute("src"), url).pathname; } catch (e) { return false; }
      if (!REDO.test(p)) return false;
      if (!have[p] && need.indexOf(scripts[i].getAttribute("src")) < 0) need.push(scripts[i].getAttribute("src"));
    }
    var newBar = doc.querySelector("[data-songs-player]");
    if (!newBar) return false; // the new page has no song player: load it normally

    // Styles first, so the new page never shows unstyled.
    var waits = [];
    [].slice.call(doc.querySelectorAll('head link[rel="stylesheet"]')).forEach(function (l) {
      var href = l.getAttribute("href");
      if (document.querySelector('head link[rel="stylesheet"][href="' + href.replace(/"/g, "") + '"]')) return;
      var n = document.createElement("link"); n.rel = "stylesheet"; n.href = href;
      waits.push(new Promise(function (ok) { n.onload = n.onerror = ok; setTimeout(ok, 2500); }));
      document.head.appendChild(n);
    });

    return Promise.all(waits).then(function () {
      document.dispatchEvent(new Event("samadhi:leave"));
      var keep = [document.getElementById("songs-catalogue"), document.getElementById("songs-audio"), document.querySelector("[data-songs-player]")];
      [].slice.call(document.body.childNodes).forEach(function (n) { if (keep.indexOf(n) < 0) n.remove(); });
      var first = keep[0] || document.body.firstChild;
      [].slice.call(doc.body.childNodes).forEach(function (n) {
        if (n.nodeType === 1 && (n.id === "songs-catalogue" || n.id === "songs-audio" || n.hasAttribute("data-songs-player"))) return;
        if (n.nodeType === 1 && n.tagName === "SCRIPT" && n.src) return;
        document.body.insertBefore(document.importNode(n, true), first);
      });
      var playerClasses = ["songs-has-player"].filter(function (c) { return document.body.classList.contains(c); });
      document.body.className = doc.body.className;
      playerClasses.forEach(function (c) { document.body.classList.add(c); });

      document.title = doc.title;
      ["description"].forEach(function (name) {
        var a = document.querySelector('meta[name="' + name + '"]'), b = doc.querySelector('meta[name="' + name + '"]');
        if (a && b) a.setAttribute("content", b.getAttribute("content"));
      });
      var ca = document.querySelector('link[rel="canonical"]'), cb = doc.querySelector('link[rel="canonical"]');
      if (ca && cb) ca.setAttribute("href", cb.getAttribute("href"));

      if (push) history.pushState({ samadhiNav: 1 }, "", url.href);
      soft = true; lastPage = location.pathname + location.search;
      var target = url.hash && document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
      var main = document.getElementById("main");
      if (main && !target) { main.setAttribute("tabindex", "-1"); main.focus({ preventScroll: true }); }

      // Start the new page: the player binds its buttons, then every page script runs again.
      if (window.SamadhiPlayer) window.SamadhiPlayer.remount();
      document.dispatchEvent(new Event("samadhi:page"));
      need.forEach(function (src) { var s = document.createElement("script"); s.src = src; document.head.appendChild(s); });
      return true;
    });
  }

  function go(href, push) {
    var url; try { url = new URL(href, location.href); } catch (e) { return hard(href); }
    if (!playing() || !usable(url)) return hard(url.href, !push);
    if (busy) busy.abort();
    var ctl = window.AbortController ? new AbortController() : null; busy = ctl;
    document.documentElement.classList.add("nav-loading");
    fetch(url.href, { credentials: "same-origin", signal: ctl ? ctl.signal : undefined, headers: { Accept: "text/html" } })
      .then(function (r) {
        var type = r.headers.get("content-type") || "";
        var finalUrl = new URL(r.url || url.href);
        if (!r.ok || type.indexOf("text/html") < 0 || finalUrl.origin !== location.origin) throw Error("hard");
        if (url.hash) finalUrl.hash = url.hash;
        return r.text().then(function (html) { return swap(new DOMParser().parseFromString(html, "text/html"), finalUrl, push); });
      })
      .then(function (ok) { if (!ok) hard(url.href, !push); })
      .catch(function (e) { if (e && e.name === "AbortError") return; hard(url.href, !push); })
      .then(function () { if (busy === ctl) { busy = null; document.documentElement.classList.remove("nav-loading"); } });
  }

  document.addEventListener("click", function (ev) {
    if (ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    var a = ev.target.closest && ev.target.closest("a[href]");
    if (!a || a.hasAttribute("download") || a.hasAttribute("data-tarot-door") || a.hasAttribute("data-hard-nav")) return;
    if (a.target && a.target !== "_self") return;
    var url; try { url = new URL(a.getAttribute("href"), location.href); } catch (e) { return; }
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search && url.hash) return; // same page, just a jump
    if (!playing() || !usable(url)) return;
    ev.preventDefault();
    go(url.href, true);
  });

  // Search boxes and other simple forms that only read (GET) keep the music going too.
  document.addEventListener("submit", function (ev) {
    var f = ev.target;
    if (ev.defaultPrevented || !f || (f.method || "get").toLowerCase() !== "get" || !playing()) return;
    var url; try { url = new URL(f.getAttribute("action") || location.pathname, location.href); } catch (e) { return; }
    if (!usable(url) || (f.target && f.target !== "_self")) return;
    url.search = new URLSearchParams(new FormData(f)).toString();
    ev.preventDefault();
    go(url.href, true);
  });

  // Back and forward buttons.
  try { history.replaceState(Object.assign({}, history.state, { samadhiNav: 1 }), ""); } catch (e) {}
  window.addEventListener("popstate", function (ev) {
    if (!soft && !(ev.state && ev.state.samadhiNav)) return;
    if (location.pathname + location.search === lastPage) return; // only the #place on the same page changed
    if (playing()) go(location.href, false); else location.reload();
  });

  window.SamadhiNav = { go: function (href) { go(href, true); } };
})();
