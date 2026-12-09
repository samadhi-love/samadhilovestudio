// The SAMADHI LOVE guide chat: the owner preview (/owner/guide) and the visitors' page (/guide).
// Sends a question, then shows the sources and the answer as it arrives.
(function (run) { run(); document.addEventListener("samadhi:page", run); })(function () {
  const form = document.querySelector("[data-guide-form]");
  if (!form) return;
  const log = document.querySelector("[data-guide-log]");
  const input = form.querySelector("textarea");
  const button = form.querySelector("button[type=submit]");
  const choice = form.querySelector("select[name=choice]");
  const history = [];
  const endpoint = form.dataset.guideEndpoint || "/owner/guide/ask";
  const visitor = form.hasAttribute("data-guide-public");

  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function render(text, sources) {
    const byN = new Map(sources.map((s) => [s.n, s]));
    return esc(text).split(/\n{2,}/).map((para) => {
      let h = para.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>").replace(/\n/g, "<br>");
      h = h.replace(/\[(\d{1,2})\]/g, (m, n) => { const s = byN.get(Number(n)); return s ? `<a class="guide-cite" href="${s.url}" target="_blank" rel="noopener" title="${esc(s.title)}">${n}</a>` : m; });
      return /^\s*[-•]\s/.test(para) ? `<p>${h}</p>` : `<p>${h}</p>`;
    }).join("");
  }
  function bubble(cls, html) {
    const div = document.createElement("div");
    div.className = `guide-msg ${cls}`;
    div.innerHTML = html;
    log.appendChild(div);
    div.scrollIntoView({ block: "end", behavior: "smooth" });
    return div;
  }

  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    bubble("guide-you", `<p>${esc(q)}</p>`);
    input.value = "";
    button.disabled = true;
    const out = bubble("guide-ai", `<p class="guide-wait">Looking through the library…</p>`);
    let text = "", sources = [], meta = null;
    const body = new URLSearchParams({ question: q, choice: choice ? choice.value : "auto", history: JSON.stringify(history.slice(-6)) });
    try {
      const res = await fetch(endpoint, { method: "POST", body, headers: { "Content-Type": "application/x-www-form-urlencoded" }, credentials: "same-origin" });
      if (!res.ok || !res.body) {
        let msg = "";
        try { msg = (await res.json()).error || ""; } catch { msg = ""; }
        throw new Error(msg || (res.status === 401 ? "Please sign in again." : res.status === 429 ? "Many questions at once. Please rest a little and ask again soon." : `The guide is not available right now (${res.status}).`));
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      const paint = (final) => {
        const list = sources.length ? `<details class="guide-sources"${final ? "" : ""}><summary>${sources.length} sources from the library</summary><ol>${sources.map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener">${esc(s.title)}</a> <small>${esc(s.heading)}${s.samadhiView ? " · Samadhi's view" : ""}${visitor ? "" : ` · found by ${s.how.join(" + ")}`}</small></li>`).join("")}</ol></details>` : "";
        const info = meta && !visitor ? `<p class="guide-meta">${esc(meta)}</p>` : "";
        out.innerHTML = (text ? render(text, sources) : `<p class="guide-wait">Writing…</p>`) + list + info;
      };
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl); buf = buf.slice(nl + 1);
          if (!line.trim()) continue;
          const ev = JSON.parse(line);
          if (ev.type === "sources") { sources = ev.items; meta = `${ev.model} (${ev.why}) · meaning search ${ev.meaning}${ev.warn ? " · over 80% of this month's limit" : ""}`; paint(false); }
          else if (ev.type === "text") { text += ev.text; paint(false); }
          else if (ev.type === "error") { out.innerHTML = `<p class="guide-error">${esc(ev.message)}</p>`; }
          else if (ev.type === "done") {
            const cov = { full: "fully answered from the library", partial: "partly answered · saved as a knowledge gap", none: "not in the library yet · saved as a knowledge gap" }[ev.coverage] || ev.coverage;
            meta = `${meta || ""} · ${cov} · cost $${(ev.usd || 0).toFixed(4)}`;
            paint(true);
            history.push({ role: "user", content: q }, { role: "assistant", content: text });
          }
        }
      }
    } catch (err) {
      out.innerHTML = `<p class="guide-error">${esc(err.message || "Something went wrong.")}</p>`;
    } finally {
      button.disabled = false;
      input.focus();
    }
  });
  // /guide?q=… (from the search page) asks straight away.
  if (form.dataset.guideAsk) { input.value = form.dataset.guideAsk; setTimeout(() => form.requestSubmit(), 50); }
  input.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); form.requestSubmit(); } });
});
