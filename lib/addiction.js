// Addiction and the Way Home: a tab in the Practice and Daily Life family (Samadhi, Nov 28 2026).
// Written from love, never judgement. Each tradition speaks in its own words; spirit teachings are labelled as teachings,
// never as proven fact, and always point back to the light and to real help. No help box at the top (Samadhi's wish):
// the help lines sit quietly at the foot of each page.
// Checked Nov 2026: Leadbeater, The Astral Plane (1895, Project Gutenberg); Kardec, The Book of Mediums (1861), chapter on
// obsession; Wickland, Thirty Years Among the Dead (1924); Spiritist disobsession in Brazil (Lucchetti et al.; Vallada, 2012);
// Rig Veda 10.34 (Griffith, 1896); Quran 2:219, 5:90, 114 (Pickthall, 1930); Rebbe Nachman's Tikkun HaKlali (Psalms 16, 32, 41,
// 42, 59, 77, 90, 105, 137, 150); Bhagavad Gita 17.8-10; National Problem Gambling Helpline 1-800-MY-RESET (from 29 Jan 2026,
// 1-800-522-4700 still active); National Alliance for Eating Disorders 1-866-662-1235; 1-800-QUIT-NOW.

const series = (n) => `*Addiction and the Way Home · ${n} of 9: [The Empty Place](/teachings/addiction-the-empty-place-and-the-way-home) · [Spirit Attachment](/teachings/spirit-attachment-and-addiction) · [Alcohol](/teachings/alcohol-spirit-against-spirit) · [Tobacco](/teachings/tobacco-the-sacred-plant-and-the-stolen-breath) · [Sexual Addiction](/teachings/sexual-addiction-and-the-sacred-life-force) · [Food](/teachings/food-feeding-the-body-feeding-the-soul) · [Gambling](/teachings/gambling-the-gamblers-lament) · [Screens and Games](/teachings/screens-and-games-the-scattered-mind) · [Protection and Return](/teachings/protection-release-and-return).*`;

const love = `> **Written with love, not judgement.** Nothing on these pages is said to shame anyone. Every soul who struggles is a child of the Light who lost the way for a while, and every one of them can come home.`;

const helpCore = `- **SAMHSA's National Helpline: 1-800-662-4357**, free, confidential, 24 hours a day, in English and Spanish.
- **In a crisis, call or text 988**, any time of day or night. **In an emergency, call 911.**`;

const series1 = series(1);

// The first page already exists (written in Knowledge & Insight); lib/content.js moves it here and calls this to
// add the series line and two small corrections Samadhi approved.
export function refineFirstPage(item) {
  item.body = `${series1}\n\n${item.body}`
    .replace("offered in prayer and ceremony, not inhaled for pleasure and not habit-forming in that use.", "offered in prayer and ceremony, not smoked for pleasure.")
    .replace("for your own health, talk with a doctor or a qualified dietitian.", "for your own health, talk with a doctor, a counsellor or a recovery program.");
  return item;
}

export const addiction = [
  { slug: "spirit-attachment-and-addiction", tag: "Spirit Attachment", title: "Spirit Attachment: What the Traditions Teach",
    summary: "The old teachings on earth-bound souls drawn to craving: Spiritism's obsession, Dr Wickland's thirty years of work, Theosophy, the Rosicrucians, Kabbalah, the hungry ghosts, the shamans and the whisperer of the Quran. And why the answer is always light and love, never fear.",
    body: `${series(2)}

${love}

Many spiritual traditions teach something modern medicine does not: that heavy, repeated craving can open a door in a person's light, and that **earth-bound souls who still crave** may draw close to share in it. This page gathers what those traditions say, in their own words. It is offered as spiritual teaching, not as proven fact, and it ends where every one of these traditions ends: **in light, in love and in release.**

## Theosophy: the souls that cannot let go
In *The Astral Plane* (1895), the Theosophist **C. W. Leadbeater** described certain souls after death, especially those who died suddenly or in great craving, as "inflamed with all kinds of horrible appetites which they can no longer satisfy directly." He called them "demons of thirst and gluttony, of lust and avarice", and wrote that one with opened sight would see them "hanging round butchers' shops, public-houses, or other even more disreputable places." In his teaching they try to taste through the living what they can no longer taste themselves: drink, food, desire and money. One teacher, four of the addictions on these pages.

## Spiritism: obsession and its gentle cure
The French teacher **Allan Kardec** (1804 to 1869) wrote in *The Book of Mediums* (1861) about **obsession**: the steady influence of a lower or troubled spirit on a living person, from a simple, nagging influence to a deep hold. In Brazil, where Spiritism has millions of followers, Spiritist centres offer a practice called **disobsession**: prayer, the laying on of hands, blessed water, moral teaching and a loving conversation with the troubled spirit, to help it see that it has died and to guide it toward the light.

What is beautiful in this tradition is its spirit of **compassion for both sides**. The obsessing spirit is not a monster to be fought; it is a lost soul to be helped home. For more than half a century, **Spiritist psychiatric hospitals** in Brazil have joined this spiritual care with ordinary medical treatment, each in its place.

## Dr Wickland: thirty years among the dead
The Swedish-American physician **Carl Wickland** (1861 to 1945) and his wife **Anna**, a medium, worked for decades with patients they believed were troubled by earth-bound spirits, and described their cases in *Thirty Years Among the Dead* (1924). Many of the spirits they spoke with had been drinkers and drug users in life, still held by their old habits and unaware they had died. The Wicklands' method was not exorcism by force but **explanation and kindness**: telling each spirit the truth, and handing it over to helpers in the spirit world who would lead it on.

## The Rosicrucians
**Max Heindel** of the Rosicrucian Fellowship wrote of **obsession** and of the effects of **alcohol and tobacco** on the finer bodies in the teachings gathered as *Occult Principles of Health and Healing*. His remedy, like the others, was a pure life, prayer and service: the light that no darkness can cling to.

## Kabbalah: the husks around the sparks
Jewish mysticism teaches that every soul carries **holy sparks**, and that the **klipot**, the "husks" or "shells", are forces that wrap around the sparks and feed on them. Every holy act frees a spark; every act done against the soul's own light thickens the husk. Rebbe Nachman of Breslov gave a remedy of ten Psalms, the **Tikkun HaKlali**, taught to break the hold of the husks and return the soul to joy (see [Protection and Return](/teachings/protection-release-and-return)).

## Buddhism: the hungry ghosts
The Buddhist teachings speak of the **pretas**, hungry ghosts with huge bellies and tiny mouths, always craving, never filled. In many Buddhist lands they are understood as real beings, and every year, at the Ghost Festival, food and prayers are offered to **feed and free them**. Even here the answer is not fear but compassion.

## Islam: the whisperer
The Quran teaches believers to seek refuge from "the evil of the sneaking whisperer, who whispereth in the hearts of mankind, of the jinn and of mankind" (Quran 114:4 to 6, Pickthall). Islamic teaching holds that the whisperer can only suggest; it has no power over a heart that remembers God. Its remedy is remembrance (*dhikr*), prayer and recitation of the Quran.

## Shamanic traditions
Healers in many cultures speak of **soul loss**, when part of a person's life-force leaves through trauma, grief or abuse of the body, and of **intrusions**, heavy energies that settle where the light has grown thin. Their healing work is called **soul retrieval**: calling the lost parts home, so that there is no empty room left for anything else.

## What all of them agree on
1. **The door is opened from inside.** Craving, despair and a dimmed light are what make room; prayer, love, sobriety and joy close the door.
2. **The visitors are lost, not almighty.** In every tradition, these beings are souls or forces that have lost their way. Light has power over them; they have no power over light.
3. **The answer is love.** The Spiritists pray for the spirits, the Buddhists feed the ghosts, the Wicklands told them the truth gently. Even those who cling to us are souls on their own way home.

## Wisdom and discernment
- These are **spiritual teachings, not proven science.** Hold them as the traditions hold them, as a way of seeing, not as a diagnosis.
- **If someone hears voices, sees things others do not, or feels controlled by something outside themselves, they need a doctor first.** These can be signs of illness that medicine can treat. Spiritual care is best alongside medical care, never instead of it, as Brazil's Spiritist hospitals themselves teach.
- **Beware anyone who charges large sums to "remove entities"**, who frightens you, or who tells you to stop your medicine. True healers of every tradition work with prayer, kindness and humility.

## Samadhi's view
*This is Samadhi's own understanding.* Samadhi teaches that addictions lower our vibration, bring low visions and connect us to negative entities that feed on our well-being, covering the divine light with veils, and that the way out is to raise our vibration through love, prayer and a clean life, until the light shines through again. Read his full words on [The Empty Place](/teachings/addiction-the-empty-place-and-the-way-home).

## If you or someone you love is struggling
${helpCore}

## Sources
- C. W. Leadbeater, *The Astral Plane* (1895).
- Allan Kardec, *The Book of Mediums* (1861), chapter on obsession; studies of Spiritist centres and Spiritist psychiatric hospitals in Brazil (Lucchetti and colleagues; Vallada, 2012).
- Carl A. Wickland, *Thirty Years Among the Dead* (1924).
- Max Heindel, *Occult Principles of Health and Healing* (Rosicrucian Fellowship).
- Rebbe Nachman of Breslov, the Tikkun HaKlali; the Quran 114 (Pickthall).` },

  { slug: "alcohol-spirit-against-spirit", tag: "Alcohol", title: "Alcohol: Spirit Against Spirit",
    summary: "Why the old word for alcohol is 'spirit', what the Buddha, the Bible, the Quran and the Gita say about strong drink, the old teachings on the drinkers who cannot let go, and the way home through a higher spirit.",
    body: `${series(3)}

${love}

It is no accident that strong drink is called **spirits**. People reach for a glass to feel lifted, warm, freed from worry and closer to others: all things the soul truly longs for. Alcohol gives them for an hour and takes them back with interest. That is why the cure the great teachers offer is not only to stop, but to **find the real spirit** the glass was imitating.

## Spirit against spirit
In 1961 the psychiatrist **Carl Jung** wrote to **Bill Wilson**, co-founder of Alcoholics Anonymous, that the craving for alcohol was, on a low level, the soul's thirst for wholeness, and gave the formula **spiritus contra spiritum**: spirit against spirit. Only a higher spirit can heal the lower one. Alcoholics Anonymous, built on surrender to a Higher Power, has helped millions on exactly this principle.

## What the traditions teach
- **Buddhism.** The fifth precept asks us to refrain from intoxicants that cloud the mind and lead to heedlessness. In the Sigalovada Sutta, the Buddha names the dangers of drink: lost wealth, quarrels, illness, a bad name, shameless behaviour and a weakened mind.
- **The Bible.** "Wine is a mocker, strong drink is raging" (Proverbs 20:1). Of the wine that sparkles in the cup it warns: "At the last it biteth like a serpent, and stingeth like an adder" (Proverbs 23:32). And its answer: "be not drunk with wine, wherein is excess; but be filled with the Spirit" (Ephesians 5:18, King James Bible).
- **Islam.** The Quran first said of strong drink and games of chance: "In both is great sin, and (some) utility for men; but the sin of them is greater than their usefulness" (Quran 2:219, Pickthall), and later asked believers to leave them altogether (5:90), so that they may prosper.
- **Hinduism.** The Bhagavad Gita teaches that *tamasic* things dull the mind and darken the heart, the opposite of clarity and light, and later Hindu teachers count intoxicants among them.
- **Sikhism.** Guru Nanak's followers are asked to avoid intoxicants, because the true intoxication is the Name of God.
- **Sufism.** The Sufi poets sang of "wine" and the "tavern", but they meant the **wine of divine love**, the drunkenness of the heart in God. Their teaching is the most beautiful version of Jung's: the soul wants to be drunk, but on the Beloved, not the bottle.

## What the old teachings say about the unseen
Theosophy describes earth-bound souls who once loved drink "hanging round" the drinking houses, trying to taste again through the living. Dr Carl Wickland wrote that many of the spirits he and his wife met had been drinkers who did not know they had died. Read the gentle answer these traditions give on [Spirit Attachment](/teachings/spirit-attachment-and-addiction). In every one of them, **a sober, prayerful life closes the door**, and those who cling are helped on, not hated.

## Places of drinking and the company we bring home
Bars, clubs and late-night places where heavy drinking is the centre of the evening have their own atmosphere. Many good people work and meet in them, and this is not said against anyone. But the traditions agree that **where we go and what state we are in when we get there shapes what we carry home.**
- **The Buddha** named six ways that waste a life's wealth and strength: intoxication, roaming the streets at unseemly hours, constant partying, gambling, bad company and idleness. Of wandering at night, he said that a person "himself is unprotected and unguarded" (*Sigalovada Sutta*, DN 31).
- **The Prophet Muhammad** said: "Whoever has faith in Allah and the Last Day, let him not sit at a table over which wine is being served" (reported by Ahmad and al-Tirmidhi). The concern is not only the cup, but the gathering around it.
- **The Spiritualist and Theosophical writers** of the 19th and early 20th centuries described earth-bound souls who had loved drink staying near the places where it flows, and in *A Wanderer in the Spirit Lands* (1896) lower beings are said to gather around the heavy drinker, "drawn by his corrupted magnetism," because he has lost the strength of will that would protect him.
- **Science** adds what everyone knows: alcohol lowers judgement and self-control, so we say, do and allow things we would not when clear.

Put simply, the traditions teach that **a clear, prayerful person is protected, and a person who has lost himself in drink leaves the door open.** People often come home from such nights feeling heavy, irritable, empty or "not themselves" for days, beyond what the hangover explains. Spiritual teachers call this bringing home company that does not belong to us.

**If you go, go protected; when you come home, come home clean:**
1. **Before leaving,** say a short prayer and [seal your light](/teachings/protection-release-and-return): picture yourself surrounded by bright white or golden light.
2. **While there,** stay clear: drink little or nothing, stay with people you trust, and leave when the atmosphere turns heavy or aggressive.
3. **When you come home,** wash: a shower with the intention of washing off everything that is not yours (many traditions add a handful of salt), and change into clean clothes.
4. **Pray before sleep,** asking that anything that followed you be lifted with love into the light and taken where it belongs.
5. **Open the windows** the next morning, let in fresh air and sunlight, and breathe deeply ([conscious breathing](/teachings/conscious-breathing)).
6. **If heaviness stays** for days, see [Protection, Release and Return](/teachings/protection-release-and-return), and talk to someone you trust. If drinking has become hard to control, that is the most important protection of all to seek: real help.

These are spiritual teachings, held with respect, not proven science, and they are given for protection, not fear: **light is always stronger.**

## The way home
1. **Be honest with one person.** The secret is half the sickness.
2. **Get medical help to stop.** **Stopping heavy drinking suddenly can be dangerous**, even life-threatening, for the body. A doctor can make it safe.
3. **Find your circle.** Alcoholics Anonymous, SMART Recovery, a church, mosque, temple or sangha: nobody heals alone.
4. **Fill the cup with the real thing.** Morning prayer or meditation, music, time in nature, service to others. What you were seeking in the glass, you can find in the heart.
5. **Be patient and kind with yourself.** A slip is not the end of the road; it is part of the road. Begin again, every day.

## A teaching story: The Empty Cup
A seeker came to a teacher, carrying a cup of wine. "I cannot stop," he said. "Every night I fill this cup." The teacher took the cup, poured the wine onto the earth, and handed it back empty. "Now," he said, "sit with me in silence until you feel what you were trying to fill." They sat. After a long while the seeker began to weep, for a grief he had carried for years. The teacher said: "That is what the cup was for. Now let God fill it."

## If you or someone you love is struggling
${helpCore}
- **Alcoholics Anonymous** has free meetings in almost every town and online.

## Sources
- Carl Jung, letter to William G. Wilson, 30 January 1961.
- King James Bible: Proverbs 20:1, 23:32; Ephesians 5:18. The Quran 2:219, 5:90 (Pickthall).
- The Buddha's fifth precept and the Sigalovada Sutta (Digha Nikaya 31). The Bhagavad Gita, chapter 17.
- C. W. Leadbeater, *The Astral Plane* (1895); Carl A. Wickland, *Thirty Years Among the Dead* (1924).
- "The Empty Cup" is a teaching story written for this site.
- *Sigalovada Sutta* (Digha Nikaya 31), tr. [Narada Thera](https://www.accesstoinsight.org/tipitaka/dn/dn.31.0.nara.html); the hadith "let him not sit at a table over which wine is being served", reported by Ahmad and al-Tirmidhi ([Daily Hadith Online](https://www.abuaminaelias.com/dailyhadithonline/2018/03/27/not-sit-table-khamr/)).
- Franchezzo, *A Wanderer in the Spirit Lands* (1896), [chapter 19](https://sacred-texts.com/eso/wsl/wsl19.htm).` },

  { slug: "tobacco-the-sacred-plant-and-the-stolen-breath", tag: "Tobacco", title: "Tobacco: The Sacred Plant and the Stolen Breath",
    summary: "Tobacco as a sacred plant of prayer among Native peoples, and tobacco as the cigarette that binds the breath; what breath means in every tradition, the old teachings on smoking and the finer bodies, and the way to breathe free again.",
    body: `${series(4)}

${love}

Tobacco has two faces. In the hands of many Native peoples of the Americas it is a **sacred plant**, offered with prayer, placed on the earth in thanks, carried up on the smoke to the Creator. In the hands of a company it became the **cigarette**: a habit designed to be hard to quit, smoked dozens of times a day without a single prayer. The plant is the same. The relationship is what changed.

## Keep it sacred
Native health programs today teach a simple message: **keep tobacco sacred.** Sacred tobacco is used in ceremony, in small amounts, with intention and respect. Commercial tobacco, used for pleasure and habit, is what harms the body and the breath. The teaching is not "tobacco is evil"; it is "do not let a sacred thing become a chain."

## Breath is spirit
In almost every tradition, **breath and spirit are one word**:
- In the Bible, God "breathed into his nostrils the breath of life; and man became a living soul" (Genesis 2:7, King James Bible).
- The Hebrew *ruach*, the Greek *pneuma*, the Latin *spiritus* and the Arabic *ruh* all join breath, wind and spirit.
- In yoga, breath carries **prana**, the life-force, and the breath is the bridge between body and Spirit. See [Breath of Peace](/teachings/breath-of-peace).

A habit that fills the breath with smoke twenty times a day is, in the language of the traditions, a habit that **binds the very channel of the spirit**. That is why so many seekers find that when they stop smoking, their prayer and meditation deepen.

## The old teachings on smoking
The Rosicrucian teacher **Max Heindel** wrote about the effects of **alcohol and tobacco** on the finer bodies, and taught that a clean body makes a clearer instrument for the spirit. Many energy healers today say the same in their own words: that smoke dims the aura and that a person who smokes to calm the nerves is borrowing peace that must be paid back. Samadhi teaches that cigarettes lower our vibration and veil the divine light (see [The Empty Place](/teachings/addiction-the-empty-place-and-the-way-home)).

## Why it is so hard, and why that is not your fault
Nicotine is one of the most habit-forming substances known. Most people who quit try many times before it holds. **Every attempt counts**; every day without smoke heals the lungs a little. Quitting is not a test of worth, it is a skill, and it can be learned.

## The way home
1. **Choose a quit day and tell someone.** Write your reason on a card: your children, your breath, your prayer.
2. **Replace the ritual, not just the cigarette.** When the craving comes, step outside anyway and take ten slow breaths of clean air, giving thanks with each one. Keep the pause; leave the smoke.
3. **Ask for help.** A doctor or pharmacist can explain medicines and nicotine replacement that make quitting far easier. Free coaching is a phone call away.
4. **Offer it up.** If tobacco is sacred in your tradition, return it to its sacred place: one prayer offering in place of the habit.
5. **Forgive the slips.** Begin again the same day.

## If you or someone you love is struggling
- **1-800-QUIT-NOW (1-800-784-8669)**: free quit coaching in every US state.
${helpCore}

## Sources
- "Keep It Sacred" and public health programs with Native communities on sacred and commercial tobacco.
- King James Bible: Genesis 2:7.
- Max Heindel, *Occult Principles of Health and Healing* (Rosicrucian Fellowship).` },

  { slug: "sexual-addiction-and-the-sacred-life-force", tag: "Sexual Addiction", title: "Sexual Addiction and the Sacred Life-Force",
    summary: "How a holy power becomes a hunger that is never filled: the Taoist and yogic teaching on conserving life-force, the Kabbalah of the sparks and Rebbe Nachman's remedy, the old teachings on the beings of lust, and the way back to love. Written with dignity and without explicit content.",
    body: `${series(5)}

${love}

Sexual energy is one of the holiest powers we carry: the force that creates life itself. Every tradition honours it, and every tradition warns that when it is cut off from love and turned into a compulsion, it drains the very life it was meant to give. Modern medicine now recognises **compulsive sexual behaviour** as a real condition. The traditions saw it long ago, and they offer a path back, not to shame, but to **wholeness**.

## The life-force teaching
- **Taoism** teaches that the body holds a precious essence, *jing*, and that wasting it in excess weakens health, mind and spirit, while conserving and refining it brings vitality and long life.
- **Yoga** calls this discipline *brahmacharya*, often translated "continence" or "walking in God", and the Yoga Sutras teach that one established in it gains great vigour (Yoga Sutra 2.38).
- See also [The Sacred Seed: Teachings on Life-Force and Self-Mastery](/teachings/the-sacred-seed).

## Kabbalah: the sparks and the remedy
Jewish mysticism teaches that life-force spent without love and holiness is taken up by the **klipot**, the husks, which feed on it. Rebbe Nachman of Breslov (1772 to 1810), who taught that "if you believe it is possible to destroy, believe it is possible to repair", gave a remedy of ten Psalms, the **Tikkun HaKlali** (Psalms 16, 32, 41, 42, 59, 77, 90, 105, 137 and 150), to repair the damage and return the soul to joy. His followers teach that the deepest remedy is rediscovering a joyful connection with God, because sadness feeds the hunger and joy dissolves it.

## The old teachings on the unseen
Theosophy spoke of earth-bound souls it called "demons of thirst and gluttony, of lust and avarice", drawn to places of craving. Many energy healers teach that compulsive lust, especially when fed in secret, thins the aura and invites heavy energies. Whatever one believes about this, the remedy the traditions give is the same: **light, honesty and love** (see [Spirit Attachment](/teachings/spirit-attachment-and-addiction)).

## What the faiths teach
- **Christianity.** "What? know ye not that your body is the temple of the Holy Ghost which is in you" (1 Corinthians 6:19, King James Bible). And: "There hath no temptation taken you but such as is common to man: but God is faithful, who will not suffer you to be tempted above that ye are able" (1 Corinthians 10:13).
- **Islam.** The Quran asks believers, men and women alike, to lower their gaze and guard their modesty (24:30 to 31), as a protection of the heart.
- **Buddhism.** The third precept asks us not to cause harm through sexual conduct, and the teaching on craving shows how desire, fed, only grows.
- **Hinduism.** The Gita names desire (*kama*) as the "all-devouring" enemy that hides wisdom like smoke hides fire (chapter 3), and teaches mastery of the senses as the way to peace.

## Why it is not a matter of weakness
Compulsive sexual behaviour often grows from **loneliness, old wounds, stress and shame**, and shame makes it worse, because what is hidden grows in the dark. The way out begins by bringing it gently into the light: with God, with one trusted person, with a counsellor.

## The way home
1. **Bring it into the light.** Tell one safe person: a counsellor, a spiritual teacher, a recovery group.
2. **Make the outer world safer.** Filters, a phone that stays out of the bedroom, fewer hours alone at night.
3. **Turn the energy upward.** Exercise, breath, creative work, music, service: the same energy that drives craving can be channelled into creation. See [Breath of Peace](/teachings/breath-of-peace).
4. **Pray for joy, not only for strength.** As Rebbe Nachman taught, joy is the great repair.
5. **Seek real love.** The hunger underneath is almost always for closeness, tenderness and being known. That hunger is holy; let it lead you to real love.
6. **Find a group.** Twelve-step fellowships for sexual compulsion and qualified therapists help many people every day.

## If you or someone you love is struggling
${helpCore}
- A licensed therapist who works with compulsive sexual behaviour can help, privately and without judgement.

## Sources
- The Yoga Sutras of Patanjali 2.38; the Bhagavad Gita, chapter 3; the Buddha's five precepts.
- Rebbe Nachman of Breslov, the Tikkun HaKlali (Breslov Research Institute).
- King James Bible: 1 Corinthians 6:19, 10:13. The Quran 24:30 to 31.
- C. W. Leadbeater, *The Astral Plane* (1895).` },

  { slug: "food-feeding-the-body-feeding-the-soul", tag: "Food", title: "Food: Feeding the Body, Feeding the Soul",
    summary: "When food becomes comfort, escape or a fight: what the Gita teaches about pure food, the old teaching on gluttony, fasting and gratitude in every faith, the old teachings on the unseen, and a gentle way back to peace at the table.",
    body: `${series(6)}

${love}

Food is the first comfort we ever knew: the warmth of being fed. So it is no wonder that when life hurts, many of us turn to food, eating not because the body is hungry but because the heart is. This page is about that gentle, very human hunger, and the way the traditions help us feed the body **and** the soul.

**A gentle note:** if eating, not eating, or your body's shape has become a constant struggle, this may be an eating disorder, which is a real illness and needs real care. Please reach out to the helpline at the foot of this page. You deserve support, not rules.

## Three kinds of food
The Bhagavad Gita (17.8 to 10) teaches that food carries a quality. **Sattvic** food, fresh, wholesome and pleasing, increases life, clarity, strength, health and joy. **Rajasic** food, too hot, too sharp, too much, brings restlessness and pain. **Tamasic** food, stale, spoiled or impure, brings heaviness and dullness. Its lesson is not about counting anything; it is about **eating what is alive, with a calm and grateful heart.** See [The Three Whites](/teachings/the-three-whites).

## Gluttony and the hungry ghosts
The early Christian teachers listed **gluttony** among the seven deadly sins, not because food is bad, but because eating to fill an inner emptiness never satisfies. Buddhism's **hungry ghosts**, with huge bellies and tiny mouths, are the perfect picture of that hunger: always eating, never filled. And Theosophy described earth-bound souls drawn by "thirst and gluttony" to places of excess, trying to taste through the living. In every case, the teaching points the same way: **the emptiness is spiritual, and only spirit fills it.**

## Fasting and gratitude in every faith
- **Islam** keeps the fast of **Ramadan**, which teaches that the soul is master of the body, and gratitude for every date and every sip of water.
- **Christianity** keeps **Lent**, and Jesus said, "Man shall not live by bread alone" (Matthew 4:4, King James Bible).
- **Judaism** blesses God before and after eating, so that every meal becomes a prayer.
- **Hinduism** offers food to God first (*prasad*), so that what we eat is blessed.
- **Buddhism** teaches **mindful eating**: tasting, chewing slowly, giving thanks to everyone whose work brought the food to the table.

Any fasting should be gentle and safe, and is not for everyone: people who are pregnant, ill, on medication, or who struggle with eating should speak to a doctor first.

## The way home
1. **Ask: what am I really hungry for?** Before eating outside of meals, pause for three breaths. Is it the body, or loneliness, tiredness, grief, boredom?
2. **Feed the real hunger.** Call a friend, rest, cry, walk, pray, play music. Then, if the body is hungry, eat in peace.
3. **Bless every meal.** A word of thanks before eating turns food back into a gift.
4. **Eat slowly, sitting down, without screens.** Taste the food; let the body speak when it is satisfied.
5. **Be very kind to your body.** It has carried you through everything. It deserves care, not punishment.
6. **Ask for help.** A doctor, a counsellor, or a group such as Overeaters Anonymous can walk beside you.

## If you or someone you love is struggling
- **National Alliance for Eating Disorders Helpline: 1-866-662-1235**, staffed by licensed therapists, Monday to Friday, 9 a.m. to 7 p.m. Eastern. At any other time, call or text **988**.
${helpCore}

## Sources
- The Bhagavad Gita 17.8 to 10.
- King James Bible: Matthew 4:4.
- C. W. Leadbeater, *The Astral Plane* (1895).
- National Alliance for Eating Disorders, helpline information (2026).` },

  { slug: "gambling-the-gamblers-lament", tag: "Gambling", title: "Gambling: The Gambler's Lament",
    summary: "The oldest poem about addiction in the world, a 3,000-year-old hymn of a gambler who lost everything; the dice game of the Mahabharata; what the Buddha and the Quran teach about games of chance; and the way back to honest, peaceful wealth.",
    body: `${series(7)}

${love}

The oldest known poem about addiction is about **gambling**. It is a hymn in the **Rig Veda**, the most ancient scripture of India, about three thousand years old, and it is called **the Gambler's Lament** (Rig Veda 10.34).

## The Gambler's Lament
In the hymn, a gambler speaks. His wife has turned away, his mother-in-law despises him, his friends pity him. He swears he will not play again, but when he hears the dice fall on the board, he runs to them, he says, like a lover to a meeting. And at the end, the god of the sun gives him the cure:

> "Play not with dice: no, cultivate thy corn-land. Enjoy the gain, and deem that wealth sufficient. There are thy cattle there thy wife, O gambler."
> (Rig Veda 10.34.13, translated by Ralph Griffith, 1896)

Three thousand years later, the medicine is the same: **come back to honest work, be content with what is truly yours, and turn back toward the people who love you.**

## The dice game of the Mahabharata
In the great epic **the Mahabharata**, the good king **Yudhishthira**, a man known for his honesty, is drawn into a game of dice and cannot stop. Throw by throw he loses his wealth, his kingdom, his brothers, himself and even his wife, Draupadi. Even the best of people, the story says, can be taken by the game. And it shows the way back too: years of humility, exile and patience, until what was lost is restored.

## What the traditions teach
- **The Buddha** listed the dangers of gambling in the Sigalovada Sutta: the winner makes enemies, the loser grieves for his wealth, his savings are wasted, his word is not trusted, his friends look down on him, and no one wishes to marry into his family.
- **The Quran** said of strong drink and games of chance: "In both is great sin, and (some) utility for men; but the sin of them is greater than their usefulness" (Quran 2:219, Pickthall), and asked believers to leave them so that they may prosper (5:90).
- **The Bible** teaches contentment: "godliness with contentment is great gain" and "the love of money is the root of all evil" (1 Timothy 6:6 and 6:10, King James Bible).
- **Theosophy** counted "avarice" among the cravings of the earth-bound souls it described, drawn to places of greed (see [Spirit Attachment](/teachings/spirit-attachment-and-addiction)).

## Why it takes hold
Gambling feeds on **hope**: the dream that one win will fix everything. Modern medicine recognises **gambling disorder** as a real illness of the brain's reward system. Online betting, on the phone, day and night, has made it far easier to fall into. If you are caught, it is not because you are bad; it is because the game was built to catch you.

## The way home
1. **Tell someone today**, before the next bet. Secrets and debts grow in the dark.
2. **Close the doors.** Self-exclusion programs, blocking apps on your phone, letting a trusted person hold your cards for a while.
3. **Face the money with help.** A free financial counsellor can help you make a plan. Never borrow to win it back.
4. **Return to "the corn-land".** Honest work, small daily joys, time with family: the wealth the hymn calls "sufficient".
5. **Find your circle.** Gamblers Anonymous and gambling counsellors help people every day.
6. **Pray for contentment.** Ask not for a win, but for peace with what you have.

## If you or someone you love is struggling
- **National Problem Gambling Helpline: 1-800-MY-RESET (1-800-697-3738)**, free and confidential, 24/7 (the older number 1-800-522-4700 also still works).
${helpCore}

## Sources
- Rig Veda 10.34, the Gambler's Lament, translated by Ralph T. H. Griffith (1896).
- The Mahabharata, the Sabha Parva (the game of dice).
- The Buddha, Sigalovada Sutta (Digha Nikaya 31). The Quran 2:219, 5:90 (Pickthall). King James Bible: 1 Timothy 6:6, 6:10.
- National Council on Problem Gambling: 1-800-MY-RESET (2026).` },

  { slug: "screens-and-games-the-scattered-mind", tag: "Screens and Games", title: "Screens and Games: The Scattered Mind",
    summary: "The newest addiction and the oldest teaching: Patanjali on the scattered mind, the hungry ghost in the endless scroll, the Sabbath and the gift of rest, and a gentle way to take back your attention, your sleep and your stillness.",
    body: `${series(8)}

${love}

The newest addiction on these pages is held in almost every hand: the **phone**, the endless scroll, the game that is always one more level, the feed that never ends. Modern medicine now recognises **gaming disorder** as a real condition. The traditions never saw a smartphone, yet they described this exact trap thousands of years ago: **the scattered mind.**

## Patanjali and the scattered mind
The Yoga Sutras of **Patanjali** list the obstacles that scatter the mind (Yoga Sutra 1.30): illness, dullness, doubt, carelessness, laziness, **craving for sense pleasure**, false perception, failing to find firm ground, and instability. Read that list again with a phone in your hand. Yoga's answer was a single word: **practice**, the steady return of attention to one point. See [Trataka](/teachings/trataka) for a gazing meditation that trains exactly this.

## The hungry ghost in the scroll
Buddhism's **hungry ghost**, with its huge belly and tiny mouth, always craving and never filled, is the perfect picture of the endless feed: one more video, one more message, and still not enough. The Buddha taught that craving is not satisfied by feeding it. It is satisfied by **seeing it**, and letting it pass.

## The gift of rest
- **Judaism** gave the world the **Sabbath**: one day in seven to stop, rest and remember God. Many people now keep a "digital Sabbath", a day or an evening each week with screens put away.
- **Islam** calls believers to prayer **five times a day**: five times to put everything down, turn toward God, and come back to the present.
- **Christianity** keeps the Lord's day, and Jesus withdrew often "into a mountain apart to pray" (Matthew 14:23, King James Bible).
- **The mystics of every path** teach silence: the inner room where God speaks, which the noise of the world drowns out.

## What the old teachings would say
Many energy teachers say that hours of restless scrolling, late into the night, scatter the aura and leave a person tired, anxious and open, exactly the weakened light the old teachings warn about (see [Spirit Attachment](/teachings/spirit-attachment-and-addiction)). Whether or not one holds this view, everyone who has put the phone down for a day knows the feeling of **coming back to yourself**.

## For parents
Children and teens are especially drawn in, because games and feeds are designed to be hard to stop. Gentleness works better than war: shared screen-free times for the whole family, phones out of bedrooms at night, and plenty of real play, nature and music.

## The way home
1. **Notice, without judging.** For one day, simply notice how often you reach for the screen, and what you were feeling just before.
2. **Make the first and last hour sacred.** No phone after waking and before sleeping: give those hours to prayer, breath or quiet.
3. **Turn off what pulls you.** Silence notifications, remove the apps that steal the most time, keep the phone out of the bedroom.
4. **Keep a Sabbath.** One evening or one day each week with screens away.
5. **Replace, do not only remove.** A walk, a book, music, a game played with real people, time with God.
6. **Ask for help if it is hurting your life.** Counsellors who work with gaming and internet overuse can help.

## If you or someone you love is struggling
${helpCore}

## Sources
- The Yoga Sutras of Patanjali 1.30.
- King James Bible: Matthew 14:23.
- World Health Organization, International Classification of Diseases (ICD-11): gaming disorder.` },

  { slug: "protection-release-and-return", tag: "Protection and Return", title: "Protection, Release and Return",
    summary: "Daily ways to seal your light and release what clings, from every tradition: Psalm 91, the Lord's Prayer, the last chapters of the Quran, Rebbe Nachman's ten Psalms, the Hanuman Chalisa, loving-kindness for the hungry ghosts, cleansing the home, and the real help that walks beside the spiritual path.",
    body: `${series(9)}

${love}

Every tradition that speaks of the unseen also gives **protection and release**. None of them ask for fear; all of them ask for **light, love and faithfulness**. Choose the practices that belong to your own path, in your own words, and let them become as daily as washing your face.

## Seal your light each morning
On waking, before the phone, sit for one minute. Breathe slowly. See yourself surrounded by **white or golden light**, from the crown of your head to the soles of your feet. Say, in your own words: "I am a child of the Light. Only love may enter here." Ask God and the Masters to walk with you through the day.

## Words of protection from each path
- **Judaism and Christianity: Psalm 91.** "He that dwelleth in the secret place of the most High shall abide under the shadow of the Almighty" (Psalm 91:1, King James Bible). It has been prayed for protection for thousands of years.
- **Christianity: the Lord's Prayer.** "And lead us not into temptation, but deliver us from evil" (Matthew 6:13). And: "For we wrestle not against flesh and blood" (Ephesians 6:12): the struggle is spiritual, and so is the strength.
- **Islam: seeking refuge.** The last two chapters of the Quran, *Al-Falaq* and *An-Nas*, are recited for protection: "Say: I seek refuge in the Lord of mankind ... from the evil of the sneaking whisperer" (Quran 114, Pickthall). And remembrance of God (*dhikr*) is taught as the heart's armour.
- **Judaism: the General Remedy.** Rebbe Nachman of Breslov's ten Psalms, the **Tikkun HaKlali** (Psalms 16, 32, 41, 42, 59, 77, 90, 105, 137 and 150), are recited to repair the soul and bring it back to joy.
- **Hinduism: the Hanuman Chalisa.** One of its best-known lines promises that ghosts and evil spirits do not come near when the name of the great hero Hanuman is spoken.
- **Buddhism: loving-kindness.** *Metta*, wishing every being happiness and freedom, is the Buddhist shield. At the Ghost Festival, food and prayers are offered **for** the hungry ghosts, so that they too may be free.
- **Sikhism:** the remembrance of the Name, *Naam Simran*, keeps the mind in God.

## Release with love, not with hate
The kindest traditions teach that whatever clings to us is a **lost soul or a lost part of ourselves**, not an enemy. You might pray: *"Whoever you are, I wish you peace. I release you to the Light. Go home to God, and may you be healed."* The Spiritists, the Buddhists and the Wicklands all teach this gentleness (see [Spirit Attachment](/teachings/spirit-attachment-and-addiction)). Love frees both sides.

## Cleanse your home
- **Open the windows** and let in sunlight and fresh air.
- **Release what is tied to the old habit**: the lighter, the bottle, the betting app, the hidden things.
- **Fill the home with prayer, music and laughter.** See [Music for the Soul](/music).
- Many traditions bless a home with **prayer, holy water, incense or sacred recitation**. Use what belongs to your own faith, with reverence.

## Keep the door closed
The old teachings agree that heavy energies cling where the light is thin. What keeps the light strong is simple and daily: **sleep, clean food, fresh air, honest relationships, service to others, music, prayer and laughter.** Joy, as Rebbe Nachman taught, is itself a protection.

## Walk with real help
Spiritual practice is strongest **beside** good medical and emotional care, never instead of it. A doctor, a counsellor, a recovery group and a spiritual community together are like four walls of a strong house. **Stopping some substances suddenly, such as alcohol or certain medicines, can be dangerous without medical care.** And if anyone hears voices, sees what others do not, or feels controlled from outside, a doctor should be the first call.

## The way home is open
Whatever has happened, however many times you have fallen, **the door of return is always open.** Every tradition says so. The light you came from has never left you; it has only been waiting for you to turn around.

## If you or someone you love is struggling
${helpCore}

## Sources
- King James Bible: Psalm 91:1; Matthew 6:13; Ephesians 6:12.
- The Quran 113 and 114 (Pickthall).
- Rebbe Nachman of Breslov, the Tikkun HaKlali.
- Goswami Tulsidas, the Hanuman Chalisa.
- The Buddha's teaching on loving-kindness (Metta Sutta); the Ghost Festival (Ullambana).` },
];
