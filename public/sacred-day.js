// The Sacred Day room (Samadhi, Dec 11 2026): asks the server for one date's meanings, shows each tradition
// with its source, then streams the combined teaching.
(() => {
  const form = document.querySelector("[data-sd-form]");
  if (!form) return;
  const result = document.querySelector("[data-sd-result]"), err = form.querySelector("[data-sd-error]");
  const input = form.querySelector("input[name=date]");
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const post = (url, body) => fetch(url, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
  const showError = (m) => { err.textContent = m; err.hidden = !m; };

  form.querySelector("[data-sd-today]").addEventListener("click", () => {
    const t = new Date(); input.value = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
    form.requestSubmit();
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault(); showError("");
    if (!input.value) return showError("Please choose a date.");
    const btn = form.querySelector("button[type=submit]"); btn.disabled = true;
    try {
      const r = await post("/sacred-day/calc", { date: input.value }); const d = await r.json();
      if (!d.ok) return showError(d.error || "This day could not be opened.");
      render(d); teach(input.value);
    } catch { showError("The connection was lost. Please try again."); }
    finally { btn.disabled = false; }
  });

  function render(d) {
    const nav = d.sections.map((s) => `<a href="#sd-${s.id}">${esc(s.title.split(":")[0])}</a>`).join("");
    result.innerHTML = `<div class="bc-stone sd-head"><h2>${esc(d.title)}</h2><p class="sd-kin">${esc(d.sections[0].headline)}</p>
<nav class="sd-nav" aria-label="Traditions on this page">${nav}</nav></div>
<div class="bc-stone sd-teaching"><h3>The teaching of this day</h3><div class="tr-text waiting" data-sd-teach></div><p class="bc-line" data-sd-note hidden></p></div>
${d.sections.map((s) => `<section class="bc-stone sd-sec" id="sd-${s.id}"><h3>${esc(s.title)}</h3><p class="sd-headline">${esc(s.headline)}</p>
<dl>${s.items.map((i) => `<dt>${esc(i.label)}</dt><dd${i.affirmation ? ' class="sd-aff"' : ""}>${esc(i.text)}</dd>`).join("")}</dl>
${s.link ? `<p><a href="${esc(s.link.href)}">${esc(s.link.text)} &#8594;</a></p>` : ""}
<p class="fine sd-src"><b>Source:</b> ${esc(s.source)}</p></section>`).join("")}
<p class="bc-line sd-line">${esc(d.line)}</p>
<div class="tr-actions"><button type="button" class="btn stone-btn" data-sd-again>Open another day</button><button type="button" class="btn stone-btn" data-sd-print>Print this day</button></div>`;
    result.hidden = false;
    result.querySelector("[data-sd-again]").addEventListener("click", () => { form.scrollIntoView({ behavior: "smooth" }); input.focus(); });
    result.querySelector("[data-sd-print]").addEventListener("click", () => window.print());
    result.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function teach(date) {
    const box = result.querySelector("[data-sd-teach]"), note = result.querySelector("[data-sd-note]");
    try {
      const r = await post("/sacred-day/read", { date });
      if (!r.ok || !r.body) { const d = await r.json().catch(() => ({})); box.classList.remove("waiting"); box.textContent = d.error || "The teaching is resting right now; every meaning is on this page below."; return; }
      const reader = r.body.getReader(), dec = new TextDecoder(); let buf = "", text = "";
      for (;;) {
        const { done, value } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true });
        let i; while ((i = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, i); buf = buf.slice(i + 1); if (!line.trim()) continue;
          const ev = JSON.parse(line);
          if (ev.type === "text") { text += ev.text; box.classList.remove("waiting"); box.innerHTML = text.split(/\n{2,}/).map((p) => `<p>${esc(p)}</p>`).join(""); }
          if (ev.type === "note") { note.textContent = ev.text; note.hidden = false; }
        }
      }
    } catch { box.classList.remove("waiting"); if (!box.textContent) box.textContent = "The teaching was interrupted; every meaning is on this page below."; }
  }
})();
