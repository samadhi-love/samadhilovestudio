// Bija Mantras for Chakra Meditation (Samadhi, Dec 2 2026), in the Chakras tab.
// The chart is retyped from the page Samadhi shared from the book *Abundant Life*: same layout, same words,
// same order (crown at the top, base at the bottom) and the same three columns. The orbs are drawn for the site.
// Samadhi's practice: start at the bottom of the left column, say each mantra 9 times, up to the top;
// then the middle column the same way, then the right column.
// Also: OM: The First Sound (what, powers, why, when, where, how).

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// Top to bottom, as on the chart. [letter, chakra label, note under the label, colour of the orb, purification, protection, light]
export const BIJA = [
  { key: "crown", letter: "a", label: "Crown/Sahasrara", note: "Soundless Sound", orb: ["#fff3b0", "#f4d24a", "#d9b42a"],
    purification: "AUM", protection: "OM AIM HRIM SRIM KLIM SOU HU OM", light: "AUM" },
  { key: "third-eye", letter: "b", label: "Third Eye/Ajna", orb: ["#bff3f4", "#3aa9b8", "#1d7f90"],
    purification: "OM NAMAHA", protection: "OM KRIM NAMAHA", light: "SHRIM" },
  { key: "throat", letter: "c", label: "Throat/Vishuddha", orb: ["#d4ecff", "#3b8fdc", "#2566b8"],
    purification: "OM HAM NAMAHA", protection: "OM SOU HU NAMAHA", light: "SOU HU" },
  { key: "heart", letter: "d", label: "Heart/Anahata", orb: ["#fff0e0", "#f6b3c8", "#e488a8"],
    purification: "OM YAM NAMAHA", protection: "OM AIM HRIM KLIM CHAMUNDAYE VICHE", light: "KLIM" },
  { key: "solar-plexus", letter: "e", label: "Solar Plexus/Manipura", orb: ["#fff2c4", "#a77ad0", "#7a4fae"],
    purification: "OM RAM NAMAHA", protection: "OM SRIM NAMAHA", light: "HRIM" },
  { key: "sacral", letter: "f", label: "Seat-of-the-Soul/Svadhisthana", orb: ["#ffe6f6", "#b864bc", "#8d3e93"],
    purification: "OM VAM NAMAHA", protection: "OM HRIM NAMAHA", light: "GLOUM" },
  { key: "root", letter: "g", label: "Base-of-the-Spine/Muladhara", orb: ["#ffffff", "#d3e6f4", "#9fc3df"],
    purification: "OM AIM NAMAHA", protection: "OM AIM NAMAHA", light: "AIM" },
];

const COLUMNS = [["purification", "Purification", "Balance"], ["protection", "Protection", "Perfection"], ["light", "Light", "Expansion"]];
const orbStyle = ([a, b, c]) => `background: radial-gradient(circle at 50% 45%, ${a} 0 14%, ${b} 46%, ${c} 100%)`;

export function bijaChart() {
  const rows = BIJA.map((r) => `<div class="bj-row">
<span class="bj-orb" style="${orbStyle(r.orb)}" aria-hidden="true"></span>
<p class="bj-label"><span>${r.letter}.</span> <em>${esc(r.label)}</em>${r.note ? ` <strong>${esc(r.note)}</strong>` : ""}</p>
${COLUMNS.map(([k, a, b]) => `<p class="bj-m bj-${k}"><span class="bj-mini">${a}</span>${esc(r[k])}</p>`).join("")}
</div>`).join("");
  return `<figure class="bj-chart">
<h2 class="bj-title">Bija Mantras for Chakra Meditation</h2>
<div class="bj-head" aria-hidden="true"><span></span>${COLUMNS.map(([, a, b]) => `<p>${a}<br><em>${b}</em></p>`).join("")}</div>
${rows}
<figcaption class="fine">The chart from the book <em>Abundant Life</em>, shared by Samadhi and retyped for the site with the same words and order. The lights of the chakras are drawn for SAMADHI LOVE.</figcaption>
</figure>`;
}

// The practice, step by step: bottom of each column to the top, nine times each.
export function bijaPractice() {
  const up = [...BIJA].reverse();
  const round = ([k, a, b], n) => `<li class="bj-round"><p class="bj-round-t">Round ${n + 1}: ${a} · <em>${b}</em></p><ol class="bj-steps">${up.map((r) => `<li><span class="bj-dot" style="${orbStyle(r.orb)}" aria-hidden="true"></span><span class="bj-step-m">${esc(r[k])}</span><span class="bj-step-c">${esc(r.label.split("/")[0])}</span><span class="bj-x">9×</span></li>`).join("")}</ol></li>`;
  return `<ol class="bj-practice">${COLUMNS.map(round).join("")}</ol>`;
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
  { slug: "bija-mantras", tag: "Practice", title: "Bija Mantras",
    summary: "The seed sounds of the seven chakras in three columns, Purification, Protection and Light, and Samadhi's practice to cleanse and activate the chakras: nine times each, from the base to the crown, three rounds.",
    body: `*Bija* means "seed" in Sanskrit. A bija mantra is a single sacred sound, a seed that holds the power of a whole teaching, the way a small seed holds a whole tree. The traditions teach that each chakra answers to its own seed sounds, and that chanting them with love cleanses, balances and awakens the centres.

{{add-bija}}

## The practice: cleansing and activating the chakras
*This is the practice as Samadhi teaches it.*

Start at the **bottom of the left column** and say each mantra **9 times**, moving up one chakra at a time to the top. Then do the **middle column** the same way, from the bottom to the top. Then the **right column**. When all three are done, the chakras have been purified, protected and filled with light.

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

## The chart and the classic seeds
The chart follows the teaching of the book it comes from, and two things differ from the older yoga texts, so both are honoured here:
- **The colours.** The chart shows the chakras in the colours of the Ascended Master teaching (a white base, a violet solar plexus, a pink heart, a golden-yellow crown). The pages of each chakra on this site use the rainbow colours of present-day yoga.
- **The base of the spine.** The chart gives **AIM** for the base, the seed of wisdom. The classic seed in the old Sanskrit texts is **LAM**, the seed of earth. Both may be used; this practice follows the chart.

## Samadhi's view
*This is Samadhi's own understanding.*

The seed sounds are keys. Said with love and attention, nine times each, they wash each centre clean, seal it in protection and fill it with light, from the base to the crown. Go slowly, listen to the silence after each sound, and let the light rise by itself.

## Explore the connection
- [OM: The First Sound](/teachings/om-the-first-sound): the sound that holds all the others.
- [The Seven Chakras](/teachings/the-seven-chakras): the seven centres and their jobs.
- [Purifying and Awakening the Chakras](/teachings/awakening-the-chakras): walking this path gently and safely.
- [Sacred Sound, Mantra and Frequency](/teachings/sacred-sound-mantra-and-frequency): sacred sound in every tradition.

## Sources

- The chart "Bija Mantras for Chakra Meditation", from the book *Abundant Life*, shared by Samadhi.
- Arthur Avalon, *The Serpent Power* (1919), for the classic seed sounds of the chakras (LAM, VAM, RAM, YAM, HAM, OM).
- The *Devi Mahatmya* tradition, for the Navarna mantra of Chamunda (Om Aim Hrim Klim Chamundayai Vichche).
- The practice of nine repetitions in three rounds is Samadhi's own teaching.` },

  { slug: "om-the-first-sound", tag: "Practice", title: "OM: The First Sound",
    summary: "What OM is, the powers the traditions give it, why, when and where to chant it, and how: A-U-M and the silence after.",
    body: `{{add-wave}}

**OM** (also written **AUM**) is the most sacred sound of India, honoured in Hinduism, Buddhism, Jainism and Sikhism. The traditions teach that before anything was made, there was vibration, and that vibration is OM: **the first sound, the sound of creation itself**. It begins and ends the chanting of the Vedas, and it begins and ends the practice on the *Bija Mantras* chart, from the crown.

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

## Samadhi's view
*This is Samadhi's own understanding.*

OM is the heartbeat of creation. When we chant it with love, we are not making a sound: we are joining the sound that already is, in everything. Begin and end every practice with it, and listen most of all to the silence after.

## Explore the connection
- [Bija Mantras](/teachings/bija-mantras): the seed sounds of the seven chakras.
- [Sacred Sound, Mantra and Frequency](/teachings/sacred-sound-mantra-and-frequency): sacred sound in every tradition.
- [The Power of Silence](/teachings/the-power-of-silence): the silence that sound comes from.

## Sources

- *Mandukya Upanishad*, on the three sounds of OM and the fourth state.
- John 1:1, King James Bible.
- Paramahansa Yogananda, [*Autobiography of a Yogi*](https://www.gutenberg.org/ebooks/7452) (1946), on OM and Amen.
- Arthur Avalon, *The Serpent Power* (1919), on OM as the seed of Ajna.` },
];
