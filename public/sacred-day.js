// The Sacred Day room (Samadhi, Dec 11 2026): asks the server for one date's meanings, shows each tradition
// with its source, then streams the combined teaching.
(() => {
  const form = document.querySelector("[data-sd-form]");
  if (!form) return;
  const result = document.querySelector("[data-sd-result]"), err = form.querySelector("[data-sd-error]");
  const input = form.querySelector("input[name=date]");
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const post = (url, body) => fetch(url, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
  // Samadhi (Dec 11, 2026): El Castillo, the Maya calendar built in stone, beside the traditional Maya count.
  const MAYA_FIG = `<figure class="sd-fig sd-fig-wide"><img src="/images/sd-chichen-itza.jpg" width="1280" height="681" alt="El Castillo, the stepped pyramid of Kukulcan at Chichen Itza, under a blue sky" loading="lazy" decoding="async"><figcaption><b>El Castillo</b>, the Temple of Kukulcan at Chichén Itzá, Yucatán: a calendar built in stone. Its four stairways of 91 steps, with the platform at the top, make 365, the days of the solar year. <span class="sd-credit">Photo: Daniel Schwen, CC BY-SA, via Wikimedia Commons.</span></figcaption></figure>`;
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

  // Samadhi (Dec 11, 2026): the picture of the meaning of the day sign, made with AI; never shown as the ancient glyph.
  const signFig = (p) => `<figure class="sd-fig sd-fig-sign"><img src="${esc(p.src)}" width="720" height="720" alt="${esc(p.alt)}" loading="lazy" decoding="async"><figcaption><b>${esc(p.name)}</b>: a picture of the meaning of this sign, not the ancient Maya glyph. ${p.glyph ? `<span class="sd-credit">The carved sign beside the title is inspired by the ancient Maya glyph, not an exact copy. Both pictures made with AI.</span>` : `<span class="sd-credit">Picture made with AI.</span>`}</figcaption></figure>`;
  function render(d) {
    const nav = d.sections.map((s) => `<a href="#sd-${s.id}">${esc(s.title.split(":")[0])}</a>`).join("");
    result.innerHTML = `<div class="bc-stone sd-head"><h2>${esc(d.title)}</h2><p class="sd-kin">${esc(d.sections[0].headline)}</p>
<nav class="sd-nav" aria-label="Traditions on this page">${nav}</nav></div>
<div class="bc-stone sd-teaching"><h3>The teaching of this day</h3><div class="tr-text waiting" data-sd-teach></div><p class="bc-line" data-sd-note hidden></p>
<div class="tr-more sd-more" data-sd-more hidden><p class="tr-engrave">Ask about your day <span class="sd-help-wrap"><button type="button" class="sd-help" aria-label="What is this?" aria-describedby="sd-help-tip" aria-expanded="false" data-sd-help>?</button><span class="sd-tip" id="sd-help-tip" role="tooltip">Ask the teacher up to 3 questions about this day: for example, what your kin means for love or work, how your numbers fit together, or what lesson this day carries. Answers are written by AI from this day's calculated meanings only, never invented. Your question is not stored.</span></span></p>
<div data-sd-qa aria-live="polite"></div>
<form data-sd-ask><label for="sd-ask-q" class="sr-only">Ask about your day</label><textarea id="sd-ask-q" rows="2" maxlength="400" placeholder="For example: What does my galactic signature say about my purpose?"></textarea>
<div class="tr-actions"><button type="submit" class="btn stone-btn stone-btn-glow">Ask</button></div><p class="fine" data-sd-left>You can ask up to 3 questions about this day.</p></form></div></div>
${d.sections.map((s) => `<section class="bc-stone sd-sec" id="sd-${s.id}"><h3>${esc(s.title)}</h3>${s.pic && s.pic.glyph ? `<div class="sd-headrow"><img class="sd-glyph" src="${esc(s.pic.glyph)}" width="240" height="240" alt="A carved stone glyph for ${esc(s.pic.name)}, inspired by the ancient Maya day sign" loading="lazy" decoding="async"><p class="sd-headline">${esc(s.headline)}</p></div>` : `<p class="sd-headline">${esc(s.headline)}</p>`}${s.id === "maya" ? MAYA_FIG : ""}${s.pic ? signFig(s.pic) : ""}
<dl>${s.items.map((i) => `<dt>${esc(i.label)}</dt><dd${i.affirmation ? ' class="sd-aff"' : ""}>${esc(i.text)}</dd>`).join("")}</dl>
${s.link ? `<p><a href="${esc(s.link.href)}">${esc(s.link.text)} &#8594;</a></p>` : ""}
<p class="fine sd-src"><b>Source:</b> ${esc(s.source)}</p></section>`).join("")}
<p class="bc-line sd-line">${esc(d.line)}</p>
<div class="tr-actions"><button type="button" class="btn stone-btn" data-sd-again>Open another day</button><button type="button" class="btn stone-btn" data-sd-print>Print this day</button></div>`;
    result.hidden = false;
    setupAsk();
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
      teaching = text;
      result.querySelector("[data-sd-more]").hidden = false;
    } catch { box.classList.remove("waiting"); if (!box.textContent) box.textContent = "The teaching was interrupted; every meaning is on this page below."; }
  }

  // Samadhi (Dec 11, 2026): up to three follow-up questions about the same day, with a "?" that explains it.
  let teaching = "", history = [], asking = false;
  function setupAsk() {
    teaching = ""; history = []; asking = false;
    const help = result.querySelector("[data-sd-help]"), wrap = help.parentElement;
    help.addEventListener("click", (e) => { e.stopPropagation(); const open = !wrap.classList.contains("is-open"); wrap.classList.toggle("is-open", open); help.setAttribute("aria-expanded", String(open)); });
    document.addEventListener("click", () => { wrap.classList.remove("is-open"); help.setAttribute("aria-expanded", "false"); });
    help.addEventListener("keydown", (e) => { if (e.key === "Escape") { wrap.classList.remove("is-open"); help.setAttribute("aria-expanded", "false"); } });
    const askForm = result.querySelector("[data-sd-ask]"), qa = result.querySelector("[data-sd-qa]"), left = result.querySelector("[data-sd-left]");
    const ta = askForm.querySelector("textarea"), btn = askForm.querySelector("button[type=submit]");
    askForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const q = ta.value.trim(); if (q.length < 3 || asking || history.length >= 3) return;
      asking = true; btn.disabled = true;
      const item = document.createElement("div"); item.className = "tr-qa";
      item.innerHTML = `<p class="tr-qa-q">${esc(q)}</p><div class="tr-qa-a tr-text waiting"></div>`;
      qa.appendChild(item); ta.value = "";
      const ans = item.querySelector(".tr-qa-a"); let text = "", n = null;
      try {
        const r = await post("/sacred-day/ask", { date: input.value, question: q, teaching, history: JSON.stringify(history) });
        if (!r.ok || !r.body) { const d = await r.json().catch(() => ({})); text = d.error || "This could not be answered right now. Please try again."; }
        else {
          const reader = r.body.getReader(), dec = new TextDecoder(); let buf = "";
          for (;;) {
            const { done, value } = await reader.read(); if (done) break;
            buf += dec.decode(value, { stream: true });
            let i; while ((i = buf.indexOf("\n")) >= 0) {
              const line = buf.slice(0, i); buf = buf.slice(i + 1); if (!line.trim()) continue;
              const ev = JSON.parse(line);
              if (ev.type === "text") { text += ev.text; ans.classList.remove("waiting"); ans.innerHTML = text.split(/\n{2,}/).map((p) => `<p>${esc(p)}</p>`).join(""); }
              if (ev.type === "done" && typeof ev.left === "number") n = ev.left;
            }
          }
          if (n !== null) history.push({ q, a: text });
        }
      } catch { text = text || "The connection was lost. Please try again."; }
      ans.classList.remove("waiting"); ans.innerHTML = text.split(/\n{2,}/).map((p) => `<p>${esc(p)}</p>`).join("");
      const remaining = 3 - history.length;
      left.textContent = remaining > 0 ? `You can ask ${remaining} more question${remaining === 1 ? "" : "s"} about this day.` : "That is three questions for this day. Sit with the answers; you can open another day any time.";
      if (remaining <= 0) { ta.disabled = true; btn.disabled = true; } else btn.disabled = false;
      asking = false;
    });
  }
})();
