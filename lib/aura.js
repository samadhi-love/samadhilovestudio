// The Human Aura (Samadhi, Dec 6 2026): its own tab right after the Chakras.
// Samadhi's teaching: the aura has eighteen colours, black the lowest, and the colours rise and brighten as the soul learns.
// Built on the classic sources: C. W. Leadbeater, Man Visible and Invisible (1902, the colour key and the stages of growth);
// Swami Panchadasi, The Human Aura (1912, white and black as the two poles); Rudolf Steiner, Theosophy (1904);
// Kuthumi and Djwal Kul, The Human Aura (The Summit Lighthouse, 1991) and the Summit Lighthouse chakra colours.
// Samadhi's own view is labelled. Drawn pictures only (light and colour), nothing dark or frightening.

const A = [
  ["aura-the-light-around-every-soul", "The Light Around Us"],
  ["aura-the-eighteen-colours", "The Eighteen Colours"],
  ["aura-how-the-aura-brightens", "How the Aura Brightens"],
  ["aura-and-the-chakras", "The Aura and the Chakras"],
  ["aura-cleansing-protecting-brightening", "Cleansing and Protecting"],
  ["aura-learning-to-see-the-aura", "Learning to See It"],
  ["aura-the-layers-of-light", "The Layers of Light"],
  ["aura-when-auras-touch", "When Auras Touch"],
  ["aura-the-body-temple-of-light", "The Body, Temple of Light"],
];
const series = (n) => `*The Human Aura · ${n} of ${A.length}: ${A.map(([s, t]) => `[${t}](/teachings/${s})`).join(" · ")}*`;
const carry = (line) => `\n\n## Carry this with you\n*${line}*`;

// The eighteen colours, lowest to highest (Samadhi's ladder, from Leadbeater's colour key of 1902).
export const AURA_COLOURS = [
  ["Black", "#1b1622", "Hatred and malice: the absence of light, a cloud that hides the soul's own colours"],
  ["Lurid red", "#8e1c1c", "Craving of the senses, the body ruling the soul"],
  ["Scarlet flashes", "#d4252c", "Anger, flaring and fading"],
  ["Rust brown-red", "#8a4a2c", "Greed and the grasping hand"],
  ["Hard brown-grey", "#6e6257", "Selfishness, the closed heart"],
  ["Greenish brown", "#6b6a3a", "Jealousy"],
  ["Grey-green", "#7b8a72", "Deceit and cunning"],
  ["Leaden grey", "#6f747c", "Heavy sadness and depression"],
  ["Pale livid grey", "#a9adb4", "Fear"],
  ["Orange", "#e9852f", "Pride and ambition"],
  ["Muddy grey-blue", "#6d7f99", "Faith held in fear"],
  ["Golden yellow", "#f2c232", "The awakened mind and understanding"],
  ["Bright emerald", "#21a66b", "A quick, versatile and resourceful mind"],
  ["Apple green", "#8fd14f", "Strong life force and health"],
  ["Luminous blue-green", "#45c7b8", "Deep sympathy and compassion"],
  ["Crimson to rose", "#e8607e", "Love, turning unselfish"],
  ["Clear light blue", "#6fb5f2", "Devotion to a noble ideal"],
  ["Lilac-violet with golden stars", "#b49cf0", "Higher spirituality and pure aspiration"],
];

const fig = (svg, caption, label) => `<figure class="cross-hero">${svg.replace("<svg ", `<svg role="img" aria-label="${label}" `)}<figcaption class="fine">${caption}</figcaption></figure>`;
const stars = (n, w, h, seed) => Array.from({ length: n }, (_, i) => { const x = ((i * 97 + seed * 31) % w), y = ((i * 53 + seed * 17) % h); return `<circle cx="${x}" cy="${y}" r="${(i % 3) * 0.5 + 0.6}" fill="#fff" opacity="${0.2 + (i % 4) * 0.12}"/>`; }).join("");

// A seated meditator inside the egg of light, ringed by the colour rays of the seven chakras.
function auraEgg() {
  const rings = [["#fff7e8", 300], ["#ffd84d", 280], ["#3fbf7f", 262], ["#4d8ef0", 244], ["#f29cc0", 226], ["#a05fd6", 208], ["#b48cff", 190], ["#ffffff", 172]];
  const body = `<g fill="#20183a" opacity=".92"><circle cx="360" cy="185" r="26"/><path d="M360 214c-34 0-52 22-56 58l-6 52c-36 6-70 20-70 38 0 16 40 22 132 22s132-6 132-22c0-18-34-32-70-38l-6-52c-4-36-22-58-56-58z"/></g>`;
  const centres = [["#ffffff", 352], ["#a05fd6", 326], ["#9b59d0", 296], ["#f29cc0", 264], ["#4d8ef0", 226], ["#3fbf7f", 184], ["#ffd84d", 150]].map(([c, y]) => `<circle cx="360" cy="${y}" r="7" fill="${c}"/><circle cx="360" cy="${y}" r="14" fill="${c}" opacity=".25"/>`).join("");
  const svg = `<svg viewBox="0 0 720 460" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="au-bg" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="#2a1f52"/><stop offset="1" stop-color="#0e0a20"/></radialGradient></defs><rect width="720" height="460" fill="url(#au-bg)"/>${stars(70, 720, 460, 3)}
${rings.map(([c, r], i) => `<ellipse cx="360" cy="262" rx="${r * 0.62}" ry="${r * 0.72}" fill="${c}" opacity="${0.07 + i * 0.015}"/>`).join("")}
<ellipse cx="360" cy="262" rx="186" ry="216" fill="none" stroke="#f2d48a" stroke-width="1.5" opacity=".7"/>${body}${centres}</svg>`;
  return fig(svg, "The egg of light. In the Ascended Master teaching, rings of colour from each chakra spread through the aura, all encircled by the rays of the heart. Drawn for SAMADHI LOVE.", "A seated meditator inside an egg-shaped field of soft coloured light, with the seven chakras glowing along the spine");
}

// The ladder of eighteen colours, from black at the foot to lilac with golden stars, and the white light above.
function auraLadder() {
  const rowH = 30, top = 92, x0 = 40, sw = 64;
  const rows = [...AURA_COLOURS].reverse().map(([name, hex, meaning], i) => {
    const y = top + i * rowH, n = AURA_COLOURS.length - i;
    const starsOn = n === 18 ? [0, 1, 2].map((k) => `<circle cx="${x0 + 18 + k * 14}" cy="${y + 8 + (k % 2) * 8}" r="2.2" fill="#ffe08a"/>`).join("") : "";
    return `<text x="${x0 - 10}" y="${y + 19}" text-anchor="end" font-size="12" fill="#cfc6e6">${n}</text><rect x="${x0}" y="${y + 3}" width="${sw}" height="${rowH - 6}" rx="6" fill="${hex}" stroke="#ffffff" stroke-opacity=".25"/>${starsOn}<text x="${x0 + sw + 16}" y="${y + 19}" font-size="14" font-weight="600" fill="#f6efdd">${name}</text><text x="${x0 + sw + 250}" y="${y + 19}" font-size="13" fill="#cfc6e6">${meaning.replace(/:.*/, "")}</text>`;
  }).join("");
  const h = top + AURA_COLOURS.length * rowH + 30;
  const svg = `<svg viewBox="0 0 720 ${h}" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="${h}" fill="#140f2a"/><defs><linearGradient id="au-up" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#ffffff" stop-opacity=".9"/></linearGradient></defs>
<rect x="${x0}" y="22" width="${sw}" height="52" rx="10" fill="#fffdf4"/><text x="${x0 + sw + 16}" y="44" font-size="15" font-weight="700" fill="#fff3c4">Beyond the eighteen: the white light</text><text x="${x0 + sw + 16}" y="64" font-size="13" fill="#cfc6e6">Pure Spirit, and the sun-gold and rainbow light of the masters</text>
<path d="M${x0 - 26} ${h - 24}V30" stroke="url(#au-up)" stroke-width="3"/><path d="M${x0 - 32} 40l6-12 6 12z" fill="#fff"/>${rows}</svg>`;
  return fig(svg, "The ladder of the aura, as Samadhi teaches it: eighteen colours from black at the foot to lilac-violet with golden stars, and the white light beyond. Colours follow C. W. Leadbeater's key of 1902. Drawn for SAMADHI LOVE.", "A ladder of eighteen colour bars from black at the bottom to lilac with golden stars at the top, with white light above");
}

// Five eggs of light growing larger and brighter: the soul's growth as the classic sources describe it.
function auraStages() {
  const st = [
    ["Clouded", 64, [["#8e1c1c", .35], ["#6e6257", .35], ["#1b1622", .25]], "Dark clouds, red flashes"],
    ["Awakening", 74, [["#e9852f", .3], ["#f2c232", .25], ["#7b8a72", .25]], "Pride and mind mix"],
    ["Seeking", 84, [["#f2c232", .3], ["#4d8ef0", .3], ["#e8607e", .25]], "Mind, devotion, love"],
    ["Developed", 94, [["#8f6fe0", .4], ["#6fb5f2", .3], ["#b49cf0", .45]], "Violet with golden stars"],
    ["Master", 104, [["#fff7e8", .55], ["#ffd84d", .4], ["#b49cf0", .3]], "Sun-like, all colours"],
  ];
  const parts = st.map(([name, r, cols, line], i) => {
    const cx = 76 + i * 136;
    const layers = cols.map(([c, o], k) => `<ellipse cx="${cx}" cy="170" rx="${r * 0.62 - k * 6}" ry="${r * 0.82 - k * 6}" fill="${c}" opacity="${o}"/>`).join("");
    const crown = i >= 3 ? Array.from({ length: i === 4 ? 9 : 5 }, (_, k) => `<circle cx="${cx - 24 + k * (i === 4 ? 6 : 12)}" cy="${170 - r * 0.82 - 6 - (k % 2) * 4}" r="2" fill="#ffe08a"/>`).join("") : "";
    const glow = i === 4 ? `<ellipse cx="${cx}" cy="170" rx="${r * 0.8}" ry="${r}" fill="#fff3c4" opacity=".12"/>` : "";
    return `${glow}${layers}<ellipse cx="${cx}" cy="170" rx="${r * 0.62}" ry="${r * 0.82}" fill="none" stroke="#f2d48a" stroke-opacity="${0.2 + i * 0.18}" stroke-dasharray="${i ? "" : "3 4"}"/>${crown}<circle cx="${cx}" cy="170" r="${4 + i * 2}" fill="#fff8e1" opacity="${0.35 + i * 0.15}"/><text x="${cx}" y="292" text-anchor="middle" font-size="14" font-weight="700" fill="#f6efdd">${name}</text><text x="${cx}" y="312" text-anchor="middle" font-size="12" fill="#cfc6e6">${line}</text>`;
  }).join("");
  const svg = `<svg viewBox="0 0 720 340" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="340" fill="#140f2a"/>${stars(50, 720, 340, 7)}<path d="M40 40H680" stroke="#f2d48a" stroke-opacity=".25"/><text x="40" y="30" font-size="13" fill="#cfc6e6">As the soul learns and loves, the aura grows larger, clearer and brighter</text>${parts}</svg>`;
  return fig(svg, "The aura from a clouded beginning to the sun-like light of a master, after C. W. Leadbeater's descriptions in Man Visible and Invisible (1902). Drawn for SAMADHI LOVE.", "Five eggs of light in a row growing larger and brighter, from cloudy red and grey to radiant white and gold");
}

export function auraArt(key) {
  return { "aura-egg": auraEgg, "aura-ladder": auraLadder, "aura-stages": auraStages }[key]?.() || "";
}

const ladderList = AURA_COLOURS.map(([name, , meaning], i) => `${i + 1}. **${name}:** ${meaning}.`).join("\n");

export const aura = [
  { slug: "aura-the-light-around-every-soul", tag: "The Human Aura · 1", title: "The Human Aura: The Light Around Every Soul",
    summary: "What the aura is: the egg of living light around every person, seen by mystics in every age as the halo of the saints, described by the Theosophists, Rudolf Steiner and the Ascended Masters, and shaped every moment by what we think, feel and love.",
    body: `${series(1)}

{{lesson-photo-aura-rainbow-egg}}

{{aura-egg}}

Every soul shines. Around each of us, the mystics teach, there is a field of living light called the **aura**: a cloud of colour shaped like an egg, reaching out about an arm's length from the body. It is the soul's own light made visible to inner sight, and it changes with every thought and feeling.

## An ancient knowing
The word *aura* comes from the Greek for "breeze" or "breath". Long before the word, the sages knew the light it names:
- **Egypt** spoke of the *ka*, the living double and life force of every person.
- **India** taught *prana*, the breath of life that fills the body and shines beyond it, and the subtle body (*sukshma sharira*) seen by "divine sight".
- **China** taught *qi*, the vital energy that flows through and around the body.
- **Greece** spoke of *pneuma*, breath and spirit, and the Neoplatonists of a body of light between spirit and matter.
- **Paracelsus** (1493–1541) taught that the vital force is not shut up inside us but radiates within and around us "like a luminous sphere" (in Franz Hartmann's translation, 1891).

## Seen in every age
- **The halo of the saints.** Christian painters drew a circle of gold around the heads of Jesus, Mary and the saints, and sometimes a whole body of light called the *mandorla*. Moses came down from Mount Sinai and "the skin of his face shone" (Exodus 34:29).
- **The light of the Buddha.** In Buddhist and Hindu art, a ring of flame or light, the *prabhamandala*, surrounds the Buddha and the gods.
- **"Light upon light".** The Qur'an speaks of God as "the Light of the heavens and the earth" (24:35), and the Sufis teach that the polished heart shines with that light.
- **The light of the face of Jesus.** At the Transfiguration on the mountain, "his face did shine as the sun, and his raiment was white as the light" (Matthew 17:2). The Eastern Orthodox monks of the Hesychast tradition teach that this uncreated light of Mount Tabor can be seen by the pure in heart in deep prayer.
- **The light that runs before the faithful.** The Qur'an describes the believers on the Last Day, "their light shining forth before them and on their right hands" (Qur'an 57:12).
- **The six rays of the Buddha.** Theravada tradition teaches that when the Buddha attained enlightenment, rays of six colours shone from his body: blue from his hair, yellow from his skin, red from his flesh, white from his bones and teeth, orange from his palms, heels and lips, and a sixth ray of all of them shining together. These six colours are the bands of the Buddhist flag, first raised in Sri Lanka in 1885 and adopted as the flag of Buddhists worldwide by the World Fellowship of Buddhists at its first conference in 1950.
- **The rainbow body.** Tibetan Buddhism tells of great masters whose bodies dissolved into light at death, leaving only hair and nails behind: the *jalü*, or "rainbow body".
- **The garment of light.** The Zohar, the great book of the Kabbalah, teaches that Adam and Eve were first clothed in "garments of light", and that each soul weaves itself a garment of light from its good deeds in this life, which it wears in the world to come (Zohar 2:229b).
- **The protective qi.** Chinese medicine speaks of *wei qi*, the "defensive qi" that flows at the surface of the body, guarding it against wind and cold, strong by day and drawing inward at night.
- **The Theosophists.** In *Man Visible and Invisible* (1902), the clairvoyant **C. W. Leadbeater** painted the aura of many kinds of people, from the clouded beginner to the radiant master, and gave a key to what each colour means.
- **Rudolf Steiner** described the aura in *Theosophy* (1904) as a cloud of colour, "somewhat egg-shaped", around the person, in which the most varied tones "ebb and flow" with every feeling and thought, and which differs with each soul's temperament and stage of growth.
- **Swami Panchadasi** (the pen name of William Walker Atkinson), in *The Human Aura* (1912), taught that white is Pure Spirit, "the positive pole of Being", and black its opposite, with all the colours of the mind and heart in between.
- **Edgar Cayce**, the American seer, wrote only one book with his own hand: *Auras: An Essay on the Meaning of Colors* (1945), finished in the last weeks of his life, on what the colours around people reveal of their health and character.
- **The Ascended Masters.** In *The Human Aura* (The Summit Lighthouse), Kuthumi and Djwal Kul teach how to purify, strengthen, expand and protect the aura, and how it is fed by the seven chakras.

## What the aura shows
The traditions agree on three things:
- **It is alive.** The colours shift from moment to moment. A burst of anger flashes red; a moment of love floods it with rose.
- **It keeps a record.** What we feel and think again and again settles into lasting colours. Each time we choose love over anger, the light grows a little stronger.
- **It grows with the soul.** The more we learn, love and serve, the larger, clearer and brighter it becomes. See [How the Aura Brightens as the Soul Grows](/teachings/aura-how-the-aura-brightens).

## What instruments can and cannot see
Science has measured real, faint fields around the living body: warmth, the electrical fields of the heart and brain, and an extremely faint light given off by living cells, called *biophotons*, far too dim for the eye. In 2009, Japanese scientists photographed this light with an ultra-sensitive camera: **the human body literally glimmers.** The glow is about a thousand times too faint for our eyes, brightest on the face and cheeks, and it rises and falls with the rhythm of the day, lowest in the morning and highest in the late afternoon (Kobayashi and colleagues, 2009). And in a 2006 study, people who had meditated for many years gave off *less* of this light than others, which the researchers linked to calmer, cleaner cell chemistry with fewer harmful free radicals (Van Wijk and colleagues, 2006). The coloured aura itself is known through inner sight, not through instruments. That is why the traditions call it a teaching of the soul.

## The layers of light
Many teachers describe the aura in layers, each finer than the last: the **health aura** close to the skin, the **emotional** (astral) layer, the **mental** layer, and the finer **spiritual** layers that reach toward the Higher Self. The seven chakras are the doorways through which these layers draw their light. See [The Aura and the Chakras](/teachings/aura-and-the-chakras).

## Samadhi's view
*The aura is the soul's garment of light. No one can hide behind words, because the aura speaks first. When we meet someone and feel peace or unease before a word is spoken, we are reading their light, and they are reading ours. Keep your light clean and kind, and it will speak well of you.*

## Sources
- C. W. Leadbeater, *Man Visible and Invisible* (1902), chapters on the colours and their meaning.
- Rudolf Steiner, *Theosophy* (1904), "Thought-forms and the Human Aura".
- Swami Panchadasi, *The Human Aura: Astral Colors and Thought Forms* (1912).
- Franz Hartmann, *The Life of Paracelsus and the Substance of His Teachings* (1887, 2nd ed. 1891), on the vital force; Walter J. Kilner, *The Human Atmosphere* (1911).
- Kuthumi and Djwal Kul, *The Human Aura: How to Activate and Energize Your Aura and Chakras* (Summit University Press).
- Exodus 34:29 and Matthew 17:2 (King James Bible); Qur'an 24:35 and 57:12 (Pickthall, *The Meaning of the Glorious Koran*, 1930).
- The six rays of the Buddha: [The Buddhist flag](https://www.samyeinstitute.org/wiki/buddhist-flag/), Samye Institute; Mingun Sayadaw, *The Great Chronicle of Buddhas*; [The International Buddhist Flag](https://www.nalanda.org.my/?p=1874), Nalanda Buddhist Society.
- Zohar 2:229b, on the garments of light.
- Edgar Cayce, *Auras: An Essay on the Meaning of Colors* (A.R.E. Press, 1945).
- M. Kobayashi, D. Kikuchi and H. Okamura, [Imaging of Ultraweak Spontaneous Photon Emission from Human Body Displaying Diurnal Rhythm](https://pmc.ncbi.nlm.nih.gov/articles/PMC2707605/), *PLoS ONE* 4(7): e6256 (2009).
- E. P. A. Van Wijk, H. Koch, S. Bosman and R. Van Wijk, "Anatomic characterization of human ultra-weak photon emission in practitioners of Transcendental Meditation and control subjects", *Journal of Alternative and Complementary Medicine* 12(1): 31–38 (2006).${carry("You are already shining. Every kind thought adds to your light.")}` },

  { slug: "aura-the-eighteen-colours", tag: "The Human Aura · 2", title: "The Eighteen Colours of the Aura",
    summary: "Samadhi's ladder of the aura: eighteen colours from black, the lowest, to lilac-violet with golden stars, each with its meaning, and the white light beyond. Built on C. W. Leadbeater's colour key of 1902, with how to read clear and muddy shades.",
    body: `${series(2)}

Samadhi teaches that the aura holds **eighteen colours**. **Black is the lowest**, and the colours rise toward the light as the soul grows. Leadbeater's key of 1902 named more than twenty shades; the ladder below gathers them into eighteen steps, from the foot to the top.

{{aura-ladder}}

## The ladder, from the lowest to the highest
${ladderList}

**Beyond the eighteen** is the **white light** of Pure Spirit, and the sun-gold and rainbow, like mother-of-pearl, that Leadbeater saw around the masters.

## Three keys for reading the colours
- **Clear or muddy.** A clear, bright colour shows the quality at its best; a muddy or dull one shows it mixed with self-interest. Clear blue is devotion to a high ideal; muddy blue is faith held in fear. Golden yellow is the awakened mind; dull yellow is cleverness used for self.
- **Lasting or passing.** A flash of scarlet is a passing anger. A colour that stays, day after day, shows the soul's habit.
- **Where it sits.** Leadbeater wrote that the colours of the higher qualities "are always to be found near the head", and that the heavier ones gather lower down. As the soul grows, the higher colours spread through the whole egg.

## The colours modern readers name
Today's aura readers add some colours of their own. They fit on the ladder like this:
- **White:** purity, clarity and Spirit, the light beyond the eighteen.
- **Gold:** wisdom and divine inspiration, the sun-light of the masters.
- **Silver:** intuition and receptivity.
- **Rainbow:** many gifts at once; Leadbeater saw the rainbow, like mother-of-pearl, around the highest souls.
- **Indigo** and **turquoise:** inner sight, and the healing heart.
- **Pink** and **magenta:** tenderness, and bold creative love.

Readers do not all agree on every colour, and that is natural: the same light can be seen through many eyes.

## Black is not a sentence
Black is the lowest colour because it is **the absence of light**, not a colour of its own. Leadbeater saw it as "thick black clouds" of hatred and malice. Panchadasi called it "the negative pole of Being", the opposite of Pure Spirit. Some readers also see dark patches as plain exhaustion, or as a soul pulling inward to rest and protect itself. A cloud can pass. If black or grey feels close to you today, ask gently: what feels heavy, and what rest, space or support would help? Every soul with a dark cloud still has its own colours beneath it, waiting to shine again, and no soul is ever lost.

## Samadhi's view
*The more we learn, the more the colours shift upward. A person who once flashed red at every insult can become, over years of inner work, a person whose aura is rose and blue. That is the whole path in one picture: from the black cloud to the golden stars.*

## Sources
- C. W. Leadbeater, *Man Visible and Invisible* (1902), chapter 13, "Colours and Their Meaning", and its colour plate (chapter numbers differ slightly between editions).
- Annie Besant and C. W. Leadbeater, [*Thought-Forms*](https://www.gutenberg.org/files/16269/16269-h/16269-h.htm) (1901), "The Meaning of the Colours".
- Swami Panchadasi, *The Human Aura* (1912), "Key to the Astral Colors".
- The ladder of eighteen and its order are Samadhi's teaching.${carry("Notice the colour of your thoughts today, and lift one of them a step higher.")}` },

  { slug: "aura-how-the-aura-brightens", tag: "The Human Aura · 3", title: "How the Aura Brightens as the Soul Grows",
    summary: "The aura from its clouded beginning to the sun-like light of a master: how anger, pride and fear give way to mind, devotion and love, then to violet with golden stars, and why every good quality we build is kept forever.",
    body: `${series(3)}

{{aura-stages}}

The aura is not fixed. In *Man Visible and Invisible*, Leadbeater painted the same egg of light at every stage of a soul's growth. As we learn, the aura becomes **larger, brighter and clearer in outline**, and its colours climb the ladder.

## The stages
1. **The clouded beginning.** The outline is blurred. Heavy reds, browns and greys fill the lower part: craving, greed, selfishness, anger that "would evidently blaze out" at a small provocation. The higher colours are only faint.
2. **The ordinary person.** The outline becomes more regular. Some yellow of the mind, some rose of love and some blue of devotion appear, but red and grey still rise easily, and the higher body of light is "still less than half filled".
3. **The seeker.** One quality leads. In the devotional soul, blue is strong; in the thinking soul, golden yellow shines, though an orange cone of pride may rise through it. The colours begin to settle into clear bands.
4. **The developed soul.** Pride, anger and selfishness have gone. The whole egg fills with clear colour, and "the pure violet with the golden stars" spreads through it. A crown of bright sparks rises above the head. The emotions now reflect the higher mind instead of ruling it.
5. **The master.** The light becomes "much larger" and shines like the sun, in great shells of colour with living light pouring outward. Around the highest souls, Leadbeater saw all the colours of the rainbow play like mother-of-pearl.

## Why the light never goes backward for long
Leadbeater taught a hopeful law: **every good quality we build is stored in the soul's higher body and kept**, while what is low "is comparatively impermanent". A dark mood can cloud the aura for a day, but the love, wisdom and devotion we have earned stay with us, life after life. Every time we resist a passion, it becomes a little easier the next time.

## Samadhi's view
*This is why learning matters. Each teaching we truly live, not only read, moves a colour up the ladder. The colours shift as we shift. Nobody climbs in one day, and nobody is too far down to begin.*

## Sources
- C. W. Leadbeater, *Man Visible and Invisible* (1902), the chapters from "Early Stages of Man's Development" to "The Causal Body of the Adept".${carry("Every good quality you build is yours forever. Build one more today.")}` },

  { slug: "aura-and-the-chakras", tag: "The Human Aura · 4", title: "The Aura and the Chakras",
    summary: "How the seven chakras feed the aura: the chakra colours in the familiar rainbow system and in the Ascended Master teaching of The Summit Lighthouse, the rings of colour each centre sends out, and how a balanced chakra shows in a bright aura.",
    body: `${series(4)}

The chakras are the wheels of light along the spine; the aura is the field of light they fill. When a chakra spins freely, its colour flows into the aura bright and clear. When it is blocked, the matching colour in the aura grows dim or muddy.

## Two ways of seeing the colours
Teachers give the chakras different colours. Both systems are honoured here.

| Chakra | Rainbow system (modern yoga) | Ascended Master teaching (The Summit Lighthouse) | Petals |
| --- | --- | --- | --- |
| Crown | Violet | Yellow | 972 |
| Third eye | Indigo | Green | 96 |
| Throat | Blue | Blue | 16 |
| Heart | Green | Pink | 12 |
| Solar plexus | Yellow | Purple flecked with gold | 10 |
| Seat of the soul (sacral) | Orange | Violet | 6 |
| Base of the spine | Red | White | 4 |

The **rainbow system** spread through modern yoga in the 20th century and is the one most people know. The **Ascended Master teaching** gives each chakra the colour of its ray, the flame the masters teach us to meditate on. The petal counts are those of the Summit Lighthouse chart: 4 at the base and 6 at the seat of the soul, as in the old yoga texts, and 972 at the crown, the "thousand-petalled lotus".

## The rings of the heart
In the Ascended Master teaching, "the entire aura is encircled by the rings that emanate from the heart", and within the aura each of the other chakras sends out its own **concentric rings** of colour. A loving heart therefore gives the whole aura its shape and protection.

## How each chakra shows in the aura
- **Base:** steadiness and purity, or fear and heaviness when blocked.
- **Seat of the soul:** joy, creativity and freedom.
- **Solar plexus:** peace and right action, or anger when disturbed.
- **Heart:** love and compassion; it holds the whole aura together.
- **Throat:** truth and the power of the spoken word.
- **Third eye:** clear inner sight and wholeness.
- **Crown:** illumination and wisdom.

To work with each centre, see [The Seven Chakras](/teachings/the-seven-chakras), [Purifying and Awakening the Chakras](/teachings/awakening-the-chakras) and the [Bija Mantras](/teachings/bija-mantras).

## Sources
- The Summit Lighthouse, "Seven Chakras, Your Sacred Energy Centers" (chakra colours, petals and the rings of the heart).
- Kuthumi and Djwal Kul, *The Human Aura* (Summit University Press).
- C. W. Leadbeater, *The Chakras* (1927).${carry("Love from the heart is the outer ring of your aura. Keep it bright, and it keeps you safe.")}` },

  { slug: "aura-cleansing-protecting-brightening", tag: "The Human Aura · 5", title: "Cleansing, Protecting and Brightening the Aura",
    summary: "Simple daily ways to clear the aura and lift its colours: light and breath, prayer and mantra, the violet flame and the tube of light, water, salt and nature, music, kind words and good company, and guarding the light we have gained.",
    body: `${series(5)}

The aura picks up the weather of our days. Crowds, arguments, fear and fatigue can cloud it. These simple practices, from many traditions, help clear it, protect it and lift its colours.

## Clear it
- **Light and breath.** Sit quietly. Breathe in, and see white light pour down from above through the crown, filling the whole egg of light. Breathe out, and let every grey cloud dissolve. See [Conscious Breathing](/teachings/conscious-breathing).
- **The violet flame.** In the Ascended Master teaching, the violet flame of Saint Germain transmutes heavy energy into light. Visualise violet fire around you while you pray or give its mantras. See [Saint Germain and the Violet Flame](/teachings/saint-germain-and-the-violet-flame).
- **Water and salt.** A bath with sea salt, or simply washing hands and face with intention, is used in many traditions to wash off what is not ours.
- **Nature.** Sunlight, trees, the sea and bare feet on the earth refresh the aura. See [Breathing in Nature](/teachings/breathing-in-nature).

## Protect it
- **The tube of light.** In the Ascended Master teaching, we call a cylinder of white light down from the Higher Self around the body, like a wall of light, before the day begins.
- **Prayer and the Names of God.** Every tradition has words of protection: a psalm, the Lord's Prayer, the opening of the Qur'an, a mantra. Say the words your heart knows.
- **Guard what you take in.** Angry voices, cruel images and gossip leave marks. Choose what you watch, read and listen to. See [Boundaries and Spiritual Protection](/teachings/boundaries-and-spiritual-protection).

## Lift its colours
- **Love on purpose.** Each act of kindness pours rose into the aura.
- **Learn and practise.** Study fills it with gold; devotion fills it with blue.
- **Music and sound.** Uplifting music, chanting and the sound OM tune the whole field. See [OM: The First Sound](/teachings/om-the-first-sound).
- **Forgive.** Resentment is one of the heaviest clouds. Forgiveness lifts it at once. See [The Power of Forgiveness](/teachings/the-power-of-forgiveness).
- **Keep good company.** Auras touch. Time with kind and peaceful people brightens our own.

## Samadhi's view
*Clean your aura the way you wash your body: every day, with love and without fear. You do not need to see the colours to make them brighter. Live higher, and they will follow.*

## Sources
- Kuthumi and Djwal Kul, *The Human Aura* (Summit University Press), on purifying and protecting the aura.
- The Summit Lighthouse, teachings on the violet flame and the tube of light.
- C. W. Leadbeater, *Man Visible and Invisible* (1902), on how habits of feeling shape the aura.${carry("Each morning, wrap yourself in light. Each evening, let the day's clouds go.")}` },

  { slug: "aura-learning-to-see-the-aura", tag: "The Human Aura · 6", title: "Learning to See the Aura",
    summary: "Gentle exercises the teachers give for sensing and seeing the aura: the soft gaze, your own hand against a white wall, the mirror and a friend, plants and trees, and feeling the field with your hands. Plus what aura photographs really show.",
    body: `${series(6)}

Most of us feel the aura long before we see it: the peace around a kind person, the heaviness in a room after an argument. The teachers say inner sight can be trained, slowly and with patience.

## Prepare
- Choose **soft, even light**, never harsh or bright.
- Use a **plain white or pale background**.
- **Relax.** Breathe slowly for a minute or two. Strain closes the inner eye; ease opens it.

## Five gentle exercises
1. **The soft gaze.** Let your eyes go slightly out of focus, as if looking *through* things. The edges of what you see matter more than the centre.
2. **Your own hand.** Hold one hand at arm's length against the white wall, fingers apart. Gaze softly at the space between and around the fingers for 30 to 60 seconds. Many people first see a thin, pale outline, like a mist.
3. **The mirror.** Sit before a mirror with a plain wall behind you. Rest your soft gaze on your forehead, and notice the space around your head and shoulders.
4. **A friend.** Ask a friend to stand before a pale wall. Look softly at the space beside their head. Ask them to think of something they love, then something that worries them, and notice whether anything shifts.
5. **Plants and trees.** Gaze softly at a tree against the open sky at dawn or dusk. Living things are good teachers.

## Feeling with the hands
Rub your palms together, then hold them a few inches apart and slowly move them closer and farther. Many people feel warmth, tingling or a gentle pressure. Practise feeling the space around your own body in the same way.

## What aura photographs show
Aura cameras usually read the skin through **sensors under your hands**, and a computer then paints colours around the photo. They can be fun, but they are a picture made by a machine, not a photograph of the aura itself. The truest reading comes from the heart and inner sight.

## Samadhi's view
*Do not chase colours. Seeing the aura is a gift that grows with purity of heart. Practise gently, live kindly, and the inner eye opens in its own time.*

## Sources
- Common exercises taught across aura-reading traditions; Ted Andrews, *How to See and Read the Aura* (Llewellyn).
- AuraPhoto, "How aura photography works" (hand sensors and software).${carry("Look softly, live kindly. The light shows itself to gentle eyes.")}` },
  { slug: "aura-the-layers-of-light", tag: "The Human Aura · 7", title: "The Layers of Light: The Subtle Bodies Within the Aura",
    summary: "The aura is not one cloud but layers of finer and finer light: the five sheaths (koshas) of the Upanishads, the health aura and the subtle bodies of the Theosophists, Rudolf Steiner's four members, and the modern map of seven layers, side by side.",
    body: `${series(7)}

The teachers agree that the aura has **layers**, each finer than the one before, like the skins of an onion or the rings of light around a candle flame. They name them differently, but they point to the same truth: we are much more than the body we see.

## The five sheaths of the Upanishads
The oldest map comes from India. The **Taittiriya Upanishad** (2.1 to 2.5) teaches that the Self is wrapped in five sheaths (*koshas*), from the outermost to the innermost:
1. **Annamaya kosha:** the sheath of food, the physical body.
2. **Pranamaya kosha:** the sheath of the life force, the breath and *prana* that fill and surround the body.
3. **Manomaya kosha:** the sheath of the mind and the senses, where feelings and thoughts move.
4. **Vijnanamaya kosha:** the sheath of wisdom and discernment, the knowing that sees clearly.
5. **Anandamaya kosha:** the sheath of bliss, closest to the Self.

Behind all five shines the **Atman**, the true Self, which is none of the sheaths and gives light to them all. Vedanta groups the sheaths into three bodies: the **gross body** (the food sheath), the **subtle body** (the life, mind and wisdom sheaths) and the **causal body** (the bliss sheath). See [The Vital Life Force](/teachings/the-vital-life-force).

## The bodies of the Theosophists
In *Man Visible and Invisible* (1902), **C. W. Leadbeater** described the vehicles of the soul:
- **The etheric double**, the living counterpart of the physical body, and around it the **health aura**: fine rays that stand out straight from the skin when a person is strong and well, and droop when they are tired or ill.
- **The astral body**, the body of feeling and desire, where the bright and muddy colours of the emotions flash and settle.
- **The mental body**, the body of thought.
- **The causal body**, the soul's lasting body of light, which keeps every good quality we have built, life after life. See [How the Aura Brightens as the Soul Grows](/teachings/aura-how-the-aura-brightens).

## Rudolf Steiner's four members
In *Theosophy* (1904), **Rudolf Steiner** taught that the human being has a **physical body**, a **life body** (the etheric body, which builds and keeps the body alive), a **soul body** (the astral body of feelings and desires) and the **I**, the eternal spirit that works through all three. The aura he saw is the soul and spirit shining out around the physical form.

## The modern map of seven layers
Many modern healers describe **seven layers**, each linked to one of the seven chakras, from the etheric layer close to the skin to the outermost layer that holds the soul's whole pattern. The best known is **Barbara Ann Brennan**'s *Hands of Light* (1987).

## The same truth in many maps
| Tradition | The densest | The life force | Feeling and mind | The soul's own light |
| --- | --- | --- | --- | --- |
| The Upanishads | Food sheath | Life-force sheath | Mind and wisdom sheaths | Bliss sheath, and the Self beyond |
| Theosophy | Physical body | Etheric double and health aura | Astral and mental bodies | Causal body |
| Rudolf Steiner | Physical body | Life (etheric) body | Soul (astral) body | The I |

The names differ; the ladder is the same. **We are light within light within light, and the innermost light is the Self.**

## Sources
- *Taittiriya Upanishad* 2.1–2.5, the five sheaths (A. Mahadeva Sastri's translation, 1903).
- C. W. Leadbeater, *Man Visible and Invisible* (1902), the chapters "Man's Vehicles", "The Counterpart" and "The Health-Aura".
- Rudolf Steiner, *Theosophy* (1904), "The Essential Nature of Man".
- Barbara Ann Brennan, *Hands of Light: A Guide to Healing Through the Human Energy Field* (1987).${carry("You are not only a body. You are light within light, and the deepest light is God's.")}` },

  { slug: "aura-when-auras-touch", tag: "The Human Aura · 8", title: "When Auras Touch: People, Places and Holy Ground",
    summary: "How our light meets the light of others: why some people lift us and others drain us, the blessing that the traditions say rests on holy people and places (baraka, darshan, the Shekhinah), the healing that flowed from Jesus' garment and Peter's shadow, and how to share your light without losing it.",
    body: `${series(8)}

No aura lives alone. Every day our light meets the light of others: at home, at work, in a crowd, in a temple. The traditions teach that these meetings are real exchanges.

## Why some people lift us and others drain us
- Rudolf Steiner taught that the feelings of others "ray out" from them as light, and that a thought "streams out" from one person and flows to another (*Theosophy*, 1904).
- In *Thought-Forms* (1901), Annie Besant and C. W. Leadbeater taught that every loving or helpful thought takes form and travels to the one it is sent to, and that a steady, kind thought can surround a friend like a shield.
- Psychologists call one part of this **emotional contagion**: without knowing it, we catch the moods of the people around us through their faces, voices and posture (Hatfield, Cacioppo and Rapson, *Emotional Contagion*, 1994).

This is why time with a peaceful person calms us, and an hour in an angry room can leave us tired for the rest of the day.

## The blessing on holy people
- **The garment of Jesus.** A woman who had been ill for twelve years touched the hem of his garment and was healed, and "Jesus, immediately knowing in himself that virtue had gone out of him", turned and asked who had touched him (Mark 5:25–34).
- **The shadow of Peter.** The people of Jerusalem laid the sick in the streets "that at the least the shadow of Peter passing by might overshadow some of them" (Acts 5:15).
- **Baraka.** In Islam and Sufism, *baraka* is the blessing of God that can rest on a holy person, a saint's resting place or a sacred object, and flow to those who come near with respect.
- **Darshan.** In Hinduism, *darshan* means "seeing": to stand in the presence of a saint or a holy image, to see and be seen by the holy, is itself a blessing.

## The light of holy places
- **The Shekhinah.** In Judaism, the *Shekhinah* is the indwelling presence of God, which rested on the Tabernacle and the Temple, and which the sages taught rests wherever people study and pray together.
- **Pilgrimage.** Every faith has its places of light, where centuries of prayer seem to have soaked into the stones. People feel peace there before a word is spoken. See [Pilgrimage](/teachings/pilgrimage) and [Sacred Lands](/library?tab=sacred-lands).
- **Your own home** carries the light of what is done in it. Prayer, music, kindness and order fill it with light; quarrels leave a heaviness that cleaning, prayer and fresh air help to clear.

## Sharing light without losing it
- **Give from the overflow, not the last drop.** Help others, but rest, pray and refill your own light. See [Cleansing, Protecting and Brightening the Aura](/teachings/aura-cleansing-protecting-brightening).
- **Choose your company kindly.** Spend time with people who lift you; meet hard people with calm and clear boundaries.
- **Bless before you enter.** Before a meeting, a hospital visit or a crowd, a short prayer or the tube of light keeps your field steady.
- **Leave every place brighter.** A kind word, a smile, a silent blessing: each one adds light to the room and to the people in it.

## Sources
- Mark 5:25–34 and Acts 5:15 (King James Bible).
- Rudolf Steiner, *Theosophy* (1904), "Thought-forms and the Human Aura".
- Annie Besant and C. W. Leadbeater, [*Thought-Forms*](https://www.gutenberg.org/files/16269/16269-h/16269-h.htm) (1901), "Helpful Thoughts".
- Elaine Hatfield, John T. Cacioppo and Richard L. Rapson, *Emotional Contagion* (Cambridge University Press, 1994).
- On *baraka*, *darshan* and the *Shekhinah*: Diana L. Eck, *Darśan: Seeing the Divine Image in India* (1981); the Talmud, Berakhot 6a, on the Shekhinah with those who study and pray together.${carry("Wherever you go, carry light in and leave light behind.")}` },
  { slug: "aura-the-body-temple-of-light", tag: "The Human Aura · 9", title: "The Body, Temple of Light: Movement, Clean Food and Nature",
    summary: "The aura shines through a living body. Why the body must be used and kept active, with exercise, work and play; why clean, natural food matters and processed foods and meats harm us; and why the woods, parks, rivers and beaches refill our light.",
    body: `${series(9)}

The aura is the soul's light, but it shines **through a living body**. The first of the five sheaths is the body of food (see [The Layers of Light](/teachings/aura-the-layers-of-light)), and Leadbeater saw the **health aura** standing out bright and straight around a strong, well person, and drooping around a tired or sick one. Care for the body is care for the light.

## A body that is used stays bright
The body was made to move: to walk, carry, climb, dance, swim and work. A body that sits all day grows heavy, and the mind and mood grow heavy with it.
- **Move every day.** Walk, stretch, garden, take the stairs, play with children, dance in the kitchen. Small movement all day is better than none.
- **Make it stronger.** Work out: carry, lift, push, climb, so the muscles and bones stay strong as the years pass.
- **Raise the heartbeat.** Brisk walking, cycling, swimming, running or sport, until the breath deepens and the body warms.
- **Stretch and breathe.** Yoga, tai chi and qigong join movement with breath and stillness. See [Breathwork Practice](/library?tab=breathwork) and [Yoga and Kriya](/library?tab=yoga-kriya).
- **Use the body in service.** Real work with the hands, helping a neighbour, carrying for someone who cannot: the body grows strong and the heart grows bright at the same time.

The World Health Organization teaches that regular physical activity lowers the risk of heart disease, stroke, type 2 diabetes and some cancers, and helps with depression and anxiety. The sages knew it too: the Buddha walked from town to town and taught walking meditation; Jesus walked the roads of Galilee and climbed the mountain to pray (Luke 6:12); and the Prophet Muhammad raced on foot with his wife Aisha: she won the first race, and he won a later one (Sunan Abu Dawud 2578).

## Clean food, clean light
What we eat becomes our body, and the traditions teach that it also feeds our energy.
- **Eat what grows.** Fruit, vegetables, grains, beans, nuts, seeds, herbs and clean water: food as close as possible to the way God made it.
- **Stay away from processed foods.** Packaged foods full of sugar, white flour, salt, oils and chemicals have been linked by large studies to heart disease, diabetes and depression. See [Processed Foods and Meats](/teachings/processed-foods-and-meats) and [The Three Whites](/teachings/the-three-whites).
- **Stay away from processed meats.** In 2015 the World Health Organization's cancer agency classified processed meats (such as bacon, ham, hot dogs and sausages) as a cause of bowel cancer in people, and red meat as a probable cause.
- **The test of Daniel.** In the court of Babylon, Daniel and his friends asked for "pulse to eat, and water to drink" instead of the king's rich meat and wine, and after ten days "their countenances appeared fairer and fatter in flesh" than all who ate the king's food (Daniel 1:12–15).
- **Eat with gratitude and without excess.** Bless the food, eat slowly, and stop before you are full. See [Food Is Energy](/teachings/food-is-energy).

## Stay close to nature
Nature is the great cleanser of the aura. **Woods and forests, parks and gardens, rivers and lakes, beaches and the open sea, mountains and the open sky** all wash away the heaviness of crowded rooms and screens.
- In Japan, time spent quietly in the forest is called *shinrin-yoku*, "forest bathing". Studies there found that a walk in the forest lowered the stress hormone cortisol, the pulse and blood pressure more than the same walk in the city (Park and colleagues, 2010).
- Walk barefoot on grass or sand, breathe the sea air, sit under a tree, watch the sunrise. See [Breathing in Nature](/teachings/breathing-in-nature).
- Bring nature home: open the windows, keep plants, eat outside when you can.

## Samadhi's view
*The body is the temple the soul lives in, so keep it clean, strong and moving. What we eat carries energy: food grown with care, and animals raised with love and respect, carry a better energy than food made in factories, in fear and in chemicals. Get outside, into the woods, the parks and the beaches, and let nature wash your light every week.*

## Care
If you have a health condition, are pregnant, or are starting exercise after a long rest, begin gently and ask your doctor what is right for your body.

## Sources
- World Health Organization, "Physical activity" (fact sheet).
- International Agency for Research on Cancer, *IARC Monographs* volume 114, on the carcinogenicity of red and processed meat (2015).
- M. M. Lane and colleagues, "Ultra-processed food exposure and adverse health outcomes", *BMJ* 384: e077310 (2024).
- B. J. Park, Y. Tsunetsugu, T. Kasetani, T. Kagawa and Y. Miyazaki, "The physiological effects of Shinrin-yoku (taking in the forest atmosphere or forest bathing)", *Environmental Health and Preventive Medicine* 15: 18–26 (2010).
- Daniel 1:12–15 and Luke 6:12 (King James Bible); Sunan Abu Dawud 2578.
- C. W. Leadbeater, *Man Visible and Invisible* (1902), "The Health-Aura". See also [The Body as a Sacred Vessel](/teachings/the-body-as-a-sacred-vessel).${carry("Move your body, eat what grows, and go where the trees are. Your light will thank you.")}` },
];
