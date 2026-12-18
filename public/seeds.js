// 365 Seeds of Light (Samadhi, Dec 17 2026): share a seed, copy its link, and search the seeds by word.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const seed = $("[data-sol-seed]");
  const link = () => new URL(seed?.dataset.url || location.pathname, location.origin).href;
  const copied = () => { const n = $("[data-sol-copied]"); if (n) { n.hidden = false; setTimeout(() => { n.hidden = true; }, 2500); } };
  async function copy() { try { await navigator.clipboard.writeText(link()); copied(); } catch { prompt("Copy this link:", link()); } }
  document.addEventListener("click", async (ev) => {
    if (ev.target.closest("[data-sol-copy]")) { ev.preventDefault(); copy(); }
    if (ev.target.closest("[data-sol-share]")) {
      ev.preventDefault();
      const text = `“${seed?.dataset.text || ""}” — Samadhi · 365 Seeds of Light`;
      if (navigator.share) { try { await navigator.share({ title: "365 Seeds of Light", text, url: link() }); } catch {} }
      else copy();
    }
  });
  const search = $("[data-sol-search]"), count = $("[data-sol-count]"), none = $("[data-sol-none]");
  const norm = (t) => String(t || "").toLowerCase().normalize("NFKD").replace(/[\u064B-\u065F\u0670]/g, "").replace(/[إأآ]/g, "ا");
  const tiles = $$("[data-sol-tile]").map((t) => [t, norm(t.dataset.text)]);
  function filter() {
    const words = norm(search.value).trim().split(/\s+/).filter(Boolean);
    let n = 0;
    for (const [t, text] of tiles) { const ok = words.every((w) => text.includes(w)); t.hidden = !ok; if (ok) n++; }
    if (count) count.textContent = words.length ? `${n} seed${n === 1 ? "" : "s"} found.` : "";
    if (none) none.hidden = !words.length || n > 0;
  }
  if (search) search.addEventListener("input", filter);
})();
