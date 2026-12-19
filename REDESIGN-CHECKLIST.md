# Versual Studio — Repair & Redesign checklist

Branch: `redesign-2026-12` (the live site stays on `versual-main` until Samadhi approves).
Rule kept throughout: no paid generation, no new paid services, no production deploy without approval; all songs, videos, projects and accounts preserved.

Status key: ✅ done and tested · 🟡 started · ⬜ not started

## P1 — Visual redesign 🟡
- ✅ New pro look (`app/versual-pro.css`): midnight navy, violet accents, turquoise indicators, champagne gold
- ✅ Ornamental borders, floating notes, constellations, repeated slogans and sacred dividers hidden
- ✅ Three themes: Cosmic, Dark, Light (picker in the menu, saved per device, applied before the page paints)
- ✅ Collapsible menu ("Fold menu")
- ✅ Phone, tablet and desktop layouts for Home
- ✅ The old look can be brought back by one setting (`versual-design = classic`) as a safety net
- ⬜ Screen-by-screen polish of Create, Library, Record and Explore in the new look (needs Samadhi's review in Preview first)

## P2 — Navigation & Home ✅
- ✅ Menu: Home, Create, Lyrics, Music, Video, Record, Library, Explore
- ✅ Settings, Plan & Credits, Guide stay apart under Account; Admin stays owner-only
- ✅ Phone dock: Home, Create, Video, Library, Record
- ✅ Home refined: no paragraphs, each tile its own colour, fits one phone screen
- ✅ Home: 6 actions (Write a Song, Generate Music, Make a Lyric Video, Create a Cinematic Video, Record My Voice, Create with AI), all wired to real screens
- ✅ Recent projects + Continue Editing (opens the newest song)
- ✅ Tests updated and a new Home test added

## P3 — Pro lyrics editor ⬜
## P4 — Music modes ⬜  (Lyrics / Music menu entries already open Create in the matching mode)
## P5 — Unified video studio 🟡
- ✅ Video screen simplified: short header, the maker (what you're making → look → scenes → cost → Make) comes first and once, then Finish & download; all other tools folded under "More tools"
- ✅ Player stays beside the steps (no long empty box); no duplicate maker; nothing charged on open (tested)
- ⬜ One studio for lyric video + music video (still two menu doors: Video, and LyriVid from inside it)
## P6 — AI cinematic director storyboard ⬜  (Video Director already exists on the server; needs a visual storyboard)
## P7 — Premium lyric engine ⬜
## P8 — One AI creative director 🟡
- ✅ Home idea box "Tell me your idea…" → Creative Director (Claude Sonnet) plans the song (title, idea, styles, voice) and its video (way, real scene, cast, story) in one answer
- ✅ Start the song fills Create (member presses Begin); Plan the video fills the Video page; "Next: the video for <title>" waits on Home after the song is started
- ✅ Safe path: signed in, same-origin, counts as 1 of 40 daily Helper messages, one AI call per press, never retried, no credits, real scene ids only, clean-words check
- ✅ "Create with AI" tile goes to the idea box
- ⬜ Carry the plan through automatically once the song finishes (needs the song's id hand-off from Create)
## P9 — Technical repairs 🟡
- ✅ One-press playback (commit 25d69c7, on this branch, not live yet)
- ✅ Earlier live fixes: Claude writers, fal key, picture checks, beat-timed cuts
## P10 — Export quality ⬜
## P11 — "From Thought to Cinema" pipeline ⬜

## Needs money or new services (not done without approval)
- None so far. P5–P8 reuse services already connected (Claude, fal.ai). Creative Director: about 1–2 cents of Claude per plan, paid by the Studio, within the Helper daily limit. Each test run of a video costs fal credits; the price will be shown before any paid test.
- ElevenLabs: stays off for members until the licence is confirmed in writing.

## How to preview (no effect on the live site)
In the Replit shell: `git fetch origin && git checkout redesign-2026-12`, then open the workspace **Preview** (not Republish). To go back: `git checkout versual-main`.
