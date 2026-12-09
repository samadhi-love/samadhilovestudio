// SAMADHI LOVE tarot: the door on the home page, and the reading room.
(() => {
  if (window.__tarot) return; window.__tarot = true;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- The door ----------
  // A natural lightning bolt: a jagged main channel that splits into thinner branches.
  function bolt(x1, y1, x2, y2, width) {
    const out = [];
    const grow = (ax, ay, bx, by, w, depth) => {
      const pts = [[ax, ay]], steps = Math.max(8, Math.round(Math.hypot(bx - ax, by - ay) / 22));
      for (let i = 1; i < steps; i++) {
        const t = i / steps, jag = (Math.random() - 0.5) * 46 * (1 - t * 0.5);
        pts.push([ax + (bx - ax) * t + jag, ay + (by - ay) * t + (Math.random() - 0.5) * 8]);
        if (depth < 2 && Math.random() < 0.13) {
          const [px, py] = pts[pts.length - 1], len = 60 + Math.random() * 160, dir = Math.random() < 0.5 ? -1 : 1;
          grow(px, py, px + dir * len * (0.5 + Math.random() * 0.6), py + len, w * 0.45, depth + 1);
        }
      }
      pts.push([bx, by]);
      const d = "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L");
      out.push(`<path d="${d}" stroke="#b9a6ff" stroke-width="${(w * 2.6).toFixed(1)}" opacity=".45"/><path d="${d}" stroke="#fffaf0" stroke-width="${w.toFixed(1)}"/>`);
    };
    grow(x1, y1, x2, y2, width, 0);
    return out.join("");
  }

  document.addEventListener("click", (ev) => {
    const door = ev.target.closest && ev.target.closest("[data-tarot-door]");
    if (!door || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
    if (calm) return; // straight through, no motion
    ev.preventDefault();
    if (door.classList.contains("opening")) return;
    door.classList.add("opening");
    const flash = document.createElement("div");
    flash.className = "tarot-flash"; flash.setAttribute("aria-hidden", "true");
    const W = innerWidth, H = innerHeight, r = door.getBoundingClientRect();
    flash.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><defs><filter id="tf-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#tf-glow)" fill="none" stroke-linecap="round" stroke-linejoin="round">${bolt(r.left + r.width * (0.3 + Math.random() * 0.4), -10, r.left + r.width / 2, r.top + r.height * 0.35, 3.2)}</g></svg>`;
    setTimeout(() => document.body.appendChild(flash), 480);
    setTimeout(() => { location.href = door.href; }, 1150);
  });

  // ---------- The reading room ----------
  const room = document.querySelector(".tarot-room");
  if (!room) return;
  const DECK = JSON.parse(document.getElementById("tarot-deck").textContent);
  const SPREADS = JSON.parse(document.getElementById("tarot-spreads").textContent);
  const $ = (s) => room.querySelector(s);
  const q = $("[data-tr-question]"), deckBox = $("[data-tr-deck]"), fan = $("[data-tr-fan]"), hint = $("[data-tr-hint]");
  const table = $("[data-tr-table]"), reading = $("[data-tr-reading]"), text = $("[data-tr-text]"), note = $("[data-tr-note]");
  const feedback = $("[data-tr-feedback]"), again = $("[data-tr-again]");
  const feedbackHtml = feedback.innerHTML;
  const SUIT = { wands: "Wands · Fire", cups: "Cups · Water", swords: "Swords · Air", pentacles: "Pentacles · Earth" };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const rand = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };

  let order = [], drawn = [], spreadId = "three", spread = SPREADS.three, busy = false;

  const face = (c, rev) => `<span class="tr-face${rev ? " is-rev" : ""}"><span class="tr-num">${c.arcana === "major" ? esc(c.roman) : c.number <= 10 ? c.number : ["Page", "Knight", "Queen", "King"][c.number - 11]}</span><span class="tr-name">${esc(c.name)}</span><span class="tr-suit">${c.arcana === "major" ? "Major Arcana" : SUIT[c.suit]}</span><span class="tr-astro">${esc(c.astro)}</span></span>`;

  function shuffle() {
    if (busy) return;
    spreadId = (room.querySelector('input[name="spread"]:checked') || {}).value || "three";
    spread = SPREADS[spreadId];
    order = DECK.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = rand(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    drawn = [];
    fan.innerHTML = order.map((di, k) => `<button type="button" class="tr-back" data-k="${k}" aria-label="Card ${k + 1} of 78" style="--i:${k}"></button>`).join("");
    fan.classList.remove("shuffling"); void fan.offsetWidth; if (!calm) fan.classList.add("shuffling");
    table.hidden = false;
    table.className = `tr-table tr-${spreadId}`;
    table.innerHTML = spread.positions.map((p, i) => `<div class="tr-slot tr-pos-${i + 1}"><div class="tr-tile" data-slot="${i}"><span class="tr-tile-back"></span></div><p class="tr-pos">${esc(p)}</p><p class="tr-short" data-short="${i}"></p></div>`).join("");
    reading.hidden = true; text.textContent = ""; note.hidden = true; feedback.hidden = true; feedback.innerHTML = feedbackHtml; again.hidden = true;
    deckBox.hidden = false;
    say();
    deckBox.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }
  const say = () => { const left = spread.positions.length - drawn.length; hint.textContent = left ? `Touch ${left === spread.positions.length ? "" : "another "}${left === 1 ? "one card" : left + " cards"} that call to you, or let the cards be drawn for you.` : "The cards are drawn."; };

  function pick(k) {
    if (busy || drawn.length >= spread.positions.length) return;
    const btn = fan.querySelector(`[data-k="${k}"]`);
    if (!btn || btn.disabled) return;
    btn.disabled = true; btn.classList.add("taken");
    const card = DECK[order[k]];
    const reversed = rand(100) < 30;
    const i = drawn.length;
    drawn.push({ id: card.id, reversed });
    const tile = table.querySelector(`[data-slot="${i}"]`);
    tile.insertAdjacentHTML("beforeend", face(card, reversed));
    setTimeout(() => {
      tile.classList.add("turned");
      const short = table.querySelector(`[data-short="${i}"]`);
      short.innerHTML = `<b>${esc(card.name)}${reversed ? " · reversed" : ""}</b>${esc((reversed ? card.kRev : card.kUp).join(" · "))}`;
    }, calm ? 0 : 250);
    say();
    if (drawn.length === spread.positions.length) { deckBox.hidden = true; setTimeout(read, calm ? 100 : 1100); }
  }

  function drawForMe() {
    if (busy) return;
    const free = [...fan.querySelectorAll(".tr-back:not(:disabled)")].map((b) => +b.dataset.k);
    let n = spread.positions.length - drawn.length, delay = 0;
    while (n-- > 0) { const k = free.splice(rand(free.length), 1)[0]; setTimeout(() => pick(k), delay); delay += calm ? 0 : 650; }
  }

  async function read() {
    busy = true;
    reading.hidden = false; text.textContent = ""; text.classList.add("waiting");
    reading.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    const body = new URLSearchParams({ question: q.value.trim(), spread: spreadId, cards: JSON.stringify(drawn) });
    let full = "";
    const show = () => { text.innerHTML = full.split(/\n{2,}/).map((p) => `<p>${esc(p.trim())}</p>`).join(""); };
    try {
      const res = await fetch("/tarot/read", { method: "POST", body, headers: { "Content-Type": "application/x-www-form-urlencoded" } });
      if (!res.ok) { let m = "The cards could not be read right now. Please try again."; try { m = (await res.json()).error || m; } catch {} full = m; show(); return; }
      const reader = res.body.getReader(), dec = new TextDecoder(); let buf = "";
      for (;;) {
        const { value, done } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true }); let nl;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl); buf = buf.slice(nl + 1);
          let ev; try { ev = JSON.parse(line); } catch { continue; }
          if (ev.type === "text") { text.classList.remove("waiting"); full += ev.text; show(); }
          else if (ev.type === "note") { note.textContent = ev.text; note.hidden = false; }
          else if (ev.type === "done") feedback.hidden = false;
        }
      }
    } catch { full = full || "The connection was lost. Please try again."; show(); }
    finally { text.classList.remove("waiting"); busy = false; again.hidden = false; }
  }

  feedback.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-tr-felt]"); if (!b) return;
    fetch("/tarot/feedback", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ felt: b.dataset.trFelt, spread: spreadId, cards: drawn.map((d) => d.id).join(",") }) }).catch(() => {});
    feedback.innerHTML = "<span>Thank you. Your answer helps the reading room grow.</span>";
  });
  $("[data-tr-shuffle]").addEventListener("click", shuffle);
  $("[data-tr-auto]").addEventListener("click", drawForMe);
  again.addEventListener("click", () => { table.hidden = true; reading.hidden = true; $(".tr-ask").scrollIntoView({ behavior: calm ? "auto" : "smooth" }); q.focus(); });
  fan.addEventListener("click", (ev) => { const b = ev.target.closest(".tr-back"); if (b) pick(+b.dataset.k); });
})();
