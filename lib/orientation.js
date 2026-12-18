// "Welcome. A three-minute orientation." (Samadhi, Dec 17 2026): a small Start Here welcome near the top of the
// home page, in Samadhi's own words: four gentle steps, nothing required.
const e = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export function orientation(studioUrl = "https://versualstudio.com") {
  const step = (n, title, body, link) => `<li class="or-step"><span class="or-n" aria-hidden="true">${n}</span><h3>${e(title)}</h3>${body}${link}</li>`;
  const go = (href, label, ext = false) => `<a class="or-go" href="${e(href)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${e(label)} →</a>`;
  return `<section class="orient wrap" aria-labelledby="orient-h"><div class="orient-card">
<p class="eyebrow">Start Here</p><h2 id="orient-h">Welcome. A three-minute orientation.</h2>
<p class="or-lead">You don’t need to read everything.<br>You don’t need to believe anything.<br>You only need to notice what feels true.</p>
<ol class="or-steps">
${step(1, "Begin with the music", `<p>Music is the shortest way in. Listen to one song. Let it land.</p>`, go("/music", "Open the Music"))}
${step(2, "Read one short teaching", `<p>Start with the simplest foundations:</p><ul><li><a href="/teachings/god-is-pure-love">God Is Pure Love</a></li><li><a href="/teachings/i-am-the-way">I AM the Way</a></li><li><a href="/teachings/where-to-begin">Where to Begin</a></li></ul>`, go("/library?tab=start", "Start Here"))}
${step(3, "Make something of your own", `<p>If a melody or words arrive, give them form.</p>`, go(studioUrl, "Open Versual Studio", true))}
${step(4, "Wander only if you want", `<p>The Library of Light holds hundreds of teachings. Follow the <a href="/teachings/the-path-of-study">Path of Study</a> in order, or open any door that calls you.</p>`, go("/library", "The Library of Light"))}
</ol>
<p class="or-close">Nothing is required. Everything is offered.<br>Take what is true for you. Leave the rest with kindness.<br><b>Love is the only way.</b></p>
<p class="or-sign">— Samadhi</p></div></section>`;
}
