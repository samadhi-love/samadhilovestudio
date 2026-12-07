# The Later List

Everything Samadhi and Claude agreed to do "later", in one place, so nothing depends on anyone's memory.
**Every Claude working on the Studio or the website: read this first, add to it when something is postponed,
and tick items off (with the date) when they are done. Never delete an item without Samadhi's OK.**

Last updated: 5 Dec 2026.

## Waiting for Samadhi's decision

- [ ] **Video export on weak phones.** Option A (free): when a phone fails to export, retry automatically at 720p
  with simpler effects. Option B (paid): render on the server with FFmpeg (a few cents to ~20¢ per 3-minute video;
  confirm with Replit's prices first). Claude recommends A now, B only if members still have trouble.
- [ ] **Rename "spiritual" music styles?** ("Spiritual Dance", "Spiritual Ambient", the "Spiritual" mood) to neutral names
  such as "Uplifting Dance" / "Ambient Calm". Offered 2 Dec; no answer yet.
- [ ] **Website: public launch**, on hold until Samadhi says he is ready.
- [ ] **Website: Arabic version.** Wanted, but later.

## On hold (not to be built unless Samadhi says so)

- [ ] **Versual Book, the music-only social platform** (5 Dec 2026). Put on hold by Samadhi: he does not think it will
  work for now. Revisit only if things change, a brilliant new angle appears, or it could become part of a bigger
  platform later (possibly one that buys Versual out). Do not build or plan it until then.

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

## Housekeeping

- [ ] Delete the old, unused Replit copy **"samadhilovestudio"** (its last publish failed on 24 Nov; nothing live uses it).
- [ ] Publish only from one Claude at a time; pull the latest from GitHub before any change.

## Website: songs and guide (added 4 Dec, evening)

- [ ] **Listening check needs `FAL_KEY` in the website's Replit Secrets** (same key the picture scripts use). Without it,
  shared songs still get the free words check on the title and note, and the waiting list says listening is off.
- [ ] **Upload Samadhi's own Suno songs** at /owner/songs (the Songs page is empty until then).
- [ ] Later, if wanted: Arabic and other languages in the words check (today it reads English only).

## Website: to do soon (added 6 Dec 2026)
- [ ] **Re-audit the Library and reorganize the tabs** by what each tab is and where it belongs (Samadhi, 6 Dec 2026). Do it after the Aura and Healing and Energy tabs are in. Plan first, show Samadhi, move nothing and delete nothing without his OK.
- [ ] **One family for the cautions, with healing names** (Samadhi, 6 Dec 2026): bring together everything that warns and heals: Narcissism, Addiction and the Way Home, the shadows in The Heart and the Ego (greed, envy and jealousy, showing off, hate, black magic), plus **abuse** and **indulgence / excess**, which have no tab of their own yet. Every family, tab and title name must be a positive, healing expression (suggested family name: "Guarding the Light"). Keep each topic whole in its own tab. Already on the site and to be gathered in: Envy and Jealousy, Competition, Greed, Showing Off, Hate and Bad Wishes, Attachment. New teachings needed: **abuse in all its forms** (emotional, mental, physical, sexual, financial, energetic, spiritual, neglect, control), **indulgence and over-doing** (eating, shopping, travelling, working, screens, attachments), and **gossip** (its own teaching: today it is only mentioned in passing). Show Samadhi the names and plan first.

## Done (keep for the record)

- [x] 4 Dec: Songs page, book player and guest song sharing saved to GitHub (they were only on Replit).
- [x] 4 Dec: Automatic words check on shared songs (title, name, note, and the sung words when `FAL_KEY` is set);
  it only marks songs, Samadhi approves or rejects every one.
- [x] 4 Dec: Community form now sends songs to the Songs page; Community stays for teachings, videos and light language.
- [x] 4 Dec: AI guide opened to visitors at /guide and on the Search page, with the same spending limits,
  8 questions per 10 minutes and 40 a day per visitor, and an open/close switch on the Spiritual AI page.

- [x] 4 Dec: Website: vowel tones (UH, OOO, OH, AH, EYE, AYE, EEE, Jonathan Goldman) added under the seed sounds on the Bija Mantra page.

- [x] 4 Dec: plan cards now say "short music video" (they promised too much before).
- [x] 4 Dec: media audit fixes 1–8 and 10 (face consent, server batches, redo/edit/sample, caching, stuck credits, cleanup).
