# Owner and Public Songs Reconciliation

## Summary of findings

1. **Single authoritative store in application code.** Both `/owner/songs` (`lib/song-owner.js`) and `/music` (`server.js`) call `refreshSongs({ force: true })` against the same `getStore()` singleton (`lib/store.js` → `lib/metadata.js`), reading and writing the same PostgreSQL tables (`website_songs` and `website_genres`). Owner Songs is server-rendered HTML, not a separate list API.
2. **Observed live vs. development catalogues.**
   - Live public `https://samadhi-love.com/music` serves **65 real songs** (grown from 53 on Dec 7) and **0** recordings titled “Lock Test 7C42 A” or “Lock Test 7C42 B”.
   - Main workspace development PostgreSQL (`website_songs`) has **0 songs** and **2 hidden photos** dated 2026-11-25 (`website_posts`), matching the owner dashboard screenshot from `https://00-3rfq455wugpn1-u41y4bzn.worf.replit.dev/owner`.
   - As documented in `docs/phone-lock-screen-verification.md`, “Lock Test 7C42 A” and “Lock Test 7C42 B” were uploaded by the owner during iPhone lock-screen verification into an isolated task-development database and explicitly retained there.
3. **Hardening added in code.**
   - **Production test-store guard (`lib/store.js`):** When `REPLIT_DEPLOYMENT=1`, `getStore()` now throws explicitly if `STORE_DIR` is set rather than silently falling back to a local folder store.
   - **Fresh forced reads (`lib/songs.js`):** `refreshSongs({ force: true })` always executes a fresh read instead of coalescing onto an older in-flight non-forced read.
   - **Protected, credential-free diagnostic (`GET /owner/songs/diagnostic.json`):** Requires owner sign-in (`401` JSON when unauthenticated), sends `Cache-Control: no-store` and `X-Robots-Tag: noindex, nofollow`, and reports only the effective serving host, environment mode (`public` or `preview`), store kind (`app-storage+postgresql` or `folder`), database readiness, song count, genre counts, and song IDs — never secrets, cookies, passwords, or private settings.
   - **Serving-source banner on `/owner/songs`:** Displays the song count, effective serving host, environment (`Live site` vs `Preview`), store kind, and a link to `/owner/songs/diagnostic.json` so a development preview tab cannot be mistaken for `samadhi-love.com`.
   - **Origin-preserving navigation:** All owner and upload links/redirects remain root-relative (`/owner/songs`, `/owner/songs/edit?id=...`, `/owner/songs/uploads/...`, `/music`), and `fromThisSite()` in `lib/owner.js` honors `x-forwarded-host` consistently with `server.js`.

## Domain spellings and redirect behaviour

Observed directly against the live endpoints (no DNS or publishing settings were modified):

| URL | Observed response | Notes |
| --- | --- | --- |
| `https://samadhi-love.com/owner/songs` | `HTTP 200` (owner login page; `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`) | Primary live Replit Autoscale deployment (`primaryUrl`). |
| `https://mobile-utilized-technician.replit.app` | Replit deployment URL | Additional Replit URL for the same production deployment. |
| `https://www.samadhi-love.com/owner/songs` | TLS connect error | No `www` custom domain is attached to the deployment. |
| `https://samadhilove.com/` (no hyphen, root only) | `HTTP 301` → `https://samadhi-love.com` | External registrar forwarding (`ip-10-123-124-143.ec2.internal`). |
| `https://samadhilove.com/owner/songs` | `HTTP 404` on `GET` (`405` on `HEAD`) | External forwarding does **not** preserve subpaths such as `/owner` or `/owner/songs`. |
| `https://www.samadhilove.com/owner/songs` | `HTTP 404` on `GET` (`405` on `HEAD`) | Same non-path-preserving external forwarding. |
| `http://samadhilove.com/owner/songs` | `HTTP 404` (AWS ELB) | Non-HTTPS subpath also fails to redirect. |

**External work requiring separate owner approval (out of scope here):**
- Update the external domain forwarding / DNS rules for `samadhilove.com` (and `www.samadhilove.com`) at the registrar so every path redirects with a path-preserving `301` (`https://samadhilove.com/<path>` → `https://samadhi-love.com/<path>`).
- Optionally attach `www.samadhi-love.com` with TLS if visitors or bookmarks use the `www.` prefix.

## Verification boundaries

- **Directly verified:** Live public `https://samadhi-love.com/music` catalogue (65 songs, 0 Lock Test songs), unauthenticated `https://samadhi-love.com/owner/songs` headers/status, domain redirect behaviour for both spellings, main development PostgreSQL counts (0 songs, 2 posts), and automated regression tests (`tests/song-reconciliation.test.js` plus the full `npm test` suite).
- **Unavailable without an authenticated owner session / live publish:** Direct read of the signed-in live `https://samadhi-love.com/owner/songs` HTML response and read-only SQL against the production PostgreSQL replica (`executeSql` production access requires an interactive authenticated user). Once published, the owner can open `https://samadhi-love.com/owner/songs` and `/owner/songs/diagnostic.json` to confirm the exact signed-in count and song IDs match `/music`.
