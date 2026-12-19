# The Later List

Everything Samadhi and Claude agreed to do "later", in one place, so nothing depends on anyone's memory.
**Every Claude working on the Studio or the website: read this first, add to it when something is postponed,
and tick items off (with the date) when they are done. Never delete an item without Samadhi's OK.**

Last updated: 18 Dec 2026.

## Waiting for Samadhi's decision

- [ ] **Video export on weak phones, Option B (paid)**: render on the server with FFmpeg (a few cents to ~20¢ per
  3-minute video; confirm with Replit's prices first). Only if members still have trouble after Option A (done 4 Dec).
- [ ] **Rename "spiritual" music styles?** ("Spiritual Dance", "Spiritual Ambient", the "Spiritual" mood) to neutral names
  such as "Uplifting Dance" / "Ambient Calm". Offered 2 Dec; no answer yet.
- [ ] **Website: add vowel tones** (being built 4 Dec) (UH, OOO, OH, AH, EYE, AYE, EEE, Jonathan Goldman's system) under the seed sounds on
  the Bija Mantra page. Discussed 2 and 4 Dec; not built.
- [ ] **Website: public launch**, on hold until Samadhi says he is ready.
- [ ] **Website: Arabic version.** Wanted, but later.

## Camera (Record → Camera): next stages, each only after Samadhi approves it

Stage 1 (record → MP4 → Save to Photos) built 15 Dec 2026. Still to do:
- [ ] **Real-device check of Stage 1**: iPhone Safari (record, pause, lock screen mid-take, Save Video to Photos),
  iPad, Windows Chrome/Edge (MP4 should be H.264 + AAC), Android Chrome, a Focusrite Scarlett plugged in.
- [ ] **Stage 2: Teleprompter** (scrolls while talking, speed/size/colours, mirror, saved scripts; never recorded).
- [ ] **Stage 3: Wisdom Image Creator** (text layers, fonts, gold borders, glows, Arabic font bundled, PNG/JPEG export).
- [ ] **Stage 4: Editor** (trim, split, arrange clips, transitions, combine an imported phone video with pictures).
- [ ] **Stage 5: Captions** English + Arabic (show cost before any paid speech-to-text is switched on), SRT/VTT.
- [ ] **Stage 6: Templates** (neutral ones for everyone; SAMADHI LOVE set private to the owner account).
- [ ] Camera takes are kept on the device only; optional upload to the account / My Videos.
- [ ] Optional screen recording (computer only), and pinch-to-resize the small window.

## Studio: to build

- [ ] **Wake the Studio when a picture or clip finishes (webhooks)**, so music video batches also continue while
  Replit has put the Studio to sleep. Today a sleeping Studio resumes the batch when someone opens it.
- [ ] **Friendly messages when the server restarts, everywhere.** Done for the radios (1 Dec); about 40 other places
  (lyric video saves, party builder, etc.) can still show "Unexpected token '<'".
- [ ] **More shots per song part** (2–4 per part, cut on the beat) so a full music video has more than 3–5 images.
- [ ] **Save "My looks" to the account**, not just the browser they were made in.
- [ ] **Automatic voice separation for singing shots** (lips follow the voice better than the full song).
- [ ] **Better clip motion**: 4-second clips play forward then back, which can look odd in some scenes.
- [ ] **Check generated pictures**, not only the words going in.
- [ ] **"Check your words" step** before a lyric video export (tap a wrong word to fix it).
- [ ] **Song audio caching**: song recordings are still re-downloaded on every play (project pictures/clips now cache).

## Studio: before a public launch (from the 2 and 4 Dec audits)

- [ ] **Real test on Samadhi's account**: one short music video (2 scenes + 1 chorus singing shot, ~$1–3) to judge
  face and lip-sync quality.
- [ ] **Real devices**: iPhone Safari, Android Chrome, desktop: play, record, export.
- [ ] **Real $1 purchase** through Stripe, start to finish.
- [ ] **Keys and switches**: double-check every server and API key on the Studio and website (some keys were only for a
  week); the Studio's ElevenLabs account must be Pro+ with "Image & Video" permission; credits switched on in Replit.
- [~] **Simplify for launch** (8 Dec: Simple view now shows Record = Voice + My Voice, Explore = Discover + Radio; Party Mix, Listening Room, Podcast, Echo only with Advanced options; World sounds, Logo & ad, Mix were already Advanced-only. Still to check: Prompt Lab / Vocal Director fold-outs on Create): one clear start (Describe → Song → Video); hide Party Mix, International Tent,
  Meditative Vibes, Rhythm Atlas, Prompt Lab, Vocal Director, Echo Voices, Podcast Studio, Logo & ad, community radio.
- [x] **Neutral first impression** (8 Dec: promise line on Create, "Versual Radio", songs say "YOUR ORIGINAL"): one-line promise ("Make a song, turn it into a video, and share it with the world,
  all in one place."), neutral default looks, rename "SAMADHI LOVE Radio" to "Versual Radio".
- [ ] **Merge the voice tools** (8 Dec: "My Voices" renamed "My Voice"; the real merge is still to build) (Use My Voice, My Voices, Echo Voices, Vocal Director) into one "My Voice" area.
- [x] **Privacy Policy, Terms, Refunds & credits, Help pages** built 8 Dec (/terms, /privacy, /refunds, /help), linked
  from sign-up, Plans, the Membership Notice and the Studio menu. Awaiting Samadhi's review before publishing.
- [ ] **Two settings Samadhi must give**: the support email (STUDIO_SUPPORT_EMAIL) and the legal business name
  (STUDIO_LEGAL_BUSINESS_NAME). Until set, pages say "Versual Studio" and "support email being set up", and paid
  checkout stays closed (billingReady needs both).
- [ ] **Lawyer look at Terms/Privacy** before real money (drafts are plain-language, not legal advice).
- [ ] **Self-serve "Delete my account"** button; today deletion is by emailing support (Privacy promises 30 days).

## From the paid test (18 Dec 2026)

- [ ] **Song loudness** (owner decision): test songs came out loud (about -11 to -13 LUFS) with peaks a little over 0 dB.
  Streaming services turn loud songs down, and video exports already control peaks, so nothing was changed in members'
  original files. Decide whether downloads should get an automatic loudness/peak setting.
- [ ] **ElevenLabs benchmark takes**: the 8 ElevenLabs test songs were lost when the Replit machine restarted
  (they were in a temporary folder). Remake them next month when the Starter minutes renew; results now live in
  ~/workspace/.benchmark (permanent, not part of the app).
- [ ] **Server render for weak phones** and **wake-up signals so music-video batches never pause** (Autoscale can sleep;
  batches resume when the Studio is opened). Both need hosting changes; plan them with the move-off-Replit question.
- [ ] **"Try the failed ones again"** started only 3 of 4 failed pictures (three at a time); the 4th needed a second press.
  Make it queue all of them as one batch.
- [ ] **Daily test song** (canary): a retired model (Gemini 2.5 Flash) and an old fal key broke song writing and
  pictures without anyone noticing. A small daily test would catch this the same day.
- [ ] **Old fal key**: the live site's own secrets still hold an old `Fal_key` (small k). The Studio now ignores it
  (it uses `Fal_Key`), but it can be deleted in Publishing -> Adjust settings -> Production app secrets.
- [ ] GitHub branches `benchmark-tools` and `benchmark-results` are test files only, never merged into the app.

## Housekeeping

- [ ] Delete the old, unused Replit copy **"samadhilovestudio"** (its last publish failed on 24 Nov; nothing live uses it).
- [ ] Publish only from one Claude at a time; pull the latest from GitHub before any change.

## Done (keep for the record)

- [x] 18 Dec: Phase 0 of the build plan: outdated Create/phone-dock tests matched to the 14-15 Dec design, 3 lint errors fixed,
  Admin page wording updated for Studio credits. Full suite 68/68 groups, 585/585 tests, lint 0 errors.
- [ ] 18 Dec, Samadhi to confirm: Replit Deployments -> Secrets -> STUDIO_PUBLIC_ORIGIN = https://versualstudio.com
  (.replit still says samadhi-love-studio.replit.app; update it after confirming).

- [x] 8 Dec: Plans and Membership Notice pages were unreadable (pale text on white cards: two themes clashing). Fixed with the dark look; checked by screenshots.

- [x] 4 Dec: Option A for weak phones: a device that can't make 1080p makes the video at 720p automatically;
  a 1080p export that fails partway suggests 720p.

- [x] 4 Dec: plan cards now say "short music video" (they promised too much before).
- [x] 4 Dec: media audit fixes 1–8 and 10 (face consent, server batches, redo/edit/sample, caching, stuck credits, cleanup).

## ElevenLabs for members (19 Dec 2026)
- [ ] Samadhi chose to run members on ElevenLabs under his current plan, without waiting for a written licence answer (his decision). Revisit the written confirmation before larger launch volume.
- [ ] Watch the plan's monthly minutes: when they run out, songs move to MiniMax automatically (members see a short note). Upgrade the plan (Creator or higher) when volume grows, and re-check the credit price per song then.

