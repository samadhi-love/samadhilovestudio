// Focused supplement for browser harnesses without media emulation/Space support.
// Run explicitly (not part of npm test) against protected DEVELOPMENT only:
// PLAYWRIGHT_MODULE=<absolute module path> CHROMIUM_PATH=<browser executable>
// node tests/browser/sacred-heart-motion.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { metadataQuery, metadataPool, withStoreTransaction, recordVersion } from "../../lib/metadata.js";

assert.equal(process.env.SITE_PUBLIC, "false", "Run only in the protected development environment");
assert.ok(process.env.REPLIT_DEV_DOMAIN?.endsWith(".replit.dev"), "Development preview domain is required");
assert.ok(process.env.PREVIEW_PASSWORD, "Existing preview password must be supplied through the environment");
assert.ok(process.env.PLAYWRIGHT_MODULE, "Supply the installed Playwright module path");
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const id = `heart-motion-${randomUUID()}`;
const origin = `https://${process.env.REPLIT_DEV_DOMAIN}`;
const out = new URL("../../generated-artifacts/heart-motion/", import.meta.url);
await mkdir(out, { recursive: true });
await writeFile(new URL("fixture.json", out), JSON.stringify({ id }));
const store = { metadata: true };
const settingsHash = async () => recordVersion((await metadataQuery("SELECT key,value FROM website_settings ORDER BY key")).rows);
const before = await settingsHash();
let browser;
try {
  // Start the browser before committing the fixture so launch failure leaves no data.
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/repl/tools/bin/chromium", headless: true, args: ["--no-sandbox"] });
  await withStoreTransaction(store, async () => {
    const { rows: [genre] } = await metadataQuery("SELECT id FROM website_genres ORDER BY position LIMIT 1");
    assert.ok(genre);
    const song = { id, title: "Sacred Heart Motion Fixture", genre: genre.id, audio: `media/${id}.mp3`,
      cover: "images/song-default.png", lyrics: "Isolated verification fixture.", note: "Synthetic browser check.",
      created: new Date().toISOString(), updated: new Date().toISOString() };
    await metadataQuery(`INSERT INTO website_songs(id,position,title,genre,audio,cover,payload)
      SELECT $1,COALESCE(MAX(position),-1)+1,$2,$3,$4,$5,$6::jsonb FROM website_songs`,
    [id, song.title, song.genre, song.audio, song.cover, JSON.stringify(song)]);
  });
  const context = await browser.newContext({
    httpCredentials: { username: "preview", password: process.env.PREVIEW_PASSWORD },
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  let posts = 0;
  page.on("request", request => {
    if (request.url().endsWith("/music/api/like") && request.postDataJSON()?.id === id) posts++;
  });
  // Respect the app's catalogue cache; a previous browser run may have populated it.
  await new Promise(resolve => setTimeout(resolve, 21000));
  const response = await page.goto(`${origin}/music?song=${id}`, { waitUntil: "networkidle" });
  assert.equal(response.status(), 200);
  const viewport = await page.evaluate(() => ({
    innerWidth, clientWidth: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth,
    reduce: matchMedia("(prefers-reduced-motion: reduce)").matches,
  }));
  assert.equal(viewport.innerWidth, 390); assert.ok(viewport.scrollWidth <= viewport.clientWidth); assert.ok(viewport.reduce);
  await page.locator('[data-bk-tab="now"]').click();
  const heart = page.locator(`.bk-social [data-song-like="${id}"]`);
  await heart.scrollIntoViewIfNeeded();
  assert.deepEqual(await heart.boundingBox().then(b => ({ width: b.width, height: b.height })), { width: 76, height: 76 });
  const frameSamples = [];
  await page.evaluate(id => {
    const b = document.querySelector(`.bk-social [data-song-like="${id}"]`);
    window.__heartSamples = [];
    const start = performance.now();
    function sample() {
      const knob = getComputedStyle(b.querySelector(".sh-knob")), num = getComputedStyle(b.querySelector(".sh-num"));
      window.__heartSamples.push({ beat: b.classList.contains("is-beating"), animation: knob.animationName,
        transition: knob.transitionDuration, numberAnimation: num.animationName, frameTransform: getComputedStyle(b).transform });
      if (performance.now() - start < 1600) requestAnimationFrame(sample);
    }
    sample();
  }, id);
  await heart.tap();
  await page.waitForFunction(id => document.querySelector(`.bk-social [data-song-like="${id}"]`).getAttribute("aria-pressed") === "true", id);
  await page.waitForTimeout(1700);
  frameSamples.push(...await page.evaluate(() => window.__heartSamples));
  assert.ok(frameSamples.length > 10);
  assert.ok(frameSamples.every(s => !s.beat && s.animation === "none" && s.numberAnimation === "none" && s.transition === "0s" && s.frameTransform === "none"));
  await page.screenshot({ path: new URL("reduced-motion-phone.png", out).pathname });
  // Check CSS suppression independently of the JS guard, without altering preference.
  const forcedCss = await heart.evaluate(b => {
    b.classList.add("is-beating");
    const styles = [getComputedStyle(b.querySelector(".sh-knob")).animationName, getComputedStyle(b.querySelector(".sh-num")).animationName];
    b.classList.remove("is-beating"); return styles;
  });
  assert.deepEqual(forcedCss, ["none", "none"]);
  // Genuine native keydown/up, not synthetic dispatchEvent or a click shim.
  await heart.focus();
  const postsBeforeSpace = posts;
  await page.keyboard.press("Space");
  await page.waitForFunction(id => document.querySelector(`.bk-social [data-song-like="${id}"]`).getAttribute("aria-pressed") === "false", id);
  assert.equal(posts, postsBeforeSpace + 1);
  assert.ok(await heart.evaluate(b => document.activeElement === b));
  assert.match(await heart.getAttribute("aria-label"), /^Like Sacred Heart Motion Fixture, 0 likes$/);
  await page.keyboard.press("Enter");
  await page.waitForFunction(id => document.querySelector(`.bk-social [data-song-like="${id}"]`).getAttribute("aria-pressed") === "true", id);
  assert.ok(await heart.evaluate(b => document.activeElement === b));
  assert.ok(await heart.evaluate(b => b.matches(":focus-visible")));
  await page.screenshot({ path: new URL("keyboard-focus-phone.png", out).pathname });
  await page.setViewportSize({ width: 320, height: 844 });
  const small = await page.evaluate(() => ({ innerWidth, clientWidth: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth }));
  assert.equal(small.innerWidth, 320); assert.ok(small.scrollWidth <= small.clientWidth);
  assert.deepEqual(await heart.boundingBox().then(b => ({ width: b.width, height: b.height })), { width: 76, height: 76 });
  const result = { viewport, small, reducedMotionSamples: frameSamples.length, cssSuppression: forcedCss,
    space: "one real POST, unlike, focus retained", enter: "like, focus retained, focus-visible", posts };
  await writeFile(new URL("result.json", out), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
} finally {
  await browser?.close();
  await withStoreTransaction(store, async () => {
    await metadataQuery("DELETE FROM song_events WHERE song_id=$1", [id]);
    await metadataQuery("DELETE FROM song_stats WHERE song_id=$1", [id]);
    await metadataQuery("DELETE FROM website_songs WHERE id=$1", [id]);
  });
  const { rows: [left] } = await metadataQuery(`SELECT
    (SELECT count(*) FROM website_songs WHERE id=$1)::int AS songs,
    (SELECT count(*) FROM song_stats WHERE song_id=$1)::int AS stats,
    (SELECT count(*) FROM song_events WHERE song_id=$1)::int AS events`, [id]);
  assert.deepEqual(left, { songs: 0, stats: 0, events: 0 });
  assert.equal(await settingsHash(), before, "Owner settings must stay identical");
  console.log("Cleanup verified: no fixture song/stats/events; owner settings unchanged.");
  await metadataPool().end();
}
