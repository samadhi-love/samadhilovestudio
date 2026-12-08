# The Later List

Everything Samadhi and Claude agreed to do "later", in one place, so nothing depends on anyone's memory.
**Every Claude working on the Studio or the website: read this first, add to it when something is postponed,
and tick items off (with the date) when they are done. Never delete an item without Samadhi's OK.**

Last updated: 4 Dec 2026.

## Waiting for Samadhi's decision

- [ ] **Video export on weak phones, Option B (paid)**: render on the server with FFmpeg (a few cents to ~20¢ per
  3-minute video; confirm with Replit's prices first). Only if members still have trouble after Option A (done 4 Dec).
- [ ] **Rename "spiritual" music styles?** ("Spiritual Dance", "Spiritual Ambient", the "Spiritual" mood) to neutral names
  such as "Uplifting Dance" / "Ambient Calm". Offered 2 Dec; no answer yet.
- [ ] **Website: add vowel tones** (being built 4 Dec) (UH, OOO, OH, AH, EYE, AYE, EEE, Jonathan Goldman's system) under the seed sounds on
  the Bija Mantra page. Discussed 2 and 4 Dec; not built.
- [ ] **Website: public launch**, on hold until Samadhi says he is ready.
- [ ] **Website: Arabic version.** Wanted, but later.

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
- [ ] **Simplify for launch**: one clear start (Describe → Song → Video); hide Party Mix, International Tent,
  Meditative Vibes, Rhythm Atlas, Prompt Lab, Vocal Director, Echo Voices, Podcast Studio, Logo & ad, community radio.
- [ ] **Neutral first impression**: one-line promise ("Make a song, turn it into a video, and share it with the world,
  all in one place."), neutral default looks, rename "SAMADHI LOVE Radio" to "Versual Radio".
- [ ] **Merge the voice tools** (Use My Voice, My Voices, Echo Voices, Vocal Director) into one "My Voice" area.
- [ ] **Privacy Policy and Terms pages** (8 Dec audit): only the Membership Notice exists today; Stripe, Clerk and
  app stores expect both, linked from sign-up and checkout.
- [ ] **Support contact** (8 Dec audit): no support email or help page anywhere in the Studio; add one address and a
  short Help/FAQ (credits, refunds, how to download).
- [ ] **Refund wording** (8 Dec audit): say plainly what happens to unused credits and failed jobs (auto-refund exists).

## Housekeeping

- [ ] Delete the old, unused Replit copy **"samadhilovestudio"** (its last publish failed on 24 Nov; nothing live uses it).
- [ ] Publish only from one Claude at a time; pull the latest from GitHub before any change.

## Done (keep for the record)

- [x] 4 Dec: Option A for weak phones: a device that can't make 1080p makes the video at 720p automatically;
  a 1080p export that fails partway suggests 720p.

- [x] 4 Dec: plan cards now say "short music video" (they promised too much before).
- [x] 4 Dec: media audit fixes 1–8 and 10 (face consent, server batches, redo/edit/sample, caching, stuck credits, cleanup).
