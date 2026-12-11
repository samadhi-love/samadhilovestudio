**Claude: read [LATER.md](LATER.md) first** — everything postponed for the website and the Studio, so nothing is forgotten.

# SAMADHI LOVE website

Wisdom, light and music for the awakening soul. A separate app from Versual Studio.

## Writing
Read [WRITING-GUIDE.md](WRITING-GUIDE.md) before writing or changing any page.

## Run and check
- Run: `npm install` once (one package: `@replit/object-storage`), then `node server.js` (Node 20+).
- Check: `npm test` (all tests must pass before publishing).
- Real offline sound rendering: from the workspace root, `pnpm --filter @workspace/scripts test:sound`. See [fixtures, browser setup and tolerances](docs/sound-offline-checks.md).

## Settings (Replit Secrets and environment variables; never put them in the code)
| Name | What it does |
| --- | --- |
| `PREVIEW_PASSWORD` | Secret. Locks every page behind a password while the site is a private preview. |
| `SITE_PUBLIC` | Set to `true` only when the site should open to everyone. |
| `OWNER_PASSWORD` | Secret, at least 10 characters. Switches on the owner page at `/owner`. |
| `STORAGE_BUCKET` | The Replit App Storage bucket ID, where posts, uploads and the picture backup are kept. |
| `STUDIO_URL` | Where `/studio` sends visitors (defaults to the Versual Studio Replit link). |
| `CONTACT_EMAIL` | Optional. Shows this email on the Contact page. |
| `STORE_DIR` | Tests only: keeps storage in a local folder instead of App Storage. |

## Where things live
- Teachings and encyclopedia text: `lib/content.js`, `lib/encyclopedia.js`, `lib/kriya.js`, `lib/starnations.js`, sayings in `lib/wisdom.js`.
- Pages and layout: `lib/pages.js`; styles `public/site.css`; cosmic scenes `public/sky.js`.
- Owner page (sign-in, posting, uploads, export): `lib/owner.js`, `lib/posts.js`, `lib/forms.js`, `public/owner.js`.
- YouTube, podcasts and social links set in code: `lib/media.js` (the owner page can also set them).
- The Sacred Day room (`/sacred-day`): calculations `lib/sacredday/calc.js`, meanings `lib/sacredday/meanings.js` (all original wording; no Dreamspell text copied; no Hebrew calendar, by Samadhi's wish), report `lib/sacredday/report.js`, page `lib/sacredday/page.js`, server `lib/ai/sacredday-reader.js`, browser `public/sacred-day.js`.

## Pictures and their backup
Pictures live in `public/candidates/<folder>/`, with their credits in `public/candidates/candidates.json`. They are **not** in GitHub, so they are backed up in Replit App Storage:
- Back up: `npm run backup:pictures` copies every picture to `backups/pictures/latest/` and a dated folder, reads each copy back, and checks it.
- Restore: `npm run restore:pictures` puts back any missing or changed picture (`-- --all` to rewrite every file).
- Download a zip to your own computer: sign in at `/owner` and tap **Download pictures (zip)**.

## Lighter pictures (WebP twins)
- `python3 scripts/make-webp.py` (needs Pillow) makes a lighter WebP twin beside each JPG/PNG in `public/images` that it can shrink by 20% or more without a visible change, and lists them in `public/images/webp.json`. Originals are never changed.
- The server sends the twin to browsers that accept WebP, at the same address; everyone else gets the original. A twin is used only while its original is the exact file it was made from, so a swapped picture simply shows as itself. Run the script again after adding pictures.

## Star family portraits and star maps
- `lib/starmaps.js` draws the star map for each of the six star homes from real star positions; it sits beside the telescope photo under "Their home in the sky".
- `scripts/paint-star-families.mjs` paints 3 portraits per star family (18) with FLUX 1.1 Pro Ultra on fal.ai. Needs `FAL_KEY` in Replit Secrets. Run `node scripts/paint-star-families.mjs`; it skips pictures already painted and never deletes anything. The portraits appear first in Choose your pictures (/owner/choose).
- To show a chosen portrait on a page, add it to `portraitPicks` in `lib/pictures.js`. Until then the page keeps its drawn figure.
