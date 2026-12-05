// Owner page parts for Stage 5: the research schedule card, its settings and the monthly audit page.
import { escapeHtml as e } from "../md.js";
import { readSchedule, readState, readRuns, readReport, nextRuns, saveSchedule } from "./schedule.js";

const n = (x) => Number(x || 0).toLocaleString("en-US");
const usd = (x) => `$${Number(x || 0).toFixed(2)}`;
const when = (iso) => (iso ? new Date(iso).toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" }) + " ET" : "never");
const hourWord = (h) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;

export async function scheduleSection(store) {
  if (!store) return "";
  const [schedule, state, runs] = await Promise.all([readSchedule(store), readState(store), readRuns(store)]);
  const next = nextRuns(state, schedule);
  const jobSeen = runs.some((r) => /scheduled job/.test(r.reason));
  const hours = Array.from({ length: 24 }, (_, h) => `<option value="${h}"${h === schedule.scheduleHour ? " selected" : ""}>${hourWord(h)}</option>`).join("");
  const runItem = (r) => {
    const parts = [];
    if (r.did?.length) parts.push(e(r.did.join(", ")));
    if (r.started?.length) parts.push(`${n(r.started.length)} proposal${r.started.length === 1 ? "" : "s"}: ${r.started.map((s) => `<a href="/owner/ai/proposal/${e(s.proposal)}">${e(s.title)}</a>`).join(", ")}`);
    if (r.skipped?.length) parts.push(`skipped: ${e(r.skipped.join("; "))}`);
    if (r.errors?.length) parts.push(`<strong class="warn-text">problems: ${e(r.errors.join("; "))}</strong>`);
    return `<li>${e(when(r.at))} · ${e(r.reason)}${r.usd ? ` · ${usd(r.usd)}` : ""}<br><small>${parts.join(" · ") || "nothing to do"}</small></li>`;
  };
  const reports = runs.filter((r) => r.did?.some((d) => d.startsWith("monthly audit"))).map((r) => r.did.find((d) => d.startsWith("monthly audit")).slice(-7));
  return `<section class="ai-card" id="schedule"><h2>Research schedule</h2>
<p><span class="state ${schedule.schedulePaused ? "state-hidden" : "state-published"}">${schedule.schedulePaused ? "Paused" : "On"}</span>
${schedule.schedulePaused ? "Automatic research is paused. Nothing runs by itself until you resume it." : "The research team works by itself, even while you are offline. Every proposal still waits for your yes, and every task checks your limits first."}</p>
<ul>
<li><strong>Daily</strong> at ${hourWord(schedule.scheduleHour)} ET: ${n(schedule.scheduleDailyTasks)} of the most-asked knowledge gaps (or the next topic when there are none). Next: ${e(next.daily)}.</li>
<li><strong>Weekly</strong> on Sunday: the next topic from your list. Next: ${e(next.weekly)}.</li>
<li><strong>Monthly</strong> on the 1st: a library audit (counted, no AI cost) and research on the topic the library holds least about. Next: ${e(next.monthly)}.</li>
</ul>
<p>Last run: ${e(when(state.lastRun))}${state.lastOk ? ` · last without problems: ${e(when(state.lastOk))}` : ""}.
${jobSeen ? "Replit's scheduled job is running." : '<strong class="warn-text">Replit\'s scheduled job has not run yet.</strong> Until it is set up, research only runs when the site wakes up for a visitor (see "Set up the daily job" below).'}</p>
<div class="owner-buttons">
<form method="post" action="/owner/ai/schedule/${schedule.schedulePaused ? "resume" : "pause"}"><button class="btn ${schedule.schedulePaused ? "btn-gold" : "btn-ghost"}" type="submit">${schedule.schedulePaused ? "Resume automatic research" : "Pause automatic research"}</button></form>
<form method="post" action="/owner/ai/schedule/run"><button class="btn btn-ghost" type="submit">Run today's research now</button></form></div>
<details><summary>Schedule settings and topics</summary>
<form method="post" action="/owner/ai/schedule" class="owner-form">
<label>Research tasks each day (0 to 5)<input name="scheduleDailyTasks" inputmode="numeric" value="${n(schedule.scheduleDailyTasks)}"></label>
<label>Time of day (Eastern Time)<select name="scheduleHour">${hours}</select></label>
<label for="st">Priority topics, one per line, most important first (the weekly topic goes down this list)</label>
<textarea id="st" name="scheduleTopics" rows="10">${e(schedule.scheduleTopics.join("\n"))}</textarea>
<button class="btn btn-gold" type="submit">Save schedule</button></form></details>
<details><summary>Set up the daily job in Replit (once)</summary>
<p>So research runs every day even when no one visits the site, Replit runs a small job on a timer:</p>
<ol><li>In Replit, open this app and go to <strong>Publishing → Scheduled</strong> (a "Scheduled deployment").</li>
<li>Run command: <code>node samadhilovestudio/scripts/research-job.mjs</code></li>
<li>Schedule: every day at ${hourWord(schedule.scheduleHour)} Eastern Time (Replit may ask for it in words, like "every day at ${hourWord(schedule.scheduleHour)} Eastern").</li>
<li>Keep the same Secrets (ANTHROPIC_API_KEY, VOYAGE_API_KEY) and press Publish. Replit charges a small amount for each run.</li></ol>
<p>The job is safe to run more often: each day's research runs only once.</p></details>
${runs.length ? `<details><summary>Run history (${n(runs.length)})</summary><ul class="ai-runs">${runs.slice(0, 20).map(runItem).join("")}</ul></details>` : ""}
${reports.length ? `<p>Monthly audits: ${[...new Set(reports)].map((m) => `<a href="/owner/ai/report/${e(m)}">${e(m)}</a>`).join(" · ")}</p>` : ""}
</section>`;
}

export async function scheduleSave(store, fields) {
  const s = await saveSchedule(store, fields);
  return `Schedule saved: ${n(s.scheduleDailyTasks)} task${s.scheduleDailyTasks === 1 ? "" : "s"} a day at ${hourWord(s.scheduleHour)} ET, ${n(s.scheduleTopics.length)} topics.`;
}

export async function reportPage({ store, shell, month }) {
  const r = await readReport(store, month);
  if (!r) return null;
  const t = r.thisMonth;
  return shell(`Audit ${month}`, `<p><a href="/owner/ai#schedule">← Spiritual AI</a></p>
<h1>Library audit, ${e(month)}</h1>
<p class="lead">Counted from the real records on ${e(when(r.made))}. No AI was used for this page.</p>
<section class="ai-card"><h2>The library</h2><div class="ai-stats">
<div class="ai-stat"><strong>${n(r.library.teachings)}</strong><span>teachings</span></div>
<div class="ai-stat"><strong>${n(r.library.approvedKnowledge)}</strong><span>approved new knowledge</span></div>
<div class="ai-stat"><strong>${n(r.library.withSources)}</strong><span>teachings with sources</span></div>
<div class="ai-stat"><strong>${n(r.openGaps)}</strong><span>open knowledge gaps</span></div></div></section>
<section class="ai-card"><h2>The last 31 days</h2><ul>
<li>${n(t.researchTasks)} research tasks (${n(t.failedTasks)} failed), ${n(t.proposals)} proposals</li>
<li>${n(t.approved)} approved, ${n(t.rejected)} rejected, ${n(r.waitingProposals)} waiting now</li>
<li>${n(t.newGaps)} new knowledge gaps, ${n(t.closedGaps)} researched</li>
<li>AI spending this month: ${usd(t.spentUsd)}</li></ul></section>
<section class="ai-card"><h2>Weak spots</h2>${r.weakSpots.length ? `<ul>${r.weakSpots.map((w) => `<li>${e(w)}</li>`).join("")}</ul>` : "<p>None found.</p>"}</section>
<section class="ai-card"><h2>Topics the library holds least about</h2><ol>${r.leastCovered.map((c) => `<li>${e(c.topic)}: ${n(c.teachings)} closely matching teachings</li>`).join("")}</ol>
<h3>Recommended next research</h3><ol>${r.recommended.map((x) => `<li>${e(x)}</li>`).join("")}</ol></section>`);
}
