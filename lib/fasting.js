// Sacred Fasting (Samadhi, Dec 8 2026): its own tab in Life Force, Body and Healing, beside Knowledge & Insight.
// Built from Claude's fasting study and the ChatGPT write-up Samadhi shared, compared and checked Dec 2026.
// Written as spiritual teaching, no grams or calorie counts (Samadhi's rule for health pages); science kept only
// where it shows real benefit, described honestly. The existing page /teachings/fasting-across-the-traditions
// stays where it is, unchanged, and is linked from here.
// Checked sources: King James Bible; Pickthall's Qur'an (1930); Sahih al-Bukhari 1904; Sunan Abi Dawud 2356 and
// Jami' at-Tirmidhi 696 (breaking the fast with dates); Porphyry, On Abstinence 4.6-8 (Chaeremon on the Egyptian
// priests); Hippocrates, On Regimen in Acute Diseases; al-Ghazali, Ihya, Book 23; Buchinger, The Therapeutic Fasting
// Cure (1935; clinic in Witzenhausen 1920); Cahill, Annual Review of Nutrition 2006; Nobel Prize 2016 (Ohsumi);
// de Cabo & Mattson, NEJM 2019; Semnani-Azad et al., BMJ 2025 (99 trials); Liu et al., NEJM 2022; Sutton et al.,
// Cell Metabolism 2018; Pavlou et al., JAMA Network Open 2023; NICE CG32; NIDDK "Fasting Safely with Diabetes";
// WHO EMRO nutrition advice for Ramadan.

const F = [
  ["sacred-fasting-the-empty-vessel", "The Empty Vessel"],
  ["fasting-through-the-ages", "Through the Ages"],
  ["fasting-what-happens-in-the-body", "In the Body"],
  ["fasting-what-the-studies-show", "What Studies Show"],
  ["the-spiritual-gifts-of-fasting", "The Spiritual Gifts"],
  ["fasting-styles-compared", "Fasting Styles"],
  ["breaking-the-fast-gently", "Breaking the Fast"],
  ["fasting-with-care", "Fasting with Care"],
  ["story-the-buddha-and-the-middle-way", "The Middle Way (story)"],
];
const series = (n) => `*Sacred Fasting · ${n} of ${F.length}: ${F.map(([s, t]) => `[${t}](/teachings/${s})`).join(" · ")}*`;
const carry = (line) => `\n\n## Carry this with you\n*${line}*`;
const bridge = (links) => `\n\n## Explore the connection\n${links.map(([t, u, why]) => `- [${t}](${u}): ${why}`).join("\n")}`;
const care = `> **Fast with care.** Fasting is not for everyone: not for children, pregnant or breastfeeding women, people with diabetes or other medical conditions, anyone on medicines that must be taken with food, or anyone who has struggled with eating. If in doubt, speak with your doctor first. See [Fasting with Care](/teachings/fasting-with-care).`;

export const fasting = [
  { slug: "sacred-fasting-the-empty-vessel", tag: "Sacred Fasting · 1", title: "Sacred Fasting: The Empty Vessel",
    summary: "What fasting truly is: not a punishment of the body but an emptying that makes room for the light. The kinds of fast people keep, from the overnight rest to the fast of the heart, and why the way we end a fast matters as much as the fast itself.",
    body: `${series(1)}

${care}

A cup that is already full cannot receive. **Fasting is the art of emptying the cup.** For a time we set aside what we usually take without thinking, and in that small space something greater can enter: stillness, gratitude, prayer, and the quiet voice of the soul.

Every great tradition has known this. Prophets went up mountains and into deserts without bread. Monks and nuns have long kept the hours of the day for prayer rather than for eating. Whole peoples fast together each year, from dawn to sunset, and break the fast together in thanks. Physicians of the ancient world adjusted food in times of illness, and doctors today are studying what a rest from eating does inside the body.

## The kinds of fast
- **The overnight rest.** The simplest fast of all: the hours between the evening meal and breakfast. The word *breakfast* itself means to break the night's fast.
- **The daily window.** Eating only within part of the day, for example within eight or ten hours, and resting from food the rest of the time.
- **The day fast.** From dawn to sunset, as in Ramadan, Yom Kippur (from sunset to sunset) and many Hindu fast days such as Ekadashi.
- **The partial fast.** Setting aside certain foods for a season, as many Christians do in Lent and Orthodox Christians in their fasting seasons, or eating only simple foods, fruit or milk, as in many Hindu observances.
- **The water fast.** No food, only water, for a day or more. Longer water fasts are for the healthy, and only with a doctor's guidance.
- **The dry fast.** No food and no water. Several traditions keep it from dawn to sunset; it asks for extra care. See [Fasting Styles](/teachings/fasting-styles-compared).
- **The fast of the heart.** Fasting from anger, gossip, complaint or screens. Anyone can keep it, at any age, in any health. See [Fasting Across the Traditions](/teachings/fasting-across-the-traditions).

## The fast has three parts
1. **The intention.** Why am I fasting? For God, for clarity, for health, for compassion? A fast begun in pride feeds the ego; a fast begun in love feeds the soul.
2. **The fast itself.** Kept gently, with water where the tradition allows, with prayer and rest, and with the wisdom to stop if the body truly calls for it.
3. **The breaking of the fast.** The most forgotten part. A fast broken with a feast can undo its gifts in a single evening. See [Breaking the Fast Gently](/teachings/breaking-the-fast-gently).

## What these pages hold
The history of fasting from the ancient temples to today; what happens in the body hour by hour; what real studies have found; the spiritual gifts the traditions describe; the main fasting styles side by side; how to break a fast the right way; who should take extra care; and the story of the Buddha, who learned that the way to the light is neither indulgence nor harshness, but the middle way.${bridge([
      ["Fasting Across the Traditions", "/teachings/fasting-across-the-traditions", "the scriptures of the fast, and gentle fasts anyone can keep."],
      ["The Body as a Sacred Vessel", "/teachings/the-body-as-a-sacred-vessel", "why caring for the body is part of the path."],
      ["Eating with Gratitude", "/teachings/the-middle-way-eating-with-gratitude", "the other half of fasting: eating well."],
    ])}

## Sources
- Encyclopaedia Britannica, "Fasting". Each page of this tab lists the scriptures, books and studies it draws on.${carry("Empty the cup a little, and the light has room to pour in.")}` },

  { slug: "fasting-through-the-ages", tag: "Sacred Fasting · 2", title: "Fasting Through the Ages: From the Ancient Temples to Today",
    summary: "A timeline of fasting: the priests of Egypt, the physicians of Greece, the forty days of Moses, Elijah and Jesus, Yom Kippur and Lent, the Buddha and the Jain teachers, Ramadan and the Sufis, the Desert Fathers, the first fasting clinics, and the science of today.",
    body: `${series(2)}

Fasting is one of the oldest spiritual practices on earth. Each people kept it in its own way and for its own reasons, but the thread is the same everywhere: **taking less of the world to receive more of the spirit.**

## The timeline

| When | Who | How they fasted, and why |
|---|---|---|
| Ancient Egypt | The temple priests | The Greek writer **Porphyry**, quoting the Egyptian priest-scholar **Chaeremon**, describes priests keeping long seasons of abstinence and purity before the sacred rites, setting aside many foods to keep body and mind clear for the gods. |
| Ancient Greece | Physicians of the **Hippocratic** school | In *On Regimen in Acute Diseases*, the physicians wrote about lightening and adjusting food and drink during illness. This was the medicine of their time, very different from medicine today. |
| Ancient Greece | **Pythagoras** and his followers | Later writers describe the strict discipline of the Pythagorean community: simple food, self-control, silence and purity of life, as a way to make the soul fit to know the divine. |
| The time of the prophets | **Moses** and **Elijah** | Moses was on the mountain "forty days and forty nights; he did neither eat bread, nor drink water" (Exodus 34:28). Elijah went "in the strength of that meat forty days and forty nights unto Horeb the mount of God" (1 Kings 19:8). |
| Judaism, ancient to today | The people of Israel | **Yom Kippur**, the Day of Atonement, is kept with a full fast from sunset to sunset, with prayer and forgiveness. The prophet Isaiah taught that the true fast is also justice and kindness (Isaiah 58:6–7). |
| Around 2,500 years ago | **The Buddha** | Before his awakening, he tried the harshest fasting until he was close to death; then he accepted a simple bowl of milk-rice, and taught the **Middle Way**. Buddhist monks and nuns still do not eat after midday. See [the story](/teachings/story-the-buddha-and-the-middle-way). |
| Around 2,500 years ago | **Mahavira** and the Jain teachers | Fasting is central to the Jain path of non-harm and self-mastery. Many Jains fast during **Paryushana**, the most sacred festival of the year, with forgiveness asked of all beings. |
| The time of Jesus | **Jesus** | "When he had fasted forty days and forty nights, he was afterward an hungred" (Matthew 4:2). He answered the tempter: "Man shall not live by bread alone, but by every word that proceedeth out of the mouth of God" (Matthew 4:4). He taught that fasting is between the soul and God, kept quietly, not to be seen (Matthew 6:16–18). |
| The early centuries | **The Desert Fathers and Mothers** | In the deserts of Egypt, the first Christian hermits made fasting part of daily prayer, and taught that discernment matters more than extremes. See [The Desert Fathers and Mothers](/teachings/the-desert-fathers-and-mothers). |
| Christianity, through the ages | The churches | **Lent**, forty days of prayer, fasting and giving before Easter, and in the Orthodox churches several fasting seasons through the year. |
| From the 7th century | **Islam** | "O ye who believe! Fasting is prescribed for you, even as it was prescribed for those before you, that ye may ward off (evil)" (Qur'an 2:183, Pickthall). In **Ramadan**, Muslims fast from dawn to sunset, pray, read the Qur'an and give to those in need; the sick and travellers are excused (2:184). The Prophet broke his fast with fresh dates, or dried dates, or a few sips of water (Sunan Abi Dawud 2356). |
| The Sufis | **Al-Ghazali** and the mystics | In his *Revival of the Religious Sciences*, al-Ghazali wrote a whole book on hunger and the taming of desire, teaching that a heart not weighed down by fullness becomes clear and gentle, ready for remembrance of God. |
| Hinduism, ancient to today | Many traditions | ***Upavasa***, the fast, is often explained as "dwelling near" God. Fasts on **Ekadashi**, during **Navaratri**, on **Maha Shivaratri** and other holy days, from a full fast to simple foods only. |
| The Baha'i Faith | The Baha'is | A nineteen-day fast each March, from sunrise to sunset, for prayer and renewal. |
| 1920 | **Dr Otto Buchinger** | A German doctor who opened one of the first fasting clinics, in Witzenhausen, and in 1935 described his method of therapeutic fasting under a doctor's care. |
| The 20th century | The physiologists | Scientists such as **George Cahill** measured how the body changes its fuel during a long fast, and found that the brain can live largely on ketones made from stored fat. |
| 2016 | **Yoshinori Ohsumi** | Received the Nobel Prize for discovering how cells clean and recycle their own parts, a process called **autophagy**, which a lack of food can switch on. His work was done in yeast cells. |
| Today | Researchers around the world | Many careful trials now study daily eating windows, alternate-day fasting and the 5:2 pattern, for weight, blood sugar and heart health. See [What the Studies Show](/teachings/fasting-what-the-studies-show). |

## The one thread
From the priests of Egypt to the Sufis, from the forty days on the mountain to the monk's bowl before noon, the reason is the same: **the body is quieted so the spirit can speak.** The traditions differ in how; they agree on why.${bridge([
      ["Fasting Across the Traditions", "/teachings/fasting-across-the-traditions", "the scriptures of the fast, word for word."],
      ["Sacred Days Across the Faiths", "/teachings/sacred-days-across-the-faiths", "the holy days on which the world fasts."],
      ["Pythagoras", "/teachings/pythagoras", "the teacher of the disciplined life."],
    ])}

## Sources
- Exodus 34:28; 1 Kings 19:8; Isaiah 58:6–7; Matthew 4:2, 4:4, 6:16–18, King James Bible. Qur'an 2:183–184, Pickthall. Sunan Abi Dawud 2356; Jami' at-Tirmidhi 696.
- Porphyry, *On Abstinence from Animal Food*, Book 4. Hippocrates, *On Regimen in Acute Diseases*. Al-Ghazali, *Ihya 'Ulum al-Din*, Book 23.
- Buchinger, *The Therapeutic Fasting Cure* (1935). Cahill, "Fuel Metabolism in Starvation", *Annual Review of Nutrition* (2006). The Nobel Prize in Physiology or Medicine 2016.
- Encyclopaedia Britannica, "Fasting".${carry("Every age found the same door: take a little less of the world, and the spirit comes a little closer.")}` },

  { slug: "fasting-what-happens-in-the-body", tag: "Sacred Fasting · 3", title: "What Happens in the Body When We Fast",
    summary: "The body's quiet wisdom, step by step: from living on the last meal, to the liver's stored sugar, to burning stored fat and making ketones that feed the brain, and the cell's own cleaning and renewal. Told simply, with what is known and what is still being learned.",
    body: `${series(3)}

${care}

The body was made to fast. For most of human history, meals did not come at set hours, and the body learned to keep the light burning between them. When we fast, it does not panic; it **changes fuel**, step by step, like a lamp that first burns the oil in its bowl and then draws from the jar beside it.

## The stages of a fast
*The timing differs from person to person: it depends on the last meal, on how active we are, and on each body.*

1. **Living on the last meal.** For the first hours after eating, the body uses the food it has just taken in, and stores what it does not need. The hormone **insulin** is high, helping the body store energy.
2. **Drawing on the liver's store.** As the hours pass, insulin falls. The liver releases the sugar it stored (called **glycogen**) to keep the blood steady and the brain fed. This is what happens every night while we sleep.
3. **Turning to stored fat.** As the liver's store runs low, the body draws more and more on its fat, the long-term energy it has been keeping for exactly this.
4. **Ketones, the second fuel.** In a longer fast, the liver turns some of that fat into **ketones**, a clean-burning fuel the heart, muscles and even the brain can use. Studies of long fasts found that the brain can live largely on ketones. Many people describe this stage as a feeling of clarity and lightness.
5. **Cleaning and renewal.** Every cell has its own way of clearing away worn-out parts and reusing them, called **autophagy**, "self-eating". A lack of food is one of the things that turns it up. Yoshinori Ohsumi received the Nobel Prize in 2016 for showing how it works.

## What is known, and what is still being learned
- **Known:** the change of fuel from food, to the liver's store, to fat and ketones. This was measured carefully in the last century.
- **Still being learned:** exactly how long a person must fast to increase cell renewal in the human body, and how much healing that brings. Most of this research has been done in yeast, cells and animals. So be gentle with anyone who promises that healing "switches on" at a certain hour, or that fasting cures serious illness; that goes beyond what has been shown.

## The wisdom in it
The body keeps reserves, draws on them when the time comes, and cleans its house when it is not busy digesting. **The soul's fast works the same way:** when we stop filling ourselves from outside, we discover what we already carry within.${bridge([
      ["What the Studies Show", "/teachings/fasting-what-the-studies-show", "the benefits careful trials have found."],
      ["What Proper Breathing Does", "/teachings/what-proper-breathing-does", "another way the body heals itself."],
    ])}

## Sources
- Cahill, "Fuel Metabolism in Starvation", *Annual Review of Nutrition* (2006).
- de Cabo and Mattson, "Effects of Intermittent Fasting on Health, Aging, and Disease", *New England Journal of Medicine* (2019).
- The Nobel Prize in Physiology or Medicine 2016: Yoshinori Ohsumi, for discoveries of mechanisms for autophagy.${carry("The body knows how to rest from eating. Trust it, gently, and it shows you its own wisdom.")}` },

  { slug: "fasting-what-the-studies-show", tag: "Sacred Fasting · 4", title: "What the Studies Show: The Real Benefits of Fasting",
    summary: "What careful trials in people have found: fasting helps with weight about as well as eating less, alternate-day fasting had a small extra edge, and early eating windows helped blood sugar and blood pressure in some studies. And honestly, what has not been shown yet.",
    body: `${series(4)}

${care}

Science cannot weigh a prayer or measure the closeness of God. But it can show what a fast does for the body, and here the studies bring good news, with honesty about its limits.

## The benefits found in people
- **A healthier weight.** A great review published in *The BMJ* in 2025 brought together **99 careful trials** with more than six thousand adults. Every form of intermittent fasting helped people lose weight compared with eating freely, about as well as simply eating less each day. **Alternate-day fasting** gave a small extra advantage. The researchers called the differences small and asked for longer studies.
- **Better use of sugar, even without weight loss.** In a small, careful study in men at risk of diabetes, eating all meals early in the day, within a short window, improved how the body handled insulin and lowered blood pressure, even though they did not lose weight (*Cell Metabolism*, 2018).
- **Help with type 2 diabetes, under a doctor's care.** In a six-month trial in adults with type 2 diabetes, eating within an eight-hour window lowered long-term blood sugar, as daily calorie cutting also did (*JAMA Network Open*, 2023). Anyone on diabetes medicine must fast only with their doctor's guidance.
- **Choice and freedom.** Many people find a daily eating window easier to keep than counting every meal, and **the best fast is the one you can keep with peace.**

## What has not been shown yet
- **Not a magic way.** A year-long trial found that adding an eight-hour eating window to eating less did not bring extra weight loss beyond eating less alone (*New England Journal of Medicine*, 2022). The big 2025 review also found no average change in long-term blood sugar between the diets it compared.
- **A longer life and protection from heart disease or cancer** have not yet been proven in people. Much of that hope comes from animal research.
- **Eating it all back.** If the meals after a fast are very large, the benefits can disappear. See [Breaking the Fast Gently](/teachings/breaking-the-fast-gently).

## The heart of it
The studies agree with the old teaching: **it is not the fast alone that heals, but the whole way of living around it:** what we eat, how much, how we break the fast, how we move, rest and pray. Fasting is a door, not a miracle.${bridge([
      ["Fasting Styles Compared", "/teachings/fasting-styles-compared", "which fast suits which goal."],
      ["Food: Feeding the Body, Feeding the Soul", "/teachings/food-feeding-the-body-feeding-the-soul", "food, comfort and the way home."],
    ])}

## Sources
- Semnani-Azad et al., "Intermittent fasting strategies and their effects on body weight and other cardiometabolic risk factors", *BMJ* (2025): 99 randomised trials, 6,582 adults.
- Sutton et al., "Early Time-Restricted Feeding Improves Insulin Sensitivity, Blood Pressure, and Oxidative Stress Even without Weight Loss in Men with Prediabetes", *Cell Metabolism* (2018).
- Pavlou et al., "Effect of Time-Restricted Eating on Weight Loss in Adults With Type 2 Diabetes", *JAMA Network Open* (2023).
- Liu et al., "Calorie Restriction with or without Time-Restricted Eating in Weight Loss", *New England Journal of Medicine* (2022).
- de Cabo and Mattson, *New England Journal of Medicine* (2019).${carry("Fasting is a door, not a miracle. Walk through it with a whole life of care.")}` },

  { slug: "the-spiritual-gifts-of-fasting", tag: "Sacred Fasting · 5", title: "The Spiritual Gifts of Fasting",
    summary: "Why the traditions join fasting with prayer: clarity of mind, mastery over desire, remembrance of God, compassion for the hungry, humility, and the quiet that lets the soul be heard. How to turn a fast into a prayer, and the fast that is hidden.",
    body: `${series(5)}

Every tradition says the same thing in its own words: **fasting is for the soul.** The body's hunger becomes a bell that calls us back, again and again through the day, to why we are here.

## The gifts the traditions describe
- **Remembrance.** Each pang of hunger becomes a small prayer: *not by bread alone*. "Man shall not live by bread alone, but by every word that proceedeth out of the mouth of God" (Matthew 4:4).
- **Clarity.** The Sufis taught that a heart not weighed down by fullness becomes clear and light, ready for remembrance. Many who fast describe a stillness of mind and sharper inner sight.
- **Mastery over desire.** Saying "not now" to food, the most basic of desires, makes it easier to say "not now" to anger, greed and the ego. Fasting is training for the will.
- **Compassion.** For a few hours we feel, a little, what the hungry feel every day. Fasting traditions everywhere join it with giving. Isaiah asked: "Is it not to deal thy bread to the hungry?" (Isaiah 58:7).
- **Humility.** Hunger reminds us that we are not the source of our own life; every breath and every bite is given.
- **Purification.** Many traditions describe fasting as cleansing the heart, not only the body: a time for forgiveness, for setting things right, for a new beginning, as on Yom Kippur and during Paryushana.
- **Gratitude.** The first date, the first sip of water after a day's fast, tastes like a blessing. We learn again what we took for granted.

## The hidden fast
Jesus taught: "When ye fast, be not, as the hypocrites, of a sad countenance … that thou appear not unto men to fast, but unto thy Father which is in secret" (Matthew 6:16–18). In a sacred saying of Islam, God says that fasting is for Him, and He Himself gives its reward (Sahih al-Bukhari 1904). **The fast belongs to the soul and to God, not to the eyes of others.**

## Turning a fast into a prayer
- **Begin with an intention.** Speak it in your heart: for whom, or for what, you are fasting.
- **Give what the fast saves.** The cost of the meals you set aside can go to someone in need.
- **Fill the space.** Use the time usually spent eating for prayer, silence, a walk in nature or sacred reading.
- **Fast with the tongue too.** No gossip, no harsh words, no complaint. See [Guarding the Tongue](/teachings/guarding-the-tongue).
- **End with thanks.** Break the fast slowly, with a blessing over the first bite.

## A word on the ego
A fast kept for praise, or to feel better than others, feeds the very thing it was meant to quiet. The traditions warn against the fast of pride. **A gentle fast kept in love is worth more than a hard fast kept in pride.**${bridge([
      ["Charity: Sharing the Blessings We Were Lent", "/teachings/charity-sharing-our-blessings", "giving what the fast saves."],
      ["The Power of Silence", "/teachings/the-power-of-silence", "the fast of words."],
      ["The Middle Way: Living in Balance", "/teachings/the-middle-way-living-in-balance", "neither too much nor too little."],
    ])}

## Sources
- Isaiah 58:7; Matthew 4:4, 6:16–18, King James Bible. Sahih al-Bukhari 1904.
- Al-Ghazali, *Ihya 'Ulum al-Din*, Book 23.${carry("Let every pang of hunger become a small bell that calls you home.")}` },

  { slug: "fasting-styles-compared", tag: "Sacred Fasting · 6", title: "Fasting Styles Compared: Which Fast Is Right for You",
    summary: "The main ways people fast today, side by side: the overnight rest, the daily eating window (14:10 and 16:8), the 5:2 pattern, alternate-day fasting, the day fasts of the traditions, dry fasting and longer water fasts. What each is good for, and the care each needs.",
    body: `${series(6)}

${care}

There is no single best fast for everyone. **The right fast is the one that fits your body, your health, your faith and your life, and that you can keep with peace.** For weight, the studies favour whichever pattern a person can sustain, with a small extra edge for alternate-day fasting. For a spiritual fast, the tradition and your health decide.

## The styles side by side

| Style | What it means | Good for | The care it needs |
|---|---|---|---|
| **The overnight rest** (12 hours) | Finish the evening meal early and eat breakfast twelve hours later. | A gentle beginning for anyone healthy; ending late-night eating. | The easiest fast; a natural place to start. |
| **The daily window** (14:10 or 16:8) | Eat within ten or eight hours of the day; rest from food the other hours. | A steady daily rhythm; weight and blood sugar. Earlier windows (eating earlier in the day) have shown promising results. | Eat full, wholesome meals inside the window, not snacks only. |
| **The 5:2 pattern** | Eat normally five days a week, and eat very little on two days that are not next to each other. | People who prefer two set days to a daily rule. | Hunger and tiredness on the light days; plan rest. |
| **Alternate-day fasting** | A day of normal eating, then a day of fasting or very little food, in turn. | Showed a small extra advantage for weight in the 2025 review. | Harder to keep for many people; ask whether it fits your life. |
| **The day fast of the traditions** | From dawn to sunset (Ramadan, Baha'i fast) or sunset to sunset (Yom Kippur). | Prayer, remembrance and community. | Drink enough in the hours when drinking is allowed; the sick are excused. |
| **The dry fast** | No food **and no water** for the fasting hours. | Kept by several traditions from dawn to sunset. | The studies above allowed water, so their results do not apply here. Thirst and heat need great care. Never long dry fasts. |
| **The longer water fast** (several days) | Only water for more than a day. | A deep fast, for the healthy only. | Risks grow with each day: weakness, low salts, medicine problems, and a dangerous return to food. **Only with a doctor's care.** |
| **The partial fast** | Setting aside certain foods, or eating only simple foods, for a season. | Lent, Orthodox fasts, many Hindu fasts; anyone who cannot go without food. | Keep meals balanced and nourishing. |
| **The fast of the heart** | Fasting from anger, gossip, complaint or screens. | Everyone, at every age and in every health. | None: this fast only heals. |

## How to choose
- **New to fasting?** Begin with the overnight rest, then try a daily window a few days a week.
- **Fasting for your faith?** Keep your tradition's fast, and take its exemptions seriously: the traditions themselves excuse the sick, the pregnant, the traveller and the young.
- **Have a health condition or take medicine?** Speak with your doctor before any fast. See [Fasting with Care](/teachings/fasting-with-care).
- **Whatever you choose,** remember the third part of every fast: [breaking it gently](/teachings/breaking-the-fast-gently).

## Sources
- Semnani-Azad et al., *BMJ* (2025). Liu et al., *NEJM* (2022). Sutton et al., *Cell Metabolism* (2018). Pavlou et al., *JAMA Network Open* (2023).
- World Health Organization, Eastern Mediterranean Region, "Nutrition advice for Ramadan".${carry("The right fast is not the hardest one. It is the one you can keep with peace.")}` },

  { slug: "breaking-the-fast-gently", tag: "Sacred Fasting · 7", title: "Breaking the Fast Gently: The Forgotten Half of Fasting",
    summary: "How to end a fast the right way: the old way of dates and water, a gentle start, a normal plate eaten slowly. Why a feast after a fast undoes its gifts, and the real danger of eating too much too fast after a long fast.",
    body: `${series(7)}

${care}

Many people prepare carefully for a fast and then end it with a feast. But **the way we break a fast is as sacred as the fast itself.** After hours without food, the body is soft and open, like soil after rain. What we give it first, and how, matters.

## The old way: dates and water
The Prophet of Islam broke his fast, before the evening prayer, with a few fresh dates; if there were none, with dried dates; and if there were none, with a few sips of water (Sunan Abi Dawud 2356). Around the world, millions still break the fast this way. It is a gentle beginning: something sweet and simple, water, then prayer, and only then the meal.

## A gentle way to break any fast
1. **Pause and give thanks** before the first bite.
2. **Begin small:** water, a few dates or a piece of fruit, or a warm, light soup.
3. **Wait a little.** Pray, rest or sit quietly for a few minutes. Let the body wake up.
4. **Then a normal plate, not a feast:** something with protein, such as beans, lentils, eggs, yogurt, fish or chicken; whole grains such as rice or oats; and vegetables or fruit.
5. **Eat slowly and chew well.** Stop when you are comfortably satisfied. You can always eat a little more later if you are still hungry.
6. **Go easy on** heavy fried food, rich sweets and large amounts of sugary drinks at the first meal.

## Why not a feast after the fast?
- **The body is not ready.** A very large meal eaten quickly after a fast can bring a heavy, overfull stomach, bloating, heartburn and tiredness.
- **It undoes the gift.** If we eat back everything we did not eat, and more, the fast's benefits for the body can disappear.
- **The ego returns hungrier.** A fast is a lesson in mastery. Ending it in a rush of eating teaches the opposite lesson, and can turn into a cycle of hunger and overeating.
- **If fasting leaves you feeling out of control around food,** that is a sign to fast more gently or not at all, and to eat regular meals. There is no shame in this; it is wisdom.

## The real danger: a long fast and a sudden return to food
After a **long time with little or no food**, the body's salts are low and fragile. Returning to food too quickly can cause dangerous shifts in those salts, a condition doctors call **refeeding syndrome**. It can affect the heart and can be life-threatening.
> **After more than five days of eating little or nothing,** or for anyone who is underweight or has lost a lot of weight without trying, **do not restart with a big meal. Seek medical guidance first.** British medical guidelines name more than five days of little or no food as a reason to restart nutrition carefully.

Ordinary fasts, such as the overnight rest, a daily window or a dawn-to-sunset fast, do not carry this danger for healthy adults. They simply ask for a gentle, grateful return.${bridge([
      ["Eating with Gratitude", "/teachings/the-middle-way-eating-with-gratitude", "healing the way we eat."],
      ["Fasting with Care", "/teachings/fasting-with-care", "who should take extra care, and the signs to stop."],
    ])}

## Sources
- Sunan Abi Dawud 2356; Jami' at-Tirmidhi 696.
- NICE, *Nutrition Support for Adults* (CG32), recommendations on refeeding risk.
- World Health Organization, Eastern Mediterranean Region, "Nutrition advice for Ramadan".${carry("Break the fast as you would open a door to a sleeping child: slowly, softly, with love.")}` },

  { slug: "fasting-with-care", tag: "Sacred Fasting · 8", title: "Fasting with Care: Who Should Ask First, and When to Stop",
    summary: "Who should speak with a doctor before fasting, the signs that mean stop and break the fast, care with medicines and with dry fasting, and the mercy of the traditions, which excuse the sick and the vulnerable.",
    body: `${series(8)}

The traditions that teach fasting are full of mercy. The Qur'an excuses the sick and the traveller (2:184); Jewish law sets the fast aside when life or health is at risk; the churches excuse the young, the old and the ill. **A fast that harms the body is not a holy fast.** Caring for the body God gave us is part of the path.

## Please speak with your doctor first if you
- **Have diabetes,** especially if you use insulin or tablets that lower blood sugar. Fasting can change how these medicines act. If you feel the signs of low blood sugar, or your sugar is low, break the fast and follow your treatment plan.
- **Are pregnant or breastfeeding.**
- **Are a child or a teenager.** Young people need regular nourishment to grow.
- **Are underweight, frail or elderly,** or have recently lost weight without trying.
- **Have kidney disease, heart disease, low blood pressure** or another ongoing condition.
- **Take medicines that must be taken with food,** or at set times. Ask your doctor or pharmacist how fasting would change this.
- **Have ever struggled with eating,** such as cutting food too far or eating in a way that felt out of control. For you, the fast of the heart is the safest and truest fast. If you need someone to talk to, the **National Alliance for Eating Disorders** offers free support (allianceforeatingdisorders.com).

## Stop the fast if you feel
- Dizzy, faint or very weak.
- Confused, or your heart racing or pounding.
- Shaky, sweaty and unwell (possible low blood sugar).
- Very thirsty with little or dark urine, especially on a dry fast or a hot day.

**Seek urgent medical help** for fainting, confusion, chest pain or vomiting that does not stop.

## Extra care with
- **Dry fasting.** Without water, the body loses fluid quickly, especially in heat or with work or exercise. Keep dry fasts to the traditional dawn-to-sunset hours, and drink well when drinking is allowed.
- **Long fasts of several days.** Only with a doctor's care, and with a careful return to food. See [Breaking the Fast Gently](/teachings/breaking-the-fast-gently).
- **Hard physical work or sport** on a fasting day.

## A fast for everyone
If a food fast is not right for you, you have lost nothing. **The fast of the heart** (from anger, gossip, complaint, screens or one small comfort, given to someone in need) carries the same spiritual gifts, and anyone can keep it. See [Fasting Across the Traditions](/teachings/fasting-across-the-traditions).${bridge([
      ["The Body as a Sacred Vessel", "/teachings/the-body-as-a-sacred-vessel", "caring for the temple of the soul."],
      ["Principles and Care", "/teachings/principles-and-care", "how this site cares for every reader."],
    ])}

## Sources
- Qur'an 2:184, Pickthall.
- National Institute of Diabetes and Digestive and Kidney Diseases, "Fasting Safely with Diabetes".
- NICE, *Nutrition Support for Adults* (CG32).
- World Health Organization, Eastern Mediterranean Region, "Nutrition advice for Ramadan".${carry("A fast that harms the body is not a holy fast. Mercy is part of every true path.")}` },

  { slug: "story-the-buddha-and-the-middle-way", tag: "Sacred Fasting · 9", title: "Story: The Buddha and the Middle Way",
    summary: "The prince who fasted until he was close to death, the young woman who brought him a bowl of milk-rice, the companions who left him, and the night under the Bodhi tree. A teaching story on why the way to the light is neither indulgence nor harshness.",
    body: `${series(9)}

*A teaching story, as the Buddhist tradition tells it.*

Prince Siddhartha had everything a body could want: palaces, feasts, music and silk. Yet none of it could answer the question in his heart: *why do we suffer, and how can we be free?* So one night he left it all behind and went into the forest to seek the truth.

He joined the ascetics, the holy men who believed the spirit is freed by conquering the body. He outdid them all. He ate less and less, the tradition says until he lived on almost nothing. Five companions gathered around him in awe, sure that this man would be the first to break through.

But the body withered. His eyes sank deep, his skin clung to his bones, and one day he fell to the ground, close to death. And in that moment he understood: *this is not the way.* A mind starved and in pain cannot see clearly, any more than a mind drowned in pleasure can.

He remembered a day from his childhood, when he had sat quietly under a rose-apple tree and fallen, without effort, into a deep and joyful peace. *Perhaps that was the way,* he thought. *Not by force. Not by torment. By peace.*

Just then a young woman named **Sujata** came by with an offering: a bowl of rice cooked in milk. He accepted it and ate. His five companions turned away in disappointment. *He has given up,* they said, and left him.

Strengthened, he bathed in the river, sat beneath the great fig tree that would be called the **Bodhi tree**, and vowed not to rise until he understood. Through that night, the tradition says, he awakened.

When he went to find his five companions again, they had agreed not to greet him. But as he came near, something in his face made them rise. His first teaching to them was this: there are two extremes to avoid, a life given over to pleasure, and a life given over to tormenting the body. Both are without profit. Between them is **the Middle Way**, which leads to peace, to insight and to awakening.

Years later, it is told, a monk named Sona strained so hard in his practice that he was ready to give up. The Buddha asked him: *When the strings of your lute were too tight, did it sound well?* "No," said Sona. *And when they were too loose?* "No." *And when they were neither too tight nor too loose?* "Then it sounded beautifully." *So it is with effort,* said the Buddha.

## What the story teaches about fasting
- **Fasting is a tool, not a contest.** The Buddha did not awaken by fasting harder than anyone; he awakened when he found balance.
- **The body is a friend on the path,** to be cared for, not punished.
- **A simple bowl, received with gratitude,** can be more holy than a heroic fast.
- **To this day,** Buddhist monks and nuns keep a gentle fast: they eat before midday and rest from food until morning. The Middle Way, lived every day.${bridge([
      ["The Middle Way: Living in Balance", "/teachings/the-middle-way-living-in-balance", "the Buddha's teaching for daily life."],
      ["Sacred Fasting: The Empty Vessel", "/teachings/sacred-fasting-the-empty-vessel", "back to the beginning of this tab."],
    ])}

## Sources
- The Buddha's first sermon, *Dhammacakkappavattana Sutta* (Samyutta Nikaya 56.11); the lute simile, Anguttara Nikaya 6.55 (the Sona Sutta); the story of the austerities and Sujata's offering as told in the Buddhist tradition.${carry("Not too tight, not too loose: the string that sings is the one in tune.")}` },
];
