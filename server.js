// SAMADHI LOVE website. Plain Node.js, no outside packages.
// Private preview: every page asks for a password until SITE_PUBLIC is set to "true".
import { wisdomFeed, readWisdomFile } from "./lib/wisdomwell.js";
import http from "node:http";
import { startAutoMeaning, nudgeAutoMeaning } from "./lib/ai/autosync.js";
import { catchUpSoon } from "./lib/ai/schedule.js";
import { getStore as getAiStore } from "./lib/store.js";
import { readFile, stat } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { timingSafeEqual, createHash } from "node:crypto";
import { smallCopyFile } from "./lib/responsive.js";
// The site's own fonts (audit M1): /fonts/NAME.woff2 and the three font lists.
const fontFile = (p) => { const m = /^\/fonts\/([a-z0-9-]+)\.(woff2|css)$/.exec(p); return m ? [`public/fonts/${m[1]}.${m[2]}`, m[2] === "css" ? "text/css; charset=utf-8" : "font/woff2"] : null; };
// Performance (Dec 11): the site's own files are read and fingerprinted once, then kept in memory
// (they only change with a republish). The lighter WebP twins of pictures are listed in public/images/webp.json.
const staticCache = new Map();
let staticBytes = 0;
const STATIC_CACHE_LIMIT = 48 * 1024 * 1024; // keeps memory use modest; anything beyond is read from disk as before
async function staticFile(file, { recheck = true } = {}) {
  const full = path.isAbsolute(file) ? file : path.join(root, file);
  let hit = staticCache.get(file);
  // A file swapped while the site runs (a script adding pictures) is noticed: size and date are re-checked each time.
  if (hit && recheck) { const st = await stat(full); if (st.size !== hit.body.length || st.mtimeMs !== hit.mtime) { staticCache.delete(file); staticBytes -= hit.body.length; hit = null; } }
  if (!hit) {
    const body = await readFile(full);
    // A fingerprint of the file: a browser that already has this version gets a tiny "not changed" reply.
    const digest = createHash("sha1").update(body).digest();
    hit = { body, etag: `"${digest.toString("base64url").slice(0, 16)}"`, sha: digest.toString("hex").slice(0, 16), mtime: recheck ? (await stat(full)).mtimeMs : 0 };
    if (body.length <= 4 * 1024 * 1024 && staticBytes + body.length <= STATIC_CACHE_LIMIT) { staticCache.set(file, hit); staticBytes += body.length; }
  }
  return hit;
}
let webpTwins = {};
try { webpTwins = JSON.parse(readFileSync(new URL("./public/images/webp.json", import.meta.url), "utf8")); } catch { webpTwins = {}; }
const webpTwin = (file) => { const m = /^public\/images\/(.+)$/.exec(file); const t = m && webpTwins[m[1]]; return t ? `public/images/${t.webp}` : null; };
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { pages, sitemapXml, robotsTxt, setRequest, sharePage, libraryTabRedirect } from "./lib/pages.js";
import { handleSongSharing } from "./lib/song-sharing.js";
import { handleCreationsFeed } from "./lib/creations-feed.js";
import { scheduleAudioUploadCleanup } from "./lib/song-uploads.js";
import { openStoredSong } from "./lib/song-upload-storage.js";
import { handleVisitorGuide, syncGuideSwitch } from "./lib/ai/visitor-guide.js";
import { handleTarotRead, handleTarotFeedback, handleTarotAsk } from "./lib/ai/tarot-reader.js";
import { handleSacredDayCalc, handleSacredDayRead, handleSacredDayAsk } from "./lib/ai/sacredday-reader.js";
import { handlePlaceSearch, handleChartCalc, handleChartRead, handleChartAsk, handleChartFeedback } from "./lib/ai/chart-reader.js";
import { guideOpen } from "./lib/pages.js";
import { addShare, refreshCommunity, MAX_SHARE_UPLOAD } from "./lib/community.js";
import { readBody, parseForm, one } from "./lib/forms.js";
import { refreshSongs, visibleSongs } from "./lib/songs.js";
import { loadZodiac, readZodiacFile, signFor } from "./lib/zodiac.js";
import { loadSeedChanges, seedOn, readSeedFile, builtInImageFile, shownSeeds } from "./lib/seeds.js";
import { seedsPage } from "./lib/pages.js";
import { handleZodiacRead, todaysMessages } from "./lib/ai/zodiac-reader.js";
import { replacementFile } from "./lib/replacements.js";
import { safeCandidatePath } from "./lib/pictures.js";
import { retiredPlantPages } from "./lib/plantmedicine.js";
import { handleOwner, signedIn } from "./lib/owner.js";
import { handleSongStats, songCounts, visitorFor } from "./lib/song-stats.js";
import { refresh, readMedia } from "./lib/posts.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT) || 3000;
const isPublic = process.env.SITE_PUBLIC === "true";

const files = {
  "/zodiac.css": ["public/zodiac.css", "text/css; charset=utf-8"],
  "/seeds.css": ["public/seeds.css", "text/css; charset=utf-8"],
  ...Object.fromEntries(["music", "well", "teaching", "create", "library", "plaque-wide-2", "plaque-tall-2", "m-music", "m-well", "m-teaching", "m-create", "m-library", "motto-plaque", "doors-plaque"].map((k) => [`/images/welcome/${k}.webp`, [`public/images/welcome/${k}.webp`, "image/webp"]])),
  "/seeds.js": ["public/seeds.js", "text/javascript; charset=utf-8"],
  "/images/zodiac/aries.webp": ["public/images/zodiac/aries.webp", "image/webp"],
  "/images/zodiac/taurus.webp": ["public/images/zodiac/taurus.webp", "image/webp"],
  "/images/zodiac/gemini.webp": ["public/images/zodiac/gemini.webp", "image/webp"],
  "/images/zodiac/cancer.webp": ["public/images/zodiac/cancer.webp", "image/webp"],
  "/images/zodiac/leo.webp": ["public/images/zodiac/leo.webp", "image/webp"],
  "/images/zodiac/virgo.webp": ["public/images/zodiac/virgo.webp", "image/webp"],
  "/images/zodiac/libra.webp": ["public/images/zodiac/libra.webp", "image/webp"],
  "/images/zodiac/scorpio.webp": ["public/images/zodiac/scorpio.webp", "image/webp"],
  "/images/zodiac/sagittarius.webp": ["public/images/zodiac/sagittarius.webp", "image/webp"],
  "/images/zodiac/capricorn.webp": ["public/images/zodiac/capricorn.webp", "image/webp"],
  "/images/zodiac/aquarius.webp": ["public/images/zodiac/aquarius.webp", "image/webp"],
  "/images/zodiac/pisces.webp": ["public/images/zodiac/pisces.webp", "image/webp"],
  "/images/zodiac/one-universe.webp": ["public/images/zodiac/one-universe.webp", "image/webp"],
  "/images/zodiac/wheel.webp": ["public/images/zodiac/wheel.webp", "image/webp"],
  "/images/zodiac/bg.webp": ["public/images/zodiac/bg.webp", "image/webp"],
  "/zodiac.js": ["public/zodiac.js", "text/javascript; charset=utf-8"],
  "/song-sharing.js": ["public/song-sharing.js", "text/javascript; charset=utf-8"],
  "/song-upload.js": ["public/song-upload.js", "text/javascript; charset=utf-8"],
  "/song-engagement.js": ["public/song-engagement.js", "text/javascript; charset=utf-8"],
  "/song-queue.js": ["public/song-queue.js", "text/javascript; charset=utf-8"],
  "/sacred-heart-disc.webp": ["public/sacred-heart-disc.webp", "image/webp"],
  "/sacred-heart.css": ["public/sacred-heart.css", "text/css; charset=utf-8"],
  "/song-dedication.css": ["public/song-dedication.css", "text/css; charset=utf-8"],
  "/book-dedication.js": ["public/book-dedication.js", "text/javascript; charset=utf-8"],
  "/four-sacred-expressions.webp": ["public/four-sacred-expressions.webp", "image/webp"],
  "/four-sacred-expressions-share.jpg": ["public/four-sacred-expressions-share.jpg", "image/jpeg"],
  "/fonts/great-vibes-400-normal.ttf": ["public/fonts/great-vibes-400-normal.ttf", "font/ttf"],
  "/fonts/amiri-arabic-400-normal.woff2": ["public/fonts/amiri-arabic-400-normal.woff2", "font/woff2"],
  "/fonts/amiri-arabic-700-normal.woff2": ["public/fonts/amiri-arabic-700-normal.woff2", "font/woff2"],
  "/well-of-wisdom.js": ["public/well-of-wisdom.js", "text/javascript; charset=utf-8"],
  "/images/well/bg.webp": ["public/images/well/bg.webp", "image/webp"],
  "/images/well/bg-sm.webp": ["public/images/well/bg-sm.webp", "image/webp"],
  "/images/well/tree.webp": ["public/images/well/tree.webp", "image/webp"],
  "/images/well/tree-sm.webp": ["public/images/well/tree-sm.webp", "image/webp"],
  "/images/well/ground.webp": ["public/images/well/ground.webp", "image/webp"],
  "/images/well/ground-sm.webp": ["public/images/well/ground-sm.webp", "image/webp"],
  "/images/well/water.webp": ["public/images/well/water.webp", "image/webp"],
  "/images/well/water-sm.webp": ["public/images/well/water-sm.webp", "image/webp"],
  "/images/well/body.webp": ["public/images/well/body.webp", "image/webp"],
  "/images/well/body-sm.webp": ["public/images/well/body-sm.webp", "image/webp"],
  "/images/well/rays.webp": ["public/images/well/rays.webp", "image/webp"],
  "/images/well/rays-sm.webp": ["public/images/well/rays-sm.webp", "image/webp"],
  "/images/well/front.webp": ["public/images/well/front.webp", "image/webp"],
  "/images/well/front-sm.webp": ["public/images/well/front-sm.webp", "image/webp"],
  "/images/well/rope.webp": ["public/images/well/rope.webp", "image/webp"],
  "/images/well/rope-sm.webp": ["public/images/well/rope-sm.webp", "image/webp"],
  "/images/well/bucket.webp": ["public/images/well/bucket.webp", "image/webp"],
  "/images/well/dove.webp": ["public/images/well/dove.webp", "image/webp"],
  "/images/well/bfa.webp": ["public/images/well/bfa.webp", "image/webp"],
  "/images/well/bfb.webp": ["public/images/well/bfb.webp", "image/webp"],
  "/sounds/well/nature-loop.mp3": ["public/sounds/well/nature-loop.mp3", "audio/mpeg"],
  "/sounds/well/meditation-loop.mp3": ["public/sounds/well/meditation-loop.mp3", "audio/mpeg"],
  "/song-cover.js": ["public/song-cover.js", "text/javascript; charset=utf-8"],
  "/song-cover.css": ["public/song-cover.css", "text/css; charset=utf-8"],
  "/site.css": ["public/site.css", "text/css; charset=utf-8"],
  "/sky.js": ["public/sky.js", "text/javascript; charset=utf-8"],
  "/practice.js": ["public/practice.js", "text/javascript; charset=utf-8"],
  "/sidebook.js": ["public/sidebook.js", "text/javascript; charset=utf-8"],
  "/roll.js": ["public/roll.js", "text/javascript; charset=utf-8"],
  "/favicon.svg": ["public/favicon.svg", "image/svg+xml"],
  "/apple-touch-icon.png": ["public/apple-touch-icon.png", "image/png"],
  "/owner.js": ["public/owner.js", "text/javascript; charset=utf-8"],
  "/guide.js": ["public/guide.js", "text/javascript; charset=utf-8"],
  "/tarot.js": ["public/tarot.js", "text/javascript; charset=utf-8"],
  "/birth-chart.js": ["public/birth-chart.js", "text/javascript; charset=utf-8"],
  "/sacred-day.js": ["public/sacred-day.js", "text/javascript; charset=utf-8"],
  "/research.js": ["public/research.js", "text/javascript; charset=utf-8"],
  "/images/chakras.jpg": ["public/images/chakras.jpg", "image/jpeg"],
  "/images/sanat-kumara.jpg": ["public/images/sanat-kumara.jpg", "image/jpeg"],
  "/images/cedars-of-lebanon.jpg": ["public/images/cedars-of-lebanon.jpg", "image/jpeg"],
  "/images/greed-gold.jpg": ["public/images/greed-gold.jpg", "image/jpeg"],
  "/images/hoarding-alone.jpg": ["public/images/hoarding-alone.jpg", "image/jpeg"],
  "/images/feast-excess.jpg": ["public/images/feast-excess.jpg", "image/jpeg"],
  "/images/man-without-bread.jpg": ["public/images/man-without-bread.jpg", "image/jpeg"],
  "/images/river-litter.jpg": ["public/images/river-litter.jpg", "image/jpeg"],
  "/images/sea-plastic.jpg": ["public/images/sea-plastic.jpg", "image/jpeg"],
  "/images/forest-cut.jpg": ["public/images/forest-cut.jpg", "image/jpeg"],
  "/images/aura-rainbow-egg.jpg": ["public/images/aura-rainbow-egg.jpg", "image/jpeg"],
  "/images/twin-flames-joined.jpg": ["public/images/twin-flames-joined.jpg", "image/jpeg"],
  "/images/twin-flames-two-paths.jpg": ["public/images/twin-flames-two-paths.jpg", "image/jpeg"],
  "/images/giza-pyramids-sunrise.jpg": ["public/images/giza-pyramids-sunrise.jpg", "image/jpeg"],
  "/images/step-pyramid-saqqara.jpg": ["public/images/step-pyramid-saqqara.jpg", "image/jpeg"],
  "/images/pyramid-gallery-lamps.jpg": ["public/images/pyramid-gallery-lamps.jpg", "image/jpeg"],
  "/images/pyramid-chamber-light.jpg": ["public/images/pyramid-chamber-light.jpg", "image/jpeg"],
  "/images/theosophy-one-truth.jpg": ["public/images/theosophy-one-truth.jpg", "image/jpeg"],
  "/images/theosophy-thoth-hermes.jpg": ["public/images/theosophy-thoth-hermes.jpg", "image/jpeg"],
  "/images/theosophy-blavatsky-desk.jpg": ["public/images/theosophy-blavatsky-desk.jpg", "image/jpeg"],
  "/images/child-joy-baby.jpg": ["public/images/child-joy-baby.jpg", "image/jpeg"],
  "/images/child-joy-garden.jpg": ["public/images/child-joy-garden.jpg", "image/jpeg"],
  "/images/child-joy-family.jpg": ["public/images/child-joy-family.jpg", "image/jpeg"],
  "/images/children-only-love.jpg": ["public/images/children-only-love.jpg", "image/jpeg"],
  "/images/sound-gong.jpg": ["public/images/sound-gong.jpg", "image/jpeg"],
  "/images/sound-forks.jpg": ["public/images/sound-forks.jpg", "image/jpeg"],
  "/images/sound-bowls.jpg": ["public/images/sound-bowls.jpg", "image/jpeg"],
  "/images/sound-crystal.jpg": ["public/images/sound-crystal.jpg", "image/jpeg"],
  "/images/breath-ocean.jpg": ["public/images/breath-ocean.jpg", "image/jpeg"],
  "/images/breath-leaf.jpg": ["public/images/breath-leaf.jpg", "image/jpeg"],
  "/images/breath-forest.jpg": ["public/images/breath-forest.jpg", "image/jpeg"],
  "/images/breath-mountains.jpg": ["public/images/breath-mountains.jpg", "image/jpeg"],
  "/images/breath-deer.jpg": ["public/images/breath-deer.jpg", "image/jpeg"],
  "/images/breath-tree-family.jpg": ["public/images/breath-tree-family.jpg", "image/jpeg"],
  "/images/jerusalem-olives.jpg": ["public/images/jerusalem-olives.jpg", "image/jpeg"],
  "/images/peace-dove.jpg": ["public/images/peace-dove.jpg", "image/jpeg"],
  "/images/athena-owl.jpg": ["public/images/athena-owl.jpg", "image/jpeg"],
  "/images/daily-lamp.jpg": ["public/images/daily-lamp.jpg", "image/jpeg"],
  "/images/soul-door.jpg": ["public/images/soul-door.jpg", "image/jpeg"],
  "/images/soul-stairs.jpg": ["public/images/soul-stairs.jpg", "image/jpeg"],
  "/images/soul-release.jpg": ["public/images/soul-release.jpg", "image/jpeg"],
  // Sovereign Attention pictures (Samadhi adds them; until then the pages show no picture).
  "/images/attention-gate.jpg": ["public/images/attention-gate.jpg", "image/jpeg"],
  "/images/attention-thought.jpg": ["public/images/attention-thought.jpg", "image/jpeg"],
  "/images/attention-gathered.jpg": ["public/images/attention-gathered.jpg", "image/jpeg"],
  "/images/attention-captured.jpg": ["public/images/attention-captured.jpg", "image/jpeg"],
  "/images/attention-letters.jpg": ["public/images/attention-letters.jpg", "image/jpeg"],
  "/images/attention-palace.jpg": ["public/images/attention-palace.jpg", "image/jpeg"],
  "/images/attention-voice.jpg": ["public/images/attention-voice.jpg", "image/jpeg"],
  "/images/attention-healing.jpg": ["public/images/attention-healing.jpg", "image/jpeg"],
  "/images/soul-nautilus.jpg": ["public/images/soul-nautilus.jpg", "image/jpeg"],
  "/images/soul-prodigal-son.jpg": ["public/images/soul-prodigal-son.jpg", "image/jpeg"],
  "/images/soul-blue-marble.jpg": ["public/images/soul-blue-marble.jpg", "image/jpeg"],
  "/images/soul-wheel-of-life.jpg": ["public/images/soul-wheel-of-life.jpg", "image/jpeg"],
  "/images/sd-dresden-codex.jpg": ["public/images/sd-dresden-codex.jpg", "image/jpeg"],
  "/images/sd-chichen-itza.jpg": ["public/images/sd-chichen-itza.jpg", "image/jpeg"],
  "/images/sd-sign-01-imix.jpg": ["public/images/sd-sign-01-imix.jpg", "image/jpeg"],
  "/images/sd-sign-02-ik.jpg": ["public/images/sd-sign-02-ik.jpg", "image/jpeg"],
  "/images/sd-sign-03-akbal.jpg": ["public/images/sd-sign-03-akbal.jpg", "image/jpeg"],
  "/images/sd-sign-04-kan.jpg": ["public/images/sd-sign-04-kan.jpg", "image/jpeg"],
  "/images/sd-sign-05-chikchan.jpg": ["public/images/sd-sign-05-chikchan.jpg", "image/jpeg"],
  "/images/sd-sign-06-kimi.jpg": ["public/images/sd-sign-06-kimi.jpg", "image/jpeg"],
  "/images/sd-sign-07-manik.jpg": ["public/images/sd-sign-07-manik.jpg", "image/jpeg"],
  "/images/sd-sign-08-lamat.jpg": ["public/images/sd-sign-08-lamat.jpg", "image/jpeg"],
  "/images/sd-sign-09-muluk.jpg": ["public/images/sd-sign-09-muluk.jpg", "image/jpeg"],
  "/images/sd-sign-10-ok.jpg": ["public/images/sd-sign-10-ok.jpg", "image/jpeg"],
  "/images/sd-sign-11-chuwen.jpg": ["public/images/sd-sign-11-chuwen.jpg", "image/jpeg"],
  "/images/sd-sign-12-eb.jpg": ["public/images/sd-sign-12-eb.jpg", "image/jpeg"],
  "/images/sd-sign-13-ben.jpg": ["public/images/sd-sign-13-ben.jpg", "image/jpeg"],
  "/images/sd-sign-14-ix.jpg": ["public/images/sd-sign-14-ix.jpg", "image/jpeg"],
  "/images/sd-sign-15-men.jpg": ["public/images/sd-sign-15-men.jpg", "image/jpeg"],
  "/images/sd-sign-16-kib.jpg": ["public/images/sd-sign-16-kib.jpg", "image/jpeg"],
  "/images/sd-sign-17-kaban.jpg": ["public/images/sd-sign-17-kaban.jpg", "image/jpeg"],
  "/images/sd-sign-18-etznab.jpg": ["public/images/sd-sign-18-etznab.jpg", "image/jpeg"],
  "/images/sd-sign-19-kawak.jpg": ["public/images/sd-sign-19-kawak.jpg", "image/jpeg"],
  "/images/sd-sign-20-ajaw.jpg": ["public/images/sd-sign-20-ajaw.jpg", "image/jpeg"],
  "/images/sd-glyph-01-imix.jpg": ["public/images/sd-glyph-01-imix.jpg", "image/jpeg"],
  "/images/sd-glyph-02-ik.jpg": ["public/images/sd-glyph-02-ik.jpg", "image/jpeg"],
  "/images/sd-glyph-03-akbal.jpg": ["public/images/sd-glyph-03-akbal.jpg", "image/jpeg"],
  "/images/sd-glyph-04-kan.jpg": ["public/images/sd-glyph-04-kan.jpg", "image/jpeg"],
  "/images/sd-glyph-05-chikchan.jpg": ["public/images/sd-glyph-05-chikchan.jpg", "image/jpeg"],
  "/images/sd-glyph-06-kimi.jpg": ["public/images/sd-glyph-06-kimi.jpg", "image/jpeg"],
  "/images/sd-glyph-07-manik.jpg": ["public/images/sd-glyph-07-manik.jpg", "image/jpeg"],
  "/images/sd-glyph-08-lamat.jpg": ["public/images/sd-glyph-08-lamat.jpg", "image/jpeg"],
  "/images/sd-glyph-09-muluk.jpg": ["public/images/sd-glyph-09-muluk.jpg", "image/jpeg"],
  "/images/sd-glyph-10-ok.jpg": ["public/images/sd-glyph-10-ok.jpg", "image/jpeg"],
  "/images/sd-glyph-11-chuwen.jpg": ["public/images/sd-glyph-11-chuwen.jpg", "image/jpeg"],
  "/images/sd-glyph-12-eb.jpg": ["public/images/sd-glyph-12-eb.jpg", "image/jpeg"],
  "/images/sd-glyph-13-ben.jpg": ["public/images/sd-glyph-13-ben.jpg", "image/jpeg"],
  "/images/sd-glyph-14-ix.jpg": ["public/images/sd-glyph-14-ix.jpg", "image/jpeg"],
  "/images/sd-glyph-15-men.jpg": ["public/images/sd-glyph-15-men.jpg", "image/jpeg"],
  "/images/sd-glyph-16-kib.jpg": ["public/images/sd-glyph-16-kib.jpg", "image/jpeg"],
  "/images/sd-glyph-17-kaban.jpg": ["public/images/sd-glyph-17-kaban.jpg", "image/jpeg"],
  "/images/sd-glyph-18-etznab.jpg": ["public/images/sd-glyph-18-etznab.jpg", "image/jpeg"],
  "/images/sd-glyph-19-kawak.jpg": ["public/images/sd-glyph-19-kawak.jpg", "image/jpeg"],
  "/images/sd-glyph-20-ajaw.jpg": ["public/images/sd-glyph-20-ajaw.jpg", "image/jpeg"],
  "/images/i-am-chart.jpg": ["public/images/i-am-chart.jpg", "image/jpeg"],
  "/images/rose-heart.jpg": ["public/images/rose-heart.jpg", "image/jpeg"],
  "/images/rose-cross.jpg": ["public/images/rose-cross.jpg", "image/jpeg"],
  "/images/world-soul-cross.jpg": ["public/images/world-soul-cross.jpg", "image/jpeg"],
  "/images/heart-light.jpg": ["public/images/heart-light.jpg", "image/jpeg"],
  "/images/sunrise-praise.jpg": ["public/images/sunrise-praise.jpg", "image/jpeg"],
  "/images/ego-teacher.jpg": ["public/images/ego-teacher.jpg", "image/jpeg"],
  "/images/bucket-and-well.jpg": ["public/images/bucket-and-well.jpg", "image/jpeg"],
  "/images/evil-live-plaque.jpg": ["public/images/evil-live-plaque.jpg", "image/jpeg"],
  "/images/gods-love-plaque.jpg": ["public/images/gods-love-plaque.jpg", "image/jpeg"],
  "/images/veils-plaque.jpg": ["public/images/veils-plaque.jpg", "image/jpeg"],
  "/images/eternal-plaque.jpg": ["public/images/eternal-plaque.jpg", "image/jpeg"],
  "/images/silver-cord.jpg": ["public/images/silver-cord.jpg", "image/jpeg"],
  "/images/veil-tunnel.jpg": ["public/images/veil-tunnel.jpg", "image/jpeg"],
  "/images/veil-eye.jpg": ["public/images/veil-eye.jpg", "image/jpeg"],
  "/images/veil-language.jpg": ["public/images/veil-language.jpg", "image/jpeg"],
  "/images/veil-channeling.jpg": ["public/images/veil-channeling.jpg", "image/jpeg"],
  "/images/jung-mandala.jpg": ["public/images/jung-mandala.jpg", "image/jpeg"],
  "/images/path-wheel.jpg": ["public/images/path-wheel.jpg", "image/jpeg"],
  "/images/sound-ripples.jpg": ["public/images/sound-ripples.jpg", "image/jpeg"],
  "/images/sacred-books.jpg": ["public/images/sacred-books.jpg", "image/jpeg"],
  "/images/holy-land-map.jpg": ["public/images/holy-land-map.jpg", "image/jpeg"],
  "/images/tree-of-life-gold.jpg": ["public/images/tree-of-life-gold.jpg", "image/jpeg"],
  "/images/scroll-of-light.jpg": ["public/images/scroll-of-light.jpg", "image/jpeg"],
  "/images/abraham-tent.jpg": ["public/images/abraham-tent.jpg", "image/jpeg"],
  "/images/sacred-fire.jpg": ["public/images/sacred-fire.jpg", "image/jpeg"],
  "/images/burning-bush.jpg": ["public/images/burning-bush.jpg", "image/jpeg"],
  "/images/xp-river-fire.jpg": ["public/images/xp-river-fire.jpg", "image/jpeg"],
  "/images/xp-stonehenge.jpg": ["public/images/xp-stonehenge.jpg", "image/jpeg"],
  "/images/xp-delphi.jpg": ["public/images/xp-delphi.jpg", "image/jpeg"],
  "/images/xp-machu-picchu.jpg": ["public/images/xp-machu-picchu.jpg", "image/jpeg"],
  "/images/xp-angkor.jpg": ["public/images/xp-angkor.jpg", "image/jpeg"],
  "/images/xp-alchemy.jpg": ["public/images/xp-alchemy.jpg", "image/jpeg"],
  "/images/xp-lyre-stars.jpg": ["public/images/xp-lyre-stars.jpg", "image/jpeg"],
  "/images/xp-astrolabe.jpg": ["public/images/xp-astrolabe.jpg", "image/jpeg"],
  "/images/xp-desert-arch.jpg": ["public/images/xp-desert-arch.jpg", "image/jpeg"],
  "/images/xp-persian-library.jpg": ["public/images/xp-persian-library.jpg", "image/jpeg"],
  "/images/xp-cordoba.jpg": ["public/images/xp-cordoba.jpg", "image/jpeg"],
  "/images/xp-cairo-study.jpg": ["public/images/xp-cairo-study.jpg", "image/jpeg"],
  "/images/xp-forest-pond.jpg": ["public/images/xp-forest-pond.jpg", "image/jpeg"],
  "/images/xp-holy-lights.jpg": ["public/images/xp-holy-lights.jpg", "image/jpeg"],
  "/images/xp-prayer-beads.jpg": ["public/images/xp-prayer-beads.jpg", "image/jpeg"],
  "/images/xp-pilgrim-road.jpg": ["public/images/xp-pilgrim-road.jpg", "image/jpeg"],
  "/images/xp-whirling.jpg": ["public/images/xp-whirling.jpg", "image/jpeg"],
  "/images/xp-giza.jpg": ["public/images/xp-giza.jpg", "image/jpeg"],
  "/images/xp-baalbek.jpg": ["public/images/xp-baalbek.jpg", "image/jpeg"],
  "/images/xp-rock-temple.jpg": ["public/images/xp-rock-temple.jpg", "image/jpeg"],
  "/images/xp-ashram-door.jpg": ["public/images/xp-ashram-door.jpg", "image/jpeg"],
  "/images/xp-lotus-sea.jpg": ["public/images/xp-lotus-sea.jpg", "image/jpeg"],
  "/images/xp-gnostic-jar.jpg": ["public/images/xp-gnostic-jar.jpg", "image/jpeg"],
  "/images/xp-qumran-cave.jpg": ["public/images/xp-qumran-cave.jpg", "image/jpeg"],
  "/images/xp-weighing-heart.jpg": ["public/images/xp-weighing-heart.jpg", "image/jpeg"],
  "/images/xp-42-doors.jpg": ["public/images/xp-42-doors.jpg", "image/jpeg"],
  "/images/xp-sacred-path.jpg": ["public/images/xp-sacred-path.jpg", "image/jpeg"],
  "/images/xp-petra.jpg": ["public/images/xp-petra.jpg", "image/jpeg"],
  "/images/xp-gibran-cedars.jpg": ["public/images/xp-gibran-cedars.jpg", "image/jpeg"],
  "/images/xp-desert-cell.jpg": ["public/images/xp-desert-cell.jpg", "image/jpeg"],
  "/images/xp-forest-whistle.jpg": ["public/images/xp-forest-whistle.jpg", "image/jpeg"],
  "/images/xp-river-temple.jpg": ["public/images/xp-river-temple.jpg", "image/jpeg"],
  "/images/noah-ark.jpg": ["public/images/noah-ark.jpg", "image/jpeg"],
  "/images/isaac-well.jpg": ["public/images/isaac-well.jpg", "image/jpeg"],
  "/images/jacob-ladder.jpg": ["public/images/jacob-ladder.jpg", "image/jpeg"],
  "/images/joseph-coat.jpg": ["public/images/joseph-coat.jpg", "image/jpeg"],
  "/images/solomon-temple.jpg": ["public/images/solomon-temple.jpg", "image/jpeg"],
  "/images/elijah-chariot.jpg": ["public/images/elijah-chariot.jpg", "image/jpeg"],
  "/images/mary-lily.jpg": ["public/images/mary-lily.jpg", "image/jpeg"],
  "/images/john-jordan.jpg": ["public/images/john-jordan.jpg", "image/jpeg"],
  "/images/temple-jerusalem.jpg": ["public/images/temple-jerusalem.jpg", "image/jpeg"],
  "/images/carried-word.jpg": ["public/images/carried-word.jpg", "image/jpeg"],
  "/images/seven-heavens.jpg": ["public/images/seven-heavens.jpg", "image/jpeg"],
  "/images/star-federation.jpg": ["public/images/star-federation.jpg", "image/jpeg"],
  "/images/star-hathors.jpg": ["public/images/star-hathors.jpg", "image/jpeg"],
  "/images/star-hathors-2.jpg": ["public/images/star-hathors-2.jpg", "image/jpeg"],
  "/images/star-essassani.jpg": ["public/images/star-essassani.jpg", "image/jpeg"],
  "/images/star-shadow-light.jpg": ["public/images/star-shadow-light.jpg", "image/jpeg"],
  "/images/numerology-nine.jpg": ["public/images/numerology-nine.jpg", "image/jpeg"],
  "/images/prophets-lights.jpg": ["public/images/prophets-lights.jpg", "image/jpeg"],
  "/images/chakras-meditator.jpg": ["public/images/chakras-meditator.jpg", "image/jpeg"],
  "/images/chakra-1-root.jpg": ["public/images/chakra-1-root.jpg", "image/jpeg"],
  "/images/chakra-2-sacral.jpg": ["public/images/chakra-2-sacral.jpg", "image/jpeg"],
  "/images/chakra-3-solar-plexus.jpg": ["public/images/chakra-3-solar-plexus.jpg", "image/jpeg"],
  "/images/chakra-4-heart.jpg": ["public/images/chakra-4-heart.jpg", "image/jpeg"],
  "/images/chakra-5-throat.jpg": ["public/images/chakra-5-throat.jpg", "image/jpeg"],
  "/images/chakra-6-third-eye.jpg": ["public/images/chakra-6-third-eye.jpg", "image/jpeg"],
  "/images/chakra-7-crown.jpg": ["public/images/chakra-7-crown.jpg", "image/jpeg"],
  "/images/bodhi-tree.jpg": ["public/images/bodhi-tree.jpg", "image/jpeg"],
  "/images/new-heart.jpg": ["public/images/new-heart.jpg", "image/jpeg"],
  "/images/dove-lamb.jpg": ["public/images/dove-lamb.jpg", "image/jpeg"],
  "/images/lamp-niche.jpg": ["public/images/lamp-niche.jpg", "image/jpeg"],
  "/images/enoch-heavens.jpg": ["public/images/enoch-heavens.jpg", "image/jpeg"],
  "/images/lotus-sunrise.jpg": ["public/images/lotus-sunrise.jpg", "image/jpeg"],
  "/images/flute-bow-lotus.jpg": ["public/images/flute-bow-lotus.jpg", "image/jpeg"],
  "/images/sign-compass.png": ["public/images/sign-compass.png", "image/png"],
  "/images/sign-lotus.png": ["public/images/sign-lotus.png", "image/png"],
  "/images/sign-breath.png": ["public/images/sign-breath.png", "image/png"],
  "/images/sign-laurel.png": ["public/images/sign-laurel.png", "image/png"],
  "/images/sign-flower.png": ["public/images/sign-flower.png", "image/png"],
  "/images/sign-temple.png": ["public/images/sign-temple.png", "image/png"],
  "/images/sign-book.png": ["public/images/sign-book.png", "image/png"],
  "/images/sign-flame.png": ["public/images/sign-flame.png", "image/png"],
  "/images/om-coin.png": ["public/images/om-coin.png", "image/png"],
  "/images/library-column.png": ["public/images/library-column.png", "image/png"],
  "/images/wisdom-doorway.jpg": ["public/images/wisdom-doorway.jpg", "image/jpeg"],
  "/images/wisdom-doorway-phone.jpg": ["public/images/wisdom-doorway-phone.jpg", "image/jpeg"],
  "/images/wisdom-of-the-ages.jpg": ["public/images/wisdom-of-the-ages.jpg", "image/jpeg"],
  "/images/hero-scroll.jpg": ["public/images/hero-scroll.jpg", "image/jpeg"],
  "/images/hero-portrait.jpg": ["public/images/hero-portrait.jpg", "image/jpeg"],
  "/images/song-default.svg": ["public/images/song-default.svg", "image/svg+xml"],
  "/images/song-default.png": ["public/images/song-default.png", "image/png"],
  "/songs.js": ["public/songs.js", "text/javascript; charset=utf-8"],
  "/listen.js": ["public/listen.js", "text/javascript; charset=utf-8"],
  "/songs.css": ["public/songs.css", "text/css; charset=utf-8"],
  "/owner-songs.js": ["public/owner-songs.js", "text/javascript; charset=utf-8"],
  "/images/library-desk.jpg": ["public/images/library-desk.jpg", "image/jpeg"],
  "/images/home-sound-scroll.jpg": ["public/images/home-sound-scroll.jpg", "image/jpeg"],
  "/images/home-om-book.jpg": ["public/images/home-om-book.jpg", "image/jpeg"],
  "/images/home-temple-stars.jpg": ["public/images/home-temple-stars.jpg", "image/jpeg"],
  "/images/about-scroll-top.png": ["public/images/about-scroll-top.png", "image/png"],
  "/images/about-scroll-mid.png": ["public/images/about-scroll-mid.png", "image/png"],
  "/images/about-scroll-bot.png": ["public/images/about-scroll-bot.png", "image/png"],
  "/images/violet-flame.jpg": ["public/images/violet-flame.jpg", "image/jpeg"],
  "/images/wakan-tanka.jpg": ["public/images/wakan-tanka.jpg", "image/jpeg"],
  "/images/sun-cross.jpg": ["public/images/sun-cross.jpg", "image/jpeg"],
  "/images/cross-of-light.jpg": ["public/images/cross-of-light.jpg", "image/jpeg"],
  "/images/ankh.jpg": ["public/images/ankh.jpg", "image/jpeg"],
  "/images/tau-cross.jpg": ["public/images/tau-cross.jpg", "image/jpeg"],
  "/images/celtic-cross.jpg": ["public/images/celtic-cross.jpg", "image/jpeg"],
  "/images/sacred-hearts.jpg": ["public/images/sacred-hearts.jpg", "image/jpeg"],
  "/images/galactic-federation.jpg": ["public/images/galactic-federation.jpg", "image/jpeg"],
  "/images/council-for-earth.jpg": ["public/images/council-for-earth.jpg", "image/jpeg"],
  "/images/prayer.jpg": ["public/images/prayer.jpg", "image/jpeg"],
  "/images/prayer-masters.jpg": ["public/images/prayer-masters.jpg", "image/jpeg"],
  "/images/prayer-forest.jpg": ["public/images/prayer-forest.jpg", "image/jpeg"],
  "/images/prayer-desert.jpg": ["public/images/prayer-desert.jpg", "image/jpeg"],
  "/images/prayer-mountain.jpg": ["public/images/prayer-mountain.jpg", "image/jpeg"],
  "/images/prayer-golden.jpg": ["public/images/prayer-golden.jpg", "image/jpeg"],
  "/images/saint-germain-engraving.jpg": ["public/images/saint-germain-engraving.jpg", "image/jpeg"],
  "/images/yogananda.jpg": ["public/images/yogananda.jpg", "image/jpeg"],
  "/images/babaji.jpg": ["public/images/babaji.jpg", "image/jpeg"],
  "/images/shakespeare.jpg": ["public/images/shakespeare.jpg", "image/jpeg"],
  "/images/homer.jpg": ["public/images/homer.jpg", "image/jpeg"],
  "/images/buddha-plaque.jpg": ["public/images/buddha-plaque.jpg", "image/jpeg"],
  "/images/samadhi-plaque-love.jpg": ["public/images/samadhi-plaque-love.jpg", "image/jpeg"],
  "/images/love-tableau.jpg": ["public/images/love-tableau.jpg", "image/jpeg"],
  "/images/plant-medicine/overview.jpg": ["public/images/plant-medicine/overview.jpg", "image/jpeg"],
  "/images/plant-medicine/ayahuasca.jpg": ["public/images/plant-medicine/ayahuasca.jpg", "image/jpeg"],
  "/images/plant-medicine/psilocybin.jpg": ["public/images/plant-medicine/psilocybin.jpg", "image/jpeg"],
  "/images/plant-medicine/dmt.jpg": ["public/images/plant-medicine/dmt.jpg", "image/jpeg"],
  "/images/plant-medicine/mescaline.jpg": ["public/images/plant-medicine/mescaline.jpg", "image/jpeg"],
  "/images/plant-medicine/lsd.jpg": ["public/images/plant-medicine/lsd.jpg", "image/jpeg"],
  "/images/plant-medicine/brain.jpg": ["public/images/plant-medicine/brain.jpg", "image/jpeg"],
  "/images/plant-medicine/integration.jpg": ["public/images/plant-medicine/integration.jpg", "image/jpeg"],
  "/images/plant-medicine/safety.jpg": ["public/images/plant-medicine/safety.jpg", "image/jpeg"],
  "/images/plant-medicine/samadhi-vision.jpg": ["public/images/plant-medicine/samadhi-vision.jpg", "image/jpeg"],
  "/images/hermes.jpg": ["public/images/hermes.jpg", "image/jpeg"],
  "/images/zoroaster.jpg": ["public/images/zoroaster.jpg", "image/jpeg"],
  "/images/orpheus.jpg": ["public/images/orpheus.jpg", "image/jpeg"],
  "/images/epictetus.jpg": ["public/images/epictetus.jpg", "image/jpeg"],
  "/images/shankara.jpg": ["public/images/shankara.jpg", "image/jpeg"],
  "/images/patanjali.jpg": ["public/images/patanjali.jpg", "image/jpeg"],
  "/images/hafiz.jpg": ["public/images/hafiz.jpg", "image/jpeg"],
  "/images/krishna.jpg": ["public/images/krishna.jpg", "image/jpeg"],
  "/images/shiva.jpg": ["public/images/shiva.jpg", "image/jpeg"],
  "/images/jesus-animals.jpg": ["public/images/jesus-animals.jpg", "image/jpeg"],
  "/images/prayer-left.jpg": ["public/images/prayer-left.jpg", "image/jpeg"],
  "/images/prayer-right.jpg": ["public/images/prayer-right.jpg", "image/jpeg"],
  "/images/hero-prayer.jpg": ["public/images/hero-prayer.jpg", "image/jpeg"],
  "/images/hero-galaxy.jpg": ["public/images/hero-galaxy.jpg", "image/jpeg"],
  "/images/teachings-sacred-geometry.jpg": ["public/images/teachings-sacred-geometry.jpg", "image/jpeg"],
  "/images/home-cosmic-portrait.jpg": ["public/images/home-cosmic-portrait.jpg", "image/jpeg"],
};

// Samadhi (Dec 10, 2026): the 78 original 1909 tarot card pictures (public domain).
for (const suit of ["wands", "cups", "swords", "pentacles"]) for (let r = 1; r <= 14; r++) { const id = `${suit}-${String(r).padStart(2, "0")}`; files[`/images/rws-1909/${id}.jpg`] = [`public/images/rws-1909/${id}.jpg`, "image/jpeg"]; }
for (let n = 0; n <= 21; n++) { const id = `major-${String(n).padStart(2, "0")}`; files[`/images/rws-1909/${id}.jpg`] = [`public/images/rws-1909/${id}.jpg`, "image/jpeg"]; }

const security = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; frame-src 'self' https://www.youtube-nocookie.com; connect-src 'self' https://storage.googleapis.com; frame-ancestors 'self'; base-uri 'none'; form-action 'self'",
};

function samePassword(given, expected) {
  const a = Buffer.from(String(given)), b = Buffer.from(String(expected));
  return a.length === b.length && timingSafeEqual(a, b);
}

// Wrong preview passwords: after 20 wrong tries from one place within 15 minutes, that place must wait.
const PREVIEW_TRIES = 20, PREVIEW_WINDOW = 15 * 60 * 1000;
const previewFails = new Map();
const clientOf = (req) => String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim().slice(0, 64);
function tooManyPreviewTries(req) {
  const now = Date.now();
  if (previewFails.size > 5000) for (const [k, v] of previewFails) if (now - v.first > PREVIEW_WINDOW) previewFails.delete(k);
  const t = previewFails.get(clientOf(req));
  return Boolean(t && now - t.first < PREVIEW_WINDOW && t.count >= PREVIEW_TRIES);
}
function previewFailed(req) {
  const id = clientOf(req), now = Date.now(), t = previewFails.get(id);
  previewFails.set(id, t && now - t.first < PREVIEW_WINDOW ? { first: t.first, count: t.count + 1 } : { first: now, count: 1 });
}

function allowed(req) {
  if (isPublic) return "open";
  const password = process.env.PREVIEW_PASSWORD;
  if (!password) return "no-password";
  const header = req.headers.authorization || "";
  if (!header.startsWith("Basic ")) return "ask";
  if (tooManyPreviewTries(req)) return "wait";
  const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
  const given = decoded.slice(decoded.indexOf(":") + 1);
  if (samePassword(given, password)) { previewFails.delete(clientOf(req)); return "open"; }
  previewFailed(req);
  return "ask";
}

// Text (pages, styles, scripts, sitemap) is sent compressed when the browser accepts it: about 5 times smaller.
const compressible = /^(text\/|application\/(json|xml|javascript)|image\/svg)/;
const packed = new Map(); // compressed copies of the site's own files, made once
function compress(buf, enc) {
  return enc === "br"
    ? zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } })
    : zlib.gzipSync(buf, { level: 6 });
}
function send(res, status, body, type = "text/html; charset=utf-8", extra = {}, cacheKey = null) {
  const headers = { ...security, "Content-Type": type, ...(isPublic ? {} : { "X-Robots-Tag": "noindex, nofollow" }), ...extra };
  let out = body;
  if (out != null && compressible.test(type)) {
    const buf = Buffer.isBuffer(out) ? out : Buffer.from(String(out));
    const accept = String(res.acceptEncoding || "");
    const enc = /\bbr\b/.test(accept) ? "br" : /\bgzip\b/.test(accept) ? "gzip" : null;
    headers.Vary = [headers.Vary, "Accept-Encoding"].filter(Boolean).join(", ");
    if (enc && buf.length > 1024) {
      const key = cacheKey && `${cacheKey}|${enc}`;
      out = key && packed.has(key) ? packed.get(key) : compress(buf, enc);
      if (key) packed.set(key, out);
      headers["Content-Encoding"] = enc;
    } else out = buf;
  }
  res.writeHead(status, headers);
  res.end(out);
}

export async function handle(req, res) {
  if (process.env.DATABASE_URL && !process.env.STORE_DIR) scheduleAudioUploadCleanup();
  nudgeAutoMeaning(); // automatic library and search-by-meaning updates, however the site was started
  catchUpSoon(getAiStore); // research that was due while the site slept (the daily Replit job is the main runner)
  res.acceptEncoding = req.headers["accept-encoding"];
  const url = new URL(req.url, "http://localhost");
  const pathname = url.pathname.replace(/\/+$/, "") || "/";

  if (pathname === "/healthz") return send(res, 200, "ok", "text/plain; charset=utf-8");
  // The site's own address, for canonical and share links: SITE_URL if set, otherwise the address the visitor used.
  const proto = String(req.headers["x-forwarded-proto"] || "https").split(",")[0].trim() === "http" ? "http" : "https";
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
  const origin = (process.env.SITE_URL || (/^[A-Za-z0-9.-]+(:\d+)?$/.test(host) ? `${proto}://${host}` : "")).replace(/\/+$/, "");
  setRequest(origin, pathname === "/" ? "/" : pathname);
  if (pathname === "/robots.txt" && (req.method === "GET" || req.method === "HEAD")) return send(res, 200, robotsTxt(isPublic), "text/plain; charset=utf-8", { "Cache-Control": "public, max-age=3600" });
  const isOwner = pathname === "/owner" || pathname.startsWith("/owner/");
  const isShare = pathname === "/community/share" || pathname === "/music/share" || pathname.startsWith("/music/share/uploads/") || pathname.startsWith("/music/api/") || pathname === "/guide/ask" || pathname === "/tarot/read" || pathname === "/tarot/feedback" || pathname === "/tarot/ask" || pathname.startsWith("/birth-chart/") || pathname === "/sacred-day/calc" || pathname === "/sacred-day/read" || pathname === "/sacred-day/ask" || pathname === "/zodiac-frequency/read";
  const okMethod = req.method === "GET" || req.method === "HEAD" || (req.method === "POST" && (isOwner || isShare));
  if (!okMethod) return send(res, 405, "Method not allowed", "text/plain; charset=utf-8", { Allow: isOwner || isShare ? "GET, HEAD, POST" : "GET, HEAD" });

  const gate = allowed(req);
  if (gate === "no-password") return send(res, 503, pages.locked(), undefined, { "Cache-Control": "no-store" });
  if (gate === "wait") return send(res, 429, "Too many wrong passwords. Please wait 15 minutes and try again.", "text/plain; charset=utf-8", { "Retry-After": "900", "Cache-Control": "no-store" });
  if (gate === "ask") return send(res, 401, pages.askPassword(), undefined, { "WWW-Authenticate": 'Basic realm="SAMADHI LOVE private preview", charset="UTF-8"', "Cache-Control": "no-store" });
  if (pathname.startsWith("/music/api/")) return handleSongStats(req, res, pathname, send, await getAiStore());
  // Samadhi (Dec 17, 2026): 365 Seeds of Light. A seed is never shown to visitors before its own day.
  const sd = /^\/well-of-wisdom\/seeds(?:\/(find|\d{4}-\d{2}-\d{2}))?$/.exec(pathname);
  if (sd) {
    const owner = signedIn(req);
    await loadSeedChanges({ force: owner }).catch(() => null);
    const noStore = { "Cache-Control": "private, no-store", "Vary": "Cookie" };
    let selected = null, notice = "";
    if (sd[1] === "find") {
      const d = String(url.searchParams.get("date") || "");
      const hit = seedOn(d, { owner });
      if (hit) return send(res, 303, "", "text/plain; charset=utf-8", { Location: "/well-of-wisdom/seeds/" + d, ...noStore });
      notice = /^\d{4}-\d{2}-\d{2}$/.test(d) ? `There is no seed to show for ${d} yet. Seeds appear on their own day; try another date.` : "Please choose a date.";
    } else if (sd[1]) {
      selected = seedOn(sd[1], { owner });
      if (!selected) return send(res, 404, pages.notFound(), undefined, noStore);
    }
    setRequest(origin, pathname);
    return send(res, 200, seedsPage({ selected, owner, notice }), undefined, owner || notice ? noStore : { "Cache-Control": "public, max-age=60", "Vary": "Cookie" });
  }
  if (pathname.startsWith("/images/seeds/")) {
    const name = pathname.slice("/images/seeds/".length), file = builtInImageFile(name);
    if (!file) return send(res, 404, pages.notFound());
    // A seed's picture is only sent once its day has come (Samadhi always sees them).
    const seedKey = name.replace(/(\.sm)?\.webp$/, "");
    const owner = signedIn(req);
    if (!owner) { await loadSeedChanges().catch(() => null); if (!shownSeeds().some((x) => x.key === seedKey && !x.art)) return send(res, 404, pages.notFound(), undefined, { "Cache-Control": "no-store" }); }
    try {
      const body = await readFile(path.join(root, file));
      return send(res, 200, body, "image/webp", { "Cache-Control": "public, max-age=604800" });
    } catch { return send(res, 404, pages.notFound()); }
  }
  if (pathname.startsWith("/seed-media/")) {
    const file = await readSeedFile(pathname.slice("/seed-media/".length)).catch(() => null);
    if (!file) return send(res, 404, pages.notFound());
    return send(res, 200, file.bytes, file.type, { "Cache-Control": "public, max-age=31536000, immutable" });
  }
  // Samadhi (Dec 18, 2026): his SAMADHI CREATIONS app reads his songs (read only, his signed-in app only).
  if (pathname === "/api/creations/songs") return handleCreationsFeed(req, res, { origin, send });
  // Samadhi (Dec 15, 2026): the Well of Wisdom, its one shared feed, and its uploaded files.
  if (pathname === "/well-of-wisdom" || /^\/well-of-wisdom\/wow-\d{4,6}$/.test(pathname) || pathname === "/api/wisdom.json") {
    let feed;
    await loadSeedChanges().catch(() => null);
    try { feed = await wisdomFeed(); } catch (err) { console.error("Well of Wisdom:", err.message); feed = { wisdom: [], daily: null, today: "" }; }
    if (pathname === "/api/wisdom.json") return send(res, 200, JSON.stringify(feed), "application/json; charset=utf-8", { "Cache-Control": isPublic ? "public, max-age=120" : "no-store" });
    setRequest(origin, pathname);
    const page = pages.route(pathname, url.searchParams, { wisdom: feed });
    if (!page) return send(res, 404, pages.notFound());
    return send(res, 200, page, undefined, { "Cache-Control": isPublic ? "public, max-age=60" : "no-store" });
  }
  if (pathname.startsWith("/wisdom-media/")) {
    const file = await readWisdomFile(pathname.slice("/wisdom-media/".length)).catch(() => null);
    if (!file) return send(res, 404, pages.notFound());
    const total = file.bytes.length;
    const range = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ""));
    const base = { "Cache-Control": "public, max-age=31536000, immutable", "Accept-Ranges": "bytes" };
    if (range && (range[1] || range[2])) {
      const start = range[1] ? Number(range[1]) : Math.max(0, total - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(Number(range[2]), total - 1) : total - 1;
      if (start >= total || start > end) return send(res, 416, "", "text/plain; charset=utf-8", { "Content-Range": `bytes */${total}` });
      return send(res, 206, file.bytes.subarray(start, end + 1), file.type, { ...base, "Content-Range": `bytes ${start}-${end}/${total}` });
    }
    return send(res, 200, file.bytes, file.type, base);
  }
  // Samadhi (Dec 17, 2026): THE ZODIAC FREQUENCY album (English and Arabic) and its pictures.
  if (pathname.startsWith("/zodiac-media/")) {
    const file = await readZodiacFile(pathname.slice("/zodiac-media/".length)).catch(() => null);
    if (!file) return send(res, 404, pages.notFound());
    return send(res, 200, file.bytes, file.type, { "Cache-Control": "public, max-age=31536000, immutable" });
  }
  if (pathname === "/zodiac-frequency/read") {
    if (req.method !== "POST") return send(res, 405, "Method not allowed", "text/plain; charset=utf-8", { Allow: "POST" });
    return handleZodiacRead(req, res, send);
  }
  const zf = /^(\/ar)?\/zodiac-frequency(?:\/([a-z-]+))?$/.exec(pathname);
  if (zf) {
    const owner = signedIn(req);
    const data = await loadZodiac({ force: owner }).catch(() => null);
    const noStore = { "Cache-Control": "private, no-store", "Vary": "Cookie" };
    if (!data || (!data.collection.published && !owner)) return send(res, 404, pages.notFound(), undefined, noStore);
    if (zf[2] === "sign") {
      const key = signFor(url.searchParams.get("month"), url.searchParams.get("day"));
      return send(res, 303, "", "text/plain; charset=utf-8", { Location: `${zf[1] || ""}/zodiac-frequency${key ? "/" + key : "#zf-know"}`, ...noStore });
    }
    const songs = (await refreshSongs().catch(() => ({ songs: [] }))).songs;
    setRequest(origin, pathname);
    const daily = data.collection.dailyOff ? null : await todaysMessages().catch(() => null);
    const page = pages.route(pathname, url.searchParams, { zodiac: { data, songs, owner, daily } });
    if (!page) return send(res, 404, pages.notFound(), undefined, noStore);
    return send(res, 200, page, undefined, owner ? noStore : { "Cache-Control": "public, max-age=60", "Vary": "Cookie" });
  }
  if (pathname === "/music") {
    const store = await getAiStore();
    await loadZodiac().catch(() => null); // so unpublished Zodiac Frequency songs stay private
    const music = visibleSongs(await refreshSongs({ force: true }));
    const selected = url.searchParams.get("song") || "";
    if (selected && !music.songs.some(s => s.id === selected)) return send(res, 404, pages.notFound(), undefined, { "Cache-Control": "no-store" });
    const visitor = await visitorFor(req, store);
    music.songs = await songCounts(store, music.songs, visitor.hash);
    setRequest(origin, pathname);
    const page = pages.route(pathname, url.searchParams, { music, owner: signedIn(req) });
    return send(res, 200, page, undefined, { "Cache-Control": "private, no-store", "Vary": "Cookie", ...(visitor.cookie ? { "Set-Cookie": visitor.cookie } : {}) });
  }
  if (pathname === "/music/share" || pathname === "/music/share/thanks" || pathname.startsWith("/music/share/uploads/")) return handleSongSharing(req, res, pathname, send);
  if (pathname === "/guide/ask") {
    if (req.method !== "POST") return send(res, 405, "Method not allowed", "text/plain; charset=utf-8", { Allow: "POST" });
    return handleVisitorGuide(req, res, send, { open: guideOpen });
  }
  if (pathname === "/tarot/read" || pathname === "/tarot/feedback" || pathname === "/tarot/ask") {
    if (req.method !== "POST") return send(res, 405, "Method not allowed", "text/plain; charset=utf-8", { Allow: "POST" });
    return pathname === "/tarot/read" ? handleTarotRead(req, res, send) : pathname === "/tarot/ask" ? handleTarotAsk(req, res, send) : handleTarotFeedback(req, res, send);
  }
  // Samadhi (Dec 9, 2026): the Birth Chart room's calculations and readings.
  if (pathname === "/birth-chart/places") return handlePlaceSearch(req, res, send, url);
  if (["/birth-chart/chart", "/birth-chart/read", "/birth-chart/ask", "/birth-chart/feedback"].includes(pathname)) {
    if (req.method !== "POST") return send(res, 405, "Method not allowed", "text/plain; charset=utf-8", { Allow: "POST" });
    const h = { "/birth-chart/chart": handleChartCalc, "/birth-chart/read": handleChartRead, "/birth-chart/ask": handleChartAsk, "/birth-chart/feedback": handleChartFeedback }[pathname];
    return h(req, res, send);
  }
  // Samadhi (Dec 11, 2026): the Sacred Day room's calculations and combined teaching.
  if (pathname === "/sacred-day/calc" || pathname === "/sacred-day/read" || pathname === "/sacred-day/ask") {
    if (req.method !== "POST") return send(res, 405, "Method not allowed", "text/plain; charset=utf-8", { Allow: "POST" });
    return pathname === "/sacred-day/calc" ? handleSacredDayCalc(req, res, send) : pathname === "/sacred-day/ask" ? handleSacredDayAsk(req, res, send) : handleSacredDayRead(req, res, send);
  }
  if (pathname === "/guide" || pathname === "/search") await syncGuideSwitch();
  if (pathname === "/library") {
    const redirect = libraryTabRedirect(url.searchParams);
    if (redirect) return send(res, 302, "", "text/plain; charset=utf-8", { Location: redirect, "Cache-Control": "no-store" });
  }

  if (pathname === "/studio" || pathname.startsWith("/studio/")) {
    return send(res, 302, "", "text/plain; charset=utf-8", { Location: pages.studioUrl() });
  }
  if (pathname === "/sitemap.xml") { await refresh(); return send(res, 200, sitemapXml(), "application/xml; charset=utf-8", { "Cache-Control": isPublic ? "public, max-age=3600" : "no-store" }); }
  // Samadhi's star family pictures: any /images/star-families/<name>.jpg in that folder.
  const family = /^\/images\/star-families\/([a-z0-9-]+)\.jpg$/.exec(pathname);
  const known = files[pathname] || (family && [`public/images/star-families/${family[1]}.jpg`, "image/jpeg"]) || replacementFile(pathname) || smallCopyFile(pathname) || fontFile(pathname);
  if (known) {
    let [file, type] = known;
    // Performance (Dec 11): browsers that accept WebP get the lighter twin of a JPG/PNG picture, same address,
    // same picture (see scripts/make-webp.py). Others get the original.
    let twin = /^image\/(jpeg|png)$/.test(type) ? webpTwin(file) : null;
    // The twin is used only while the original is still the picture it was made from.
    if (twin) { try { if ((await staticFile(file)).sha !== webpTwins[file.slice("public/images/".length)].sha1) twin = null; } catch { twin = null; } }
    const varyAccept = Boolean(twin);
    if (twin && /\bimage\/webp\b/.test(String(req.headers.accept || ""))) { file = twin; type = "image/webp"; }
    try {
      const { body, etag } = await staticFile(file);
      // Audit M2: a versioned file (?v=…) never changes, so it is kept a year; pictures a day (they can be swapped
      // under the same name), checked again cheaply with the fingerprint.
      const cache = /[?&]v=/.test(req.url) || type === "font/woff2" ? "public, max-age=31536000, immutable" : type.startsWith("image/") ? "public, max-age=86400" : "public, max-age=3600";
      const extra = { "Cache-Control": cache, ETag: etag, ...(varyAccept ? { Vary: "Accept" } : {}) };
      if (String(req.headers["if-none-match"] || "").split(/,\s*/).includes(etag)) { res.writeHead(304, { ...security, ...extra }); return res.end(); }
      return send(res, 200, body, type, extra, `${pathname}|${etag}`);
    } catch { return send(res, 404, pages.notFound(), undefined); }
  }

  // Retired Plant Medicine pages (30 Nov 2026): their old addresses lead to the overview.
  if (pathname.startsWith("/teachings/") && retiredPlantPages.includes(pathname.slice(11))) return send(res, 301, "", "text/plain; charset=utf-8", { Location: "/teachings/plant-medicine-overview" });
  if (pathname === "/choose") return send(res, 302, "", "text/plain; charset=utf-8", { Location: "/owner/choose", "Cache-Control": "no-store" });
  if (isOwner) return handleOwner(req, res, pathname, url.searchParams, send);

  // A visitor's share for the Community page: it waits for Samadhi's approval on the owner page.
  if (isShare && req.method === "POST") {
    const noStore = { "Cache-Control": "no-store" };
    const source = req.headers.origin || req.headers.referer || "";
    let sameSite = false;
    try { sameSite = Boolean(source) && new URL(source).host === String(req.headers.host || ""); } catch { sameSite = false; }
    if (!sameSite) return send(res, 403, sharePage("Shares can only be sent from this site."), undefined, noStore);
    let form;
    try { form = parseForm(req.headers["content-type"], await readBody(req, MAX_SHARE_UPLOAD)); }
    catch { return send(res, 413, sharePage("That was too large to send. A recording can be up to 20 MB and a picture up to 8 MB."), undefined, noStore); }
    const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
    try { await addShare(form.fields, form.files, ip); }
    catch (err) {
      const values = Object.fromEntries(Object.entries(form.fields).map(([k, v]) => [k, one(v)]));
      const message = /App Storage/.test(err.message) ? "Sharing is resting right now. Please try again in a little while." : err.message;
      return send(res, 400, sharePage(message, values), undefined, noStore);
    }
    return send(res, 303, "", "text/plain; charset=utf-8", { Location: "/community/share?sent=1", ...noStore });
  }

  if (pathname.startsWith("/media/")) {
    if (/^\/media\/[a-f0-9]{12}\.mp3$/.test(pathname) && !process.env.STORE_DIR && (process.env.STORAGE_BUCKET || process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID)) {
      let song;
      try { song = await openStoredSong(pathname.slice(1), req.headers.range, req.method === "HEAD"); }
      catch { return send(res, 503, "The song is temporarily unavailable. Please try again.", "text/plain; charset=utf-8", { "Cache-Control": "no-store" }); }
      if (!song) return send(res, 404, pages.notFound());
      if (song.status === 416) return send(res, 416, "", "audio/mpeg", { "Content-Range": `bytes */${song.total}` });
      res.writeHead(song.status, { "Content-Type": "audio/mpeg", "Content-Length": song.end - song.start + 1,
        "Cache-Control": "public, max-age=31536000, immutable", "Accept-Ranges": "bytes",
        ...(song.status === 206 ? { "Content-Range": `bytes ${song.start}-${song.end}/${song.total}` } : {}) });
      if (!song.stream) return res.end();
      song.stream.on("error", () => res.destroy());
      res.once("close", () => song.stream.destroy());
      return song.stream.pipe(res);
    }
    const file = await readMedia(pathname.slice(1)).catch(() => null);
    if (!file) return send(res, 404, pages.notFound());
    const total = file.bytes.length;
    const range = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ""));
    const base = { "Cache-Control": "public, max-age=31536000, immutable", "Accept-Ranges": "bytes" };
    if (range && (range[1] || range[2])) {
      let start = range[1] ? Number(range[1]) : Math.max(0, total - Number(range[2]));
      let end = range[1] && range[2] ? Math.min(Number(range[2]), total - 1) : total - 1;
      if (start >= total || start > end) return send(res, 416, "", "text/plain; charset=utf-8", { "Content-Range": `bytes */${total}` });
      return send(res, 206, file.bytes.subarray(start, end + 1), file.type, { ...base, "Content-Range": `bytes ${start}-${end}/${total}` });
    }
    return send(res, 200, file.bytes, file.type, base);
  }

  if (pathname.startsWith("/candidates/")) {
    const full = safeCandidatePath(pathname);
    if (!full) return send(res, 404, pages.notFound());
    const ext = path.extname(full).toLowerCase();
    const type = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
    try {
      // Performance (Dec 11): a fingerprint, so a returning visitor's browser re-checks a picture cheaply
      // instead of downloading it again every day.
      const { body, etag } = await staticFile(full);
      const extra = { "Cache-Control": "public, max-age=86400", ETag: etag };
      if (String(req.headers["if-none-match"] || "").split(/,\s*/).includes(etag)) { res.writeHead(304, { ...security, ...extra }); return res.end(); }
      return send(res, 200, body, type, extra);
    }
    catch { return send(res, 404, pages.notFound()); }
  }

  await refresh();
  try { await refreshSongs(); } catch (err) { console.error("Songs are temporarily unavailable:", err.message); }
  try { await loadZodiac(); } catch (err) { console.error("The Zodiac Frequency is temporarily unavailable:", err.message); }
  if (pathname === "/community") await refreshCommunity();
  const page = pages.route(pathname, url.searchParams);
  if (!page) return send(res, 404, pages.notFound());
  return send(res, 200, page, undefined, { "Cache-Control": isPublic && !isShare ? "public, max-age=300" : "no-store" });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { initializeWebsiteMetadata } = await import("./lib/metadata-startup.js");
  try { await initializeWebsiteMetadata(); }
  catch (error) {
    console.error("Website failed to start:", error.message);
    process.exit(1);
  }
  // Anything unexpected is written to the server log only, and the site keeps running.
  process.on("unhandledRejection", (err) => console.error("Unhandled:", err));
  http.createServer((req, res) => {
    handle(req, res).catch((err) => {
      console.error(err);
      if (!res.headersSent) send(res, 500, "Something went wrong.", "text/plain; charset=utf-8");
    });
  })
    // A broken or half-sent request gets a plain "bad request", never a crash.
    .on("clientError", (err, socket) => { if (socket.writable) socket.end("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n"); else socket.destroy(); })
    .listen(port, "0.0.0.0", () => {
      console.log(`SAMADHI LOVE website on port ${port} (${isPublic ? "public" : "private preview"})`);
      startAutoMeaning(); // new teachings, posts and approved knowledge get search by meaning by themselves
    });
}
