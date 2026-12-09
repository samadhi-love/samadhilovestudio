// Crystals and Sacred Stones (Samadhi, Dec 8 2026): its own tab in Life Force, Body and Healing, beside Healing and Energy.
// Built from the article Samadhi shared ("Crystals Through the Ages") and checked research. Every page keeps three
// kinds of knowing apart: what history documents, what physics measures, and what spiritual practice believes.
// Checked Dec 2026: Penn Museum, Ur Online (Royal Cemetery of Ur); the Met, "Egyptian Amulets"; mask of Tutankhamun
// (gold, lapis lazuli, carnelian, obsidian, turquoise, glass; c. 1323 BCE; Egyptian Museum, Cairo); UNESCO, Archaeological
// Ruins of Liangzhu City (c. 3300–2300 BCE); jade mask of K'inich Janaab' Pakal (683 CE, Palenque, about 200 jade
// pieces, eyes of shell and obsidian; Museo Nacional de Antropología) and the Red Queen's malachite mask (the Met);
// Theophrastus, On Stones (Caley & Richards 1956: the earliest surviving scientific work on minerals); Pliny the Elder,
// Natural History book 37 (AD 77–79); Hildegard of Bingen, Physica book IV (12th c.; Throop translation 1998);
// navaratna and the navagraha (Garuda Purana); Exodus 28:17–21 and Revelation 21:19–20 (KJV); Genesis 28:18–22;
// Joshua 4; Sahih al-Bukhari 1597 (Umar and the Black Stone); Britannica, Piezoelectricity (Curie brothers, 1880);
// GIA Gem Encyclopedia (citrine, tiger's eye, moonstone, selenite and gypsum, fluorite, jade, tourmaline);
// C. French et al., Goldsmiths, University of London (crystals and suggestion: real quartz and glass fakes felt the same).

const S = [
  ["crystals-and-sacred-stones", "Why Stones Hold Meaning"],
  ["crystals-through-the-ages", "Through the Ages"],
  ["crystal-energy-what-it-means", "Crystal Energy"],
  ["crystals-healing-and-the-spirit", "Healing and the Spirit"],
  ["fourteen-sacred-stones", "Fourteen Stones"],
  ["a-crystal-ritual-and-caring-for-stones", "A Ritual and Their Care"],
];
const series = (n) => `*Crystals and Sacred Stones · ${n} of ${S.length}: ${S.map(([s, t]) => `[${t}](/teachings/${s})`).join(" · ")}*`;
const carry = (line) => `\n\n## Carry this with you\n*${line}*`;
const KINDS = `> **How to read this series.** Three kinds of knowing are kept apart on every page. **History** tells what people really did with stones, from the finds and the old books. **The physical stone** is what a mineralogist can measure: what it is made of, its hardness, its care. **Spiritual meaning** is what people believe and feel; it is precious, and it is belief, held with respect, not proven fact.`;

// ---------- The fourteen stones (popular meanings are modern lore and vary by teacher) ----------
export const STONES = [
  { id: "clear-quartz", name: "Clear Quartz", colors: ["#f8fbff", "#d6e4f2", "#9fb6cc"],
    is: "Quartz (silicon dioxide), clear to milky; hardness 7. Often sold as a six-sided point.",
    means: "Clarity and intention; called a 'master' stone in modern practice.", chakra: "Crown",
    use: "Keep a piece where you write down your priorities.", care: "Hard and easy to care for; rinse and dry." },
  { id: "amethyst", name: "Amethyst", colors: ["#e3c8ff", "#9b59d0", "#5b2a8a"],
    is: "Purple quartz; the colour comes from iron and natural radiation. Often sold in clusters and geodes.",
    means: "Calm, sobriety and reflection. The Greek name *amethystos* means 'not drunk'.", chakra: "Third eye and crown",
    use: "Make it the focal point of an evening meditation.", care: "Its purple can fade in strong sunlight." },
  { id: "rose-quartz", name: "Rose Quartz", colors: ["#ffe1ea", "#f4a7bd", "#c96f8c"],
    is: "Pale pink quartz, usually cloudy and polished.",
    means: "Compassion, love and self-kindness.", chakra: "Heart",
    use: "Hold it while writing a kind answer to something you regret.", care: "Can pale in strong sunlight." },
  { id: "citrine", name: "Citrine", colors: ["#fff2b8", "#f3b934", "#b5700f"],
    is: "Yellow to orange quartz. Much of the citrine sold is heated amethyst; natural citrine is rarer and paler.",
    means: "Confidence, warmth and optimism.", chakra: "Solar plexus",
    use: "Keep it beside the notebook where you track your goals.", care: "Keep out of long strong sunlight." },
  { id: "smoky-quartz", name: "Smoky Quartz", colors: ["#e7ddd2", "#8b7462", "#3e3129"],
    is: "Translucent grey to brown quartz, coloured by natural radiation.",
    means: "Grounding and steadiness.", chakra: "Root",
    use: "Feel its weight in your palm during a quiet pause.", care: "Hard; rinse and dry." },
  { id: "carnelian", name: "Carnelian", colors: ["#ffd3b0", "#e2662b", "#8c2c10"],
    is: "Orange to reddish-brown chalcedony, a fine-grained quartz. Used in seals and beads since ancient times.",
    means: "Courage, vitality and creativity.", chakra: "Sacral",
    use: "Let it remind you to begin a creative project today.", care: "Hard; rinse and dry." },
  { id: "tigers-eye", name: "Tiger's Eye", colors: ["#f6d48a", "#b87a22", "#4f2e0c"],
    is: "Golden-brown quartz with fine fibres inside that make a band of light glide across the stone as it turns.",
    means: "Focus, courage and confidence.", chakra: "Solar plexus",
    use: "Set it on your desk before work that needs concentration.", care: "Hard; rinse and dry." },
  { id: "lapis-lazuli", name: "Lapis Lazuli", colors: ["#9db8ff", "#2643a8", "#0f1b5c"],
    is: "A deep blue rock, mostly lazurite, often flecked with golden pyrite and white calcite; hardness about 5.5.",
    means: "Wisdom, truth and honest speech; the blue of the night sky in Egypt and Mesopotamia.", chakra: "Throat and third eye",
    use: "Set it beside a journal kept for reflection.", care: "Softer; keep it away from soaking and harsh cleaners." },
  { id: "jade", name: "Jade", colors: ["#d8f5dd", "#4fa56a", "#1d5a34"],
    is: "A name for two different minerals, jadeite and nephrite; green, white and other colours. Very tough.",
    means: "Harmony, virtue and good fortune; honoured for thousands of years in China and Mesoamerica.", chakra: "Heart",
    use: "Wear it, or learn the story behind a carved piece.", care: "Tough; wipe clean." },
  { id: "black-tourmaline", name: "Black Tourmaline", colors: ["#9a9a9a", "#3a3a3a", "#0d0d0d"],
    is: "Schorl: opaque black crystals with lengthwise ridges; hardness about 7. Warmed or pressed, it builds an electric charge.",
    means: "Protection and healthy boundaries.", chakra: "Root",
    use: "Let it remind you of a boundary you want to keep.", care: "Hard but can split along its length; handle gently." },
  { id: "obsidian", name: "Obsidian", colors: ["#7c7c86", "#25252b", "#050507"],
    is: "Natural volcanic glass, not a crystal; glossy and usually black. Breaks with razor-sharp edges.",
    means: "Self-examination and facing the shadow.", chakra: "Root",
    use: "Choose a polished piece for a place of reflection.", care: "Raw edges are sharp; can chip if dropped." },
  { id: "selenite", name: "Selenite", colors: ["#ffffff", "#ece6d8", "#c7bda6"],
    is: "Clear to silky gypsum. Many white wands sold as selenite are satin spar, another form of gypsum. Hardness 2: very soft.",
    means: "Peace, light and renewal.", chakra: "Crown",
    use: "Display it in a dry place as a quiet sign of peace.", care: "Keep it dry; water damages it, and it scratches easily." },
  { id: "fluorite", name: "Fluorite", colors: ["#d9f7ef", "#7fc7b8", "#6b4fa6"],
    is: "Calcium fluoride, often purple, green or banded, sometimes in perfect cubes; hardness 4.",
    means: "Order, clear thinking and concentration.", chakra: "Third eye",
    use: "Set a piece near the place where you study.", care: "Soft and brittle; can fade in sunlight." },
  { id: "moonstone", name: "Moonstone", colors: ["#f3f6ff", "#c6d3f2", "#8ea0cf"],
    is: "Feldspar with a soft blue-white glow that floats across the stone as it moves.",
    means: "Intuition, the feminine and new beginnings.", chakra: "Sacral and third eye",
    use: "Use it as a prompt to reflect at the start of each new month.", care: "Fairly soft; avoid knocks and heat." },
];

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const md = (t) => esc(t).replace(/\*([^*]+)\*/g, "<em>$1</em>");
function gem(s) {
  const [l, m, d] = s.colors, id = "g-" + s.id;
  return `<svg class="crystal-gem" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${l}"/><stop offset=".55" stop-color="${m}"/><stop offset="1" stop-color="${d}"/></linearGradient></defs>
<path d="M60 8 92 30 100 72 60 112 20 72 28 30Z" fill="url(#${id})" stroke="#e9c46a" stroke-width="2"/>
<path d="M60 8 60 112M28 30 92 30 60 58 28 30M20 72 60 58 100 72" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/>
<path d="M60 8 92 30 60 58Z" fill="rgba(255,255,255,.25)"/></svg>`;
}
function card(s) {
  return `<article class="crystal-card" id="stone-${s.id}">${gem(s)}<h3 class="crystal-name">${esc(s.name)}</h3>
<dl class="crystal-facts"><dt>The stone</dt><dd>${md(s.is)}</dd><dt>Spiritual meaning <small>(popular)</small></dt><dd>${md(s.means)}</dd><dt>Chakra <small>(modern)</small></dt><dd>${esc(s.chakra)}</dd><dt>One way to use it</dt><dd>${md(s.use)}</dd><dt>Care</dt><dd>${md(s.care)}</dd></dl></article>`;
}

const TIMELINE = [
  ["c. 3300–2300 BCE", "China, Liangzhu", "Jade carved into <em>cong</em> tubes and <em>bi</em> discs and laid in burials of the powerful."],
  ["c. 2600–2500 BCE", "Mesopotamia, Ur", "Lapis lazuli brought from far Afghanistan and carnelian worked into the jewels of the Royal Cemetery."],
  ["c. 1323 BCE", "Egypt", "Tutankhamun's gold mask, inlaid with lapis lazuli, carnelian, turquoise and obsidian; amulets and heart scarabs for the journey after death."],
  ["The Torah", "Ancient Israel", "Twelve stones on the High Priest's breastplate, one for each tribe (Exodus 28)."],
  ["c. 315 BCE", "Greece", "Theophrastus writes <em>On Stones</em>, the oldest surviving scientific book about minerals."],
  ["AD 77–79", "Rome", "Pliny the Elder gathers the gem-lore of his world in book 37 of his <em>Natural History</em>."],
  ["683 CE", "The Maya, Palenque", "King Pakal is buried in a mask of about 200 pieces of jade."],
  ["c. 900–1150 CE", "Ancestral Puebloans", "Tens of thousands of turquoise pieces gathered at Chaco Canyon."],
  ["11th–12th c.", "Medieval scholars", "Al-Biruni's book on gems; Marbod's <em>Book of Stones</em>; Hildegard of Bingen's book of healing stones."],
  ["1880", "France", "Pierre and Jacques Curie discover that pressed quartz makes electricity."],
  ["1927–1969", "The modern world", "Quartz keeps time: first quartz clock (1927), first quartz wristwatch (1969)."],
  ["1970s–today", "Modern crystal practice", "Crystal healing, chakra stones and crystal grids spread worldwide."],
];
function timeline() {
  return `<ol class="crystal-timeline" aria-label="Stones through the ages">${TIMELINE.map(([when, who, what]) => `<li><span class="ct-when">${when}</span><span class="ct-who">${who}</span><span class="ct-what">${what}</span></li>`).join("")}</ol>`;
}

export function crystalArt(k) {
  if (k === "crystal-grid") return `<div class="crystal-grid">${STONES.map(card).join("")}</div>`;
  if (k === "crystal-timeline") return timeline();
  const s = STONES.find((x) => "crystal-" + x.id === k);
  return s ? `<div class="crystal-grid crystal-grid-one">${card(s)}</div>` : "";
}

// ---------- The teachings ----------
export const crystals = [
  { slug: "crystals-and-sacred-stones", tag: "Crystals and Sacred Stones · 1", title: "Crystals and Sacred Stones: Why People Give Stones Meaning",
    summary: "A blue stone in an Egyptian mask, a jade disc in a Chinese tomb, a piece of quartz held in meditation: why people in every age have given stones meaning, the stones of the Bible and the Kaaba, and how to hold their spiritual meaning with honesty and respect.",
    body: `${series(1)}

A blue stone in a pharaoh's golden mask, a jade disc in a Chinese burial, a piece of quartz held during meditation: all show the same thing. **People give stones meaning.** That meaning can come from their colour, their rarity, the skill of the hands that shaped them, a religious practice, or a personal memory. A stone can be a reminder of an intention, an object of devotion, a gift from someone we loved, or simply something beautiful to hold.

${KINDS}

## Why stones?
Stones are the oldest things most of us will ever hold. A piece of quartz may have formed millions of years before any human walked the Earth. It does not wither or rot. It catches light. It is cool in the hand and warms slowly with the body. For people across time, this made stones natural signs of what lasts: of eternity, of faithfulness, of the gods.

## Stones in the holy books
- **Jacob's stone (Genesis 28:18–22).** After his dream of the ladder to heaven, Jacob set up the stone he had slept on as a pillar, poured oil on it, and said: *"this stone, which I have set for a pillar, shall be God's house."* The stone became a **witness to an encounter with God**.
- **The twelve stones of the Jordan (Joshua 4).** When Israel crossed the river, twelve stones were set up so that the children would one day ask, *"What mean ye by these stones?"* Stones as **memory**.
- **The High Priest's breastplate (Exodus 28:17–21)** carried twelve precious stones, one engraved with the name of each tribe, worn over the heart before God.
- **The New Jerusalem (Revelation 21:19–20)** is pictured with walls founded on twelve precious stones: jasper, sapphire, chalcedony, emerald and more.
- **The Black Stone of the Kaaba.** Muslims kiss or salute it during the pilgrimage, following the Prophet. Yet the second caliph, Umar, said to it: *"I know that you are a stone and can neither benefit nor harm. Had I not seen the Prophet kissing you, I would not have kissed you"* (Sahih al-Bukhari 1597). His words hold the balance this series keeps: **the stone is honoured for what it points to, not worshipped for itself.**

## The way this path sees stones
In the teaching of this site, all of creation comes from the one Source, and stones are part of that creation. The medieval mystic **Hildegard of Bingen** saw the same green life-force, her *viriditas*, moving through plants, animals and stones alike. A crystal on an altar can be a **doorway for attention**: a place where the eye rests, the breath slows and the heart turns toward God. The light it seems to hold is a picture of the light within you. The stone does not replace prayer, effort or care. It reminds you of them.

## In this series
1. **Why stones hold meaning** (this page).
2. [Through the ages](/teachings/crystals-through-the-ages): how the ancient civilizations used stones, with a timeline.
3. [Crystal energy](/teachings/crystal-energy-what-it-means): what physics measures and what spiritual practice means.
4. [Healing and the spirit](/teachings/crystals-healing-and-the-spirit): benefits, limits and the connection to spirit.
5. [Fourteen stones](/teachings/fourteen-sacred-stones): the best-known crystals, card by card.
6. [A ritual and their care](/teachings/a-crystal-ritual-and-caring-for-stones): a five-minute crystal practice, and keeping stones safely.

## Sources
- *The Holy Bible*, King James Version: Genesis 28:18–22; Joshua 4; Exodus 28:17–21; Revelation 21:19–20.
- *Sahih al-Bukhari*, hadith 1597 (Umar and the Black Stone).
- Hildegard of Bingen, *Physica*, book IV, trans. Priscilla Throop (Healing Arts Press, 1998).${carry("A stone is a doorway for my attention: I honour what it points to, the light of the One who made it and me.")}` },

  { slug: "crystals-through-the-ages", tag: "Crystals and Sacred Stones · 2", title: "Crystals Through the Ages: How the Ancient Civilizations Used Stones",
    summary: "From the lapis of Ur and the jade of Liangzhu to Tutankhamun's mask, the High Priest's breastplate, Theophrastus and Pliny, King Pakal's jade mask, the turquoise of Chaco Canyon, Hildegard's healing stones, India's nine planetary gems and the quartz in your watch: a timeline of stones and the people who treasured them.",
    body: `${series(2)}

${KINDS}

{{crystal-timeline}}

## Mesopotamia: the lapis of Ur
At the **Royal Cemetery of Ur**, in the third millennium BCE (about 2600–2500 BCE), artisans worked **lapis lazuli, carnelian** and gold into headdresses, necklaces and the famous lyres. The lapis came from the mountains of **Badakhshan, in today's Afghanistan**, some 2,000 kilometres away. The finds show how valuable coloured stones were in craft, trade and the display of rank, and how far people would carry them.

## Egypt: amulets for this life and the next
Egyptians used stones in jewellery, **amulets** and funerary art. A scarab or an eye of Horus could carry protective or religious meaning; the **shape and the words inscribed on it** often mattered as much as the stone. A **heart scarab** was laid on the chest of the dead with a spell from the *Book of the Dead*, asking the heart not to speak against its owner at the judgement. **Tutankhamun's gold mask** (about 1323 BCE) is inlaid with **lapis lazuli, carnelian, turquoise and obsidian** and coloured glass. Egyptian texts describe the gods as having hair of lapis lazuli: the deep blue of the night sky.

## China: the virtue of jade
In the **Liangzhu culture** (about 3300–2300 BCE), craftspeople carved jade into ***cong***, tubes square outside and round inside, and ***bi***, flat discs with a hole, found in the graves of the powerful. They are linked with ritual and rank; their exact first meaning is still debated. Later, Confucian teaching compared the noble person's virtue to jade: smooth, warm, firm and honest. Han-dynasty princes were even buried in suits of jade plates, in the hope it would preserve the body.

## Israel: the breastplate of judgement
The High Priest wore over his heart a breastplate with **twelve precious stones in four rows**, each engraved with the name of a tribe of Israel (**Exodus 28:17–21**). The exact identity of some stones is uncertain today, because ancient names do not always match modern ones.

## India: the nine gems of the planets
In India's astrological tradition, the ***navaratna*** (nine gems) pairs a stone with each of the nine heavenly influences, the ***navagraha***: **ruby** for the Sun, **pearl** for the Moon, **red coral** for Mars, **emerald** for Mercury, **yellow sapphire** for Jupiter, **diamond** for Venus, **blue sapphire** for Saturn, and **hessonite** and **cat's eye** for the two lunar nodes. The list is set out in texts such as the *Garuda Purana*, and gems are still chosen today according to a person's birth chart.

## Greece and Rome: engraved gems and the first books on stones
Greeks and Romans carved **engraved gems** used as seals, ornaments and sometimes amulets; some bear words or images for protection or healing. Around 315 BCE, **Theophrastus**, Aristotle's student, wrote ***On Stones***, the **oldest surviving scientific work on minerals**. Around AD 77–79, **Pliny the Elder** gathered the gem-lore of his age in book 37 of his ***Natural History***. Pliny recorded what people believed, such as that **amethyst** (*a-methystos*, "not drunk") guarded against drunkenness, and he was openly doubtful of some of the magicians' claims.

## The Maya: the green of life
**Maya** artists carved **jadeite** into pendants, ear spools and masks. Green jade was the most precious material of all, linked to maize, breath and life. When **King K'inich Janaab' Pakal** of Palenque died in **683 CE**, his face was covered by a mask of **about 200 pieces of jade**, with eyes of shell and obsidian; his queen, the "Red Queen", was buried with a mask of green **malachite**. A jade bead was sometimes placed in the mouth of the dead, perhaps to carry the breath of life onward.

## The Ancestral Puebloans: turquoise
At **Chaco Canyon** in today's New Mexico (about 900–1150 CE), archaeologists found **tens of thousands of turquoise pieces**, beads and inlays, gathered in great houses such as Pueblo Bonito. Turquoise remains sacred among many Southwestern peoples today.

## The Middle Ages: books of stones
Medieval writers made ***lapidaries***, books on the powers of stones. The Persian scholar **al-Biruni** wrote a careful book on gems in the 11th century, comparing their weights with a fine balance. **Marbod of Rennes** wrote a famous poem on stones, and the abbess **Hildegard of Bingen** (12th century) gave a whole book of her *Physica* to healing stones, believing that God's green life-force flowed through them.

## The modern age: quartz in your watch, crystals on the altar
In **1880** the brothers **Pierre and Jacques Curie** discovered that squeezed quartz produces electricity. By **1927** a quartz crystal kept time in the first quartz clock, and in **1969** the first quartz wristwatch went on sale. From the **1970s and 1980s**, the modern crystal-healing movement spread: crystal books, **chakra stones** and crystal grids. The chakra-by-colour lists most shops use today are **modern**, not ancient.

> Meanings changed from culture to culture and age to age. A modern meaning, such as rose quartz for self-kindness, is part of today's practice unless an older source truly links it to an earlier tradition.

## Sources
- Penn Museum, *Ur Online*: the excavations at Ur. https://www.ur-online.org/
- The Metropolitan Museum of Art, *Egyptian Amulets*. https://www.metmuseum.org/essays/egyptian-amulets
- UNESCO World Heritage Centre, *Archaeological Ruins of Liangzhu City*. https://whc.unesco.org/en/list/1592/
- University of Oxford, Classical Art Research Centre, *Gem Database*. https://www.carc.ox.ac.uk/carc/gems
- The Metropolitan Museum of Art, collection records for Maya jade, and the *Mask of the Red Queen*. https://www.metmuseum.org/art/collection/search?q=Maya%20jade
- Earle R. Caley and John F. C. Richards, *Theophrastus on Stones* (Ohio State University, 1956).
- Pliny the Elder, *Natural History*, book 37.
- Hildegard of Bingen, *Physica*, trans. Priscilla Throop (1998).
- *The Holy Bible*, KJV: Exodus 28:17–21.${carry("For five thousand years human hands have carried stones toward the sacred; I am part of that long and beautiful story.")}` },

  { slug: "crystal-energy-what-it-means", tag: "Crystals and Sacred Stones · 3", title: "Crystal Energy: What Physics Measures and What the Spirit Means",
    summary: "What a crystal really is, the true electric power of quartz and tourmaline that runs our watches, and what spiritual people mean when they speak of a stone's energy: two meanings of one word, kept honestly apart.",
    body: `${series(3)}

People often say a crystal "has energy". The word is used in **two different ways**, and both deserve respect. Keeping them apart keeps the teaching honest.

## What a crystal is
A **crystal** is a solid whose atoms are arranged in a **pattern that repeats** in every direction, like a perfect lattice. That inner order is why quartz grows in six-sided points and fluorite in cubes. Not every "crystal" sold in shops is a crystal in this strict sense: **obsidian** is volcanic glass with no lattice, and **lapis lazuli** is a rock made of several minerals.

## In physics: real, measurable power
- **Quartz is piezoelectric.** In **1880** Pierre and Jacques Curie found that when quartz is squeezed, it makes a tiny **electric charge**; and when electricity is applied, it bends very slightly. A thin slice of quartz therefore vibrates at a steady rate when powered, which is why **quartz keeps time in watches and clocks** and helps tune radios and computers.
- **Tourmaline is pyroelectric.** Warmed or cooled, it gathers an electric charge on its ends. Dutch traders in the 1700s called it the ***aschentrekker***, the "ash-puller", because a warm crystal drew ash from a pipe.

These are true, measurable energies. But they need **pressure, heat or a circuit**, and they are tiny. They do not show that a stone sends healing energy into a person.

## In spiritual practice: a felt quality
When people say a stone has energy, they usually mean something they **feel**: calm, focus, warmth, a sense of the sacred. In the language of the traditions, they may speak of ***prana*** or ***qi***, the life-force, or, with Hildegard, of the green life that flows through all creation. Someone might hold a stone during prayer, place it on an altar, or carry it as a reminder of a promise.

This is the inner side of energy: the **energy of attention, intention and devotion**. It is real in the way that love is real: known by its fruits in a life, not by a meter.

## Holding both together
| | Physics | Spiritual practice |
|---|---|---|
| What "energy" means | Electric charge, vibration, light | A felt quality: calm, focus, the sacred |
| How it is known | Measured with instruments | Felt and lived |
| Example | Quartz in a watch | Quartz held in meditation |
| What it does not show | That stones heal the body | That stones are a proven medicine |

${KINDS}

## Sources
- *Encyclopaedia Britannica*, "Piezoelectricity". https://www.britannica.com/science/piezoelectricity
- Gemological Institute of America, *Gem Encyclopedia*: quartz and tourmaline. https://www.gia.edu/gem-encyclopedia
- Hildegard of Bingen, *Physica*, trans. Priscilla Throop (1998).${carry("The quartz in my watch keeps time by a law of nature; the quartz on my altar keeps my heart by the law of attention. Both are gifts.")}` },

  { slug: "crystals-healing-and-the-spirit", tag: "Crystals and Sacred Stones · 4", title: "Crystals, Healing and the Spirit: Benefits, Limits and the Connection to God",
    summary: "How people use crystals in prayer, meditation and on the altar, what they find there, what careful studies have shown about crystal healing, and why the true power is the attention and intention we bring to the stone.",
    body: `${series(4)}

## What people find with stones
A crystal can be a **touchstone for meditation**: something to hold while the breath slows. It can be a **visual cue** on a desk or altar that calls you back to an intention. A stone passed down from a grandmother can carry her love in a way words cannot. Many people say a stone helps them feel calmer, braver or closer to God, and those experiences are real to the person who has them. Experiences vary from person to person.

## How stones are used in spiritual life
- **On the altar**, beside a candle, a picture or a holy book, as a sign of the light you pray toward.
- **In the hand during prayer or meditation**, so the body has something steady to hold while the mind settles.
- **Carried in a pocket** as a reminder of a promise or an intention.
- **Given as a gift**, to say: *I hold you in my heart.*
- **Placed on the chakras** in modern energy practice, as a way of resting attention on each centre of the body in turn. See [The Seven Chakras](/teachings/the-seven-chakras).

## What careful studies show
In a well-known study at **Goldsmiths, University of London**, psychologist **Christopher French** and colleagues gave volunteers either **real quartz crystals or glass fakes** that looked the same, and asked them to meditate while holding them. Many people felt tingling, warmth or vibration, **just as often with the glass as with the real crystal**, especially when they had been told beforehand what they might feel. The feelings were real; they came from **expectation, attention and the mind**, not from the stone.

Claims that a crystal can **treat anxiety, relieve pain, cure an illness or remove toxins** lack reliable clinical evidence. A crystal is never a reason to delay or stop medical or mental-health care. For symptoms or worries about your health, see a doctor or a qualified therapist, and let the stone be part of your **spiritual** practice beside that care. See [Energy Healing Alongside Medicine](/teachings/energy-healing-alongside-medicine).

## Where the power really is
This is not a reason to throw your stones away. It shows **where the power lives**: in **attention, intention, prayer and love**. The stone is a door; you are the one who walks through it, and God is the one who meets you there. That is why a simple pebble from a beach where you prayed can be as holy to you as an expensive crystal. Umar's words over the Black Stone say it well: the stone is honoured for what it points to.

## Gentle cautions
- Be wary of anyone who promises that a stone will cure a disease, or who asks for large sums for "special" crystals.
- Fear-based selling ("you must have this stone or bad energy will harm you") is not spiritual teaching.
- The best crystal is the one that helps **you** remember the light.

## Sources
- C. French and colleagues, Anomalistic Psychology Research Unit, Goldsmiths, University of London: crystals and the power of suggestion (real quartz and glass fakes).
- *Sahih al-Bukhari*, hadith 1597.${carry("The stone is a door, I am the one who walks through it, and God is the One who meets me there.")}` },

  { slug: "fourteen-sacred-stones", tag: "Crystals and Sacred Stones · 5", title: "Fourteen Sacred Stones: The Best-Known Crystals, Card by Card",
    summary: "Clear quartz, amethyst, rose quartz, citrine, smoky quartz, carnelian, tiger's eye, lapis lazuli, jade, black tourmaline, obsidian, selenite, fluorite and moonstone: what each stone really is, its popular spiritual meaning and chakra, one simple way to use it, and how to care for it.",
    body: `${series(5)}

"Crystals" is used here in the everyday sense found in shops and spiritual communities. The list includes true crystals, varieties of quartz, rocks such as lapis lazuli, and volcanic glass. **The spiritual meanings and chakras below are popular modern associations** and vary from teacher to teacher; the descriptions of the stones themselves follow mineral references such as the Gemological Institute of America.

{{crystal-grid}}

## A note on quartz
Seven of these fourteen are **quartz** in different colours or forms: clear quartz, amethyst, rose quartz, citrine, smoky quartz, carnelian and tiger's eye. One mineral, made of silicon and oxygen, wears many robes. Many people find that a beautiful teaching in itself: one essence, many forms.

## Buying with care
- Ask whether a stone is **natural, heated, dyed or coated**. Bright "citrine" is usually heated amethyst; very bright colours on agate or howlite are often dyed.
- Ask where it came from. Choose sellers who can tell you about **how and where the stones were mined**.
- You do not need many stones, or expensive ones. One stone held with love is enough.

## Sources
- Gemological Institute of America, *Gem Encyclopedia*: mineral descriptions, treatments and care. https://www.gia.edu/gem-encyclopedia${carry("One earth, many stones; one Light, many forms. I choose my stone with love, and I let it remind me who I am.")}` },

  { slug: "a-crystal-ritual-and-caring-for-stones", tag: "Crystals and Sacred Stones · 6", title: "A Five-Minute Crystal Ritual, and Caring for Your Stones",
    summary: "A simple five-minute crystal practice for any belief, symbolic ways to bless and renew a stone, and the physical care each stone needs: which stones fear water or sun, and how to keep stones safely around children and pets.",
    body: `${series(6)}

## A five-minute crystal ritual
1. **Choose a stone and an intention.** Pick a stone you enjoy looking at or holding. Choose one quality you want to practise today, such as patience, courage or steadiness.
2. **Use the stone as a focus.** Hold it, or place it in front of you. Notice its colour, its texture and its weight while you breathe naturally.
3. **Reflect, pray or sit quietly.** Follow the practice that fits your faith. You might offer a short prayer, repeat a holy name, or simply rest in silence. If you prefer writing, write one sentence about what is on your heart.
4. **Choose one action.** If your intention is patience, decide where you will practise it today. Keep the stone where you will see it, as a reminder.

## Blessing and renewing a stone
Some people **bless** a new stone with a prayer, or "**cleanse**" it by leaving it in **moonlight**, ringing a **singing bowl** over it, or passing it through the smoke of incense. These are **symbolic rituals**: ways of marking a fresh start and dedicating the stone to the light. They are beautiful when done with respect. For **physical** cleaning, follow the care instructions for that stone, below.

## Physical care, stone by stone
| Keep it **dry** | Keep it out of **strong sunlight** | Handle it **gently** |
|---|---|---|
| Selenite and satin spar (gypsum dissolves and scratches) | Amethyst, rose quartz, citrine and fluorite can fade | Obsidian (sharp edges), fluorite (soft, brittle), tourmaline (can split) |
| Lapis lazuli (avoid soaking) | | Moonstone (avoid knocks and heat) |

Most quartz, carnelian, tiger's eye and jade can be rinsed in plain water and dried with a soft cloth.

## Safe handling
- **Do not put stones in drinking water.** Use clean drinking water and keep the stone outside the glass. Some stones contain metals, dyes or coatings, and some dissolve or shed material in water.
- **Keep small stones away from young children and pets**, who might swallow them.
- **Choose polished stones** if you will handle them often; raw edges can be sharp.
- Check the care instructions before soaking a stone or leaving it in the sun. The right method depends on the material and any treatment.

## Sources
- Gemological Institute of America, *Gem Encyclopedia*: care and cleaning of gemstones. https://www.gia.edu/gem-encyclopedia
- The article *Crystals Through the Ages*, shared by Samadhi (December 2026).${carry("I bless my stone with a prayer, I care for it with gentle hands, and I let it call me back, each day, to my intention.")}` },
];

export const crystalsSlugs = S.map(([s]) => s);
