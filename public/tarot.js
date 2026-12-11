// SAMADHI LOVE tarot: the door on the home page, and the reading room.
(() => {
  if (window.__tarot) return; window.__tarot = true;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- The door ----------
  // Samadhi (Dec 9, opening A): the button glows, one card rises face down to the middle of the screen,
  // turns over slowly to show The Tarot, a warm glow gathers, and the card grows and fades into the room.
  const STAR = '<svg class="to-star" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="36" stroke-dasharray="2 3"/><path d="M50 8 58 42 92 50 58 58 50 92 42 58 8 50 42 42Z"/><circle cx="50" cy="50" r="6" fill="currentColor"/></g></svg>';
  const go = (href) => {
    try { sessionStorage.setItem("tarotLight", "1"); } catch {}
    // A song playing on this page keeps playing (the room opens in the reading frame).
    try { if (window.SamadhiListen && window.SamadhiPlayer && window.SamadhiPlayer.isPlaying()) { window.SamadhiListen.go(href); return; } } catch {}
    location.href = href;
  };
  document.addEventListener("click", (ev) => {
    const door = ev.target.closest && ev.target.closest("[data-tarot-door]");
    if (!door || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
    if (calm) return; // straight through, no motion
    ev.preventDefault();
    if (door.classList.contains("is-touched")) return;
    door.classList.add("is-touched");
    const r = door.getBoundingClientRect();
    const open = document.createElement("div");
    open.className = "tarot-open"; open.setAttribute("aria-hidden", "true");
    open.style.setProperty("--dx", Math.round(r.left + r.width / 2 - innerWidth / 2) + "px");
    open.style.setProperty("--dy", Math.round(r.top + r.height / 2 - innerHeight / 2) + "px");
    open.innerHTML = '<span class="to-dim"></span><span class="to-halo"></span><span class="to-card"><span class="to-turn">'
      + '<span class="to-side to-back">' + STAR + '</span>'
      + '<span class="to-side to-face"><span class="to-num">XXI</span>' + STAR + '<span class="to-title">The Tarot</span></span>'
      + '</span></span>';
    document.body.appendChild(open);
    setTimeout(() => go(door.href), 1900);
  });

  // Coming back with the browser's back button: the page returns as it was left. Clear the opening.
  const clearDoor = () => {
    document.querySelectorAll(".tarot-open, .tarot-arrive").forEach((el) => el.remove());
    document.querySelectorAll("[data-tarot-door].is-touched").forEach((el) => el.classList.remove("is-touched"));
  };
  addEventListener("pageshow", clearDoor);
  addEventListener("pagehide", () => setTimeout(clearDoor, 0));

  // ---------- The reading room ----------
  const room = document.querySelector(".tarot-room");
  if (!room) return;
  // Coming through the door: the room appears softly out of the warm glow the card left behind.
  try {
    if (sessionStorage.getItem("tarotLight") && !calm) {
      sessionStorage.removeItem("tarotLight");
      const glow = document.createElement("div"); glow.className = "tarot-arrive"; glow.setAttribute("aria-hidden", "true");
      document.body.appendChild(glow); setTimeout(() => glow.remove(), 1200);
    }
  } catch {}
  const DECK = JSON.parse(document.getElementById("tarot-deck").textContent);
  const SPREADS = JSON.parse(document.getElementById("tarot-spreads").textContent);
  // Samadhi (Dec 10, 2026): the room's words come from the page, so the Arabic room speaks Arabic.
  const uiEl = document.getElementById("tarot-ui");
  const UI = Object.assign({ lang: "en", reversed: "reversed", cardOf: "Card {k} of 78", touchFirst: "Touch {n} that call to you, or let the cards be drawn for you.", touchMore: "Touch another {n} that call to you, or let the cards be drawn for you.", oneCard: "one card", cards: "{n} cards", drawn: "The cards are drawn.", readFail: "The cards could not be read right now. Please try again.", lost: "The connection was lost. Please try again.", askFail: "The question could not be answered right now.", leftN: "You can ask {n} more question{s} about these cards.", leftNone: "That is three questions for these cards. Let them settle; you can draw a new reading any time.", leftStart: "You can ask up to 3 more questions about these same cards.", thanks: "Thank you. Your answer helps the reading room grow.", ranks: ["Page", "Knight", "Queen", "King"], major: "Major Arcana", suits: { wands: "Wands · Fire", cups: "Cups · Water", swords: "Swords · Air", pentacles: "Pentacles · Earth" } }, uiEl ? JSON.parse(uiEl.textContent) : {});
  const fill = (t, o) => t.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? "");
  const $ = (s) => room.querySelector(s);
  const q = $("[data-tr-question]"), deckBox = $("[data-tr-deck]"), fan = $("[data-tr-fan]"), hint = $("[data-tr-hint]");
  const table = $("[data-tr-table]"), reading = $("[data-tr-reading]"), text = $("[data-tr-text]"), note = $("[data-tr-note]");
  const feedback = $("[data-tr-feedback]"), again = $("[data-tr-again]");
  const feedbackHtml = feedback.innerHTML;
  // Samadhi (Dec 9): "Ask the cards more", up to three follow-up questions about the same cards.
  const more = $("[data-tr-more]"), qa = $("[data-tr-qa]"), moreForm = $("[data-tr-more-form]"), left = $("[data-tr-left]");
  let history = [], firstQ = "";
  // Samadhi (Dec 8): the deck waits on the table, face down, until it is shuffled.
  const pileWrap = $("[data-tr-pile-wrap]"), pile = $("[data-tr-pile]");
  const SUIT = UI.suits;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const rand = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };

  let order = [], drawn = [], spreadId = "three", spread = SPREADS.three, busy = false;

  // If a card picture ever fails to load, the written card face underneath shows instead.
  document.addEventListener("error", (e) => { const t = e.target; if (t && t.matches && t.matches("img[data-tr-pic]")) { t.closest(".tr-face")?.classList.remove("tr-face-pic"); t.remove(); } }, true);
  const face = (c, rev) => `<span class="tr-face${rev ? " is-rev" : ""}${c.pic ? " tr-face-pic" : ""}">${c.pic ? `<img src="${esc(c.pic)}" alt="${esc(c.name)}" width="360" height="620" decoding="async" data-tr-pic>${UI.lang === "ar" ? `<span class="tr-cap">${esc(c.name)}</span>` : ""}` : ""}<span class="tr-num">${c.arcana === "major" ? esc(c.roman) : c.number <= 10 ? c.number : UI.ranks[c.number - 11]}</span><span class="tr-name">${esc(c.name)}</span><span class="tr-suit">${c.arcana === "major" ? UI.major : SUIT[c.suit]}</span><span class="tr-astro">${esc(c.astro)}</span></span>`;

  function shuffle() {
    if (busy) return;
    spreadId = (room.querySelector('input[name="spread"]:checked') || {}).value || "three";
    spread = SPREADS[spreadId];
    order = DECK.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = rand(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    drawn = [];
    fan.innerHTML = order.map((di, k) => `<button type="button" class="tr-back" data-k="${k}" aria-label="${fill(UI.cardOf, { k: k + 1 })}" style="--i:${k}"></button>`).join("");
    fan.classList.remove("shuffling"); void fan.offsetWidth; if (!calm) fan.classList.add("shuffling");
    table.hidden = false;
    table.className = `tr-table tr-${spreadId}`;
    table.innerHTML = spread.positions.map((p, i) => `<div class="tr-slot tr-pos-${i + 1}"><div class="tr-tile" data-slot="${i}"><span class="tr-tile-back"></span></div><p class="tr-pos">${esc(p)}</p><p class="tr-short" data-short="${i}"></p></div>`).join("");
    reading.hidden = true; text.textContent = ""; note.hidden = true; feedback.hidden = true; feedback.innerHTML = feedbackHtml; again.hidden = true;
    if (more) { more.hidden = true; qa.innerHTML = ""; history = []; moreForm.querySelector("textarea").disabled = false; moreForm.querySelector("button").disabled = false; left.textContent = UI.leftStart; }
    deckBox.hidden = false;
    if (pileWrap) pileWrap.hidden = true;
    say();
    deckBox.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }
  const say = () => { const left = spread.positions.length - drawn.length; hint.textContent = left ? fill(left === spread.positions.length ? UI.touchFirst : UI.touchMore, { n: left === 1 ? UI.oneCard : fill(UI.cards, { n: left }) }) : UI.drawn; };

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
      short.innerHTML = `<b>${esc(card.name)}${reversed ? ` · ${UI.reversed}` : ""}</b>${esc((reversed ? card.kRev : card.kUp).join(" · "))}`;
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
    firstQ = q.value.trim();
    const body = new URLSearchParams({ question: firstQ, spread: spreadId, cards: JSON.stringify(drawn), lang: UI.lang });
    let full = "";
    const show = () => { text.innerHTML = full.split(/\n{2,}/).map((p) => `<p>${esc(p.trim())}</p>`).join(""); };
    try {
      const res = await fetch("/tarot/read", { method: "POST", body, headers: { "Content-Type": "application/x-www-form-urlencoded" } });
      if (!res.ok) { let m = UI.readFail; try { m = (await res.json()).error || m; } catch {} full = m; show(); return; }
      const reader = res.body.getReader(), dec = new TextDecoder(); let buf = "";
      for (;;) {
        const { value, done } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true }); let nl;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl); buf = buf.slice(nl + 1);
          let ev; try { ev = JSON.parse(line); } catch { continue; }
          if (ev.type === "text") { text.classList.remove("waiting"); full += ev.text; show(); }
          else if (ev.type === "note") { note.textContent = ev.text; note.hidden = false; }
          else if (ev.type === "done") { feedback.hidden = false; if (more && !ev.plain) more.hidden = false; }
        }
      }
    } catch { full = full || UI.lost; show(); }
    finally { text.classList.remove("waiting"); busy = false; again.hidden = false; }
  }

  feedback.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-tr-felt]"); if (!b) return;
    fetch("/tarot/feedback", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ felt: b.dataset.trFelt, spread: spreadId, cards: drawn.map((d) => d.id).join(",") }) }).catch(() => {});
    feedback.innerHTML = `<span>${esc(UI.thanks)}</span>`;
  });
  if (moreForm) moreForm.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const box = moreForm.querySelector("textarea"), question = box.value.trim();
    if (!question || busy || history.length >= 3) return;
    busy = true; box.value = "";
    const item = document.createElement("div"); item.className = "tr-qa-item";
    item.innerHTML = `<p class="tr-qa-q">${esc(question)}</p><div class="tr-text tr-qa-a waiting"></div>`;
    qa.appendChild(item);
    const out = item.querySelector(".tr-qa-a");
    let answer = "";
    const show = () => { out.innerHTML = answer.split(/\n{2,}/).map((p) => `<p>${esc(p.trim())}</p>`).join(""); };
    try {
      const res = await fetch("/tarot/ask", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ question, first: firstQ, spread: spreadId, cards: JSON.stringify(drawn), history: JSON.stringify(history), lang: UI.lang }) });
      if (!res.ok) { let m = UI.askFail; try { m = (await res.json()).error || m; } catch {} answer = m; show(); return; }
      const reader = res.body.getReader(), dec = new TextDecoder(); let buf = "";
      for (;;) {
        const { value, done } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true }); let nl;
        while ((nl = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, nl); buf = buf.slice(nl + 1); let e; try { e = JSON.parse(line); } catch { continue; } if (e.type === "text") { out.classList.remove("waiting"); answer += e.text; show(); } }
      }
      history.push({ q: question, a: answer });
    } catch { answer = answer || UI.lost; show(); }
    finally {
      out.classList.remove("waiting"); busy = false;
      const n = 3 - history.length;
      left.textContent = n > 0 ? fill(UI.leftN, { n, s: n === 1 ? "" : "s" }) : UI.leftNone;
      if (n <= 0) moreForm.querySelector("textarea").disabled = true, moreForm.querySelector("button").disabled = true;
    }
  });
  $("[data-tr-shuffle]").addEventListener("click", shuffle);
  if (pile) pile.addEventListener("click", shuffle);
  $("[data-tr-auto]").addEventListener("click", drawForMe);
  again.addEventListener("click", () => { table.hidden = true; reading.hidden = true; if (pileWrap) pileWrap.hidden = false; $(".tr-ask").scrollIntoView({ behavior: calm ? "auto" : "smooth" }); q.focus(); });
  fan.addEventListener("click", (ev) => { const b = ev.target.closest(".tr-back"); if (b) pick(+b.dataset.k); });
})();
