// The Sacred Day room (Samadhi, Dec 11 2026).
// Reference dates: the Foundation for the Law of Time's published kin for 21 Dec 2012 (Kin 207) and 26 Jul 2013
// (Kin 164, Yellow Galactic Seed, the New Year of that 13 Moon year); the worked example of 13 Jun 1995 (Kin 51)
// from a published Dreamspell table; 21 Dec 2012 = 13.0.0.0.0 4 Ajaw 3 K'ank'in in the traditional Maya count.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const C = await import("../lib/sacredday/calc.js");
const M = await import("../lib/sacredday/meanings.js");
const { buildReport, reportForPrompt, plainTeaching } = await import("../lib/sacredday/report.js");
const D = (s) => C.readDate(s);

test("the Dreamspell count matches published reference dates", () => {
  assert.equal(C.dreamspellKin(D("2012-12-21")), 207);
  assert.equal(C.kinParts(207).name, "Blue Crystal Hand");
  assert.equal(C.dreamspellKin(D("2013-07-26")), 164);
  assert.equal(C.kinParts(164).name, "Yellow Galactic Seed");
  assert.equal(C.dreamspellKin(D("1995-06-13")), 51);
  assert.equal(C.kinParts(11).name, "Blue Spectral Monkey");
  // 29 February shares the kin of 28 February; 1 March follows on.
  assert.equal(C.dreamspellKin(D("2024-02-29")), C.dreamspellKin(D("2024-02-28")));
  assert.equal(C.dreamspellKin(D("2024-03-01")), C.dreamspellKin(D("2024-02-28")) % 260 + 1);
  // One full year of 365 days moves the kin on by 105.
  for (const y of [1950, 1987, 2001, 2030]) assert.equal(C.dreamspellKin(D(`${y + 1}-08-01`)), (C.dreamspellKin(D(`${y}-08-01`)) + 104) % 260 + 1);
});

test("the oracle follows the Dreamspell rules", () => {
  const o = C.oracle(207);
  assert.equal(o.guide.kin, 259); assert.equal(o.analog.kin, 12); assert.equal(o.antipode.kin, 77); assert.equal(o.occult.kin, 54);
  for (let k = 1; k <= 260; k++) {
    const x = C.oracle(k), p = C.kinParts(k);
    assert.equal(x.occult.kin + k, 261, `occult of ${k}`);
    assert.equal(x.guide.color, p.color, `guide colour of ${k}`);
    assert.equal(x.analog.tone, p.tone); assert.equal(x.antipode.tone, p.tone);
  }
  assert.equal(C.oracle(11).guide.name, "Blue Spectral Monkey");
  assert.equal(C.wavespell(207).name, "Yellow Magnetic Warrior");
  assert.equal(C.wavespell(207).castle, "Yellow Southern Castle of Giving");
});

test("the traditional Maya count: 21 December 2012 is 13.0.0.0.0 4 Ajaw 3 K'ank'in", () => {
  const m = C.mayaCount(D("2012-12-21"));
  assert.equal(m.longCount, "13.0.0.0.0"); assert.equal(m.number, 4); assert.equal(m.yucatec, "Ajaw"); assert.equal(m.kiche, "Ajpu"); assert.equal(m.haab, "3 K'ank'in");
});

test("numerology keeps the master numbers", () => {
  assert.equal(C.numerology(D("1990-06-21")).lifePath, 1);
  assert.equal(C.numerology(D("1984-11-29")).lifePath, 8); // 11 + 11(29) + 22(1984→22) = 44 → 8
  assert.equal(C.reduce(29), 11); assert.equal(C.reduce(38), 11); assert.equal(C.reduce(22), 22); assert.equal(C.reduce(29, false), 2);
});

test("Sun signs, Chinese year, trees and holy days", () => {
  const s = C.sunSigns(D("2026-06-10"));
  assert.equal(s.west.sign, "Gemini"); assert.equal(s.vedic.rashi, "Vrishabha");
  assert.deepEqual(C.sunSigns(D("2012-12-21")).west.changes, ["Sagittarius", "Capricorn"]);
  assert.equal(C.chineseYear(D("2026-02-16")).animal, "Snake"); // the day before the 2026 New Year
  assert.equal(C.chineseYear(D("2026-02-17")).animal, "Horse");
  assert.equal(C.chineseYear(D("2026-02-17")).element, "Fire");
  assert.equal(C.chineseYear(D("1990-01-26")).animal, "Snake"); assert.equal(C.chineseYear(D("1990-01-27")).animal, "Horse");
  assert.equal(C.celticTree(D("2026-12-23")), "Nameless Day"); assert.equal(C.celticTree(D("2026-12-24")), "Birch"); assert.equal(C.celticTree(D("2026-01-20")), "Birch"); assert.equal(C.celticTree(D("2026-06-21")), "Oak");
  assert.equal(C.weekday(D("2026-12-11")).planet, "Venus");
  const names = (d) => C.holyDays(D(d)).map((h) => h.name).join(" | ");
  assert.match(names("2024-03-31"), /Easter Sunday/); assert.match(names("2024-05-05"), /Pascha/); assert.match(names("2025-04-20"), /fall together/);
  assert.match(names("2026-03-20"), /Eid al-Fitr/); assert.match(names("2026-03-21"), /Nowruz/); assert.match(names("2026-12-25"), /Christmas/);
});

test("no Hebrew calendar anywhere in the room (Samadhi's wish)", () => {
  const rep = buildReport("2026-12-11");
  const all = JSON.stringify(rep) + JSON.stringify(M) + readFileSync(new URL("../lib/sacredday/page.js", import.meta.url), "utf8");
  assert.doesNotMatch(all.replace(/no Hebrew calendar|Never use Hebrew|Hebrew calendar is not shown/gi, ""), /hebrew/i);
  assert.ok(!C.WORLD_CALENDARS.some(([c]) => c === "hebrew"));
});

test("every one of the 260 kins has its own original affirmation", () => {
  const seen = new Set();
  for (let k = 1; k <= 260; k++) { const p = C.kinParts(k); const a = M.kinAffirmation(C.SEALS[p.seal - 1], p.tone); assert.ok(a.length > 40); seen.add(a); }
  assert.equal(seen.size, 260);
});

test("the report names a source for every section, and the AI only sees calculated facts", () => {
  const rep = buildReport("1990-06-21", { thisYear: 2026 });
  assert.equal(rep.kinName, "White Lunar Wizard");
  for (const s of rep.sections) { assert.ok(s.source.length > 40, s.id); assert.ok(s.items.length > 0, s.id); }
  assert.match(reportForPrompt(rep), /Kin 54, White Lunar Wizard/);
  assert.match(plainTeaching(rep), /Carry this with you: /);
  assert.equal(buildReport("2026-02-30").error, "That date does not exist. Please check the day and month.");
  assert.ok(buildReport("hello").error);
});

// Samadhi (Dec 11, 2026): "Ask about your day", up to three follow-up questions, with a "?" that explains it.
test("Ask about your day: three questions at most, answered from the calculated day, nothing stored", async () => {
  const { PassThrough } = await import("node:stream");
  const { handleSacredDayAsk, resetSacredDayLimits } = await import("../lib/ai/sacredday-reader.js");
  resetSacredDayLimits();
  const ask = (fields, stream) => new Promise((resolve) => {
    const req = new PassThrough(); req.headers = { host: "x.test", origin: "https://x.test", "content-type": "application/x-www-form-urlencoded" }; req.socket = { remoteAddress: "9.9.9.9" };
    let status = 200, body = "";
    const res = { writableEnded: false, writeHead: (s) => { status = s; }, write: (t) => { body += t; }, end: (t) => { if (t) body += t; res.writableEnded = true; resolve({ status, body }); } };
    const send = (r, s, b) => { status = s; body = b; resolve({ status, body }); };
    handleSacredDayAsk(req, res, send, { stream }).catch(() => resolve({ status: 500, body }));
    req.end(new URLSearchParams(fields).toString());
  });
  const four = JSON.stringify([1, 2, 3].map((i) => ({ q: "q" + i, a: "a" + i })));
  const full = await ask({ date: "2012-12-21", question: "And love?", history: four });
  assert.equal(full.status, 429);
  const bad = await ask({ date: "not a date", question: "What does it mean?" });
  assert.equal(bad.status, 400);
  const empty = await ask({ date: "2012-12-21", question: "" });
  assert.equal(empty.status, 400);
  const page = readFileSync(new URL("../public/sacred-day.js", import.meta.url), "utf8");
  assert.match(page, /data-sd-help/);
  assert.match(page, /role="tooltip"/);
  assert.match(page, /Your question is not stored/);
});

test("Sacred Day: each day sign has its meaning picture, served, labelled as made with AI and not the glyph", async () => {
  const fs = await import("node:fs");
  const M = await import("../lib/sacredday/meanings.js");
  const seen = new Set();
  for (let i = 0; i < 20; i++) {
    const p = M.signPicture(i);
    assert.ok(fs.existsSync("public" + p.src), p.src);
    assert.ok(p.alt.length > 20);
    seen.add(p.src);
  }
  assert.equal(seen.size, 20);
  const server = fs.readFileSync("server.js", "utf8");
  for (const s of seen) assert.ok(server.includes(`"${s}"`), "served: " + s);
  const js = fs.readFileSync("public/sacred-day.js", "utf8");
  assert.match(js, /not the ancient Maya glyph/);
  assert.match(js, /Picture made with AI/);
});

test("Sacred Day: each day sign has its carved glyph, served and labelled as inspired, not an exact copy", async () => {
  const fs = await import("node:fs");
  const M = await import("../lib/sacredday/meanings.js");
  const server = fs.readFileSync("server.js", "utf8");
  for (let i = 0; i < 20; i++) {
    const g = M.signPicture(i).glyph;
    assert.ok(fs.existsSync("public" + g), g);
    assert.ok(server.includes(`"${g}"`), "served: " + g);
  }
  const js = fs.readFileSync("public/sacred-day.js", "utf8");
  assert.match(js, /inspired by the ancient Maya glyph, not an exact copy/);
});
