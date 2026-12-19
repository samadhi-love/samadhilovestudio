import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { categories } from "../lib/content.js";
import { viewCategories, viewTabId } from "../lib/library-navigation.js";
import { renderMarkdown } from "../lib/md.js";

process.env.PREVIEW_PASSWORD = "test-preview";
// Public rendering assertions need a fixed catalogue, not songs being uploaded
// concurrently by another test process (or an owner using the preview).
process.env.STORE_DIR = await mkdtemp(path.join(os.tmpdir(), "samadhi-site-tests-"));
after(() => rm(process.env.STORE_DIR, { recursive: true, force: true }));
delete process.env.SITE_PUBLIC;
const { handle } = await import("../server.js");

function call(path, { auth = true, headers = {} } = {}) {
  return new Promise((resolve) => {
    const req = { url: path, method: "GET", headers: { ...(auth ? { authorization: "Basic " + Buffer.from("samadhi:test-preview").toString("base64") } : {}), ...headers } };
    const res = {
      headersSent: false, status: 0, headers: {}, body: "",
      writeHead(status, headers) { this.status = status; this.headers = headers; this.headersSent = true; },
      end(body) { this.raw = body ? Buffer.from(body) : Buffer.alloc(0); this.body = body ? String(body) : ""; resolve(this); },
    };
    handle(req, res);
  });
}

test("the site is locked without the password", async () => {
  const res = await call("/", { auth: false });
  assert.equal(res.status, 401);
  assert.match(res.headers["WWW-Authenticate"], /Basic/);
  assert.equal(res.headers["X-Robots-Tag"], "noindex, nofollow");
});

test("a wrong password is refused", async () => {
  const res = await new Promise((resolve) => {
    const r = { writeHead(s, h) { this.status = s; this.headers = h; }, end() { resolve(this); } };
    handle({ url: "/", method: "GET", headers: { authorization: "Basic " + Buffer.from("x:wrong").toString("base64") } }, r);
  });
  assert.equal(res.status, 401);
});

test("with no password set at all, the site stays locked", async () => {
  const saved = process.env.PREVIEW_PASSWORD;
  delete process.env.PREVIEW_PASSWORD;
  const res = await call("/");
  process.env.PREVIEW_PASSWORD = saved;
  assert.equal(res.status, 503);
  assert.match(res.body, /locked/);
});

test("every main page opens", async () => {
  for (const path of ["/", "/library", "/music", "/videos", "/gallery", "/about", "/contact"]) {
    const res = await call(path);
    assert.equal(res.status, 200, path);
    assert.match(res.body, /SAMADHI LOVE/, path);
    assert.match(res.body, /<canvas data-sky=/, path);
  }
});

test("each Library tab lists its teachings and each teaching has its own page", async () => {
  for (const c of categories) {
    const target = viewTabId(c.id);
    if (target !== c.id) {
      const old = await call(`/library?tab=${c.id}`);
      assert.equal(old.status, 302);
      assert.equal(old.headers.Location, `/library?tab=${target}#tab-content`);
    }
    const tab = await call(`/library?tab=${target}`);
    assert.equal(tab.status, 200);
    const label = viewCategories(categories).find((category) => category.id === target).label;
    assert.match(tab.body, new RegExp(`aria-current="page"[^>]*>${label.replace("&", "&amp;").replace("'", "&#39;")}`));
    for (const it of c.items) {
      assert.ok(tab.body.includes(`/teachings/${it.slug}`), it.slug);
      const page = await call(`/teachings/${it.slug}`);
      assert.equal(page.status, 200, it.slug);
      assert.ok(page.body.length > 2000, it.slug);
    }
  }
});

test("slugs are unique and the home page shows the nine families", async () => {
  const slugs = categories.flatMap((c) => c.items.map((i) => i.slug));
  assert.equal(new Set(slugs).size, slugs.length);
  const home = await call("/");
  assert.match(home.body, /Nine families of knowledge/);
  assert.match(home.body, /♫ ✧ ❨ Music is for the soul ❩ ✧ ♫/);
});

test("/studio goes to Versual Studio", async () => {
  const res = await call("/studio");
  assert.equal(res.status, 302);
  assert.match(res.headers.Location, /^https:\/\//);
});

test("unknown pages show a friendly 404", async () => {
  const res = await call("/nothing-here");
  assert.equal(res.status, 404);
  assert.match(res.body, /Page not found/);
});

test("pages carry security headers", async () => {
  const res = await call("/");
  assert.match(res.headers["Content-Security-Policy"], /script-src 'self'/);
  // Samadhi (Dec 8): the site may frame its own pages (read while listening), never anyone else's.
  assert.equal(res.headers["X-Frame-Options"], "SAMEORIGIN");
  assert.match(res.headers["Content-Security-Policy"], /frame-ancestors 'self'/);
});

test("markdown is escaped so content cannot inject code", () => {
  const html = renderMarkdown("Hello <script>alert(1)</script> **bold** [x](javascript:alert(1))");
  assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html, /href="javascript/);
  assert.match(html, /<strong>bold<\/strong>/);
});

test("health check works without a password", async () => {
  const res = await call("/healthz", { auth: false });
  assert.equal(res.status, 200);
});

test("static files are served", async () => {
  for (const p of ["/site.css", "/sky.js", "/favicon.svg"]) {
    const res = await call(p);
    assert.equal(res.status, 200, p);
  }
});

test("new pages open: masters gallery, podcasts, credits and videos", async () => {
  for (const p of ["/masters", "/podcasts", "/credits", "/videos"]) {
    const res = await call(p);
    assert.equal(res.status, 200, p);
  }
  const masters = await call("/masters");
  for (const name of ["Jesus", "Mother Mary", "Archangel Michael", "Gautama Buddha", "Saint Germain", "Kuan Yin"]) assert.match(masters.body, new RegExp(name));
});

test("YouTube links of every common shape are understood", async () => {
  const { youtubeId } = await import("../lib/media.js");
  assert.equal(youtubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(youtubeId("https://youtu.be/dQw4w9WgXcQ?t=3"), "dQw4w9WgXcQ");
  assert.equal(youtubeId("https://www.youtube.com/shorts/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(youtubeId("https://example.com/video"), null);
});

test("picture files are only served from inside the candidates folder", async () => {
  const { safeCandidatePath } = await import("../lib/pictures.js");
  assert.equal(safeCandidatePath("/candidates/../server.js"), null);
  assert.equal(safeCandidatePath("/candidates/giza/../../server.js"), null);
  assert.ok(safeCandidatePath("/candidates/giza/giza-1.jpg"));
  const res = await call("/candidates/giza/..%2F..%2Fserver.js");
  assert.equal(res.status, 404);
});

test("the home page keeps its look: no sacred-place backdrop there", async () => {
  const home = await call("/");
  assert.doesNotMatch(home.body, /class="journey"/);
});

test("every teaching with gathered wisdom shows it, and every wisdom entry points to a real teaching", async () => {
  const { wisdomFor } = await import("../lib/wisdom.js");
  const { findTeaching } = await import("../lib/content.js");
  for (const [slug, list] of Object.entries(wisdomFor)) {
    assert.ok(findTeaching(slug), `wisdom for unknown teaching ${slug}`);
    const page = await call(`/teachings/${slug}`);
    assert.match(page.body, /Wisdom from the traditions/, slug);
    for (const [saying, who, where] of list) assert.ok(saying && who && where, slug);
  }
});

test("the archangels each have their own page under Masters & Angels", async () => {
  const tab = await call("/library?tab=masters");
  for (const name of ["Michael", "Gabriel", "Raphael", "Uriel", "Raguel", "Sariel", "Remiel", "Selaphiel", "Jegudiel", "Barachiel", "Jeremiel", "Israfil", "Azrael", "Metatron", "Sandalphon", "Raziel", "Haniel", "Jophiel", "Chamuel", "Zadkiel", "Ariel"]) {
    assert.match(tab.body, new RegExp(`Archangel ${name}`), name);
  }
  const michael = await call("/teachings/archangel-michael");
  assert.match(michael.body, /Who is like God/);
});

test("Samadhi's vision is on the About page and linked from every footer", async () => {
  const about = await call("/about");
  assert.match(about.body, /id="vision"/);
  assert.match(about.body, /a place of light, not of sides/);
  assert.match(about.body, /God gave every soul free will/);
  const home = await call("/");
  assert.match(home.body, /href="\/about#vision"/);
});

test("the encyclopedia sections are in the Library and in the home page families", async () => {
  for (const id of ["sages-and-kings", "mystics", "human-story"]) {
    const c = categories.find((x) => x.id === id);
    assert.ok(c && c.items.length >= 8, id);
  }
  const home = await call("/");
  assert.equal((home.body.match(/<article class="card family-card stone-card(?: family-start)?(?: family-wide)?">(<canvas class="orb"|<img class="family-sign")/g) || []).length, 9);
  const grid = home.body.slice(home.body.indexOf("Nine families of knowledge"), home.body.indexOf('<section class="quote">'));
  for (const id of ["teachings", "mystics", "chakras", "human-story", "ages-of-the-world", "prayers"]) assert.ok(grid.includes(`/library?tab=${id}`), `home family cards link ${id}`);
  for (const tab of ["sages-and-kings", "mystics", "human-story", "chakras"]) assert.match(home.body, new RegExp(`<nav class="nav[^]*href="/library\\?tab=${tab}#tab-content"`), `menu links to ${tab}`);
  const lib = await call("/library?tab=human-story");
  assert.match(lib.body, /Atlantis/);
  for (const slug of ["atlantis", "lemuria-and-mu", "solon-the-lawgiver", "kabir", "socrates"]) {
    const page = await call(`/teachings/${slug}`);
    assert.equal(page.status, 200, slug);
  }
});

test("Kriya, the masters, the chakras and the 32 paths all have their pages", async () => {
  const kriya = await call("/teachings/kriya-yoga");
  assert.match(kriya.body, /Kriya is the key and the way back home/);
  assert.match(kriya.body, /class="kriya-float" aria-hidden="true"/);
  const masters = await call("/teachings/the-kriya-masters");
  for (const name of ["Mahavatar Babaji", "Lahiri Mahasaya", "Sri Yukteswar", "Sanyal Mahasaya", "Yogananda", "Autobiography of a Yogi", "Satyananda Giri", "Hariharananda", "Prajnanananda"]) assert.ok(masters.body.includes(name), name);
  const med = await call("/teachings/meditation-and-prayer");
  assert.match(med.body, /class="chakra-figure"/);
  const medArticle = med.body.slice(med.body.indexOf("<article"), med.body.indexOf('<nav class="next"'));
  assert.match(medArticle, /<a href="\/teachings\/kriya-yoga">Kriya Yoga: The Science of the Soul<\/a>/);
  assert.match(medArticle, /<a href="\/teachings\/the-kriya-masters">The Masters of Kriya Yoga<\/a>/);
  assert.match(medArticle, /<a href="\/teachings\/the-seven-chakras">The Seven Chakras<\/a>/);
  const tab = await call("/library?tab=chakras");
  assert.equal((tab.body.match(/href="\/teachings\/chakra-/g) || []).length, 7);
  const paths = await call("/teachings/the-32-paths-of-wisdom");
  assert.match(paths.body, /thirty-two mysterious Paths of Wisdom/);
});

test("every page carries Samadhi's golden Om coin beside the name", async () => {
  for (const p of ["/", "/library", "/about", "/teachings/kriya-yoga"]) assert.match((await call(p)).body, /<span class="om om-coin" aria-hidden="true"><img src="\/images\/om-coin\.png"/, p);
});

test("the Star Family tab has the star nations of light and a calm word on the shadow side", async () => {
  const tab = await call("/library?tab=star-family");
  for (const slug of ["star-nations-of-light", "pleiadians", "arcturians", "sirians", "andromedans", "lyrans", "orions-of-light", "the-shadow-side", "starseeds"]) assert.ok(tab.body.includes(`/teachings/${slug}`), slug);
  const shadow = await call("/teachings/the-shadow-side");
  assert.match(shadow.body, /This is never about people/);
});

test("no teaching shows an unclickable link, and every 'see *Title*' reference is a working link", async () => {
  for (const c of categories) for (const it of c.items) {
    const page = await call(`/teachings/${it.slug}`);
    const article = page.body.slice(page.body.indexOf("<article"), page.body.indexOf("</article>"));
    const text = article.replace(/<[^>]+>/g, "");
    assert.doesNotMatch(text, /\]\((https?:|\/|#)/, `${it.slug} shows a raw [label](link)`);
    for (const m of String(it.body).matchAll(/[Ss]ee(?: also)? \*([^*]+)\*/g)) {
      const link = new RegExp(`<a href="(/teachings/[a-z0-9-]+)"><em>${m[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/'/g, "&#39;")}</em></a>`).exec(article);
      assert.ok(link, `${it.slug}: "see ${m[1]}" is not a link`);
      assert.equal((await call(link[1])).status, 200, `${it.slug}: ${link[1]} is broken`);
    }
    for (const m of article.matchAll(/href="(\/teachings\/[a-z0-9-]+)"/g)) assert.equal((await call(m[1])).status, 200, `${it.slug} links to missing ${m[1]}`);
  }
});

test("the picture chooser is private: only the signed-in owner can open it", async () => {
  const pub = await call("/choose");
  assert.equal(pub.status, 302);
  assert.equal(pub.headers.Location, "/owner/choose");
  const owner = await call("/owner/choose");
  assert.doesNotMatch(owner.body, /Choose your pictures/);
});

test("search engines: robots.txt, sitemap, canonical links, share previews and full descriptions", async () => {
  const robots = await call("/robots.txt", { auth: false });
  assert.equal(robots.status, 200);
  assert.match(robots.body, /Disallow: \//, "a private preview asks search engines to stay away");
  const map = await call("/sitemap.xml");
  assert.match(map.body, /<urlset/);
  assert.match(map.body, /\/teachings\/kriya-yoga</);
  assert.doesNotMatch(map.body, /\/owner|\/choose/);
  const lib = await call("/library");
  assert.match(lib.body, /<link rel="canonical" href="[^"]*\/library">/);
  assert.match(lib.body, /<meta property="og:url"/);
  assert.match(lib.body, /<meta name="twitter:card"/);
  const masters = await call("/masters");
  const mastersTab = await call("/library?tab=masters");
  const title = (r) => /<title>([^<]*)<\/title>/.exec(r.body)[1];
  assert.notEqual(title(masters), title(mastersTab));
  for (const p of ["/music", "/gallery", "/teachings/archangel-selaphiel", "/teachings/archangel-barachiel", "/teachings/archangel-haniel", "/teachings/archangel-ariel"]) {
    const d = /<meta name="description" content="([^"]*)"/.exec((await call(p)).body)[1];
    assert.ok(d.length >= 60, `${p} description is too short: ${d}`);
  }
});

test("speed: the full Sanskrit-style font loads only where Sanskrit lettering is used", async () => {
  const kriya = await call("/teachings/kriya-yoga");
  assert.match(kriya.body, /href="\/fonts\/sanskrit-full\.css"/);
  for (const p of ["/", "/about", "/teachings/unity"]) {
    const page = await call(p);
    assert.doesNotMatch(page.body, /\/fonts\/sanskrit-full\.css/, p);
    assert.match(page.body, /href="\/fonts\/sanskrit-om\.css"/, `${p} still loads the ॐ glyph`);
  }
});

test("each star family page has its original artwork, and the Federation page tells its real history", async () => {
  for (const slug of ["lyrans", "pleiadians", "sirians", "arcturians", "andromedans", "orions-of-light", "hathors", "essassani", "humans", "galactic-federation-of-light", "star-nations-of-light", "the-shadow-side"]) {
    const page = await call(`/teachings/${slug}`);
    assert.equal(page.status, 200, slug);
    // Samadhi turned the seven portraits back on (Nov 2026).
    if (["sirians", "andromedans", "arcturians", "orions-of-light", "pleiadians", "lyrans", "humans"].includes(slug)) assert.match(page.body, new RegExp(`<figure class="star-art star-portrait tall"><img src="/images/star-families/${slug}\\.jpg"`), slug);
    else if (slug === "galactic-federation-of-light") assert.match(page.body, /<figure class="star-art star-portrait"><img src="\/images\/galactic-federation\.jpg"/, slug);
    else assert.match(page.body, /<figure class="star-art"><svg|<figure class="star-art sl-photo"><div class="sl-photo-frame"><img src="\/images\/star-/, slug);
    assert.doesNotMatch(page.body, /\{\{[a-z0-9-]+\}\}/, slug);
  }
  const gfl = await call("/teachings/galactic-federation-of-light");
  for (const fact of ["Van Tassel", "Law of One", "Confederation of Planets", "Sheldan Nidle", "Haim Eshed", "free will"]) assert.ok(gfl.body.includes(fact), fact);
});

test("the chakra illustration is served and shown with a description", async () => {
  const img = await call("/images/chakras.jpg");
  assert.equal(img.status, 200);
  assert.equal(img.headers["Content-Type"], "image/jpeg");
  for (const p of ["/teachings/the-seven-chakras", "/teachings/meditation-and-prayer"]) {
    const page = await call(p);
    assert.match(page.body, /<img src="\/images\/chakras\.jpg"[^>]*alt="A person seated in meditation/, p);
  }
});

test("weight: pages and files are sent compressed, and unchanged files are not sent twice", async () => {
  const zlib = await import("node:zlib");
  const plain = await call("/teachings/lyrans");
  const gz = await call("/teachings/lyrans", { headers: { "accept-encoding": "gzip, deflate" } });
  assert.equal(gz.headers["Content-Encoding"], "gzip");
  assert.equal(zlib.gunzipSync(gz.raw).toString(), plain.body);
  assert.ok(gz.raw.length < plain.body.length / 3, "compressed page is much smaller");
  const br = await call("/site.css", { headers: { "accept-encoding": "br" } });
  assert.equal(br.headers["Content-Encoding"], "br");
  const etag = br.headers.ETag;
  assert.ok(etag);
  const again = await call("/site.css", { headers: { "if-none-match": etag } });
  assert.equal(again.status, 304);
  const img = await call("/images/chakras.jpg", { headers: { "accept-encoding": "gzip" } });
  assert.equal(img.headers["Content-Encoding"], undefined, "photos are already compressed");
});

test("a small golden ॐ sits beside each teaching's name in an open tab, not in the menu or the tab buttons", async () => {
  const page = await call("/library?tab=mystics");
  const menu = page.body.match(/<div class="nav-links">[\s\S]*?<\/div>/)[0];
  assert.doesNotMatch(menu, /om-mini/);
  const tabs = page.body.match(/<nav class="tabs"[\s\S]*?<\/nav>/)[0];
  assert.doesNotMatch(tabs, /om-mini/);
  const names = page.body.match(/<h3 dir="auto">/g).length;
  assert.equal((page.body.match(/<h3 dir="auto"><span class="om-mini" aria-hidden="true">ॐ<\/span>/g) || []).length, names);
});

test("the six star homes each have a star map beside the real sky photo", async () => {
  const want = { lyrans: "Vega", pleiadians: "The Pleiades", sirians: "Sirius", arcturians: "Arcturus", andromedans: "Andromeda galaxy", "orions-of-light": "Orion's Belt" };
  for (const [slug, home] of Object.entries(want)) {
    const page = await call(`/teachings/${slug}`);
    // On Replit the telescope photo sits beside the map; in this checkout (no picture folder) the map shows alone.
    assert.match(page.body, /<figure class="star-map">\s*<div class="star-map-scroll"[^>]*><svg/, slug);
    assert.ok(page.body.includes(`>${home.replace("'", "&#39;")}</tspan>`) || page.body.includes(`>${home}</tspan>`), `${slug} highlights ${home}`);
  }
  const hathors = await call("/teachings/hathors");
  assert.doesNotMatch(hathors.body, /class="star-map"/);
});

test("Samadhi's two council paintings are on the Galactic Federation page with the AI-painted caption", async () => {
  for (const f of ["galactic-federation", "council-for-earth"]) {
    const img = await call(`/images/${f}.jpg`);
    assert.equal(img.status, 200, f);
    assert.equal(img.headers["Content-Type"], "image/jpeg", f);
  }
  const gfl = await call("/teachings/galactic-federation-of-light");
  assert.match(gfl.body, /<img src="\/images\/council-for-earth\.jpg"[^>]*alt="Star beings of many kinds/);
  assert.equal(gfl.body.split("AI-painted artwork for SAMADHI LOVE, as the teachings describe them.").length - 1, 2);
});

test("Samadhi's star family pictures are served, and nothing outside that folder can be reached through it", async () => {
  for (const f of ["sirians", "andromedans", "arcturians", "orions-of-light", "pleiadians", "lyrans", "humans"]) {
    const img = await call(`/images/star-families/${f}.jpg`);
    assert.equal(img.status, 200, f);
    assert.equal(img.headers["Content-Type"], "image/jpeg", f);
  }
  assert.equal((await call("/images/star-families/no-such-family.jpg")).status, 404);
  assert.notEqual((await call("/images/star-families/..%2F..%2Fserver.jpg")).status, 200);
  const hathors = await call("/teachings/hathors");
  assert.match(hathors.body, /<img src="\/images\/star-hathors\.jpg"/);
});

test("the Humans page tells the story of the fall and the return, with its sources and an honest note", async () => {
  const page = await call("/teachings/humans");
  assert.equal(page.status, 200);
  for (const fact of ["Genesis 1:27", "khalifa", "Isaac Luria", "as long as the divine nature lasted in them", "Edgar Cayce", "Philip Sclater", "Luke 15:24", "love and compassion", "why-we-came"]) assert.ok(page.body.includes(fact), fact);
});

test("the Prayers tab holds six short prayers, shown line by line, with the Quran's mercy prayers in Arabic", async () => {
  const tab = await call("/library?tab=prayers");
  assert.equal(tab.status, 200);
  for (const slug of ["prayer-archangel-raphael-healing", "prayer-archangel-zadkiel-mercy", "prayer-for-mercy-from-the-quran", "prayer-to-jesus", "prayer-to-mother-mary", "prayer-of-the-one-light"]) {
    assert.ok(tab.body.includes(`/teachings/${slug}`), slug);
    const page = await call(`/teachings/${slug}`);
    assert.equal(page.status, 200, slug);
    assert.match(page.body, /<blockquote><p>[^<]+<br>/, slug);
    assert.doesNotMatch(page.body, /\\(<br>|<\/p>)/, slug);
  }
  const quran = await call("/teachings/prayer-for-mercy-from-the-quran");
  for (const t of ["رَبِّ اغْفِرْ وَارْحَمْ", "23:118", "7:23", "Ya-Sin"]) assert.ok(quran.body.includes(t), t);
  assert.match(quran.body, /<p class="arabic" dir="rtl" lang="ar">رَبِّ اغْفِرْ/);
  const med = await call("/teachings/meditation-and-prayer");
  assert.ok(med.body.includes('href="/library?tab=prayers#tab-content"'));
});

test("the Great Flood tab sits beside The Human Story with its four teachings", async () => {
  const ids = categories.map((c) => c.id);
  assert.equal(ids.indexOf("great-flood"), ids.indexOf("human-story") + 2, "after The Human Story and Beyond the Veil");
  const home = await call("/");
  assert.match(home.body, /<nav class="nav[^]*href="\/library\?tab=great-flood#tab-content"/, "in the menu");
  const lib = await call("/library?tab=great-flood");
  assert.equal(lib.status, 200);
  for (const t of ["One Memory, Many Peoples", "The Flood Stories of the World", "When the Ice Melted", "The Great Civilizations and the Fall"]) assert.ok(lib.body.includes(t), t);
  for (const slug of ["the-great-flood", "flood-stories-of-the-world", "when-the-ice-melted", "great-civilizations-and-the-fall"]) {
    const page = await call(`/teachings/${slug}`);
    assert.equal(page.status, 200, slug);
  }
  const stories = await call("/teachings/flood-stories-of-the-world");
  assert.match(stories.body, /<p class="arabic" dir="rtl" lang="ar">وَقِيلَ يَا أَرْضُ ابْلَعِي/, "Quran 11:44 reads right to left");
  for (const t of ["Utnapishtim", "Atrahasis", "Genesis 7:11", "al-Judi", "Matsya", "Deucalion", "Popol Vuh", "Yu the Great", "Nunn"]) assert.ok(stories.body.includes(t), t);
  const science = await call("/teachings/when-the-ice-melted");
  for (const t of ["120 metres", "Meltwater Pulse 1A", "Younger Dryas", "Doggerland", "What the waters remember"]) assert.ok(science.body.includes(t), t);
  for (const t of ["Black Sea", "Most scientists do not accept", "no single flood"]) assert.ok(!science.body.includes(t), `no theory lines: ${t}`);
  const atlantis = await call("/teachings/atlantis");
  assert.match(atlantis.body, /Great Flood tab/, "Atlantis points to the new tab");
});

test("home presents the original artwork as a framed triptych with a portrait-first phone layout", async () => {
  const { readFileSync } = await import("node:fs");
  const { site } = await import("../lib/content.js");
  const { escapeHtml } = await import("../lib/md.js");
  const page = await call("/");
  assert.equal(page.status, 200);
  const header = page.body.match(/<header class="hero">([^]*?)<\/header>/)?.[0] || "";
  const prayer = header.match(/<img class="hero-prayer"[^>]*>/)?.[0] || "";
  const galaxy = header.match(/<img class="hero-galaxy"[^>]*>/)?.[0] || "";
  const portrait = header.match(/<img class="hero-centrepiece"[^>]*>/)?.[0] || "";
  assert.match(prayer, /src="\/images\/home-om-book\.jpg" width="960" height="536"/);
  assert.match(galaxy, /src="\/images\/home-temple-stars\.jpg" width="960" height="536"/);
  assert.match(portrait, /src="\/images\/home-sound-scroll\.jpg" width="1400" height="788"/);
  assert.equal((header.match(/class="hero-centrepiece"/g) || []).length, 1);
  assert.equal((header.match(/class="triptych-panel triptych-/g) || []).length, 3);
  assert.ok(header.indexOf(portrait) < header.indexOf(prayer) && header.indexOf(prayer) < header.indexOf(galaxy), "portrait-first reading order matches phones");
  assert.match(header, /<figcaption class="triptych-caption">♫ ✧ ❨ Music is for the soul ❩ ✧ ♫<\/figcaption>/, "the motto sits under the middle picture");
  assert.equal((header.match(/Music is for the soul/g) || []).length, 1, "shown once in the home header, not twice");
  assert.ok(header.includes(`<h1>${escapeHtml(site.name)}</h1><p class="lead">${escapeHtml(site.tagline)}</p>`), "title and tagline stay together and unchanged");
  assert.match(header, /Explore the Teachings/);
  assert.match(header, /Listen to the Music/);
  const image = await call("/images/home-cosmic-portrait.jpg");
  assert.equal(image.status, 200);
  assert.equal(image.headers["Content-Type"], "image/jpeg");
  const css = readFileSync(new URL("../public/site.css", import.meta.url), "utf8");
  const frame = css.match(/\.art-frame\s*\{([^}]+)\}/)?.[1] || "";
  assert.match(frame, /border:\s*1\.25px solid rgba\(212,\s*175,\s*55,\s*\.7\)/);
  assert.match(frame, /border-radius:\s*14px/);
  assert.match(frame, /box-shadow:/);
  const imageRule = css.match(/\.art-frame img\s*\{([^}]+)\}/)?.[1] || "";
  assert.match(imageRule, /width:\s*100%/);
  assert.match(imageRule, /height:\s*auto/);
  assert.match(css, /grid-template-columns:\s*1fr 1\.4fr 1fr/);
  assert.match(css, /grid-template-areas:\s*"left centre right"/);
  assert.match(css, /grid-template-areas:\s*"centre centre"\s*"left right"/);
  assert.match(css, /\.triptych-centre \.art-frame\s*\{[^}]*max-width:\s*1792px/);
  assert.doesNotMatch(css, /--hero-extra/, "retire the overlapping montage");
  const triptychRules = [...css.matchAll(/[^{}]*(?:\.hero-triptych|\.triptych-[a-z-]+)[^{}]*\{[^{}]*\}/g)].map((m) => m[0]).join("\n");
  assert.doesNotMatch(triptychRules, /mask-image:/, "the original triptych stays framed; only the separately approved hero portrait is feathered");
  assert.match(css, /@keyframes triptych-rise/);
  assert.match(css, /prefers-reduced-motion:\s*reduce[^]*?\.triptych-panel,\s*\.teachings-art-banner\s*\{\s*animation:\s*none/);
  for (const url of ["/gallery", "/library?tab=teachings", "/library?tab=prayers", "/library?tab=ages-of-the-world"]) {
    const other = await call(url);
    assert.ok(!other.body.includes("/images/home-cosmic-portrait.jpg"), `${url}: home artwork is not added here`);
  }
  const credits = await call("/credits");
  assert.match(credits.body, /Teachings banner and home portrait: Artwork by SAMADHI LOVE/);
});

test("inner pages use their title-matched backdrops and retain picture credits", async () => {
  const { placeForPage, pictureFor, backdropFor, creditFor } = await import("../lib/pictures.js");
  const { escapeHtml } = await import("../lib/md.js");
  const assignments = [
    ["/masters", "masters", "mount-kailash"],
    ["/library?tab=star-family", "star-family", "milky-way-hd"],
    ["/library?tab=philosophers", "philosophers", "parthenon"],
    ["/library?tab=wisdom", "wisdom", "angkor-wat"],
    ["/library?tab=sages-and-kings", "sages-and-kings", "baalbek"],
    ["/library?tab=mystics", "mystics", "taj-mahal"],
    ["/library?tab=chakras", "chakras", "orion-nebula"],
    ["/library?tab=human-story", "human-story", "giza"],
    ["/music", "music", "lyra-hd"],
    ["/videos", "videos", "orion-hd"],
    ["/podcasts", "podcasts", "delphi"],
    ["/gallery", "gallery", "pleiades-hd"],
    ["/about", "about", "stonehenge"],
    ["/contact", "contact", "venus-hd"],
    ["/credits", "credits", "machu-picchu"],
  ];
  const credits = await call("/credits");
  assert.equal(credits.status, 200);
  for (const [url, key, subject] of assignments) {
    assert.equal(placeForPage[key], subject, url);
    const page = await call(url);
    assert.equal(page.status, 200, url);
    const file = pictureFor(subject);
    // Candidate files are kept outside Git; a fresh checkout can have none.
    if (!file) {
      assert.doesNotMatch(page.body, /class="journey"/, url);
      continue;
    }
    const backdrop = backdropFor(file);
    assert.ok(page.body.includes(`--place:url('/${backdrop}')`), `${url}: backdrop`);
    const image = await call(`/${backdrop}`);
    assert.equal(image.status, 200, `${url}: image`);
    assert.equal(image.headers["Content-Type"], "image/jpeg", `${url}: image type`);
    const credit = creditFor(file);
    assert.ok(credit, `${url}: credit record`);
    for (const value of [credit.title, credit.author, credit.license]) {
      assert.ok(value && credits.body.includes(escapeHtml(value)), `${url}: credit ${value}`);
    }
    for (const url of [credit.licenseUrl, credit.source]) {
      const encoded = url?.replace(/\(/g, "%28").replace(/\)/g, "%29");
      assert.ok(encoded && credits.body.includes(`href="${escapeHtml(encoded)}"`), `credit link: ${url}`);
    }
  }
});

test("Restored by Samadhi: the sacred-geometry artwork tops Teachings and prayer-masters is on the Prayer to Jesus", async () => {
  const artwork = categories.find((c) => c.id === "teachings").artwork;
  assert.equal(artwork.src, "/images/teachings-sacred-geometry.jpg");
  const tab = await call("/library?tab=teachings");
  assert.ok(tab.body.includes('<figure class="teachings-art-banner art-frame"><img src="/images/teachings-sacred-geometry.jpg"'));
  const jesus = await call("/teachings/prayer-to-jesus");
  assert.ok(jesus.body.includes('src="/images/prayer-masters.jpg"'));
  const prayers = await call("/library?tab=prayers");
  assert.ok(prayers.body.includes("prayer-golden.jpg"), "restored by Samadhi");
  const { readFileSync } = await import("node:fs");
  const list = readFileSync(new URL("../public/images/replacements/LIST.md", import.meta.url), "utf8");
  assert.match(list, /Mystery-school symbols, masters, angels and star beings are welcome/);
  assert.ok(!/skin|totem|disputed/i.test(list), "no rules on skin tones, masks or disputed sites");
  assert.ok(!/holy names used as decoration/.test(list));
  const guide = readFileSync(new URL("../WRITING-GUIDE.md", import.meta.url), "utf8");
  assert.match(guide.split("\n").slice(0, 4).join(" "), /Every page is written for seekers who are ready and questioning/);
});

test("reviewed nude artworks are not used by teachings, masters or the chooser", async () => {
  const retired = /\/candidates\/(?:(?:the-deluge-dore|the-deluge-michelangelo|school-of-athens|death-of-socrates)\/|mary\/(?:sistine-madonna|immaculate-conception)(?:\.w960)?\.jpg|archangel-michael\/(?:michael-defeats-satan|saint-michael-vanquishing-satan)(?:\.w960)?\.jpg)/;
  for (const url of ["/masters", ...categories.flatMap(c => c.items.map(it => `/teachings/${it.slug}`))]) {
    const page = await call(url);
    assert.equal(page.status, 200, url);
    assert.doesNotMatch(page.body, retired, url);
  }
  const { pages } = await import("../lib/pages.js");
  assert.doesNotMatch(pages.choose(), retired);
  const { pictureFor, pictureForTeaching } = await import("../lib/pictures.js");
  for (const subject of ["the-deluge-dore", "the-deluge-michelangelo", "school-of-athens", "death-of-socrates"]) {
    assert.equal(pictureFor(subject), null, `${subject}: cannot return as a fallback`);
    assert.ok(!Object.values(pictureForTeaching).flat().includes(subject));
  }
});

test("civilizations shows Baalbek and the flood tablet in order with correct replacement credits", async () => {
  const { pictureFor, backdropFor, creditFor } = await import("../lib/pictures.js");
  const { escapeHtml } = await import("../lib/md.js");
  const page = await call("/teachings/great-civilizations-and-the-fall");
  const images = [...page.body.matchAll(/<figure class="cover"><img src="([^"]+)"/g)].map(m => m[1]);
  const expected = ["baalbek", "flood-tablet"].map(pictureFor).filter(Boolean);
  assert.deepEqual(images, expected.map(file => "/" + backdropFor(file)));
  const replacements = [
    ["/teachings/the-great-flood", "flood-tablet"],
    ["/teachings/philosophers-on-the-human-path", "parthenon"],
    ["/teachings/death-of-socrates", "socrates-bust"],
    ["/masters", "mary"],
    ["/masters", "archangel-michael"],
  ];
  const credits = await call("/credits");
  for (const [url, subject] of replacements.concat(expected.map(file => ["/teachings/great-civilizations-and-the-fall", file]))) {
    const file = subject.startsWith("candidates/") ? subject : pictureFor(subject);
    if (!file) continue; // Candidate assets are intentionally not tracked in Git.
    const shown = await call(url);
    assert.ok(shown.body.includes(`src="/${backdropFor(file)}"`), `${url}: ${file}`);
    const credit = creditFor(file);
    assert.ok(credit && credit.license && credit.source, file);
    assert.ok(credits.body.includes(escapeHtml(credit.title)), `${file}: credited title`);
    for (const link of [credit.licenseUrl, credit.source]) {
      const encoded = link.replace(/\(/g, "%28").replace(/\)/g, "%29");
      assert.ok(credits.body.includes(`href="${escapeHtml(encoded)}"`), `${file}: credit link`);
    }
  }
});

test("only the Prayers tab overlays Samadhi's quote on its existing angels picture, with a narrow-screen fallback", async () => {
  const tab = await call("/library?tab=prayers");
  assert.equal(tab.status, 200);
  assert.match(tab.body, /<figure class="cover tab-wide prayer-quote-cover"><figcaption class="prayer-image-caption">/);
  for (const line of [
    "If we all pray to One God, share One Creator,",
    "and return to that same One God—",
    "why do we destroy each other",
    "just to reach Him?",
    "Did God ever ask for that?",
  ]) assert.ok(tab.body.includes(`<span>${line}</span>`), line);
  assert.match(tab.body, /<p class="prayer-image-signature">— Samadhi-Love<\/p>/);
  assert.doesNotMatch(tab.body, /<strong>Did God ever ask for that\?<\/strong>/);
  assert.match(tab.body, /<\/figcaption><img src="\/images\/prayer-golden\.jpg"/, "the unchanged picture stays separate from the live text");
  const css = (await call("/site.css")).body;
  assert.match(css, /\.prayer-image-caption \{[^}]*text-align: left;/, "quote and signature stay in the top-left corner");
  assert.match(css, /\.prayer-image-caption \{[^}]*position: absolute;[^}]*width: 32%;/, "the live text overlays the actual picture rather than a separate side panel");
  assert.doesNotMatch(css, /\.prayer-quote-cover::before/, "no extra sky image is added");
  assert.match(css, /\.prayer-image-quote \{[^}]*font-weight: 400;/);
  assert.match(css, /\.prayer-image-signature \{[^}]*color: #fff;/);
  assert.match(css, /@media \(max-width: 800px\) \{[^]*?\.prayer-quote-cover > img \{ order: -1; \}/, "phones put the same quote below the picture instead of over faces");
  assert.doesNotMatch((await call("/library?tab=teachings")).body, /prayer-image-caption/);
  assert.doesNotMatch((await call("/")).body, /prayer-image-caption/);
});

test("the prayer page opens with its all-paths picture, and every page keeps the place picture as a bottom band", async () => {
  const img = await call("/images/prayer.jpg");
  assert.equal(img.status, 200);
  const page = await call("/teachings/meditation-and-prayer");
  assert.match(page.body, /<figure class="cover"><img src="\/images\/prayer-left\.jpg"[^>]*alt="A great crowd of people of many faiths/);
  const css = (await call("/site.css")).body;
  assert.match(css, /\.journey::after \{[^}]*bottom: 0;/);
});

test("Knowledge & Insight tab: food, compassion, processed food and the sacred seed", async () => {
  const ids = categories.map((c) => c.id);
  assert.equal(ids.indexOf("knowledge"), ids.indexOf("teachings") + 1, "right beside Teachings");
  const home = await call("/");
  assert.match(home.body, /<nav class="nav[^]*href="\/library\?tab=knowledge#tab-content"/, "in the menu");
  const lib = await call("/library?tab=knowledge");
  assert.equal(lib.status, 200);
  for (const t of ["Food Is Energy", "Compassion on the Plate", "Processed Foods and Meats", "The Sacred Seed"]) assert.ok(lib.body.includes(t), t);
  const pages = { "food-is-energy": ["SMILES", "Sattvic", "not medical advice"],
    "compassion-on-the-plate": ["Govinda", "Go Mata", "tza&#39;ar ba&#39;alei chayim|tza'ar ba'alei chayim", "Temple Grandin"],
    "processed-foods-and-meats": ["NOVA", "carcinogenic to humans", "the higher the risk"],
    "the-sacred-seed": ["Niddah 13a", "Even HaEzer 23:1", "dhatu kshaya", "Never despair", "every soul can begin again", "Lilith", "Genesis 38:9", "Tikkun HaKlali", "brahmacharya", "What medicine says", "No shame"] };
  for (const [slug, words] of Object.entries(pages)) {
    const page = await call(`/teachings/${slug}`);
    assert.equal(page.status, 200, slug);
    for (const w of words) assert.match(page.body, new RegExp(w), `${slug}: ${w}`);
  }
});

test("Krishna and Shiva stand on each side of the Knowledge & Insight heading", async () => {
  const lib = await call("/library?tab=knowledge");
  assert.match(lib.body, /<div class="tab-flank"><img class="tab-side" src="\/images\/krishna\.jpg"[^]*<h2[^>]*class="section-title"[^>]*>Knowledge &amp; Insight<\/h2>[^]*<img class="tab-side" src="\/images\/shiva\.jpg"/);
  const plate = await call("/teachings/compassion-on-the-plate");
  assert.match(plate.body, /<figure class="cover"><img src="\/images\/jesus-animals\.jpg"/, "the Good Shepherd picture tops Compassion on the Plate");
  for (const f of ["/images/krishna.jpg", "/images/shiva.jpg", "/images/jesus-animals.jpg"]) assert.equal((await call(f)).status, 200, f);
  const other = await call("/library?tab=great-flood");
  assert.ok(!other.body.includes("tab-flank"), "other tabs unchanged");
});

test("Tree of Life: its own branch after the Chakras, with the Sefirot drawing and all eight pages", async () => {
  const ids = categories.map((c) => c.id);
  // The Human Aura (Dec 6 2026) sits between: Chakras, then the Aura, then the Tree of Life.
  assert.equal(ids.indexOf("aura"), ids.indexOf("chakras") + 1);
  assert.equal(ids.indexOf("tree-of-life"), ids.indexOf("aura") + 1);
  const home = await call("/");
  assert.match(home.body, /href="\/library\?tab=tree-of-life#tab-content"/);
  const tab = await call("/library?tab=tree-of-life");
  assert.equal(tab.status, 200);
  const slugs = ["the-tree-of-life", "the-ten-sefirot", "the-four-worlds", "the-breaking-of-the-vessels", "tree-of-life-in-scripture", "the-world-trees", "the-tree-in-the-western-mysteries", "living-the-tree-of-life"];
  for (const s of slugs) {
    assert.ok(tab.body.includes(`href="/teachings/${s}"`), s);
    const page = await call(`/teachings/${s}`);
    assert.equal(page.status, 200, s);
    assert.doesNotMatch(page.body, /\{\{/, s);
  }
  const sef = await call("/teachings/the-ten-sefirot");
  assert.match(sef.body, /<svg viewBox="0 0 400 700"[^>]*role="img"/);
  const tree = sef.body.slice(sef.body.indexOf('<svg viewBox="0 0 400 700"'), sef.body.indexOf("</svg>", sef.body.indexOf('<svg viewBox="0 0 400 700"')));
  assert.equal((tree.match(/<line x1=/g) || []).length, 22);
  for (const n of ["Keter", "Chokhmah", "Binah", "Chesed", "Gevurah", "Tiferet", "Netzach", "Hod", "Yesod", "Malkhut"]) assert.ok(sef.body.includes(`>${n}</text>`), n);
  const trees = await call("/teachings/the-world-trees");
  assert.match(trees.body, /I ween that I hung on the windy tree,<br>Hung there for nights full nine;<br>/);
});

test("Knowledge & Insight: the six healthy-living pages are listed and render", async () => {
  const tab = await call("/library?tab=knowledge");
  for (const s of ["the-three-whites", "fried-foods-and-the-third-eye", "fluoride-and-the-pineal-gland", "soft-drinks-and-energy-drinks", "artificial-food-colours", "drinking-water-wisely"]) {
    assert.ok(tab.body.includes(`href="/teachings/${s}"`), s);
    const page = await call(`/teachings/${s}`);
    assert.equal(page.status, 200, s);
    assert.match(page.body, /not medical advice/, s);
    assert.match(page.body, /<h2[^>]*>Sources<\/h2>/, s);
  }
});

test("Homer tab and the eight new teachers render with their pictures", async () => {
  const ids = categories.map((c) => c.id);
  assert.equal(ids.indexOf("homer"), ids.indexOf("shakespeare") + 1);
  const tab = await call("/library?tab=homer");
  for (const s of ["homer-the-man-and-the-mystery", "the-iliad-and-the-odyssey", "the-spiritual-homer"]) assert.ok(tab.body.includes(`href="/teachings/${s}"`), s);
  const pics = { "homer-the-man-and-the-mystery": "homer", "hermes-trismegistus": "hermes", zoroaster: "zoroaster", orpheus: "orpheus", epictetus: "epictetus", "adi-shankara": "shankara", patanjali: "patanjali", hafiz: "hafiz" };
  for (const [slug, img] of Object.entries(pics)) {
    const page = await call(`/teachings/${slug}`);
    assert.equal(page.status, 200, slug);
    assert.ok(page.body.includes(`/images/${img}.jpg`), slug);
    const file = await call(`/images/${img}.jpg`);
    assert.equal(file.status, 200, img);
  }
  const jung = await call("/teachings/carl-jung");
  assert.equal(jung.status, 200);
  assert.match(jung.body, /\/images\/jung-mandala\.jpg/);
  assert.doesNotMatch(jung.body, /\{\{/);
  const phil = await call("/library?tab=philosophers");
  for (const s of ["zoroaster", "epictetus", "carl-jung"]) assert.ok(phil.body.includes(`href="/teachings/${s}"`), s);
  const herm = await call("/library?tab=hermetic-wisdom");
  for (const s of ["hermes-trismegistus", "orpheus"]) assert.ok(herm.body.includes(`href="/teachings/${s}"`), s);
  const myst = await call("/library?tab=mystics");
  for (const s of ["adi-shankara", "hafiz"]) assert.ok(myst.body.includes(`href="/teachings/${s}"`), s);
  const yoga = await call("/library?tab=yoga-kriya");
  assert.ok(yoga.body.includes('href="/teachings/patanjali"'), "patanjali");
});

test("Blessing & Gratitude tab: four pages, placed before Prayers, with Samadhi's sunrise picture", async () => {
  const ids = categories.map((c) => c.id);
  assert.equal(ids.indexOf("blessing"), ids.indexOf("prayers") - 1);
  const tab = await call("/library?tab=blessing");
  for (const s of ["blessing-god", "the-power-of-gratitude", "the-power-of-affirmations", "a-day-of-blessing"]) {
    assert.ok(tab.body.includes(`href="/teachings/${s}"`), s);
    const page = await call(`/teachings/${s}`);
    assert.equal(page.status, 200, s);
    assert.doesNotMatch(page.body, /\{\{/, s);
  }
  const bless = await call("/teachings/blessing-god");
  assert.ok(bless.body.includes('src="/images/sunrise-praise.jpg"'));
  assert.match(bless.body, /Modeh ani lefanecha/);
});

test("Beyond the Veil sits beside The Human Story with seven pages, drawn art, sources and care notes", async () => {
  const ids = categories.map((c) => c.id);
  assert.equal(ids.indexOf("beyond-the-veil"), ids.indexOf("human-story") + 1);
  const home = await call("/");
  assert.match(home.body, /href="\/library\?tab=beyond-the-veil#tab-content"/);
  const tab = await call("/library?tab=beyond-the-veil");
  assert.equal(tab.status, 200);
  const slugs = ["beyond-the-veil", "out-of-body-travel-and-astral-projection", "near-death-experiences", "remote-viewing", "channeling", "walking-safely-beyond-the-veil"];
  for (const slug of slugs) {
    assert.ok(tab.body.includes(`/teachings/${slug}`), `tab links ${slug}`);
    const page = await call(`/teachings/${slug}`);
    assert.equal(page.status, 200, slug);
    assert.match(page.body, /<h2[^>]*>Sources<\/h2>/, `${slug} has sources`);
    assert.doesNotMatch(page.body, /\{\{veil-/, `${slug} has no leftover placeholders`);
  }
  for (const slug of ["out-of-body-travel-and-astral-projection", "near-death-experiences", "remote-viewing", "channeling", "light-language"]) {
    const page = await call(`/teachings/${slug}`);
    assert.match(page.body, /<figure class="cross-hero (veil-figure"><svg|sl-photo")/, `${slug} has its picture`);
  }
  const nde = await call("/teachings/near-death-experiences");
  for (const fact of ["344", "18%", "2,060", "never something to seek"]) assert.ok(nde.body.includes(fact), fact);
  const ll = await call("/teachings/light-language");
  for (const fact of ["Acts 2:4", "Hildegard", "Newberg", "Samadhi&#39;s view|Samadhi's view"]) assert.match(ll.body, new RegExp(fact));
});

test("Light Language keeps both original sections in one tab and redirects the old video tab", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  const fam = libraryFamilies.find((f) => f.id === "spiritual");
  assert.ok(fam.tabs.indexOf("light-language") === fam.tabs.indexOf("beyond-the-veil") + 1);
  assert.ok(fam.tabs.indexOf("light-language-videos") === fam.tabs.indexOf("light-language") + 1);
  const tab = await call("/library?tab=light-language");
  assert.ok(tab.body.includes("/teachings/light-language"));
  const vtab = await call("/library?tab=light-language-videos");
  assert.equal(vtab.status, 302);
  assert.equal(vtab.headers.Location, "/library?tab=light-language#tab-content");
  assert.ok(tab.body.includes("/teachings/light-language-healing-videos"));
  const ll = await call("/teachings/light-language");
  assert.ok(ll.body.includes("/teachings/light-language-healing-videos"));
  assert.doesNotMatch(ll.body, /youtube-nocookie/);
  const v = await call("/teachings/light-language-healing-videos");
  assert.equal(v.status, 200);
  assert.equal((v.body.match(/youtube-nocookie\.com\/embed\//g) || []).length, 11, "5 healing + 6 activation videos");
  assert.match(v.body, /Listen many times and repeat/);
  assert.doesNotMatch(v.body, /\{\{veil-/);
});

test("Sacred Geometry tab follows Tree of Life with six pages, exact drawings, CSS toggles and gentle history notes", async () => {
  const ids = categories.map((c) => c.id);
  assert.equal(ids.indexOf("sacred-geometry"), ids.indexOf("tree-of-life") + 1);
  const home = await call("/");
  assert.match(home.body, /href="\/library\?tab=sacred-geometry#tab-content"/);
  const slugs = ["sacred-geometry", "the-symbols-of-sacred-geometry", "the-five-platonic-solids", "the-golden-ratio-and-fibonacci", "sacred-geometry-in-architecture", "sacred-geometry-what-history-records"];
  const tab = await call("/library?tab=sacred-geometry");
  for (const slug of slugs) {
    assert.ok(tab.body.includes(`/teachings/${slug}`), slug);
    const page = await call(`/teachings/${slug}`);
    assert.equal(page.status, 200, slug);
    assert.match(page.body, /<h2[^>]*>Sources<\/h2>/, `${slug} has sources`);
    assert.doesNotMatch(page.body, /\{\{(geo|tree)-/, `${slug} has no leftover placeholders`);
    assert.doesNotMatch(page.body, /<script(?![^>]*\b(?:src=|type="application\/ld\+json"))/, `${slug} has no inline script`);
  }
  const sym = await call("/teachings/the-symbols-of-sacred-geometry");
  assert.equal((sym.body.match(/<figure class="cross-hero sgx">/g) || []).length, 10, "ten exact drawings");
  assert.match(sym.body, /tol-figure/, "the Tree of Life drawing is reused");
  assert.match(sym.body, /<input type="checkbox" id="sgx-metatron-l" class="sgx-lines">/);
  assert.match(sym.body, /<label for="sgx-metatron-l">Show the 13 circles<\/label>/);
  const meta = sym.body.split('<figure class="cross-hero sgx">').find((part) => part.includes('id="metatron-t"')).split("</svg>")[0];
  assert.equal((meta.match(/<line /g) || []).length, 78, "Metatron's Cube has 78 lines");
  for (const t of ["√3", "137.5°", "43", "Euclid"]) assert.ok(sym.body.includes(t), t);
  const css = (await call("/site.css")).body;
  assert.match(css, /\.sgx-lines:checked ~ svg \.sg-c \{ opacity: 1; \}/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.sgx-spin/);
  const hist = await call("/teachings/sacred-geometry-what-history-records");
  for (const t of ["red ochre", "late 20th century", "No ancient plan"]) assert.ok(hist.body.includes(t), t);
  assert.doesNotMatch(hist.body, /\bmyth\b/i, "gentle wording, no 'myth' labels");
});

test("Philosophy pages open the Philosophers tab with the owl, six branch cards and the every-seeker message", async () => {
  const tabItems = categories.find((c) => c.id === "philosophers").items.map((i) => i.slug);
  const slugs = ["what-is-philosophy", "the-six-branches-of-philosophy", "who-is-a-philosopher", "philosophy-as-medicine-for-the-soul"];
  assert.deepEqual(tabItems.slice(0, 4), slugs);
  assert.ok(tabItems.includes("socrates") && tabItems.includes("carl-jung"), "existing philosophers kept");
  for (const slug of slugs) {
    const page = await call(`/teachings/${slug}`);
    assert.equal(page.status, 200, slug);
    assert.match(page.body, /<h2[^>]*>Sources<\/h2>/, `${slug} has sources`);
    assert.doesNotMatch(page.body, /\{\{philo-/, `${slug} has no leftover placeholders`);
    assert.doesNotMatch(page.body, /<script(?![^>]*\b(?:src=|type="application\/ld\+json"))/, `${slug} has no inline script`);
  }
  const what = await call("/teachings/what-is-philosophy");
  assert.ok(what.body.includes('src="/images/athena-owl.jpg"'), "Samadhi's owl picture");
  for (const t of ["love of wisdom", "Pythagoras", "darshana", "ubuntu", "Samadhi"]) assert.ok(what.body.includes(t), t);
  const branches = await call("/teachings/the-six-branches-of-philosophy");
  assert.equal((branches.body.match(/class="philo-card"/g) || []).length, 6, "six branch cards");
  assert.equal((branches.body.match(/class="philo-icon"/g) || []).length, 6, "six emblems");
  const who = await call("/teachings/who-is-a-philosopher");
  for (const t of ["stonemason", "born a slave", "weaver", "shoemaker", "You may be one of them"]) assert.ok(who.body.includes(t), t);
  const css = (await call("/site.css")).body;
  assert.match(css, /\.philo-grid \{/);
});

test("Philosophy tab: menu name The Great Philosophers, full heading", async () => {
  const home = await call("/");
  assert.match(home.body, /href="\/library\?tab=philosophers#tab-content"[^>]*>The Great Philosophers</);
  const tab = await call("/library?tab=philosophers");
  assert.ok(tab.body.includes("Philosophy and the Great Philosophers"));
});

test("Tree of Life explorer and chakra lotuses: animated drawings driven by CSS only", async () => {
  const sef = await call("/teachings/the-ten-sefirot");
  assert.equal((sef.body.match(/name="tx-step"/g) || []).length, 7, "seven explorer steps");
  for (const t of ["The lightning flash", "The path of return", "The 22 paths", "Four worlds", "thirty-two paths of wisdom"]) assert.ok(sef.body.includes(t), t);
  assert.equal((sef.body.match(/class="tx-path"/g) || []).length, 22, "22 paths animate");
  assert.doesNotMatch(sef.body, /\{\{tree-/);
  const counts = { "chakra-root": 4, "chakra-sacral": 6, "chakra-solar-plexus": 10, "chakra-heart": 12, "chakra-throat": 16 };
  for (const [slug, n] of Object.entries(counts)) {
    const page = await call(`/teachings/${slug}`);
    if (page.body.includes('class="cross-hero lx lx-photo"')) { assert.match(page.body, /<image href="\/images\/chakra-/); assert.match(page.body, /class="lx-spin"/); continue; }
    const fig = page.body.split('<figure class="cross-hero lx">')[1].split("</svg>")[0];
    const fill = fig.split('class="lx-fill"')[1].split("</g>")[0];
    assert.equal((fill.match(/<path /g) || []).length, n, `${slug} has ${n} petals`);
    assert.doesNotMatch(page.body, /\{\{lotus-/);
  }
  const all = await call("/teachings/the-seven-chakras");
  assert.match(all.body, /id="lx-all-r" class="lx-rise"/);
  assert.equal((all.body.match(/class="lx-node"/g) || []).length, 14, "seven lights on the picture and seven lotuses on the drawing, side by side");
  assert.match(all.body, /class="lx-pair"/);
  assert.match(all.body, /lx-alld-s/);
  const css = (await call("/site.css")).body;
  assert.match(css, /#tx-flash:checked ~ svg \.tx-l-flash/);
  assert.match(css, /\.lx-rise:checked ~ svg \.lx-dot/);
});

test("Animated Tree of Life and chakra lotuses render with CSS-only buttons", async () => {
  const tree = await call("/teachings/the-ten-sefirot");
  assert.match(tree.body, /<figure class="cross-hero tolx">/);
  for (const id of ["tree", "pillars", "flash", "return", "paths", "triads", "worlds"]) assert.match(tree.body, new RegExp(`<input type="radio" name="tx-step" id="tx-${id}"`), id);
  assert.equal((tree.body.match(/class="tx-path"/g) || []).length, 22, "22 paths animate");
  assert.doesNotMatch(tree.body, /\{\{tree-/);
  const petals = { 1: 4, 2: 6, 3: 10, 4: 12, 5: 16, 6: 2 };
  const slugs = { 1: "chakra-root", 2: "chakra-sacral", 3: "chakra-solar-plexus", 4: "chakra-heart", 5: "chakra-throat", 6: "chakra-third-eye", 7: "chakra-crown" };
  for (const [n, slug] of Object.entries(slugs)) {
    const page = await call(`/teachings/${slug}`);
    assert.match(page.body, new RegExp(`id="lx-c${n}-c" class="lx-col"`), slug);
    assert.doesNotMatch(page.body, /\{\{lotus-/, slug);
    if (petals[n] && !page.body.includes('class="cross-hero lx lx-photo"')) {
      const fill = page.body.split('<g class="lx-fill"')[1].split("</g>")[0];
      assert.equal((fill.match(/<path /g) || []).length, petals[n], `${slug} has ${petals[n]} petals`);
    }
  }
  const all = await call("/teachings/the-seven-chakras");
  assert.match(all.body, /id="lx-all-r" class="lx-rise"/);
  const css = (await call("/site.css")).body;
  assert.match(css, /#tx-flash:checked ~ svg \.tx-l-flash/);
  assert.match(css, /\.lx-col:checked ~ svg \.lx-fill/);
});

test("Sacred Texts tab: five pages, emblems, 231 gates and history notes", async () => {
  const ids = categories.map((c) => c.id);
  assert.equal(ids.indexOf("sacred-texts"), ids.indexOf("sacred-geometry") + 1);
  const home = await call("/");
  assert.match(home.body, /href="\/library\?tab=sacred-texts#tab-content"/);
  const slugs = ["sacred-texts", "the-torah", "sefer-yetzirah", "the-zohar", "the-books-of-enoch", "sacred-texts-what-history-records"];
  for (const slug of slugs) {
    const page = await call(`/teachings/${slug}`);
    assert.equal(page.status, 200, slug);
    assert.match(page.body, /<h2[^>]*>Sources<\/h2>/, `${slug} has sources`);
    assert.doesNotMatch(page.body, /\{\{(text|prophet)-/, `${slug} has no leftover placeholders`);
    assert.doesNotMatch(page.body, /<script(?![^>]*\b(?:src=|type="application\/ld\+json"))/, `${slug} has no inline script`);
  }
  const sy = await call("/teachings/sefer-yetzirah");
  const gates = sy.body.split('class="sg-c"')[1].split("</g>")[0];
  assert.equal((gates.match(/<line /g) || []).length, 231, "231 gates");
  assert.match(sy.body, /id="st-cube-t"/);
  const ov = await call("/teachings/sacred-texts");
  for (const t of ["Peshat", "Remez", "Derash", "Sod", "Hagigah"]) assert.ok(ov.body.includes(t), t);
  const hist = await call("/teachings/sacred-texts-what-history-records");
  for (const t of ["Moses de Le", "Dead Sea Scrolls", "1558"]) assert.ok(hist.body.includes(t), t);
});

test("Prophets & Teachers tab: overview with filters, golden rule strip and nine emblem pages, no portraits", async () => {
  const ids = categories.map((c) => c.id);
  assert.equal(ids.indexOf("prophets"), ids.indexOf("masters") + 1);
  const home = await call("/");
  assert.match(home.body, /href="\/library\?tab=prophets#tab-content"/);
  const ov = await call("/teachings/prophets-and-teachers");
  assert.equal((ov.body.match(/class="pf-card /g) || []).length, 18, "eighteen cards: the ten, plus Noah, Isaac, Jacob, Joseph, Solomon, Elijah, Mary and John (Nov 2026)");
  for (const f of ["all", "abr", "dha", "per", "sik"]) assert.match(ov.body, new RegExp(`id="pf-${f}"`), f);
  assert.equal((ov.body.match(/class="pf-gold-card"/g) || []).length, 8, "golden rule strip");
  assert.match(ov.body, /do not teach reincarnation/);
  assert.match(ov.body, /gilgul/);
  const slugs = ["enoch", "abraham", "moses", "zarathushtra", "the-buddha", "isaiah-jeremiah-ezekiel", "jesus-of-nazareth", "muhammad", "krishna-and-rama", "guru-nanak"];
  for (const slug of slugs) {
    const page = await call(`/teachings/${slug}`);
    assert.equal(page.status, 200, slug);
    assert.match(page.body, /class="pf-hero-art"|class="cross-hero sl-photo"/, `${slug} has its emblem or Samadhi's symbol picture`);
    assert.ok(!/class="cross-hero sl-photo"/.test(page.body) || /does not picture the prophets' faces/.test(page.body), `${slug} keeps the respect note`);
    assert.match(page.body, /<h2[^>]*>Sources<\/h2>/, `${slug} has sources`);
    assert.doesNotMatch(page.body, /\{\{prophet-/, slug);
  }
  const m = await call("/teachings/muhammad");
  assert.doesNotMatch(m.body.split("<main")[1] || m.body, /<img [^>]*alt="[^"]*Muhammad/i, "no picture of the Prophet");
  const css = (await call("/site.css")).body;
  assert.match(css, /#pf-abr:checked ~ \.pf-grid \.pf-card:not\(\.pf-abr\)/);
});

test("Enoch: Idris page in Prophets & Teachers and The Books of Enoch in Sacred Texts, cross-linked", async () => {
  const e = await call("/teachings/enoch");
  for (const t of ["he was not; for God took him", "Idris", "fourth heaven", "Metatron", "Hebrews 11:5"]) assert.ok(e.body.includes(t), t);
  assert.match(e.body, /href="\/teachings\/the-books-of-enoch"/);
  const b = await call("/teachings/the-books-of-enoch");
  for (const t of ["Watchers", "364 days", "360 books", "Rabbi Ishmael", "Ethiopian and Eritrean Orthodox", "John Dee", "modern name"]) assert.ok(b.body.includes(t), t);
  assert.match(b.body, /id="st-heavens-t"/);
  assert.match(b.body, /id="st-sungates-t"/);
  assert.doesNotMatch(b.body, /\{\{text-/);
  const m = await call("/teachings/archangel-metatron");
  assert.match(m.body, /href="\/teachings\/enoch"/);
});

test("Start Here and Practices: where to begin, glossary, principles, breath guides, trataka, prompts and opt-in sound", async () => {
  const home = await call("/");
  assert.match(home.body, /href="\/library\?tab=start#tab-content"/);
  assert.match(home.body, /href="\/library\?tab=practices#tab-content"/);
  const lib = await call("/library");
  assert.match(lib.body, /<link rel="canonical" href="[^"]*\/library">/, "library opens on Foundations, and the Foundations tab points to it");
  for (const slug of ["where-to-begin", "glossary", "principles-and-care", "practices-and-inner-work", "breath-of-peace", "trataka", "questions-to-sit-with", "sound-for-stillness"]) {
    const page = await call(`/teachings/${slug}`);
    assert.equal(page.status, 200, slug);
    assert.doesNotMatch(page.body, /\{\{(practice|start)-/, `${slug} has no leftover placeholders`);
    assert.doesNotMatch(page.body, /<script(?![^>]*\b(?:src=|type="application\/ld\+json"))/, `${slug} has no inline script`);
  }
  const breath = await call("/teachings/breath-of-peace");
  for (const k of ["belly", "box", "nadi", "kapal"]) assert.match(breath.body, new RegExp(`data-px-pacer="${k}"`), k);
  assert.match(breath.body, /<script src="\/practice\.js\?v=/);
  assert.match(breath.body, /Please do not practise Kapalbhati/);
  assert.match(breath.body, /data-sound="off" aria-pressed="true"/, "silence is the default");
  assert.doesNotMatch(breath.body, /data-px-chimes checked/, "chimes are off until chosen");
  const tk = await call("/teachings/trataka");
  assert.equal((tk.body.match(/name="tk-shape"/g) || []).length, 4);
  const gl = await call("/teachings/glossary");
  assert.ok((gl.body.match(/class="gl-item"/g) || []).length >= 70, "glossary has at least 70 words");
  assert.match(gl.body, /Sefirot/);
  const care = await call("/teachings/principles-and-care");
  assert.match(care.body, /988/);
  const sound = await call("/teachings/sound-for-stillness");
  assert.match(sound.body, /not supported by research/);
  const plain = await call("/teachings/the-torah");
  assert.doesNotMatch(plain.body, /practice\.js/, "the practice script loads only where needed");
  const js = await call("/practice.js");
  assert.equal(js.status, 200);
});

test("Navigation: seven top items (Community added Nov 29, 2026), Library panel in seven families, every tab reachable, grouped Library page", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  const home = await call("/");
  const desk = home.body.match(/<div class="nav-links">[\s\S]*?<\/div>\n<details class="nav-menu">/)[0];
  const top = desk.replace(/<div class="nav-panel[\s\S]*?<\/details>/g, "</details>");
  assert.deepEqual([...top.matchAll(/<summary[^>]*>([^<]+)</g)].map((m) => m[1].trim()), ["Library", "Music"]);
  assert.deepEqual([...top.matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map((m) => m[1]), ["Masters &amp; Angels", "Versual Studio", "Community", "About", "Contact"]);
  assert.match(desk, /class="nav-search-text">Search<\/span>/);
  assert.match(desk, /<a class="pill" href="\/contact">Contact<\/a>/);
  const panel = desk.match(/<div class="nav-panel nav-panel-library">[\s\S]*?<\/details>/)[0];
  for (const c of categories) assert.ok(panel.includes(`href="/library?tab=${viewTabId(c.id)}#tab-content"`), `${c.id} reachable from the desktop menu`);
  const phone = home.body.match(/<details class="nav-menu">[\s\S]*?<\/nav>/)[0];
  for (const c of categories) assert.ok(phone.includes(`href="/library?tab=${viewTabId(c.id)}#tab-content"`), `${c.id} reachable from the phone menu`);
  assert.equal((phone.match(/<details class="nav-family">/g) || []).length >= 5, true, "families fold closed on phones");
  assert.doesNotMatch(phone, /<details class="nav-family" open/);
  const titles = [...panel.matchAll(/<p class="nav-col-title">(?:<img [^>]*>)?([^<]+)</g)].map((m) => m[1].replace("&amp;", "&"));
  assert.deepEqual(titles, libraryFamilies.map((f) => f.label));
  const music = desk.match(/<div class="nav-panel nav-panel-music">[\s\S]*?<\/div>/)[0];
  assert.match(music, /href="\/music">Songs</);
  const lib = await call("/library?tab=sacred-texts");
  assert.match(lib.body, /<summary class="is-current">Library/, "Library is highlighted on a tab");
  assert.match(lib.body, /<a href="\/library\?tab=sacred-texts#tab-content" aria-current="page">Sacred Texts<\/a>/);
  const teach = await call("/teachings/the-zohar");
  assert.match(teach.body, /<summary class="is-current">Library/, "and on a teaching page");
  const groups = [...lib.body.matchAll(/<h2 class="tab-family-title">(?:<img [^>]*>)?<span>([^<]+)</g)].map((m) => m[1].replace("&amp;", "&"));
  assert.deepEqual(groups, libraryFamilies.map((f) => f.label));
  const order = libraryFamilies[0].tabs.filter((id) => categories.some((c) => c.id === id)).map((id) => lib.body.indexOf(`class="tab" href="/library?tab=${id}#tab-content"`));
  assert.deepEqual([...order].sort((a, b) => a - b), order, "tabs in family order");
  const foot = home.body.match(/<nav aria-label="Footer">([\s\S]*?)<\/nav>/)[1];
  assert.deepEqual([...foot.matchAll(/>([^<]+)<\/a>/g)].map((m) => m[1]), ["Library of Light", "Masters &amp; Angels", "Music", "Versual Studio", "Community", "About", "My Vision", "Contact", "Picture credits", "Privacy", "Terms"]);
  // "New teachings" on the home page shows the newest series (updated Nov 2026).
  for (const slug of ["death-is-a-doorway", "the-mystery-schools", "love-and-marriage"]) assert.ok(home.body.includes(`href="/teachings/${slug}"`), slug);
  assert.ok(home.body.includes('href="/teachings/the-path-of-study"'), "Path of Study on the home page");
  assert.equal(categories.find((c) => c.id === "knowledge").blurb, "Science and spirit side by side for a healthy life and good energy: food, water, the life-force, forgiveness and more.");
});

test("Sacred Lands: four peaceful pages in History & Origins, a map with no modern borders, every quote sourced", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  assert.ok(libraryFamilies.find((f) => f.id === "history").tabs.includes("sacred-lands"));
  const home = await call("/");
  assert.match(home.body, /href="\/library\?tab=sacred-lands#tab-content"/);
  for (const slug of ["the-holy-land-and-lebanon", "jerusalem-city-of-peace", "lebanon-in-scripture", "peace-in-the-land-of-god"]) {
    const page = await call(`/teachings/${slug}`);
    assert.equal(page.status, 200, slug);
    assert.match(page.body, /<h2[^>]*>Sources<\/h2>/, `${slug} has sources`);
    assert.doesNotMatch(page.body, /\{\{land-/, `${slug} has no leftover placeholders`);
    assert.match(page.body, /Samadhi&#39;s view|Samadhi's view/, `${slug} labels Samadhi's view`);
  }
  const map = await call("/teachings/the-holy-land-and-lebanon");
  assert.match(map.body, /id="hl-t"/);
  assert.match(map.body, /No modern borders are drawn/);
  assert.match(map.body, /blessed for \(all\) peoples/);
  const peace = await call("/teachings/peace-in-the-land-of-god");
  for (const t of ["Isaac and Ishmael buried him", "as if he had killed all mankind", "Blessed are the peacemakers", "They shall not hurt nor destroy in all my holy mountain", "A prayer for peace"]) assert.ok(peace.body.includes(t), t);
  const leb = await call("/teachings/lebanon-in-scripture");
  for (const t of ["which he hath planted", "Zarephath", "Tyre and Sidon", "Qana", "Qadisha"]) assert.ok(leb.body.includes(t), t);
  assert.match(leb.body, /<img src="\/images\/cedars-of-lebanon\.jpg" width="1400" height="788"/);
  assert.match(leb.body, /An artistic vision of the cedars of Lebanon/);
  assert.doesNotMatch(leb.body, /id="sl-cedar-t"/, "only the real cedar picture, no drawn cedar");
  const img = await call("/images/cedars-of-lebanon.jpg");
  assert.equal(img.status, 200);
});

test("The Heart and the Ego: three linked teachings in the Teachings tab, sourced, with Samadhi's view and no political names", async () => {
  // Since Nov 2026 these live in their own tab, The Heart and the Ego (same addresses).
  const items = categories.find((c) => c.id === "heart-and-ego").items.map((i) => i.slug);
  const slugs = ["give-your-soul-only-to-god", "the-idols-of-today", "charity-sharing-our-blessings", "the-mirror-seeing-god-in-every-face"];
  for (const slug of slugs) {
    assert.ok(items.includes(slug), `${slug} is in The Heart and the Ego`);
    const page = await call(`/teachings/${slug}`);
    assert.equal(page.status, 200, slug);
    assert.match(page.body, /<h2[^>]*>Sources<\/h2>/);
    assert.match(page.body, /Samadhi&#39;s view|Samadhi's view/);
    for (const other of slugs) assert.ok(page.body.includes(`href="/teachings/${other}"`), `${slug} links ${other}`);
  }
  for (const slug of slugs) assert.ok((await call(`/teachings/${slug}`)).body.includes('class="he-photo-beat" src="/images/heart-light.jpg"'), `${slug} has Samadhi's beating heart of light`);
  const mary = await call("/teachings/prayer-to-mother-mary");
  assert.match(mary.body, /\/images\/sacred-hearts\.jpg/);
  assert.match(mary.body, /An artistic vision of the Immaculate Heart of Mary/);
  assert.equal((await call("/images/sacred-hearts.jpg")).status, 200);
  const charity = await call("/teachings/charity-sharing-our-blessings");
  assert.match(charity.body, /A word of care/);
  for (const t of ["tzedakah", "zakat", "Maimonides", "lendeth unto the LORD"]) assert.ok(charity.body.includes(t), t);
  const idols = await call("/teachings/the-idols-of-today");
  assert.match(idols.body, /Wealth and children are an ornament/);
  const mirror = await call("/teachings/the-mirror-seeing-god-in-every-face");
  for (const t of ["The believer is the mirror of his brother", "that ye may know one another", "What you hate, you experience", "You are me. You are God"]) assert.ok(mirror.body.includes(t) || mirror.body.includes(t.replace("God's", "God&#39;s")), t);
});

test("Soul contracts (Teachings) and The Grandfather's Letter (Start Here): sourced, careful, with Samadhi's view", async () => {
  assert.ok(categories.find((c) => c.id === "teachings").items.some((i) => i.slug === "soul-contracts-and-soul-families"));
  assert.ok(categories.find((c) => c.id === "start").items.some((i) => i.slug === "the-grandfathers-letter"));
  const soul = await call("/teachings/soul-contracts-and-soul-families");
  for (const t of ["Am I not your Lord?", "conscripted soldiers", "Before I formed thee in the belly", "gilgul", "synchronicity", "Holding these ideas wisely", "Never use it to blame"]) assert.ok(soul.body.includes(t), t);
  const letter = await call("/teachings/the-grandfathers-letter");
  for (const t of ["Who carried the letter?", "isnad", "Prove all things", "Do other witnesses agree?", "write it in their hearts"]) assert.ok(letter.body.includes(t), t);
  for (const page of [soul, letter]) { assert.match(page.body, /<h2[^>]*>Sources<\/h2>/); assert.match(page.body, /Samadhi&#39;s view|Samadhi's view/); }
});

test("One Source, One Message: in Prophets & Teachers after the overview, honest about the hard stories, Samadhi's view labelled", async () => {
  const items = categories.find((c) => c.id === "prophets").items.map((i) => i.slug);
  assert.deepEqual(items.slice(0, 2), ["prophets-and-teachers", "one-source-one-message"]);
  const page = await call("/teachings/one-source-one-message");
  for (const t of ["We make no distinction between any of them", "Truth is one", "The hard stories", "Badr", "Origen", "Eduyot", "There is no hell, only the lives we create"]) assert.ok(page.body.includes(t), t);
  assert.match(page.body, /Samadhi&#39;s view|Samadhi's view/);
  assert.match(page.body, /<h2[^>]*>Sources<\/h2>/);
});

test("Gap-filling teachings: Soul's Journey, Mystery Schools, Spirit in Daily Life, additions and the Path of Study", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  const ids = categories.map((c) => c.id);
  for (const id of ["souls-journey", "mystery-schools", "daily-life"]) assert.ok(ids.includes(id), id);
  assert.equal(categories.find((c) => c.id === "souls-journey").items.length, 14); // + the four Earth School pages (Dec 11 2026) // 7, plus Death and Continuity and The Tibetan Book of the Dead (Nov 2026), plus Helping Lost Souls Home (Dec 2026)
  const fam = Object.fromEntries(libraryFamilies.map((f) => [f.id, f.tabs]));
  assert.ok(fam.spiritual.includes("souls-journey") && fam.practice.includes("daily-life") && fam.sciences.includes("mystery-schools"));
  const added = { practices: ["sacred-sound-mantra-and-frequency", "the-power-of-silence", "fasting-across-the-traditions"], "beyond-the-veil": ["dreams-the-language-of-the-soul"], teachings: ["the-divine-feminine", "grace-surrender-and-humility"], "sacred-geometry": ["numerology-the-meaning-of-numbers"], start: ["the-path-of-study"] };
  for (const [tab, slugs] of Object.entries(added)) for (const s of slugs) assert.ok(categories.find((c) => c.id === tab).items.some((i) => i.slug === s), s);
  // Samadhi's numbers are labelled as the teaching of this path; the Karmic Board is drawn as lights.
  const death = await call("/teachings/the-144-year-cycle");
  assert.match(death.body, /The teaching of this path/);
  assert.match(death.body, /Samadhi&#39;s view|Samadhi's view/);
  const board = await call("/teachings/the-life-review-and-the-karmic-board");
  assert.match(board.body, /Vairochana/);
  assert.ok(board.body.includes('src="/images/soul-stairs.jpg"'), "Samadhi's stairway picture");
  // Every teaching in a Path tab carries the Path of Study sign; the wheel links all twelve stages.
  const page = await call("/teachings/love-and-marriage");
  assert.match(page.body, /class="path-strip"[\s\S]*Stage 10 of 12: The Heart and Daily Life[\s\S]*Next stage: Beyond the Veil/);
  const path = await call("/teachings/the-path-of-study");
  assert.match(path.body, /\/images\/path-wheel\.jpg/);
  assert.equal((path.body.match(/class="pw-stage"/g) || []).length, 12);
  const last = await call("/teachings/losing-someone-we-love");
  assert.match(last.body, /Next stage: Arriving/);
  // The numerology calculator loads the practice script; the care notes are present.
  const num = await call("/teachings/numerology-the-meaning-of-numbers");
  assert.match(num.body, /data-px-num/);
  assert.match(num.body, /practice\.js/);
  const fast = await call("/teachings/fasting-across-the-traditions");
  assert.match(fast.body, /not for everyone/);
  assert.ok(!/\d+\s?(g|grams|kcal|calories)\b/i.test(fast.body.replace(/<[^>]+>/g, " ")), "no measurements on the fasting page");
});

test("The Power of Words: in The Heart and the Ego, Bava Metzia 58b, no swear words, labelled as spiritual teaching", async () => {
  const heart = categories.find((c) => c.id === "heart-and-ego");
  assert.ok(heart.items.some((i) => i.slug === "the-power-of-words"));
  const page = await call("/teachings/the-power-of-words");
  assert.equal(page.status, 200);
  const low = page.body.toLowerCase();
  for (const t of ["Bava Metzia 58b", "Proverbs 18:21", "James 3:9", "Ephesians 4:29", "Sahih al-Bukhari 6018", "Right Speech", "17:15", "lashon hara", "ona", "not as proven science", "the-mirror-seeing-god-in-every-face", "the-golden-rule", "the-power-of-affirmations", "blessing-god"]) assert.ok(low.includes(t.toLowerCase()), t);
  assert.match(page.body, /Stage 10 of 12: The Heart and Daily Life/);
});

test("The Heart and the Ego: one course of 18 lessons gathered from four tabs, addresses unchanged", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  const heart = categories.find((c) => c.id === "heart-and-ego");
  assert.deepEqual(heart.items.map((i) => i.slug), ["the-ego-the-veil-and-the-teacher", "fear-ego-and-grief", "give-your-soul-only-to-god", "the-idols-of-today", "greed-wanting-more-than-we-need", "attachment-the-material-world-and-people", "showing-off-vanity-and-the-hidden-heart", "envy-and-jealousy", "competition-and-rivalry", "hate-and-bad-wishes", "guarding-the-tongue", "black-magic-and-the-law-of-return", "the-power-of-words", "on-judgment", "the-mirror-seeing-god-in-every-face", "the-golden-rule", "the-power-of-forgiveness", "charity-sharing-our-blessings"]);
  assert.ok(libraryFamilies.find((f) => f.id === "guarding").tabs.includes("heart-and-ego"), "From Shadow to Light, in Guarding the Light");
  const all = categories.flatMap((c) => c.items.map((i) => i.slug));
  for (const s of heart.items.map((i) => i.slug)) assert.equal(all.filter((x) => x === s).length, 1, `${s} appears once`);
  for (const s of ["greed-wanting-more-than-we-need", "envy-and-jealousy", "competition-and-rivalry", "hate-and-bad-wishes", "the-golden-rule", "the-power-of-forgiveness"]) {
    const page = await call(`/teachings/${s}`);
    assert.equal(page.status, 200, s);
    assert.match(page.body, /The Heart and the Ego/);
  }
  const hate = await call("/teachings/hate-and-bad-wishes");
  assert.match(hate.body, /Mashallah/);
  assert.match(hate.body, /Samadhi&#39;s view|Samadhi's view/);
});

test("The Names of God: beside Teachings, ten equal traditions, the Holy Name never pronounced, names never at the foot of a page", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  const { TRADITIONS } = await import("../lib/names.js");
  const tabs = libraryFamilies.find((f) => f.id === "spiritual").tabs;
  assert.equal(tabs[tabs.indexOf("teachings") + 1], "names-of-god");
  const tab = categories.find((c) => c.id === "names-of-god");
  assert.equal(tab.items.length, 11);
  const over = await call("/teachings/the-names-of-god");
  assert.match(over.body, /The order of traditions is not a ranking\. Each is honored equally\./);
  assert.equal((over.body.match(/class="nm-door"/g) || []).length, 10);
  const labels = TRADITIONS.map((t) => t.label);
  assert.deepEqual(labels, [...labels].sort((a, b) => a.replace(/^The /, "").localeCompare(b.replace(/^The /, ""))), "alphabetical, not a ranking");
  const jud = await call("/teachings/the-names-of-god-in-judaism");
  assert.match(jud.body, /יהוה/);
  assert.match(jud.body, /This Name is never spoken aloud\. In prayer it is read as Adonai, and in daily speech as HaShem\./);
  for (const t of TRADITIONS) {
    const page = await call(`/teachings/${t.slug}`);
    assert.equal(page.status, 200, t.slug);
    assert.ok(!/Yahweh|Jehovah|Yahveh/i.test(page.body), `${t.slug}: no pronunciation of the Holy Name`);
    const imgs = [...(page.body.split('<article class="article">')[1] || "").matchAll(/<img [^>]*src="([^"]+)"/g)].map((m) => m[1]);
    // No images of God; only the Indigenous page carries a nature picture (Samadhi's own, light over the prairie).
    // Since Dec 9 2026 the other pages may carry one page picture of pure light and colour (no people), and nothing else.
    assert.deepEqual(imgs.filter((src) => !/^\/candidates\/page-pictures\/0(1[3-9]|2[0-2])\.w960\.jpg$/.test(src)), t.id === "indigenous" ? ["/images/wakan-tanka.jpg"] : [], `${t.slug}: pictures`);
    // The foot of the page (from "Explore the connection" on) carries no sacred script.
    const foot = page.body.slice(page.body.lastIndexOf("Explore the connection"));
    assert.ok(!/[֐-׿؀-ۿऀ-ॿ਀-੿一-鿿]/.test(foot), `${t.slug}: no sacred script at the foot`);
  }
  const islam = await call("/teachings/the-names-of-god-in-islam");
  assert.match(islam.body, /Subhanahu wa Ta&#39;ala \(Glorified and Exalted is He\)|Subhanahu wa Ta'ala \(Glorified and Exalted is He\)/);
  assert.match(islam.body, /peace be upon him/);
});

test("Part E: closing words on every teaching, care on pages about death, health reminder, hope in the Ages, Privacy and Terms", async () => {
  const any = await call("/teachings/the-names-of-god");
  assert.match(any.body, /Take what resonates with your heart; leave the rest\./);
  assert.match(any.body, /If you notice an error, please <a href="\/contact">contact us<\/a>/);
  const death = await call("/teachings/death-is-a-doorway");
  assert.match(death.body, /If you are struggling, please reach out\. In the US, call or text 988\. You are loved, and you are not alone\./);
  const shakespeare = await call("/teachings/shakespeare-the-man");
  assert.ok(!/call or text 988\. You are loved/.test(shakespeare.body), "no care line where death is only history");
  const food = await call("/teachings/food-is-energy");
  assert.match(food.body, /Spiritual guidance, not a replacement for your doctor\./);
  const age = categories.find((c) => c.id === "ages-of-the-world").items[0];
  const agePage = await call(`/teachings/${age.slug}`);
  assert.match(agePage.body, /The cycle always turns\. The Golden Age returns/);
  const plate = await call("/teachings/compassion-on-the-plate");
  assert.match(plate.body, /All life is sacred\. When an animal is raised with love/);
  assert.ok(!/Eat less meat/.test(plate.body));
  const karma = await call("/teachings/reincarnation-and-karma");
  assert.match(karma.body, /Karma is the soul&#39;s school, not a punishment|Karma is the soul's school, not a punishment/);
  const iam = await call("/teachings/the-i-am-teachings");
  assert.match(iam.body, /The drop is ocean, yet the drop is not the whole ocean\./);
  const flood = await call("/teachings/the-great-flood");
  assert.ok(flood.body.indexOf("Noah") < flood.body.indexOf("One memory, many peoples"));
  const jer = await call("/teachings/jerusalem-city-of-peace");
  assert.match(jer.body, /Jerusalem, holy city to Jews, Christians and Muslims\./);
  assert.ok(jer.body.includes('src="/images/jerusalem-olives.jpg"'), "Samadhi's olive-tree picture");
  assert.equal((await call("/images/jerusalem-olives.jpg")).status, 200);
  for (const p of ["/privacy", "/terms"]) { const r = await call(p); assert.equal(r.status, 200, p); }
  const all = categories.flatMap((c) => c.items).map((i) => i.body).join(" ");
  assert.ok(!/Jehovah|Yahweh/.test(all), "the Holy Name is not spelled out anywhere");
  assert.ok(!/religions carry dogma|religion is wrong/i.test(all));
});

test("Respect fixes: morning pictures restored, statement paragraph, The Sacred Seed", async () => {
  const { placeForPage } = await import("../lib/pictures.js");
  assert.equal(placeForPage.teachings, "jerusalem", "restored by Samadhi");
  const about = await call("/about");
  assert.match(about.body, /I represent no sect or group, and this site is not one\./);
  assert.ok(about.body.indexOf("I seek to heal, not to hurt") < about.body.indexOf("What I offer is simple"));
  const seed = await call("/teachings/the-sacred-seed");
  assert.match(seed.body, /Lilith/, "the Lilith passage is restored (Samadhi, Nov 2026)");
  assert.ok(!/liable to death|coffin/i.test(seed.body));
  assert.match(seed.body, /No one should fall into despair; every soul can begin again\./);
});

test("Replacement pictures: a numbered file in public/images/replacements takes its place automatically", async () => {
  const { writeFileSync, rmSync, existsSync } = await import("node:fs");
  const { REPLACEMENTS, replacementsDir } = await import("../lib/replacements.js");
  assert.deepEqual(REPLACEMENTS.map((r) => r.n), ["01", "02", "03", "04", "05", "06", "07", "08", "11"], "09 and 10 withdrawn; numbers never change");
  assert.ok(existsSync(`${replacementsDir}/LIST.md`));
  const before = await call("/teachings/andromedans");
  assert.ok(!before.body.includes("/images/replacements/01"), "nothing changes until the file exists");
  const png = Buffer.from("89504e470d0a1a0a0000000d4948445200000001000000010806000000", "hex");
  const file = `${replacementsDir}/01.png`;
  writeFileSync(file, png);
  try {
    const after = await call("/teachings/andromedans");
    assert.match(after.body, /<img src="\/images\/replacements\/01\.png"/);
    const img = await call("/images/replacements/01.png");
    assert.equal(img.status, 200);
    assert.equal(img.headers["Content-Type"], "image/png");
  } finally { rmSync(file); }
  assert.notEqual((await call("/images/replacements/99.png")).status, 200, "only numbers on the list are served");
  assert.notEqual((await call("/images/replacements/LIST.md")).status, 200);
});

test("Samadhi's promise on every page, his sayings at the end of each tab, and one address setting", async () => {
  const { site, SAMADHI_SAYINGS, groupByFamily } = await import("../lib/content.js");
  for (const p of ["/teachings/the-names-of-god", "/about", "/library?tab=prayers", "/music", "/terms", "/"]) {
    const r = await call(p);
    assert.equal((r.body.match(/class="promise"/g) || []).length, 1, `${p}: promise once`);
    assert.match(r.body, /<a href="\/about#statement">personal beliefs<\/a>/, p);
  }
  const teach = await call("/teachings/the-names-of-god");
  assert.ok(teach.body.indexOf('class="promise"') < teach.body.indexOf("Take what resonates"), "promise sits above the closing lines");
  const terms = await call("/terms");
  assert.match(terms.body, /<h2>Personal beliefs<\/h2>/);
  assert.match(terms.body, /No violence, sexual content or hatred is published here\./);
  assert.ok(terms.body.includes(`By using ${site.address} you agree`));
  const order = groupByFamily(viewCategories(categories)).flatMap((g) => g.cats.map((c) => c.id));
  let last = "";
  for (const id of order) {
    const tab = await call(`/library?tab=${id}`);
    const m = tab.body.match(/<figure class="samadhi-saying"><blockquote>([^<]+)<\/blockquote><figcaption>— Samadhi<\/figcaption>/);
    assert.ok(m, id);
    assert.ok(SAMADHI_SAYINGS.map((q) => q.replace(/'/g, "&#39;")).includes(m[1]), id);
    assert.notEqual(m[1], last, `${id}: not the same saying as the tab before`);
    last = m[1];
  }
});

test("Spirit in Daily Life opens every lesson with Samadhi's lamp picture", async () => {
  for (const i of categories.find((c) => c.id === "daily-life").items) {
    const page = await call(`/teachings/${i.slug}`);
    assert.ok(page.body.includes('src="/images/daily-lamp.jpg"'), i.slug);
  }
  assert.equal((await call("/images/daily-lamp.jpg")).status, 200);
});

test("The Soul's Journey uses Samadhi's door and stairway pictures, no drawings", async () => {
  for (const i of categories.find((c) => c.id === "souls-journey").items) {
    const page = await call(`/teachings/${i.slug}`);
    assert.ok(/src="\/images\/soul-(door|stairs)\.jpg"/.test(page.body), i.slug);
    assert.ok(!/class="sj-figure"/.test(page.body), `${i.slug}: no drawn figure`);
  }
});

test("The I AM Teachings open with Samadhi's picture of the Chart of the I AM Presence", async () => {
  const page = await call("/teachings/the-i-am-teachings");
  assert.ok(page.body.includes('src="/images/i-am-chart.jpg"'));
  assert.ok(!/id="ms-ch-t"/.test(page.body), "the drawing is gone");
  assert.equal((await call("/images/i-am-chart.jpg")).status, 200);
});

test("Samadhi's rose, heart and cross pictures replace the drawings", async () => {
  for (const slug of ["the-mystery-schools", "the-sufi-path", "dreams-the-language-of-the-soul", "the-divine-feminine"]) {
    const page = await call(`/teachings/${slug}`);
    assert.ok(page.body.includes('src="/images/rose-heart.jpg"'), slug);
  }
  const rc = await call("/teachings/the-rosicrucian-path");
  assert.ok(rc.body.includes('src="/images/rose-cross.jpg"'));
  const cross = categories.flatMap((c) => c.items).find((i) => i.body && i.body.includes("{{cross-gallery}}"));
  const page = await call(`/teachings/${cross.slug}`);
  assert.ok(page.body.includes('src="/images/world-soul-cross.jpg"') && page.body.includes('src="/images/rose-cross.jpg"'));
  for (const slug of ["greed-wanting-more-than-we-need", "grace-surrender-and-humility"]) assert.ok((await call(`/teachings/${slug}`)).body.includes('src="/images/heart-light.jpg"'), slug);
  for (const f of ["rose-heart", "rose-cross", "world-soul-cross", "heart-light"]) assert.equal((await call(`/images/${f}.jpg`)).status, 200, f);
});

test("every star map renders the real sky, and every label on it gives a distance in light-years", async () => {
  const { starMap, starMapFamilies, starColor } = await import("../lib/starmaps.js");
  const { SKY } = await import("../lib/starmap-data.js");
  assert.equal(starMapFamilies.length, 6);
  for (const family of starMapFamilies) {
    const svg = starMap(family);
    assert.match(svg, /<svg viewBox="0 0 800 450"/, family);
    // Real catalogue stars, never random ones.
    assert.ok(SKY[family].stars.length >= 25, `${family} has catalogue stars`);
    assert.ok(SKY[family].stars.every(([x, y, mag]) => mag <= 6 && x > -10 && x < 810 && y > -10 && y < 460), `${family} stars are on the map`);
    assert.doesNotMatch(svg, /Math\.random/);
    const labels = svg.match(/<text class="sm-label"[\s\S]*?<\/text>/g) || [];
    assert.ok(labels.length >= 3, `${family} has labels`);
    for (const l of labels) assert.match(l, /light-years<\/tspan>/, `${family}: ${l.replace(/<[^>]+>/g, " ")}`);
    // North up, east left, and the plain-language notes underneath.
    assert.match(svg, /N ↑ · E ←/);
    assert.match(svg, /A light-year is how far light travels in one year, about 5\.9 trillion miles\. The light you see from .+ tonight left (it|them) about [\d.,]+( million)? years ago\./);
    assert.match(svg, /How to find it:/);
    assert.match(svg, /What makes it special:/);
  }
  // True colours: red-orange Betelgeuse is warmer than blue-white Rigel.
  const warm = (hex) => parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(5, 7), 16);
  assert.ok(warm(starColor(1.85)) > 60 && warm(starColor(-0.03)) < 10);
  // Twinkle respects visitors who prefer less motion.
  const css = (await import("node:fs")).readFileSync(new URL("../public/site.css", import.meta.url), "utf8");
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.star-map \.sm-tw \{ animation: none/);
});

test("The Ten Sefirot: Samadhi's golden tree with the animated Tree of Life on top, and the old drawing kept below", async () => {
  const page = await call("/teachings/the-ten-sefirot");
  assert.equal(page.status, 200);
  const top = page.body.indexOf("tl-gold-figure"), old = page.body.indexOf('class="cross-hero tolx"');
  assert.ok(top > 0 && old > top, "golden tree first, the current drawing still below it");
  const fig = page.body.slice(top, page.body.indexOf("</figure>", top));
  assert.match(fig, /\/images\/tree-of-life-gold\.jpg/);
  assert.equal((fig.match(/class="tl-node/g) || []).length, 11, "ten Sefirot and Da'at");
  assert.equal((fig.match(/class="tl-flow"/g) || []).length, 22, "the 22 paths");
  for (const he of ["כתר", "חכמה", "בינה", "דעת", "חסד", "גבורה", "תפארת", "נצח", "הוד", "יסוד", "מלכות"]) assert.ok(fig.includes(he), he);
  for (const t of ["SEVERITY", "BALANCE", "MERCY"]) assert.ok(fig.includes(`>${t}</text>`), t);
  assert.match(fig, /tl-daat/);
  assert.equal((fig.match(/class="tl-note" id="tln-/g) || []).length, 11, "a note for every sphere");
  const css = (await import("node:fs")).readFileSync(new URL("../public/site.css", import.meta.url), "utf8");
  assert.match(css, /prefers-reduced-motion: reduce\) \{\n  \.tl-gold-figure \.tl-flow/);
});

test("Library reorganization: all 275 teachings still in a tab, every old tab link opens, nothing lost", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  const { STAGES } = await import("../lib/path.js");
  const fs = await import("node:fs");
  const before = JSON.parse(fs.readFileSync(new URL("./fixtures/library-before-reorg.json", import.meta.url), "utf8"));
  assert.equal(before.slugs.length, 275);
  const now = categories.flatMap((c) => c.items.map((i) => i.slug));
  // Pages added after the reorganization (on purpose) may join; none of the 275 may ever be lost.
  const ADDED_SINCE = ["the-anunnaki-in-the-clay-tablets", "why-the-gods-made-humankind", "the-gifts-from-heaven", "the-ancient-astronaut-teaching", "sky-teachers-around-the-world", "the-common-thread-of-the-sky-teachers", "who-built-the-pyramids", "how-the-great-stones-moved", "temples-as-bridges-to-the-stars", "the-souls-flight-in-the-temples", "sacred-sound-in-stone", "the-temple-within", "soul-mates-and-twin-flames", "the-divided-soul-in-the-traditions", "twin-flames-the-other-half-of-the-soul", "love-beyond-death", "recognizing-a-soul-connection-wisely", "becoming-whole-first", "reiki-healing-light-through-the-hands", "reiki-the-practice-and-the-levels", "reiki-distance-healing", "laying-on-of-hands-in-the-traditions", "prana-and-qi-healing", "sound-and-vibration-healing", "energy-healing-alongside-medicine", "healing-from-harm-understanding-abuse", "healing-from-harm-emotional-and-mental-abuse", "healing-from-harm-physical-and-sexual-abuse", "healing-from-harm-financial-abuse-and-control", "healing-from-harm-energetic-and-spiritual-abuse", "healing-from-harm-the-way-to-safety-and-healing", "the-middle-way-living-in-balance", "the-middle-way-eating-with-gratitude", "the-middle-way-enough-beyond-over-shopping", "the-middle-way-always-running", "the-middle-way-practices-of-enough", "guarding-the-tongue", "aura-the-layers-of-light", "aura-when-auras-touch", "aura-the-body-temple-of-light", "addiction-the-empty-place-and-the-way-home", "the-ego-the-veil-and-the-teacher", "sacred-days-across-the-faiths", "prayer-beads-across-the-faiths", "pilgrimage", "sufi-whirling-and-sacred-dance", "pythagoras", "heraclitus", "hypatia-of-alexandria", "avicenna-ibn-sina", "al-ghazali", "averroes-ibn-rushd", "maimonides", "ralph-waldo-emerson", "the-baal-shem-tov", "sri-ramakrishna", "swami-vivekananda", "anandamayi-ma", "sri-aurobindo", "the-desert-fathers-and-mothers", "kahlil-gibran", "the-gnostics-and-the-lost-gospels", "the-essenes-and-the-dead-sea-scrolls", "the-egyptian-mysteries", "spiritual-alchemy", "the-tibetan-book-of-the-dead", "sacred-sites-of-the-world", "the-pyramids-of-giza", "baalbek", "stonehenge", "petra", "delphi", "angkor-wat", "machu-picchu", "forty-two-the-answer-and-the-question", "story-the-flame-and-the-wind", "story-the-two-wells", "story-the-stone-in-the-shoe", "story-the-night-the-river-spoke", "story-the-merchants-scale", "story-the-mirror-in-the-market", "story-the-elephant-in-the-dark", "story-kisa-gotami-and-the-mustard-seed", "story-the-prodigal-son", "story-rabbi-zusyas-question", "story-nachiketa-and-death", "story-a-cup-of-tea", "those-who-carried-the-word", "noah", "isaac", "jacob", "joseph", "solomon", "elijah", "mary", "john-the-baptist", "the-temple-in-jerusalem", "working-with-the-mind", "the-teaching-in-ordinary-life", "living-with-others", "what-awakening-feels-like", "why-the-body-matters", "death-and-continuity", "questions-people-ask", "the-final-revelation", "on-judgment", "plant-medicine-overview", "ayahuasca", "plant-medicine-safety", "spirit-attachment-and-addiction", "alcohol-spirit-against-spirit", "tobacco-the-sacred-plant-and-the-stolen-breath", "sexual-addiction-and-the-sacred-life-force", "food-feeding-the-body-feeding-the-soul", "gambling-the-gamblers-lament", "screens-and-games-the-scattered-mind", "protection-release-and-return", "bija-mantras", "om-the-first-sound", "sanat-kumara", "light-language-healing-videos", "the-breath-of-life", "what-proper-breathing-does", "breath-meditation-and-consciousness", "breathwork-techniques", "the-perfect-breath", "breathing-in-nature", "breath-and-the-psychic-body", "the-vital-life-force", "conscious-breathing", "all-creation-breathes", "attachment-the-material-world-and-people", "showing-off-vanity-and-the-hidden-heart", "helping-lost-souls-home", "the-power-of-conscious-intention", "we-are-visitors-on-this-planet", "the-body-as-a-sacred-vessel", "healing-through-presence", "boundaries-and-spiritual-protection", "sound-healing-frequencies-and-tools", "every-child-is-a-sacred-trust", "narcissism-the-mirror-of-narcissus", "narcissism-signs-and-faces", "narcissism-the-roots", "narcissism-how-it-works", "narcissism-in-the-worlds-traditions", "narcissism-what-the-masters-taught", "narcissism-protecting-yourself", "narcissism-healing-the-ego-within", "narcissism-the-cosmic-view", "aura-the-light-around-every-soul", "aura-the-eighteen-colours", "aura-how-the-aura-brightens", "aura-and-the-chakras", "aura-cleansing-protecting-brightening", "aura-learning-to-see-the-aura", "theosophy", "sacred-fasting-the-empty-vessel", "fasting-through-the-ages", "fasting-what-happens-in-the-body", "fasting-what-the-studies-show", "the-spiritual-gifts-of-fasting", "fasting-styles-compared", "breaking-the-fast-gently", "fasting-with-care", "story-the-buddha-and-the-middle-way", "crystals-and-sacred-stones", "crystals-through-the-ages", "crystal-energy-what-it-means", "crystals-healing-and-the-spirit", "fourteen-sacred-stones", "a-crystal-ritual-and-caring-for-stones", "many-paths-to-the-sacred", "how-teachings-are-kept-and-how-they-change", "shared-values-to-live-by", "repeating-the-lesson", "releasing-old-contracts", "remembering-the-way-home", "many-peoples-one-return", "sovereign-attention-the-first-offering", "where-your-thoughts-are-there-you-are", "one-point-of-light-the-gathered-mind", "the-slot-machine-in-your-pocket", "breath-letters-and-the-quiet-mind", "a-palace-in-time-the-sabbath-from-screens", "creating-with-ai-without-losing-your-voice", "attention-as-healing-the-gift-of-full-presence", "the-spiritual-eye"];
  assert.equal(now.length, 275 + ADDED_SINCE.length, "the 275 teachings plus the pages added since");
  assert.deepEqual([...now].filter((s) => !ADDED_SINCE.includes(s)).sort(), before.slugs, "the very same 275 teachings, none lost");
  // Every teaching shows up in a tab of the Library, and every page still opens at its old address.
  const listed = new Set();
  for (const c of categories) {
    const lib = await call(`/library?tab=${viewTabId(c.id)}`);
    assert.equal(lib.status, 200, c.id);
    for (const m of lib.body.matchAll(/<a class="more" href="\/teachings\/([^"]+)"/g)) listed.add(m[1]);
  }
  for (const slug of before.slugs) {
    assert.ok(listed.has(slug), `${slug} appears in a Library tab`);
    assert.equal((await call(`/teachings/${slug}`)).status, 200, slug);
  }
  // Every old tab id still exists and opens.
  for (const id of before.tabs) {
    assert.ok(categories.some((c) => c.id === id), `tab ${id} kept`);
    const lib = await call(`/library?tab=${id}`);
    assert.match(lib.body, new RegExp(`href="/library\\?tab=${id}#tab-content" aria-current="page"`), `old link /library?tab=${id} opens its tab`);
  }
  // Families: Start Here first, no "More", the new family between the first two.
  assert.deepEqual(libraryFamilies.map((f) => f.id), ["start", "spiritual", "breath", "practice", "guarding", "messengers", "philosophy", "sciences", "history"]);
  assert.deepEqual(libraryFamilies.find((f) => f.id === "practice").tabs, ["practices", "yoga-kriya", "prayers", "blessing", "daily-life", "sovereign-attention", "children"]);
  const grouped = categories.filter((c) => libraryFamilies.some((f) => f.tabs.includes(c.id)));
  assert.equal(grouped.length, categories.length, "every tab belongs to a family, so More is gone");
  const home = await call("/");
  assert.doesNotMatch(home.body, /nav-col-title">(?:<img [^>]*>)?More</);
  const navStart = home.body.search(/nav-col-title">(?:<img [^>]*>)?Start Here/), navSoul = home.body.search(/nav-col-title">(?:<img [^>]*>)?The Soul and the Divine/);
  assert.ok(navStart > 0 && navStart < navSoul, "Start Here first in the menu");
  assert.match(home.body, /href="\/library\?tab=start#tab-content"><svg[\s\S]*?<\/svg>New here\? Start Here/);
  const cards = [...home.body.matchAll(/<article class="card family-card stone-card(?: family-start)?">[\s\S]*?<h3>([^<]+)<\/h3>/g)].map((m) => m[1].replace("&amp;", "&"));
  assert.equal(cards[0], "Start Here");
  // Moves.
  const tabOf = (slug) => categories.find((c) => c.items.some((i) => i.slug === slug)).id;
  const moved = {
    "yoga-kriya": ["kriya-yoga", "the-kriya-masters", "paramahansa-yogananda", "patanjali"],
    practices: ["meditation-and-prayer", "meditation-and-yoga"],
    "hermetic-wisdom": ["the-seven-hermetic-principles", "the-cross-of-light", "hermes-trismegistus", "orpheus"],
    "tree-of-life": ["the-32-paths-of-wisdom"],
    "wisdom-stories": ["solon-and-croesus", "allegory-of-the-cave", "death-of-socrates", "diogenes-and-alexander", "zhuangzi-butterfly", "pythagoras-music-of-numbers"],
  };
  for (const [id, slugs] of Object.entries(moved)) for (const s of slugs) assert.equal(tabOf(s), id, s);
  assert.equal(tabOf("babaji-the-deathless-yogi"), "krishna-shiva");
  assert.match((await call("/library?tab=yoga-kriya")).body, /href="\/teachings\/babaji-the-deathless-yogi"/);
  assert.ok(libraryFamilies.find((f) => f.id === "sciences").tabs.includes("mystery-schools"));
  assert.ok(!libraryFamilies.find((f) => f.id === "messengers").tabs.includes("mystery-schools"));
  assert.equal(libraryFamilies.find((f) => f.id === "messengers").tabs.filter((t) => t === "masters").length, 1, "Masters & Angels stays one tab");
  // Labels and titles.
  const label = (id) => categories.find((c) => c.id === id).label;
  assert.equal(label("teachings"), "Foundations");
  assert.equal(label("philosophers"), "The Great Philosophers");
  assert.equal(label("wisdom"), "Sayings for the Heart");
  assert.equal(label("knowledge"), "Knowledge & Insight");
  assert.match((await call("/library?tab=knowledge")).body, /Health, food and energy/);
  assert.equal(libraryFamilies.find((f) => f.id === "spiritual").label, "The Soul and the Divine");
  assert.equal(libraryFamilies.find((f) => f.id === "sciences").label, "Sacred Sciences and Mysteries");
  const title = (slug) => categories.flatMap((c) => c.items).find((i) => i.slug === slug).title;
  assert.equal(title("meditation-and-prayer"), "Meditation and Prayer: A Simple Daily Practice");
  assert.equal(title("meditation-and-yoga"), "Yoga and Meditation: The Classical Paths");
  assert.equal(title("zoroaster"), "Zoroaster's Words: The Gathas and the Sacred Fire");
  assert.equal(title("the-thinkers"), "Twenty Great Thinkers in Brief");
  assert.match((await call("/teachings/zoroaster")).body, /href="\/teachings\/zarathushtra"/);
  assert.match((await call("/teachings/zarathushtra")).body, /href="\/teachings\/zoroaster"/);
  // The Path of Study still covers every tab.
  const staged = STAGES.flatMap((s) => s.tabs);
  for (const [n, id] of [[9, "yoga-kriya"], [8, "hermetic-wisdom"], [6, "wisdom-stories"]]) assert.ok(STAGES.find((s) => s.n === n).tabs.includes(id), id);
  for (const c of categories) assert.ok(staged.includes(c.id), `${c.id} is in a Path of Study stage`);
});

test("the list of optional picture slots matches its source", async () => {
  const { listMarkdown } = await import("../lib/replacements.js");
  const fs = await import("node:fs");
  assert.equal(fs.readFileSync(new URL("../public/images/replacements/LIST.md", import.meta.url), "utf8"), listMarkdown());
});

test("security: wrong preview passwords are limited, and the safety headers are sent", async () => {
  const bad = { authorization: "Basic " + Buffer.from("x:wrong").toString("base64"), "x-forwarded-for": "203.0.113.77" };
  for (let i = 0; i < 20; i++) assert.equal((await call("/", { auth: false, headers: bad })).status, 401);
  const blocked = await call("/", { auth: false, headers: bad });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers["Retry-After"], "900");
  // Someone else is not affected, and the right password from elsewhere still works.
  assert.equal((await call("/", { headers: { "x-forwarded-for": "203.0.113.78" } })).status, 200);
  const page = await call("/");
  for (const h of ["Content-Security-Policy", "Strict-Transport-Security", "X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy", "Cross-Origin-Opener-Policy"]) assert.ok(page.headers[h], h);
  // Harmful text in a search is shown as text, never run.
  const s = await call("/search?q=%3Cscript%3Ealert(1)%3C%2Fscript%3E");
  assert.equal(s.status, 200);
  assert.doesNotMatch(s.body, /<script>alert/);
  // Tricks to reach the site's own files fail.
  for (const p of ["/images/../server.js", "/media/../../server.js", "/candidates/../../server.js", "/teachings/%E0%A4%A"]) assert.equal((await call(p)).status, 404, p);
});

test("Plant Medicine: three pages in Sacred Sciences, ayahuasca and the traditions only, no support for substance use, safety box on each, old pages redirect", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  const { STAGES } = await import("../lib/path.js");
  const { GLOSSARY } = await import("../lib/start.js");
  const tab = categories.find((c) => c.id === "plant-medicine");
  assert.ok(tab, "the tab exists");
  assert.equal(tab.items.length, 3);
  assert.deepEqual(tab.items.map((i) => i.slug), ["plant-medicine-overview", "ayahuasca", "plant-medicine-safety"]);
  assert.ok(libraryFamilies.find((f) => f.id === "sciences").tabs.includes("plant-medicine"), "in the Sacred Sciences family");
  assert.ok(STAGES.find((s) => s.n === 8).tabs.includes("plant-medicine"), "in stage 8 of the Path of Study");
  const list = await call("/library?tab=plant-medicine");
  assert.equal(list.status, 200);
  for (const it of tab.items) {
    assert.ok(list.body.includes(`href="/teachings/${it.slug}"`), it.slug);
    const r = await call(`/teachings/${it.slug}`);
    assert.equal(r.status, 200, it.slug);
    assert.match(r.body, /class="pm-safety"/, `safety box on ${it.slug}`);
    assert.match(r.body, /call or text 988/);
    assert.match(r.body, /Spiritual guidance, not a replacement for your doctor\./);
    assert.match(it.body, /does not support or encourage the use of/, `no support for substance use on ${it.slug}`);
    assert.doesNotMatch(it.body, /psilocybin|LSD|mescaline|clinical trial|placebo|FDA|Psychotria|Banisteriopsis/i, `nothing beyond ayahuasca on ${it.slug}`);
    assert.ok(!/\b\d+(\.\d+)?\s?(mg|µg|mcg|micrograms?|milligrams?|grams?|ml)\b/i.test(it.body), `no amounts on ${it.slug}`);
    for (const [, href] of it.body.matchAll(/\]\((\/teachings\/[a-z0-9-]+)\)/g)) assert.equal((await call(href)).status, 200, `${it.slug} links to ${href}`);
  }
  for (const it of tab.items) {
    assert.ok(it.image && it.image.src.startsWith("/images/plant-medicine/"), `picture on ${it.slug}`);
    assert.equal((await call(it.image.src)).status, 200, it.image.src);
  }
  const aya = await call("/teachings/ayahuasca");
  assert.match(aya.body, /Samadhi&#39;s view|Samadhi's view/, "labelled as Samadhi's view");
  assert.match(aya.body, /class="about-scroll judge-scroll pm-view"/, "on an ancient scroll");
  assert.match(aya.body, /not medical advice\. Every person and every soul is unique and different\./);
  assert.ok(aya.body.indexOf("pm-safety") < aya.body.indexOf("pm-view"), "the safety box comes first");
  assert.ok(aya.body.indexOf("samadhi-vision.jpg") < aya.body.indexOf("pm-view"), "the vision picture sits above the scroll");
  assert.equal((await call("/images/plant-medicine/samadhi-vision.jpg")).status, 200);
  const safety = await call("/teachings/plant-medicine-safety");
  for (const w of [/SSRIs and SNRIs/, /serotonin syndrome/, /lithium/i, /psychosis or schizophrenia/, /Schedule I/, /hypertensive crisis/]) assert.match(safety.body, w);
  for (const t of ["Entheogen", "Ayahuasca", "MAOI"]) assert.ok(GLOSSARY.some((g) => g[0] === t), `glossary: ${t}`);
  const gl = await call("/teachings/glossary");
  assert.match(gl.body, /href="\/teachings\/ayahuasca"/);
  for (const old of ["psilocybin-sacred-mushrooms", "dmt-and-5-meo-dmt", "mescaline-peyote-and-san-pedro", "lsd-hofmanns-discovery", "psychedelics-and-the-brain", "set-setting-and-integration"]) {
    const r = await call(`/teachings/${old}`);
    assert.equal(r.status, 301, old);
    assert.equal(r.headers.Location, "/teachings/plant-medicine-overview", old);
  }
  const search = await call("/search?q=ayahuasca");
  assert.match(search.body, /href="\/teachings\/ayahuasca"/, "found by search");
});

test("Addiction and the Way Home: its own tab in Practice and Daily Life, nine pages, love not judgement, help at the foot", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  const tab = categories.find((c) => c.id === "addiction");
  assert.ok(tab, "the tab exists");
  assert.equal(tab.items.length, 9);
  assert.equal(tab.items[0].slug, "addiction-the-empty-place-and-the-way-home", "the first page moved here, same address");
  assert.ok(!categories.find((c) => c.id === "knowledge").items.some((i) => i.slug === tab.items[0].slug), "not listed twice");
  assert.ok(libraryFamilies.find((f) => f.id === "guarding").tabs.includes("addiction"), "The Way Home, in Guarding the Light");
  assert.doesNotMatch(tab.items[0].body, /dietitian|habit-forming in that use/);
  for (const it of tab.items) {
    const r = await call(`/teachings/${it.slug}`);
    assert.equal(r.status, 200, it.slug);
    assert.match(it.body, /988/, `help lines on ${it.slug}`);
    assert.ok(it.body.indexOf("988") > it.body.length / 2, `help lines sit at the foot of ${it.slug}, not in a box at the top`);
    assert.doesNotMatch(r.body, /class="pm-safety"/);
    for (const [, href] of it.body.matchAll(/\]\((\/teachings\/[a-z0-9-]+)\)/g)) assert.equal((await call(href)).status, 200, `${it.slug} links to ${href}`);
  }
  const gamble = tab.items.find((i) => i.slug === "gambling-the-gamblers-lament").body;
  assert.match(gamble, /1-800-MY-RESET/, "current national gambling helpline");
  assert.match(gamble, /Play not with dice: no, cultivate thy corn-land\./);
  assert.equal((await call("/library?tab=addiction")).status, 200);
});

test("Bija Mantras (Dec 2, 2026): the chart with the same words, the 9-times practice from base to crown, OM page, and a line on each chakra page", async () => {
  const items = categories.find((c) => c.id === "chakras").items;
  const slugs = items.map((i) => i.slug);
  assert.ok(slugs.includes("bija-mantras") && slugs.includes("om-the-first-sound"), "both pages in the Chakras tab");
  const page = await call("/teachings/bija-mantras");
  assert.equal(page.status, 200);
  assert.ok(page.body.includes("Bija Mantra for Chakra Purification"), "page title");
  for (const words of ["Bija Mantras for Chakra Meditation", "Soundless Sound", "OM AIM HRIM SRIM KLIM SOU HU OM", "OM AIM HRIM KLIM CHAMUNDAYE VICHE", "GLOUM", "Seat-of-the-Soul/Svadhisthana", "Base-of-the-Spine/Muladhara", "Purification", "Perfection", "Expansion", "Abundant Life", "The Summit Lighthouse"]) assert.ok(page.body.includes(words), `chart keeps: ${words}`);
  const steps = page.body.match(/class="bj-round"/g) || [];
  assert.equal(steps.length, 3, "three rounds");
  assert.equal((page.body.match(/class="bj-x">9×/g) || []).length, 21, "nine times each, 7 chakras × 3 rounds");
  const round1 = [...page.body.matchAll(/data-round="1"[^>]*>[\s\S]*?class="bj-step-m">([^<]+)</g)].map((m) => m[1]);
  assert.deepEqual(round1, ["AUM", "OM NAMAHA", "OM HAM NAMAHA", "OM YAM NAMAHA", "OM RAM NAMAHA", "OM VAM NAMAHA", "OM AIM NAMAHA"], "laid out like the body: crown at the top, base at the bottom");
  assert.ok(/data-step="1"[^>]*>[\s\S]*?OM AIM NAMAHA/.test(page.body) && /start here, then go up/.test(page.body) && /Imagine the chakra/.test(page.body), "step 1 is the base, with the instruction to imagine, say the tone and go up");
  assert.ok(page.body.includes('class="bj-frame"') && page.body.includes("om-coin.png") && /bj-coin/.test(page.body), "the Om frame around the three rounds");
  const om = await call("/teachings/om-the-first-sound");
  for (const h of ["What OM is", "Its powers", "Why chant it", "When", "Where", "How"]) assert.ok(om.body.includes(h), `OM page: ${h}`);
  const root = await call("/teachings/chakra-root");
  assert.ok(root.body.includes("OM AIM NAMAHA") && root.body.includes('href="/teachings/bija-mantras"'), "root chakra page shows its mantras and links to the practice");
});

test("Sanat Kumara (Dec 2, 2026): his page in Masters & Angels with the vow, the 144,000, sources and an honest note; his gallery card", async () => {
  const masters = categories.find((c) => c.id === "masters").items.map((i) => i.slug);
  assert.ok(masters.includes("sanat-kumara"), "in Masters & Angels");
  const page = await call("/teachings/sanat-kumara");
  assert.equal(page.status, 200);
  for (const w of ["Ancient of Days", "144,000", "Chandogya Upanishad", "Shamballa", "Lady Master Venus", "An honest note", "Daniel 7:9", "The Summit Lighthouse"]) assert.ok(page.body.includes(w), w);
  const gallery = await call("/masters");
  assert.ok(gallery.body.includes('id="sanat-kumara"') && gallery.body.includes('href="/teachings/sanat-kumara"'), "gallery card");
});

test("Breath and the Vital Life Force (Dec 3, 2026): a new tab with four pages, moving guides, care and sources", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  const fam = libraryFamilies.find((f) => f.id === "breath");
  assert.ok(fam && fam.label === "Life Force, Body and Healing", "its own main section");
  const tab = { items: fam.tabs.filter((id) => ["breath", "breath-health", "breathwork"].includes(id)).flatMap((id) => categories.find((c) => c.id === id).items) };
  assert.deepEqual(tab.items.map((i) => i.slug), ["the-vital-life-force", "the-breath-of-life", "all-creation-breathes", "breath-and-the-psychic-body", "breath-meditation-and-consciousness", "what-proper-breathing-does", "the-perfect-breath", "breathwork-techniques", "conscious-breathing", "breathing-in-nature"]);
  assert.match((await call("/")).body, /Life Force, Body and Healing/, "on the home page and menu");
  assert.ok((await call("/teachings/the-breath-of-life")).body.includes("God Gave Us the Breath"), "God gave us the breath");
  assert.ok((await call("/teachings/the-vital-life-force")).body.includes("five currents"), "the vital life force");
  assert.ok((await call("/teachings/conscious-breathing")).body.includes("Conscious breathing"), "conscious breathing");
  const ac = (await call("/teachings/all-creation-breathes")).body;
  for (const img of ["breath-leaf", "breath-deer", "breath-tree-family"]) assert.ok(ac.includes(`/images/${img}.jpg`), img);
  for (const img of ["breath-leaf", "breath-mountains", "breath-ocean", "breath-forest", "breath-deer", "breath-tree-family"]) assert.equal((await call(`/images/${img}.jpg`)).status, 200, img);
  const lib = await call("/library?tab=breath");
  assert.equal(lib.status, 200);
  assert.ok(lib.body.includes("The Vital Life Force"), "tab heading");
  for (const slug of tab.items.map((i) => i.slug)) {
    const p = await call(`/teachings/${slug}`);
    assert.equal(p.status, 200, slug);
    assert.ok(p.body.includes("Samadhi&#39;s view") || p.body.includes("Samadhi's view"), `${slug}: Samadhi's view`);
    assert.ok(/<h2[^>]*>Sources<\/h2>/.test(p.body), `${slug}: sources`);
    assert.doesNotMatch(p.body, /\{\{/, `${slug}: no placeholder left`);
  }
  const t = await call("/teachings/breathwork-techniques");
  for (const k of ["belly", "coherent", "sigh", "relax478", "box", "nadi", "kapal"]) assert.ok(t.body.includes(`data-px-pacer="${k}"`), `guide: ${k}`);
  assert.ok(t.body.includes("A word of care") && /never practise them in or near water/i.test(t.body), "care and the water warning");
});

test("Dec 3, 2026 teachings: attachment, showing off, lost souls, conscious intention, and the alcohol places section", async () => {
  const want = {
    "attachment-the-material-world-and-people": ["/images/hoarding-alone.jpg", "Be in this world as if you were a stranger", "Let there be spaces in your togetherness", "Dittmar"],
    "showing-off-vanity-and-the-hidden-heart": ["/images/feast-excess.jpg", "/images/man-without-bread.jpg", "minor shirk", "673 million", "1.05 billion tonnes", "318 million", "Krasnova"],
    "helping-lost-souls-home": ["Edith Fiore", "Sahih Muslim 1631", "never fail to bring relief", "doctor or mental-health professional first"],
    "the-power-of-conscious-intention": ["I AM THAT I AM", "Gollwitzer", "Kross", "does not override"],
    "alcohol-spirit-against-spirit": ["Places of drinking and the company we bring home", "Sigalovada", "light is always stronger"],
    "greed-wanting-more-than-we-need": ["Selfish gain", "/images/greed-gold.jpg"],
    "the-body-as-a-sacred-vessel": ["Sahih al-Bukhari 5199", "Leviticus Rabbah 34:3", "Middle Way"],
    "healing-through-presence": ["Lieberman", "Kuyken", "hatred ceases by love"],
    "boundaries-and-spiritual-protection": ["Compassionate people are boundaried people", "Proverbs 4:23"],
    "sound-healing-frequencies-and-tools": ["528 Hz", "ISO 16", "Goldsby", "not scientifically proven", "Didgeridoo", "/images/sound-gong.jpg", "/images/sound-crystal.jpg", "/images/sound-forks.jpg", "/images/sound-bowls.jpg"],
    "every-child-is-a-sacred-trust": ["We do not own our children", "160,000 children", "report it to your local authorities", "US$236 billion", "38% of detected trafficking victims", "181 million children", "Matthew 25:40", "it was not your fault", "Sunan al-Tirmidhi 1919", "/images/child-joy-baby.jpg", "/images/child-joy-garden.jpg", "/images/child-joy-family.jpg", "/images/children-only-love.jpg"],
    "family-and-children": ["/teachings/every-child-is-a-sacred-trust"],
    "unity": ["Unity in diversity", "Truth is one"],
    "service-love-in-action": ["Service without ego", "We wish for no reward nor thanks"],
    "we-are-visitors-on-this-planet": ["sojourners", "Sahih Muslim 2742", "written for a film script in 1971", "/images/breath-ocean.jpg", "/images/river-litter.jpg", "/images/sea-plastic.jpg", "/images/forest-cut.jpg"],
  };
  for (const [slug, phrases] of Object.entries(want)) {
    const page = await call(`/teachings/${slug}`);
    assert.equal(page.status, 200, slug);
    const text = page.body.replace(/&#39;/g, "'").replace(/&quot;/g, '"');
    for (const p of phrases) assert.ok(text.includes(p), `${slug}: ${p}`);
    if (!["alcohol-spirit-against-spirit", "greed-wanting-more-than-we-need", "unity", "family-and-children"].includes(slug)) assert.match(text, /Samadhi's view/, slug);
  }
});


test("search engines (Dec 4, 2026 scan): share pictures, short titles and descriptions, noindex, structured data, last-updated dates", async () => {
  const { sitemapPaths, contentFor } = await import("../lib/pages.js");
  const { fingerprint, savedLastMod } = await import("../lib/lastmod.js");
  const saved = savedLastMod();
  for (const p of sitemapPaths()) assert.equal(saved[p] && saved[p].h, fingerprint(contentFor(p)), `${p}: run node scripts/update-lastmod.js`);
  for (const p of ["/", "/library?tab=breath", "/teachings/every-child-is-a-sacred-trust", "/teachings/archangel-gabriel", "/about"]) {
    const body = (await call(p)).body;
    assert.match(body, /<meta property="og:image" content="[^"]+">/, `${p} share picture`);
    const t = /<title>([^<]*)<\/title>/.exec(body)[1].replace(/&amp;/g, "&");
    assert.ok(t.length <= 70, `${p} title too long: ${t}`);
    const d = /<meta name="description" content="([^"]*)"/.exec(body)[1].replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/&amp;/g, "&");
    assert.ok(d.length >= 70 && d.length <= 165, `${p} description length ${d.length}: ${d}`);
    assert.match(body, /application\/ld\+json/, `${p} structured data`);
  }
  assert.match((await call("/teachings/every-child-is-a-sacred-trust")).body, /og:image" content="[^"]*\/images\/child-joy-baby\.jpg"/);
  assert.match((await call("/")).body, /"@type":"WebSite".*"SearchAction"/);
  const map = (await call("/sitemap.xml")).body;
  assert.match(map, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
  assert.doesNotMatch(map, /tab=teachings</);
});

test("Narcissism: its own tab right after The Heart and the Ego, nine pages, care note, sources and verified quotes", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  const tabs = libraryFamilies.find((f) => f.id === "guarding").tabs;
  assert.equal(tabs[tabs.indexOf("heart-and-ego") + 1], "narcissism");
  const tab = categories.find((c) => c.id === "narcissism");
  assert.equal(tab.items.length, 9);
  for (const it of tab.items) {
    const page = await call(`/teachings/${it.slug}`);
    assert.equal(page.status, 200, it.slug);
    assert.match(page.body, /Sources/, it.slug);
    assert.match(page.body, /Carry this with you/, it.slug);
    assert.match(page.body, /Spiritual guidance, not a replacement for your doctor\./, it.slug);
  }
  const protect = await call("/teachings/narcissism-protecting-yourself");
  assert.match(protect.body, /1-800-799-7233/);
  const names = await call("/teachings/narcissism-in-the-worlds-traditions");
  for (const w of ["Ahamkara", "Hubris", "Haumai", "Kibr", "Maan", "Superbia"]) assert.match(names.body, new RegExp(w), w);
  assert.equal((await call("/library?tab=narcissism")).status, 200);
});

test("The Human Aura: its own tab right after the Chakras, nine pages, eighteen colours, drawn pictures and sources", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  const { AURA_COLOURS } = await import("../lib/aura.js");
  const tabs = libraryFamilies.find((f) => f.tabs.includes("chakras")).tabs;
  assert.equal(tabs[tabs.indexOf("chakras") + 1], "aura");
  const tab = categories.find((c) => c.id === "aura");
  assert.equal(tab.items.length, 9);
  assert.equal(AURA_COLOURS.length, 18);
  assert.equal(AURA_COLOURS[0][0], "Black");
  for (const it of tab.items) {
    const page = await call(`/teachings/${it.slug}`);
    assert.equal(page.status, 200, it.slug);
    assert.match(page.body, /Sources/, it.slug);
    assert.match(page.body, /Carry this with you/, it.slug);
    assert.doesNotMatch(page.body, /\{\{aura-/, it.slug);
  }
  const colours = await call("/teachings/aura-the-eighteen-colours");
  assert.match(colours.body, /<svg role="img"/);
  assert.match(colours.body, /Lilac-violet with golden stars/);
});

test("Healing from Harm and The Middle Way: their own tabs, help lines on every abuse page, Gossip among the faces of the ego", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  const harm = categories.find((c) => c.id === "healing-from-harm"), mid = categories.find((c) => c.id === "the-middle-way");
  assert.equal(harm.items.length, 7); assert.equal(mid.items.length, 5);
  assert.equal(harm.items[6].slug, "boundaries-and-spiritual-protection", "moved here from Spirit in Daily Life, same address");
  assert.ok(libraryFamilies.find((f) => f.id === "guarding").tabs.includes("healing-from-harm"));
  assert.ok(libraryFamilies.find((f) => f.id === "guarding").tabs.includes("the-middle-way"));
  for (const it of harm.items.filter((i) => i.slug.startsWith("healing-from-harm-"))) {
    const page = await call(`/teachings/${it.slug}`);
    assert.equal(page.status, 200, it.slug);
    assert.match(page.body, /1-800-799-7233/, `${it.slug} shows the hotline`);
    assert.match(page.body, /It is not your fault/, `${it.slug} says it is not your fault`);
  }
  for (const it of mid.items) assert.equal((await call(`/teachings/${it.slug}`)).status, 200, it.slug);
  const gossip = await call("/teachings/guarding-the-tongue");
  assert.equal(gossip.status, 200);
  assert.match(gossip.body, /The Heart and the Ego · lesson 11 of 18/);
  assert.match(gossip.body, /eat the flesh of his dead brother/);
});

test("Healing and Energy: its own tab after Breathwork, seven pages, Reiki's history and principles, distance Reiki, care note on every page", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  const tabs = libraryFamilies.find((f) => f.id === "breath").tabs;
  assert.deepEqual(tabs, ["breath", "breath-health", "breathwork", "chakras", "aura", "healing-energy", "crystals", "knowledge", "fasting"]);
  const tab = categories.find((c) => c.id === "healing-energy");
  assert.equal(tab.items.length, 9, "seven pages, plus Sound Healing and Healing Through Presence moved here");
  for (const it of tab.items) {
    const page = await call(`/teachings/${it.slug}`);
    assert.equal(page.status, 200, it.slug);
  }
  const reiki = await call("/teachings/reiki-healing-light-through-the-hands");
  assert.match(reiki.body, /Mount Kurama/); assert.match(reiki.body, /Do not worry/); assert.match(reiki.body, /never instead of it/);
  assert.match((await call("/teachings/reiki-distance-healing")).body, /Hon Sha Ze Sho Nen/);
});

test("Soul Mates and Twin Flames: its own tab after Foundations and the Names of God, six pages, Samadhi's view of the twin flame, care against control", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  const tabs = libraryFamilies.find((f) => f.id === "spiritual").tabs;
  assert.equal(tabs[tabs.indexOf("names-of-god") + 2], "soul-mates", "after Foundations, the Names of God and Many Paths");
  const tab = categories.find((c) => c.id === "soul-mates");
  assert.equal(tab.items.length, 6);
  for (const it of tab.items) assert.equal((await call(`/teachings/${it.slug}`)).status, 200, it.slug);
  const twin = await call("/teachings/twin-flames-the-other-half-of-the-soul");
  assert.match(twin.body, /real second half of the soul/);
  assert.match(twin.body, /travel separately/);
  assert.match(twin.body, /return together to the Creator/);
  const wise = await call("/teachings/recognizing-a-soul-connection-wisely");
  assert.match(wise.body, /1-800-799-7233/);
  assert.match(wise.body, /never asks you to chase/);
});

test("Pyramids and Sacred Temples: its own tab after Sacred Lands, six pages, evidence and legend side by side, Samadhi's view labelled", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  const tabs = libraryFamilies.find((f) => f.id === "history").tabs;
  assert.equal(tabs[tabs.indexOf("sacred-lands") + 1], "pyramids-and-temples", "right after Sacred Lands");
  const tab = categories.find((c) => c.id === "pyramids-and-temples");
  assert.equal(tab.items.length, 6);
  for (const it of tab.items) assert.equal((await call(`/teachings/${it.slug}`)).status, 200, it.slug);
  const moved = await call("/teachings/how-the-great-stones-moved");
  assert.match(moved.body, /Samadhi&#39;s view|Samadhi's view/);
  assert.match(moved.body, /gravity removal/);
  assert.match(moved.body, /Djehutihotep/);
  assert.match((await call("/teachings/who-built-the-pyramids")).body, /Diary of Merer/);
  for (const img of ["giza-pyramids-sunrise", "step-pyramid-saqqara", "pyramid-gallery-lamps", "pyramid-chamber-light"])
    assert.equal((await call(`/images/${img}.jpg`)).status, 200, img);
  assert.match((await call("/teachings/the-pyramids-of-giza")).body, /\/teachings\/who-built-the-pyramids/);
});

test("tarot (Dec 8, 2026): 78 cards with every layer, no Hebrew, a door on the home page and a reading room", async () => {
  const { DECK, SPREADS, cleanDraw, plainReading } = await import("../lib/tarot.js");
  assert.equal(DECK.length, 78);
  assert.equal(new Set(DECK.map((c) => c.id)).size, 78);
  for (const c of DECK) {
    for (const k of ["name", "history", "number_meaning", "timing", "person", "energy", "lesson", "reflection_question"]) assert.ok(c[k], `${c.id} ${k}`);
    assert.ok(c.meaning.upright && c.meaning.reversed && c.symbols.length && c.life_areas.love && c.hidden_wisdom.astrology, c.id);
    assert.doesNotMatch(JSON.stringify(c), /[֐-׿]|Kether|Chokmah|Binah|Chesed|Geburah|Tiphareth|Netzach|Hod\b|Yesod|Malkuth|Aleph|Beth\b/, `${c.id} stays in plain English`);
  }
  assert.deepEqual(SPREADS.three.positions, ["Past", "Present", "Future"]);
  assert.equal(SPREADS.celtic.positions.length, 10);
  assert.equal(cleanDraw("three", [{ id: "major-00" }, { id: "major-00" }, { id: "cups-01" }]), null, "no card twice");
  const d = cleanDraw("one", [{ id: "major-17", reversed: true }]);
  assert.match(plainReading("", d.spread, d.draw), /The Star, reversed/);
  const { pages, sitemapPaths } = await import("../lib/pages.js");
  const home = pages.route("/", new URLSearchParams());
  const tarot = pages.route("/tarot", new URLSearchParams());
  assert.match(tarot, /data-tr-shuffle/);
  assert.ok(sitemapPaths().includes("/tarot"));
  assert.match(home, /class="btn stone-btn tarot-tab" href="\/tarot" data-tarot-door/);
  assert.match(home, /class="btn stone-btn birth-chart-tab" href="\/birth-chart"/);
  for (const label of ["New here? Start Here", "Explore the Teachings", "Listen to the Music", "Open Tarot Reading", "Your Birth Chart"]) assert.ok(home.includes(label), label);
});

test("Sacred Fasting: its own tab after Knowledge & Insight, nine pages, care, sources, no grams, the old fasting page kept", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  const tabs = libraryFamilies.find((f) => f.id === "breath").tabs;
  assert.equal(tabs[tabs.indexOf("knowledge") + 1], "fasting");
  const tab = categories.find((c) => c.id === "fasting");
  assert.equal(tab.items.length, 9);
  for (const it of tab.items) {
    const page = await call(`/teachings/${it.slug}`);
    assert.equal(page.status, 200, it.slug);
    assert.match(page.body, /Sources/, it.slug);
    assert.match(page.body, /Carry this with you/, it.slug);
    assert.match(page.body, /Spiritual guidance, not a replacement for your doctor\./, it.slug);
    assert.doesNotMatch(it.body, /\d\s*(g|kg|grams|calories|kcal)\b/i, it.slug);
  }
  const breaking = await call("/teachings/breaking-the-fast-gently");
  assert.match(breaking.body, /refeeding syndrome/);
  assert.match(breaking.body, /Sunan Abi Dawud 2356/);
  assert.equal((await call("/teachings/fasting-across-the-traditions")).status, 200);
  assert.equal((await call("/library?tab=fasting")).status, 200);
});


test("crystals (Dec 8, 2026): six teachings beside Healing and Energy, 14 stone cards, a timeline, history kept apart from belief", async () => {
  const { categories } = await import("../lib/content.js");
  const { pages } = await import("../lib/pages.js");
  const { STONES } = await import("../lib/crystals.js");
  const tab = categories.find((c) => c.id === "crystals");
  assert.equal(tab.items.length, 6);
  assert.equal(STONES.length, 14);
  const grid = pages.route("/teachings/fourteen-sacred-stones", new URLSearchParams());
  assert.equal((grid.match(/class="crystal-card"/g) || []).length, 14);
  for (const s of STONES) assert.ok(s.is && s.means && s.chakra && s.use && s.care, s.id);
  assert.match(pages.route("/teachings/crystals-through-the-ages", new URLSearchParams()), /class="crystal-timeline"/);
  assert.match(pages.route("/teachings/crystals-healing-and-the-spirit", new URLSearchParams()), /lack reliable clinical evidence/);
});

test("Many Paths to the Sacred: its own tab after The Names of God, three pages, fourteen paths, sources", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  const tabs = libraryFamilies.find((f) => f.id === "spiritual").tabs;
  assert.equal(tabs[tabs.indexOf("names-of-god") + 1], "many-paths");
  const tab = categories.find((c) => c.id === "many-paths");
  assert.equal(tab.items.length, 3);
  for (const it of tab.items) {
    const page = await call(`/teachings/${it.slug}`);
    assert.equal(page.status, 200, it.slug);
    assert.match(page.body, /Sources/, it.slug);
    assert.match(page.body, /Carry this with you/, it.slug);
  }
  const main = await call("/teachings/many-paths-to-the-sacred");
  for (const p of ["Judaism", "Christianity", "Islam", "Hindu traditions", "Buddhism", "Jainism", "Sikhism", "Bah", "Zoroastrianism", "Daoism", "Confucian traditions", "Shinto", "Yoruba traditions", "Indigenous spiritual traditions"]) assert.match(main.body, new RegExp(p), p);
  assert.equal((await call("/library?tab=many-paths")).status, 200);
  // Dec 9 2026: the mystical hearts, the messengers' words, the Golden Rule and Samadhi's vision.
  for (const p of ["Kabbalah and Hasidism", "Christian mystics", "Sufism", "Bhakti", "One message of love", "The Golden Rule: one law in every faith", "Samadhi&#39;s vision|Samadhi's vision", "not from a prophetic source|do not come from a prophetic source"]) assert.match(main.body, new RegExp(p), p);
  assert.match((await call("/teachings/how-teachings-are-kept-and-how-they-change")).body, /do not come from a prophetic source/);
});

test("Page pictures (Dec 9): 208 numbered, placed frameless at the top of pages that had no picture, Names of God held", async () => {
  const { pagePictureFor } = await import("../lib/pagepictures.js");
  const { readFileSync } = await import("node:fs");
  const data = JSON.parse(readFileSync(new URL("../scripts/page-pictures.json", import.meta.url), "utf8"));
  assert.equal(data.pictures.length, 214); // 209-214 added Dec 10 2026 for Those Who Came From the Heavens
  assert.deepEqual(data.pictures.map((p) => p.n), Array.from({ length: 214 }, (_, i) => i + 1));
  const slugs = new Set(categories.flatMap((c) => c.items.map((i) => i.slug)));
  for (const p of data.pictures) assert.ok(slugs.has(p.slug), `${p.n} ${p.slug} is a real page`);
  const ng = JSON.parse(readFileSync(new URL("../scripts/page-pictures.json", import.meta.url), "utf8")).pictures.filter((p) => p.n >= 13 && p.n <= 22);
  for (const p of ng) assert.match(p.prompt, /no people, no figures, no faces/, `${p.n}: light only`);
  if (pagePictureFor("archangel-michael")) {
    const page = await call("/teachings/archangel-michael");
    assert.match(page.body, /<figure class="blend-pic"><img src="\/candidates\/page-pictures\/122\.w960\.jpg"/);
    const mary = await call("/teachings/prayer-to-mother-mary");
    assert.doesNotMatch(mary.body, /blend-pic/, "a page with its own picture keeps only its own");
  }
});

test("Those Who Came From the Heavens: its own tab after Pyramids, six pages, sources named (Samadhi, Dec 10 2026)", async () => {
  const { libraryFamilies } = await import("../lib/content.js");
  const tabs = libraryFamilies.find((f) => f.id === "history").tabs;
  assert.equal(tabs[tabs.indexOf("pyramids-and-temples") + 1], "came-from-the-heavens");
  const tab = categories.find((c) => c.id === "came-from-the-heavens");
  assert.equal(tab.items.length, 6);
  for (const it of tab.items) {
    const page = await call(`/teachings/${it.slug}`);
    assert.equal(page.status, 200, it.slug);
    assert.match(page.body, /Sources/, it.slug);
    assert.match(page.body, /Carry this with you/, it.slug);
  }
  assert.match((await call("/teachings/the-anunnaki-in-the-clay-tablets")).body, /princely seed/);
  assert.match((await call("/teachings/the-ancient-astronaut-teaching")).body, /Heiser/);
  assert.equal((await call("/library?tab=came-from-the-heavens")).status, 200);
});

// Performance (Dec 11, 2026): lighter WebP twins at the same address; the original picture stays for everyone else.
test("pictures: browsers that accept WebP get the lighter twin, others the original, and the twin matches its original", async () => {
  const { readFileSync } = await import("node:fs");
  const { createHash } = await import("node:crypto");
  const list = JSON.parse(readFileSync(new URL("../public/images/webp.json", import.meta.url), "utf8"));
  assert.ok(Object.keys(list).length > 50);
  for (const [name, t] of Object.entries(list)) {
    const original = readFileSync(new URL(`../public/images/${name}`, import.meta.url));
    assert.equal(createHash("sha1").update(original).digest("hex").slice(0, 16), t.sha1, `${name}: twin made from this exact picture`);
    assert.ok(readFileSync(new URL(`../public/images/${t.webp}`, import.meta.url)).length < original.length * 0.8, `${name}: twin is lighter`);
  }
  const webp = await call("/images/about-scroll-mid.png", { headers: { accept: "image/avif,image/webp,*/*" } });
  assert.equal(webp.status, 200); assert.equal(webp.headers["Content-Type"], "image/webp"); assert.equal(webp.headers.Vary, "Accept");
  const png = await call("/images/about-scroll-mid.png", { headers: { accept: "image/png,*/*" } });
  assert.equal(png.status, 200); assert.equal(png.headers["Content-Type"], "image/png");
  assert.ok(webp.raw.length < png.raw.length / 5);
  const again = await call("/images/about-scroll-mid.png", { headers: { accept: "image/webp", "if-none-match": webp.headers.ETag } });
  assert.equal(again.status, 304);
});
test("the music page's handwriting font comes in the compact format, with the original as a fallback", async () => {
  const css = (await call("/song-dedication.css")).body;
  assert.match(css, /great-vibes-400-normal\.woff2"\) format\("woff2"\), url\("\/fonts\/great-vibes-400-normal\.ttf"\)/);
  const font = await call("/fonts/great-vibes-400-normal.woff2");
  assert.equal(font.status, 200); assert.equal(font.headers["Content-Type"], "font/woff2");
});
