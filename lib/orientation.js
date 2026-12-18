// Welcome to Samadhi Love (Samadhi, Dec 17 2026): "A three-minute introduction to a journey without boundaries".
// A short card near the top of the home page, and the full welcome, in Samadhi's own words, at /welcome.
// The five pictures are Samadhi's Grok set: the lyre, the well's bucket, the open book, the dove, the lantern.
const e = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const pic = (k) => `<img class="or-pic" src="/images/welcome/${k}.webp" width="470" height="435" alt="" aria-hidden="true" loading="lazy" decoding="async">`;
const go = (href, label, ext = false) => `<a class="or-go" href="${e(href)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${e(label)} →</a>`;
const TEACHINGS = `<a href="/teachings/god-is-pure-love">God Is Pure Love</a> · <a href="/teachings/i-am-the-way">I AM the Way</a> · <a href="/teachings/where-to-begin">Where to Begin</a>`;
const LEAD = `<p class="or-lead">You do not need to read everything.<br>You do not need to believe everything. <br>You do not need to abandon what you already believe. <br>Bring an open heart, a curious mind and the freedom to question even what you find here.</p>`;

export function steps(studioUrl) {
  return [
    { k: "music", n: 1, title: "Begin with the music", short: "Music speaks a language that needs no translation.", link: ["/music", "Explore the Music"],
      full: `<p>Music speaks a language that needs no translation.</p><p>Choose one song. Close your eyes for a moment. Allow yourself to listen without searching for an explanation.</p>` },
    { k: "well", n: 2, title: "Draw from the Well of Wisdom", short: "One seed of light each day, to carry with you.", link: ["/well-of-wisdom/seeds", "Draw from the Well"],
      full: `<p>Sometimes a single sentence can awaken a question that has been sleeping within us for years.</p><p>Draw a reflection from the well. Read it slowly. Carry it with you throughout your day.</p>` },
    { k: "teaching", n: 3, title: "Discover a teaching", short: TEACHINGS, raw: true, link: ["/library?tab=start", "Start Here"],
      full: `<p>Begin wherever your curiosity leads you.</p><ul><li><a href="/teachings/god-is-pure-love">God Is Pure Love</a></li><li><a href="/teachings/i-am-the-way">I AM the Way</a></li><li><a href="/teachings/where-to-begin">Where to Begin</a></li></ul><p>Read with discernment. Question with courage. Allow your understanding to grow at its own pace.</p>` },
    { k: "create", n: 4, title: "Create something of your own", short: "A melody, a thought, a prayer: give it a voice.", link: [studioUrl, "Open Versual Studio"], ext: true,
      full: `<p>There is something within every human being waiting to be expressed.</p><p>A melody. A thought. A prayer. A story. Perhaps a message that someone, somewhere, needs to hear.</p><p>Give it a voice.</p>` },
    { k: "library", n: 5, title: "Explore the Library of Light", short: "Follow the Path of Study, or wander freely.", link: ["/library", "Enter the Library of Light"],
      full: `<p>Within these pages, you will encounter ancient wisdom, philosophy, spiritual traditions, sacred teachings and reflections on the mysteries of existence.</p><p>Follow the <a href="/teachings/the-path-of-study">Path of Study</a> or wander freely.</p><p>There is no examination at the end of this journey.<br>There is no competition.<br>There is no deadline.</p><p>Nothing is required. Everything is offered.</p>` },
  ];
}

// The short card on the home page: Samadhi's jewelled plaque (Grok, Dec 17 2026) with the words set as real text
// on top, so they stay sharp on every screen, every row can be clicked, and search engines can read them.
// Wide plaque on computers, tall plaque on phones.
export function orientation(studioUrl = "https://versualstudio.com") {
  const rows = steps(studioUrl).map((s) => `<li class="plq-row"><img class="plq-medal" src="/images/welcome/m-${s.k}.webp" width="200" height="200" alt="" aria-hidden="true" loading="lazy" decoding="async"><span class="plq-text"><b>${e(s.title)}.</b> <span class="plq-short">${s.raw ? s.short : e(s.short)}</span></span>${go(s.link[0], s.link[1], s.ext)}</li>`).join("\n");
  return `<section class="orient wrap" aria-labelledby="orient-h"><div class="plq"><div class="plq-in">
<h2 id="orient-h">Welcome to <span>Samadhi Love</span></h2><p class="plq-sub">A three-minute introduction to a journey without boundaries</p>
<p class="plq-lead">You do not need to read everything. You do not need to believe everything. <br>You do not need to abandon what you already believe. <br>Bring an open heart, a curious mind and the freedom to question even what you find here.</p>
<ol class="plq-rows">${rows}</ol>
<p class="plq-close">Nothing is required. Everything is offered.</p>
<a class="plq-full" href="/welcome">Read the full welcome →</a></div></div></section>`;
}

// The full welcome page, word for word.
export function welcomeMain(studioUrl = "https://versualstudio.com") {
  const items = steps(studioUrl).map((s) => `<section class="wl-step">${pic(s.k)}<div><h2><span class="or-n">${s.n}</span> ${e(s.title)}</h2>${s.full}${go(s.link[0], s.link[1], s.ext)}</div></section>`).join("\n");
  return `<div class="welcome wrap"><div class="orient-card wl-card">
<figure class="wl-motto-plaque wl-doors"><img src="/images/welcome/doors-plaque.webp" width="1400" height="788" alt="There are many doors. Enter through the one that speaks to your soul. Three minutes to begin. A lifetime to explore. Nothing is required. Everything is offered." decoding="async"></figure>
<p class="or-open">Perhaps you arrived here by curiosity, by coincidence, or through a question your soul has been quietly carrying.</p>
<p class="or-open"><b>Whatever brought you here, welcome.</b></p>
${LEAD}
${items}
<section class="wl-before"><h2>A Few Words From My Heart</h2>
<p>I have no desire to tell you what to believe, nor do I wish to become the keeper of your truth.</p>
<p>I am a fellow traveler, standing beneath the same mysterious sky, asking many of the same questions you are.</p>
<p>If something you discover here helps you forgive a little sooner, judge a little less, love a little deeper, or understand someone whose world is different from yours, then this place has served its purpose.</p>
<p class="or-lead">Take what resonates with you.<br>Question what challenges you.<br>Leave the rest with kindness.</p>
<p>And remember, the person walking beside you may be searching for the very same light through a different window.</p>
<p class="wl-love">Love is the only way.</p><p class="or-sign">— Samadhi</p>
<figure class="wl-motto-plaque"><img src="/images/welcome/motto-plaque.webp" width="1400" height="788" alt="Let the soul vibrate. Let the light shine. لتنبض الروح، وليسطع النور. — Samadhi" loading="lazy" decoding="async"></figure></section>
</div></div>`;
}
