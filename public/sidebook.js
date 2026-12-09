// The Side Book on the home page (Samadhi, Dec 2026).
// Small book: turn its pages with the arrows, a swipe or the arrow keys; the contents page jumps to a family.
// "Open the book": a crack of gold light runs down the family cards, the cards part like stone doors to the
// left and right, and a large book rises from the light. Closing reverses it. Phones: the book rises from a
// gold light that fills the screen. Reduced motion: a simple fade. Without this script the small book still
// shows its contents page with working links.
(function (run) { run(); document.addEventListener("samadhi:page", run); })(function () {
  const small = document.querySelector("[data-sidebook]");
  if (!small) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // One page-turning engine for both books.
  function pager(root, onChange) {
    const spreads = [...root.querySelectorAll("[data-sb-spread]")];
    const prev = root.querySelector("[data-sb-prev]");
    const next = root.querySelector("[data-sb-next]");
    let at = 0, busy = false;
    function show(i, dir) {
      if (busy || i === at || i < 0 || i >= spreads.length) return;
      const from = spreads[at], to = spreads[i];
      const done = () => {
        from.hidden = true; from.classList.remove("sb-out-next", "sb-out-prev");
        to.hidden = false; to.classList.add(dir > 0 ? "sb-in-next" : "sb-in-prev");
        setTimeout(() => to.classList.remove("sb-in-next", "sb-in-prev"), 420);
        at = i; busy = false; sync();
      };
      if (still) return done();
      busy = true;
      from.classList.add(dir > 0 ? "sb-out-next" : "sb-out-prev");
      setTimeout(done, 380);
    }
    function sync() { prev.disabled = at === 0; next.disabled = at === spreads.length - 1; if (onChange) onChange(at); }
    function go(i) { // jump without animation (used when the big book opens on the small book's page)
      spreads.forEach((s, k) => { s.hidden = k !== i; }); at = i; sync();
    }
    prev.addEventListener("click", () => show(at - 1, -1));
    next.addEventListener("click", () => show(at + 1, 1));
    root.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowRight") { ev.preventDefault(); show(at + 1, 1); }
      if (ev.key === "ArrowLeft") { ev.preventDefault(); show(at - 1, -1); }
    });
    root.querySelectorAll("[data-sb-go]").forEach((a) => a.addEventListener("click", (ev) => { ev.preventDefault(); show(Number(a.dataset.sbGo), 1); }));
    let x0 = null;
    root.addEventListener("touchstart", (ev) => { x0 = ev.touches[0].clientX; }, { passive: true });
    root.addEventListener("touchend", (ev) => {
      if (x0 === null) return;
      const dx = ev.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) show(at + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
    sync();
    return { go, get at() { return at; } };
  }

  const smallPager = pager(small);
  small.classList.add("sb-ready");

  // ---- The large book and the opening ----
  const grid = small.closest(".family-grid");
  const wrap = grid && grid.parentElement;
  if (!grid || !wrap) return;
  const stage = document.createElement("div");
  stage.className = "sb-stage";
  stage.hidden = true;
  stage.setAttribute("role", "dialog");
  stage.setAttribute("aria-modal", "true");
  stage.setAttribute("aria-label", "The Book of the Library of Light");
  stage.innerHTML = `<div class="sb-light" aria-hidden="true"></div><div class="sb-big sidebook-big">
<button type="button" class="sb-close" data-sb-close aria-label="Close the book">&times;</button>
<div class="sb-find"><input type="search" data-sb-find placeholder="Search the book, such as chakra or Sanat Kumara" aria-label="Search every teaching in the book" autocomplete="off" spellcheck="false"></div>
<div class="sb-book">${small.querySelector(".sb-book").innerHTML}<section class="sb-spread sb-results" data-sb-results hidden><div class="sb-page sb-left"><p class="sb-folio">Search</p><span class="sb-orn" aria-hidden="true"></span><h3 class="sb-fam" data-sb-q></h3><p class="sb-count" data-sb-qn aria-live="polite"></p>${small.hasAttribute("data-sb-guide") ? '<a class="sb-ask" data-sb-ask href="/guide">Ask the guide instead</a>' : ""}</div><div class="sb-page sb-right"><p class="sb-head">Found in the book</p><ul class="sb-list sb-hits" data-sb-hits></ul></div></section></div>
<div class="sb-nav"><button type="button" class="sb-turn" data-sb-prev aria-label="Previous page">&#8249;</button><span class="sb-where" aria-live="polite"></span><button type="button" class="sb-turn" data-sb-next aria-label="Next page">&#8250;</button></div></div>`;
  const crack = document.createElement("div");
  crack.className = "sb-crack"; crack.setAttribute("aria-hidden", "true"); crack.hidden = true;
  wrap.append(stage, crack);
  wrap.classList.add("sb-wrap");
  const big = stage.querySelector(".sb-big");
  const where = big.querySelector(".sb-where");
  const bigPager = pager(big, (i) => {
    const name = big.querySelectorAll("[data-sb-spread]")[i].querySelector(".sb-fam");
    where.textContent = i === 0 ? "Contents" : `${i} of ${big.querySelectorAll("[data-sb-spread]").length - 1}${name ? " · " + name.textContent : ""}`;
  });

  // Search the book (like the Glossary): every teaching by name, with its family and tab, across all pages.
  const findBox = big.querySelector("[data-sb-find]");
  const results = big.querySelector("[data-sb-results]");
  const hits = big.querySelector("[data-sb-hits]");
  const index = [];
  big.querySelectorAll("[data-sb-spread]").forEach((spread) => {
    const fam = spread.querySelector(".sb-fam");
    spread.querySelectorAll(".sb-tab").forEach((tab) => {
      const tabName = tab.firstElementChild.firstChild.textContent.trim();
      tab.querySelectorAll("[data-sb-teach]").forEach((a) => index.push({ title: a.textContent, href: a.getAttribute("href"), where: `${fam ? fam.textContent : ""} · ${tabName}` }));
    });
  });
  const fold = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  let searching = false, before = 0;
  function search() {
    const q = findBox.value.trim();
    if (q.length < 2) {
      if (searching) { searching = false; results.hidden = true; bigPager.go(before); }
      return;
    }
    if (!searching) { searching = true; before = bigPager.at; big.querySelectorAll("[data-sb-spread]").forEach((s) => { s.hidden = true; }); results.hidden = false; where.textContent = "Search"; }
    const words = fold(q).split(/\s+/);
    const found = index.filter((t) => { const h = fold(t.title + " " + t.where); return words.every((w) => h.includes(w)); });
    big.querySelector("[data-sb-q]").textContent = `“${q}”`;
    big.querySelector("[data-sb-qn]").textContent = found.length ? `${found.length} teaching${found.length === 1 ? "" : "s"} found` : "Nothing found yet. Try another word.";
    const ask = big.querySelector("[data-sb-ask]");
    if (ask) { ask.href = "/guide?q=" + encodeURIComponent(q); ask.textContent = `Ask the guide about “${q}”`; }
    hits.innerHTML = "";
    for (const t of found.slice(0, 80)) {
      const li = document.createElement("li"), a = document.createElement("a"), w = document.createElement("span");
      a.href = t.href; a.textContent = t.title; a.dir = "auto"; w.className = "sb-hit-where"; w.textContent = t.where;
      a.append(w); li.append(a); hits.append(li);
    }
  }
  findBox.addEventListener("input", search);
  findBox.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && !findBox.value) return; // an empty box: Escape closes the book as usual
    ev.stopPropagation(); // arrow keys move inside the box, they don't turn pages
    if (ev.key === "Escape") { ev.preventDefault(); findBox.value = ""; search(); }
  });
  big.querySelectorAll("[data-sb-prev], [data-sb-next], [data-sb-go]").forEach((b) => b.addEventListener("click", () => {
    if (searching) { findBox.value = ""; searching = false; results.hidden = true; }
  }, true));

  const phone = () => window.matchMedia("(max-width: 699px)").matches;
  let open = false, opener = null, timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clear = () => { timers.forEach(clearTimeout); timers = []; };

  function doors(apart) {
    const g = grid.getBoundingClientRect();
    const mid = g.left + g.width / 2;
    for (const el of grid.children) {
      if (apart) {
        const r = el.getBoundingClientRect();
        const c = r.left + r.width / 2;
        const spans = r.left < mid - 40 && r.right > mid + 40; // a wide piece across the middle sinks and fades
        if (spans) { el.style.transform = "translateY(40px) scale(.94)"; el.style.opacity = "0"; }
        else if (c < mid) el.style.transform = `translateX(${-(r.right - g.left) - 30}px)`;
        else el.style.transform = `translateX(${g.right - r.left + 30}px)`;
      } else { el.style.transform = ""; el.style.opacity = ""; }
    }
  }
  function place() { // the stage covers exactly the family cards
    const g = grid.getBoundingClientRect(), w = wrap.getBoundingClientRect();
    stage.style.top = crack.style.top = `${g.top - w.top}px`;
    stage.style.height = crack.style.height = `${Math.max(560, Math.min(g.height, 820))}px`;
  }

  function openBook() {
    if (open) return;
    open = true; opener = document.activeElement; clear();
    bigPager.go(smallPager.at);
    if (phone()) {
      stage.classList.add("sb-full"); stage.hidden = false;
      document.documentElement.classList.add("sb-lock");
      requestAnimationFrame(() => stage.classList.add("is-open"));
      later(() => big.querySelector("[data-sb-close]").focus(), 50);
      return;
    }
    stage.classList.remove("sb-full");
    place();
    // Bring the opening into view first, so the book never rises off the top of the screen.
    const top = grid.getBoundingClientRect().top + window.scrollY - 16;
    const gap = Math.abs(window.scrollY - top);
    if (gap > 8) window.scrollTo({ top, behavior: still ? "auto" : "smooth" });
    const wait = still || gap < 8 ? 0 : Math.min(600, 200 + gap / 3);
    wrap.classList.add("sb-active");
    if (still) { grid.classList.add("sb-gone"); stage.hidden = false; requestAnimationFrame(() => stage.classList.add("is-open")); big.querySelector("[data-sb-close]").focus({ preventScroll: true }); return; }
    later(() => { crack.hidden = false; grid.classList.add("sb-rumble"); }, wait);   // 1. the stone trembles
    later(() => crack.classList.add("is-lit"), wait + 180);                           // 2. a crack of gold light
    later(() => { grid.classList.remove("sb-rumble"); grid.classList.add("sb-parting"); doors(true); crack.classList.add("is-wide"); }, wait + 520); // 3. the doors part
    later(() => { stage.hidden = false; requestAnimationFrame(() => stage.classList.add("is-open")); }, wait + 900); // 4. the book rises
    later(() => { crack.classList.add("is-done"); big.querySelector("[data-sb-close]").focus({ preventScroll: true }); }, wait + 1500);
  }
  function closeBook() {
    if (!open) return;
    open = false; clear();
    smallPager.go(bigPager.at);
    stage.classList.remove("is-open");
    if (stage.classList.contains("sb-full")) {
      later(() => { stage.hidden = true; document.documentElement.classList.remove("sb-lock"); }, 450);
    } else if (still) {
      stage.hidden = true; grid.classList.remove("sb-gone"); wrap.classList.remove("sb-active");
    } else {
      crack.classList.remove("is-done");
      later(() => { stage.hidden = true; doors(false); crack.classList.remove("is-wide"); }, 420); // the book sinks, the doors close
      later(() => crack.classList.remove("is-lit"), 1200);
      later(() => { crack.hidden = true; grid.classList.remove("sb-parting"); wrap.classList.remove("sb-active"); }, 1500);
    }
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  }

  small.querySelector("[data-sb-open]").addEventListener("click", openBook);
  small.querySelector(".sb-cover").addEventListener("click", openBook);
  big.querySelector("[data-sb-close]").addEventListener("click", closeBook);
  stage.addEventListener("click", (ev) => { if (ev.target === stage || ev.target.classList.contains("sb-light")) closeBook(); });
  document.addEventListener("keydown", (ev) => {
    if (!open) return;
    if (ev.key === "Escape") { ev.preventDefault(); closeBook(); }
    if (ev.key === "Tab") { // keep keyboard focus inside the open book
      const f = [...big.querySelectorAll("button:not([disabled]), a[href]")].filter((x) => x.offsetParent);
      if (!f.length) return;
      if (ev.shiftKey && document.activeElement === f[0]) { ev.preventDefault(); f[f.length - 1].focus(); }
      else if (!ev.shiftKey && document.activeElement === f[f.length - 1]) { ev.preventDefault(); f[0].focus(); }
    }
  });
  window.addEventListener("resize", () => { if (open && !stage.classList.contains("sb-full")) { place(); if (!still) doors(true); } });
});
