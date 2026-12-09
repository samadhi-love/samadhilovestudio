// "The music never stops" (Samadhi, Dec 8 2026): moving between pages while a song plays keeps the song.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("every page with the song player loads navkeep.js right after songs.js, and the server serves it", () => {
  const pages = read("lib/pages.js"), server = read("server.js");
  assert.match(pages, /songs\.js\?v=\$\{assetVersion\("songs\.js"\)\}" defer><\/script><script src="\/navkeep\.js\?v=/);
  assert.match(server, /"\/navkeep\.js": \["public\/navkeep\.js"/);
});

test("navkeep only changes pages softly while a song is playing, and never for owner, media or outside links", () => {
  const nk = read("public/navkeep.js");
  assert.match(nk, /if \(!playing\(\) \|\| !usable\(url\)\) return;/);
  assert.match(nk, /owner\|media\|music\\\/api\|studio/);
  assert.match(nk, /url\.origin !== location\.origin/);
  // A page that needs a script that cannot start again loads normally.
  assert.match(nk, /if \(!REDO\.test\(p\)\) return false;/);
  // The song, its player bar and the song list are kept; everything else is the new page.
  assert.match(nk, /songs-catalogue.*songs-audio.*data-songs-player/s);
});

test("the player can bind a new page, and page scripts start again on samadhi:page", () => {
  assert.match(read("public/songs.js"), /window\.SamadhiPlayer = \{[\s\S]*remount:/);
  for (const f of ["roll", "practice", "sidebook", "guide"]) {
    assert.match(read(`public/${f}.js`), /document\.addEventListener\("samadhi:page", run\)/, f);
  }
  assert.match(read("public/tarot.js"), /document\.addEventListener\("samadhi:page", roomInit\)/);
  assert.match(read("public/sky.js"), /document\.addEventListener\("samadhi:page", \(\) => skyPageParts/);
});
