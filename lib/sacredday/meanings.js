// The Sacred Day meanings (Samadhi, Dec 11 2026). Every line here is written fresh for SAMADHI LOVE.
// The Dreamspell's own texts and affirmations (José Argüelles, © Foundation for the Law of Time) are NOT copied:
// only the system's names (the 20 seals, 13 tones, 4 colours) and its counting rules are used, with credit.
// Each tradition is described in its own terms, with its source named. Samadhi's wish: no Hebrew calendar.

export const SOURCES = {
  dreamspell: "The Dreamspell, the 13 Moon calendar created by José Argüelles and Lloyd Argüelles (1987–1990), inspired by the ancient Maya 260-day count. Its original texts and affirmations belong to the Foundation for the Law of Time (lawoftime.org); the meanings below are written in SAMADHI LOVE's own words.",
  maya: "The traditional Maya count, kept unbroken for more than two thousand years and still followed by K'iche' Maya daykeepers (Aj Q'ij) in the highlands of Guatemala. Dates are worked out with the GMT correlation (584283) used by most scholars, which agrees with the living K'iche' count. The Dreamspell and this count usually fall on different days; both are shown so each can be honoured in its own way.",
  numerology: "Pythagorean numerology, the Western system named after the Greek teacher Pythagoras (6th century BCE) and shaped in the 19th and 20th centuries. The master numbers 11, 22 and 33 are kept, as most numerologists do.",
  western: "Western astrology, using the tropical zodiac that begins at the March equinox, as taught from Ptolemy's Tetrabiblos (2nd century) to today.",
  vedic: "Vedic astrology (Jyotish), using the sidereal zodiac measured against the fixed stars with the Lahiri ayanamsa, the standard of the Indian government's calendar reform. Its classic text is the Brihat Parashara Hora Shastra.",
  chinese: "The Chinese zodiac of twelve animals and five elements, a cycle of sixty years. The animal year begins at the Chinese New Year (the second new moon after the winter solstice), not on 1 January.",
  celtic: "The Celtic tree calendar of thirteen moons. It was popularised by the poet Robert Graves in The White Goddess (1948), drawing on the old Irish Ogham tree alphabet; it is a modern system, loved by many, and not a calendar the ancient Celts are known to have used.",
  planetary: "The planetary days of the week: the seven-day week named after the seven visible lights of heaven (Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn), from Hellenistic astrology of the 1st and 2nd centuries, still kept in many languages.",
  calendars: "World calendars as computed by the Unicode Common Locale Data Repository (CLDR/ICU), the standard used by computers worldwide.",
  holy: "Fixed feast days, the dates of Easter worked out by the traditional Western (Gregorian) and Orthodox (Julian) rules, the main Islamic days from the Umm al-Qura calendar, and Nowruz. Hindu, Buddhist and Sikh festivals that follow the moon move every year and differ by region, so they are not guessed here.",
};

// ---------------- Dreamspell: the 20 solar seals ----------------
// words: our own key words. text: what the seal teaches. gift: the object of the kin's affirmation. close: its blessing.
export const SEAL_TEXT = {
  Dragon: { words: "birth, nourishment, the source", text: "The Dragon is the first seal, the beginning of all beginnings. It speaks of the primal waters of creation and of the mother's care that feeds every new life. A Dragon day or a Dragon soul is about being nourished and nourishing others, and trusting that you are held by the Source that gave you life.", gift: "the nurturing source within me", close: "May all I care for be fed by love." },
  Wind: { words: "breath, spirit, the spoken word", text: "The Wind is the breath of spirit that moves through all things. It carries words, songs and prayers, and reminds us that every breath is a gift from the Divine. Wind souls are messengers: what they speak travels far, so they are called to speak truth with kindness.", gift: "the sacred breath that moves through me", close: "May my words carry only truth and kindness." },
  Night: { words: "dreams, the inner treasury, abundance", text: "The Night is the dark, fertile space where dreams are born. It holds the treasure house of the inner world: intuition, visions and the quiet abundance that grows in silence. A Night soul learns that true wealth is found within, and that rest and stillness are holy.", gift: "the treasure of my dreams", close: "May what I dream in silence bless the waking world." },
  Seed: { words: "potential, patience, flowering", text: "The Seed holds the whole tree folded inside it. It teaches the patience of growth: planting good intentions, tending them, and trusting the right season for flowering. Seed souls carry great potential and are asked to choose carefully what they plant in their hearts.", gift: "the seed of light planted in my heart", close: "May what I plant today flower for many." },
  Serpent: { words: "life force, the body, instinct", text: "The Serpent is the life force rising, the wisdom of the body and the instinct that knows before the mind. Many traditions see this energy coiled at the base of the spine, awakening upward. Serpent souls are invited to honour the body as a temple and to let old skins fall away.", gift: "the living fire of my body", close: "May my body and spirit move as one." },
  Worldbridger: { words: "letting go, passages, bridges between worlds", text: "The Worldbridger stands at the door between worlds. It teaches surrender: releasing what has ended so that something new can cross over. Worldbridger souls are often peacemakers and connectors, helping others make the passages of life with grace and less fear.", gift: "the bridge of surrender within me", close: "May every ending open a door of light." },
  Hand: { words: "healing, knowing, accomplishment", text: "The Hand is the healer's hand and the craftsman's hand. It knows by touching and accomplishes by doing. Hand souls are gifted at healing, building and finishing what they begin, and they learn that the deepest healing comes through the heart before the hands.", gift: "the healing that flows through my hands", close: "May all I touch be made more whole." },
  Star: { words: "beauty, harmony, art", text: "The Star is the beauty and harmony hidden in all creation. It is the artist's eye that sees the sacred pattern in ordinary things. Star souls are called to make life more beautiful and to remember that elegance and grace are also forms of prayer.", gift: "the beauty that shines through me", close: "May I leave harmony wherever I go." },
  Moon: { words: "flow, feeling, purification", text: "The Moon rules the waters: the tides, the rivers and the feelings that move through us. It teaches flow, cleansing and the wisdom of emotion. Moon souls feel deeply, and their path is to let the waters of the heart run clear and to purify rather than to drown.", gift: "the cleansing waters of my heart", close: "May my feelings flow clear as a mountain stream." },
  Dog: { words: "love, loyalty, the open heart", text: "The Dog is the faithful heart. It speaks of loyalty, companionship and love that asks for nothing in return. Dog souls are devoted friends and family, and their lesson is to love others without losing themselves, and to give the same loyalty to their own soul.", gift: "the faithful love within me", close: "May my heart stay open and loyal to the light." },
  Monkey: { words: "play, magic, the inner child", text: "The Monkey is the sacred trickster, the playful magician who sees through illusion with laughter. It keeps alive the innocence of the inner child. Monkey souls remind the world not to take itself too seriously, and they find the divine in joy, creativity and wonder.", gift: "the playful magic of my inner child", close: "May joy dissolve every heavy illusion." },
  Human: { words: "free will, wisdom, choice", text: "The Human is the gift of free will and the wisdom that grows from choosing well. It honours the mind as a tool of the soul. Human souls are thinkers and advisers, and they learn that true wisdom unites the head and the heart.", gift: "the wisdom of my free will", close: "May every choice I make serve the highest good." },
  Skywalker: { words: "exploration, awakening, walking between heaven and earth", text: "The Skywalker is the explorer of space and spirit, the one who walks between heaven and earth. It speaks of awakening, travel and widening horizons. Skywalker souls are pilgrims and pioneers, and their gift is to bring the vision of the heavens down into daily life.", gift: "the explorer of heaven and earth within me", close: "May I walk awake on every road." },
  Wizard: { words: "timelessness, receptivity, enchantment", text: "The Wizard knows that the deepest power is receptive, not forceful. It speaks of timelessness, the open heart and the magic that comes when we stop pushing. Wizard souls carry an old wisdom; their path is to let the Divine work through them rather than to work alone.", gift: "the timeless wisdom resting in my heart", close: "May I receive more than I could ever force." },
  Eagle: { words: "vision, the higher view, mind", text: "The Eagle flies high and sees the whole landscape. It is the gift of vision, foresight and the clear mind that rises above the small details. Eagle souls are planners and seers; their lesson is to use the high view in service of others and to stay connected to the earth below.", gift: "the clear vision of my soul", close: "May I see the whole picture with compassion." },
  Warrior: { words: "courage, questioning, intelligence", text: "The Warrior is the spiritual warrior, whose battle is with fear and ignorance, never with other people. It asks questions fearlessly and keeps moving forward. Warrior souls are brave and intelligent seekers, called to fight only for truth, and always with a gentle heart.", gift: "the courage of my seeking heart", close: "May every question lead me closer to truth." },
  Earth: { words: "navigation, synchronicity, evolution", text: "The Earth is the living planet that guides those who listen. It speaks of navigation, signs and synchronicity: the meaningful coincidences that show the way. Earth souls are attuned to nature and timing, and their path is to follow the signs and care for the planet that carries us all.", gift: "the inner compass that follows the signs", close: "May I walk in rhythm with the living Earth." },
  Mirror: { words: "reflection, truth, the endless", text: "The Mirror shows things as they are. It teaches honest reflection, clarity and the cutting away of what is false. Mirror souls help others see themselves, and their lesson is to reflect with love, remembering that what we see in others often reveals something in ourselves.", gift: "the clear mirror of truth within me", close: "May I see and show only what is real, with love." },
  Storm: { words: "transformation, renewal, energy", text: "The Storm is the cleansing force that clears the air and renews the land. It speaks of transformation, catalyst and sudden change that leads to growth. Storm souls bring powerful energy; their path is to let the storm clear the way for new life, never to destroy for its own sake.", gift: "the renewing storm of transformation within me", close: "May every change wash the world cleaner." },
  Sun: { words: "enlightenment, universal fire, life", text: "The Sun is the twentieth seal, the completion of the cycle and the light of enlightenment. It gives life to all without choosing who deserves it. Sun souls are radiant and generous, and their highest calling is unconditional love that shines on everyone alike.", gift: "the light of the Sun within me", close: "May my light warm all beings without exception." },
};

// ---------------- Dreamspell: the 13 galactic tones ----------------
// lead: the opening of the kin's affirmation, ending where the seal's gift begins.
export const TONE_TEXT = [
  { name: "Magnetic", n: 1, words: "purpose, unity, attraction", question: "What is my purpose?", text: "The first tone draws everything together around one purpose, like a magnet gathering iron. It is the seed of intention at the start of every wave.", lead: "I gather my purpose around" },
  { name: "Lunar", n: 2, words: "challenge, polarity, balance", question: "What stands in my way?", text: "The second tone reveals the two sides of everything. It names the challenge, so that what seemed an obstacle becomes the teacher that brings balance.", lead: "Through every challenge I keep faith with" },
  { name: "Electric", n: 3, words: "service, activation, bonding", question: "How can I best serve?", text: "The third tone sparks energy into motion. It connects, activates and asks how our gifts can be of service to others.", lead: "In service to all, I awaken" },
  { name: "Self-Existing", n: 4, words: "form, definition, measure", question: "What form will my service take?", text: "The fourth tone gives shape and structure. It measures, defines and builds the foundation on which the purpose can stand.", lead: "Step by steady step I give form to" },
  { name: "Overtone", n: 5, words: "radiance, empowerment, command", question: "How do I take my power?", text: "The fifth tone is the centre of the hand, the point of radiance. It gathers strength and lets it shine, empowering the self to lead with heart.", lead: "Standing in my power, I let shine" },
  { name: "Rhythmic", n: 6, words: "equality, organisation, balance", question: "How do I bring equality and balance?", text: "The sixth tone finds the rhythm that holds everything in balance. It organises, steadies and treats all parts as equal.", lead: "In a calm and even rhythm I tend" },
  { name: "Resonant", n: 7, words: "attunement, channelling, inspiration", question: "How do I attune my service to others?", text: "The seventh tone sits at the middle of the thirteen, the mystic centre. It is the tone of channelling and inner listening, where we become a clear instrument for the Divine.", lead: "Listening deeply, I attune myself to" },
  { name: "Galactic", n: 8, words: "integrity, harmony, modelling", question: "Do I live what I believe?", text: "The eighth tone asks for integrity: that our actions match our ideals. It brings harmony by living as an example rather than by telling.", lead: "Living what I believe, I honour" },
  { name: "Solar", n: 9, words: "intention, pulse, realisation", question: "How do I fulfil my purpose?", text: "The ninth tone is the great pulse of intention, the warm push toward fulfilment. It turns patient work into visible results.", lead: "With warm intention I bring to fullness" },
  { name: "Planetary", n: 10, words: "manifestation, perfection, production", question: "How do I bring it into the world?", text: "The tenth tone brings the vision into the physical world. It is the tone of manifestation, when the inner plan becomes something others can see and use.", lead: "Here on Earth I make real" },
  { name: "Spectral", n: 11, words: "release, liberation, dissolving", question: "What must I let go of?", text: "The eleventh tone dissolves what is no longer needed. It is the tone of release and liberation, breaking old forms so the light can pass freely.", lead: "Letting go of all that is finished, I set free" },
  { name: "Crystal", n: 12, words: "cooperation, dedication, sharing", question: "How do I share with others?", text: "The twelfth tone gathers the lessons of the wave and shares them in cooperation. It is the round table where everyone's wisdom is welcome.", lead: "Together with others, I share" },
  { name: "Cosmic", n: 13, words: "presence, transcendence, endurance", question: "How do I expand my joy and love?", text: "The thirteenth tone completes the wave and opens to the next. It is presence and transcendence: the purpose fulfilled and offered back to the whole.", lead: "Fully present, I offer to the whole" },
];

export const COLOR_TEXT = {
  Red: "Red seals begin things. They carry the energy of birth and initiation, like the sunrise in the East.",
  White: "White seals refine and purify. They clear away what is not needed, like the cool air of the North.",
  Blue: "Blue seals transform. They carry the energy of change and inner work, like the sunset in the West.",
  Yellow: "Yellow seals ripen and give. They bring things to fruit and share the harvest, like the warm light of the South.",
};

export const ORACLE_TEXT = {
  guide: "Your guide, a higher power that leads and protects you. It always shares your colour.",
  analog: "Your supporter, a like-minded friend energy that strengthens you from beside you.",
  antipode: "Your challenger, the opposite energy that helps you grow by asking you to stretch.",
  occult: "Your hidden power, the unexpected gift that works behind the scenes and surprises you.",
};
export const WAVESPELL_TEXT = "A wavespell is a wave of thirteen days led by its first kin, like the theme of a chapter. Your kin sits inside this wave and carries its theme.";
export const CASTLE_TEXT = {
  "Red Eastern Castle of Turning": "the first 52 days of the count, a time of birth and beginning",
  "White Northern Castle of Crossing": "the second 52 days, a time of refining and crossing over",
  "Blue Western Castle of Burning": "the third 52 days, a time of transformation and inner fire",
  "Yellow Southern Castle of Giving": "the fourth 52 days, a time of ripening and giving",
  "Green Central Castle of Enchantment": "the last 52 days, a time of synchronicity and enchantment",
};

export function kinAffirmation(seal, tone) {
  const s = SEAL_TEXT[seal], t = TONE_TEXT[tone - 1];
  return `${t.lead} ${s.gift}. ${s.close}`;
}

// ---------------- the traditional Maya day signs, as the daykeepers describe them ----------------
export const MAYA_SIGN_TEXT = [
  "Imox / Imix: the waters, the left hand and the deep unconscious. A day to honour rain, rivers and intuition.",
  "Iq' / Ik': the wind and the breath of life. A day of spirit, communication and new ideas.",
  "Aq'ab'al / Ak'b'al: the dawn, the first light after night. A day of hope, renewal and fresh beginnings.",
  "K'at / K'an: the net that gathers. A day to gather the harvest, untie knots and ask to be freed from what binds.",
  "Kan / Chikchan: the feathered serpent, life energy and wisdom. A day of strength, justice and inner power.",
  "Kame / Kimi: the ancestors and transformation. A day to give thanks to those who came before and to ask for peace.",
  "Kej / Manik': the deer, the four pillars of the sky. A day of leadership, balance and the strength of nature.",
  "Q'anil / Lamat: the seed and the ripe harvest. A day of fertility, creation and abundance for the family.",
  "Toj / Muluk: the offering. A day to give back, make amends and keep good balance with the sacred.",
  "Tz'i' / Ok: the dog, law and loyalty. A day of justice, faithfulness and spiritual authority.",
  "B'atz' / Chuwen: the thread of time and the arts. The day of weaving, music and new beginnings; 8 B'atz' is a great ceremony of the daykeepers.",
  "E / Eb': the road. A day for journeys, good paths and safe travel, outer and inner.",
  "Aj / B'en: the cane and the home. A day of family, the household, growth and abundance.",
  "I'x / Ix: the jaguar and Mother Earth. A day of feminine strength, the mountains and the altars of the land.",
  "Tz'ikin / Men: the bird and vision. A day of good fortune, freedom and messages between earth and sky.",
  "Ajmaq / Kib': forgiveness and the wisdom of the ancestors. A day to ask and give forgiveness.",
  "No'j / Kab'an: wisdom and thought. A day of good ideas, knowledge and clear counsel.",
  "Tijax / Etz'nab': the flint knife that cuts and heals. A day to cut away illness, quarrels and what harms.",
  "Kawoq / Kawak: the storm and the community. A day of family unity, the rain and the power of women.",
  "Ajpu / Ajaw: the sun and the hero. A day of light, victory over darkness and honour for the great ancestors.",
];
export const MAYA_NUMBER_TEXT = "In the daykeepers' teaching the number beside a day sign tells its strength: the low numbers (1–3) are gentle, the middle numbers (4–9) balanced, and the high numbers (10–13) strong and intense. Seven is the centre and the most balanced of all.";

// ---------------- numerology ----------------
export const NUMBER_TEXT = {
  1: "The leader and pioneer: independence, courage and new beginnings.",
  2: "The peacemaker: cooperation, sensitivity and harmony in partnership.",
  3: "The creative voice: expression, joy, art and inspiration.",
  4: "The builder: stability, hard work, loyalty and strong foundations.",
  5: "The free spirit: change, adventure, curiosity and the senses.",
  6: "The nurturer: love, family, responsibility and service to the community.",
  7: "The seeker: wisdom, inner study, spirituality and the search for truth.",
  8: "The achiever: strength, abundance and the right use of power.",
  9: "The humanitarian: compassion, completion and love for all people.",
  11: "Master number 11, the illuminator: intuition, spiritual insight and inspiring others.",
  22: "Master number 22, the master builder: great visions made real for the good of many.",
  33: "Master number 33, the master teacher: compassion, healing and selfless service.",
};
export const PERSONAL_YEAR_TEXT = {
  1: "a year of new beginnings", 2: "a year of patience and partnership", 3: "a year of creativity and expression", 4: "a year of building and steady work",
  5: "a year of change and freedom", 6: "a year of home, love and responsibility", 7: "a year of rest, study and inner reflection", 8: "a year of achievement and abundance", 9: "a year of completion and letting go",
};

// ---------------- Chinese zodiac ----------------
export const ANIMAL_TEXT = {
  Rat: "quick-witted, resourceful and charming; first of the twelve, who arrived first by cleverness.",
  Ox: "patient, strong and dependable; the steady worker who carries others.",
  Tiger: "brave, passionate and protective; a natural leader with a big heart.",
  Rabbit: "gentle, kind and graceful; a lover of peace, beauty and home.",
  Dragon: "powerful, lucky and inspiring; the only mythical creature of the twelve, a symbol of heavenly blessing.",
  Snake: "wise, intuitive and calm; a deep thinker who sees beneath the surface.",
  Horse: "free, energetic and warm; loves movement, adventure and people.",
  Goat: "gentle, artistic and compassionate; finds peace in beauty and creativity. (Also called the Sheep or Ram.)",
  Monkey: "clever, playful and inventive; solves problems with humour and skill.",
  Rooster: "honest, hardworking and confident; greets each day with courage.",
  Dog: "loyal, fair and protective; a faithful friend who stands for what is right.",
  Pig: "generous, sincere and good-hearted; enjoys life and shares it freely.",
};
export const ELEMENT_CN_TEXT = {
  Wood: "growth, kindness and new projects", Fire: "passion, warmth and leadership", Earth: "stability, care and practical wisdom", Metal: "strength, clarity and determination", Water: "wisdom, intuition and flexibility",
};

// ---------------- Celtic trees ----------------
export const TREE_TEXT = {
  Birch: "Birch (24 Dec – 20 Jan): the tree of new beginnings and purification, first to grow on bare land.",
  Rowan: "Rowan (21 Jan – 17 Feb): the tree of protection and vision, long planted by doors to keep a home safe.",
  Ash: "Ash (18 Feb – 17 Mar): the world tree that joins earth and heaven; creativity and inner connection.",
  Alder: "Alder (18 Mar – 14 Apr): the tree of courage and confident action, at home beside water.",
  Willow: "Willow (15 Apr – 12 May): the tree of the moon, intuition, feeling and gentle flexibility.",
  Hawthorn: "Hawthorn (13 May – 9 Jun): the tree of the heart, of hope, love and the May blossom.",
  Oak: "Oak (10 Jun – 7 Jul): the king of the forest; strength, endurance and protection.",
  Holly: "Holly (8 Jul – 4 Aug): the evergreen warrior; staying green and true when others fade.",
  Hazel: "Hazel (5 Aug – 1 Sep): the tree of wisdom and inspiration, whose nuts the old tales call the food of knowledge.",
  Vine: "Vine (2 Sep – 29 Sep): the tree of harvest, joy and balance at the autumn equinox.",
  Ivy: "Ivy (30 Sep – 27 Oct): the tree of loyalty and persistence, which finds its way toward the light.",
  Reed: "Reed (28 Oct – 24 Nov): the tree of the inner depths, of hidden truth and the wise keeper of secrets.",
  Elder: "Elder (25 Nov – 22 Dec): the tree of endings and renewal, which grows back again and again.",
  "Nameless Day": "23 December, the Nameless Day: in this calendar it belongs to no tree, a day of stillness between the old year and the new.",
};

// ---------------- the planetary day ----------------
export const DAY_TEXT = {
  Sunday: "the Sun's day: light, vitality and the heart. A day for gratitude, prayer and rest.",
  Monday: "the Moon's day: feeling, home and intuition. A day for care, family and dreams.",
  Tuesday: "the day of Mars: courage and action. A day to start bravely and protect what matters.",
  Wednesday: "the day of Mercury: thought and communication. A day for learning, writing and conversation.",
  Thursday: "the day of Jupiter: wisdom and blessing. A day for teaching, generosity and faith.",
  Friday: "the day of Venus: love and beauty. A day for kindness, art and harmony.",
  Saturday: "the day of Saturn: patience and discipline. A day to finish, to put in order and to reflect.",
};

export const VEDIC_LORDS = { Aries: "Mars (Mangala)", Taurus: "Venus (Shukra)", Gemini: "Mercury (Budha)", Cancer: "the Moon (Chandra)", Leo: "the Sun (Surya)", Virgo: "Mercury (Budha)", Libra: "Venus (Shukra)", Scorpio: "Mars (Mangala)", Sagittarius: "Jupiter (Guru)", Capricorn: "Saturn (Shani)", Aquarius: "Saturn (Shani)", Pisces: "Jupiter (Guru)" };

export const SACRED_DAY_LINE = "These are mirrors for reflection, gathered from many traditions. Take what resonates with your heart; leave the rest.";

// ---------------- pictures of the meaning of each day sign (Samadhi, Dec 11 2026) ----------------
// One picture per sign, in the order of the 20 signs (Imix first, Ajaw last). They show what each sign
// means, not the ancient glyph, and they were made with AI, so the page always says so.
const SIGN_FILES = ["imix", "ik", "akbal", "kan", "chikchan", "kimi", "manik", "lamat", "muluk", "ok", "chuwen", "eb", "ben", "ix", "men", "kib", "kaban", "etznab", "kawak", "ajaw"];
const SIGN_PICTURE_ALT = [
  "A white water lily open on a still pond in soft morning light",
  "A meadow of golden grass and wildflowers moving in the wind at sunset",
  "A small adobe house with one warm lit window under a sky full of stars",
  "A seed just sprouting its first green shoot from dark soil",
  "A calm green snake resting on a mossy rock in a sunlit forest",
  "A monarch butterfly coming out of its chrysalis at sunrise",
  "A deer standing in a misty meadow at dawn",
  "The sun setting over a calm sea, with one bright star in the sky",
  "A single drop falling into a clear forest stream, sending out ripples",
  "A golden dog sitting beside a forest path in warm light",
  "A spider monkey sitting on a branch in a sunlit rainforest",
  "A winding path over green hills toward the rising sun",
  "Tall green stalks with feathery tops against the morning sky",
  "A jaguar resting on a large branch in the green forest",
  "A harpy eagle flying over a misty rainforest at sunrise",
  "A barn owl on an olive branch at dusk",
  "Green mountains with low clouds drifting through the valleys",
  "A snow mountain mirrored perfectly in a still, clear lake",
  "A rainbow breaking through storm clouds over green hills",
  "A Maya temple rising above the forest at sunrise",
];
export const SIGN_PICTURE_NOTE = "A picture of the meaning of this sign, not the ancient Maya glyph. Picture made with AI.";
// Samadhi (Dec 12, 2026): a carved glyph for each sign, made with AI and inspired by the ancient Maya glyph.
// The page says so plainly: it is not presented as a copy of the ancient carving.
export const GLYPH_NOTE = "The carved sign is inspired by the ancient Maya glyph, not an exact copy. Both pictures made with AI.";
export const signPicture = (i) => {
  const n = `${String(i + 1).padStart(2, "0")}-${SIGN_FILES[i]}`;
  return { src: `/images/sd-sign-${n}.jpg`, alt: SIGN_PICTURE_ALT[i], glyph: `/images/sd-glyph-${n}.jpg` };
};
