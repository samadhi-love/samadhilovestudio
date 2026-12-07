import { heartCourse } from "./heartcourse.js";
// The Middle Way: Living in Balance (Samadhi, Dec 6 2026). Indulgence and over-doing: eating, shopping, travelling and
// always running, working, screens, and attachments. Its own tab beside Addiction and the Way Home.
// Scripture checked Dec 2026: King James Bible; Pickthall's Qur'an (1930); Bhagavad Gita 6.16–17; Tao Te Ching 33 and 44
// (tr. Legge); Sunan al-Tirmidhi 2380; the Buddha's first sermon (Dhammacakkappavattana Sutta, SN 56.11).
// WHO/ILO (2021): long working hours (55+ a week) led to 745,000 deaths from stroke and heart disease in 2016.
// No measurements on purpose (Samadhi's wish for health pages).

const M = [
  ["the-middle-way-living-in-balance", "Living in Balance"],
  ["the-middle-way-eating-with-gratitude", "Eating"],
  ["the-middle-way-enough-beyond-over-shopping", "Shopping and Having"],
  ["the-middle-way-always-running", "Always Running"],
  ["the-middle-way-practices-of-enough", "Practices of Enough"],
];
const series = (n) => `*The Middle Way · ${n} of ${M.length}: ${M.map(([s, t]) => `[${t}](/teachings/${s})`).join(" · ")}*`;
const carry = (line) => `\n\n## Carry this with you\n*${line}*`;

export const middleWay = [
  { slug: "the-middle-way-living-in-balance", tag: "The Middle Way · 1", title: "The Middle Way: Living in Balance Beyond Over-Doing",
    summary: "Indulgence is too much of a good thing: too much food, buying, travel, work, screens or pleasure, until the good turns heavy. What every tradition teaches about the middle way between excess and denial, and how to tell when enough has become too much.",
    body: `${series(1)}

Most of what we over-do is good in itself: food, beautiful things, travel, work, rest, pleasure, the company of people we love. **Indulgence is when a good thing grows past its place**, until it fills the space where peace, prayer and presence should live. It is not the same as [addiction](/library?tab=addiction), but it walks the same road, and the middle way is the best protection against both.

## What the traditions teach
- **The Buddha's Middle Way.** In his very first sermon, the Buddha taught that there are two extremes to avoid: a life given over to sensual pleasure, and a life of harsh self-torment. Between them is the **Middle Way**, which "gives rise to vision, gives rise to knowledge, and leads to peace" (Dhammacakkappavattana Sutta, SN 56.11).
- **The Bhagavad Gita.** Yoga is not for the one who eats too much or too little, sleeps too much or too little; it is for the one who is **balanced in food, rest, work and sleep** (Gita 6.16–17).
- **The Qur'an.** "Eat and drink, but be not prodigal" (7:31), and the believers are called "a middle nation" (2:143), a community of balance.
- **The Bible.** "Hast thou found honey? eat so much as is sufficient for thee, lest thou be filled therewith, and vomit it" (Proverbs 25:16). "Let your moderation be known unto all men" (Philippians 4:5).
- **The Tao Te Ching.** "He who is satisfied with his lot is rich" (33), and the one who is content and knows when to stop meets no shame and no danger (44).
- **Ancient Greece.** On the temple of Apollo at Delphi were carved the words *meden agan*, "nothing in excess", and Aristotle taught that every virtue is a golden mean between too much and too little.

## Signs that enough has become too much
- You do it to escape a feeling, not to enjoy the thing itself.
- The pleasure is shorter each time, and you need more of it.
- It takes money, time or health you do not really have.
- You hide it, or feel guilty or empty afterwards.
- It crowds out prayer, rest, people you love, or your purpose.

## The many faces of over-doing
- **Eating:** see [Eating with Gratitude](/teachings/the-middle-way-eating-with-gratitude).
- **Shopping and having:** see [Enough: Beyond Over-Shopping](/teachings/the-middle-way-enough-beyond-over-shopping).
- **Travelling, working and always running:** see [Always Running](/teachings/the-middle-way-always-running).
- **Attachment** to people, things and pleasures: see [Attachment: The Material World, People and Possessions](/teachings/attachment-the-material-world-and-people).
- **Screens and games:** see [Screens and Games: The Scattered Mind](/library?tab=addiction).

## Balance, not denial
The middle way is not about being harsh with yourself. The Buddha tried starving himself and found it led nowhere. **Enjoy God's gifts fully, with gratitude, and let them stay gifts, not masters.** See [Practices of Enough](/teachings/the-middle-way-practices-of-enough).

## Sources
- *Dhammacakkappavattana Sutta*, Samyutta Nikaya 56.11; Bhagavad Gita 6.16–17.
- Qur'an 7:31 and 2:143 (Pickthall, 1930); Proverbs 25:16 and Philippians 4:5 (King James Bible); Tao Te Ching 33 and 44 (tr. James Legge).
- Aristotle, *Nicomachean Ethics*, Book II.${carry("Enjoy every gift, and stop while it is still a gift.")}` },

  { slug: "the-middle-way-eating-with-gratitude", tag: "The Middle Way · 2", title: "Eating with Gratitude: Healing the Hungry Heart",
    summary: "Over-eating and eating to fill an empty feeling: why we eat past hunger, what the traditions teach about leaving room in the stomach, the Okinawan saying about eating until mostly full, and gentle ways to eat with presence and gratitude.",
    body: `${series(2)}

Food is one of God's sweetest gifts. But many of us eat past hunger: from habit, boredom, stress, loneliness or sadness. The body is full, but the heart is still hungry.

## Why we over-eat
- **Feelings:** food comforts for a moment when we are tired, sad, anxious or alone.
- **Speed:** eating fast, standing, or in front of a screen, we miss the moment the body says "enough".
- **Food made to be over-eaten:** processed foods full of sugar, salt and fat are designed to make us want more. See [Processed Foods and Meats](/teachings/processed-foods-and-meats).
- **Celebrations every day:** feast food every day stops feeling like a feast.

## What the traditions teach
- **A third, a third, a third.** The Prophet Muhammad taught that the son of Adam fills no vessel worse than his stomach; a few bites are enough to keep him upright, and if he must eat more, then **a third for food, a third for drink and a third for breath** (Sunan al-Tirmidhi 2380).
- **"Eat and drink, but be not prodigal"** (Qur'an 7:31).
- **Hara hachi bu.** The elders of Okinawa, known for long and healthy lives, have a saying before meals: eat until you are **eight parts out of ten full**, and stop.
- **Grace before food.** Every tradition blesses the meal. A moment of thanks slows us down and reminds us that food is a gift, not a remedy for every feeling.
- **The Buddha** taught his monks to eat with mindfulness, knowing the right measure, "not for fun, not for intoxication", but to keep the body going on the path (Sabbasava Sutta, MN 2).

## Gentle ways back to balance
- **Bless the food** and take one breath before the first bite.
- **Sit down, without a screen.** Taste each bite.
- **Pause halfway** and ask: am I still hungry?
- **Stop before you are full.** The feeling of fullness arrives a little after the body has had enough.
- **Feed the other hungers** too: call a friend, take a walk, pray, sing, rest.
- **Eat what grows.** See [The Body, Temple of Light](/teachings/aura-the-body-temple-of-light).

## Care
If eating feels out of your control, or you eat in secret and feel shame afterwards, you are not weak, and you are not alone. Talk with your doctor or a counsellor who understands eating struggles. The National Alliance for Eating Disorders helpline is 1-866-662-1235.

## Sources
- Sunan al-Tirmidhi 2380; Qur'an 7:31 (Pickthall, 1930).
- *Sabbasava Sutta*, Majjhima Nikaya 2, on the wise use of food.
- On *hara hachi bu*: D. C. Willcox, B. J. Willcox and colleagues, studies of the Okinawa Centenarian Study.${carry("Bless your food, taste it, and stop while you still feel light.")}` },

  { slug: "the-middle-way-enough-beyond-over-shopping", tag: "The Middle Way · 3", title: "Enough: Beyond Over-Shopping and the Love of Having",
    summary: "Buying to feel better, chasing the newest things, debt and clutter: why the thrill of buying fades so fast, what Jesus, the Buddha, Lao Tzu and Socrates taught about having enough, and simple steps to free the heart from the cart.",
    body: `${series(3)}

Shopping can be joyful and necessary. But for many of us it becomes a way to feel better, to fill an empty evening, or to look like someone we are not. The thrill fades before the parcel is opened, the cupboards fill, the debt grows, and the heart is still not full.

## The signs
- Buying to lift a mood, after a hard day or an argument.
- Things bought and never used, sometimes with the tags still on.
- Hiding purchases or receipts from family.
- Debt that keeps growing, or money meant for bills spent on things.
- Always wanting the newest phone, clothes or car, even when what you have works well.

## What the traditions teach
- **Jesus:** "Take heed, and beware of covetousness: for a man's life consisteth not in the abundance of the things which he possesseth" (Luke 12:15). "Lay not up for yourselves treasures upon earth, where moth and rust doth corrupt ... For where your treasure is, there will your heart be also" (Matthew 6:19–21).
- **Lao Tzu:** "He who is satisfied with his lot is rich" (Tao Te Ching 33).
- **Socrates**, walking through the market and seeing all the goods for sale, is said to have exclaimed, "How many things there are that I do not need!" (Diogenes Laertius, *Lives of the Eminent Philosophers* 2.25).
- **The Buddha** taught that craving (*tanha*) is never satisfied by getting what it wants; it simply moves on to the next thing.
- **The Prophet Muhammad** said: "Richness is not having many possessions; true richness is the richness of the soul" (Sahih al-Bukhari 6446).

## Simple steps to freedom
- **Wait before you buy.** Give it a day, or a week for bigger things. Most wants fade.
- **Ask three questions:** Do I need it? Do I have something that already does this? Will I still love it in a month?
- **Shop with a list**, and unsubscribe from sale emails and shopping apps that call to you.
- **Give before you get.** Give away one thing for each new thing that comes in. See [Charity](/teachings/charity-sharing-our-blessings).
- **Feed the real hunger:** connection, creativity, nature and prayer fill what things cannot.
- **If debt is heavy,** speak to a non-profit credit counsellor, and see [Attachment](/teachings/attachment-the-material-world-and-people).

## Sources
- Luke 12:15 and Matthew 6:19–21 (King James Bible); Tao Te Ching 33 (tr. James Legge); Diogenes Laertius, *Lives* 2.25; Sahih al-Bukhari 6446.${carry("You are already enough. The things are only things.")}` },

  { slug: "the-middle-way-always-running", tag: "The Middle Way · 4", title: "Always Running: Over-Travelling, Over-Working and the Restless Heart",
    summary: "The restlessness that keeps us travelling, working, scrolling and never still: what over-work does to body and soul, the sacred rest the traditions command, Pascal on the quiet room, and how to come home to stillness.",
    body: `${series(4)}

Travel opens the eyes, work is a blessing, and the world is full of wonders. But some of us cannot stop: one trip after another, longer and longer hours, the phone always in the hand, every evening full. Often we are not running *toward* something; we are running *away* from the quiet, where feelings and questions wait.

## The restless heart
- **Blaise Pascal** wrote that all of humanity's troubles come from one thing: that we cannot sit quietly in a room alone (*Pensées*, 139).
- **Ralph Waldo Emerson** warned that the traveller who runs abroad to escape himself finds that his "giant goes with" him wherever he goes (*Self-Reliance*, 1841).
- **Saint Augustine** prayed: "Our heart is restless until it rests in Thee" (*Confessions* 1.1).

## Over-working
Work is sacred, but over-work is not. In 2021 the World Health Organization and the International Labour Organization found that **long working hours led to 745,000 deaths from stroke and heart disease in a single year (2016)**, and named long hours the work risk with the largest burden of disease. In Japan there is even a word, *karoshi*, for death from over-work.

## Over-travelling
Travel is a gift when it opens the heart. It becomes over-doing when we are always planning the next escape, spending what we do not have, too tired to see where we are, or never at home long enough for our families, our prayers and our roots.

## Over-screen
Endless scrolling, news, games and messages keep the mind running even while the body sits still. See [Screens and Games: The Scattered Mind](/library?tab=addiction).

## The sacred command to rest
- **The Sabbath.** "Remember the sabbath day, to keep it holy. Six days shalt thou labour, and do all thy work: But the seventh day is the sabbath ... in it thou shalt not do any work" (Exodus 20:8–10). Even God rested on the seventh day (Genesis 2:2).
- **Jesus** told his tired disciples, "Come ye yourselves apart into a desert place, and rest a while" (Mark 6:31).
- **The Qur'an** calls the night a covering and sleep a rest (78:9–10).
- **The Buddha** sat still under one tree until he awakened.

## Coming home to stillness
- **Keep one day a week** lighter: less work, no shopping, more family, prayer and nature.
- **Sit quietly** for a few minutes each day, with no phone, and let what comes up come up.
- **Travel with purpose**, then stay home long enough to let it change you.
- **Set an end to the working day**, and keep it.
- **Ask before each new plan:** am I going toward something, or running away from something?

## Sources
- Blaise Pascal, *Pensées*, fragment 139 (Brunschvicg); Ralph Waldo Emerson, *Self-Reliance* (1841); Augustine, *Confessions* 1.1.
- World Health Organization and International Labour Organization, "Long working hours increasing deaths from heart disease and stroke" (17 May 2021).
- Exodus 20:8–10, Genesis 2:2 and Mark 6:31 (King James Bible); Qur'an 78:9–10 (Pickthall, 1930).${carry("You do not have to keep running. Everything you are looking for can find you when you are still.")}` },

  { slug: "the-middle-way-practices-of-enough", tag: "The Middle Way · 5", title: "Practices of Enough: Coming Back to Balance",
    summary: "Gentle daily practices that bring the soul back to the middle way: gratitude, fasting, the sabbath, simplicity, giving, mindful pleasure, digital rest and time in nature, with how to begin without harshness.",
    body: `${series(5)}

Balance is not a rule we keep once; it is a practice we return to, again and again, with kindness.

## Gratitude
The heart that says "thank you" for what it has is less hungry for what it lacks. Each night, name three gifts of the day. See [Blessing God](/library?tab=blessing).

## Fasting
Every tradition fasts: Ramadan, Lent, Yom Kippur, Ekadashi, the Buddhist uposatha days. Fasting, in whatever form is safe for you, teaches the body and the mind that we can say no, and that we are more than our wants. See [Fasting Across the Traditions](/teachings/fasting-across-the-traditions).

## A day of rest
Keep one day, or one evening, each week free of work, shopping and screens, for family, prayer and nature. See [Always Running](/teachings/the-middle-way-always-running).

## Simplicity
Own fewer and better things. Give away what you do not use. A clear room helps make a clear mind.

## Giving
Generosity is the opposite of grasping. Each time we give, the hold of having loosens. See [Charity](/teachings/charity-sharing-our-blessings).

## Mindful pleasure
Enjoy fully, then stop: one piece of cake eaten slowly with thanks is sweeter than a whole cake eaten without noticing.

## Digital rest
Put the phone in another room at meals and at night. Turn off the notifications that pull at you.

## Nature
The woods, the sea and the open sky remind us how much we already have. See [The Body, Temple of Light](/teachings/aura-the-body-temple-of-light).

## Begin gently
Choose **one** practice this week. When you slip, smile, and begin again. The middle way is walked one step at a time, and every step back toward balance counts.

## Sources
- On fasting across the faiths, see the sources in [Fasting Across the Traditions](/teachings/fasting-across-the-traditions).${carry("Enough is a feast. Gratitude is the doorway to it.")}` },
];

// Gossip (Samadhi, Dec 6 2026): its own teaching in The Heart and the Ego, among the faces of the ego.
export const gossipPage = { slug: "guarding-the-tongue", tag: "The Heart and the Ego", title: "Guarding the Tongue: Healing the Habit of Gossip",
  summary: "Gossip and backbiting: speaking about people who are not there, true or not. What the Torah, the Qur'an, Jesus, James and the Buddha taught about the tongue, what gossip does to the speaker, the listener and the one spoken about, and graceful ways to step away from it.",
  body: `${heartCourse("guarding-the-tongue")}

Gossip feels small: a story at lunch, a message passed on, "did you hear?". But the traditions treat it as one of the heaviest habits of the tongue, because **it wounds people who are not there to answer.**

## What the traditions teach
- **The Torah.** "Thou shalt not go up and down as a talebearer among thy people" (Leviticus 19:16). The Jewish teaching of *lashon hara*, "the evil tongue", forbids saying even **true** things that harm someone's name without a real need, and the Chofetz Chaim (Rabbi Yisrael Meir Kagan) wrote a whole book on guarding the tongue (1873).
- **The Qur'an.** "Neither backbite one another. Would one of you love to eat the flesh of his dead brother?" (49:12, Pickthall).
- **The Prophet Muhammad** defined backbiting as "mentioning your brother with what he dislikes". When asked, "What if it is true?", he said: "If it is true, you have backbitten him; and if it is not true, you have slandered him" (Sahih Muslim 2589).
- **The Bible.** "The words of a talebearer are as wounds" (Proverbs 18:8). "The tongue is a little member ... Behold, how great a matter a little fire kindleth!" (James 3:5).
- **The Buddha** taught *right speech*: to refrain from false speech, divisive speech, harsh speech and idle chatter, and to speak what is true, kind, helpful and at the right time.

## What gossip does
- **To the one spoken about:** it harms their name, their work and their relationships, often for years, and they cannot defend themselves.
- **To the listener:** it plants a picture they may never be able to remove, and teaches them that you may speak about them the same way.
- **To the speaker:** it lowers the light of the heart and the aura, and it returns. See [Hate and Bad Wishes](/teachings/hate-and-bad-wishes) and [The Power of Words](/teachings/the-power-of-words).

## Why we gossip
To belong to a group, to feel better about ourselves, from envy, from boredom, or from hurt we have not healed. See [Envy and Jealousy](/teachings/envy-and-jealousy) and [Competition](/teachings/competition-and-rivalry).

## Graceful ways to step away
- **Before you speak, ask:** Is it true? Is it kind? Is it needed? Would I say it with them here?
- **Change the subject** gently, or say something good about the person.
- **"I'd rather hear it from them."** A kind way to close the door.
- **Speak to, not about.** If there is a real problem, go to the person, or to someone who can actually help.
- **When harm must be named**, as with abuse or danger, speaking up to protect someone is not gossip; it is care. See [Healing from Harm](/library?tab=healing-from-harm).
- **Make amends.** If your words have hurt someone, speak well of them where you once spoke ill.

## Sources
- Leviticus 19:16, Proverbs 18:8 and James 3:5 (King James Bible); Qur'an 49:12 (Pickthall, 1930); Sahih Muslim 2589.
- Rabbi Yisrael Meir Kagan, *Chofetz Chaim* (1873).
- The Buddha on right speech: *Saccavibhanga Sutta*, Majjhima Nikaya 141.

## Carry this with you
*Speak about others as if they were standing beside you, because their soul always is.*` };
