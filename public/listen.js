// Samadhi (Dec 8, 2026): "what if someone wants to read and listen to music?"
// While a song plays, a click on a link to another page of the site opens that page in a reading frame
// over this one. This page, with its one audio player and the music ribbon, stays alive underneath,
// so the song never stops. The address bar, the page title and the Back button follow the frame.
// Nothing changes for visitors who are not listening: then every link works exactly as before.
(function () {
  "use strict";
  var player = window.SamadhiPlayer;
  var framed = false;
  try { framed = !!(window.frameElement && window.frameElement.hasAttribute("data-listen-frame")); } catch (e) { framed = false; }

  // ---------- Inside the reading frame ----------
  if (framed) {
    var host = null;
    try { host = window.parent.SamadhiListen || null; } catch (e) { host = null; }
    if (!host) return;
    // The music page belongs to the main window, where the player lives.
    if (document.querySelector("[data-songbook]")) { host.toMusic(location.href); return; }
    document.addEventListener("click", function (ev) {
      if (ev.defaultPrevented || ev.button !== 0) return;
      var a = ev.target.closest && ev.target.closest("a[href]");
      if (!a || (a.target && a.target !== "_self")) return;
      var url; try { url = new URL(a.href, location.href); } catch (e) { return; }
      // Leaving the site, the Studio and owner pages open in the full window.
      if (url.origin !== location.origin || /^\/(studio|owner)(\/|$)/.test(url.pathname)) { a.target = "_top"; return; }
      if (url.pathname === "/music") { ev.preventDefault(); host.toMusic(url.href); }
    });
    return;
  }

  // ---------- The main window ----------
  if (!player || window.top !== window || !window.history || !history.pushState) return;
  var frame = null, home = null, homeTitle = "", homeScroll = 0;

  function skip(url) {
    if (url.origin !== location.origin) return true;
    if (/^\/(studio|owner|music\/api|media)(\/|$)/.test(url.pathname)) return true;
    if (/\.[a-z0-9]{2,5}$/i.test(url.pathname) && !/\.html?$/i.test(url.pathname)) return true; // files: pictures, songs, PDFs
    return false;
  }
  function samePage(url) { return url.pathname === location.pathname && url.search === location.search; }

  function sync() {
    try {
      var w = frame.contentWindow, href = w.location.href;
      if (!href || href === "about:blank") return;
      if (new URL(href).origin !== location.origin) { location.href = href; return; }
      history.replaceState({ slFrame: href }, "", href);
      if (frame.contentDocument && frame.contentDocument.title) document.title = frame.contentDocument.title;
    } catch (e) { /* a page the frame cannot read: leave it as it is */ }
  }
  function build(url) {
    frame = document.createElement("iframe");
    frame.className = "listen-frame";
    frame.setAttribute("data-listen-frame", "");
    frame.setAttribute("title", "Page");
    frame.src = url;
    frame.addEventListener("load", sync);
    document.body.appendChild(frame);
    document.documentElement.classList.add("sl-listening");
  }
  function open(url) {
    if (!frame) {
      home = location.href; homeTitle = document.title; homeScroll = window.scrollY || 0;
      build(url);
    } else {
      try { frame.contentWindow.location.replace(url); } catch (e) { frame.src = url; }
    }
    history.pushState({ slFrame: url }, "", url);
  }
  function close() {
    if (!frame) return;
    frame.remove(); frame = null;
    document.documentElement.classList.remove("sl-listening");
    document.title = homeTitle;
    window.scrollTo(0, homeScroll);
  }

  document.addEventListener("click", function (ev) {
    if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    if (!player.isPlaying()) return;
    var a = ev.target.closest && ev.target.closest("a[href]");
    if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    if (a.closest("[data-songs-player]")) return; // the ribbon's own links
    // The tarot door plays its own opening first, then hands the page over (SamadhiListen.go).
    if (a.hasAttribute("data-tarot-door") && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    var url; try { url = new URL(a.href, location.href); } catch (e) { return; }
    if (skip(url) || samePage(url)) return; // a jump inside this page stays native
    // The music page opens in the full window (it holds the Player); the song carries on from the same second.
    if (url.pathname === "/music") return;
    ev.preventDefault();
    open(url.href);
  });

  window.addEventListener("popstate", function (ev) {
    var st = ev.state;
    if (st && typeof st.slFrame === "string") { if (!frame && home) build(st.slFrame); }
    else if (frame) close();
  });

  window.SamadhiListen = {
    isOpen: function () { return !!frame; },
    // Open a page of the site in the reading frame (used by the tarot opening), or normally if it can't be framed.
    go: function (href) {
      var u; try { u = new URL(href, location.href); } catch (e) { return; }
      if (skip(u) || u.pathname === "/music" || samePage(u)) { location.href = u.href; return; }
      open(u.href);
    },
    // Back to the page underneath (the music page), as a new step in the history.
    closeHome: function () { if (!frame) return; var to = home; close(); if (to) history.pushState(null, "", to); },
    toMusic: function (href) {
      var u; try { u = new URL(href, location.href); } catch (e) { return; }
      var under = home ? new URL(home) : null;
      if (under && under.pathname === "/music" && !u.search) {
        window.SamadhiListen.closeHome();
        if (u.hash === "#player") { var b = document.querySelector("[data-sp-open]"); if (b) b.click(); }
        return;
      }
      location.href = u.href;
    }
  };
})();
