// Many Paths to the Sacred (Samadhi, Dec 8 2026): its own tab in The Soul and the Divine, after The Names of God.
// Built from a brief Samadhi shared, checked and rewritten as teaching. His rules: accurate; only the positive
// teachings of each path; no dogma, no violence, no separation; every path honoured as a road to God, none ranked;
// and an honest page on how teachings were altered over time. No politics.
// Checked sources: King James Bible (Leviticus 19:18, Luke 10:30-37, Micah 6:8); Babylonian Talmud Shabbat 31a;
// Pickthall's Qur'an 49:13, 2:256 not used; Rig Veda 1.164.46; Bhagavad Gita 2.47; Sutta Nipata 1.8; Digha Nikaya 16
// (the four great references); Acaranga Sutra 1.2.3; Baha'u'llah, Gleanings CXVII; Dao De Jing 8 and 67; Analects
// 15.24; UNESCO Ifa (proclaimed 2005, inscribed 2008); NMAI Haudenosaunee Thanksgiving Address; Johannine Comma and
// John 7:53-8:11 manuscript evidence (Vaticanus, Sinaiticus, P66, P75); hadith grading sahih/hasan/da'if/mawdu';
// Rozina Ali, "The Erasure of Islam from the Poetry of Rumi", The New Yorker (2017); Bodhipaksa, fakebuddhaquotes.com.

const P = [
  ["many-paths-to-the-sacred", "Many Paths"],
  ["how-teachings-are-kept-and-how-they-change", "How Teachings Change"],
  ["shared-values-to-live-by", "Shared Values"],
];
const series = (n) => `*Many Paths to the Sacred · ${n} of ${P.length}: ${P.map(([s, t]) => `[${t}](/teachings/${s})`).join(" · ")}*`;
const carry = (line) => `\n\n## Carry this with you\n*${line}*`;
const card = (name, intro, teaching, lived, links) => `### ${name}
${intro}

- **A teaching of light:** ${teaching}
- **How it is lived:** ${lived}
- **Go deeper:** ${links.map(([t, s]) => `[${t}](/teachings/${s})`).join(" · ")}`;

export const manyPaths = [
  { slug: "many-paths-to-the-sacred", tag: "Many Paths · 1", title: "Many Paths to the Sacred: One Light Through Many Windows",
    summary: "Fourteen of the world's spiritual paths side by side, each in its own words and with equal respect: Judaism, Christianity, Islam, Hindu traditions, Buddhism, Jainism, Sikhism, the Bahá'í Faith, Zoroastrianism, Daoism, Confucian traditions, Shinto, Yoruba traditions and Indigenous traditions. For each, a short introduction, one teaching of light, and how people live it.",
    body: `${series(1)}

The sun is one, yet it shines through many windows: one of stained glass, one of carved wood, one of simple clay. Each window colours the light in its own way. **The light is the same.**

"Truth is one; the wise call it by many names," says the Rig Veda (1.164.46). People have sought the sacred through prayer and meditation, song and silence, service and study, ceremony and care for the earth. Some speak of one God; some honour many forms of the divine; some walk a path of awakening; some know the sacred through the ancestors and the land. **This site honours every sincere path as a road toward God,** and lets each one speak in its own words.

Here you will meet fourteen paths. For each one: what it is, one teaching of light at its heart, and how people live that teaching today. These are not the whole of any tradition; each holds many communities, histories and voices. They are doorways.

## The paths

${card("Judaism",
  "The faith of the covenant between God and the people of Israel, centred on the Torah, prayer, study and family and community life.",
  "\"Thou shalt love thy neighbour as thyself\" (Leviticus 19:18). When the sage Hillel was asked to teach the whole Torah standing on one foot, he answered, in the Talmud's telling: what is hateful to you, do not do to your neighbour; the rest is commentary, go and learn it (Shabbat 31a).",
  "*Tzedakah*, giving to those in need as an act of justice, not only kindness; and studying sacred texts together, asking questions, and honouring more than one interpretation.",
  [["Moses", "moses"], ["The Torah", "the-torah"], ["The Names of God in Judaism", "the-names-of-god-in-judaism"]])}

${card("Christianity",
  "The paths that follow the life and teachings of Jesus Christ: love of God and neighbour, forgiveness, and the kingdom of God within.",
  "In the parable of the Good Samaritan, a traveller from a despised people stops to care for a wounded stranger whom others passed by. Jesus ends: \"Go, and do thou likewise\" (Luke 10:30–37).",
  "Hospitality to the stranger, care for the sick and the poor, and the work of forgiveness and reconciliation.",
  [["Jesus of Nazareth", "jesus-of-nazareth"], ["Mary", "mary"], ["The Names of God in Christianity", "the-names-of-god-in-christianity"]])}

${card("Islam",
  "The path of surrender to the One God, rooted in the Qur'an and the example of the Prophet Muhammad, with mercy, justice and care for others at its heart.",
  "\"O mankind! Lo! We have created you male and female, and have made you nations and tribes that ye may know one another. Lo! the noblest of you, in the sight of Allah, is the best in conduct\" (Qur'an 49:13, Pickthall). Our differences are a gift, given so that we may meet.",
  "*Zakat*, the giving of a share of one's wealth to those in need, and *sadaqah*, freely given charity, down to a kind word and a smile.",
  [["Muhammad", "muhammad"], ["The Sufi Path", "the-sufi-path"], ["The Names of God in Islam", "the-names-of-god-in-islam"]])}

${card("Hindu traditions",
  "A great family of philosophies, devotional paths and ways of knowing the divine, one and many, from the Vedas and Upanishads to the Bhagavad Gita.",
  "In the Bhagavad Gita (2.47), Krishna teaches: you have a right to your action, but not to its fruits. Do what is right, and offer the result to God.",
  "Living one's *dharma*, right conduct and duty; doing good without needing praise or reward; and seeing the divine in every being, as in the greeting *namaste*.",
  [["Lord Krishna", "lord-krishna"], ["Sri Ramakrishna: As Many Faiths, So Many Paths", "sri-ramakrishna"], ["The Names of God in Hinduism", "the-names-of-god-in-hinduism"]])}

${card("Buddhism",
  "The paths that follow the teaching of Siddhartha Gautama, the Buddha, the Awakened One: freedom from suffering through ethical living, meditation and wisdom.",
  "*Mettā*, loving-kindness. The Metta Sutta (Sutta Nipata 1.8) teaches: as a mother would protect her only child with her life, so let one cultivate a boundless heart toward all beings.",
  "Wishing well to oneself, to loved ones, to strangers, and even to those we find difficult; and the Middle Way, between indulgence and harshness.",
  [["The Buddha", "the-buddha"], ["The Buddha's Way", "the-buddhas-way"], ["The Middle Way (story)", "story-the-buddha-and-the-middle-way"]])}

${card("Jainism",
  "An ancient path of India, taught by the Tirthankaras, the last of whom was Mahavira, centred on non-harm, truthfulness and self-mastery.",
  "*Ahimsa*, non-violence toward every living being. The Acaranga Sutra teaches that all beings are fond of life and dislike pain, so no being should be harmed. And *anekāntavāda*, many-sidedness: no single viewpoint holds the whole truth.",
  "Vegetarian living, care even for the smallest creatures, fasting and forgiveness during Paryushana, and humility in every disagreement.",
  [["Fasting Across the Traditions", "fasting-across-the-traditions"], ["The Golden Rule", "the-golden-rule"]])}

${card("Sikhism",
  "The path founded in the Punjab by Guru Nanak and the nine Gurus after him, with the Guru Granth Sahib as its living Guru: one God, the equality of all people, and selfless service.",
  "Remembering the One God in every moment (*Naam*), earning an honest living, and sharing with others. Tradition tells that Guru Nanak's first words after his awakening were: there is no Hindu, there is no Muslim; all are one before God.",
  "*Seva*, selfless service, and *langar*, the free community kitchen at every gurdwara, where anyone of any background sits on the floor side by side and eats the same meal.",
  [["Guru Nanak", "guru-nanak"], ["The Names of God in Sikhism", "the-names-of-god-in-sikhism"]])}

${card("The Bahá'í Faith",
  "A faith that arose in nineteenth-century Persia with the Báb and Bahá'u'lláh, teaching the oneness of God, of religion and of humanity.",
  "\"The earth is but one country, and mankind its citizens\" (Bahá'u'lláh, *Gleanings*, CXVII).",
  "Service to the community, the equality of women and men, education for every child, and gatherings for prayer open to all. (The Bahá'í view of the great religions as one unfolding revelation is its own teaching; each tradition has its own understanding.)",
  [["The Names of God in the Bahá'í Faith", "the-names-of-god-in-the-bahai-faith"], ["Unity: We Are One", "unity"]])}

${card("Zoroastrianism",
  "One of the oldest living faiths, from ancient Iran, taught by the prophet Zarathustra (Zoroaster): the One Wise Lord, Ahura Mazda, and the choice of every soul for the good.",
  "*Humata, Hukhta, Hvarshta*: good thoughts, good words, good deeds. A pure intention, a truthful tongue and a helpful hand.",
  "Choosing truth and goodness in daily life, caring for the purity of fire, water and earth, and prayer before the sacred fire, the symbol of light.",
  [["Zarathushtra", "zarathushtra"], ["Zoroaster's Words", "zoroaster"], ["The Names of God in Zoroastrianism", "the-names-of-god-in-zoroastrianism"]])}

${card("Daoism",
  "The Chinese paths of philosophy, devotion and ritual that follow the *Dao*, the Way: the nameless source of all things and the natural flow of life.",
  "\"The highest good is like water\" (Dao De Jing 8): it nourishes all things and does not compete. And the three treasures (chapter 67): compassion, simplicity, and not putting oneself ahead of others.",
  "*Wu wei*, acting without forcing: paying close attention to a situation and moving with it, gently, like water around a stone.",
  [["Lao Tzu and the Way of Water", "the-way-of-water"], ["The Way and Its Names in Taoism", "the-way-and-its-names-in-taoism"]])}

${card("Confucian traditions",
  "The teachings of Confucius (Kongzi) and those after him: learning, virtue, right relationship and harmony in family and society.",
  "*Ren*, humaneness. Asked for one word to live by, Confucius named *shu*, reciprocity: do not do to others what you would not want done to yourself (Analects 15.24).",
  "Honouring parents and elders, lifelong learning, kindness and integrity in every relationship and every duty.",
  [["Confucius and Mencius", "confucius-and-mencius"], ["The Golden Rule", "the-golden-rule"]])}

${card("Shinto",
  "The way of the *kami* in Japan: sacred presences in mountains, rivers, trees, ancestors and every part of life, honoured at shrines across the land.",
  "*Makoto*, a sincere and true heart, and purity: washing away what clouds the spirit so it can shine again.",
  "Rinsing the hands and mouth before approaching a shrine, prayers of gratitude, seasonal festivals that bind a community, and reverence for nature. Practices differ from shrine to shrine and region to region.",
  [["Unity: We Are One", "unity"], ["All My Relations", "all-my-relations"]])}

${card("Yoruba traditions",
  "The spiritual traditions of the Yoruba people of West Africa, with related traditions that grew in the Americas, each with its own history: Olodumare the Supreme Being, the *òrìṣà*, the ancestors, and the wisdom of Ifá.",
  "*Ìwà pẹ̀lẹ́*, gentle and good character. A Yoruba saying puts it simply: *ìwà l'ẹwà*, character is beauty.",
  "Living with good character, honouring the ancestors, and keeping one's duties to family and community. UNESCO recognises the Ifá divination system, with its vast body of oral verses, as a treasure of world heritage.",
  [["The Names of the Creator in Indigenous Traditions", "the-names-of-the-creator-in-indigenous-traditions"]])}

${card("Indigenous spiritual traditions",
  "The many distinct spiritual ways of Indigenous peoples across the earth, each best described in its own names, languages and words, and closely bound to kinship, the land and the generations to come.",
  "Gratitude to all of creation. The Haudenosaunee Thanksgiving Address, \"the words that come before all else\", gives thanks in turn to the people, the earth, the waters, the plants, the animals, the winds, the sun, the moon and the stars, and the Creator.",
  "Gathering in gratitude before any meeting, caring for the land for the seven generations to come, and remembering that all are relatives.",
  [["All My Relations", "all-my-relations"], ["The Names of the Creator in Indigenous Traditions", "the-names-of-the-creator-in-indigenous-traditions"]])}

## What the paths share
Read the fourteen teachings again and listen beneath the words. Love your neighbour. Do no harm. Give to those in need. Speak the truth. Act without seeking reward. Be grateful. Every path says it in its own language. **This is the light behind all the windows.** See [The Golden Rule](/teachings/the-golden-rule) and [Shared Values to Live By](/teachings/shared-values-to-live-by).

## A word of respect
Each path here is described by its own sources and in its own terms, with no path placed above another. Many more living traditions deserve a place, and they are best described by their own members. If you belong to one of these paths and see something to correct, please [write to us](/contact).

## Samadhi's view
*This is Samadhi's own understanding.*

All sincere paths lead to God. Over time, people have altered much of what was given, so this site shares the positive teachings of every path, the ones that unite: no dogma, no separation, and no call to harm. See [How Teachings Are Kept and How They Change](/teachings/how-teachings-are-kept-and-how-they-change).${"\n\n"}## Explore the connection
- [Unity: We Are One](/teachings/unity): the oneness behind all paths.
- [The Names of God](/teachings/the-names-of-god): one light, many names.
- [Akbar's House of Worship](/teachings/akbar-house-of-worship): all faiths at one table.
- [Sacred Days Across the Faiths](/teachings/sacred-days-across-the-faiths): the world's holy days.

## Sources
- Rig Veda 1.164.46. Leviticus 19:18; Luke 10:30–37, King James Bible. Babylonian Talmud, Shabbat 31a. Qur'an 49:13, Pickthall. Bhagavad Gita 2.47. Sutta Nipata 1.8 (Karaniya Metta Sutta). Acaranga Sutra 1.2.3. Bahá'u'lláh, *Gleanings from the Writings of Bahá'u'lláh*, CXVII. Dao De Jing 8, 67. Analects 15.24.
- The Pluralism Project, Harvard University (pluralism.org); Harvard Divinity School, Religion and Public Life; Sefaria; Quran.com; Gita Supersite, IIT Kanpur; SuttaCentral; Jainpedia; The Sikh Coalition; bahai.org; Encyclopaedia Iranica; Stanford Encyclopedia of Philosophy (Daoism; Confucius); Kokugakuin University, Encyclopedia of Shinto; UNESCO, Ifa Divination System; Smithsonian National Museum of the American Indian, Native Knowledge 360°.${carry("The windows are many; the light is one. Honour every window, and walk toward the light.")}` },

  { slug: "how-teachings-are-kept-and-how-they-change", tag: "Many Paths · 2", title: "How Teachings Are Kept, and How Human Hands Have Changed Them",
    summary: "How sacred teachings travelled through memory, manuscripts, translation and the internet; real, well-documented examples of words that were added later, translated away or falsely attributed, from the Bible, the hadith, Rumi and the Buddha; and how every tradition's own scholars guard the pure teaching. How to find the source yourself.",
    body: `${series(2)}

Sacred teachings have travelled a long road to reach us: from the lips of the teacher to the memory of disciples, onto palm leaves, parchment and paper, through translation after translation, into printed books, and now onto phone screens. Along that road, faithful people worked with great love to keep every word. **And along that road, human hands also changed things:** a copyist's note slipped into the text, a translator left out what he did not understand, a saying was given to a famous name it never came from.

This is not a reason to lose faith. It is a reason to **look for the pure teaching beneath**. And the traditions themselves have always done this; each has its own careful guardians.

## Real examples, recognised by scholars
- **A line added to the Bible.** The King James Bible reads in 1 John 5:7 of three that bear record "in heaven, the Father, the Word, and the Holy Ghost: and these three are one." This phrase, called the *Johannine Comma*, is missing from almost all Greek manuscripts and from the oldest ones; it appears to have entered the text later through Latin copies. Most modern Bibles now leave it out or place it in a footnote.
- **A beloved story with a mysterious origin.** The story of the woman caught in adultery, where Jesus says "He that is without sin among you, let him first cast a stone" (John 7:53–8:11), does not appear in the earliest manuscripts of John's Gospel that we have. Many Bibles print it with a note. Its message of mercy is loved in every church; scholars still discuss where it first came from.
- **The sayings of the Prophet, sorted with care.** Muslim scholars developed a whole science to test every *hadith* (report of the Prophet's words and deeds), checking the chain of people who passed it on. They grade reports as *sahih* (sound), *hasan* (good), *da'if* (weak) or *mawdu'* (fabricated). The tradition itself names the forgeries and sets them aside.
- **Rumi without his faith.** Rumi was a lifelong scholar of the Qur'an and a devoted Muslim, and he called his great poem the *Masnavi* the explainer of the Qur'an. Yet many popular English versions of his poetry left out his references to God, the Qur'an and the Prophet, as the journalist Rozina Ali showed in *The New Yorker* (2017). The light of his poems is real; the setting it came from was lost in translation.
- **Words the Buddha never said.** Many "Buddha quotes" shared online come from much later writers, or were simply invented. The Buddhist teacher Bodhipaksa has spent years tracing them back. The Buddha himself told his followers what to do with a saying reported in his name: compare it with the teachings and the discipline, and if it does not agree with them, set it aside (Digha Nikaya 16).
- **Translation choices.** The Hebrew *tzedakah* is usually translated "charity", but its root means *justice*: giving is not only kindness, it is what is right. One word chosen by a translator can change how millions understand a teaching.

## How the traditions guard the pure teaching
- **Memory and recitation.** The Vedas were kept for thousands of years by exact chanting; the Qur'an is memorised word for word by millions.
- **Comparing manuscripts.** Scholars of the Bible and of every ancient text compare the oldest copies to find the earliest wording.
- **Testing the chain.** The science of hadith, and the lineages of teacher to student in Buddhism, Sufism and the Indian traditions.
- **Oral traditions with their own wisdom.** Many Indigenous and African traditions keep knowledge through ceremony, memory and community elders; some knowledge is shared only within the community, and that choice deserves respect.

## How to find the source yourself
1. **Ask where it comes from.** Which book, which chapter, which verse?
2. **Read it in more than one translation,** and in its setting, not only as a single line.
3. **Ask how the tradition's own teachers understand it today.**
4. **Test it by its fruit.** A teaching that leads to love, mercy, truth and unity carries the mark of the One Source. A teaching that leads to hatred, harm or division should be examined very carefully.
5. **Before you share a quote, check it.** Truthfulness is a teaching of every path.

## Samadhi's view
*This is Samadhi's own understanding.*

All sincere paths lead to God, but over time people have altered a great deal of what was taught. So look beneath the changes for the positive teachings that unite us, and leave aside dogma, separation and harm.${"\n\n"}## Explore the connection
- [Many Paths to the Sacred](/teachings/many-paths-to-the-sacred): the teaching of light in each path.
- [Rumi: The Song of the Reed](/teachings/rumi): the poet in his own setting.
- [Those Who Carried the Word](/teachings/those-who-carried-the-word): who is a prophet?

## Sources
- 1 John 5:7; John 7:53–8:11; King James Bible. On the manuscripts: the Codex Vaticanus and Codex Sinaiticus (4th century) and the papyri P66 and P75 lack John 7:53–8:11; the Johannine Comma is absent from almost all Greek manuscripts.
- On hadith grading: Suhaib Hasan, *An Introduction to the Science of Hadith*.
- Rozina Ali, "The Erasure of Islam from the Poetry of Rumi", *The New Yorker*, January 2017.
- Bodhipaksa, *I Can't Believe It's Not Buddha!* (2018) and fakebuddhaquotes.com. Digha Nikaya 16, Maha-parinibbana Sutta (the four great references).
- Harvard Divinity School, Religion and Public Life, on how traditions change over time.${carry("Look beneath the changes for the teaching that unites. That is the original light.")}` },

  { slug: "shared-values-to-live-by", tag: "Many Paths · 3", title: "Shared Values to Live By: What Every Path Asks of Us",
    summary: "Six values every great tradition teaches in its own words: compassion, generosity, honesty, humility, peace and gratitude, with the words of the paths and one simple practice for each, and a question to begin any conversation across traditions.",
    body: `${series(3)}

Beliefs about God, death and the world differ from path to path. But when we ask how we should treat one another, **the answers meet.** These six values are found in every tradition. You do not need to change your path to live them; you only need to live your own path fully.

## Compassion
"Thou shalt love thy neighbour as thyself" (Leviticus 19:18). The Samaritan stopped on the road. The Buddha taught a heart as boundless as a mother's love for her only child.
- **Practice:** help one person who is suffering this week, in the way *they* find helpful.

## Generosity
*Tzedakah*, *zakat*, *dana*, *seva*, *langar*: every path has its word for giving.
- **Practice:** share a meal, your time, money or a skill, according to what you can give.

## Honesty
*Hukhta*, good words, in the Zoroastrian prayer; *makoto*, the sincere heart, in Shinto; "speak the truth" in every scripture.
- **Practice:** trace one quote to its source before you share it. See [How Teachings Change](/teachings/how-teachings-are-kept-and-how-they-change).

## Humility
The Jain teaching of many-sidedness; the Daoist treasure of not putting oneself ahead; the Qur'an's word that the noblest is the best in conduct, not in birth.
- **Practice:** ask someone how *they* describe their own path, and listen without correcting.

## Peace
*Ahimsa*, non-harm. *Shalom*, *salaam*, *shanti*: in many languages the greeting itself is peace.
- **Practice:** in your next disagreement, speak to the person's heart, never against their dignity.

## Gratitude
The Haudenosaunee give thanks to all creation before anything else; Shinto festivals give thanks for the seasons; every faith gives thanks before the meal.
- **Practice:** before you eat today, name three people, places or living things that keep you alive.

## A question to begin
A sincere conversation across traditions can begin with one question:

> **What practice in your path helps you care for other people?**

Listen to the answer, and you will hear the same light, coloured by a different window.${"\n\n"}## Explore the connection
- [The Golden Rule: One Law in Every Faith](/teachings/the-golden-rule): the rule every path shares.
- [Charity: Sharing the Blessings We Were Lent](/teachings/charity-sharing-our-blessings): giving as a spiritual practice.
- [Sayings of the Great Traditions](/teachings/wisdom-sayings): wisdom from every path.

## Sources
- Leviticus 19:18, King James Bible. Sutta Nipata 1.8. Qur'an 49:13, Pickthall. Dao De Jing 67. Smithsonian National Museum of the American Indian, Haudenosaunee Thanksgiving Address.
- The Pluralism Project, Harvard University (pluralism.org).${carry("Live your own path fully, and you will find yourself walking beside all the others.")}` },
];
