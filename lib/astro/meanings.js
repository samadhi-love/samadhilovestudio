// The birth chart meaning library (Samadhi, Dec 9 2026). Written as the traditions teach it, in plain words:
// "is traditionally associated with", "one possible reading". No fate, no fear, no medical claims.
// Western: modern and traditional Western astrology. Vedic: Jyotish as taught from Parashara's Brihat Parashara Hora Shastra.

export const PLANETS = {
  Sun: { glyph: "☉", themes: "identity, vitality, purpose, the father principle", western: "The Sun is the light at the centre of the chart: your core self, life force and the path your spirit wants to shine on.", vedic: "Surya, the soul (atma karaka by nature): dignity, authority, the father, the light of awareness.", spirit: "The divine spark in you, the 'I AM' that remembers it came from the Source." },
  Moon: { glyph: "☽", themes: "feelings, needs, habits, comfort, the mother principle", western: "The Moon is your inner tide: how you feel, what you need to feel safe, and the habits that comfort you.", vedic: "Chandra, the mind (manas): emotions, the mother, nourishment. In Jyotish the Moon sign and nakshatra are often read before the Sun.", spirit: "The mirror of the soul: when the waters are still, the light is reflected clearly." },
  Mercury: { glyph: "☿", themes: "thinking, learning, speech, trade, connection", western: "Mercury is the messenger: how you think, learn, speak and connect ideas.", vedic: "Budha, intelligence and discrimination: speech, learning, trade and humour.", spirit: "The bridge between the inner knowing and the spoken word." },
  Venus: { glyph: "♀", themes: "love, beauty, values, harmony, pleasure", western: "Venus is what you love and value: affection, beauty, art and how you give and receive love.", vedic: "Shukra, the teacher of the asuras: love, beauty, comfort, art and the joys of life, and also refinement of desire.", spirit: "The heart's longing for union, which is finally the longing for the Divine." },
  Mars: { glyph: "♂", themes: "drive, courage, action, desire, protection", western: "Mars is your fire: courage, drive, how you act and how you assert what you want.", vedic: "Mangala, the warrior: energy, courage, siblings, land and the strength to protect.", spirit: "Sacred will: the courage to act in service of the light." },
  Jupiter: { glyph: "♃", themes: "growth, wisdom, faith, generosity, opportunity", western: "Jupiter is expansion: wisdom, faith, generosity and where life opens doors for you.", vedic: "Guru, the teacher of the gods: wisdom, dharma, children, teachers and grace. The great benefic.", spirit: "The inner teacher: grace that grows when we stay humble and grateful." },
  Saturn: { glyph: "♄", themes: "discipline, time, responsibility, limits, mastery", western: "Saturn is the teacher of time: responsibility, structure, patience and the mastery that comes slowly.", vedic: "Shani, the slow one: karma, discipline, service and endurance. His lessons are hard but just.", spirit: "The guardian of the threshold: what we build with patience becomes the temple." },
  Uranus: { glyph: "♅", themes: "change, freedom, awakening, originality", western: "Uranus is sudden awakening: freedom, originality and the urge to break old forms.", vedic: "Not one of the nine classical grahas; many Vedic astrologers leave it out.", spirit: "The lightning flash of insight that frees the soul from old patterns." },
  Neptune: { glyph: "♆", themes: "imagination, dreams, compassion, mysticism, ideals", western: "Neptune is the ocean of dreams: imagination, compassion, spiritual longing and, at times, confusion.", vedic: "Not one of the nine classical grahas; many Vedic astrologers leave it out.", spirit: "The dissolving of the small self into the great sea of oneness." },
  Pluto: { glyph: "♇", themes: "transformation, depth, power, rebirth", western: "Pluto is the deep transformer: endings and rebirths, hidden power and what must be released.", vedic: "Not one of the nine classical grahas; many Vedic astrologers leave it out.", spirit: "The phoenix: what is surrendered is reborn in light." },
  "North Node": { glyph: "☊", themes: "growth direction, what the soul reaches toward", western: "The North Node is a calculated point where the Moon's path crosses the Sun's path. It is traditionally read as the direction of the soul's growth in this life.", vedic: "Rahu, the shadow planet: desire, ambition, the new and the foreign; what the soul hungers for.", spirit: "The road ahead: unfamiliar, but it is where the soul grows." },
  "South Node": { glyph: "☋", themes: "past gifts, what is familiar, letting go", western: "The South Node, opposite the North, is traditionally read as gifts and habits the soul brings from the past, to use wisely without clinging.", vedic: "Ketu, the headless one: detachment, past-life wisdom, spirituality and moksha (liberation).", spirit: "What the soul already knows; wisdom to share, and attachments to release." },
};

export const SIGNS = {
  Aries: { glyph: "♈", element: "Fire", mode: "Cardinal", ruler: "Mars", rashi: "Mesha", words: "courage, beginnings, directness", text: "the pioneer: bold, direct, eager to begin" },
  Taurus: { glyph: "♉", element: "Earth", mode: "Fixed", ruler: "Venus", rashi: "Vrishabha", words: "steadiness, the senses, patience", text: "the gardener: steady, patient, at home in the body and the senses" },
  Gemini: { glyph: "♊", element: "Air", mode: "Mutable", ruler: "Mercury", rashi: "Mithuna", words: "curiosity, variety, conversation", text: "the messenger: curious, quick, delighted by ideas and conversation" },
  Cancer: { glyph: "♋", element: "Water", mode: "Cardinal", ruler: "Moon", rashi: "Karka", words: "care, home, belonging", text: "the nurturer: caring, protective, deeply feeling, rooted in home and family" },
  Leo: { glyph: "♌", element: "Fire", mode: "Fixed", ruler: "Sun", rashi: "Simha", words: "warmth, creativity, heart", text: "the radiant heart: warm, generous, creative, wanting to shine and to bless" },
  Virgo: { glyph: "♍", element: "Earth", mode: "Mutable", ruler: "Mercury", rashi: "Kanya", words: "service, care for detail, healing", text: "the healer and craftsman: careful, helpful, seeking to purify and improve" },
  Libra: { glyph: "♎", element: "Air", mode: "Cardinal", ruler: "Venus", rashi: "Tula", words: "balance, harmony, relationship", text: "the peacemaker: seeking balance, beauty, fairness and partnership" },
  Scorpio: { glyph: "♏", element: "Water", mode: "Fixed", ruler: "Mars (modern: Pluto)", rashi: "Vrishchika", words: "depth, intensity, transformation", text: "the alchemist: deep, intense, loyal, drawn to what is hidden and to rebirth" },
  Sagittarius: { glyph: "♐", element: "Fire", mode: "Mutable", ruler: "Jupiter", rashi: "Dhanu", words: "wisdom, freedom, faith", text: "the seeker: free-spirited, philosophical, aiming for truth and far horizons" },
  Capricorn: { glyph: "♑", element: "Earth", mode: "Cardinal", ruler: "Saturn", rashi: "Makara", words: "purpose, discipline, achievement", text: "the mountain climber: patient, responsible, building something that lasts" },
  Aquarius: { glyph: "♒", element: "Air", mode: "Fixed", ruler: "Saturn (modern: Uranus)", rashi: "Kumbha", words: "humanity, vision, independence", text: "the visionary: independent, humane, thinking of the whole human family" },
  Pisces: { glyph: "♓", element: "Water", mode: "Mutable", ruler: "Jupiter (modern: Neptune)", rashi: "Meena", words: "compassion, imagination, the mystical", text: "the mystic: compassionate, imaginative, sensitive to the unseen" },
};
export const ELEMENTS = { Fire: "inspiration, action and enthusiasm", Earth: "practical sense, patience and the physical world", Air: "ideas, communication and relationships", Water: "feeling, intuition and compassion" };
export const MODES = { Cardinal: "starting things and taking the lead", Fixed: "steadiness, loyalty and staying power", Mutable: "flexibility, learning and adapting" };

export const HOUSES = [
  { n: 1, themes: "self, body, first impressions, how you begin things", bhava: "Tanu bhava: the self, body and life path" },
  { n: 2, themes: "resources, possessions, values, self-worth", bhava: "Dhana bhava: wealth, family, speech and food" },
  { n: 3, themes: "communication, siblings, neighbours, short journeys, learning", bhava: "Sahaja bhava: courage, siblings, effort and communication" },
  { n: 4, themes: "home, family, roots, inner foundation", bhava: "Sukha bhava: home, mother, inner happiness, land and vehicles" },
  { n: 5, themes: "creativity, joy, romance, children, play", bhava: "Putra bhava: children, intelligence, creativity and past-life merit" },
  { n: 6, themes: "daily work, service, routines, health habits", bhava: "Ripu bhava: service, obstacles, daily work and overcoming challenges" },
  { n: 7, themes: "partnership, marriage, close one-to-one relationships", bhava: "Kalatra bhava: marriage, partners and agreements" },
  { n: 8, themes: "shared resources, intimacy, transformation, the hidden", bhava: "Randhra bhava: transformation, longevity, the occult and hidden things" },
  { n: 9, themes: "beliefs, higher learning, teachers, long journeys, the spiritual path", bhava: "Dharma bhava: dharma, the guru, fortune, faith and pilgrimage" },
  { n: 10, themes: "vocation, reputation, public life, life direction", bhava: "Karma bhava: career, action in the world, status and duty" },
  { n: 11, themes: "friends, community, hopes and dreams", bhava: "Labha bhava: gains, friends, elder siblings and fulfilled wishes" },
  { n: 12, themes: "solitude, retreat, the unconscious, letting go, spiritual liberation", bhava: "Vyaya bhava: release, retreat, distant lands, sleep and moksha" },
];

export const ASPECT_MEANINGS = {
  Conjunction: { glyph: "☌", text: "brings two themes together so they act as one; their meeting is intense and focused" },
  Sextile: { glyph: "⚹", text: "is often read as an opportunity: the two themes help each other when you take a step" },
  Square: { glyph: "□", text: "is often read as friction that calls for adjustment; the tension can become strength and growth" },
  Trine: { glyph: "△", text: "is often read as ease and natural flow between the two themes; a gift to use, not to take for granted" },
  Opposition: { glyph: "☍", text: "is often read as a pull between two themes, asking for balance and awareness of others" },
};

export const ANGLES = {
  Ascendant: "The Rising sign: the sign rising on the eastern horizon at your birth. It is traditionally linked with first impressions, the body and how you approach new situations.",
  Midheaven: "The Midheaven (MC): the highest point of the zodiac above your birthplace at your birth. It is traditionally linked with vocation, reputation and life direction.",
  Descendant: "The Descendant: opposite the Rising sign, traditionally linked with partners and one-to-one relationships.",
  IC: "The IC (Imum Coeli): opposite the Midheaven, traditionally linked with home, family and inner roots.",
};

// The 27 lunar mansions of Jyotish: ruling planet, deity, symbol, and their traditional qualities.
export const NAKSHATRA_INFO = {
  Ashwini: ["Ketu", "the Ashwini Kumaras, divine healers", "a horse's head", "swift beginnings, healing, help that comes quickly"],
  Bharani: ["Venus", "Yama, lord of dharma", "the yoni", "bearing, carrying responsibility, the cycle of birth and release"],
  Krittika: ["Sun", "Agni, the sacred fire", "a razor or flame", "purifying fire, sharp truth, protection"],
  Rohini: ["Moon", "Prajapati (Brahma), the creator", "a chariot", "growth, beauty, fertility, creativity"],
  Mrigashira: ["Mars", "Soma, the Moon god", "a deer's head", "searching, curiosity, gentleness, the quest"],
  Ardra: ["Rahu", "Rudra, the storm", "a teardrop", "storms that clear, effort, renewal after tears"],
  Punarvasu: ["Jupiter", "Aditi, mother of the gods", "a quiver of arrows", "return of the light, renewal, goodness"],
  Pushya: ["Saturn", "Brihaspati, teacher of the gods", "a cow's udder or flower", "nourishment, care, spiritual teaching; very auspicious"],
  Ashlesha: ["Mercury", "the Nagas, serpent beings", "a coiled serpent", "depth, kundalini, insight into hidden things"],
  Magha: ["Ketu", "the Pitris, the ancestors", "a royal throne", "ancestry, honour, legacy and tradition"],
  "Purva Phalguni": ["Venus", "Bhaga, god of delight", "front legs of a bed", "rest, pleasure, love, creativity"],
  "Uttara Phalguni": ["Sun", "Aryaman, god of friendship and contracts", "back legs of a bed", "loyalty, kindness, partnership, helpfulness"],
  Hasta: ["Moon", "Savitar, the sun of inspiration", "a hand", "skill of the hands, craft, cleverness, healing touch"],
  Chitra: ["Mars", "Vishvakarma, the divine architect", "a bright jewel", "beauty, design, brilliance"],
  Swati: ["Rahu", "Vayu, the wind", "a young shoot in the wind", "independence, flexibility, movement"],
  Vishakha: ["Jupiter", "Indra and Agni", "a triumphal arch", "purpose, determination, reaching the goal"],
  Anuradha: ["Saturn", "Mitra, god of friendship", "a lotus", "devotion, friendship, success through cooperation"],
  Jyeshtha: ["Mercury", "Indra, king of the gods", "a circular amulet", "seniority, protection, courage, responsibility"],
  Mula: ["Ketu", "Nirriti, goddess of dissolution", "tied roots", "going to the root, uprooting illusion, seeking truth"],
  "Purva Ashadha": ["Venus", "Apas, the waters", "a fan or winnowing basket", "invincibility, purification, renewal"],
  "Uttara Ashadha": ["Sun", "the Vishvadevas, universal gods", "an elephant's tusk", "lasting victory, integrity, leadership"],
  Shravana: ["Moon", "Vishnu, the preserver", "an ear", "listening, learning, connection, sacred sound"],
  Dhanishta: ["Mars", "the eight Vasus", "a drum", "rhythm, music, abundance, generosity"],
  Shatabhisha: ["Rahu", "Varuna, lord of the cosmic waters", "an empty circle", "healing, mystery, solitude, a hundred physicians"],
  "Purva Bhadrapada": ["Jupiter", "Aja Ekapada, the one-footed goat", "front of a funeral cot", "intensity, spiritual fire, transformation"],
  "Uttara Bhadrapada": ["Saturn", "Ahir Budhnya, serpent of the deep", "back of a funeral cot", "depth, wisdom, stillness, compassion"],
  Revati: ["Mercury", "Pushan, the nourisher and guide", "a fish or drum", "safe journeys, nourishment, completion, the last step home"],
};

export const DASHA_MEANINGS = {
  Ketu: "a chapter of inward turning, detachment and spiritual insight; old things fall away",
  Venus: "a long chapter of love, beauty, comfort, art and relationships",
  Sun: "a chapter of the self, purpose, authority and recognition",
  Moon: "a chapter of feelings, home, family, nourishment and the public",
  Mars: "a chapter of energy, courage, action, property and effort",
  Rahu: "a chapter of ambition, new worlds, the unusual and strong desire",
  Jupiter: "a chapter of growth, wisdom, teachers, faith and blessings",
  Saturn: "a chapter of hard work, patience, responsibility and lasting results",
  Mercury: "a chapter of learning, communication, trade and cleverness",
};

export const READING_KEY = [
  ["Planet", "what theme is being interpreted"],
  ["Sign", "how that theme might be expressed"],
  ["House", "the area of life associated with that placement"],
  ["Aspect", "the symbolic relationship between two placements"],
];

export const CHART_LINE = "Your chart is a mirror for reflection and self-understanding, not a fixed fate. Your free will shapes your path.";
