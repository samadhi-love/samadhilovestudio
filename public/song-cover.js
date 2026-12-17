// Animated song cover for the Book of Songs. Never creates audio paths: reads an analyser supplied by the player.
(function (G) {
  "use strict";
  var DEFAULT = "/images/song-default.svg", NS = "http://www.w3.org/2000/svg", NBARS = 10;
  var safeUrl = function (u) { return typeof u === "string" && /^\/media\/[A-Za-z0-9._\-\/]+$/.test(u) && u.indexOf("..") < 0 ? u : ""; };

  function motionQuery() { try { return G.matchMedia ? G.matchMedia("(prefers-reduced-motion: reduce)") : null; } catch (e) { return null; } }
  function conn() { return (G.navigator && (navigator.connection || navigator.mozConnection || navigator.webkitConnection)) || null; }
  function lowData() { var c = conn(); return !!(c && (c.saveData || /^(slow-2g|2g|3g)$/.test(c.effectiveType || ""))); }
  function el(tag, attrs, ns) { var n = ns ? document.createElementNS(NS, tag) : document.createElement(tag); for (var k in attrs) n.setAttribute(k, attrs[k]); return n; }
  function isDefault(src) { return !src || src.indexOf(DEFAULT) >= 0 || /song-default\.(svg|png)$/.test(src); }

  function buildArt() {
    var svg = el("svg", { viewBox: "0 0 400 400", class: "sc-art", "aria-hidden": "true", focusable: "false", preserveAspectRatio: "xMidYMid slice" }, 1);
    svg.innerHTML = '<defs><radialGradient id="scg" cx="50%" cy="45%" r="65%"><stop offset="0" stop-color="#3a2c14"/><stop offset=".6" stop-color="#16120b"/><stop offset="1" stop-color="#0b0906"/></radialGradient>' +
      '<linearGradient id="scau" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1c2"/><stop offset=".5" stop-color="#f2c46d"/><stop offset="1" stop-color="#b47a26"/></linearGradient>' +
      '<radialGradient id="scglow"><stop offset="0" stop-color="#f2c46d" stop-opacity=".7"/><stop offset="1" stop-color="#f2c46d" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="400" height="400" fill="url(#scg)"/>' +
      '<g class="sc-flower"><g fill="none" stroke="#f2c46d" stroke-opacity=".5" stroke-width="1.2" transform="translate(200 190)"><circle r="150" stroke-dasharray="2 5"/><circle r="120"/>' +
      '<circle r="60"/><circle cx="60" r="60"/><circle cx="-60" r="60"/><circle cx="30" cy="52" r="60"/><circle cx="-30" cy="52" r="60"/><circle cx="30" cy="-52" r="60"/><circle cx="-30" cy="-52" r="60"/></g></g>' +
      '<circle class="sc-glow" cx="200" cy="185" r="95" fill="url(#scglow)"/>' +
      '<g class="sc-note" transform="translate(200 190)" fill="url(#scau)" stroke="#6b3e1e" stroke-width="1.5"><path d="M-18 40V-50l58-12v82" fill="none" stroke="url(#scau)" stroke-width="9" stroke-linejoin="round"/>' +
      '<ellipse cx="-34" cy="42" rx="20" ry="15" transform="rotate(-20 -34 42)"/><ellipse cx="24" cy="22" rx="20" ry="15" transform="rotate(-20 24 22)"/></g>';
    return svg;
  }

  function Controller(figure, opts) {
    if (!(this instanceof Controller)) return new Controller(figure, opts);
    opts = opts || {};
    this.fig = figure; this.audio = opts.audio || null; this.getAnalyser = typeof opts.getAnalyser === "function" ? opts.getAnalyser : null;
    this.img = figure && figure.querySelector("img[data-bk-cover]");
    this.song = null; this.playing = false; this.raf = 0; this.t0 = 0; this.angle = 0; this.buf = null; this.analyser = null;
    this.mq = motionQuery(); this.dead = false;
    if (!figure || !this.img) { this.dead = true; return; }
    figure.classList.add("sc-host");
    this.stage = el("div", { class: "sc-stage", "aria-hidden": "true", hidden: "" });
    figure.appendChild(this.stage);
    var self = this;
    this._env = function () { self._render(); };
    this._vis = function () { self._apply(); };
    if (this.mq) { this.mq.addEventListener ? this.mq.addEventListener("change", this._env) : this.mq.addListener && this.mq.addListener(this._env); }
    var c = conn(); if (c && c.addEventListener) c.addEventListener("change", this._env);
    document.addEventListener("visibilitychange", this._vis);
    if (this.audio) { this._a = function () { self.sync(!self.audio.paused); }; ["play", "playing", "pause", "ended", "emptied"].forEach(function (e) { self.audio.addEventListener(e, self._a); }); }
  }
  var P = Controller.prototype;
  P.reduced = function () { return !!(this.mq && this.mq.matches); };

  P._clear = function () {
    this._stop();
    if (this.video) { try { this.video.pause(); this.video.removeAttribute("src"); this.video.load(); } catch (e) {} this.video = null; }
    while (this.stage.firstChild) this.stage.removeChild(this.stage.firstChild);
    this.flower = this.glow = this.bars = null; this.stage.hidden = true;
  };

  P._render = function () {
    if (this.dead) return;
    this._clear();
    var s = this.song; if (!s) return;
    var ac = s.animatedCover && typeof s.animatedCover === "object" ? s.animatedCover : null;
    var vid = ac && safeUrl(ac.video), poster = ac && safeUrl(ac.poster);
    var still = this.reduced() || lowData();
    if (vid || poster) {
      if (poster) this.stage.appendChild(el("img", { class: "sc-poster", src: poster, alt: "", decoding: "async" }));
      if (vid && !still) {
        var v = el("video", { class: "sc-video", muted: "", playsinline: "", "webkit-playsinline": "", loop: "", preload: "none", disablepictureinpicture: "", disableremoteplayback: "", tabindex: "-1", "aria-hidden": "true" });
        v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.controls = false;
        if (poster) v.poster = poster;
        v.src = vid; this.video = v; this.stage.appendChild(v);
      }
    } else if (isDefault(s.cover)) {
      var art = buildArt(); this.flower = art.querySelector(".sc-flower"); this.glow = art.querySelector(".sc-glow"); this.stage.appendChild(art);
    } else if (safeUrl(s.cover)) {
      // Samadhi (Dec 17): a still picture comes alive while its song plays: a slow drift and a soft passing light.
      this.stage.appendChild(el("img", { class: "sc-drift", src: s.cover, alt: "", decoding: "async" }));
      this.stage.appendChild(el("span", { class: "sc-shine" }));
    }
    // Bars over default art or custom stills only; a moving clip speaks for itself.
    if (!this.video) {
      var wrap = el("div", { class: "sc-bars" + (this.flower ? "" : " sc-bars-custom") }); this.bars = [];
      for (var i = 0; i < NBARS; i++) { var b = el("span", { class: "sc-bar" }); wrap.appendChild(b); this.bars.push(b); }
      if (this.reduced()) wrap.setAttribute("data-still", "");
      this.stage.appendChild(wrap);
    }
    this.stage.hidden = !this.stage.firstChild;
    this._apply();
  };

  P._active = function () { return this.playing && !document.hidden && !!this.song; };

  P._apply = function () {
    if (this.dead) return;
    var on = this._active();
    this.fig.classList.toggle("is-playing", on && !this.reduced() && !lowData());
    if (this.video) {
      if (on) { this.video.classList.add("is-on"); var p; try { p = this.video.play(); } catch (e) {} if (p && p.catch) p.catch(function () {}); }
      else { try { this.video.pause(); } catch (e) {} }
    }
    if (on && !this.reduced() && !lowData() && (this.flower || this.bars)) this._start(); else { this._stop(); }
  };

  P._start = function () {
    if (this.raf) return;
    var self = this; this.t0 = 0;
    if (!this.analyser && this.getAnalyser && this.bars) { try { var a = this.getAnalyser(); if (a && a.getByteFrequencyData) { this.analyser = a; this.buf = new Uint8Array(a.frequencyBinCount); } } catch (e) { this.analyser = null; } }
    var tick = function (t) {
      self.raf = 0;
      if (!self._active() || self.reduced() || lowData()) return self._stop();
      var dt = self.t0 ? Math.min(100, t - self.t0) : 16; self.t0 = t;
      if (self.flower) { self.angle = (self.angle + dt * 0.004) % 360; self.flower.style.transform = "rotate(" + self.angle.toFixed(2) + "deg)"; }
      if (self.glow) self.glow.style.opacity = (0.38 + Math.sin(t / 2400) * 0.12).toFixed(3);
      if (self.bars && self.analyser) {
        try {
          self.analyser.getByteFrequencyData(self.buf);
          var n = self.buf.length, usable = Math.max(NBARS, Math.floor(n * 0.6));
          for (var i = 0; i < NBARS; i++) {
            var a0 = Math.floor(Math.pow(i / NBARS, 2) * usable), a1 = Math.max(a0 + 1, Math.floor(Math.pow((i + 1) / NBARS, 2) * usable)), sum = 0;
            for (var k = a0; k < a1 && k < n; k++) sum += self.buf[k];
            var v = sum / ((a1 - a0) * 255);
            self.bars[i].style.transform = "scaleY(" + Math.max(0.06, Math.min(1, v)).toFixed(3) + ")";
          }
        } catch (e) { self.analyser = null; self._resetBars(); }
      }
      self.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  };

  P._resetBars = function () { if (this.bars) this.bars.forEach(function (b) { b.style.transform = ""; }); };
  P._stop = function () { if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; this.t0 = 0; if (this.glow) this.glow.style.opacity = ""; this._resetBars(); };

  P.setSong = function (song) {
    if (this.dead) return;
    this.playing = false;
    this.song = song && typeof song === "object" ? song : null;
    this._render();
  };
  P.sync = function (playing) { if (this.dead) return; this.playing = !!playing; this._apply(); };
  P.destroy = function () {
    if (this.dead) return;
    this._clear(); this.dead = true;
    if (this.mq) { this.mq.removeEventListener ? this.mq.removeEventListener("change", this._env) : this.mq.removeListener && this.mq.removeListener(this._env); }
    var c = conn(); if (c && c.removeEventListener) c.removeEventListener("change", this._env);
    document.removeEventListener("visibilitychange", this._vis);
    var self = this; if (this.audio && this._a) ["play", "playing", "pause", "ended", "emptied"].forEach(function (e) { self.audio.removeEventListener(e, self._a); });
    if (this.stage.parentNode) this.stage.parentNode.removeChild(this.stage);
    this.fig.classList.remove("sc-host", "is-playing");
    this.analyser = this.buf = null;
  };

  G.SamadhiSongCover = { Controller: Controller };
})(window);
