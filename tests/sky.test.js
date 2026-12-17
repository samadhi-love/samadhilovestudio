// Samadhi (Dec 17 2026): today's real sky for the zodiac messages, checked against known 2026 Moon dates.
import { test } from "node:test";
import assert from "node:assert/strict";
import { skyFor, skyLine } from "../lib/sky.js";

test("the sky matches known 2026 full and new moons and sign changes", () => {
  assert.deepEqual([skyFor("2026-01-03").phase, skyFor("2026-01-03").moon], ["full", "cancer"]);
  assert.deepEqual([skyFor("2026-03-03").phase, skyFor("2026-03-03").moon], ["full", "virgo"]);
  assert.deepEqual([skyFor("2026-08-12").phase, skyFor("2026-08-12").moon, skyFor("2026-08-12").sun], ["new", "leo", "leo"]);
  assert.equal(skyFor("2026-12-21").sunEnters, "capricorn");
  assert.equal(skyFor("2026-12-23").phase, "full");
  assert.match(skyLine(skyFor("2026-12-23")), /Full Moon/);
  assert.match(skyLine(skyFor("2026-12-23"), "ar"), /بدر/);
});
