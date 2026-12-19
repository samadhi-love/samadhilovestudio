// All the teachings on the site. Each category is a tab in the Library of Light.
// `scene` names the cosmic picture drawn at the top of its pages (see public/sky.js).

export const site = {
  name: "SAMADHI LOVE",
  tagline: "Wisdom, light and music for the awakening soul. Teachings from the masters, the angels and the stars, shared with love and without dogma.",
  motto: "♫ ✧ ❨ Music is for the soul ❩ ✧ ♫",
  studioUrl: process.env.STUDIO_URL || "https://versualstudio.com", // the Studio's own address (was the replit.app address)
  contactEmail: process.env.CONTACT_EMAIL || "",
  // The site's own address, ONE setting used everywhere (Terms, links, emails). At launch change it to
  // "samadhilove.com" here, or set SITE_ADDRESS, and every page follows.
  address: process.env.SITE_ADDRESS || "samadhi-love.com",
};

// Samadhi's short promise, shown at the foot of every page and in the Terms.
export const PROMISE = "These teachings are my personal beliefs, shared freely in love and unity. I do not ask anyone to believe, to change their faith, or to follow me. I stand against no country, religion, government, law, sect or people, and I represent no sect or group. Nothing here promotes violence or sexual content. I seek to heal, not to hurt; to love, not to hate.";
// Samadhi's own sayings, one at the end of each Library tab, rotating so the same one never sits next to itself.

// The sayings on the flipping wisdom tablet (home page and the Sayings for the Heart tab).
// To add one, add a line: ["the saying, exactly as written", "who said it, and the book and translation"].
// Every saying is quoted exactly from the translation named beside it (checked Nov 2026).
export const WISDOM_SAYINGS = [
  ["Be still, and know that I am God.", "Psalm 46:10, King James Bible"],
  ["Unto Allah belong the East and the West, and whithersoever ye turn, there is Allah's Countenance.", "Qur'an 2:115, Pickthall"],
  ["Though one may conquer a thousand times a thousand men in battle, yet he indeed is the noblest victor who conquers himself.", "The Buddha, Dhammapada 103, tr. Buddharakkhita"],
  ["He who knows other men is discerning; he who knows himself is intelligent.", "Lao Tzu, Tao Te Ching 33, tr. Legge"],
  ["The One God is our father; we are the children of the One God.", "Guru Granth Sahib, Ang 611"],
  ["Truth is one; the wise call it by many names.", "Rig Veda 1.164.46"],
  // Added Nov 28, 2026 (Samadhi's wish): ego and humility, love, unity, loving God, faith and truth.
  ["Whosoever shall exalt himself shall be abased; and he that shall humble himself shall be exalted.", "Jesus, Matthew 23:12, King James Bible"],
  ["Self is the lord of self, who else could be the lord? With self well subdued, a man finds a lord such as few can find.", "The Buddha, Dhammapada 160, tr. Müller"],
  ["Turn not thy cheek in scorn toward folk, nor walk with pertness in the land. Lo! Allah loveth not each braggart boaster.", "Qur'an 31:18, Pickthall"],
  ["He who overcomes others is strong; he who overcomes himself is mighty.", "Lao Tzu, Tao Te Ching 33, tr. Legge"],
  ["Pride goeth before destruction, and an haughty spirit before a fall.", "Proverbs 16:18, King James Bible"],
  ["He must increase, but I must decrease.", "John the Baptist, John 3:30, King James Bible"],
  ["God is love; and he that dwelleth in love dwelleth in God, and God in him.", "1 John 4:16, King James Bible"],
  ["Hatred does not cease by hatred at any time: hatred ceases by love, this is an old rule.", "The Buddha, Dhammapada 5, tr. Müller"],
  ["Thou shalt love thy neighbour as thyself.", "Leviticus 19:18, King James Bible"],
  ["O mankind! Lo! We have created you male and female, and have made you nations and tribes that ye may know one another.", "Qur'an 49:13, Pickthall"],
  ["Behold, how good and how pleasant it is for brethren to dwell together in unity!", "Psalm 133:1, King James Bible"],
  ["Thou shalt love the LORD thy God with all thine heart, and with all thy soul, and with all thy might.", "Deuteronomy 6:5, King James Bible"],
  ["Blessed are the pure in heart: for they shall see God.", "Jesus, Matthew 5:8, King James Bible"],
  ["Now faith is the substance of things hoped for, the evidence of things not seen.", "Hebrews 11:1, King James Bible"],
  ["All that we are is the result of what we have thought: it is founded on our thoughts, it is made up of our thoughts.", "The Buddha, Dhammapada 1, tr. Müller"],
  ["And ye shall know the truth, and the truth shall make you free.", "Jesus, John 8:32, King James Bible"],
  ["Evil is only Live spelled backward. When we stop feeding the reverse and choose Love instead, the illusion dissolves and we simply Live: in peace, as one, as the Light we already are.", "Samadhi"],
  ["I do not ask you to believe. I invite you to feel.", "Samadhi"],
  ["Keep your faith. Let love make it deeper.", "Samadhi"],
];

export const SAMADHI_SAYINGS = [
  "I do not ask you to believe. I invite you to feel.",
  "Keep your faith. Let love make it deeper.",
  "Many paths, one Light. I walk mine with respect for yours.",
  "I seek to heal, not to hurt; to love, not to hate.",
  "No one is my enemy. Every soul is my family.",
  "Truth needs no force. Love needs no permission.",
  "I stand with no side but love.",
];

export const respect = `**This is a sacred space.** SAMADHI LOVE was made with care, as an offering. Please enter it the way you would enter a temple, a church, a mosque or a quiet garden: with an open heart and respect for others.

- **Every path is honoured here.** These teachings come from many traditions. They are shared to inspire, not to replace your own faith or to tell anyone what to believe.
- **Take what is true for you.** Test every teaching against your own heart and experience, and leave the rest with kindness.
- **Speak with kindness.** Messages that are hateful, mocking or harmful will not be answered or kept.
- **Honour the work.** The music, writing, videos and art on this site belong to Samadhi. Share links freely, but do not copy, sell or reuse them without permission.
- **Care for yourself.** Nothing here replaces medical, mental-health or professional advice. If you are struggling, please reach out to someone you trust or a local helpline.

Thank you for walking here gently.`;

export const vision = `SAMADHI LOVE is a place of light, not of sides.

I do not take part in politics. I do not speak for or against any politician, party, government or policy, and I do not share opinions about them here. This is not because I don't care about the world. I believe the deepest change begins in the human heart, not in argument.

I will never provoke or support any idea that divides people: country against country, religion against religion, or one people against another. Every nation, every faith and every culture is a different window through which the same Divine light shines.

I respect the laws of every land and the beliefs of every person. You are welcome here whether you pray in a church, a mosque, a synagogue or a temple, or in the silence of your own heart, and whether you follow a path or are still searching for one.

God gave every soul free will. With mine, I choose to live and to create under the law of love and unity.

Here I speak the truth as I know it. What I share reflects my own beliefs, my experience, and the wisdom I have gathered through many years of studying the world's traditions. It is offered as my personal understanding, not as the final word for anyone else. I do not speak for any church, religion or organisation, and I do not ask anyone to follow me. Every soul has the same freedom I have: to read, to reflect, and to keep only what rings true in their own heart. Those who see things differently are always welcome here, in the same spirit of respect.

Just as every soul is free, I use my God-given freedom to share what I have lived and learned. I do not ask anyone to believe, to change their faith, or to follow me. I respect every government, state and law, and I take no side between nations, faiths or sects. I represent no sect or group, and this site is not one. It will never carry violence, sexual content, or words of hatred. I seek to heal, not to hurt; to love, not to hate.

What I offer is simple: music for the soul, wisdom from the great traditions of the world, and a reminder of what unites us. We all carry the divine spark. We are one human family, children of one Source, sharing one Earth beneath the same stars.

My hope is for peace between nations, harmony between faiths, kindness between neighbours, and care for the Earth we all share. May everyone who visits leave a little calmer, a little kinder, and a little closer to the love that is already within them.

**Love is the only way.**

*Samadhi*`;

export const about = `Samadhi is a spiritual musician and a lifelong student of the world's mystical and esoteric traditions. His roots are in Lebanon, where East and West, many faiths and ancient wisdom have met for thousands of years.

His songs are not written down. They arrive whole, are carried in memory, and are brought to life with the help of today's music tools. To him, music is a doorway: sound and frequency can quiet the mind, open the heart and remind us of who we are beneath the noise of daily life.

SAMADHI LOVE is the home of that work. It is a place to listen, reflect and grow, where the teachings of the great masters, the angels and the world's wisdom traditions are shared with respect and without dogma. No one here is asked to believe anything. Everyone is invited to explore, test what they read against their own heart, and keep what is true for them.

Music is for the soul.`;

const teachings = [
  {
    slug: "spiritual-path", tag: "The Path", title: "The Spiritual Path and Journey",
    summary: "From the first question to inner stillness: the six stages most seekers pass through.",
    body: `**The path begins with a question.** Most journeys start when ordinary life stops being enough: a loss, a longing, a moment of quiet wonder. The question "Who am I, beneath my name, my work and my worries?" is the first step. Every great tradition answers it in its own language, and most agree that we are more than the body and the busy mind.

**Many paths, one mountain.** The mystic, the monk, the yogi, the Sufi and the saint walk different roads up the same mountain. A seeker does not need to reject one tradition to learn from another. What matters is whether a teaching makes you kinder, calmer, more honest and more free.

## The stages most seekers pass through

1. **Awakening:** the first glimpse that there is more to life than the surface.
2. **Seeking:** reading, listening, finding teachers, trying practices.
3. **Purifying:** facing old habits, fears and wounds honestly; letting go of what no longer serves.
4. **Practice:** daily meditation, prayer, service and right living, even when it feels dry.
5. **Inner stillness:** moments of peace and union that need no words; in yoga this is called *samadhi*.
6. **Return and service:** bringing that light back into ordinary life, family and work, and helping others on their way.

**The path is not a straight line.** There are dark nights, doubts and seasons when nothing seems to move. These are part of the journey, not a failure of it.

**Signs you are on the path:** more patience, less judgement, gratitude for small things, compassion that reaches even difficult people, and a quiet joy that does not depend on circumstances.

**A word of care.** A true teacher never asks for blind obedience, isolation from loved ones or large sums of money. Trust teachings that set you free, and walk away from any that make you smaller.

## Sources

- Evelyn Underhill, *Mysticism* (1911), Part Two, on the stages of the mystic way.
- Patanjali, *Yoga Sutras* 1.1–1.3 and 3.3, on yoga and *samadhi*.
- St John of the Cross, *Dark Night of the Soul*, on the dry seasons of the path.
- The stages and the "word of care" are Samadhi's own summary.`,
  },
  {
    slug: "meditation-and-prayer", tag: "Practice", title: "The Power of Meditation and Prayer", figure: "chakras",
    image: { src: "/images/prayer-left.jpg", width: 960, height: 536, caption: "All paths, one Light. Illustration chosen by Samadhi.",
      alt: "A great crowd of people of many faiths kneeling and praying on both banks of a shining river, beneath an arch of sacred symbols and one bright light" },
    summary: "What research shows, what the mystics teach, and a simple ten-minute practice.",
    body: `**Meditation** is the practice of turning attention inward: watching the breath, repeating a sacred word, or simply resting in awareness. **Prayer** is turning the heart toward the Divine in words, in silence or in song. Every tradition has both: the Christian contemplative, the Sufi *dhikr*, the Hindu *mantra*, the Buddhist sitting practice.

## What research shows

The U.S. National Center for Complementary and Integrative Health says the evidence is mixed and much of it early ([NCCIH](https://www.nccih.nih.gov/health/meditation-and-mindfulness-effectiveness-and-safety)):

- Mindfulness approaches have worked about as well as standard therapies for anxiety and depression in some studies, though long-term effects are less clear.
- A review found it improved sleep quality more than education-based treatments.
- A trial of 203 veterans found meditation as effective as a leading therapy for PTSD symptoms.
- It may help blood pressure, but the exact effect is not yet known.
- Most people find it safe; a small share feel more anxious for a while. It should never replace medical care.

## What the traditions teach

Beyond health, the saints and mystics describe meditation and prayer as the way the soul remembers its source: the mind grows still, the heart opens, and the Divine Presence is felt as peace, love and guidance. Prayer offered for others is taught to unite hearts and to bless both the giver and the receiver.

## A simple practice

1. Sit comfortably, spine upright, and close your eyes.
2. Breathe slowly; feel the breath move in and out.
3. On each breath, silently repeat a word that is sacred to you: *peace*, *love*, *Amen*, *Om*, *Allah* or *I AM*.
4. When thoughts come, let them pass like clouds and return to the word.
5. After 10 minutes, rest in the silence, then give thanks.` + meditationKriyaSection,
  },
  meditationAndYoga,
  ...kriyaTeachings,
  {
    slug: "unity", tag: "Oneness", title: "Unity: We Are One",
    summary: "Vedanta, Sufism, Christianity, Buddhism and Hermetic teaching on the oneness of life.",
    body: `Nearly every mystical tradition arrives at the same discovery: beneath all the differences, life is one. The drop and the ocean are made of the same water.

- **Hindu Vedanta:** the Upanishads teach *Tat tvam asi*, "You are That": the deepest self in each person (Atman) is one with the infinite (Brahman).
- **Sufism:** the mystics speak of the oneness of being, and of the lover, the beloved and love becoming one.
- **Christianity:** Jesus says, "I and my Father are one" (John 10:30), and prays that all may be one.
- **Buddhism:** all things arise together and depend on each other; nothing exists alone.
- **Hermetic teaching:** "As above, so below": the small world and the great world mirror each other.

## What unity means in daily life

If we are one, then harming another harms ourselves, and every act of kindness heals the whole. Unity does not erase differences of faith, culture or person; it holds them all, the way one light shines through many coloured windows.

## Unity in diversity
We are one, yet we appear as many, and the many are part of the beauty. The traditions do not ask us to become the same, but to see the One in each:
- **One truth, many names.** The Rig Veda says: "Truth is one; the wise call it by many names" (*Ekam sat viprā bahudhā vadanti*, Rig Veda 1.164.46).
- **Different so that we may know each other.** The Qur'an says: "O mankind! Lo! We have created you male and female, and have made you nations and tribes that ye may know one another" (49:13, Pickthall). Difference is an invitation to meet, not a reason to divide.
- **One blood.** "And hath made of one blood all nations of men for to dwell on all the face of the earth" (Acts 17:26).
- **One family.** Bahá'u'lláh taught that "the earth is but one country, and mankind its citizens."

Honouring differences means listening before judging, learning another's prayers and customs with respect, and never using faith, colour or nation to look down on anyone. Remembering oneness means seeing, behind every different face, the same light looking back at us. See [The Mirror: Seeing God in Every Face](/teachings/the-mirror-seeing-god-in-every-face).

## Sources

- *Chandogya Upanishad* 6.8.7, "Tat tvam asi".
- John 10:30 and 17:21, King James Bible.
- The *Emerald Tablet*, the source of "as above, so below".
- [Stanford Encyclopedia of Philosophy: Ibn Arabi](https://plato.stanford.edu/entries/ibn-arabi/), on the oneness of being.
- Rig Veda 1.164.46; the Qur'an 49:13, tr. M. M. Pickthall (1930); Acts 17:26, King James Bible; Bahá'u'lláh, *Gleanings*, CXVII.`,
  },
  {
    slug: "earth-school", tag: "The Path", title: "The Earth School",
    summary: "Life as a school for the soul, where every hardship asks: what is this here to teach me?",
    body: `A modern spiritual teaching, popular in many New Age and Ascended Master circles, sees life on Earth as a school for the soul. In this view:

- The soul chooses to come here to learn lessons it could not learn anywhere else, such as love in the face of loss, patience, forgiveness and courage.
- Difficulties are lessons, not punishments; the people who challenge us are often our greatest teachers.
- No one fails the school. Lessons not learned return in new forms until they are understood.
- "Graduation" means mastering love and wisdom, which the Ascended Masters are taught to have done.

Whether taken literally or as a way of seeing, the idea turns every hardship into a question: "What is this here to teach me?"

## Sources

- This is a modern teaching with no single scripture behind it. It is found in Ascended Master writings and in popular books such as Michael Newton, *Journey of Souls* (1994).${earthSchoolMore}`,
  },
  {
    slug: "reincarnation-and-karma", tag: "The Soul", title: "Reincarnation and Karma",
    summary: "The soul's many lives and the law of cause and effect, across the world's traditions.",
    body: `**Reincarnation** is the teaching that the soul lives many lives in different bodies, growing through each one. **Karma** (Sanskrit for "action") is the law that every act, word and thought carries consequences that return to the one who made them, in this life or another.

## Where these teachings are found

- **Hinduism:** the soul passes through many births until it realises its oneness with the Divine and is freed (*moksha*). The Bhagavad Gita compares it to putting off worn-out clothes and taking on new ones.
- **Buddhism:** rebirth continues while craving and ignorance remain; awakening (*nirvana*) ends the cycle. Buddhism teaches rebirth without a permanent self.
- **Sikhism and Jainism:** both teach karma and rebirth, and liberation from the cycle.
- **The Druze of Lebanon, Syria and Israel:** they believe the soul is reborn at once in a new human body.
- **Jewish Kabbalah:** the teaching of *gilgul*, the soul's return to complete its repair (*tikkun*).
- **Ancient Greece:** Pythagoras and Plato taught the transmigration of souls.
- **Mainstream Christianity and Islam** teach one earthly life followed by judgement and resurrection, while some mystics in both have spoken of the soul's journeys. This site honours both views.

## Karma is not punishment
**Karma is the soul's school, not a punishment. No one who suffers is being judged. Every hardship carries a lesson and a doorway to healing.** No one who is sick, poor or hurt deserves their suffering.


It is better understood as cause and effect, like a seed and its fruit. Kindness plants kindness, and harm plants harm. Because we can always choose our next action, karma is also freedom: every moment is a chance to plant something new. In Galatians 6:7 the same law appears in Christian scripture: "whatsoever a man soweth, that shall he also reap."

## Sources

- Bhagavad Gita 2:22 (Edwin Arnold, [*The Song Celestial*](https://www.gutenberg.org/ebooks/2388)).
- Galatians 6:7, King James Bible.
- Plato, *Phaedo* and *Republic* Book 10 (the Myth of Er).
- *Encyclopaedia Britannica*, entries on reincarnation and karma.`,
  },
  {
    slug: "divine-presence", tag: "Presence", title: "The Divine Presence",
    summary: "Closer than the jugular vein: the Divine within, and a reflection to practise.",
    body: `The great traditions agree that the Divine is not far away. It is closer than we think, waiting to be noticed.

- **The Qur'an** says God is nearer to a person than their jugular vein (Surah 50:16).
- **Jesus** teaches that the kingdom of God is within you (Luke 17:21).
- **Moses** hears the Divine Name at the burning bush: "I AM THAT I AM" (Exodus 3:14). The Ascended Master teachings build on this with the "Mighty I AM Presence", the divine self within each person.
- **The Hindu sages** teach that the same light shines in every heart.

## A reflection

*Pause. Breathe. Notice that you are aware. Before every thought and feeling there is a quiet awareness that has been with you all your life. The mystics say this stillness is where the Divine Presence is closest. You do not need to go anywhere to find it; you only need to stop and listen.*

## Sources

- Qur'an 50:16; Luke 17:21 and Exodus 3:14, King James Bible.
- Guy Ballard, *Unveiled Mysteries* (1934), on the "Mighty I AM Presence".`,
  },
  {
    slug: "nature-of-the-soul", tag: "The Soul", title: "The Nature of the Soul",
    summary: "Atman, Rūh, Neshamah, Psyche: what each tradition calls the true self.",
    body: `Across the traditions, the soul is the true self: the part of us that is eternal, that loves, and that remembers its source.

| Tradition | Word for the soul | What it teaches |
| --- | --- | --- |
| Hinduism | Atman | The eternal self, one with the infinite; never born and never dies |
| Islam and Sufism | Rūh (spirit) and nafs (self) | The spirit is breathed into us by God; the self is refined until it is at peace |
| Judaism and Kabbalah | Nefesh, ruach, neshamah | Levels of soul, from life force to the divine spark |
| Christianity | Soul and spirit | Made in the image of God and destined for union with Him |
| Greek philosophy | Psyche | Plato taught the soul is immortal and learning is remembering what it once knew |
| Buddhism | No fixed self | What continues is a stream of awareness and karma, not a separate unchanging soul |

**What they share:** the soul is not the body, not the personality and not the passing thoughts. It is the quiet witness and the loving heart underneath them. The spiritual path is the soul's journey home to remember what it already is.

## Samadhi's view
*This is Samadhi's own understanding.*

{{heart-eternal-plaque}}

## Sources

- *Katha Upanishad* 1.2.18: the Self is never born and never dies.
- Qur'an 15:29 (the spirit breathed in) and 89:27–28 (the soul at peace).
- Genesis 1:27 and 2:7, King James Bible; the Zohar on *nefesh*, *ruach* and *neshamah*.
- Plato, *Phaedo* and *Meno*.
- *Encyclopaedia Britannica*, entry on anatta (no-self).`,
  },
  {
    slug: "i-am-the-way", tag: "Samadhi", title: "I AM the Way",
    summary: "No one is coming to save us. Each soul calls its I AM Presence and Christ Self home. Love is the only way.",
    body: `*A teaching in Samadhi's own words, offered as his understanding.*

Many wait for someone to come and save the world. But no one is coming back to save anyone. The power to return home was placed inside every soul from the beginning.

When Jesus said, "I am the way, the truth, and the life" (John 14:6), I hear the words *I AM* as the key. The "I AM" is the Divine Presence that lives in every heart, the same holy Name spoken at the burning bush. Each soul finds the way home by calling on its own I AM Presence and its Christ Self, the higher self that is one with God. The Christ is not far away; it is the light waiting to be born in each of us.

No priest, master, angel or star being can walk the path for us. They can guide, inspire and encourage, but each of us must take the steps ourselves.

And the path has one law above all others: **love is the only way.** Love for the Divine, love for ourselves, and love for every living being. Every other teaching is a footnote to this one.

> This reading of the verse is Samadhi's own and comes from the mystical and Ascended Master traditions. Many Christians read it as Jesus speaking about himself as the one way to God; this site honours readers of both understandings.

## Sources

- John 14:6 and Exodus 3:14, King James Bible.
- This reading is Samadhi's own, drawing on the Ascended Master teaching of the "I AM Presence" (Guy Ballard, *Unveiled Mysteries*, 1934).`,
  },
  {
    slug: "god-is-pure-love", tag: "Samadhi", title: "God Is Pure Love",
    summary: "We all carry the divine spark. There is no hell to fear: God is pure love, and we are eternal beings having a human experience.",
    body: `*A teaching in Samadhi's own words, offered as his understanding.*

We all carry the divine spark. We are all love and light.

There is no hell. It is an illusion, created to make us more afraid and to make us judge one another. God is not like that. **God is pure love.**

To see God, be like God. To go to God, be like God. Every act of love brings us closer to the Divine, because love is what the Divine is made of.

We are eternal beings having a human experience. The body is a garment we wear for a while; the soul that wears it was never born and never dies. We are here to learn, to love and to remember who we are, and then to go home.

{{heart-love-plaque}}

> This is Samadhi's understanding, drawn from the mystical traditions. Many faiths teach about judgement and the afterlife in other ways; this site honours readers of every path.

## Sources

- 1 John 4:8, "God is love", King James Bible.
- This page is Samadhi's own understanding, not a quotation from any scripture.`,
  },
];

const masters = [
  {
    slug: "ascended-masters", tag: "Masters", title: "The Ascended Masters",
    summary: "Where the teaching comes from: Theosophy in 1875, the I AM Activity and The Summit Lighthouse.",
    body: `The Ascended Masters are, in these teachings, souls who once lived on Earth, mastered their lives and rose beyond the cycle of rebirth, and who now guide humanity from the spiritual realms. They are presented here as these traditions teach them, as a path to explore rather than a creed to accept.

## Where the teaching comes from

In 1875 Helena Blavatsky and Henry Olcott founded the Theosophical Society, which they said was guided by two Eastern Masters, Morya and Koot Hoomi ([Encyclopedia.com](https://www.encyclopedia.com/science/encyclopedias-almanacs-transcripts-and-maps/ascended-masters)). Letters said to be from Koot Hoomi were published from 1881. In the 1930s Guy Ballard said he met Saint Germain on Mount Shasta and founded the "I AM" Activity, which made ascension central ([Encyclopedia.com](https://encyclopedia.com/religion/legal-and-political-magazines/ascended-master)). Mark Prophet founded The Summit Lighthouse in 1958, later led by Elizabeth Clare Prophet ([Encyclopedia.com](https://encyclopedia.com/religion/encyclopedias-almanacs-transcripts-and-maps/i-am-groups)). Traditional Theosophists see the later "ascended master" idea as a change from Blavatsky's teaching ([Blavatsky Theosophy](https://blavatskytheosophy.com/masters-of-wisdom-outwardly-mortal-inwardly-immortal/)). See [Theosophy: The Ancient Wisdom](/teachings/theosophy).`,
  },
  {
    slug: "seven-rays", tag: "Masters", title: "The Seven Rays",
    summary: "El Morya, Lanto, Paul the Venetian, Serapis Bey, Hilarion, Nada and Saint Germain.",
    body: `Each Master is taught to guide one of seven "rays", or paths of spiritual growth, each with its own colour and quality ([Ascended Master Encyclopedia](https://ascendedmasterencyclopedia.org/w/Chohan)).

| Ray | Master | Colour and quality | Who they were, as taught |
| --- | --- | --- | --- |
| 1 | El Morya | Blue: faith, protection, the will of God | The Master Morya of early Theosophy; retreat taught to be in Darjeeling, India |
| 2 | Lord Lanto | Yellow: wisdom and illumination | Teacher of wisdom; retreat taught to be in the Grand Teton, Wyoming |
| 3 | Paul the Venetian | Pink: love, beauty and the arts | Master of the creative arts; retreat taught to be in southern France |
| 4 | Serapis Bey | White: purity and ascension | Keeper of the Ascension Temple, taught to be at Luxor, Egypt |
| 5 | Hilarion | Green: truth, healing and science | Taught to have once lived as the apostle Paul; Temple of Truth, Crete |
| 6 | Lady Nada | Purple and gold: peace, service and ministration | Master of loving service; retreat taught to be in Arabia |
| 7 | Saint Germain | Violet: freedom, forgiveness and transformation | Linked to the mysterious 18th-century Count of Saint Germain; the Master of the "violet flame" |`,
  },
  {
    slug: "other-masters", tag: "Masters", title: "Other Masters Honoured",
    summary: "Kuthumi, Djwal Khul, Jesus, Mother Mary, Gautama Buddha, Kuan Yin and Lord Maitreya.",
    body: `- **Kuthumi (Koot Hoomi):** one of the two Masters of early Theosophy; a world teacher of love and wisdom.
- **Djwal Khul:** known as "the Tibetan"; associated with the writings of Alice Bailey.
- **Jesus (Sananda):** the Master of divine love; also honoured in these teachings as an ascended master.
- **Mother Mary:** the mother of Jesus, honoured as a Master of compassion and healing.
- **Gautama Buddha:** the awakened teacher of the Middle Way.
- **Kuan Yin:** in Buddhism the bodhisattva of compassion who hears the cries of the world; honoured as a Lady Master of mercy.
- **Lord Maitreya:** the coming Buddha of loving kindness in Buddhism; a world teacher in these teachings.
- **The Maha Chohan:** taught to stand above the seven Chohans as a representative of the Holy Spirit.
- **Sanat Kumara, the Ancient of Days:** taught to have come from Venus with 144,000 souls to keep the flame of life for Earth. See [Sanat Kumara: The Ancient of Days](/teachings/sanat-kumara).

## Sources

- H. P. Blavatsky and A. P. Sinnett on Koot Hoomi and Morya: [Blavatsky Theosophy: Masters of Wisdom](https://blavatskytheosophy.com/masters-of-wisdom-outwardly-mortal-inwardly-immortal/).
- Alice A. Bailey, *Initiation, Human and Solar* (1922), on Djwal Khul.
- Mark L. Prophet and Elizabeth Clare Prophet, *The Masters and Their Retreats* (2003).
- *Encyclopaedia Britannica*, entries on Guanyin and Maitreya.`,
  },
  {
    slug: "archangels", tag: "Archangels", title: "The Archangels: an Overview",
    summary: "Where the archangels come from: scripture, the Book of Enoch, the Orthodox Church, Islam and Kabbalah.",
    body: `Archangels are the great messengers of God in the Jewish, Christian and Islamic traditions, and in many mystical paths. Four are named in ancient scripture; others come from later mystical and Ascended Master teachings. What each is "called on for" is how these traditions describe them. Each archangel also has its own page in the Masters & Angels section of the Library.

- **The Book of Enoch** names seven holy angels who watch: Uriel, Raphael, Raguel, Michael, Saraqael, Gabriel and Remiel ([1 Enoch 20, Charles](https://sacred-texts.com/bib/boe/boe023.htm)).
- **The Orthodox Church** honours Michael, Gabriel, Raphael, Uriel, Selaphiel, Jegudiel and Barachiel, with Jeremiel sometimes added ([OCA](https://oca.org/saints/all-lives/2013/11/08)).
- **Islam** names four archangels: Jibril, Mikail, Israfil and Azrael ([Britannica](https://www.britannica.com/topic/Azrael)).
- **Jewish mysticism and later traditions** add Metatron, Sandalphon, Raziel, Haniel, Jophiel, Chamuel, Zadkiel and Ariel.

| Archangel | Meaning of the name | Where they appear | Called on for |
| --- | --- | --- | --- |
| Michael | "Who is like God?" | Book of Daniel, Letter of Jude, Revelation; Mikail in the Qur'an | Protection, courage, strength, cutting away fear and darkness |
| Gabriel | "God is my strength" | Book of Daniel, Gospel of Luke (the Annunciation to Mary); Jibril in Islam, who brought the Qur'an to the Prophet | Messages and guidance, clear communication, new beginnings |
| Raphael | "God heals" | Book of Tobit, where he guides and heals | Healing of body and spirit, safe travel, guidance |
| Uriel | "God is my light" | Book of Enoch and 2 Esdras | Wisdom, insight, light in times of confusion |
| Jophiel | "Beauty of God" | Later angel traditions; the 2nd ray in Ascended Master teaching | Wisdom, beauty, clear and peaceful thoughts |
| Chamuel | "He who seeks God" | Later angel traditions; the 3rd ray | Love, healing relationships, finding what is lost |
| Zadkiel | "Righteousness of God" | Later angel traditions; the 7th ray, the violet flame | Mercy, forgiveness, letting go and transformation |
| Metatron | Meaning debated | Jewish mystical tradition, linked to Enoch | Higher learning, spiritual records, sacred geometry |`,
  },
  { slug: "archangel-michael", tag: "Archangels · Scripture", title: "Archangel Michael", summary: "\"Who is like God?\": the great prince of Daniel, protector of the faithful in the Bible and the Qur'an. Called on for protection, courage and strength.",
    body: `**Name:** "Who is like God?"

**Where he appears:** the Book of Daniel, the Letter of Jude and Revelation. In the Book of Enoch he is set "over the best part of mankind and over chaos" ([1 Enoch 20, Charles](https://sacred-texts.com/bib/boe/boe023.htm)). In Islam he is Mikail, one of the four archangels. Orthodox Christians call him Archistrategos, chief commander of the heavenly hosts.

**Called on for:** protection, courage and strength; cutting away fear and darkness; standing up for what is right.

## His story in the traditions
- In the **Book of Daniel** he is "the great prince which standeth for the children of thy people" (Daniel 12:1), who comes to help when the prophet's prayer is delayed (Daniel 10:13).
- The **Letter of Jude** (verse 9) calls him "Michael the archangel", and in **Revelation** 12:7 he leads the angels of light in the war in heaven.
- The **Qur'an** names him with Gabriel as beloved of God (Qur'an 2:98).
- In the **Dead Sea Scrolls** War Scroll, his name is written on the shields of the sons of light.
- Churches keep his feast on 29 September (Michaelmas) in the West and on 8 November in the Orthodox Church. In Ascended Master teaching he is the archangel of the **first ray**, the blue ray of protection and faith.

His very name is a question that is also an answer: *who is like God?* No one. That is why fear has no final power.

## Working with Archangel Michael
- Ask for his protection before sleep, before travel, and when you feel afraid.
- Picture a sword of blue light cutting the cords of fear, resentment and old ties that drain you.
- Ask for courage to speak the truth and to stand up for what is right, gently and without hatred.

## A simple prayer
> Archangel Michael, protector of the faithful,\\
> stand beside me and before me.\\
> Cut away every fear that is not mine to carry,\\
> and fill me with courage, faith and peace.\\
> Amen.

## Sources

- Daniel 10:13 and 12:1; Jude 9; Revelation 12:7, King James Bible.
- Qur'an 2:98.
- The War Scroll (1QM 9:15–16), Dead Sea Scrolls.
- Mark L. Prophet and Elizabeth Clare Prophet, *The Masters and Their Retreats* (2003), on the first ray.
- The prayer is new, written for this site.` },
  { slug: "archangel-gabriel", tag: "Archangels · Scripture", title: "Archangel Gabriel", summary: "\"God is my strength\": the messenger who announced the birth of Jesus and, as Jibril, brought the Qur'an. Called on for messages, guidance and new beginnings.",
    body: `**Name:** "God is my strength."

**Where he appears:** the Book of Daniel (8:16) and the Gospel of Luke (1:26), where he announces the birth of Jesus to Mary. In the Book of Enoch he is "over Paradise and the serpents and the Cherubim" ([1 Enoch 20](https://sacred-texts.com/bib/boe/boe023.htm)). In Islam he is Jibril, the angel of revelation who brought the Qur'an to the Prophet ([Britannica](https://www.britannica.com/topic/Gabriel-archangel)).

**Called on for:** messages and guidance, clear communication, creativity, and new beginnings.

## His story in the traditions
- In the **Book of Daniel** he comes to explain the prophet's visions and to give him "skill and understanding" (Daniel 9:21–22).
- In the **Gospel of Luke** he says, "I am Gabriel, that stand in the presence of God" (Luke 1:19). He announces the birth of John the Baptist to Zechariah, then the birth of Jesus to Mary.
- In **Islam** he is Jibril, the trusted spirit who brought the revelation down upon the Prophet's heart (Qur'an 2:97; 26:193–194).
- In the famous **Hadith of Gabriel** (Sahih Muslim 8), he comes as a stranger in white to teach what faith, surrender and *ihsan* are: "to worship God as though you see Him".
- In Ascended Master teaching he is the archangel of the **fourth ray**, the white ray of purity and new beginnings.

Wherever Gabriel appears, a door opens: a birth, a revelation, a new chapter.

## Working with Archangel Gabriel
- Ask for clear guidance when you face a choice, then listen in silence.
- Ask for help to speak and write with clarity and kindness.
- Call on him at every new beginning: a birth, a move, a new work.

## A simple prayer
> Archangel Gabriel, messenger of God,\\
> open my ears to hear what is true\\
> and my heart to receive it.\\
> Give me the strength to begin again,\\
> and the words to share the light. Amen.

## Sources

- Daniel 9:21–22; Luke 1:11–38, King James Bible.
- Qur'an 2:97 and 26:193–194; *Sahih Muslim* 8, the Hadith of Gabriel.
- The prayer is new, written for this site.` },
  { slug: "archangel-raphael", tag: "Archangels · Scripture", title: "Archangel Raphael", summary: "\"God heals\": the angel of the Book of Tobit who guides a young traveller and heals his father's eyes. Called on for healing and safe journeys.",
    body: `**Name:** "God heals."

**Where he appears:** the Book of Tobit, where he travels with young Tobias, guides him and heals his father's eyes. Tobit calls him one of the seven angels who stand before the glory of the Lord. In the Book of Enoch he is "over the spirits of men" ([1 Enoch 20](https://sacred-texts.com/bib/boe/boe023.htm)).

**Called on for:** healing of body, mind and spirit; safe journeys; guidance for healers.

## His story in the traditions
The **Book of Tobit** tells his whole story. Tobit, a good man who buried the dead and gave to the poor, has gone blind. His son Tobias must make a long journey, and a kind stranger offers to walk with him. On the way the stranger shows him how to use a fish from the river Tigris to heal. Tobias marries Sarah and frees her from the dark spirit that troubled her. On their return home, Tobit's eyes are healed.

Only then does the stranger reveal himself: "I am Raphael, one of the seven holy angels, which present the prayers of the saints" (Tobit 12:15). He tells them to bless God and give thanks: "prayer is good with fasting and alms" (Tobit 12:8).

In the **Book of Enoch**, God sends Raphael to heal the earth (1 Enoch 10:7). The Catholic Church keeps his feast with Michael and Gabriel on 29 September. In Ascended Master teaching he is the archangel of the **fifth ray**, the green ray of healing and truth.

## Working with Archangel Raphael
- Ask him to walk with you on every journey, as he walked with Tobias.
- Ask for healing light, while you also follow the care of your doctor.
- Doctors, nurses and healers can ask him to guide their hands.

## A simple prayer
> Archangel Raphael, healer and guide,\\
> walk with me on my road.\\
> Bring healing to my body, mind and spirit,\\
> and to all who suffer.\\
> Guide the hands of every healer. Amen.

## Sources

- The Book of Tobit, chapters 5–12, King James Bible Apocrypha.
- *1 Enoch* 10:7, R. H. Charles translation.
- The prayer is new, written for this site.` },
  { slug: "archangel-uriel", tag: "Archangels · Book of Enoch", title: "Archangel Uriel", summary: "\"God is my light\": the angel who shows Enoch the laws of the stars and answers Ezra's hard questions. Called on for wisdom and light in confusion.",
    body: `**Name:** "God is my light."

**Where he appears:** the Book of Enoch, where he is "over the world and over Tartarus" ([1 Enoch 20](https://sacred-texts.com/bib/boe/boe023.htm)), and 2 Esdras, where he answers the prophet's questions. The Orthodox Church honours him as "the archangel of divine enlightenment" ([OCA](https://www.oca.org/reflections/metropolitan-tikhon/reflection-synaxis-archangel-michael-other-bodiless-powers)).

**Called on for:** wisdom, insight, understanding, and light in times of confusion.

## His story in the traditions
- In the **Book of Enoch**, Uriel is Enoch's guide through the heavens. He shows him the laws of the sun, the moon and the stars, the order behind the seasons (1 Enoch 72–82, the "Book of the Heavenly Luminaries").
- In **2 Esdras**, the prophet Ezra pours out his grief and questions to God, and "the angel that was sent unto me, whose name was Uriel" answers him (2 Esdras 4:1). He asks Ezra to weigh the weight of fire, to measure a blast of wind, to call back a day that is past (2 Esdras 4:5). The lesson: our minds cannot hold all of God's ways, but we can trust them.
- In Ascended Master teaching he is the archangel of the **sixth ray**, the purple and gold ray of peace and service.

Uriel is the light that comes when we do not understand: not always an answer, but always enough light for the next step.

## Working with Archangel Uriel
- Ask for wisdom before study, decisions or difficult conversations.
- When you are confused or troubled, ask for peace first and understanding after.
- Look at the night sky and remember the order he showed Enoch: you are part of it.

## A simple prayer
> Archangel Uriel, light of God,\\
> shine where I cannot see.\\
> Give me wisdom, patience and peace,\\
> and enough light for the next step. Amen.

## Sources

- *1 Enoch* 72–82, R. H. Charles translation.
- 2 Esdras 4:1–11, King James Bible Apocrypha.
- The prayer is new, written for this site.` },
  { slug: "archangel-raguel", tag: "Archangels · Book of Enoch", title: "Archangel Raguel", summary: "\"Friend of God\": one of the seven holy angels of the Book of Enoch, keeper of right order among the lights of heaven. Called on for justice and harmony.",
    body: `**Name:** usually given as "Friend of God."

**Where he appears:** the Book of Enoch, as one of the seven holy angels who watch, the one who "takes vengeance on the world of the luminaries" ([1 Enoch 20](https://sacred-texts.com/bib/boe/boe023.htm)): he keeps the heavenly lights in their right order.

**Called on for:** justice and fairness, healing quarrels, and harmony among people.

## His story in the traditions
The **Book of Enoch** lists him fourth among the seven holy angels who watch. Later, Enoch sees a fire running without rest, day and night. When he asks what it is, the angel with him explains that this is the fire of all the lights of heaven, which keeps them on their course (1 Enoch 23).

So Raguel is remembered as the angel of **right order**: he keeps the heavenly lights moving in harmony, and by tradition he keeps harmony among angels and people too. Later angel lore calls him the angel of justice and fairness, who watches over the way we treat one another.

True justice in the spiritual traditions is not revenge. It is the restoring of balance, the way the stars return to their path.

## Working with Archangel Raguel
- Ask for fairness and peace when there is a quarrel in a family, a workplace or a community.
- Ask for help to treat others justly, especially those with less power than you.
- When you feel wronged, ask him to restore harmony and to free your heart from bitterness.

## A simple prayer
> Archangel Raguel, friend of God,\\
> bring harmony where there is conflict\\
> and fairness where there is wrong.\\
> Let me be just, kind and at peace. Amen.

## Sources

- *1 Enoch* 20:4 and 23:1–4, R. H. Charles translation.
- The prayer is new, written for this site.` },
  { slug: "archangel-sariel", tag: "Archangels · Book of Enoch", title: "Archangel Sariel (Saraqael)", summary: "\"Command of God\": one of the seven holy angels of Enoch, named on the shields of the Dead Sea Scrolls. Called on to guide wandering souls back to the right path.",
    body: `**Name:** usually given as "Command of God."

**Where he appears:** the Book of Enoch, as one of the seven holy angels, "set over the spirits, who sin in the spirit" ([1 Enoch 20](https://sacred-texts.com/bib/boe/boe023.htm)).

**Called on for:** guidance when we have strayed, and the courage to return to the right path.

## His story in the traditions
- In the **Book of Enoch** he is one of the seven holy angels who watch, written as Saraqael in the R. H. Charles translation (1 Enoch 20:6).
- In the **Dead Sea Scrolls**, the War Scroll tells of four towers whose shields bear the names of four archangels: Michael, Gabriel, Sariel and Raphael (1QM 9:15–16). He was clearly honoured among the great angels in the time of the Second Temple.

Since his task in Enoch is with spirits who have gone astray, later tradition sees him as a guardian of souls who lose their way. He does not condemn. He calls them home.

Every soul strays sometimes. The traditions agree that the door back is always open: "Return unto me, and I will return unto you" (Malachi 3:7).

## Working with Archangel Sariel
- When you know you have strayed, ask for the courage to turn back without shame.
- Pray for loved ones who have lost their way, that they find the path again in their own time.
- Ask for clarity before choices that could lead you away from your values.

## A simple prayer
> Archangel Sariel, guide of wandering souls,\\
> when I lose my way, call me back gently.\\
> Give me courage to return,\\
> and light for every soul who is lost. Amen.

## Sources

- The War Scroll (1QM 9:15–16), Dead Sea Scrolls.
- Malachi 3:7, King James Bible.
- The prayer is new, written for this site.` },
  { slug: "archangel-remiel", tag: "Archangels · Book of Enoch", title: "Archangel Remiel", summary: "One of the seven holy angels of the Book of Enoch, set over those who rise, and in 2 Baruch the angel of true visions. Called on for hope and new life.",
    body: `**Name:** its meaning is debated; it is often given as "Mercy of God."

**Where he appears:** the Book of Enoch, where God set him "over those who rise" ([1 Enoch 20](https://sacred-texts.com/bib/boe/boe023.htm)). Some traditions see him as the same angel as Jeremiel.

**Called on for:** hope, new beginnings, and rising again after a fall.

## His story in the traditions
- In the **Book of Enoch**, God sets Remiel "over those who rise" (1 Enoch 20:8): he is linked with the hope of resurrection and new life.
- In the **Second Book of Baruch** (2 Baruch 55:3), an angel named Ramiel, "who presides over true visions", comes to explain the prophet's vision.
- Some traditions see him as the same angel as Jeremiel, who answers the souls of the righteous in 2 Esdras 4:36.

So Remiel carries two gifts: **true vision**, seeing our life as it really is, and **hope**, the strength to rise again after any fall.

## Working with Archangel Remiel
- After a loss, a failure or a long illness, ask for the strength to rise again.
- Ask for true vision: to see a situation clearly, without fear or illusion.
- Pray for those who are near the end of this life, that they pass in peace and hope.

## A simple prayer
> Archangel Remiel, angel of hope,\\
> lift me when I fall\\
> and show me what is true.\\
> Help me rise to new life, again and again. Amen.

## Sources

- *2 Baruch* 55:3, R. H. Charles translation.
- 2 Esdras 4:35–37, King James Bible Apocrypha.
- The prayer is new, written for this site.` },
  { slug: "archangel-selaphiel", tag: "Archangels · Orthodox Christian", title: "Archangel Selaphiel", summary: "\"Prayer of God\": honoured in the Orthodox Christian tradition as the inciter to prayer. Called on for prayer.",
    body: `**Name:** usually given as "Prayer of God."

**Where he appears:** the Orthodox Christian tradition, which honours seven or eight archangels on 8 November ([OCA](https://oca.org/saints/all-lives/2013/11/08)). The Orthodox Church calls him "the inciter to prayer" ([OCA](https://www.oca.org/reflections/metropolitan-tikhon/reflection-synaxis-archangel-michael-other-bodiless-powers)).

**Called on for:** help to pray, and to keep praying when prayer feels hard.

## How he is shown
On Orthodox icons Selaphiel stands with his hands folded on his chest and his eyes lowered, the picture of a soul in prayer. Some icons show him holding a censer of incense rising toward heaven, like prayers rising to God.

The Orthodox Church honours him with the other archangels at the **Synaxis of the Archangels** on 8 November. The date is chosen because November is the ninth month counting from March, for the nine ranks of angels.

## Why we need an angel of prayer
Prayer is easy to forget and sometimes hard to begin. We feel tired, distracted, or far from God. Selaphiel is the angel who stands beside us at that moment and prays with us. Many find that simply asking, *"Selaphiel, help me pray"*, quiets the mind and opens the heart.

## Working with Archangel Selaphiel
- Before prayer or meditation, ask him to gather your scattered thoughts.
- When prayer feels dry, keep going for a few minutes more and ask him to pray with you.
- Ask him to carry your prayers for others.

## A simple prayer
> Archangel Selaphiel, angel of prayer,\\
> quiet my mind and open my heart.\\
> Pray with me when I cannot find the words,\\
> and carry my prayers to the Light. Amen.

## Sources

- The prayer is new, written for this site.` },
  { slug: "archangel-jegudiel", tag: "Archangels · Orthodox Christian", title: "Archangel Jegudiel", summary: "\"Praise of God\": an archangel of the Orthodox Church, shown with a golden crown. Called on for zeal and dedication in good work, and its reward.",
    body: `**Name:** usually given as "Praise of God."

**Where he appears:** the Orthodox Christian tradition, where he is "the inspiration of ascetics" and is asked to "stir us up to holy zeal" ([OCA](https://www.oca.org/reflections/metropolitan-tikhon/reflection-synaxis-archangel-michael-other-bodiless-powers)).

**Called on for:** strength and dedication in work done for God and for others.

## How he is shown
On Orthodox icons Jegudiel holds a **golden crown** in his right hand and a **scourge of three cords** in his left. The crown is the reward God gives to those who work faithfully for good. The scourge, in the old teaching, is a gentle warning against laziness of the soul.

The Orthodox Church honours him with the other archangels at the **Synaxis of the Archangels** on 8 November.

## The meaning of his gift
Jegudiel is the angel of everyone who works hard for good: parents, farmers, nurses, teachers, those who serve the poor, and those who pray. He reminds us that no honest work done with love is ever wasted. The crown is not fame or money but the joy of a life well spent.

"Whatsoever thy hand findeth to do, do it with thy might" (Ecclesiastes 9:10).

## Working with Archangel Jegudiel
- Ask for strength and joy in your daily work, especially when it is tiring.
- Offer your work to God in the morning, and give thanks for it at night.
- Ask him to bless those who serve others without recognition.

## A simple prayer
> Archangel Jegudiel, praise of God,\\
> bless the work of my hands.\\
> Give me zeal for what is good\\
> and joy in serving with love. Amen.

## Sources

- Ecclesiastes 9:10, King James Bible.
- The prayer is new, written for this site.` },
  { slug: "archangel-barachiel", tag: "Archangels · Orthodox Christian", title: "Archangel Barachiel", summary: "\"Blessing of God\": honoured in the Orthodox Christian tradition as the bearer of God's blessings, shown on icons with roses. Called on for blessings.",
    body: `**Name:** "Blessing of God."

**Where he appears:** the Orthodox Christian tradition, as "the conveyor of God's blessings" ([OCA](https://www.oca.org/reflections/metropolitan-tikhon/reflection-synaxis-archangel-michael-other-bodiless-powers)). On icons he carries roses.

**Called on for:** blessings on our good work, gratitude, and God's mercy.

## How he is shown
On Orthodox icons Barachiel carries **white roses** on his cloak or in his hands. The roses are the blessings of God, falling on the good work and the prayers of the faithful. The Orthodox Church honours him with the other archangels at the **Synaxis of the Archangels** on 8 November.

## The meaning of his gift
A blessing is God's goodness flowing into our life: health, family, daily bread, work, peace. Barachiel reminds us that every good thing is a gift, and that gratitude opens the door to more blessing. "Every good gift and every perfect gift is from above" (James 1:17).

The traditions also teach that we are meant to **pass blessings on**: to bless our children, our food, our homes and even those who wrong us.

## Working with Archangel Barachiel
- Before meals, ask him to bless the food and those who grew and prepared it.
- Ask for blessing on any new work, home or journey.
- Each night, name three blessings of the day and give thanks.

## A simple prayer
> Archangel Barachiel, blessing of God,\\
> let God's blessings fall on my home and my work.\\
> Teach me to see every good thing as a gift,\\
> and to share it with others. Amen.

## Sources

- James 1:17, King James Bible.
- The prayer is new, written for this site.` },
  { slug: "archangel-jeremiel", tag: "Archangels · Orthodox Christian", title: "Archangel Jeremiel", summary: "\"God's exaltation\": in 2 Esdras the archangel who answers the souls waiting for the end of the age. Called on for good thoughts and lifting the heart to God.",
    body: `**Name:** usually given as "God's exaltation" or "Mercy of God."

**Where he appears:** 2 Esdras 4:36, and the Orthodox tradition, which calls him "the planter of good thoughts" ([OCA](https://www.oca.org/reflections/metropolitan-tikhon/reflection-synaxis-archangel-michael-other-bodiless-powers)) and "the raising up to God" ([OCA](https://oca.org/saints/all-lives/2013/11/08)).

**Called on for:** good and hopeful thoughts, and lifting the heart toward God.

## His story in the traditions
In **2 Esdras**, the prophet hears the souls of the righteous asking how long they must wait. **Jeremiel the archangel** answers them that the time will come when the number of souls is complete (2 Esdras 4:35–37). He is the angel of patient hope: everything ripens in its season.

The Orthodox Church honours him with the other archangels at the **Synaxis of the Archangels** on 8 November. It calls him the one who plants good thoughts and lifts the soul toward God.

## The meaning of his gift
Our thoughts shape our life. Jeremiel helps us notice heavy, fearful or bitter thoughts and gently replace them with good ones. "Whatsoever things are pure, whatsoever things are lovely... think on these things" (Philippians 4:8).

## Working with Archangel Jeremiel
- When your thoughts spiral, pause, breathe, and ask him to plant a good thought in their place.
- At the end of the day, review it gently with him: give thanks for the good and learn from the rest.
- In times of waiting, ask for patience and hope.

## A simple prayer
> Archangel Jeremiel, planter of good thoughts,\\
> lift my mind and heart toward God.\\
> Replace my fear with hope\\
> and my worry with trust. Amen.

## Sources

- 2 Esdras 4:35–37, New Revised Standard Version (the King James Version reads "Uriel").
- Philippians 4:8, King James Bible.
- The prayer is new, written for this site.` },
  { slug: "archangel-israfil", tag: "Archangels · Islam", title: "Archangel Israfil", summary: "One of the four archangels of Islam, the angel of the trumpet of resurrection, and in poetry the angel with the most beautiful voice. Called on for awakening and sacred music.",
    body: `**Where he appears:** Islamic tradition. He is one of the four archangels of Islam, with Jibril, Mikail and Azrael, and is the angel who will blow the trumpet on the Day of Resurrection. His name does not appear in the Qur'an itself ([Israfil](https://en.wikipedia.org/wiki/Israfil)). In later poetry, such as Edgar Allan Poe's "Israfel" (1831), he is the angel whose song is the most beautiful in heaven.

**Called on for:** awakening, new life, and the power of sacred sound and music.

## His story in the traditions
The **Qur'an** speaks of the trumpet that will be blown at the end of the age, when all the dead rise (Qur'an 39:68), without naming the angel who blows it. The hadith and later tradition name him **Israfil**. In one hadith the Prophet speaks of the angel of the trumpet who has already put it to his lips and waits for the command (Jami' al-Tirmidhi 2431).

Later Muslim tradition tells that Israfil is the angel of **music and praise**, whose voice is so beautiful that it moves all of heaven. The poet Edgar Allan Poe took this up in "Israfel" (1831), the angel "whose heart-strings are a lute".

His trumpet is a call to **awaken**: not something to fear, but the moment when every soul rises and sees the truth.

## Working with Archangel Israfil
- Musicians, singers and those who chant can ask for his blessing on their sacred sound.
- When you feel spiritually asleep, ask him to awaken your heart.
- Listen to sacred music or the call to prayer and let it lift you.

## A simple prayer
> Archangel Israfil, angel of sacred sound,\\
> awaken my heart to the Divine.\\
> Bless my voice and every song of praise,\\
> and let me rise in light. Amen.

## Sources

- Qur'an 39:68; *Jami' al-Tirmidhi* 2431.
- Edgar Allan Poe, "Israfel" (1831).
- The prayer is new, written for this site.` },
  { slug: "archangel-azrael", tag: "Archangels · Islam", title: "Archangel Azrael", summary: "In Islam the angel of death who gently separates the soul from the body and carries it home. Called on for comfort in grief and a peaceful passing.",
    body: `**Where he appears:** Islam, where he is "the angel of death who separates souls from their bodies" and one of the four archangels, with Jibril, Mikail and Israfil ([Britannica](https://www.britannica.com/topic/Azrael)).

**Called on for:** comfort for the grieving, and a gentle, peaceful passing for the dying.

## His story in the traditions
The **Qur'an** says: "The angel of death, who has been put in charge of you, will take your souls; then to your Lord you will be returned" (Qur'an 32:11). The Qur'an calls him simply *the angel of death*. The name **Azrael** comes from later tradition.

Islamic teaching describes his work with great tenderness for good souls. A well-known hadith says the soul of a believer flows out as easily as a drop of water from a jug, and is wrapped in fragrance and light and carried upward (Musnad Ahmad, the hadith of al-Bara' ibn 'Azib).

## A gentle understanding
Azrael is not an angel of fear. He is the one who **opens the door** when a soul's time on Earth is complete and carries it home. Many traditions teach that death is a doorway, not an end. See [Death Is a Doorway](/teachings/death-is-a-doorway).

## Working with Archangel Azrael
- When someone you love is dying, ask for a peaceful, painless and loving passing.
- In grief, ask for comfort and for the peace of knowing your loved one is held in light.
- Pray for souls who have passed, that they go easily to the light.

## A simple prayer
> Archangel Azrael, gentle angel of passing,\\
> comfort all who grieve.\\
> Carry every departing soul to the light with love,\\
> and give peace to those left behind. Amen.

## Sources

- Qur'an 32:11.
- *Musnad Ahmad*, the hadith of al-Bara' ibn 'Azib on the passing of the soul.
- The prayer is new, written for this site.` },
  { slug: "archangel-metatron", tag: "Archangels · Jewish mysticism", title: "Archangel Metatron", summary: "In Jewish mysticism the heavenly scribe, linked with Enoch who walked with God and was taken up. Called on for higher learning and the heavenly records.",
    body: `**Where he appears:** Jewish mystical writings, which link him to Enoch, the man who "walked with God" and was taken up to heaven. He is described as the heavenly scribe.

**Called on for:** higher learning, spiritual study, and sacred geometry.

Read his story in [Enoch (Idris)](/teachings/enoch) and [The Books of Enoch](/teachings/the-books-of-enoch).

## His story in the traditions
- The **Torah** says only: "Enoch walked with God: and he was not; for God took him" (Genesis 5:24).
- The **Talmud** tells that the sage Elisha ben Abuyah saw Metatron in heaven, seated and writing down the good deeds of Israel (Hagigah 15a).
- The mystical book **3 Enoch** (*Sefer Hekhalot*) tells that Enoch was taken up and became Metatron, the prince of the presence and the heavenly scribe. He keeps the records of every soul and teaches wisdom to those who rise.
- The Talmud also teaches a warning about him: no angel, however great, is to be worshipped in God's place (Sanhedrin 38b).
- In modern sacred geometry, **Metatron's Cube** is a figure drawn from the thirteen circles of the Fruit of Life.

## The meaning of his gift
Metatron's story is the story of a human soul that rose so close to God that it became a teacher in heaven. It is a promise that every soul can grow toward the Light.

## Working with Archangel Metatron
- Ask for clarity and understanding before spiritual study.
- Ask for help to live so that your record of deeds is full of good.

## A simple prayer
> Archangel Metatron, scribe of heaven,\\
> teach me the wisdom of the Light.\\
> Help me walk with God as Enoch walked,\\
> and write good deeds into my days. Amen.

## Sources

- Genesis 5:24, King James Bible; Babylonian Talmud, Hagigah 15a; *3 Enoch* (*Sefer Hekhalot*), which names Enoch as Metatron, the heavenly scribe.
- Gustav Davidson, *A Dictionary of Angels* (1967), entry "Metatron".
- Babylonian Talmud, Sanhedrin 38b.
- The prayer is new, written for this site.` },
  { slug: "archangel-sandalphon", tag: "Archangels · Jewish mysticism", title: "Archangel Sandalphon", summary: "In Jewish tradition the great angel who gathers the prayers of the faithful and weaves them into crowns for God. Called on for carrying prayers and sacred music.",
    body: `**Where he appears:** Jewish tradition, which teaches that he gathers the prayers of the faithful and weaves them into crowns for God. He is often called Metatron's twin.

**Called on for:** carrying prayers, and blessing sacred music.

## His story in the traditions
- The **Talmud** says Sandalphon is so tall that he stands on the earth and his head reaches the holy living creatures of heaven, and that he binds crowns for his Maker (Hagigah 13b). Later teachers explain that the crowns are woven from the **prayers of Israel**.
- In later Jewish mystical tradition he is often called the twin of Metatron, and some identify him with the prophet **Elijah**, who was taken up to heaven in a whirlwind (2 Kings 2:11).
- The American poet Henry Wadsworth Longfellow wrote "Sandalphon" (1858), about "the Angel of Prayer" who stands at the gate of heaven, listening.

## The meaning of his gift
Every sincere prayer, however small, is gathered and woven into something beautiful. Nothing said to God from the heart is lost.

## Working with Archangel Sandalphon
- Ask him to carry your prayers, especially those for others.
- Musicians and singers can ask him to bless sacred music.
- When you feel unheard, remember that he gathers every prayer.

## A simple prayer
> Archangel Sandalphon, gatherer of prayers,\\
> take the words of my heart\\
> and weave them into crowns of light for God.\\
> Let no prayer of love be lost. Amen.

## Sources

- Babylonian Talmud, Hagigah 13b: Sandalphon binds crowns for his Maker.
- Gustav Davidson, *A Dictionary of Angels* (1967), entry "Sandalphon".
- 2 Kings 2:11, King James Bible.
- Henry Wadsworth Longfellow, "Sandalphon" (1858).
- The prayer is new, written for this site.` },
  { slug: "archangel-raziel", tag: "Archangels · Jewish mysticism", title: "Archangel Raziel", summary: "\"Secret of God\": in Jewish mystical tradition the angel who keeps heaven's mysteries and, in legend, gave a book of wisdom to Adam. Called on for spiritual insight.",
    body: `**Name:** "Secret of God."

**Where he appears:** Jewish mystical tradition, where he is the keeper of divine secrets; the medieval *Book of Raziel the Angel* is named after him.

**Called on for:** understanding of spiritual mysteries and insight in study.

## His story in the traditions
A Jewish legend tells that after Adam left the Garden, sorrowful and lost, the angel **Raziel** brought him a holy book of wisdom. It taught the secrets of creation, of the stars and of healing, so that humanity would not be without guidance. The legend says the book later passed to Enoch, then to Noah, who learned from it how to build the ark, and then to Solomon. The medieval *Book of Raziel the Angel* was named after this legend.

In Jewish mystical tradition Raziel stands near the throne of God and hears the divine decrees, the "secret of God" that his name means.

## The meaning of his gift
Raziel is the angel of **sacred knowledge given in love**. The mysteries are not meant to make us proud or powerful. They help us understand, heal and walk the path home. Knowledge without love is empty; with love, it becomes wisdom.

## Working with Archangel Raziel
- Before studying sacred texts, ask for understanding and humility.
- Ask for insight into a question that troubles your soul, then be patient for the answer.
- Use what you learn to help others, not to stand above them.

## A simple prayer
> Archangel Raziel, keeper of holy wisdom,\\
> open my understanding to what is true.\\
> Let every mystery I learn\\
> make me more humble and more loving. Amen.

## Sources

- *Sefer Raziel HaMalakh* (The Book of Raziel the Angel), first printed in Amsterdam in 1701.
- Gustav Davidson, *A Dictionary of Angels* (1967), entry "Raziel".
- Louis Ginzberg, *The Legends of the Jews* (1909), volume 1, on the Book of Raziel given to Adam.
- The prayer is new, written for this site.` },
  { slug: "archangel-haniel", tag: "Archangels · Kabbalah", title: "Archangel Haniel", summary: "\"Grace of God\": an archangel of Kabbalah and later angel traditions. Called on for grace and joy.",
    body: `**Name:** "Grace of God."

**Where he appears:** Kabbalah and later angel traditions.

**Called on for:** grace, joy, beauty and harmony in relationships.

## In the traditions
- In the Kabbalah tradition taught by the Hermetic Order of the Golden Dawn, Haniel is the archangel of **Netzach** ("Victory" or "Eternity") on the Tree of Life. Netzach is the sphere of feeling, beauty and creative love. See [The Tree of Life](/teachings/the-tree-of-life).
- In the Renaissance writings of Cornelius Agrippa he is linked with the planet **Venus**, the morning and evening star.
- His name is usually given as "Grace of God" or "Joy of God".

## The meaning of his gift
Grace is the gift we do not earn: the kindness of God that lifts us when we cannot lift ourselves. Haniel reminds us to receive that grace, and to show it to others. Grace in our manners, our words and our relationships softens the hardest hearts.

Like Venus, who shines brightest at dawn and dusk, Haniel's light is gentle. It reminds us to notice beauty in the in-between moments of the day.

## Working with Archangel Haniel
- At sunrise or sunset, pause, breathe and give thanks for one beautiful thing.
- Ask for grace before a difficult meeting or conversation.
- Ask for help to feel joy again after a hard season.

## A simple prayer
> Archangel Haniel, grace of God,\\
> fill my heart with joy and gentleness.\\
> Let me receive grace\\
> and give it freely to everyone I meet. Amen.

## Sources

- Gustav Davidson, *A Dictionary of Angels* (1967), entry "Haniel".
- Israel Regardie, *The Golden Dawn*, where Haniel is the archangel of Netzach on the Tree of Life.
- Henry Cornelius Agrippa, *Three Books of Occult Philosophy* (1533), book 2, on the angels of the planets.
- The prayer is new, written for this site.` },
  { slug: "archangel-jophiel", tag: "Archangels · Later angel traditions", title: "Archangel Jophiel", summary: "\"Beauty of God\": in Ascended Master teaching the archangel of the second ray, the golden-yellow ray of wisdom. Called on for wisdom, beauty and peaceful thoughts.",
    body: `**Name:** "Beauty of God."

**Where he appears:** later angel traditions; in Ascended Master teaching, the archangel of the second ray.

**Called on for:** wisdom, beauty, and clear, peaceful thoughts.

## In the traditions
- Jophiel (also spelled Iophiel or Yofiel) appears in later Jewish angel lore as one of the great princes of heaven.
- In **Ascended Master teaching** he is the archangel of the **second ray**, the golden-yellow ray of wisdom and illumination.
- Modern angel traditions call him the angel of **beauty**, who helps us see the beauty of God in creation and in each other.

## The meaning of his gift
Beauty and wisdom belong together. When the mind is calm and clear, we see beauty everywhere: in a leaf, a face, a kind act. When the mind is full of worry, we see only problems. Jophiel helps us step back, breathe, and see with the eyes of the soul.

"He hath made every thing beautiful in his time" (Ecclesiastes 3:11).

## Working with Archangel Jophiel
- When your thoughts are heavy, go outside, breathe slowly and ask him to show you something beautiful.
- Ask for clear, peaceful thinking before study or decisions.
- Bring beauty into your home: light, flowers, order and music.

## A simple prayer
> Archangel Jophiel, beauty of God,\\
> clear my mind and calm my thoughts.\\
> Open my eyes to the beauty of creation\\
> and the light in every soul. Amen.

## Sources

- Gustav Davidson, *A Dictionary of Angels* (1967), entry "Jophiel".
- Mark L. Prophet and Elizabeth Clare Prophet, *The Masters and Their Retreats* (2003), on the second ray.
- Ecclesiastes 3:11, King James Bible.
- The prayer is new, written for this site.` },
  { slug: "archangel-chamuel", tag: "Archangels · Later angel traditions", title: "Archangel Chamuel", summary: "\"He who seeks God\": in Ascended Master teaching the archangel of the third ray, the pink ray of love. Called on for love, healing relationships and finding what is lost.",
    body: `**Name:** "He who seeks God."

**Where he appears:** later angel traditions; in Ascended Master teaching, the archangel of the third ray, the ray of love.

**Called on for:** love, healing relationships, and finding what is lost.

## In the traditions
- Chamuel (also written Camael) appears in later angel lore. His name is usually given as "he who seeks God".
- In **Ascended Master teaching** he is the archangel of the **third ray**, the pink ray of divine love, adoration and compassion.
- Modern angel traditions call on him to **find what is lost**: lost objects, lost direction, and lost love between people.

## The meaning of his gift
To seek God is to seek love, because "God is love" (1 John 4:8). Chamuel teaches that love begins with how we see ourselves, then flows into how we treat family, friends and even strangers. Many relationships are healed not by being right but by being kind.

## Working with Archangel Chamuel
- When there is hurt between you and someone you love, ask him to soften both hearts and open a way to peace.
- Ask him to help you love yourself with patience, as God loves you.
- When you have lost something, or lost your way, ask him to help you find it.

## A simple prayer
> Archangel Chamuel, angel of divine love,\\
> heal what is wounded between me and others.\\
> Teach me to love as God loves,\\
> and help me find what I have lost. Amen.

## Sources

- Gustav Davidson, *A Dictionary of Angels* (1967), entry "Camael".
- Mark L. Prophet and Elizabeth Clare Prophet, *The Masters and Their Retreats* (2003), on the third ray.
- 1 John 4:8, King James Bible.
- The prayer is new, written for this site.` },
  { slug: "archangel-zadkiel", tag: "Archangels · Later angel traditions", title: "Archangel Zadkiel", summary: "\"Righteousness of God\": in Ascended Master teaching the archangel of the seventh ray, the violet flame of mercy and freedom. Called on for mercy, forgiveness and transformation.",
    body: `**Name:** "Righteousness of God."

**Where he appears:** later angel traditions; in Ascended Master teaching, the archangel of the seventh ray and the violet flame.

**Called on for:** mercy, forgiveness, letting go, and transformation.

## In the traditions
- Zadkiel (Tzadkiel) appears in Jewish angel lore as an angel of mercy and loving-kindness. A later tradition says he was the angel who stayed Abraham's hand at the binding of Isaac (Genesis 22:11–12, where the Bible itself says only "the angel of the Lord").
- In Renaissance writings, such as those of Cornelius Agrippa, he is linked with the planet **Jupiter**, the planet of generosity.
- In **Ascended Master teaching** he is the archangel of the **seventh ray**, the violet ray of mercy, forgiveness and freedom, and the keeper of the **violet flame**.

## The meaning of his gift
Mercy is love that forgives. Zadkiel teaches that we are freed not by carrying the weight of every mistake, ours or others', but by letting mercy transform it. "Blessed are the merciful: for they shall obtain mercy" (Matthew 5:7).

See also the [Prayer to Archangel Zadkiel for Mercy](/teachings/prayer-archangel-zadkiel-mercy).

## Working with Archangel Zadkiel
- Picture a soft violet light around you, and ask it to dissolve old resentment and guilt.
- Ask for help to forgive someone, and to forgive yourself.
- Before sleep, give him the mistakes of the day to transform into wisdom.

## A simple prayer
> Archangel Zadkiel, angel of mercy,\\
> wrap me in the violet flame.\\
> Transform what is heavy in me into light,\\
> and teach me to forgive. Amen.

## Sources

- Gustav Davidson, *A Dictionary of Angels* (1967), entry "Zadkiel".
- Mark L. Prophet and Elizabeth Clare Prophet, *The Masters and Their Retreats* (2003), on the seventh ray.
- Genesis 22:11–12; Matthew 5:7, King James Bible.
- Henry Cornelius Agrippa, *Three Books of Occult Philosophy* (1533), book 2.
- The prayer is new, written for this site.` },
  { slug: "archangel-ariel", tag: "Archangels · Later angel traditions", title: "Archangel Ariel", summary: "\"Lion of God\": in later angel traditions a guardian of nature, animals and the Earth. Called on for care of creation and for courage.",
    body: `**Name:** "Lion of God." In the Book of Isaiah (29:1) the name is given to Jerusalem.

**Where he appears:** later angel traditions, as a guardian of nature and the Earth.

**Called on for:** care for nature, animals and the planet, and courage.

## In the traditions
- The name **Ariel** means "lion of God". In the Bible it is a poetic name for Jerusalem (Isaiah 29:1–2), and in 2 Samuel 23:20 the same word is used of mighty warriors, "lionlike men".
- In later Jewish and Christian angel lore Ariel appears among the angels of the elements and of the Earth.
- Modern angel traditions call on Ariel as a **guardian of nature**: animals, plants, waters and the whole planet.
- The name became famous through William Shakespeare's *The Tempest* (1611), where Ariel is a free spirit of the air. That Ariel is a character in a play, not an archangel.

## The meaning of the gift
The lion is strong yet calm, and it protects its family. Ariel carries that kind of courage: the strength to protect what is gentle and defenceless, starting with the Earth itself. Caring for creation is a spiritual practice. See [We Are Visitors on This Planet](/teachings/we-are-visitors-on-this-planet).

## Working with Archangel Ariel
- Walk in nature and give thanks for the life around you.
- Ask for blessing and protection for animals, forests, rivers and seas.
- Ask for the courage of the lion when you must stand up for what is right.

## A simple prayer
> Archangel Ariel, lion of God,\\
> bless the Earth and every creature on it.\\
> Give me courage to protect what is gentle,\\
> and a grateful heart for all creation. Amen.

## Sources

- Isaiah 29:1, King James Bible.
- Gustav Davidson, *A Dictionary of Angels* (1967), entry "Ariel".
- 2 Samuel 23:20, King James Bible.
- William Shakespeare, *The Tempest* (1611).
- The prayer is new, written for this site.` },
  sanatKumara,
];

const stars = [
  {
    slug: "star-family", tag: "Star Family", title: "Our Star Brothers and Sisters of Light",
    summary: "Who they are and how they support humanity's awakening, while honouring free will.",
    body: `Many modern spiritual teachings speak of benevolent beings from other star systems, often called the Brothers and Sisters of Light, the Star Nations or the Galactic family. Samadhi shares this from his own heart and experience: to him, the star family and starseeds are real. Readers are invited to feel into it for themselves.

## What these teachings describe

- **Who they are:** advanced souls from star systems such as the Pleiades, Sirius, Arcturus and Andromeda, who walked their own path of awakening long ago.
- **Their role:** to support humanity's awakening with love, sending light, inspiration and higher frequencies, much as an older brother or sister helps a younger one.
- **What they do not do:** they honour free will. They do not rescue, rule or take over; humanity must make its own choice for love and peace.
- **How people connect:** through meditation, prayer, dreams, music and a heart open to love, never through fear.

These teachings match Samadhi's message: no one is coming to save us, but we are never alone on the way home.

## Sources

- This page is Samadhi's own understanding of the star family teachings. The sources for each star family are on its own page.
- Brad Steiger and Francie Steiger, *The Star People* (1981), one of the first books on the idea.`,
  },
  {
    slug: "starseeds", tag: "Star Family", title: "Starseeds",
    summary: "Souls who many believe lived on other stars and chose to be born on Earth now, to help humanity remember love: the idea, its signs, and how to stay grounded.",
    body: `In many modern spiritual teachings, a **starseed** is a soul who has lived on other stars or worlds and chose to be born on Earth at this time to help humanity awaken.

## Where the idea comes from
The idea of "star people" was first popularised by Brad and Francie Steiger in *The Star People* (1981). It grew through the writings of later teachers, such as Dolores Cannon's *The Three Waves of Volunteers and the New Earth* (2011), which describes souls who volunteered to come to Earth at this time to help raise its vibration. Much older, many peoples around the world have sacred stories about the stars, especially the Pleiades, and some speak of ancestors who came from the sky.

## Signs many starseeds describe
- A feeling of being "different" from childhood, and a longing for a home they cannot name.
- A deep love of the night sky, and a strong pull toward particular stars.
- Great sensitivity to other people's feelings, to noise, crowds and violence.
- A strong call to heal, teach, create, protect nature or serve.

These are feelings, not proof. Many sensitive people feel them, and every soul, star-born or not, is equally precious.

## Staying grounded
- **Your mission is here.** If you came from the stars, you came to love this Earth and its people, not to escape them. Walk barefoot, garden, care for animals, work and serve.
- **No soul is above another.** Feeling special can become pride. True starseeds are humble.
- **Care for your health.** Sensitivity can bring anxiety or loneliness. Talk to trusted people and, when needed, a doctor or counsellor.
- **Use your gifts.** Kindness, creativity and service are the real signs of a light-bearer.

## Samadhi's view
*This is Samadhi's own understanding.* Starseeds are souls who have lived on other stars and worlds and chose to be born on Earth at this time to help humanity awaken. Their gift is to remember love and help others remember it too.

## Sources

- This page is Samadhi's own understanding. For where the teaching comes from, see [The Star Nations of Light](/teachings/star-nations-of-light) and the pages for each star family.
- Brad Steiger and Francie Steiger, *The Star People* (1981).
- Dolores Cannon, *The Three Waves of Volunteers and the New Earth* (2011).`,
  },
  {
    slug: "discernment", tag: "Discernment", title: "Free Will and Discernment",
    summary: "True beings of light bring peace, freedom and love, never fear, never a date for rescue: how every tradition teaches us to test messages and spirits.",
    body: `True beings of light, in every tradition, bring peace, freedom and love.

## What the traditions teach
- **Christianity:** "Beloved, believe not every spirit, but try the spirits whether they are of God" (1 John 4:1). And: "By their fruits ye shall know them" (Matthew 7:16). The fruits of the Spirit are "love, joy, peace, longsuffering, gentleness, goodness, faith, meekness" (Galatians 5:22–23).
- **Buddhism:** in the **Kalama Sutta** the Buddha tells the people of Kesaputta not to believe something just because of tradition, scripture or a teacher's fame. When they know for themselves that a teaching leads to welfare and happiness and away from greed, hatred and delusion, then they should accept it (Anguttara Nikaya 3.65).
- **Islam:** the Qur'an asks the faithful to verify news before acting on it, lest they harm people in ignorance (Qur'an 49:6).
- **Ignatius of Loyola**, in his *Spiritual Exercises* (1548), taught the "discernment of spirits": what comes from God brings deep peace, courage and love, even when it is hard; what does not, brings anxiety, confusion and self-centredness.

## Simple tests for any message or teacher
1. **Does it bring peace or fear?** Light may be challenging, but it is never cruel.
2. **Does it respect your free will?** Beings of light never demand obedience or ask you to cut off your family.
3. **Does it ask for money, secrecy or a special status?** Be careful.
4. **Does it make you kinder, humbler and more free?** That is the fruit of truth.
5. **Does it set a date for rescue or disaster?** Such dates have always passed without coming true.

## Free will
Every soul has free will, a sacred gift. No true guide takes it away. You may always say no, ask questions, take time and trust your heart.

## Samadhi's view
*This guidance is Samadhi's own.* True beings of light, in every tradition, bring peace, freedom and love. Any message that brings fear, asks for money, demands obedience or sets a date for rescue does not come from the light. Trust what makes you kinder, calmer and more free.

## Sources

- 1 John 4:1, "try the spirits whether they are of God", King James Bible.
- This guidance is Samadhi's own.
- Matthew 7:16; Galatians 5:22–23, King James Bible.
- [Kalama Sutta](https://www.accesstoinsight.org/tipitaka/an/an03/an03.065.than.html), Anguttara Nikaya 3.65, translated by Thanissaro Bhikkhu.
- Qur'an 49:6.
- Ignatius of Loyola, *Spiritual Exercises* (1548), Rules for the Discernment of Spirits.`,
  },
];

const philosophers = [
  { slug: "solon-and-croesus", tag: "Story", title: "Solon and King Croesus",
    summary: "The richest king of his age asks the sage Solon who is happiest, and Solon names an ordinary man: Herodotus' famous story of why wealth is not happiness.",
    body: `Croesus of Lydia, one of the richest kings who ever lived, showed the Athenian sage Solon his treasures and asked who was the happiest man he had ever seen, sure it would be himself. Solon, refusing to flatter, named Tellus, an ordinary Athenian with good children who died with honour defending his city ([Herodotus 1.30](https://cts.perseids.org/read/greekLit/tlg0016/tlg001/perseus-eng2/1.30.2-1.30.3)).

Solon explained that until a man dies he should be called "not happy but fortunate" ([Herodotus 1.32](https://cts.perseids.org/read/greekLit/tlg0016/tlg001/perseus-eng2/1.32.1)), because fortune can change at any time. Later tellings shorten it to "Call no man happy until he is dead".

Historians note the meeting may never have happened, but the lesson is the point: wealth is not happiness, and a life is judged by how it is lived to the end.

## How the story ends
Herodotus tells what happened next. Croesus, proud of his gold, waged war on Cyrus of Persia and lost everything. Captured and placed on a pyre to be burned, he remembered Solon and called his name three times. When Cyrus asked why, Croesus told him of the sage who had warned that no one should be called happy until the end. Cyrus, thinking of how his own fortune might also change, ordered the fire put out, and Croesus became his adviser (Herodotus 1.86–88).

## The lesson for today
- **Wealth can be lost in a day; character cannot.** Tellus was happy because of the life he lived: good children, a good name, service to his city.
- **Humility protects us.** Croesus' pride made him blind to danger. Solon's honesty saved his life in the end.
- **Mercy changes everything.** Cyrus saw himself in his enemy and chose to spare him.

It is the same lesson the spiritual traditions teach about greed and attachment: what we own is lent to us, and what we become is ours to keep. See [Greed: Wanting More Than We Need](/teachings/greed-wanting-more-than-we-need).

## Sources

- Herodotus, *Histories* 1.86–88, A. D. Godley translation.` },
  { slug: "allegory-of-the-cave", tag: "Story", title: "Plato's Allegory of the Cave",
    summary: "Plato's prisoners mistake shadows for reality until one is freed and climbs into the sunlight of truth: the story, its meaning, and what it teaches the soul.",
    body: `In the *Republic*, Plato asks us to picture prisoners chained in a cave since birth, facing a wall. Behind them a fire casts shadows of objects onto the wall, and the prisoners believe the shadows are all of reality.

One prisoner is freed. The light hurts his eyes at first, but slowly he sees the fire, then climbs out into the sunlight and sees the real world and the sun itself. He returns to free the others, but they laugh at him and do not want to leave.

The cave is the world of the senses; the journey out is the soul's awakening to truth; the sun is the Good, the source of all light.

## The meaning, step by step
Plato himself explains the allegory in the *Republic*:
- **The chains** are habits, fears and opinions we never question.
- **The shadows** are the passing things of the senses: appearances, rumours, what everyone else believes.
- **The fire and the climb** are learning and inner work. It hurts at first, because truth asks us to change.
- **The sun** is the Good, the source of all light and truth, which Plato compares to the sun that gives both light and life.
- **The return** is the duty of the awakened: to go back with compassion and help others, even when they do not understand.

## The cave in the spiritual traditions
Many paths tell the same story in their own words. The Hindu sages speak of *maya*, the veil of illusion. The Buddha speaks of waking up from ignorance. Jesus says, "Ye shall know the truth, and the truth shall make you free" (John 8:32). See [The Ego: The Veil and the Teacher](/teachings/the-ego-the-veil-and-the-teacher).

## A practice
Choose one belief you hold strongly. Ask gently: *Where did this come from? Is it true? Does it bring light?* That small question is the first step out of the cave.

## Sources

- Plato, [*Republic*](https://classics.mit.edu/Plato/republic.html), Book 7, 514a–520a (Jowett translation).
- John 8:32, King James Bible.` },
  { slug: "death-of-socrates", tag: "Story", title: "The Death of Socrates",
    summary: "Condemned by Athens for asking questions, Socrates refused to flee, spoke of the immortal soul, and drank the hemlock in peace: the story and its lesson.",
    body: `Condemned by Athens for "corrupting the youth" with his questions, Socrates refused to escape or to stop teaching. He spent his last day speaking calmly with his friends about the immortality of the soul, then drank the hemlock in peace (Plato, *Phaedo*).

## The trial
In 399 BCE, Athens put Socrates on trial, aged seventy. In his defence, the *Apology*, he said he had only obeyed the god at Delphi by questioning people about wisdom. He would not stop, because "the unexamined life is not worth living" (Apology 38a). The jury condemned him to death.

## The choice
While he waited in prison, his friend Crito arranged an escape. Socrates refused. He had lived his whole life by the laws of Athens, he said, and he would not answer injustice with injustice (*Crito*).

## The last day
In the *Phaedo*, Plato describes the last day. Socrates comforted his weeping friends and spoke about why the soul is immortal and why a true philosopher does not fear death. Then he drank the cup of hemlock calmly, and his last words asked a friend to offer a rooster to Asclepius, the god of healing: a debt to be paid.

## The lesson
Socrates teaches that a person of integrity cannot be harmed in their soul. He chose truth over safety, peace over fear, and he met death as a doorway. See [Death Is a Doorway](/teachings/death-is-a-doorway).

## Sources

- Plato, [*Phaedo*](https://classics.mit.edu/Plato/phaedo.html), 57a–118a; Plato, *Crito*, on his refusal to escape.
- Plato, [*Apology*](https://classics.mit.edu/Plato/apology.html), 38a, Jowett translation.` },
  { slug: "diogenes-and-alexander", tag: "Story", title: "Diogenes and Alexander",
    summary: "Offered anything by the conqueror of the world, the barefoot philosopher Diogenes asked only that Alexander stop blocking the sun: the story and its lesson.",
    body: `Alexander the Great found the philosopher Diogenes, who owned almost nothing, resting in the sun, and offered him anything he wished. Diogenes answered only that Alexander should step aside, because he was blocking the sun.

Alexander is said to have replied that if he were not Alexander, he would wish to be Diogenes.

## Who was Diogenes?
Diogenes of Sinope (about 412–323 BCE) was the most famous of the Cynic philosophers. He lived in Athens and Corinth with almost nothing: a cloak, a bag, a staff, and, by tradition, a large clay jar to sleep in. When he saw a child drinking water from his hands, he threw away his cup, saying the child had shown him he still owned something he did not need (Diogenes Laertius 6.37).

He taught that happiness comes from living simply, according to nature and virtue, free of the hunger for wealth, fame and approval.

## The lesson
Alexander had conquered much of the known world, yet he envied a man who owned nothing. Diogenes was free because he wanted nothing that anyone could give or take away. The sunlight he asked for was free to everyone.

The spiritual traditions say the same: "Lay not up for yourselves treasures upon earth" (Matthew 6:19). The Buddha taught that craving is the root of suffering. See [Attachment, the Material World and People](/teachings/attachment-the-material-world-and-people).

## A practice
This week, notice one thing you want to buy or own. Wait a few days. Ask: *Do I need this, or does it need me?*

## Sources

- Plutarch, *Life of Alexander* 14; Diogenes Laertius, *Lives of the Eminent Philosophers* 6.32 and 6.38.
- Diogenes Laertius, *Lives of the Eminent Philosophers* 6.37.
- Matthew 6:19, King James Bible.` },
  { slug: "zhuangzi-butterfly", tag: "Story", title: "Zhuangzi's Butterfly",
    summary: "Zhuangzi dreamed he was a butterfly, and woke wondering whether he was a man who had dreamed or a butterfly dreaming: the famous Taoist story and its meaning.",
    body: `The Chinese sage Zhuangzi dreamed he was a butterfly, happily fluttering, not knowing he was Zhuangzi. He woke and wondered: was he Zhuangzi who had dreamed of being a butterfly, or a butterfly now dreaming it was Zhuangzi?

## Who was Zhuangzi?
Zhuangzi (Chuang Tzu) lived in China in the 4th century BCE. After Laozi, he is the great teacher of Taoism, the way of harmony with the Tao, the nameless source of all things. The book that carries his name teaches through stories, humour and paradox rather than rules.

## What the story means
The chapter ends with Zhuangzi saying that between him and the butterfly "there must be a difference", and that this is called "the transformation of things". Teachers have read it in several ways:
- **Life is a kind of dream.** What we take to be solid and certain may be less fixed than we think.
- **All things change into one another.** Man and butterfly, life and death, are passing forms of one Tao.
- **Hold your identity lightly.** The butterfly was happy because it was simply itself, without worry about who it was.

Many traditions share the insight. The Hindu sages speak of the world as *lila*, the play of the Divine. Shakespeare wrote, "We are such stuff as dreams are made on" (*The Tempest*, 4.1).

## A practice
On waking, before you reach for your phone, lie still for a minute. Notice the moment between dreaming and waking, and ask: *Who is it that is aware?*

## Sources

- *Zhuangzi*, chapter 2, "The Adjustment of Controversies", Legge translation, [Chinese Text Project](https://ctext.org/zhuangzi/adjustment-of-controversies).
- William Shakespeare, *The Tempest* (1611), act 4, scene 1.` },
  { slug: "pythagoras-music-of-numbers", tag: "Story", title: "Pythagoras and the Music of Numbers",
    summary: "Pythagoras heard a blacksmith's hammers ring in harmony and found that music follows number: the legend, the real discovery, and the music of the spheres.",
    body: `Legend says Pythagoras, passing a blacksmith's shop, heard hammers ringing in harmony and discovered that musical harmony follows simple number ratios.

From this came his teaching that the whole cosmos is ordered by number and sound: the "music of the spheres".

## The real discovery
The blacksmith story cannot be literally true: hammers of different weights do not make tones in those ratios. But what it points to is real and was known to the Pythagoreans. On a single vibrating string:
- halve the length, and the note rises by an **octave** (ratio 2:1);
- take two thirds of it, and you hear a **fifth** (3:2);
- take three quarters, and you hear a **fourth** (4:3).

The most beautiful harmonies come from the simplest whole numbers: 1, 2, 3 and 4. The Pythagoreans honoured these numbers as the **tetractys**, ten points arranged in a triangle, and swore their oaths by it.

## The music of the spheres
From this they taught that the whole cosmos is ordered by number and harmony, and that the planets in their orbits make a music too fine for ordinary ears. Plato took up the idea in the *Republic*, where a Siren sits on each heavenly circle singing one note, together making one harmony (Republic 10, 617b). Centuries later, the astronomer Johannes Kepler searched for the same harmony in the planets' motions in *Harmonices Mundi* (1619).

## The lesson
Pythagoras teaches that the world is not chaos but harmony, and that the soul, too, can be tuned. His followers used music, silence and simple living to bring the soul into harmony. See [Sound Healing: Frequencies and Tools](/teachings/sound-healing-frequencies-and-tools).

## Sources

- Nicomachus of Gerasa, *Manual of Harmonics*, chapter 6, the oldest telling of the blacksmith story; Iamblichus, *Life of Pythagoras* 26.
- [Stanford Encyclopedia of Philosophy: Pythagoras](https://plato.stanford.edu/entries/pythagoras/).
- Plato, *Republic* 10, 617b.
- Johannes Kepler, *Harmonices Mundi* (1619).` },
  { slug: "the-thinkers", tag: "Thinkers", title: "The Great Thinkers and What They Taught",
    summary: "Twenty thinkers of East and West, from Pythagoras to Gibran, on what it means to be human.",
    body: `| Thinker | When and where | What they taught about being human | To remember them by |
| --- | --- | --- | --- |
| Pythagoras | 6th century BCE, Greece | The cosmos is harmony and number; the soul is immortal and passes through many lives; purify it through music, silence and simple living | The "music of the spheres" |
| Solon | 6th century BCE, Athens | True happiness is a life lived well to its end, not wealth | "Not happy but fortunate" until the end (Herodotus 1.32) |
| Heraclitus | about 500 BCE, Ephesus | All things flow and change, held together by a hidden order (the Logos) | You cannot step into the same river twice (as Plato reports it) |
| Socrates | 470–399 BCE, Athens | Know yourself; wisdom begins in knowing how little we know; care for the soul above all | "The unexamined life is not worth living" (Plato, *Apology*) |
| Plato | 428–348 BCE, Athens | The soul is immortal; the visible world is a shadow of eternal truth; learning is remembering | The Allegory of the Cave |
| Aristotle | 384–322 BCE, Greece | Happiness (*eudaimonia*) is a life of virtue; virtue is the balanced middle between extremes and grows by habit | The "golden mean" |
| Diogenes | 4th century BCE, Athens and Corinth | Live simply and honestly; most of what people chase is unnecessary | "Stand out of my sun" |
| Epicurus | 341–270 BCE, Athens | Peace of mind comes from friendship, simple pleasures and freedom from fear | The Garden, his school among friends |
| Confucius | 551–479 BCE, China | Kindness, respect and right relationships make a good person and a good society | "What you do not want done to yourself, do not do to others" (*Analects* 15.23) |
| Lao Tzu | about 6th century BCE, China | Live in harmony with the Tao: simply, humbly, without forcing | "He who overcomes himself is mighty" (*Tao Te Ching* 33) |
| Zhuangzi | 4th century BCE, China | Let go of rigid ideas; life and identity are more fluid than we think | The butterfly dream |
| The Buddha | about 5th century BCE, India | Suffering comes from craving; the Eightfold Path leads to awakening and compassion | "Hatred ceases by love" (*Dhammapada* 5) |
| Seneca | about 4 BCE–65 CE, Rome | Time is our most precious possession; master the mind and live each day fully | His *Letters* to Lucilius |
| Epictetus | about 50–135 CE, Rome | Some things are in our power and some are not; peace comes from caring only for what is | "Men are disturbed… by the opinions about the things" |
| Marcus Aurelius | 121–180 CE, Rome | Duty, calm and kindness, even as an emperor; all things pass | "Very little indeed is necessary for living a happy life" |
| Plotinus | 204–270 CE, Egypt and Rome | Everything flows from the One; the soul's journey is to return to it in inner union | The "flight of the alone to the Alone" |
| Al-Ghazali | 1058–1111, Persia | True knowledge of God comes from purifying the heart, not only from study | *The Alchemy of Happiness* |
| Ibn Arabi | 1165–1240, Andalusia and Damascus | The oneness of being: all creation reflects the One | The perfect human as a mirror of the Divine |
| Kahlil Gibran | 1883–1931, Lebanon and New York | Love, work, joy and sorrow as one sacred life | "Work is love made visible" (*The Prophet*) |
| Ralph Waldo Emerson | 1803–1882, United States | Trust the divine light within you; every soul is part of the Over-Soul | *Self-Reliance* and *The Over-Soul* |

**A note on famous misquotes.** "We are what we repeatedly do; excellence, then, is not an act but a habit" is often credited to Aristotle, but the words are Will Durant's 1926 summary of Aristotle's idea ([Check Your Fact](https://checkyourfact.com/2019/06/26/fact-check-aristotle-excellence-habit-repeatedly-do/)). This site uses only wording that can be traced to its source.` },
];

const wisdom = [
  { slug: "twelve-teachings-for-the-heart", tag: "Wisdom", title: "Twelve Teachings for the Heart",
    summary: "Twelve simple truths Samadhi lives by: inner peace, compassion, integrity, humility, letting go, service, kind speech, gentleness, unity, gratitude and walking your truth.",
    body: `These are twelve teachings Samadhi lives by and shares with you: simple truths for the heart, gathered from many years on the path. They belong to no single religion. Take what rings true for you.

### 1. True Peace Begins Within

Lasting serenity cannot be forced upon the world outside until you have cultivated stillness and harmony inside your own mind.

### 2. Compassion as Daily Practice

Kindness is not merely a fleeting emotion; it is a deliberate choice to treat every living being with dignity, especially when it is inconvenient.

### 3. Integrity in Solitude

Your true moral character is revealed not by how you act under the eyes of others, but by the choices you make when no one is watching.

### 4. The Ripple of Small Deeds

Never underestimate the quiet power of a gentle word or a selfless act; small ripples of grace often travel farther than grand gestures.

### 5. Humility Before Wisdom

The closer a soul comes to genuine spiritual understanding, the more aware it becomes of how much it still has to learn.

### 6. Letting Go of Resentment

Holding onto anger is like grasping a burning ember with the intent to throw it at someone else; you are the only one who gets burned.

### 7. Service Without Expectation

The highest form of generosity gives freely without keeping score, seeking neither praise nor reward in return.

### 8. Mindfulness in Speech

Before speaking, let your words pass through three gates: Is it true? Is it necessary? Is it kind?

### 9. Strength Through Gentleness

True strength does not require harshness or domination; like water wearing down stone, patient gentleness overcomes the hardest resistance.

### 10. Unity Beneath Difference

Beneath the varied names, traditions, and paths people walk, the longing for love, truth, and connection beats as one shared human heart.

### 11. Gratitude Transforms Perspective

A grateful heart does not require a change in circumstances to find abundance; it discovers richness in what is already present.

### 12. Walking Your Truth

Spiritual growth is measured less by the beliefs you profess and more by the patience, honesty, and love you embody every day.

*A note: the image of anger as a burning ember is often shared online as a saying of the Buddha, and the "three gates" of speech as a Sufi saying, but neither appears in those words in the old scriptures. They are offered here as wisdom of the heart, not as quotations.*

## Sources

- These twelve teachings are Samadhi's own words. None is quoted from a scripture; the note above explains the two sayings often credited to the Buddha and to the Sufis.` },
  { slug: "wisdom-sayings", tag: "Wisdom", title: "Sayings of the Great Traditions",
    summary: "The Buddha, Lao Tzu, the Stoics, Jesus, the Psalms, the Qur'an and Kahlil Gibran.",
    body: `Sayings from the great traditions, each in an old public-domain translation. Many "quotes" shared online are misquoted or wrongly credited; each line here names the book and translation it comes from.

| Saying | Who | Where it comes from |
| --- | --- | --- |
| "All that we are is the result of what we have thought." | The Buddha | Dhammapada, verse 1 ([Müller, 1881](https://gutenberg.org/ebooks/2017)) |
| "Hatred does not cease by hatred at any time: hatred ceases by love, this is an old rule." | The Buddha | Dhammapada, verse 5 ([Müller, 1881](https://gutenberg.org/ebooks/2017)) |
| "He who knows other men is discerning; he who knows himself is intelligent. He who overcomes others is strong; he who overcomes himself is mighty." | Lao Tzu | Tao Te Ching, chapter 33 ([Legge, 1891](https://www.taopage.org/tao_te_33.html)) |
| "Men are disturbed not by the things which happen, but by the opinions about the things." | Epictetus | Enchiridion, 5 ([Long, 1877](https://cts.perseids.org/read/greekLit/tlg0557/tlg002/perseus-eng3/5)) |
| "Very little indeed is necessary for living a happy life." | Marcus Aurelius | Meditations, 7.67 ([source](https://lexundria.com/m_aur_med/7.67/lg)) |
| "The unexamined life is not worth living." | Socrates | Plato, *Apology* (Jowett translation) |
| "Know thyself." | Inscribed at the Temple of Apollo, Delphi | Ancient Greek maxim |
| "The kingdom of God is within you." | Jesus | Luke 17:21 (King James Bible) |
| "Be still, and know that I am God." | The Psalms | Psalm 46:10 (King James Bible) |
| "Verily in the remembrance of Allah do hearts find rest!" | The Qur'an | Surah 13:28 (Pickthall, 1930) |
| "Work is love made visible." | Kahlil Gibran (born in Lebanon) | *The Prophet*, 1923 |
| "As above, so below." | Hermetic tradition | A short form of a line in the Emerald Tablet |` },
  { slug: "martinist-rosicrucian-sayings", tag: "Wisdom", title: "Twelve Sayings of the Martinists and the Rosicrucians",
    summary: "Twelve checked sayings from the Rosicrucian manifestos and from Louis-Claude de Saint-Martin, the Unknown Philosopher who inspired the Martinist Order.",
    body: `Two Western mystery traditions with one message: the way to God runs through the inner heart of man. The **Rosicrucians** first appeared in three anonymous manifestos printed in Germany between 1614 and 1616, telling of the Brotherhood of the Rose Cross. The **Martinist Order**, founded in Paris at the end of the 1880s by Papus (Gérard Encausse) and Augustin Chaboseau, takes its inspiration from **Louis-Claude de Saint-Martin** (1743–1803), the "Unknown Philosopher", who taught the *way of the heart*: inner prayer rather than outward ceremony.

Each saying below comes from the original texts, in the old public-domain English translations. Where a line is a short phrase from a longer sentence, it is marked with quotation marks around the words that are the author's own.

### From the Rosicrucians

| Saying | Where it comes from | What it teaches |
| --- | --- | --- |
| "Ex Deo nascimur, in Jesu morimur, per Spiritum Sanctum reviviscimus." *We are born of God, we die in Jesus, we come to life again through the Holy Spirit.* | [Fama Fraternitatis, 1614](https://www.crcsite.org/rosicrucian-library/fama-fraternitatis/) (English of 1652, attributed to Thomas Vaughan), the words written beneath the brothers' names in the vault | The soul's whole journey: from God, through death to the old self, to rebirth in Spirit |
| "Jesus mihi omnia." *Jesus is everything to me.* | [Fama Fraternitatis, 1614](https://www.crcsite.org/rosicrucian-library/fama-fraternitatis/) (English of 1652, attributed to Thomas Vaughan), written around the altar in the hidden vault of Father C.R.C. | Love of the Christ at the centre of the work |
| "That none of them should profess any other thing than to cure the sick, and that gratis." | [Fama Fraternitatis, 1614](https://www.crcsite.org/rosicrucian-library/fama-fraternitatis/) (English of 1652, attributed to Thomas Vaughan), the first of the brothers' six agreements | The first duty of the wise is to heal, freely |
| That man might "understand his own nobleness and worth, and why he is called Microcosmus." | [Fama Fraternitatis, 1614](https://www.crcsite.org/rosicrucian-library/fama-fraternitatis/) (English of 1652, attributed to Thomas Vaughan) | Each person is a little universe, a mirror of the whole |
| "The Book of Nature, though it stands open truly before all eyes, can be read or understood by only a very few." | [Confessio Fraternitatis, 1615](https://www.crcsite.org/rosicrucian-library/confessio-fraternitatis/), chapter VIII | God's writing is everywhere, for those who learn to read it |
| "A sane mind, a soft heart, a sound body." | Motto of the Rosicrucian Fellowship, founded by Max Heindel in 1909 ([*The Rosicrucian Mysteries*, 1916](https://www.gutenberg.org/ebooks/29855)) | Mind, heart and body in balance, in the service of others |

### From Louis-Claude de Saint-Martin, inspirer of the Martinists

| Saying | Where it comes from | What it teaches |
| --- | --- | --- |
| "Mens hominis rerum universalitatis speculum est." *The mind of man is the mirror of all things.* | The motto on the title page of his book *De l'Esprit des choses* (1800) | To know the universe, look within |
| "But, Master, is all this necessary to gain a knowledge of God?" | His question to his first teacher, Martinez de Pasqually, as told in the biographical notice of the [Theosophic Correspondence](https://www.theosociety.org/pasadena/stmartin/stm-1.htm) (trans. E. B. Penny, 1863) | The start of the way of the heart: God is reached by inner prayer, not by outward rites |
| "Let us accumulate prayers, we cannot pray enough." | His frequent words, remembered by a friend in the [Theosophic Correspondence](https://www.theosociety.org/pasadena/stmartin/stm-1.htm) (trans. E. B. Penny, 1863) | Prayer is the soul's daily bread |
| "As our being is central, it ought to find every needful succour in the centre in which it was born." | [Theosophic Correspondence](https://www.theosociety.org/pasadena/stmartin/stm-1.htm) (trans. E. B. Penny, 1863), Letter IV | All the help we need waits at our centre, where we came from God |
| The soul of man "is the soil in which this germ is sown." | [Theosophic Correspondence](https://www.theosociety.org/pasadena/stmartin/stm-1.htm) (trans. E. B. Penny, 1863), Letter II, speaking of the seed of all true knowledge | The divine seed grows in the soul, as a plant grows in the earth |
| "The only reason for men's uneasiness and disquiet is, that they always overleap the periods of their vegetation." | [Theosophic Correspondence](https://www.theosociety.org/pasadena/stmartin/stm-1.htm) (trans. E. B. Penny, 1863), Letter II | Much of our unrest comes from impatience: the soul, like a plant, grows in its own seasons |

**A note on sources.** The Martinist Order itself was founded after Saint-Martin's death, so his words here are those of the teacher it honours, not of the Order's own rituals, which are kept private. The Rosicrucian manifestos were published anonymously; many historians link them to the circle of the German theologian Johann Valentin Andreae.` },
];

import { theosophyTeaching } from "./theosophy.js";
import { philosopherDepth, sagesAndKings, mystics, humanStory } from "./encyclopedia.js";
import { kriyaTeachings, chakraItems, meditationKriyaSection } from "./kriya.js";
import { spiritualEye } from "./spiritual-eye.js";
import { sanatKumara } from "./sanatkumara.js";
import { starNations } from "./starnations.js";
import { meditationAndYoga } from "./meditation-yoga.js";
import { prayers } from "./prayers.js";
import { greatFlood } from "./flood.js";
import { knowledgeInsight } from "./knowledge.js";
import { crossTeaching } from "./crosses.js";
import { saintGermainTeaching } from "./saintgermain.js";
import { krishnaShiva } from "./krishnashiva.js";
import { shakespeare } from "./shakespeare.js";
import { homer } from "./homer.js";
import { plantMedicine } from "./plantmedicine.js";
import { blessingTeachings } from "./blessing.js";
import { newPhilosophers, newMystics } from "./newteachers.js";
import { treeOfLife } from "./treeoflife.js";
import { beyondTheVeil, lightLanguageVideosPage } from "./veil.js";
import { sacredGeometry } from "./sacredgeometry.js";
import { philosophyPages } from "./philosophy.js";
import { sacredTexts } from "./sacredtexts.js";
import { prophets } from "./prophets.js";
import { practicePages } from "./practices.js";
import { soundHealingPage } from "./soundhealing.js";
import { breathPages } from "./breath.js";
import { attentionTab } from "./attention.js";
import { startPages } from "./start.js";
import { sacredLands } from "./sacredlands.js";
import { heartAndEgo } from "./heart.js";
import { soulPages, trustPage } from "./soul.js";
import { soulsJourney } from "./journey.js";
import { earthSchoolPages, earthSchoolMore, trustMore } from "./earthschool.js";
import { mysterySchools } from "./mysteryschools.js";
import { dailyLife } from "./dailylife.js";
import { practiceAdditions, veilAddition, teachingAdditions, numerologyPage } from "./additions.js";
import { pathPage } from "./path.js";
import { storyPages } from "./stories.js";
import * as X from "./expansion.js";
import { carriedTheWord, noahPage, isaacPage, jacobPage, josephPage, solomonPage, elijahPage, maryPage, johnPage, templePage } from "./messengers.js";
import { workingWithTheMind, ordinaryLife, whatAwakeningFeelsLike, livingWithOthers, whyTheBodyMatters, deathAndContinuity } from "./companion.js";
import { HEART_ORDER, heartFaces } from "./heartcourse.js";
import { heartMore } from "./heartmore.js";
import { lostSoulsPage } from "./lostsouls.js";
import { intentionPage } from "./intention.js";
import { visitorsPage } from "./visitors.js";
import { bodyVesselPage, presenceHealingPage, boundariesPage } from "./wisdomlife.js";
import { childrenPage } from "./children.js";
import { namesOfGod } from "./names.js";
import { agesOfWorld } from "./ages.js";
import { foundationTeachings, foundationPhilosophers, foundationWisdom, foundationHumanStory } from "./foundations.js";
import { addiction, refineFirstPage } from "./addiction.js";
import { narcissism } from "./narcissism.js";
import { healingHarm } from "./healingharm.js";
import { middleWay, gossipPage } from "./middleway.js";
import { healingEnergy } from "./healingenergy.js";
import { fasting } from "./fasting.js";
import { manyPaths } from "./manypaths.js";
import { soulMates } from "./soulmates.js";
import { crystals } from "./crystals.js";
import { pyramids } from "./pyramids.js";
import { heavens } from "./heavens.js";
import { aura } from "./aura.js";

export const categories = [
  { id: "teachings", label: "Teachings", accent: "#f2c46d", scene: "art1", orb: "orb-earth",
    blurb: "The heart of the path: how the soul grows, what it is, and how it finds its way home, with the universal laws and the Golden Rule shared by every faith.", items: [...teachings, ...foundationTeachings, crossTeaching, ...heartAndEgo, ...soulPages, ...teachingAdditions],
    artwork: { src: "/images/teachings-sacred-geometry.jpg", width: 1400, height: 788, alt: "Gold sacred geometry and symbols of many faiths surrounding God is Love and Light in multiple languages. Artwork by SAMADHI LOVE." } },
  { id: "knowledge", label: "Knowledge & Insight", accent: "#b8e986", scene: "art1", orb: "orb-earth",
    blurb: "Science and spirit side by side for a healthy life and good energy: food, water, the life-force, forgiveness and more.", items: knowledgeInsight,
    sides: [{ src: "/images/krishna.jpg", width: 720, height: 1080, alt: "Lord Krishna playing his flute beneath a great tree, with peacocks and lotus flowers. Picture chosen by Samadhi." },
            { src: "/images/shiva.jpg", width: 720, height: 1080, alt: "Lord Shiva meditating on a mountain top with his trident and drum, a golden halo behind him. Picture chosen by Samadhi." }] },
  { id: "krishna-shiva", label: "Krishna & Shiva", accent: "#8fb8ff", scene: "art1", orb: "orb-sun",
    blurb: "Two great faces of the one God in the Hindu traditions: Krishna, the divine lover and teacher of the Gita, and Shiva, the first yogi and lord of the dance. With Babaji, the deathless yogi linked to both.", items: krishnaShiva,
    sides: [{ src: "/images/krishna.jpg", width: 720, height: 1080, alt: "Lord Krishna playing his flute beneath a great tree, with peacocks and lotus flowers. Picture chosen by Samadhi." },
            { src: "/images/shiva.jpg", width: 720, height: 1080, alt: "Lord Shiva meditating on a mountain top with his trident and drum, a golden halo behind him. Picture chosen by Samadhi." }] },
  { id: "shakespeare", label: "Shakespeare", accent: "#e8c48a", scene: "lib", orb: "orb-moon",
    blurb: "The greatest writer in the English language: the man history knows, the spiritual wisdom woven through his plays and sonnets, and the mystical traditions about who his soul had been.", items: shakespeare },
  { id: "homer", label: "Homer", accent: "#9fc8ff", scene: "lib", orb: "orb-moon",
    blurb: "The blind poet of ancient Greece: what history knows and does not know about him, the Iliad and the Odyssey and their wisdom, and how the mystics read the Odyssey as the journey of the soul back to its true home.", items: homer },
  { id: "blessing", label: "Blessing & Gratitude", accent: "#ffe08a", scene: "art1", orb: "orb-sun",
    blurb: "Blessing God from the first breath of the morning, the Kabbalistic secret of the flow of abundance, the power of a thankful heart in every tradition, affirmations that co-create with the universe, and a day lived in blessing.", items: blessingTeachings },
  { id: "prayers", label: "Prayers", accent: "#ffd8a8", scene: "art1", orb: "orb-sun",
    blurb: "Short, powerful prayers for healing, mercy and peace: to the archangels Raphael and Zadkiel, from the Quran, to Jesus and to Mother Mary, and for the whole human family.", items: prayers ,
    wide: { src: "/images/prayer-golden.jpg", width: 960, height: 540, alt: "A great gathering of the peoples of the world looking up in a golden light, beneath beings of light joining hands and the sacred symbols of many faiths" } },
  { id: "masters", label: "Masters & Angels", accent: "#ffb38a", scene: "art1", orb: "orb-sun",
    blurb: "The Ascended Masters and the Archangels, as the traditions teach them, and what they are called on for.", items: masters.flatMap((m) => (m.slug === "seven-rays" ? [m, saintGermainTeaching] : m.slug === "ascended-masters" ? [m, theosophyTeaching] : [m])) },
  { id: "prophets", label: "Prophets & Teachers", accent: "#ffd8a8", scene: "art1", orb: "orb-sun",
    blurb: "Messengers, reformers and awakened teachers of the world's traditions: Abraham, Moses, Zoroaster, the Buddha, the prophets of justice, Jesus, Muhammad, Krishna and Rama, Guru Nanak and Enoch, each as his own tradition sees him.", items: prophets },
  { id: "star-family", label: "Star Family", accent: "#9cc7ff", scene: "art3", orb: "orb-ice",
    blurb: "Our star brothers and sisters of light, the starseeds who came to help humanity awaken, and the star nations they come from.", items: [...stars.slice(0, 2), ...starNations, ...stars.slice(2)] },
  { id: "philosophers", label: "Philosophy", heading: "Philosophy and the Great Philosophers", accent: "#b8f0a8", scene: "lib", orb: "orb-gas",
    blurb: "The love of wisdom, and the great thinkers of East and West: what they taught about being human and the soul's path, and the stories they left us.", items: [...philosophyPages, ...philosopherDepth, ...foundationPhilosophers, ...philosophers, ...newPhilosophers] },
  { id: "wisdom", label: "Wisdom", accent: "#d7b8ff", scene: "lib", orb: "orb-moon",
    blurb: "Twelve teachings for the heart from Samadhi, checked sayings of the great traditions, and the wisdom of the Martinists and the Rosicrucians, how the traditions answer fear, ego and grief, and the Indigenous wisdom of all our relations.", items: [...wisdom, ...foundationWisdom] },
  { id: "sages-and-kings", label: "Sages & Kings", accent: "#ffd59a", scene: "art2", orb: "orb-sun",
    blurb: "When wisdom met power: the philosophers, prophets and sages who stood before kings and spoke for justice, mercy and the people.", items: sagesAndKings },
  { id: "mystics", label: "The Mystics", accent: "#f0a6c8", scene: "art1", orb: "orb-moon",
    blurb: "Souls of every faith who went beyond belief to know God directly, and who all speak the same language: Love.", items: [...mystics, ...newMystics] },
  { id: "human-story", label: "The Human Story", accent: "#9fe7dc", scene: "art2", orb: "orb-earth",
    blurb: "Why we came, as the soul's story before history, and our long journey as one human family: the first temples, the great civilizations, the Axial Age, and the legends of Atlantis, Lemuria, Mu and Hyperborea, and Ma'at, the wisdom of ancient Egypt.", items: [...humanStory, ...foundationHumanStory] },
  { id: "beyond-the-veil", label: "Beyond the Veil", accent: "#d9c8ff", scene: "art2", orb: "orb-sun",
    blurb: "You are more than your body: out-of-body travel and astral projection, near-death experiences, remote viewing, channeling and light language, with the traditions, real accounts and research, and how to walk safely beyond the veil.", items: [...beyondTheVeil, veilAddition] },
  { id: "great-flood", label: "The Great Flood", accent: "#8fd3ff", scene: "art2", orb: "orb-earth",
    blurb: "The flood that almost every people remembers: the stories of Noah, Nuh, Utnapishtim, Manu and Deucalion, what science shows about the rising seas at the end of the Ice Age, and the great civilizations that fell before ours.", items: greatFlood },
  { id: "ages-of-the-world", label: "The Ages of the World", accent: "#f2cf8d", scene: "art3", orb: "orb-sun",
    blurb: "The golden beginning, the difficult ages and the hope of renewal: the Hindu yugas, Sri Yukteswar, Hesiod, the astrological ages, and the different meaning of Stone, Bronze and Iron in history.", items: agesOfWorld },
];

// The five original paths shown on the home page (the home page look stays as it is).
categories.push({ id: "chakras", label: "Chakras", accent: "#c9a7ff", scene: "art1", orb: "orb-sun",
  blurb: "The seven energy centres along the spine: their names, their jobs, their benefits, and what the traditions teach about purifying and awakening them.", items: [...chakraItems, spiritualEye] });

// The Human Aura (Samadhi, Dec 6 2026): its own tab, right after the Chakras.
categories.push({ id: "aura", label: "The Human Aura", heading: "The Human Aura: The Light Around Every Soul", accent: "#ffe7a8", scene: "art1", orb: "orb-sun",
  blurb: "The egg of living light around every soul: what the aura is, its eighteen colours from black to lilac with golden stars, how it brightens as the soul grows, how the chakras feed it, how to cleanse, protect and brighten it, how to learn to see it, its layers of subtle light, what happens when auras touch, and how movement, clean food and nature keep it bright.",
  items: aura });

// The Tree of Life: its own branch, right after the Chakras.
categories.push({ id: "tree-of-life", label: "Tree of Life", accent: "#a8e0b0", scene: "art1", orb: "orb-earth",
  blurb: "One great tree drawn by every people: the ten Sefirot of Kabbalah, the four worlds, the breaking of the vessels, the tree in the Bible and the Qur'an, Yggdrasil, the Ashvattha and the Bodhi tree, and how to live its wisdom.", items: treeOfLife });
categories.push({ id: "sacred-geometry", label: "Sacred Geometry", accent: "#f2c46d", scene: "art1", orb: "orb-sun",
  blurb: "The language of creation in number and shape: the point and circle, the Vesica Piscis, the Flower of Life, Metatron's Cube, the Sri Yantra, the Merkaba, the torus, Islamic stars, the five Platonic solids and the golden ratio, each drawn in exact geometry, with the temples built on them and what history records.", items: [...sacredGeometry, numerologyPage] });
categories.push({ id: "sacred-texts", label: "Sacred Texts", accent: "#f6ecd2", scene: "art1", orb: "orb-moon",
  blurb: "The Torah, the Sefer Yetzirah, the Zohar and the Books of Enoch: the four levels of reading scripture, the 32 paths and the 231 gates, Ein Sof and the levels of the soul, and what history records.", items: sacredTexts });
// Plant Medicine: ayahuasca and the sacred traditions only; the site does not support substance use (reworked with Samadhi, 30 Nov 2026).
categories.push({ id: "plant-medicine", label: "Plant Medicine", heading: "Plant Medicine: Sacred Plants of the Traditions", accent: "#d9c38a", scene: "art1", orb: "orb-earth",
  blurb: "How peoples of many lands used sacred plants in prayer, ceremony and healing to connect with Spirit; ayahuasca, the vine of the soul, and the peoples who keep it; and a page on safety and the law. This site does not support or encourage the use of any substance.", items: plantMedicine });
categories.push({ id: "practices", label: "Practices", heading: "Practices and Inner Work", accent: "#ffe9a8", scene: "art1", orb: "orb-sun",
  blurb: "From reading to experience: guided breathing with a glowing guide, trataka gazing meditation, questions to sit with, and optional sound for stillness, and a guide to sound healing frequencies and tools.", items: [...practicePages, ...practiceAdditions, soundHealingPage] });
// Breathing and the Vital Life Force (Samadhi, 3 Dec 2026): its own main section of the Library, in three tabs.
const bp = Object.fromEntries(breathPages.map((x) => [x.slug, x]));
categories.push({ id: "breath", label: "The Vital Life Force", heading: "The Vital Life Force: Breath, Spirit and Life", accent: "#bfe8ff", scene: "art1", orb: "orb-ice",
  blurb: "The one life force behind all life and its many names, God gave us the breath: what the scriptures and traditions of the world teach about the breath of life, the power of the breath for the psychic body, and the breath as the doorway into meditation and higher consciousness.", items: [bp["the-vital-life-force"], bp["the-breath-of-life"], bp["all-creation-breathes"], bp["breath-and-the-psychic-body"], bp["breath-meditation-and-consciousness"]] });
categories.push({ id: "breath-health", label: "Breath and Health", heading: "Breath and Health: How to Breathe Right", accent: "#bfe8ff", scene: "art1", orb: "orb-ice",
  blurb: "What proper breathing does for the heart, nerves, brain, mood and immunity, with the studies that show it, and the perfect breath put together step by step.", items: [bp["what-proper-breathing-does"], bp["the-perfect-breath"]] });
categories.push({ id: "breathwork", label: "Breathwork Practice", heading: "Breathwork Practice: Techniques and Nature", accent: "#bfe8ff", scene: "art1", orb: "orb-ice",
  blurb: "Ten breathing practices with glowing guides, from the gentlest to the strongest, with care for each; conscious breathing all through the day for focus, calm and connection; and breathing walks in nature.", items: [bp["breathwork-techniques"], bp["conscious-breathing"], bp["breathing-in-nature"]] });

categories.push({ id: "healing-energy", label: "Healing and Energy", heading: "Healing and Energy: Reiki and the Healing Hands", accent: "#bfe8d6", scene: "art1", orb: "orb-ice",
  blurb: "The life force as healer: Reiki from Mount Kurama to the world, a Reiki session and the levels, distance Reiki, the laying on of hands in every tradition, Pranic Healing, qigong and Therapeutic Touch, healing with sound, and how energy healing walks beside medicine.", items: healingEnergy });
// Crystals and Sacred Stones (Samadhi, Dec 8 2026): its own tab in Life Force, Body and Healing, right after Healing and Energy.
categories.push({ id: "crystals", label: "Crystals and Sacred Stones", heading: "Crystals and Sacred Stones: Light Held in the Earth", accent: "#d9c8ff", scene: "art1", orb: "orb-ice",
  blurb: "Why people in every age have given stones meaning; how Mesopotamia, Egypt, China, Israel, India, Greece and Rome, the Maya and the Pueblo peoples used them; what crystal energy means in physics and in the spirit; healing, benefits and honest limits; fourteen well-known stones card by card; a five-minute crystal ritual; and caring for stones safely.", items: crystals });

// Sacred Fasting (Samadhi, Dec 8 2026): its own tab in Life Force, Body and Healing, beside Knowledge & Insight.
categories.push({ id: "fasting", label: "Sacred Fasting", heading: "Sacred Fasting: The Empty Vessel and the Light", accent: "#f6e2b0", scene: "art1", orb: "orb-sun",
  also: ["Fasting Across the Traditions", "/teachings/fasting-across-the-traditions", "the scriptures of the fast, in the Practices tab"],
  blurb: "Why every tradition fasts and what a fast does for body and soul: fasting through the ages, what happens in the body, what real studies show, the spiritual gifts, the fasting styles side by side, how to break a fast gently, who should take care, and the Buddha's story of the Middle Way.", items: fasting });
// Soul Mates and Twin Flames (Samadhi, 7 Dec 2026): in The Soul and the Divine, next to Foundations.
categories.push({ id: "soul-mates", label: "Soul Mates and Twin Flames", heading: "Soul Mates and Twin Flames: The Two Halves of One Light", accent: "#ffc8d8", scene: "art1", orb: "orb-sun",
  blurb: "The twin flame, the real second half of the soul, travelling apart to learn and grow and destined to return together to the Creator; soul mates and karmic partners; the divided soul in Plato, the Upanishads, the Kabbalah, the Qur'an and the red thread; love beyond death; recognizing a soul bond wisely; and becoming whole first.", items: soulMates });

categories.push({ id: "sacred-lands", label: "Sacred Lands", accent: "#c8e6b0", scene: "art1", orb: "orb-earth",
  blurb: "The Holy Land and Lebanon as one sacred landscape: Jerusalem, the cedars of God, the places of the prophets, and the call to peace in the land God blessed for all peoples.", items: sacredLands });
// Pyramids and Sacred Temples (Samadhi, 7 Dec 2026): its own tab in History & Origins, after Sacred Lands.
categories.push({ id: "pyramids-and-temples", label: "Pyramids and Sacred Temples", heading: "Pyramids and Sacred Temples: Bridges to the Stars", accent: "#f2d49a", scene: "art1", orb: "orb-sun",
  blurb: "Who really built the pyramids, how the great stones moved (the evidence and the legend of lifting gravity, with Samadhi's view), temples built as bridges to the stars in Egypt, India and Greece, the soul's flight and the sleep temples, sacred sound in stone, and the temple within.", items: pyramids });
// Those Who Came From the Heavens (Samadhi, Dec 10 2026): its own tab in History & Origins, after Pyramids.
categories.push({ id: "came-from-the-heavens", label: "Those Who Came From the Heavens", heading: "Those Who Came From the Heavens: The Anunnaki and the Sky Teachers", accent: "#d9c8ff", scene: "art3", orb: "orb-sun",
  blurb: "The Anunnaki in the clay tablets of Sumer and Babylon: who they were, why the tablets say humankind was made, and what they left (kingship from heaven, the me, Oannes and the seven sages). The ancient astronaut teaching of Sitchin and Nibiru beside what the tablets say, the sky teachers of the world from the Watchers of Mount Hermon to Viracocha, and the common thread.", items: heavens });
categories.push({ id: "daily-life", label: "Spirit in Daily Life", accent: "#ffd59a", scene: "art1", orb: "orb-earth",
  blurb: "Bringing the light into ordinary days: intuition, love and marriage, family and children, money and honest work, service, why we suffer, the power of conscious intention, living as grateful visitors on this planet, the body as a sacred vessel, healing through presence, and boundaries with an open heart.", items: [...dailyLife, intentionPage, visitorsPage, bodyVesselPage, presenceHealingPage, boundariesPage] });
categories.push({ id: "children", label: "Children: A Sacred Trust", heading: "Children: A Sacred Trust", accent: "#ffe3b8", scene: "art1", orb: "orb-earth",
  blurb: "Our children are not our property but souls entrusted to us by the universe: protecting them from abuse, why we must never strike a child, guiding them gently, what to do if a child tells you, the evil of child trafficking, helping children across the world who lack food and shelter, and healing for those hurt as children.", items: [childrenPage] });
// Sovereign Attention (Samadhi, Dec 11 2026): its own tab in Practice and Daily Life.
categories.push(attentionTab);
categories.push({ id: "souls-journey", label: "The Soul's Journey", heading: "The Soul's Journey: Death, Return and Ascension", accent: "#e8dcff", scene: "art2", orb: "orb-sun",
  blurb: "What happens when we die, the life review and the Karmic Board, how the soul plans its next life, the 144-year cycle, the 800 lifetimes to ascension, why no soul is ever lost, helping lost souls home, and comfort for those who grieve. And the Earth school: why lessons repeat, releasing old contracts, the awakening and the way home, and the many peoples who teach rebirth.", items: (() => { const l = [...soulsJourney, ...earthSchoolPages]; const at = l.findIndex((x) => x.slug === "when-a-soul-quits"); l.splice(at < 0 ? l.length : at + 1, 0, lostSoulsPage); return l; })() });
categories.push({ id: "mystery-schools", label: "Mystery Schools", heading: "The Mystery Schools: The Inner Path", accent: "#f2b8cf", scene: "art1", orb: "orb-moon",
  blurb: "The inner paths of the great traditions, taught step by step: the Rosicrucians and the Rose Cross, Martinism and the way of the heart, the I AM teachings, the Sufi path of love and remembrance, and non-duality with Ramana Maharshi.", items: mysterySchools });
categories.push({ id: "start", label: "Start Here", accent: "#fff3c4", scene: "art3", orb: "orb-sun",
  blurb: "New here? Where to begin, the Path of Study in twelve stages, how to trust what we read, a glossary of sacred words with simple pronunciations, and the principles and care behind this place.", items: [startPages[0], pathPage, trustPage, ...startPages.slice(1)] });

// The Heart and the Ego: one course on how we treat others. Related pages are gathered here from their
// earlier tabs (their addresses never change), with the new lessons on greed, envy, competition and hate.
{
  const found = new Map([...heartFaces, ...heartMore, gossipPage].map((p) => [p.slug, p]));
  for (const c of categories) c.items = c.items.filter((i) => (HEART_ORDER.includes(i.slug) ? (found.set(i.slug, i), false) : true));
  categories.push({ id: "heart-and-ego", label: "The Heart and the Ego", heading: "The Heart and the Ego: How We Treat Others", accent: "#ffcf8a", scene: "art1", orb: "orb-sun",
    blurb: "One course on how we treat others: the root of the ego, its faces (greed, attachment, showing off, envy and jealousy, competition, hate and bad wishes), the law of return, and the healing: kind words, seeing God in every face, the Golden Rule, forgiveness and giving.",
    items: HEART_ORDER.map((s) => found.get(s)).filter(Boolean).map((p, i) => Object.assign(p, { tag: `The Heart and the Ego · ${i + 1}` })) });
}

// Narcissism: The Wounded Ego (Samadhi, Dec 6 2026): its own tab, right after The Heart and the Ego.
categories.push({ id: "narcissism", label: "Narcissism", heading: "Narcissism: The Wounded Ego", accent: "#f0b8d8", scene: "art1", orb: "orb-moon",
  blurb: "The mirror of Narcissus: what narcissism is, its signs and faces, its roots in a wounded heart, how it works and what it does to others, its names in every tradition from Ma'at and hubris to ahamkara, kibr and haumai, what the masters taught, how to protect yourself, how to heal the ego within, and the cosmic view from the small self to the One. For understanding, never for labelling anyone.",
  items: narcissism });
categories.push({ id: "healing-from-harm", label: "Healing from Harm", heading: "Healing from Harm: Abuse and the Way to Safety", accent: "#f2c9a0", scene: "art1", orb: "orb-sun",
  blurb: "Abuse in every form, named clearly and met with love: emotional and mental, physical and sexual, financial and control, energetic and spiritual, and neglect. The signs, what the traditions teach, how to get safe, how to help someone you love, and how a survivor shines again.",
  items: healingHarm });

categories.push({ id: "names-of-god", label: "The Names of God", heading: "The Names of God: One Light, Many Names", accent: "#fff3c4", scene: "art3", orb: "orb-sun",
  blurb: "How ten traditions name the One, each honoured equally and in its own words, with the sacred names in their own scripts: light, geometry and calligraphy only, never an image of God.", items: namesOfGod });
// Many Paths to the Sacred (Samadhi, Dec 8 2026): its own tab right after The Names of God.
categories.push({ id: "many-paths", label: "Many Paths", heading: "Many Paths to the Sacred: One Light Through Many Windows", accent: "#fff3c4", scene: "art3", orb: "orb-sun",
  blurb: "Fourteen of the world's spiritual paths and the mystical heart of four of them, side by side with equal respect: one teaching of light from each, the messengers' own words of love, the Golden Rule in every faith, how human hands have changed teachings over time, the values every path shares, and Samadhi's vision of one message of love and unity.", items: manyPaths });

// ---- Library reorganization (Nov 2026): moves and labels only. Nothing is deleted, merged or shortened,
// every page keeps its /teachings/ address and every old tab id keeps working. ----
{
  const tab = (id) => categories.find((c) => c.id === id);
  const take = (slug) => {
    for (const c of categories) {
      const i = c.items.findIndex((it) => it.slug === slug);
      if (i >= 0) return c.items.splice(i, 1)[0];
    }
    throw new Error(`Library move: no teaching ${slug}`);
  };
  const moveInto = (id, slugs) => { const c = tab(id); for (const slug of slugs) c.items.push(take(slug)); };
  // New tabs.
  categories.push({ id: "yoga-kriya", label: "Yoga and Kriya", heading: "Yoga and Kriya: The Path of Union", accent: "#ffd59a", scene: "art3", orb: "orb-sun",
    blurb: "The ancient science of yoga and the Kriya path: Patanjali's eight limbs, Kriya Yoga, the line of Kriya masters and Paramahansa Yogananda.",
    also: ["Babaji, the Deathless Yogi", "/teachings/babaji-the-deathless-yogi", "his page lives in Krishna & Shiva"], items: [] });
  categories.push({ id: "hermetic-wisdom", label: "Hermetic Wisdom", heading: "Hermetic Wisdom: As Above, So Below", accent: "#f2c46d", scene: "art1", orb: "orb-ice",
    blurb: "The wisdom of Hermes Thrice-Great and the ancient mysteries: the seven Hermetic principles, Orpheus, and the Cross of Light.", items: [] });
  categories.push({ id: "stories", label: "Stories for the Soul", heading: "Stories for the Soul: Tales on a Scroll", accent: "#f6e2b0", scene: "art2", orb: "orb-sun",
    also: ["The Bucket and the Well", "/teachings/the-ego-the-veil-and-the-teacher", "a story on the ego, in The Ego: The Veil and the Teacher"],
    blurb: "Short teaching stories, each kept on a rolled scroll: tap the title and it rolls down. Tales of this path, and tales from the Sufis, the Buddha, the Gospels, the Hasidim, the Upanishads and Zen.", items: storyPages });
  categories.push({ id: "wisdom-stories", label: "Wisdom Stories", heading: "Wisdom Stories: Tales That Teach", accent: "#cfe0ff", scene: "art2", orb: "orb-moon",
    blurb: "Short stories from the great philosophers that teach for a lifetime: the cave, the death of Socrates, Diogenes and Alexander, the butterfly dream and more.", items: [] });
  // Pages that move (whole and unchanged).
  moveInto("yoga-kriya", ["patanjali", "kriya-yoga", "the-kriya-masters", "paramahansa-yogananda"]);
  tab("practices").items.splice(1, 0, take("meditation-and-prayer"), take("meditation-and-yoga")); // right after Practices and Inner Work
  moveInto("hermetic-wisdom", ["hermes-trismegistus", "the-seven-hermetic-principles", "orpheus", "the-cross-of-light"]);
  moveInto("tree-of-life", ["the-32-paths-of-wisdom"]);
  moveInto("wisdom-stories", ["solon-and-croesus", "allegory-of-the-cave", "death-of-socrates", "diogenes-and-alexander", "zhuangzi-butterfly", "pythagoras-music-of-numbers"]);
  // New labels (the ids stay the same).
  tab("teachings").label = "Foundations";
  tab("philosophers").label = "The Great Philosophers";
  tab("wisdom").label = "Sayings for the Heart";
  tab("knowledge").subtitle = "Health, food and energy";
  // Clearer titles, so similar pages do not look the same.
  const retitle = (slug, title) => { for (const c of categories) for (const it of c.items) if (it.slug === slug) it.title = title; };
  retitle("meditation-and-prayer", "Meditation and Prayer: A Simple Daily Practice");
  retitle("meditation-and-yoga", "Yoga and Meditation: The Classical Paths");
  retitle("zoroaster", "Zoroaster's Words: The Gathas and the Sacred Fire");
  retitle("the-thinkers", "Twenty Great Thinkers in Brief");
  // The two Zoroaster pages point to each other.
  const link = (slug, text) => { for (const c of categories) for (const it of c.items) if (it.slug === slug) it.body += text; };
  link("zoroaster", "\n\n*See also: [Zoroaster (Zarathushtra): The Choice Between Truth and the Lie](/teachings/zarathushtra), his life and teaching among the Prophets & Teachers.*");
  // Those Who Carried the Word (Nov 2026): the prophets in the order of the story, and the Temple.
  { const p = tab("prophets").items; const after = (slug, ...pages) => p.splice(p.findIndex((i) => i.slug === slug) + 1, 0, ...pages);
    after("one-source-one-message", carriedTheWord); after("enoch", noahPage); after("abraham", isaacPage, jacobPage, josephPage); after("moses", solomonPage, elijahPage);
    p.splice(p.findIndex((i) => i.slug === "jesus-of-nazareth"), 0, maryPage, johnPage);
    const l = tab("sacred-lands").items; l.splice(l.findIndex((i) => i.slug === "jerusalem-city-of-peace") + 1, 0, templePage); }
  // The Great Expansion (Nov 2026)
  { const g = tab("sacred-geometry").items; g.splice(g.findIndex((i) => i.slug === "numerology-the-meaning-of-numbers") + 1, 0, X.fortyTwo); }
  tab("sacred-lands").items.push(...X.sacredSites);
  tab("sacred-lands").blurb = "The Holy Land and Lebanon as one sacred landscape, Jerusalem and its Temple, and the great sacred sites of the world: the Pyramids, Baalbek, Stonehenge, Petra, Delphi, Angkor Wat and Machu Picchu.";
  tab("mystics").items.push(X.gibran);
  { const t = tab("sacred-texts").items; t.splice(t.findIndex((i) => i.slug === "the-books-of-enoch") + 1, 0, X.gnostics, X.essenes); }
  tab("hermetic-wisdom").items.splice(1, 0, X.egyptianMysteries); tab("hermetic-wisdom").items.push(X.alchemy);
  { const s = tab("souls-journey").items; s.splice(s.findIndex((i) => i.slug === "death-and-continuity") + 1, 0, X.bardo); }
  { const p = tab("philosophers").items; const at = (slug, ...pg) => p.splice(p.findIndex((i) => i.slug === slug), 0, ...pg);
    at("socrates", X.philosophers.pythagoras, X.philosophers.heraclitus);
    p.splice(p.findIndex((i) => i.slug === "plotinus") + 1, 0, X.philosophers.hypatia, X.philosophers.avicenna, X.philosophers.ghazali, X.philosophers.averroes, X.philosophers.maimonides);
    at("carl-jung", X.philosophers.emerson); }
  tab("mystics").items.push(X.mystics.desert, X.mystics.baalShemTov, X.mystics.ramakrishna, X.mystics.vivekananda, X.mystics.anandamayi, X.mystics.aurobindo);
  tab("practices").items.push(...X.practicePages);
  // Companion teachings (Nov 2026): gentle pages walking beside the reader.
  tab("practices").items.splice(3, 0, workingWithTheMind); // after the two meditation pages
  tab("daily-life").items.push(ordinaryLife, livingWithOthers, whatAwakeningFeelsLike);
  tab("yoga-kriya").items.push(whyTheBodyMatters);
  { const sj = tab("souls-journey").items; sj.splice(sj.findIndex((i) => i.slug === "death-is-a-doorway") + 1, 0, deathAndContinuity); }
  tab("daily-life").blurb = "Bringing the light into ordinary days: intuition, love and marriage, family and children, money and honest work, service, why we suffer, anger, desire and work, living with others, and what awakening feels like.";
  link("zarathushtra", "\n\n*See also: [Zoroaster's Words: The Gathas and the Sacred Fire](/teachings/zoroaster), his words in Wisdom & Philosophy.*");
}

// Addiction and the Way Home (Samadhi, Nov 28 2026): its own tab in Practice and Daily Life. The first page, written in
// Knowledge & Insight, moves here (same address), followed by eight new pages. Written from love, not judgement.
{
  const kn = categories.find((c) => c.id === "knowledge");
  const at = kn.items.findIndex((i) => i.slug === "addiction-the-empty-place-and-the-way-home");
  const first = at >= 0 ? kn.items.splice(at, 1)[0] : null;
  categories.push({ id: "addiction", label: "Addiction and the Way Home", heading: "Addiction and the Way Home: Healing with Love", accent: "#d9b97a", scene: "art2", orb: "orb-sun",
    blurb: "A tab of love, not judgement: why the soul reaches for a bottle, a cigarette, a screen, a bet, food or desire; what every tradition teaches; the old teachings on spirit attachment; and the way home, through light, love and real help, for every kind of addiction.",
    items: [...(first ? [refineFirstPage(first)] : []), ...addiction] });
  categories.push({ id: "the-middle-way", label: "The Middle Way", heading: "The Middle Way: Living in Balance", accent: "#cfe3a8", scene: "art2", orb: "orb-earth",
    blurb: "When a good thing grows past its place: over-eating, over-shopping, always travelling, over-working and over-screen, and the attachments behind them. The middle way of every tradition, and gentle practices of enough.",
    items: middleWay });
}
// Revenge (Nov 28 2026) lives inside The Power of Forgiveness; On Judgment points to it.
{
  const oj = categories.flatMap((c) => c.items).find((i) => i.slug === "on-judgment");
  if (oj) oj.body += "\n\n*Read with this: [The Power of Forgiveness](/teachings/the-power-of-forgiveness), and its section on revenge: the fire that burns the one who carries it.*";
}

// Light Language: its own two tabs in The Soul and the Divine, beside Beyond the Veil (Dec 3, 2026, at Samadhi's request).
// The page keeps its /teachings/light-language address.
{
  const veil = categories.find((c) => c.id === "beyond-the-veil");
  const i = veil.items.findIndex((it) => it.slug === "light-language");
  const ll = veil.items.splice(i, 1)[0];
  categories.push({ id: "light-language", label: "Light Language", heading: "Light Language: The Soul's First Tongue", accent: "#d9c8ff", scene: "art2", orb: "orb-sun",
    also: ["Healing and activation videos", "/teachings/light-language-healing-videos", "in the Light Language Videos and Activation tab, beside this one"],
    blurb: "The language of the soul: sounds, songs, signs and light codes beyond words, its long history, its healing power, and how to awaken it.", items: [ll] });
  categories.push({ id: "light-language-videos", label: "Light Language Videos and Activation", heading: "Light Language Videos and Activation", accent: "#c8d8ff", scene: "art3", orb: "orb-ice",
    blurb: "Listen and receive: light language healing transmissions from the star families, and activation transmissions to listen to again and again and repeat, to awaken your own light language.", items: [lightLanguageVideosPage] });
}

// Library reorganization (Dec 7, 2026, approved by Samadhi): tabs grouped by subject, healing names for the cautions,
// and four teachings moved, unchanged, to the tab where they belong. Nothing is deleted or rewritten; every address stays.
{
  const cat = (id) => categories.find((c) => c.id === id);
  const rename = (id, label, subtitle, heading) => Object.assign(cat(id), { label, subtitle, heading });
  rename("heart-and-ego", "From Shadow to Light", "The Heart and the Ego", "From Shadow to Light: The Heart and the Ego");
  rename("narcissism", "The Healing Mirror", "Narcissism", "The Healing Mirror: Beyond the Wounded Ego");
  rename("addiction", "The Way Home", "Freedom from Addiction", "The Way Home: Freedom from Addiction");
  const move = (slug, from, to) => {
    const list = cat(from).items, i = list.findIndex((it) => it.slug === slug);
    if (i < 0) return;
    const [it] = list.splice(i, 1);
    cat(to).items.push({ ...it, tag: cat(to).label });
  };
  move("sound-healing-frequencies-and-tools", "practices", "healing-energy");
  move("healing-through-presence", "daily-life", "healing-energy");
  move("boundaries-and-spiritual-protection", "daily-life", "healing-from-harm");
  move("the-body-as-a-sacred-vessel", "daily-life", "knowledge");
}

export const homePaths = ["teachings", "masters", "star-family", "philosophers", "wisdom"];

// The nine families of the Library of Light. This is the ONE list used by the menu, the Library page
// and the home page. A tab that belongs to no family still appears, under "More", and never disappears.
export const libraryFamilies = [
  { id: "start", sign: "compass", label: "Start Here", orb: "orb-sun", line: "New here? Begin with the welcome, the twelve-stage Path of Study, the glossary and how to read wisely.",
    tabs: ["start"] },
  { id: "spiritual", sign: "flame", label: "The Soul and the Divine", orb: "orb-sun", line: "The heart of the path: God and the soul, the Names of God, soul mates and twin flames, the soul beyond the veil and its language of light, and the soul's journey through death and rebirth.",
    tabs: ["teachings", "names-of-god", "many-paths", "soul-mates", "beyond-the-veil", "light-language", "light-language-videos", "souls-journey", "arabic"] },
  { id: "breath", sign: "breath", label: "Life Force, Body and Healing", orb: "orb-ice", line: "The energy body and its healing: the vital life force and the breath, the chakras and the aura, Reiki and the healing hands, crystals and sacred stones, healthy living for body and energy, and sacred fasting.",
    tabs: ["breath", "breath-health", "breathwork", "chakras", "aura", "healing-energy", "crystals", "knowledge", "fasting"] },
  { id: "practice", sign: "lotus", label: "Practice and Daily Life", orb: "orb-earth", line: "From reading to living: practices, yoga and Kriya, prayer, gratitude, spirit in daily life, sovereign attention and protecting children.",
    tabs: ["practices", "yoga-kriya", "prayers", "blessing", "daily-life", "sovereign-attention", "children"] },
  { id: "guarding", label: "Guarding the Light", orb: "orb-sun", line: "Healing the shadows: from the ego's shadows to light, the healing mirror of narcissism, healing from harm and abuse, the way home from addiction, and the middle way of balance.",
    tabs: ["heart-and-ego", "narcissism", "healing-from-harm", "addiction", "the-middle-way"] },
  { id: "messengers", sign: "book", label: "Masters & Messengers", orb: "orb-gas", line: "The masters, angels, prophets, mystics and star family who carry the light to humanity.",
    tabs: ["masters", "prophets", "krishna-shiva", "mystics", "star-family"] },
  { id: "philosophy", sign: "laurel", label: "Wisdom & Philosophy", orb: "orb-moon", line: "The love of wisdom: the great thinkers, their stories, the sages, poets and timeless sayings.",
    tabs: ["philosophers", "stories", "wisdom-stories", "wisdom", "sages-and-kings", "shakespeare", "homer"] },
  { id: "sciences", sign: "flower", label: "Sacred Sciences and Mysteries", orb: "orb-ice", line: "The hidden order of creation: the Tree of Life, sacred geometry, Hermetic wisdom, the mystery schools, the holy books and the sacred plant traditions.",
    tabs: ["tree-of-life", "sacred-geometry", "hermetic-wisdom", "mystery-schools", "sacred-texts", "plant-medicine"] },
  { id: "history", sign: "temple", label: "History & Origins", orb: "orb-earth", line: "Where we come from: the human story, the great flood, the ages of the world, the sacred lands, and the pyramids and sacred temples.",
    tabs: ["human-story", "great-flood", "ages-of-the-world", "sacred-lands", "pyramids-and-temples", "came-from-the-heavens"] },
];

// Sort any list of Library tabs into the five families, in family order; leftovers go to "More".
export function groupByFamily(cats) {
  const byId = new Map(cats.map((c) => [c.id, c]));
  const used = new Set();
  const groups = libraryFamilies.map((f) => {
    const list = f.tabs.map((id) => byId.get(id)).filter(Boolean);
    list.forEach((c) => used.add(c.id));
    return { ...f, cats: list };
  }).filter((g) => g.cats.length);
  const rest = cats.filter((c) => !used.has(c.id));
  if (rest.length) groups.push({ id: "more", label: "More", orb: "orb-sun", line: "More paths of the Library.", cats: rest });
  return groups;
}

// The Masters & Angels gallery: who each one is, with their picture once chosen.
export const gallery = [
  { slug: "jesus", name: "Jesus", role: "Master of divine love", color: "#f2c46d", teaching: "other-masters",
    about: "The teacher of Galilee whose message of love, forgiveness and the kingdom within changed the world. Honoured in the Ascended Master teachings as Sananda, the Master of divine love." },
  { slug: "mary", name: "Mother Mary", role: "Master of compassion and healing", color: "#9cc7ff", teaching: "other-masters",
    about: "The mother of Jesus, loved across Christianity and honoured in Islam as Maryam. In these teachings she is a Master of compassion, healing and the sacred feminine." },
  { slug: "archangel-michael", name: "Archangel Michael", role: "Protection, courage and strength", color: "#7fb2ff", teaching: "archangels",
    about: "\"Who is like God?\" Named in the Book of Daniel, the Letter of Jude and Revelation, and as Mikail in the Qur'an. Called on to cut away fear and darkness." },
  { slug: "archangels-gabriel-raphael", name: "Archangels Gabriel and Raphael", role: "Messages and healing", color: "#b8f0a8", teaching: "archangels",
    about: "Gabriel, \"God is my strength\", announced the birth of Jesus and is Jibril in Islam. Raphael, \"God heals\", guided and healed in the Book of Tobit." },
  { slug: "buddha", name: "Gautama Buddha", role: "The awakened one", color: "#f0a6c8", teaching: "other-masters",
    about: "The prince who left his palace to end suffering, awakened under the Bodhi tree, and taught the Middle Way and the path of compassion." },
  { slug: "kuan-yin", name: "Kuan Yin", role: "Lady Master of mercy", color: "#d7b8ff", teaching: "other-masters",
    about: "In Buddhism the bodhisattva of compassion who hears the cries of the world. Honoured in these teachings as a Lady Master of mercy." },
  { slug: "sanat-kumara", name: "Sanat Kumara", role: "The Ancient of Days", color: "#ffd98a", teaching: "sanat-kumara",
    about: "The eternal youth of the Upanishads. In the Ascended Master teachings, the great one who came from Venus with 144,000 souls to keep the flame of life for Earth." },
  { slug: "saint-germain", name: "Saint Germain", role: "Master of the violet flame", color: "#c9a0ff", teaching: "saint-germain-and-the-violet-flame",
    about: "Linked in these teachings to the mysterious 18th-century Count of Saint Germain. Chohan of the seventh ray: freedom, forgiveness and transformation. The picture shows the historical Count." },
  { slug: "el-morya", name: "El Morya", role: "Chohan of the first ray", color: "#6fa8ff", teaching: "seven-rays",
    about: "The Master Morya of early Theosophy, teacher of faith, protection and the will of God." },
  { slug: "kuthumi", name: "Kuthumi", role: "World teacher of love and wisdom", color: "#f2c46d", teaching: "other-masters",
    about: "One of the two Masters of early Theosophy, known through the letters said to come from Koot Hoomi." },
  { slug: "serapis-bey", name: "Serapis Bey", role: "Chohan of the fourth ray", color: "#ffffff", teaching: "seven-rays",
    about: "Keeper of the Ascension Temple, taught to be at Luxor in Egypt; the ray of purity and ascension." },
  { slug: "lady-nada", name: "Lady Nada", role: "Chohan of the sixth ray", color: "#e6b85c", teaching: "seven-rays",
    about: "Master of loving service, peace and ministration; her retreat is taught to be in Arabia." },
  { slug: "hilarion", name: "Hilarion", role: "Chohan of the fifth ray", color: "#7be0a0", teaching: "seven-rays",
    about: "Taught to have once lived as the apostle Paul; the ray of truth, healing and science." },
];

// Short truths that drift across the top and bottom of every page, between sacred-geometry signs.
export const truths = [
  "We all carry the divine spark",
  "We are all love and light",
  "God is pure love",
  "There is no hell to fear: love is the truth",
  "To see God, be like God",
  "To go to God, be like God",
  "We are eternal beings having a human experience",
  "Love is the only way",
  "The I AM Presence lives within you",
  "As above, so below",
  "Know thyself",
  "Music is for the soul",
];

export function findTeaching(slug) {
  for (const category of categories) {
    const item = category.items.find((it) => it.slug === slug);
    if (item) return { category, item };
  }
  return null;
}
