// The Well of Wisdom (Samadhi, Dec 15, 2026): the moving scene, drawing without repeats, Daily Wisdom,
// the gallery, favourites, narration, nature sounds, downloadable pictures and sharing.
// Everything a visitor chooses (language, favourites, what they have drawn) stays in their own browser.
(() => {
  const root = document.querySelector("[data-ww]");
  if (!root) return;
  let data = { wisdom: [] };
  try { data = JSON.parse(document.getElementById("ww-data").textContent); } catch {}
  const list = data.wisdom || [];
  const byId = new Map(list.map((x) => [x.id, x]));
  const $ = (s, el = root) => el.querySelector(s);
  const $$ = (s, el = root) => [...el.querySelectorAll(s)];
  const store = {
    get(k, d) { try { const v = localStorage.getItem("ww-" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("ww-" + k, JSON.stringify(v)); } catch {} },
  };
  const esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  // ---------- language ----------
  let lang = store.get("lang", "both");
  function setLang(l) {
    lang = ["en", "ar", "both"].includes(l) ? l : "both";
    root.dataset.lang = lang; store.set("lang", lang);
    $$("[data-ww-lang]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.wwLang === lang)));
  }
  $$("[data-ww-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.wwLang)));
  setLang(lang);

  // ---------- calm mode (no motion) ----------
  const prefersCalm = matchMedia("(prefers-reduced-motion: reduce)");
  let calm = store.get("calm", prefersCalm.matches);
  function setCalm(v) {
    calm = Boolean(v); root.classList.toggle("ww-calm", calm); store.set("calm", calm);
    const b = $("[data-ww-calm]"); if (b) b.setAttribute("aria-pressed", String(calm));
  }
  $("[data-ww-calm]")?.addEventListener("click", () => setCalm(!calm));
  setCalm(calm);

  // ---------- the scene: cover the frame, keep the well in view, sharp pictures on big screens ----------
  const viewport = $("[data-ww-viewport]"), stage = $("[data-ww-stage]");
  const WELL_X = 1265 / 2560;
  let upgraded = false;
  function fit() {
    const vw = viewport.clientWidth, vh = viewport.clientHeight;
    let w = Math.max(vw, vh * 16 / 9), h = w * 9 / 16;
    if (h < vh) { h = vh; w = h * 16 / 9; }
    let left = vw / 2 - w * WELL_X;
    left = Math.min(0, Math.max(vw - w, left));
    Object.assign(stage.style, { width: w + "px", height: h + "px", left: left + "px", top: (vh - h) / 2 + "px" });
    if (!upgraded && w * (window.devicePixelRatio || 1) > 1700) {
      upgraded = true;
      $$("img[data-lg]", stage).forEach((img) => { const big = new Image(); big.decoding = "async"; big.onload = () => { img.src = big.src; }; big.src = img.dataset.lg; });
    }
    sizeRipples();
  }
  new ResizeObserver(fit).observe(viewport);

  // ---------- ripples on the water ----------
  const rc = $("[data-ww-ripples]"), rg = rc?.getContext("2d");
  let rings = [], rafOn = false;
  function sizeRipples() {
    if (!rc) return;
    const r = rc.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
    rc.width = Math.max(1, Math.round(r.width * d)); rc.height = Math.max(1, Math.round(r.height * d));
  }
  function ripple(x = 0.5, y = 0.5, strength = 1) {
    if (calm || !rg) return;
    for (let k = 0; k < (strength > 1 ? 4 : 2); k++) rings.push({ x, y, r: 0, born: performance.now() + k * 260, life: 2600 + strength * 600, s: strength });
    if (!rafOn) { rafOn = true; requestAnimationFrame(drawRipples); }
  }
  function drawRipples(now) {
    const w = rc.width, h = rc.height;
    rg.clearRect(0, 0, w, h);
    rg.save(); rg.beginPath(); rg.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); rg.clip();
    rings = rings.filter((q) => now - q.born < q.life);
    for (const q of rings) {
      const t = (now - q.born) / q.life;
      if (t < 0) continue;
      const rx = t * w * 0.55 * q.s, ry = rx * (h / w) * 1.05;
      rg.strokeStyle = `rgba(255, 246, 220, ${(1 - t) * 0.55})`; rg.lineWidth = Math.max(1, w / 260) * (1 - t * 0.5);
      rg.beginPath(); rg.ellipse(q.x * w, q.y * h, rx, ry, 0, 0, Math.PI * 2); rg.stroke();
    }
    rg.restore();
    if (rings.length) requestAnimationFrame(drawRipples); else { rafOn = false; rg.clearRect(0, 0, w, h); }
  }
  // A drop now and then, as if from the olive tree.
  (function idle() {
    setTimeout(() => { if (!document.hidden) ripple(0.3 + Math.random() * 0.4, 0.35 + Math.random() * 0.3, 0.6); idle(); }, 3500 + Math.random() * 4000);
  })();

  // ---------- the bucket ----------
  const rig = $("[data-ww-bucket]"), rope = $("[data-ww-rope]"), bucket = $(".ww-bucket-img", rig || root);
  const REST = 637 / 922, ROPE_END = 688 / 922; // the bucket's top and the rope's end, as a share of the rig's height
  function setBucket(dy) { // dy: how far down, as a share of the rig's height (negative = up)
    if (!rig) return;
    bucket.style.top = ((REST + dy) * 100).toFixed(3) + "%";
    rope.style.height = ((ROPE_END + dy) * 100).toFixed(3) + "%";
  }
  setBucket(0);
  const ease = (t) => 0.5 - Math.cos(Math.PI * t) / 2;
  function tween(from, to, ms) {
    return new Promise((done) => {
      const t0 = performance.now();
      (function step(now) { const t = Math.min(1, (now - t0) / ms); setBucket(from + (to - from) * ease(t)); t < 1 ? requestAnimationFrame(step) : done(); })(t0);
    });
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function lowerAndRaise() {
    if (calm) { ripple(0.5, 0.5, 1.6); return; }
    await tween(0, 0.19, 1100);
    ripple(0.52, 0.45, 1.8);
    await wait(450);
    await tween(0.19, -0.06, 1300);
    await tween(-0.06, 0, 500);
  }

  // ---------- drawing without repeats ----------
  function nextId() {
    let seen = store.get("seen", []).filter((id) => byId.has(id));
    let left = list.filter((x) => !seen.includes(x.id));
    let restarted = false;
    if (!left.length) { seen = []; left = list.slice(); restarted = true; }
    const pick = left[Math.floor(Math.random() * left.length)];
    seen.push(pick.id); store.set("seen", seen);
    return { id: pick.id, restarted };
  }
  const reveal = $("[data-ww-reveal]");
  let drawing = false;
  $("[data-ww-draw]")?.addEventListener("click", async () => {
    if (drawing || !list.length) return;
    drawing = true; root.classList.add("ww-drawing");
    const { id, restarted } = nextId();
    await lowerAndRaise();
    show(id, { note: restarted ? "You have drawn every word of wisdom. The well begins again. · لقد استقيتَ كل الحِكم، وتبدأ البئر من جديد." : "" });
    root.classList.remove("ww-drawing"); drawing = false;
  });

  // ---------- one card (the same shape the server writes) ----------
  function cardHtml(x) {
    const t = x.title || {}, q = x.quote || {}, i = x.interpretation || {}, r = x.reflection || {}, a = x.art || {};
    const words = `<div class="ww-words">${t.en ? `<p class="ww-title" data-l="en">${esc(t.en)}</p>` : ""}${t.ar ? `<p class="ww-title ww-ar" data-l="ar" lang="ar" dir="rtl">${esc(t.ar)}</p>` : ""}${q.en ? `<blockquote class="ww-quote" data-l="en">“${esc(q.en)}”</blockquote>` : ""}${q.ar ? `<blockquote class="ww-quote ww-ar" data-l="ar" lang="ar" dir="rtl">«${esc(q.ar)}»</blockquote>` : ""}<p class="ww-sign">— ${esc(x.signature || "Samadhi")}</p></div>`;
    const art = a.landscape || a.portrait
      ? `<div class="ww-art"><picture>${a.portrait ? `<source media="(max-width: 700px)" srcset="${esc(a.portrait)}">` : ""}<img src="${esc(a.landscape || a.portrait)}" alt="" decoding="async"></picture><div class="ww-shade" aria-hidden="true"></div>${words}</div>`
      : `<div class="ww-art ww-art-empty">${words}</div>`;
    const rel = (x.related || []).map((id) => byId.get(id)).filter(Boolean);
    return `<article class="ww-card" data-ww-card="${esc(x.id)}">${art}<div class="ww-body">
${i.en ? `<p class="ww-meaning" data-l="en">${esc(i.en)}</p>` : ""}${i.ar ? `<p class="ww-meaning ww-ar" data-l="ar" lang="ar" dir="rtl">${esc(i.ar)}</p>` : ""}
${r.en || r.ar ? `<div class="ww-reflect"><p class="ww-label"><span data-l="en">A question to sit with</span><span class="ww-dot" data-l="both" aria-hidden="true"> · </span><span data-l="ar" lang="ar" dir="rtl">سؤال للتأمّل</span></p>${r.en ? `<p data-l="en">${esc(r.en)}</p>` : ""}${r.ar ? `<p class="ww-ar" data-l="ar" lang="ar" dir="rtl">${esc(r.ar)}</p>` : ""}</div>` : ""}
<div class="ww-actions" data-ww-actions><button type="button" class="ww-act" data-ww-fav aria-pressed="false"><span aria-hidden="true">♡</span> <span class="ww-fav-label">Keep</span></button>
${x.narration?.en ? `<button type="button" class="ww-act" data-ww-listen="${esc(x.narration.en)}" data-l="en">▶ Listen</button>` : ""}${x.narration?.ar ? `<button type="button" class="ww-act" data-ww-listen="${esc(x.narration.ar)}" data-l="ar" lang="ar">▶ استمع</button>` : ""}
<button type="button" class="ww-act" data-ww-download="wide">⤓ Picture (wide)</button><button type="button" class="ww-act" data-ww-download="story">⤓ Picture (phone)</button>
<button type="button" class="ww-act" data-ww-share>Share</button><a class="ww-act" href="${esc(x.url)}">Link</a></div>
${rel.length ? `<div class="ww-related"><p class="ww-label"><span data-l="en">Related wisdom</span><span class="ww-dot" data-l="both" aria-hidden="true"> · </span><span data-l="ar" lang="ar" dir="rtl">حكمة قريبة</span></p><ul>${rel.map((y) => `<li><a href="${esc(y.url)}" data-ww-open="${esc(y.id)}"><span data-l="en">${esc(y.title?.en || y.quote?.en || y.id)}</span><span data-l="ar" lang="ar" dir="rtl">${esc(y.title?.ar || y.quote?.ar || "")}</span></a></li>`).join("")}</ul></div>` : ""}
</div></article>`;
  }
  function show(id, { note = "", scroll = true } = {}) {
    const x = byId.get(id);
    if (!x) return;
    reveal.innerHTML = (note ? `<p class="ww-note">${esc(note)}</p>` : "") + cardHtml(x);
    reveal.classList.remove("ww-in"); void reveal.offsetWidth; reveal.classList.add("ww-in");
    markFavs();
    try { history.replaceState(null, "", x.url); } catch {}
    if (scroll) reveal.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    reveal.focus({ preventScroll: true });
  }
  if (data.selected) { const seen = store.get("seen", []); if (!seen.includes(data.selected)) { seen.push(data.selected); store.set("seen", seen); } reveal.classList.add("ww-in"); }

  // ---------- favourites ----------
  let favs = new Set(store.get("favs", []));
  function markFavs() {
    $$("[data-ww-card]").forEach((card) => {
      const on = favs.has(card.dataset.wwCard), b = $("[data-ww-fav]", card);
      if (!b) return;
      b.setAttribute("aria-pressed", String(on));
      b.firstElementChild.textContent = on ? "♥" : "♡";
      $(".ww-fav-label", b).textContent = on ? "Kept" : "Keep";
    });
    $$("[data-ww-tile]").forEach((t) => t.classList.toggle("ww-kept", favs.has(t.dataset.wwTile)));
  }
  markFavs();

  // ---------- narration ----------
  const voice = new Audio(); voice.preload = "none";
  let voiceBtn = null;
  voice.addEventListener("ended", () => { if (voiceBtn) voiceBtn.textContent = voiceBtn.textContent.replace("❚❚", "▶"); voiceBtn = null; });
  function listen(btn) {
    if (voiceBtn === btn && !voice.paused) { voice.pause(); btn.textContent = btn.textContent.replace("❚❚", "▶"); voiceBtn = null; return; }
    if (voiceBtn) voiceBtn.textContent = voiceBtn.textContent.replace("❚❚", "▶");
    voice.src = btn.dataset.wwListen; voice.play().catch(() => {}); voiceBtn = btn;
    btn.textContent = btn.textContent.replace("▶", "❚❚");
  }

  // ---------- nature sounds and music (off until the visitor turns them on) ----------
  let actx = null;
  const loops = {};
  async function toggleSound(kind, btn) {
    const on = btn.getAttribute("aria-pressed") !== "true";
    btn.setAttribute("aria-pressed", String(on));
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    await actx.resume().catch(() => {});
    const L = loops[kind] || (loops[kind] = { gain: actx.createGain(), src: null, buf: null });
    if (on) {
      try {
        if (!L.buf) L.buf = await actx.decodeAudioData(await (await fetch(`/sounds/well/${kind === "music" ? "meditation" : "nature"}-loop.mp3`)).arrayBuffer());
      } catch { btn.setAttribute("aria-pressed", "false"); return; }
      L.gain.connect(actx.destination);
      L.src = actx.createBufferSource(); L.src.buffer = L.buf; L.src.loop = true;
      L.src.loopStart = 0.06; L.src.loopEnd = Math.max(0.1, L.buf.duration - 0.06); // skip the silent padding MP3 adds, so it loops without a gap
      L.src.connect(L.gain);
      const t = actx.currentTime; L.gain.gain.setValueAtTime(0, t); L.gain.gain.linearRampToValueAtTime(kind === "music" ? 0.5 : 0.6, t + 2);
      L.src.start(0, 0.06);
    } else if (L.src) {
      const t = actx.currentTime, src = L.src; L.src = null;
      L.gain.gain.cancelScheduledValues(t); L.gain.gain.setValueAtTime(L.gain.gain.value, t); L.gain.gain.linearRampToValueAtTime(0, t + 1.2);
      setTimeout(() => { try { src.stop(); } catch {} }, 1300);
    }
  }
  $$("[data-ww-sound]").forEach((b) => b.addEventListener("click", () => toggleSound(b.dataset.wwSound, b)));

  // ---------- the picture to download: the artwork with the words set over it ----------
  const loadImg = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
  function wrap(g, text, maxW) {
    const out = [];
    for (const para of String(text).split("\n")) {
      let line = "";
      for (const word of para.split(/\s+/)) { const test = line ? line + " " + word : word; if (line && g.measureText(test).width > maxW) { out.push(line); line = word; } else line = test; }
      if (line) out.push(line);
    }
    return out;
  }
  async function download(x, shape) {
    const [W, H] = shape === "story" ? [1080, 1920] : [1920, 1080];
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d");
    await Promise.all(["600 40px Cinzel", "40px Amiri", "700 40px Amiri"].map((f) => document.fonts?.load(f).catch(() => {})));
    const src = shape === "story" ? x.art?.portrait || x.art?.landscape : x.art?.landscape || x.art?.portrait;
    g.fillStyle = "#14110c"; g.fillRect(0, 0, W, H);
    if (src) { try { const im = await loadImg(src); const k = Math.max(W / im.width, H / im.height); g.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k); } catch {} }
    const shadeH = H * (shape === "story" ? 0.5 : 0.62);
    const grad = g.createLinearGradient(0, 0, 0, shadeH); grad.addColorStop(0, "rgba(8,7,5,0.72)"); grad.addColorStop(0.7, "rgba(8,7,5,0.35)"); grad.addColorStop(1, "rgba(8,7,5,0)");
    g.fillStyle = grad; g.fillRect(0, 0, W, shadeH);
    const maxW = W * (shape === "story" ? 0.84 : 0.7);
    let y = H * (shape === "story" ? 0.085 : 0.08);
    g.textAlign = "center"; g.textBaseline = "top"; g.shadowColor = "rgba(0,0,0,0.55)"; g.shadowBlur = 12;
    const block = (text, font, size, color, rtl, gap = 1.35) => {
      if (!text) return;
      g.font = `${font.replace("SIZE", size)}`; g.fillStyle = color; g.direction = rtl ? "rtl" : "ltr";
      for (const line of wrap(g, text, maxW)) { g.fillText(line, W / 2, y); y += size * gap; }
      y += size * 0.35;
    };
    const base = shape === "story" ? 54 : 50;
    const showEn = lang !== "ar", showAr = lang !== "en";
    if (showEn && x.title?.en) block(x.title.en.toUpperCase(), "600 SIZEpx Cinzel, Georgia, serif", base * 0.5, "#f2c46d", false);
    if (showAr && x.title?.ar) block(x.title.ar, "700 SIZEpx Amiri, 'Noto Naskh Arabic', serif", base * 0.62, "#f2c46d", true);
    if (showEn && x.quote?.en) block(`“${x.quote.en}”`, "500 SIZEpx Cinzel, Georgia, serif", lang === "both" ? base * 0.92 : base * 1.1, "#fff6e2", false, 1.3);
    if (showAr && x.quote?.ar) block(`«${x.quote.ar}»`, "400 SIZEpx Amiri, 'Noto Naskh Arabic', serif", lang === "both" ? base * 1.02 : base * 1.2, "#fff6e2", true, 1.45);
    block(`— ${x.signature || "Samadhi"}`, "600 SIZEpx Cinzel, Georgia, serif", base * 0.5, "#f2c46d", false);
    g.shadowBlur = 0; g.font = `500 ${Math.round(base * 0.36)}px Cinzel, Georgia, serif`; g.fillStyle = "rgba(255,246,226,0.85)"; g.direction = "ltr";
    g.fillText("samadhi-love.com", W / 2, H - base * 1.1);
    const blob = await new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.92));
    const name = `wisdom-${x.id.toLowerCase()}-${shape === "story" ? "phone" : "wide"}.jpg`;
    const file = new File([blob], name, { type: "image/jpeg" });
    if (/iPhone|iPad|Android/i.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (err) { if (err.name === "AbortError") return; }
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }

  // ---------- sharing ----------
  function toast(html) {
    let t = $(".ww-toast");
    if (!t) { t = document.createElement("div"); t.className = "ww-toast"; t.setAttribute("role", "status"); root.append(t); }
    t.innerHTML = html; t.hidden = false;
    clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 9000);
  }
  async function share(x) {
    const url = new URL(x.url, location.origin).href;
    const text = lang === "ar" ? x.quote?.ar || x.quote?.en : x.quote?.en || x.quote?.ar;
    const title = x.title?.en || "The Well of Wisdom";
    if (navigator.share) { try { await navigator.share({ title, text: `“${text}” — ${x.signature || "Samadhi"}`, url }); return; } catch (err) { if (err.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(url); } catch {}
    const u = encodeURIComponent(url), q = encodeURIComponent(`“${text}” — ${x.signature || "Samadhi"}`);
    toast(`Link copied. Share it on: <a href="https://wa.me/?text=${q}%20${u}" target="_blank" rel="noopener">WhatsApp</a> · <a href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener">Facebook</a> · <a href="https://x.com/intent/post?text=${q}&url=${u}" target="_blank" rel="noopener">X</a>`);
  }

  // ---------- one listener for every card on the page ----------
  root.addEventListener("click", (ev) => {
    const open = ev.target.closest("[data-ww-open]");
    if (open && byId.has(open.dataset.wwOpen)) { ev.preventDefault(); show(open.dataset.wwOpen); return; }
    const card = ev.target.closest("[data-ww-card]");
    if (!card) return;
    const x = byId.get(card.dataset.wwCard);
    if (!x) return;
    const fav = ev.target.closest("[data-ww-fav]");
    if (fav) { favs.has(x.id) ? favs.delete(x.id) : favs.add(x.id); store.set("favs", [...favs]); markFavs(); filter(); return; }
    const lis = ev.target.closest("[data-ww-listen]"); if (lis) return listen(lis);
    const dl = ev.target.closest("[data-ww-download]"); if (dl) { dl.disabled = true; download(x, dl.dataset.wwDownload).finally(() => { dl.disabled = false; }); return; }
    if (ev.target.closest("[data-ww-share]")) share(x);
  });

  // ---------- the gallery: search, categories, kept ----------
  const search = $("[data-ww-search]");
  let cat = "", onlyFavs = false;
  function filter() {
    const words = (search?.value || "").toLowerCase().trim().split(/\s+/).filter(Boolean);
    let shown = 0;
    $$("[data-ww-tile]").forEach((t) => {
      const ok = (!cat || t.dataset.cat === cat) && (!onlyFavs || favs.has(t.dataset.wwTile)) && words.every((w) => t.dataset.text.includes(w));
      t.hidden = !ok; if (ok) shown++;
    });
    const none = $("[data-ww-none]"); if (none) none.hidden = shown > 0;
  }
  search?.addEventListener("input", filter);
  $$("[data-ww-cat]").forEach((b) => b.addEventListener("click", () => {
    cat = b.dataset.wwCat; $$("[data-ww-cat]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); filter();
  }));
  $("[data-ww-favs]")?.addEventListener("click", (ev) => { onlyFavs = !onlyFavs; ev.currentTarget.setAttribute("aria-pressed", String(onlyFavs)); filter(); });
})();
