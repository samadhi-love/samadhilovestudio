# Sacred Heart likes: browser pass (development preview)

Scope: `/music?song=<fixture>` on the protected development preview only. Synthetic fixture, no owner data, no publishing. Credentials were supplied at runtime and are not recorded here.

## Final outcome

All requested checks passed, including actual reduced-motion media emulation and native Space activation in the local Chromium supplement below. Browser testing found and verified fixes for lost keyboard focus, persistent error messages after retry, and raw network errors. Automated suite: **322 passed, 5 skipped, 0 failures**.

Phone widths were verified at 390px and 320px. List hearts measured 44×44; now-playing hearts measured 76×76 (including at 320px in the supplement). Counts, labels, persistence, second-visitor updates, stationary frames, inner-knob beats, duplicate-request protection, keyboard focus and failure recovery passed. The Sacred Heart image rendered successfully.

All three isolated song fixtures and their statistics/events were removed. No media was uploaded or played, no owner content/settings changed, and no paid services or publishing were used.

The initial and targeted follow-up reports below are historical observations. Their reduced-motion and Space limitations were resolved by the final supplement; they are **not outstanding checks**. Remaining incidental observations are the private-preview badge covering part of Share at narrow widths and singular count-label grammar ("1 likes"). Neither prevents using the Sacred Heart controls.

## Initial browser pass (before fixes)

## Setup
- Preview protected with HTTP Basic; anonymous browser contexts supplied the credential as a request header (never in a URL, never printed).
- Fixture: one synthetic `website_songs` row (`heart-browser-<10 hex>`), genre `meditation`, cover `images/song-default.png`, audio `media/<id>.mp3` (not played, no media written). Inserted through `withStoreTransaction`.
- Catalogue cache: waited 22 s before first load.
- Cleanup: deleted only that id's `song_events`, `song_stats`, `website_songs`. Verified 0 rows. Owner `website_settings` (5 keys) preserved.

## Layout (real 390x844 and 320px tab viewport)
| Check | 390px | 320px |
|---|---|---|
| `innerWidth` | 390 | 320 |
| `clientWidth` / `scrollWidth` | 375 / 375 | 305 / 305 |
| Horizontal overflow | none | none |
| Now-playing like hitbox | 76x76 | not in view |
| List row summary / like | 44x44 / 44x44 | 44x44 |
| Cover image | `song-default.png` loaded (natural 512) | not checked |

Note: the hitbox measurements came from a standard-width viewport emulation. Explicit device/touch emulation is not exposed by this harness.

## Like flow (real UI, real `/music/api/like`)
- Now-playing like 0 -> 1 -> 0 with `aria-pressed` true/false. Both copies and the row counter stayed in sync.
- Labels read `Like/Unlike <title>, N likes`. Singular is shown as "1 likes" (grammar issue, minor).
- Reload kept the liked state (`aria-pressed="true"`, count 1).
- Unlike: 133 frames sampled; no beat; button frame fixed; knob transform stayed `none`.
- Like success beat: 1083 ms (261 to 1344 ms); frame rect fixed at 76x76; knob scale and number opacity changed; ended with pressed true, count 1.
- Row-level Unlike via the list disclosure: both copies and row synced to 0.

## Keyboard
- Tab from the top of Now playing reached the like after 7 presses. Focus ring: solid 3px `rgb(122,46,27)`, offset 4px, `:focus-visible` true.
- Enter activated the like (count 1, pressed true in both copies).
- **Defect:** after the Enter-triggered like, focus moved to `BODY` (not the like button). `song-engagement.js` disables the button during the request, which drops focus.
- Space did not toggle the like, and also did not open a native `<details>` summary in the same harness. Space delivery in this harness is unreliable, so Space activation is **inconclusive**.

## Failure handling
- 503 JSON on one fixture like POST (fixture-only fetch wrapper): exactly one hit. State stayed unpressed at 0. Both copies re-enabled. No beat. Message shown: "Song counts are temporarily unavailable. Please try again." The next real retry succeeded (count 1).
- **Defect:** that error text stayed visible after the successful retry.
- Aborted fetch (one request, fixture-only): state stayed liked at 1, no invented count. Message shown was the raw browser text "Failed to fetch" (readability issue). The next real retry succeeded (count 0).
- **Defect:** "Failed to fetch" also stayed visible after the successful retry.

## Duplicate taps
- With a fixture-only 90 s delay on the like POST, one tap on the row copy sent one POST (in-flight copy disabled, count unchanged). A tap on the Now-playing copy during flight sent no second POST (total POST count stayed 1).
- The delayed POST landed server-side at 17:02:03. The DB shows likes 1 with one active like event. A tool deadline made the intermediate UI reads inconclusive, but the server result confirms one like.

## Second visitor (separate anonymous context)
- Context B loaded at 1 like, unpressed. Context B liked: 2, pressed.
- Context A's 30 s poll showed "Unlike..., 2 likes" while retaining its own liked state (pressed true). The poll updated counts without overriding A's own liked state.

## Not verified
- **Reduced motion:** this harness has no media-emulation API. `prefers-reduced-motion: reduce` was not emulated, so no-animation behavior is unverified.
- **Space activation:** inconclusive (see Keyboard).

## Other observations
- At 390px and 320px the fixed "Private preview" badge overlaps the Share and row action area (visual only; likely preview-only).

## Defects (for the requester)
1. Enter-triggered like drops keyboard focus to `BODY` after the request.
2. Error text ("Song counts are temporarily unavailable…", "Failed to fetch") is not cleared after a later successful like/unlike.
3. Network failure shows raw "Failed to fetch" text instead of a readable message.
4. Count label uses "1 likes" (correction in follow-up: "0 likes" is grammatical; only the singular "1 likes" is minor grammar).

## Screenshots (this run)
- `6xfy7w` initial 390px render; `l0vvjm` after the first like; `4h659w` 503 failure state; `mbdzaq` error text persisting after retry.

---

# Follow-up pass (after song-engagement.js fixes)

Scope: targeted re-verification only. Same development preview, same protected access, unique fixture, no owner rows or settings changed. The first-pass report above is retained as history.

## Fixture
- Second fixture `heart-browser-5eb283eeda` (manifest `/tmp/sacred-heart-browser-fixture-manifest-2.json`, cleaned).
- Cleanup verified: 0 rows left in `song_events`, `song_stats`, and `website_songs` for that id. Owner settings still 5 keys. Total songs 0.

## Verification results

| Check | Result | Evidence |
|---|---|---|
| Enter keeps focus on the same like | **Pass** (fixed) | Focus stayed on the Now-playing like after Enter; active element is the same button; one POST; state pressed, count 1. Screenshots `8npohj` (focused before Enter), `3x9ofg` (after). |
| Space toggles the like | **Inconclusive** | Space by key name and literal space both sent no POST and did not toggle, across two presses. Enter on the same focused control works, so this is likely a harness key-delivery limit, not confirmed app behavior. Not reported as a pass. Screenshot `p3g6yc`. |
| Delayed duplicate clicks = one request | **Pass** | 800 ms fixture-only delay. Now-playing click sent one POST, row copy was busy and rejected during flight; POST count stayed 1; settled pressed, count 1, no status text. Screenshot `57i9ej`. Earlier double-click check: one POST, settled unpressed at 0. |
| Failed request, then successful retry clears the error (503) | **Pass** (fixed) | Injected 503: one POST, state unchanged (unpressed, 0), both copies enabled, readable message "Song counts are temporarily unavailable. Please try again." Real retry succeeded and the message cleared. Screenshots `hcj5v8` (error), `984vox` (cleared). |
| Failed request, then successful retry clears the error (connection abort) | **Pass** (fixed) | Injected network abort: one POST, state unchanged (liked, 1), readable message "Song counts could not be updated. Check your connection and try again." (no more raw "Failed to fetch"). Real unlike succeeded and the message cleared. Screenshots `rjzj7g` (error), `hxyi5t` (cleared). |
| Reduced motion, real browser preference | **Not verified** (capability limit) | See below. |

Notes on the injected failures: these were fixture-only test injections, not app defects. The app's handling of them is what is being verified above.

## Reduced motion: capability limit
- The Stagehand page exposes no `emulateMedia` method and no CDP session (`newCDPSession` is undefined). The only exposed internal object is an `rpcClient`, which provides send/receive plumbing and no media-emulation command.
- `matchMedia('(prefers-reduced-motion: reduce)')` reads `false` in this harness, and nothing in the harness can change that.
- So the three required checks (real browser preference, matchMedia true, computed animation/transition none, and a successful like with no beat) cannot be performed here.
- The app's CSS and JS logic (`sacred-heart.css` reduced-motion block; `song-engagement.js` `beat()` early return) was not exercised in a real reduced-motion context.

## Defects: status after fixes

Fixed and verified in this pass:
1. Enter-triggered like dropped focus to BODY. Now focus stays on the same like (verified).
2. Error text persisted after a successful retry. Now cleared on success (verified for 503 and abort).
3. Raw "Failed to fetch" was shown to users. Now a readable connection message (verified).

Remaining (not fixed in this pass):
4. Private-preview badge overlaps the Share/row action area at 390px and 320px (visual; not in the fix scope).
5. Count label grammar: "1 likes" is minor grammar. Correction to the first pass: "0 likes" is grammatical; only the singular "1 likes" should read "1 like" (minor).

Unverified:
- Reduced-motion behavior (blocked by the harness capability limit above).
- Space activation of the like (inconclusive in this harness; needs a harness that delivers a real Space click).

## Test artifacts
- Report: `samadhilovestudio/tests/reports/sacred-heart-browser.md` (this file).
- No product code edited in this pass. Test fixture-only interception was done in the page, not in product files.

---

# Final supplement: real reduced motion and native Space

The hosted testing interface could not emulate motion preferences or reliably deliver Space. A focused local Playwright/Chromium run completed only those gaps and focus retention, against the **same protected HTTPS development preview**, not a local replica. Existing preview credentials were passed in memory via HTTP Basic authentication. No password/header was logged or saved.

Reproducible supplement: `tests/browser/sacred-heart-motion.mjs`. It requires an installed Playwright module via `PLAYWRIGHT_MODULE`, Chromium via `CHROMIUM_PATH` (defaults to `/repl/tools/bin/chromium`), and the existing development environment. Run explicitly with `node tests/browser/sacred-heart-motion.mjs`; it is intentionally excluded from the unit-test glob.

| Check | Final result |
|---|---|
| Explicit phone emulation | `isMobile: true`, `hasTouch: true`; 390×844 viewport; inner/client/scroll widths all 390. At 320px, all widths were 320. No horizontal overflow. |
| Now-playing target | 76×76 at both 390px and 320px. |
| Actual motion preference | Context configured with `reducedMotion: "reduce"`; native `matchMedia("(prefers-reduced-motion: reduce)").matches === true`. No matchMedia shim. |
| Successful like under reduced motion | Genuine tap, real POST, pressed true, count 1. 98 animation-frame samples: no `is-beating`, knob and number animation names `none`, knob transition duration `0s`, outer-frame transform `none`. |
| CSS safety independently of JS guard | Briefly added `is-beating` under the same real reduced-motion preference: computed knob and number animation names remained `none`. Then removed it. |
| Native Space | Playwright `page.keyboard.press("Space")` on the focused native like sent exactly one real POST, changed liked 1 → unliked 0, updated the accessible label and retained focus on the same button. |
| Native Enter | One real like POST, count 1, focus retained, `:focus-visible` true. |
| Cleanup | Unique `heart-motion-<uuid>` fixture; zero matching songs/stats/events afterward. Owner settings' full before/after hash matched. Browser closed. |

Generated evidence (ignored build/test output, not application assets): `generated-artifacts/heart-motion/result.json`, `reduced-motion-phone.png`, `keyboard-focus-phone.png`, and a non-secret fixture recovery manifest. Screenshots were visually inspected; the focus outline and rendered Sacred Heart are visible.
