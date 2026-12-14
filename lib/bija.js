// Bija Mantras for Chakra Meditation (Samadhi, Dec 2 2026), in the Chakras tab.
// The chart is retyped from the page Samadhi shared from the book *Abundant Life*: same layout, same words,
// same order (crown at the top, base at the bottom) and the same three columns. The orbs are drawn for the site.
// Samadhi's practice: start at the bottom of the left column, say each mantra 9 times, up to the top;
// then the middle column the same way, then the right column.
// Also: OM: The First Sound (what, powers, why, when, where, how).

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// Top to bottom, as on the chart. [letter, chakra label, note under the label, colour of the orb, purification, protection, light]
export const BIJA = [
  { key: "crown", petals: 1000, letter: "a", label: "Crown/Sahasrara", note: "Soundless Sound", orb: ["#fff3b0", "#f4d24a", "#d9b42a"],
    purification: "AUM", protection: "OM AIM HRIM SRIM KLIM SOU HU OM", light: "AUM" },
  { key: "third-eye", petals: 2, letter: "b", label: "Third Eye/Ajna", orb: ["#bff3f4", "#3aa9b8", "#1d7f90"],
    purification: "OM NAMAHA", protection: "OM KRIM NAMAHA", light: "SHRIM" },
  { key: "throat", petals: 16, letter: "c", label: "Throat/Vishuddha", orb: ["#d4ecff", "#3b8fdc", "#2566b8"],
    purification: "OM HAM NAMAHA", protection: "OM SOU HU NAMAHA", light: "SOU HU" },
  { key: "heart", petals: 12, letter: "d", label: "Heart/Anahata", orb: ["#fff0e0", "#f6b3c8", "#e488a8"],
    purification: "OM YAM NAMAHA", protection: "OM AIM HRIM KLIM CHAMUNDAYE VICHE", light: "KLIM" },
  { key: "solar-plexus", petals: 10, letter: "e", label: "Solar Plexus/Manipura", orb: ["#fff2c4", "#a77ad0", "#7a4fae"],
    purification: "OM RAM NAMAHA", protection: "OM SRIM NAMAHA", light: "HRIM" },
  { key: "sacral", petals: 6, letter: "f", label: "Seat-of-the-Soul/Svadhisthana", orb: ["#ffe6f6", "#b864bc", "#8d3e93"],
    purification: "OM VAM NAMAHA", protection: "OM HRIM NAMAHA", light: "GLOUM" },
  { key: "root", petals: 4, letter: "g", label: "Base-of-the-Spine/Muladhara", orb: ["#ffffff", "#d3e6f4", "#9fc3df"],
    purification: "OM AIM NAMAHA", protection: "OM AIM NAMAHA", light: "AIM" },
];


// Each chakra drawn as a lotus in the chart's colours, with its petal count from the old texts
// (4, 6, 10, 12, 16, 2 and the thousand-petalled crown, suggested in rings).
const r2 = (n) => Number(n.toFixed(2));
function petal(r0, r1, w, a) {
  const l = r1 - r0;
  return `<path d="M0 ${r2(-r0)} C${r2(w)} ${r2(-r0 - l * .3)} ${r2(w * .7)} ${r2(-r1 + l * .22)} 0 ${r2(-r1)} C${r2(-w * .7)} ${r2(-r1 + l * .22)} ${r2(-w)} ${r2(-r0 - l * .3)} 0 ${r2(-r0)} Z" transform="rotate(${r2(a)})"/>`;
}
function ring(count, r0, r1, start = 0) {
  const w = Math.min((Math.PI * (r0 + r1)) / count * .55, (r1 - r0) * .55);
  let out = "";
  for (let i = 0; i < count; i++) out += petal(r0, r1, w, start + (360 / count) * i);
  return out;
}
// Each lotus is drawn once as a symbol (audit L10) and reused wherever it appears on the page.
function lotusSymbol(r) {
  const [light, mid, deep] = r.orb, id = `bjl-${r.key}`;
  const layers = r.petals === 1000
    ? [[36, 20, 50, 0, "b"], [30, 16, 41, 6, "a"], [22, 12, 31, 0, "b"], [14, 9, 21, 8, "a"]]
    : r.petals === 2
      ? [[2, 10, 50, 90, "b"], [8, 9, 24, 22.5, "a"]]
      : [[r.petals, 14, 50, r.petals === 4 ? 45 : 0, "b"], [r.petals, 11, 34, r.petals === 4 ? 0 : 180 / r.petals, "a"]];
  const petals = layers.map(([n, a, b, st, g]) => `<g fill="url(#${id}-${g})" stroke="${deep}" stroke-width=".8" stroke-opacity=".7">${ring(n, a, b, st)}</g>`).join("");
  return `<radialGradient id="${id}-b" cx="0" cy="0" r="52" gradientUnits="userSpaceOnUse"><stop offset=".2" stop-color="${light}"/><stop offset=".6" stop-color="${mid}"/><stop offset="1" stop-color="${deep}"/></radialGradient>
<radialGradient id="${id}-a" cx="0" cy="0" r="40" gradientUnits="userSpaceOnUse"><stop offset=".2" stop-color="#fffdf4"/><stop offset="1" stop-color="${mid}"/></radialGradient>
<radialGradient id="${id}-c"><stop offset="0" stop-color="#fffef8"/><stop offset=".55" stop-color="${light}"/><stop offset="1" stop-color="${mid}" stop-opacity="0"/></radialGradient>
<symbol id="${id}" viewBox="-52 -52 104 104"><circle r="50" fill="url(#${id}-c)" opacity=".35"/>${petals}<circle r="9" fill="url(#${id}-c)"/><circle r="4" fill="#fffef8"/></symbol>`;
}
const lotusSprite = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${BIJA.map(lotusSymbol).join("")}</defs></svg>`;
export function lotus(r, size = 70) {
  return `<svg class="bj-lotus" viewBox="-52 -52 104 104" width="${size}" height="${size}" aria-hidden="true" focusable="false"><use href="#bjl-${r.key}" x="-52" y="-52" width="104" height="104"/></svg>`;
}

const COLUMNS = [["purification", "Purification", "Balance"], ["protection", "Protection", "Perfection"], ["light", "Light", "Expansion"]];
const orbStyle = ([a, b, c]) => `background: radial-gradient(circle at 50% 45%, ${a} 0 14%, ${b} 46%, ${c} 100%)`;

export function bijaChart() {
  const rows = BIJA.map((r) => `<div class="bj-row">
<span class="bj-orb">${lotus(r, 70)}</span>
<p class="bj-label"><span>${r.letter}.</span> <em>${esc(r.label)}</em>${r.note ? ` <strong>${esc(r.note)}</strong>` : ""}</p>
${COLUMNS.map(([k, a, b]) => `<p class="bj-m bj-${k}"><span class="bj-mini">${a}</span>${esc(r[k])}</p>`).join("")}
</div>`).join("");
  return `${lotusSprite()}<figure class="bj-chart">
<h2 class="bj-title">Bija Mantras for Chakra Meditation</h2>
<div class="bj-head" aria-hidden="true"><span></span>${COLUMNS.map(([, a, b]) => `<p>${a}<br><em>${b}</em></p>`).join("")}</div>
${rows}
<figcaption class="fine">The chart from the book <em>Abundant Life</em>, in the tradition of the Ascended Master teachings of The Summit Lighthouse, shared by Samadhi and retyped for the site with the same words and order. The chakras are drawn as lotuses for SAMADHI LOVE, each with its number of petals.</figcaption>
</figure>`;
}

// The practice: the three rounds side by side (one column each), base at the top, crown at the bottom,
// inside a frame of the golden Om coin and the sign ॐ that slowly flows all the way around.
// Each line of the border: 6 golden Om coins counting the larger ones in the corners (4 between them). The Om stays still; a decorated gold rim spins slowly around each coin.
const coin = () => `<span class="bj-coin"><img src="/images/om-coin.png" width="40" height="40" alt=""></span>`;
const edge = (side) => `<div class="bj-edge bj-edge-${side}" aria-hidden="true"><div class="bj-set">${coin().repeat(4)}</div></div>`;
export function bijaPractice() {
  // Laid out like the body: crown at the top, base of the spine at the bottom. Steps are numbered from the base up.
  const heads = COLUMNS.map(([, a, b], n) => `<p class="bj-round" style="grid-column:${n + 1};grid-row:1">Round ${n + 1}<br>${a} · <em>${b}</em></p>`).join("");
  const cells = BIJA.map((r, row) => COLUMNS.map(([k], n) => `<p class="bj-cell" data-round="${n + 1}" data-step="${7 - row}" style="grid-column:${n + 1};grid-row:${row + 2}"><span class="bj-dot">${lotus(r, 20)}</span><span class="bj-step-m">${esc(r[k])}</span><span class="bj-step-c">${7 - row}. ${esc(r.label.split("/")[0])}</span><span class="bj-x">9×</span></p>`).join("")).join("");
  const arrows = COLUMNS.map((_, n) => `<p class="bj-up" style="grid-column:${n + 1};grid-row:9" aria-hidden="true">▲ start here, then go up</p>`).join("");
  const corners = ["tl", "tr", "br", "bl"].map((c) => `<span class="bj-corner bj-corner-${c}" aria-hidden="true"><img src="/images/om-coin.png" width="72" height="72" alt=""></span>`).join("");
  return `<div class="bj-frame">${edge("top")}${edge("right")}${edge("bottom")}${edge("left")}${corners}
<p class="bj-read">Each chakra sits where it is in the body: the crown at the top, the base of the spine at the bottom. <strong>Start at the bottom.</strong> Imagine the chakra glowing in its colour, say its tone 9 times, then go up to the next one, one by one, to the crown.</p>
<div class="bj-grid">${heads}${cells}${arrows}</div>
<p class="bj-read fine">Finish Round 1 at the crown, then begin Round 2 at the bottom again, then Round 3.</p></div>`;
}

const SEEDS = [
  ["OM / AUM", "ohm, or ah-oo-mm", "The first sound, the sound of creation. It holds all the others. See *OM: The First Sound*."],
  ["NAMAHA", "nah-mah-hah", "\"I bow\", \"salutations\". It closes a mantra with humility, offering the sound back to the Divine."],
  ["AIM", "aym (like \"I'm\")", "The seed of Saraswati, the Divine Mother as wisdom, learning, music and the sacred word."],
  ["HRIM", "hreem", "The seed of the Divine Mother of the worlds (Bhuvaneshvari): the light of the heart, purification and the opening of the soul."],
  ["SRIM / SHRIM", "shreem", "The seed of Lakshmi: abundance, beauty, grace and blessing in every part of life."],
  ["KLIM", "kleem", "The seed of attraction and divine love, linked with Krishna: the heart drawn to God, and good things drawn to the heart."],
  ["KRIM", "kreem", "The seed of Kali, the Mother of transformation, who cuts away what is old and false so the new can be born."],
  ["SOU HU", "so-hoo", "Close to *So'ham*, \"I am That\": the mantra the breath itself is said to sing, in on *So*, out on *Hum*."],
  ["GLOUM", "glowm", "Close to *Glaum*, the seed of Ganesha, the remover of obstacles: grounding, steadiness and a clear path."],
  ["VAM · RAM · YAM · HAM", "vahm · rahm · yahm · hahm", "The seed sounds of the elements: water (sacral), fire (solar plexus), air (heart) and ether (throat)."],
  ["CHAMUNDAYE VICHE", "chah-moon-dah-yay vee-chay", "From the mantra of the Divine Mother as Chamunda, who dissolves ignorance and fear. Together with AIM, HRIM and KLIM it calls on wisdom, light and love."],
];

const seedTable = `| Mantra | Say it | What it carries |
| --- | --- | --- |
${SEEDS.map(([m, s, w]) => `| **${m}** | ${s} | ${w} |`).join("\n")}`;

export const bijaPages = [
  { slug: "bija-mantras", tag: "Practice", title: "Bija Mantra for Chakra Purification",
    summary: "The seed sounds of the seven chakras in three columns, Purification, Protection and Light, and Samadhi's practice to cleanse and activate the chakras: nine times each, from the base to the crown, three rounds.",
    body: `*Bija* means "seed" in Sanskrit. A bija mantra is a single sacred sound, a seed that holds the power of a whole teaching, the way a small seed holds a whole tree. The traditions teach that each chakra answers to its own seed sounds, and that chanting them with love cleanses, balances and awakens the centres.

{{add-bija}}

## The practice: cleansing and activating the chakras
*This is the practice as Samadhi teaches it.*

Start at the **bottom of the left column**, at the base of the spine. **Imagine the chakra** glowing in its colour, **say its tone 9 times**, then **go up** to the next chakra, one by one, to the crown at the top. Then do the **middle column** the same way, from the bottom to the top. Then the **right column**. When all three are done, the chakras have been purified, protected and filled with light.

{{add-bija-steps}}

## How to begin
1. **Sit with a straight spine**, on a chair or a cushion, feet or legs resting on the earth. Close your eyes.
2. **Breathe slowly** a few times, and set your intention: to cleanse, balance and awaken your centres for the highest good.
3. **Place your attention on the chakra** you are chanting: the base of the spine, below the navel, the navel, the centre of the chest, the throat, between the eyebrows, the top of the head. You can picture its light, the colour of its orb on the chart.
4. **Chant each mantra 9 times**, aloud or in a soft voice. Let the sound vibrate in that centre. You can count on your fingers or on a string of beads.
5. **Move up** to the next chakra only when the nine are complete.
6. **At the end of the third round**, after the last AUM, sit in silence. The crown is the *Soundless Sound*: rest in it for a few minutes and feel the light in all seven centres.

**How long:** 3 rounds × 7 chakras × 9 = 189 recitations, about 20 to 30 minutes. If you have less time, do one round a day, or one column each morning.

**When:** in the morning, before meditation or prayer, or whenever you feel heavy or scattered. Keep a gentle rhythm; never force the breath or the voice.

## The seed sounds and what they carry
${seedTable}

## Vowel tones: the open sounds of the chakras
Alongside the seed sounds there is a gentler, older way to sing to the centres: **toning**, holding one open vowel for a whole breath. The sound healer **Jonathan Goldman** teaches that different vowel sounds naturally vibrate different parts of the body, and he gives each chakra its own vowel, rising from deep to high:

| Chakra | Vowel tone | Sounds like |
| --- | --- | --- |
| Crown | **EEE** | "me" |
| Third eye | **AYE** | "say" |
| Throat | **EYE** | "my" |
| Heart | **AH** | "father" |
| Solar plexus | **OH** | "go" |
| Sacral | **OOO** | "you" |
| Base of the spine | **UH** | "huh" |

**How to tone:** start at the base with a low, soft **UH**, about seven times, one long sound on each out-breath, and feel it in that centre. Then move up one chakra at a time, letting the voice rise a little higher with each vowel, to a light **EEE** at the crown. End in silence.

**Vowels and seeds together:** the vowels are open sounds that loosen and warm each centre; the seed sounds carry a sacred name and a direction. Many people tone the vowels first, then chant the bija mantras above.

*Other teachers give some chakras different vowels; this is the most widely used set, from Jonathan Goldman's work.*

## A little history
- **Seeds of sound, not inventions.** The traditions teach that the bija mantras were *heard*, not made up: ancient sages (*rishis*) and Tantric teachers received them in deep meditation and passed them down, teacher to student, for many centuries.
- **From the Vedas to Tantra.** They grew out of the old Vedic love of sacred sound, where **OM** comes first, and flowered in the Tantric traditions of India, roughly from the 5th to the 15th centuries, in Hindu Tantra and in the Esoteric Buddhism of Tibet (*Vajrayana*), which also holds many seed syllables.
- **Each seed holds a presence.** A bija is said to carry the very essence of a divine power, almost like its true name: **AIM** of Saraswati, **HRIM** of the Divine Mother of the worlds, **SHRIM** of Lakshmi, **KRIM** of Kali.
- **The seeds meet the chakras.** The best-known early map of the chakras with their seed sounds (LAM, VAM, RAM, YAM, HAM and OM) is the *Ṣaṭ-Cakra-Nirūpaṇa*, written in the 16th century by **Purnananda**, a yogi of Bengal (often dated 1577). In 1919 Arthur Avalon (Sir John Woodroffe) translated it into English as *The Serpent Power*, and from there the seed sounds of the chakras spread around the world.
- **Today.** Teachers of many paths, including the Ascended Master teachings of The Summit Lighthouse, where this chart comes from, have gathered these ancient seeds into new practices like the one on this page: the same old sounds, sung for purification, protection and light.

## The chart and the classic seeds
The chart follows the teaching of the book it comes from, and two things differ from the older yoga texts, so both are honoured here:
- **The colours.** The chart shows the chakras in the colours of the Ascended Master teachings of The Summit Lighthouse (a white base, a violet solar plexus, a pink heart, a golden-yellow crown). The pages of each chakra on this site use the rainbow colours of present-day yoga.
- **The base of the spine.** The chart gives **AIM** for the base, the seed of wisdom. The classic seed in the old Sanskrit texts is **LAM**, the seed of earth. Both may be used; this practice follows the chart.

## Samadhi's view
*This is Samadhi's own understanding.*

The seed sounds are keys. Said with love and attention, nine times each, they wash each centre clean, seal it in protection and fill it with light, from the base to the crown. Go slowly, listen to the silence after each sound, and let the light rise by itself.

## Explore the connection
- [OM: The First Sound](/teachings/om-the-first-sound): the sound that holds all the others.
- [The Seven Chakras](/teachings/the-seven-chakras): the seven centres and their jobs.
- [Purifying and Awakening the Chakras](/teachings/awakening-the-chakras): walking this path gently and safely.
- [Sacred Sound, Mantra and Frequency](/teachings/sacred-sound-mantra-and-frequency): sacred sound in every tradition.
- [The I AM Teachings](/teachings/the-i-am-teachings): the Presence of God within, from the same family of Ascended Master teachings.
- [Saint Germain and the Violet Flame](/teachings/saint-germain-and-the-violet-flame): the master of the violet flame.

## Sources

- The chart "Bija Mantras for Chakra Meditation", from the book *Abundant Life*, in the tradition of the Ascended Master teachings of The Summit Lighthouse; shared by Samadhi.
- Purnananda, *Ṣaṭ-Cakra-Nirūpaṇa* (16th century), translated by Arthur Avalon in *The Serpent Power* (1919), for the classic seed sounds of the chakras (LAM, VAM, RAM, YAM, HAM, OM).
- The *Devi Mahatmya* tradition, for the Navarna mantra of Chamunda (Om Aim Hrim Klim Chamundayai Vichche).
- Jonathan Goldman and Andi Goldman, *Chakra Frequencies: Tantra of Sound* (Destiny Books), for the vowel tones of the chakras (UH, OOO, OH, AH, EYE, AYE, EEE).
- *Encyclopaedia Britannica*, entry on bija mantra; Wikipedia, "Bījamantra", for the deity of each seed and their use in Vajrayana.
- The practice of nine repetitions in three rounds is Samadhi's own teaching.` },

  { slug: "om-the-first-sound", tag: "Practice", title: "OM: The First Sound",
    summary: "What OM is, the powers the traditions give it, why, when and where to chant it, and how: A-U-M and the silence after.",
    body: `{{add-wave}}

**OM** (also written **AUM**) is the most sacred sound of India, honoured in Hinduism, Buddhism, Jainism and Sikhism. The traditions teach that before anything was made, there was vibration, and that vibration is OM: **the first sound, the sound of creation itself**. It begins and ends the chanting of the Vedas, and it begins and ends the practice in *Bija Mantra for Chakra Purification*, at the crown.

## What OM is
- **Three sounds and a silence.** The *Mandukya Upanishad* teaches that OM is all that was, is and will be. Its three sounds, **A-U-M**, stand for waking, dreaming and deep sleep; the **silence after it** is the fourth state (*turiya*), pure awareness, the Self.
- **The Word.** Many seekers have seen in OM the same mystery as "In the beginning was the Word" (John 1:1). Paramahansa Yogananda taught that OM, the *Amen* and the *Amin* are one sound: the Holy Ghost, the vibration through which God creates.
- **The sound of the third eye.** In the chakra tradition, OM is the seed of the third eye (*Ajna*), and at the crown it becomes the *Soundless Sound*.

## Its powers, as the traditions teach
- **It calms and gathers the mind.** The long tone slows the breath, and the scattered mind comes home.
- **It purifies.** The vibration is said to wash the subtle body and the chakras, like water over stone.
- **It unites.** It joins body, breath and mind, and the little self to the great Self.
- **It opens the inner ear.** Meditators of many paths listen for OM within, the sound no hand strikes, and follow it toward God.
- **It blesses and protects.** OM is spoken at the start of prayers, holy readings and new beginnings, and the space where it is chanted is said to be blessed.

## Why chant it
To tune yourself to the Source. A string sounds clear when it is tuned to its note; the soul does the same with OM. Chant it to quiet the ego before meditation or prayer, to clear heavy feelings, to begin your day in peace, and to remember who you are.

## When
- **At sunrise and sunset**, the traditional holy hours.
- **At the start and end** of meditation, prayer, study or your Bija Mantra practice.
- **Before sleep**, to let the day go.
- **In moments of stress**: three slow OMs can change the whole mood of the mind.

## Where
- **A quiet, clean space**: an altar, a corner kept for prayer, a room with a candle.
- **In nature**: by the sea, under trees, on a hill at sunrise. Many like to face the **east**, where the light rises.
- **Anywhere, silently.** OM can be chanted in the heart, on a walk or at work, with no one hearing.

## How
1. **Sit tall**, spine straight, shoulders soft, eyes closed.
2. **Breathe in deeply**, filling the belly and the chest.
3. **Sound "Aaa"** from the belly, **"Ooo"** rising through the chest and throat, **"Mmm"** with the lips closed, humming in the head.
4. **Rest in the silence** that follows, as long as the sound itself. The silence is as sacred as the sound.
5. **Repeat** 3, 9 or 21 times, or 108 times on a string of beads, as the traditions do.


## OM to raise your vibration
*Added 14 December 2026, approved by Samadhi.*

The traditions teach that everything is vibration, and that each of us lives at a certain "pitch": heavy feelings like fear, anger and worry sit low, while love, peace and gratitude sit high. OM is chanted to **lift the whole being back to its highest note**. Because the sound starts in the belly and rises through the chest and throat to the head, many feel it as energy climbing upward, from the root of the body toward the crown. A few slow OMs before prayer, meditation or a hard conversation are a simple way to rise above a heavy mood and meet life from a higher place.

## OM and the power of divine energy
- **Sound as God.** The Indian teaching of *Nada Brahma*, "God is sound", holds that the Divine first showed itself as vibration. Chanting OM is joining that first vibration on purpose.
- **Waking the inner fire.** The yoga traditions teach that OM stirs *prana*, the life-force, and draws it up through the chakras to the third eye, where OM is the seed sound, and on to the crown.
- **Chant with intention.** The sound carries what the heart puts into it. Before you begin, hold a clear wish: peace, guidance, healing, or simply "Thy will be done". Then let OM carry it.
- **Become the instrument.** Feel the hum in your chest and skull. In that moment you are not only praying; you are vibrating with the prayer.

## OM for healing
The healing traditions use OM to bring body, mind and soul back into harmony: to settle a racing mind, soften grief and stress, and make room for the body's own healing power. See [Sound Healing: Frequencies and Tools](/teachings/sound-healing-frequencies-and-tools).

**What researchers have found so far.** Science has begun to look at OM, and the early findings point the same way as the traditions:
- In a small brain-scan study of 12 healthy volunteers (National Institute of Mental Health and Neurosciences, Bangalore, 2011), chanting OM aloud quieted the brain's emotional centres, including the amygdala, while a plain "ssss" sound did not. The researchers linked this to the vibration felt in the ears, which may stimulate the calming vagus nerve.
- Studies of heart-rate rhythm have found OM chanting linked with relaxation and a calmer nervous system.
- The closing **"Mmm"** is a hum, and humming has been measured to raise nitric oxide in the nose about fifteen times over quiet breathing (Karolinska Institute, 2002), which helps air move through the sinuses.

These are small, early studies, and OM is a companion to good care, never a replacement for a doctor.

## A short OM practice for energy and healing
1. **Sit tall** and close your eyes. Place one hand on your heart, or both hands open on your knees.
2. **Set your intention** in a few silent words: what you wish to heal, release or receive.
3. **Chant OM slowly** 9 or 21 times. Let "Aaa" fill the belly, "Ooo" the chest and throat, and "Mmm" the head.
4. **Feel the vibration** move upward with each round, like light rising through you.
5. **Rest in the silence** after the last OM for a few minutes. Breathe in through the nose, and receive.
6. **Give thanks**, and carry the stillness into your day.

## Samadhi's view
*This is Samadhi's own understanding.*

OM is the heartbeat of creation. When we chant it with love, we are not making a sound: we are joining the sound that already is, in everything. Begin and end every practice with it, and listen most of all to the silence after.

## Explore the connection
- [Bija Mantra for Chakra Purification](/teachings/bija-mantras): the seed sounds of the seven chakras.
- [Sacred Sound, Mantra and Frequency](/teachings/sacred-sound-mantra-and-frequency): sacred sound in every tradition.
- [The Power of Silence](/teachings/the-power-of-silence): the silence that sound comes from.

## Sources

- *Mandukya Upanishad*, on the three sounds of OM and the fourth state.
- John 1:1, King James Bible.
- Paramahansa Yogananda, [*Autobiography of a Yogi*](https://www.gutenberg.org/ebooks/7452) (1946), on OM and Amen.
- Arthur Avalon, *The Serpent Power* (1919), on OM as the seed of Ajna.
- B. G. Kalyani and others, "[Neurohemodynamic correlates of 'OM' chanting: a pilot fMRI study](https://pmc.ncbi.nlm.nih.gov/articles/PMC3099099/)", *International Journal of Yoga* 4(1), 2011.
- "[Immediate effects of OM chanting on heart rate variability](https://pmc.ncbi.nlm.nih.gov/articles/PMC9015091/)", *International Journal of Yoga* 15(1), 2022.
- E. Weitzberg and J. O. Lundberg, "[Humming greatly increases nasal nitric oxide](https://pubmed.ncbi.nlm.nih.gov/12119224/)", *American Journal of Respiratory and Critical Care Medicine* 166(2), 2002.` },
];
