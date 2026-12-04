// Owner pages for Stage 3: the research team and the Approval Center. Private to Samadhi.
import { escapeHtml as e, renderMarkdown } from "../md.js";
import { readTasks, readProposals, readApproved, researchModel } from "./research.js";
import { readSettings, readMonth, today } from "./usage.js";

const n = (x) => Number(x || 0).toLocaleString("en-US");
const usd = (x) => `$${Number(x || 0).toFixed(2)}`;
const when = (iso) => (iso ? new Date(iso).toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" }) + " ET" : "");
const STATUS = { waiting: ["Waiting for you", "state-draft"], approved: ["Approved", "state-published"], rejected: ["Rejected", "state-hidden"] };
const badge = (s) => { const [label, cls] = STATUS[s] || [s, "state-hidden"]; return `<span class="state ${cls}">${e(label)}</span>`; };
const confidenceWord = { high: "High", medium: "Medium", low: "Low" };

// What the checker found, in plain words.
export function checkLine(c) {
  if (!c) return "";
  const parts = [`${n(c.reachable)} of ${n(c.total)} sources open`];
  if (c.quotes) parts.push(`${n(c.qFound)} of ${n(c.quotes)} quotations found word for word${c.qMissing ? ` (<strong class="warn-text">${n(c.qMissing)} not found</strong>)` : ""}`);
  if (c.notFromSearch) parts.push(`<strong class="warn-text">${n(c.notFromSearch)} not from the search results</strong>`);
  return parts.join(" · ");
}

// The sections that go on the Spiritual AI page.
export async function researchSections({ store, gaps }) {
  const tasks = store ? await readTasks(store) : [];
  const proposals = store ? await readProposals(store) : [];
  const approved = store ? await readApproved(store) : [];
  const settings = await readSettings(store);
  const month = store ? await readMonth(store) : { days: {} };
  const waiting = proposals.filter((p) => p.status === "waiting");
  const runningTask = tasks.find((t) => t.status === "running");
  const researchToday = month.days[today()]?.byKind?.research || 0;

  const proposalItem = (p) => `<li class="owner-item"><div><a href="/owner/ai/proposal/${e(p.id)}"><strong>${e(p.title)}</strong></a>
<small>${badge(p.status)} ${e(p.traditions.slice(0, 4).join(", "))} · ${n(p.sources.length)} sources · confidence ${e(confidenceWord[p.confidence] || p.confidence)} · ${e(when(p.created))}</small>
<small>${checkLine(p.check)}</small></div></li>`;
  const openGaps = gaps.filter((g) => !g.status || g.status === "open");
  const gapItem = (g) => `<li class="owner-item"><div><strong>${e(g.question)}</strong><small>${g.coverage === "none" ? "not in the library" : "partly answered"} · asked ${n(g.count)} time${g.count === 1 ? "" : "s"} · ${e(when(g.last))}</small></div>
<form method="post" action="/owner/ai/research/start"><input type="hidden" name="gapId" value="${e(g.id)}"><button class="btn btn-ghost" type="submit"${runningTask || !store ? " disabled" : ""}>Research this</button></form></li>`;
  const doneGaps = gaps.filter((g) => g.status && g.status !== "open");

  return `<section class="ai-card" id="research"><h2>Research team</h2>
<p>The research team searches the web, writes a proposal in the site's spirit with every source named, and the checker opens each source and looks for every quotation word for word. Proposals wait for you below; nothing reaches the guide without your yes.</p>
<p>Research today: <strong>${usd(researchToday)}</strong> of your <strong>${usd(settings.researchDailyCapUsd)}</strong> daily limit. A task usually costs about 10 to 50 cents (${e(researchModel())}, up to 5 web searches).</p>
${runningTask ? `<p class="owner-note" role="status">Working now: <strong>${e(runningTask.question)}</strong>. <a href="/owner/ai/research">Watch it</a></p>` : ""}
<form method="post" action="/owner/ai/research/start" class="owner-form ai-research-form">
<label for="rq">Research a topic or question</label>
<textarea id="rq" name="question" rows="2" maxlength="500" placeholder="For example: What do the Arcturian teachings say about healing chambers?" required></textarea>
<label for="rn">Note for the research team (optional)</label>
<input id="rn" name="note" maxlength="1000" placeholder="For example: include the Pleiadian view too">
<button class="btn btn-gold" type="submit"${runningTask || !store ? " disabled" : ""}>Start research</button></form>
<p><a href="/owner/ai/research">All research tasks (${n(tasks.length)})</a></p></section>

<section class="ai-card" id="approval"><h2>Approval Center</h2>
<p><strong>${n(waiting.length)}</strong> proposal${waiting.length === 1 ? "" : "s"} waiting · <strong>${n(approved.filter((a) => a.status === "approved").length)}</strong> approved and used by the guide.</p>
${waiting.length ? `<ul class="owner-list">${waiting.map(proposalItem).join("")}</ul>` : `<p class="owner-empty">Nothing is waiting. Start a research task above, or research a knowledge gap below.</p>`}
${proposals.some((p) => p.status !== "waiting") ? `<details><summary>Decided proposals (${n(proposals.filter((p) => p.status !== "waiting").length)})</summary><ul class="owner-list">${proposals.filter((p) => p.status !== "waiting").slice(0, 30).map(proposalItem).join("")}</ul></details>` : ""}</section>

<section class="ai-card" id="gaps"><h2>Knowledge gaps</h2>
<p>Questions the library could not fully answer, kept without names, emails or numbers. Tap "Research this" to send one to the research team.</p>
${openGaps.length ? `<ul class="owner-list">${openGaps.slice(0, 20).map(gapItem).join("")}</ul>` : `<p class="owner-empty">No open gaps.</p>`}
${doneGaps.length ? `<details><summary>Gaps already researched (${n(doneGaps.length)})</summary><ul>${doneGaps.slice(0, 30).map((g) => `<li>${e(g.question)} <small>(${e(g.status)})</small></li>`).join("")}</ul></details>` : ""}</section>`;
}

const taskWord = { running: "Working", done: "Done", failed: "Did not finish" };
export async function researchPage({ store, shell, notice, message = "" }) {
  const tasks = store ? await readTasks(store) : [];
  const runningTask = tasks.find((t) => t.status === "running");
  const rows = tasks.slice(0, 40).map((t) => `<li class="owner-item"><div><strong>${e(t.question)}</strong>
<small>${e(taskWord[t.status] || t.status)} · ${t.kind === "gap" ? "knowledge gap" : t.kind === "deeper" ? "dig deeper" : "your topic"} · started ${e(when(t.started))}${t.usd != null ? ` · ${usd(t.usd)}, ${n(t.searches)} searches` : ""}</small>
${t.error ? `<small class="warn-text">${e(t.error)}</small>` : ""}
${t.proposalId ? `<small><a href="/owner/ai/proposal/${e(t.proposalId)}">Read the proposal</a></small>` : ""}</div></li>`).join("");
  return shell("Research tasks", `<p><a href="/owner/ai#research">← Spiritual AI</a></p>
<h1>Research tasks</h1>
${notice(message)}
<div data-research-status data-running="${runningTask ? "1" : ""}">
${runningTask ? `<p class="owner-note" role="status"><strong>Working on:</strong> ${e(runningTask.question)}<br>Searching, reading and checking sources. This usually takes one to three minutes. Keep this page open; it updates by itself.</p>` : ""}
</div>
${rows ? `<ul class="owner-list">${rows}</ul>` : `<p class="owner-empty">No research yet.</p>`}
<script src="/research.js" defer></script>`);
}

export async function researchStatus(store) {
  const tasks = store ? await readTasks(store) : [];
  const t = tasks.find((x) => x.status === "running") || tasks[0] || null;
  return JSON.stringify({ running: Boolean(t && t.status === "running"), task: t ? { id: t.id, status: t.status, proposalId: t.proposalId || "", error: t.error || "" } : null });
}

export async function proposalPage({ store, shell, notice, id, message = "" }) {
  const proposals = store ? await readProposals(store) : [];
  const p = proposals.find((x) => x.id === id);
  if (!p) return null;
  const checks = new Map((p.checks || []).map((c) => [c.n, c]));
  const sourceRows = p.sources.map((s) => {
    const c = checks.get(s.n) || {};
    const status = [c.reachable ? "opens" : `<strong class="warn-text">${c.error ? e(c.error) : `did not open (${e(String(c.status ?? ""))})`}</strong>`,
      c.quote === "found" ? "quotation found" : c.quote === "not found" ? '<strong class="warn-text">quotation not found on the page</strong>' : c.quote === "unchecked" ? "quotation not checked" : "",
      c.fromSearch === false ? '<strong class="warn-text">not from the search results</strong>' : ""].filter(Boolean).join(" · ");
    return `<li><strong>[${n(s.n)}] <a href="${e(s.url)}" target="_blank" rel="noopener nofollow">${e(s.title)}</a></strong>${s.publisher ? ` <small>${e(s.publisher)}</small>` : ""}
<p>${e(s.says)}</p>${s.quote ? `<blockquote>"${e(s.quote)}"</blockquote>` : ""}<small>${status}</small></li>`;
  }).join("");
  const waiting = p.status === "waiting";
  return shell(p.title, `<p><a href="/owner/ai#approval">← Approval Center</a></p>
${notice(message)}
<h1>${e(p.title)}</h1>
<p>${badge(p.status)} ${e(p.traditions.join(", "))}</p>
<p class="lead">${e(p.summary)}</p>
<p class="fine">Question: ${e(p.question)} · researched ${e(when(p.created))} · ${e(p.model)}, ${n(p.searches)} web searches, ${usd(p.usd)} · confidence ${e(confidenceWord[p.confidence] || p.confidence)}${p.parent ? ` · <a href="/owner/ai/proposal/${e(p.parent)}">earlier proposal</a>` : ""}</p>
<section class="ai-card"><h2>Proposed teaching</h2><div class="prose">${renderMarkdown(p.teaching)}</div>
${p.agreement ? `<p><strong>Where the sources agree and differ:</strong> ${e(p.agreement)}</p>` : ""}
${p.connectsTo.length ? `<p><strong>Connects to:</strong> ${p.connectsTo.map((s) => `<a href="/teachings/${e(s)}" target="_blank" rel="noopener">${e(s)}</a>`).join(", ")}</p>` : ""}
${p.notes ? `<p class="owner-note"><strong>Notes from the research team:</strong> ${e(p.notes)}</p>` : ""}</section>
<section class="ai-card"><h2>Sources and checks</h2><p>${checkLine(p.check)}</p><ol class="ai-sources">${sourceRows}</ol></section>
<section class="ai-card"><h2>Your decision</h2>
${waiting ? `<div class="owner-buttons">
<form method="post" action="/owner/ai/proposal/${e(p.id)}/approve"><button class="btn btn-gold" type="submit">Approve: the guide may use it</button></form></div>
<form method="post" action="/owner/ai/proposal/${e(p.id)}/reject" class="owner-form"><label for="why">Reason (optional, helps the research team)</label><input id="why" name="reason" maxlength="500"><button class="btn btn-ghost" type="submit">Reject</button></form>`
    : `<p>${p.status === "approved" ? "Approved" : "Rejected"} ${e(when(p.decided))}.${p.reason ? ` Reason: ${e(p.reason)}` : ""}</p>
<form method="post" action="/owner/ai/proposal/${e(p.id)}/undo"><button class="btn btn-ghost" type="submit">Undo${p.status === "approved" ? ": stop the guide using it" : ""}</button></form>`}
<form method="post" action="/owner/ai/proposal/${e(p.id)}/deeper" class="owner-form"><label for="deep">Dig deeper: what should the research team look into further? (optional)</label><input id="deep" name="note" maxlength="1000" placeholder="For example: more on the Sirian view, or older sources"><button class="btn btn-ghost" type="submit">Dig deeper</button></form>
<details><summary>Edit the words</summary>
<form method="post" action="/owner/ai/proposal/${e(p.id)}/edit" class="owner-form">
<label for="et">Title</label><input id="et" name="title" maxlength="120" value="${e(p.title)}" required>
<label for="ex">Teaching</label><textarea id="ex" name="teaching" rows="14" maxlength="6000" required>${e(p.teaching)}</textarea>
<button class="btn btn-gold" type="submit">Save edit</button></form>
${p.versions.length ? `<p class="fine">${n(p.versions.length)} earlier version${p.versions.length === 1 ? "" : "s"} kept.</p>` : ""}</details></section>`);
}

export async function knowledgePage({ store, shell, id }) {
  const approved = store ? await readApproved(store) : [];
  const a = approved.find((x) => x.id === id);
  if (!a) return null;
  return shell(a.title, `<p><a href="/owner/ai#approval">← Approval Center</a></p>
<h1>${e(a.title)}</h1>
<p>${a.status === "approved" ? '<span class="state state-published">Used by the guide</span>' : '<span class="state state-hidden">Withdrawn</span>'} Version ${n(a.version)}, approved ${e(when(a.approved))} · <a href="/owner/ai/proposal/${e(a.proposalId)}">the proposal</a></p>
<div class="prose">${renderMarkdown(a.text)}</div>
<h2>Sources</h2><ol>${(a.sources || []).map((s) => `<li><a href="${e(s.url)}" target="_blank" rel="noopener nofollow">${e(s.title)}</a>${s.publisher ? ` <small>${e(s.publisher)}</small>` : ""}</li>`).join("")}</ol>`);
}
