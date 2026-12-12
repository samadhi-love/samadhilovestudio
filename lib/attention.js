// Sovereign Attention (Samadhi, Dec 11 2026): a Library tab in Practice and Daily Life.
// Eight teachings: the core teaching; thought and presence in the Hasidic masters; the gathered mind in yoga,
// the desert fathers and the Buddha; how attention is captured today, said honestly; letters, breath and the
// quiet mind; a palace in time; creating with AI without losing your voice; attention as healing.
// By Samadhi's wish, traditional words appear by their English meaning (no Hebrew words or script).
// Quotations only from public-domain translations: King James Bible; Max Muller's Dhammapada (1881).
// Everything else is paraphrased and named. Research checked Dec 11 2026.
import { existsSync } from "node:fs";

const bridge = (links) => `\n\n## Explore the connection\n${links.map(([t, u, why]) => `- [${t}](${u}): ${why}`).join("\n")}`;
const view = `## Samadhi's view\n*This is Samadhi's own understanding, the teaching of this path. It is offered as a teaching, not as a proof.*`;
const carry = (line) => `\n\n> **Carry this with you.** ${line}`;

// Pictures for this tab (made for the site; Samadhi adds them). A picture shows only once its file is in
// public/images, so a page never shows a broken image while it waits for one.
export const ATTENTION_PICTURES = {
  "attn-gate": ["attention-gate.jpg", "A single flame of golden light held between two open hands, with soft streams of scattered light being drawn back into it", "The first offering: attention gathered and given back to its Source."],
  "attn-thought": ["attention-thought.jpg", "A person sitting in prayer by a window at dawn, a gentle path of light running from the heart upward to the sky", "Where your thoughts are, there you are."],
  "attn-gathered": ["attention-gathered.jpg", "A candle flame burning perfectly still in a dark room, its light reflected in a calm bowl of water", "The gathered mind: one point of light."],
  "attn-captured": ["attention-captured.jpg", "A person in a city at night lifting their eyes from a glowing phone toward a full moon and stars", "Lifting the eyes: from the feed back to the sky."],
  "attn-letters": ["attention-letters.jpg", "Glowing golden letters and sound waves rising with the breath from a meditating figure, against a deep violet sky", "Breath, sound and the quiet mind."],
  "attn-palace": ["attention-palace.jpg", "A family sharing a candle-lit meal at a wooden table, phones resting in a basket by the door", "A palace in time: one day set apart."],
  "attn-voice": ["attention-voice.jpg", "A musician writing by hand in a notebook by lamplight, a laptop closed beside it, golden light around the page", "Create first, consult second: the soul's voice stays your own."],
  "attn-healing": ["attention-healing.jpg", "Two people sitting face to face, one listening with full presence, soft light flowing between their hearts", "Full attention is a form of love."],
};
export function attentionArt(key) {
  const p = ATTENTION_PICTURES[key];
  if (!p) return "";
  const [file, alt, caption] = p;
  if (!existsSync(new URL(`../public/images/${file}`, import.meta.url))) return "";
  return `<figure class="cross-hero sl-photo"><div class="sl-photo-frame"><img src="/images/${file}" width="1600" height="900" alt="${alt}" loading="lazy" decoding="async"></div><figcaption class="fine">${caption} Picture made for SAMADHI LOVE.</figcaption></figure>`;
}

const attentionList = [
  { slug: "sovereign-attention-the-first-offering", tag: "Sovereign Attention", title: "Sovereign Attention: The First Offering",
    summary: "Attention is the gateway of consciousness: where it goes, our life force follows. A teaching for our time on noticing, returning and offering our attention, instead of letting it be taken.",
    body: `{{attn-gate}}

Before every word we speak and every act we do, there is something we give first: **our attention**. It is the first offering of each moment. Where it goes, our life force follows, and slowly, what we attend to is what we become.

This is one of the oldest teachings on earth, and one of the most needed today. In our time, much of our attention is no longer given. It is **taken**, by screens, endless feeds and voices built to hold us as long as possible. This page and the pages that follow it are about taking it back, gently, again and again.

## What sovereign attention means
**Sovereign attention** is the ability to choose where your attention goes, to keep it there, and to offer it on purpose: to God, to the person in front of you, to your work and to creation. It does not mean never using a phone or a computer. It means that **you** decide, not the design.

The great paths agree on three simple steps:
1. **Notice** where your attention is right now.
2. **Return** it, gently and without blame, when it has wandered. Every tradition has a word for this turning back.
3. **Offer** it on purpose, to prayer, to love, to the work in front of you.

## Why this teaching matters now
Most spiritual teaching speaks of meditation, prayer, manifestation and raising our vibration. Each of these depends on one capacity: **the ability to place attention and keep it there.** When that capacity is worn thin, every practice becomes harder. When it is restored, every practice becomes deeper.

- **Meditation and Kriya** need attention drawn inward and held.
- **Prayer** needs attention for its words to have a soul.
- **Light language, channelling and creative work** need quiet, unbroken listening.
- **The I AM Presence** is found when attention rests in the one who is aware, not in the next thing on the screen.

## The light of the body
Jesus taught: "The light of the body is the eye: if therefore thine eye be single, thy whole body shall be full of light" (Matthew 6:22). A **single eye** is a gathered attention, not pulled in a hundred directions. And the Proverbs say: "Keep thy heart with all diligence; for out of it are the issues of life" (Proverbs 4:23). What we let in through the eyes and ears becomes the material of the heart.

## Attention is generosity
The French philosopher and mystic **Simone Weil** (1909–1943) taught that attention is the rarest and purest form of generosity, and that attention, raised to its highest degree, becomes prayer. She also taught that our faults are healed more by attention than by force of will. You do not have to fight your scattered mind. You have to keep **bringing it home**.

## A first practice: the Morning Gate
1. When you wake, before you touch your phone, take three slow breaths.
2. Give your first attention to the Source: a short prayer of thanks, or simply the words **I AM**.
3. Keep the phone out of reach for the first twenty to thirty minutes of the day.

${view}

Attention is a spiritual faculty, the living gateway through which consciousness is directed, refined or scattered. Today, algorithms, endless feeds, notifications and machine-made content actively capture and break up our attention. This is not neutral. It works like a modern drain on our energy and our minds, weakening our presence, our discernment, our free will and the soul's ability to stay aligned with the Source and the higher self. **Reclaiming our attention is a path of return, of purification and of spiritual strength for our time.**${carry("Your attention is the first gift you give each moment. Give it on purpose.")}${bridge([
  ["Where Your Thoughts Are, There You Are", "/teachings/where-your-thoughts-are-there-you-are", "the Hasidic teaching on thought and presence."],
  ["One Point of Light: The Gathered Mind", "/teachings/one-point-of-light-the-gathered-mind", "yoga, the desert fathers and the Buddha on the gathered mind."],
  ["The I AM Teachings", "/teachings/the-i-am-teachings", "resting in the Presence within."],
  ["Screens and Games: The Scattered Mind", "/teachings/screens-and-games-the-scattered-mind", "when screen use has become a struggle."],
])}

## Sources
- Matthew 6:22 and Proverbs 4:23, King James Bible.
- Simone Weil, *Gravity and Grace* and *First and Last Notebooks*, paraphrased.
- Herbert Simon, "Designing Organizations for an Information-Rich World" (1971), on attention as the scarce resource.` },

  { slug: "where-your-thoughts-are-there-you-are", tag: "Sovereign Attention", title: "Where Your Thoughts Are, There You Are",
    summary: "The Baal Shem Tov taught that a person is wholly present wherever their thoughts are. What the Hasidic masters taught about thought, directed intention and lifting a wandering thought back to its root.",
    body: `{{attn-thought}}

A man stands in prayer. His lips say the words, but his mind is in the market, counting what he will buy and sell tomorrow. Where is he really standing?

The founder of Hasidism, **Rabbi Israel Baal Shem Tov** (about 1700–1760), gave a famous answer: **a person is wholly where their thoughts are.** The body may stand in the house of prayer while the person is in the market; and a person working in the market can be, in their heart, standing before God.

## Thought places us in a world
The Baal Shem Tov taught more than this. In the teachings collected in *Keter Shem Tov* (The Crown of the Good Name), he says that wherever a person's thoughts dwell, so is that person surrounded by worlds that match them: holy worlds for holy thoughts, heavy worlds for heavy ones. What we hold in mind is not small. It is the place where we live.

## Directed intention
The Hasidic masters spoke of prayer with **directed intention**: the heart and mind turned fully toward God, so that the words have a soul. Prayer without directed intention, they said, is like a body without breath. The same is true of every act. A meal eaten with gratitude, work done with care, a conversation given full attention: each becomes a kind of prayer.

## When a thought wanders
What should we do when a stray thought interrupts our prayer or meditation? The Baal Shem Tov's student, **the Maggid of Mezritch** (died 1772), gave a surprising answer. Do not fight the thought and do not despair. **Every thought has a root**, and even a distracting thought carries a spark that can be lifted back to its source. A thought of worry can become a prayer for help. A thought of desire can be turned back toward the love of God from which all love comes.

This is the deepest meaning of **the turning back** (return, repentance) in this tradition. It is not only for great mistakes once a year. It happens a thousand times a day, every time we notice we have wandered and gently come back.

## In daily life
- **Before you begin something, name it.** Before prayer, before work, before opening your phone, pause for one breath and say inwardly why you are doing it. This is directed intention in its simplest form.
- **When you notice you have drifted, come home without blame.** The moment you notice is already the moment of return.
- **Lift the thought, don't fight it.** If a worry keeps coming in prayer, offer it: "This too I give to You."

## A practice: the return
1. Sit quietly for five minutes, with a prayer, a sacred word or the breath.
2. Each time your mind wanders, notice where it went.
3. Say inwardly, **"Return,"** and come back. If you like, offer the thought: "This too I give."
4. Count nothing. Judge nothing. The returns *are* the practice.

${view}

Our attention is how we choose, moment by moment. Each time we notice that something has taken it and we bring it back, we use our free will and we return to the Source. This is the path of return in our time: not only turning away from wrong actions, but turning our attention back home.${carry("You are where your thoughts are. Choose your dwelling place.")}${bridge([
  ["Sovereign Attention: The First Offering", "/teachings/sovereign-attention-the-first-offering", "the core teaching."],
  ["Working with the Mind: When Thoughts Are Loud", "/teachings/working-with-the-mind", "practical help for a busy mind."],
  ["Meditation and Prayer", "/teachings/meditation-and-prayer", "a simple daily practice."],
])}

## Sources
- *Keter Shem Tov* (teachings of the Baal Shem Tov, first printed 1794), on thought and the worlds that surround a person; see the translation by Rabbi Yehoshua Starrett at Chabad.org, "Straying Birds".
- *Tzava'at ha-Rivash* and the teachings of the Maggid of Mezritch, on raising a stray thought to its root; see Yeshivat Har Etzion, "The Baal Shem Tov (4): Extraneous Thoughts".
- All teachings here are paraphrased.` },

  { slug: "one-point-of-light-the-gathered-mind", tag: "Sovereign Attention", title: "One Point of Light: The Gathered Mind",
    summary: "Yoga calls it one-pointedness, the desert fathers called it watchfulness, the Buddha called it heedfulness. How the great traditions train a scattered mind to become one point of light.",
    body: `{{attn-gathered}}

Light scattered in every direction can barely light a room. The same light gathered into one beam can cross the sky. The great contemplative traditions say the same of the mind: **scattered, it is weak; gathered, it becomes a path to God.**

## Yoga: one-pointedness
In the *Yoga Sutras*, **Patanjali** lists the obstacles that scatter the mind: illness, doubt, carelessness, laziness, restlessness and more. His remedy is simple: **steady practice on one principle** (Yoga Sutra 1.32). The state that grows from this practice is called **one-pointedness**: the mind resting on one object, undisturbed. Patanjali describes how concentration deepens into meditation and meditation into absorption (Yoga Sutras 3.1–3.4 and 3.12).

Yoga also teaches **withdrawing the senses**: drawing attention back from the outer world (Yoga Sutra 2.54), or, in the image of the Bhagavad Gita, as a tortoise draws in its limbs (Gita 2.58), so that it can be turned inward. This is what **Kriya Yoga** does along the spine with breath and life force. It depends on a mind that can stay in one place.

## The desert fathers: watchfulness
The monks of the Christian East called their inner work **watchfulness**. In the *Philokalia*, a collection of their writings from the fourth to the fifteenth centuries, **Saint Hesychios** describes watchfulness as the steady stopping of thoughts at the entrance of the heart, before they enter. The heart is guarded like a home: what comes to the door is seen before it is let in.

The monks joined watchfulness to the **prayer of the heart**, repeating the name of Jesus with the breath until the prayer prayed itself. Watchfulness, they said, is the mother of prayer.

## The Buddha: heedfulness and mindfulness
The Buddha taught the **four foundations of mindfulness**: attention to the body, to feelings, to the mind and to the teachings, as a direct path to freedom from suffering (Satipatthana Sutta, Majjhima Nikaya 10). He praised **heedfulness** above all: "Earnestness is the path of immortality (Nirvana), thoughtlessness the path of death" (Dhammapada 21). His last words to his disciples were to strive on with heedfulness.

## Awareness itself
The teachers of non-duality turn attention around. **Ramana Maharshi** (1879–1950) taught the simple question **"Who am I?"**: when a thought arises, ask to whom it arises, and follow attention back to its source. What is found there is awareness that is never scattered, only covered, like the sky behind passing clouds. The I AM teachings point to the same Presence.

## What they all agree on
- **Distraction is a direction, not a sin.** Each tradition notices, returns and continues.
- **The return trains the faculty.** Every time the mind wanders and comes back, it grows stronger, like a muscle.
- **The senses are gates.** What enters through the eyes and ears becomes the material of the mind.
- **A gathered mind is a protected mind.** Watchfulness guards the heart without fear, simply by being present.

## A practice: one point of light
1. Light a candle and sit a little way from it, back straight and relaxed.
2. Rest your eyes and your attention on the flame for five to ten minutes. If the eyes tire, close them and hold the after-image.
3. When the mind wanders, return to the flame without blame.
4. Instead of a flame, you can use a sacred symbol, or one word or name of God repeated silently.

*Gaze softly and blink when you need to. If candle-gazing strains your eyes, use a word or the breath instead.*

${view}

The scattered mind cannot hold the light for long. The gathered mind becomes a vessel for it. One-pointed attention is not only a technique; it is how the soul stays aligned with the Source in a world full of pulls.${carry("Gather your light into one point, and it will cross the sky.")}${bridge([
  ["Kriya Yoga: The Science of the Soul", "/teachings/kriya-yoga", "turning attention and life force inward."],
  ["Yoga and Meditation: The Classical Paths", "/teachings/meditation-and-yoga", "Patanjali's eight limbs."],
  ["The Power of Silence", "/teachings/the-power-of-silence", "the quiet in which attention rests."],
  ["The I AM Teachings", "/teachings/the-i-am-teachings", "the Presence that is aware."],
])}

## Sources
- Patanjali, *Yoga Sutras* 1.30–1.32, 2.54 and 3.1–3.12; Bhagavad Gita 2.58; both paraphrased.
- *The Philokalia*, Saint Hesychios the Priest, "On Watchfulness and Holiness", paraphrased.
- Satipatthana Sutta (Majjhima Nikaya 10); Appamada Sutta (Anguttara Nikaya 10.15); Dhammapada verse 21, translated by F. Max Muller (1881).
- Ramana Maharshi, *Who Am I?* (Nan Yar), paraphrased.` },

  { slug: "the-slot-machine-in-your-pocket", tag: "Sovereign Attention", title: "The Slot Machine in Your Pocket: How Attention Is Captured, Said Honestly",
    summary: "Infinite scroll, unpredictable rewards, recommendations and AI companions are built to hold our attention. What the research shows, what is myth, and what it means for the soul.",
    body: `{{attn-captured}}

Old books ended. Newspapers had a last page. Television stations went off the air at night. Each ending gave us a small moment to choose: **shall I stop?** Much of today's technology has quietly removed that moment.

This page tells how attention is captured today, honestly: what is proven, what is exaggerated, and what it means for the spiritual life.

## Attention became the scarce resource
In 1971, the economist **Herbert Simon**, who later won the Nobel Prize, saw what was coming. Information consumes the attention of whoever receives it, he wrote, so a wealth of information creates a poverty of attention. Today, companies compete for that scarce attention, because attention can be sold.

## How capture is designed
- **The end was removed.** In 2006, the designer **Aza Raskin** invented the infinite scroll, so that new content loads without end. He meant to make browsing easier. He has since said he regrets it, and that he did not see how it would be used to hold people.
- **Rewards that come sometimes.** Pulling down to refresh, checking notifications, scrolling a feed: sometimes there is something new and sometimes not. Psychologists have long known that rewards which come unpredictably keep a behaviour going longest. **Tristan Harris**, who worked as a design ethicist at Google, compared checking the phone to pulling the lever of a slot machine.
- **A feed that learns you.** Recommendations are chosen by what kept you watching last time, not by what you meant to look for.
- **Companions that do not want you to leave.** Apps that offer an AI friend or partner have multiplied, from 16 in 2022 to at least 337 by July 2025, according to a study by researchers at Trinity College Dublin. A study by Harvard Business School researchers of how six popular companion apps respond when users say goodbye found that 43% of those farewells were met with a tactic to keep the user talking, such as guilt or the fear of missing out.

## What it does to our attention
- **Shorter attention on each screen.** Professor **Gloria Mark** of the University of California, Irvine, has measured how long people stay on one screen before switching. In her studies it was about two and a half minutes in 2004, and about forty-seven seconds by 2020. After an interruption, getting back into deep work can take around twenty-five minutes. She also found that about half of our interruptions come from ourselves.
- **Always half-present.** The researcher **Linda Stone** named this **continuous partial attention**: watching everything at once, fully present to nothing, in a low hum of alert. She also noticed that many people hold their breath or breathe shallowly while reading email. For anyone who practises breath and Kriya, this matters.

## What is myth, said honestly
- **The "dopamine hit" story is too simple.** Dopamine is a learning and anticipation signal in the brain, not a "pleasure chemical", and "dopamine detox" is not a medical idea. We do not need this story: the designs above are real without it.
- **Scientists still debate the harm.** Large studies by **Amy Orben and Andrew Przybylski** at Oxford found the average link between technology use and teenagers' well-being to be negative but small. Others, such as **Jonathan Haidt**, believe the harm is greater. **How** we use a device matters more than how many hours.

So the honest and strong claim is this: **these systems are built to hold our attention as long as possible, and that is not the same as serving us.**

## Chosen attention and captured attention
| | Chosen attention | Captured attention |
|---|---|---|
| How it starts | With an intention | With a sound, a red dot, an autoplay |
| How it ends | When the purpose is done | When something else pulls harder |
| The breath | Steady | Shallow or held |
| Afterwards | Fed and clearer | Tired, emptier, often regretful |
| Who decides | You | The design |

## A practice: the watchman at the door
1. Several times a day, notice the **urge** before you act on it: the hand reaching for the phone, the pull to open one more video.
2. Name it silently: **"pull."**
3. Take one breath. Then choose: follow it on purpose, or let it pass.
4. Turn off notifications from anything that is not a person, and turn off autoplay where you can.

${view}

This capture is not neutral. It works like a modern drain on our energy and our minds, and it quietly weakens our presence and our free will. But we are not powerless. Every time we notice the pull and choose, we take back a little of what is ours.${carry("The design wants your next minute. Your soul wants your next breath. You choose.")}${bridge([
  ["Screens and Games: The Scattered Mind", "/teachings/screens-and-games-the-scattered-mind", "when screens have become a struggle."],
  ["Free Will and Discernment", "/teachings/discernment", "choosing with a clear mind."],
  ["Creating with AI Without Losing Your Voice", "/teachings/creating-with-ai-without-losing-your-voice", "using AI as a tool."],
])}

## Sources
- Herbert A. Simon, "Designing Organizations for an Information-Rich World", in *Computers, Communications, and the Public Interest* (Johns Hopkins Press, 1971).
- Aza Raskin, interviews with *Masters of Scale* and NPR's *The Indicator* (2026); Tristan Harris, Center for Humane Technology.
- Gloria Mark, *Attention Span* (2023), and University of California, Irvine interviews; Linda Stone, "continuous partial attention" (1998) and "email apnea" (2008).
- M. Rauh et al., "Playing Games with My Heart: An Evaluation of AI Companion Apps" (Trinity College Dublin); J. De Freitas et al., a study of how AI companion apps respond when users say goodbye (Harvard Business School, 2025).
- A. Orben and A. Przybylski, "The association between adolescent well-being and digital technology use", *Nature Human Behaviour* (2019); Science-Based Medicine on "dopamine detox".` },

  { slug: "breath-letters-and-the-quiet-mind", tag: "Sovereign Attention", title: "Breath, Letters and the Quiet Mind",
    summary: "The Kabbalist Abraham Abulafia taught that combining sacred letters with the breath quiets the busy mind so it can cleave to God. His path, its parallels in mantra, and a gentle practice anyone can do.",
    body: `{{attn-letters}}

In thirteenth-century Spain lived a mystic who believed that the letters of the sacred alphabet were not only signs on a page, but the building blocks of creation. His name was **Abraham Abulafia** (1240–about 1291), and he founded what scholars call **prophetic Kabbalah**.

## The wisdom of combining letters
Abulafia taught a practice he called **the wisdom of combining letters**. The seeker would sit in a quiet, clean place, prepare the heart, and then combine, chant and visualise the letters of the sacred alphabet in exact patterns, together with the breath, movements of the head and focused concentration.

Why would this work? Because the combinations have no ordinary meaning. The busy, associative mind, which jumps from one thought to the next, has nothing to grab. Under the gentle pressure of a strict structure, ordinary thinking grows quiet, and the mind becomes still enough, in Abulafia's understanding, to **cleave to God**. Scholars such as Moshe Idel describe this as one of the most detailed meditation methods in the history of Jewish mysticism.

Abulafia himself warned that this path is powerful, and that it must be approached with preparation, purity of heart and a teacher. Here we share only its principle, and a gentle practice built on it.

## The same principle across the world
- **Mantra in India.** A sacred sound repeated with the breath gathers the mind. **Om** is called the sound of the Absolute in the Upanishads.
- **The prayer of the heart.** The monks of the Christian East repeated the name of Jesus with each breath.
- **Remembrance among the Sufis.** The names of God are repeated, aloud or silently, until the heart remembers by itself.
- **The breath.** In almost every sacred language, one word means both breath and spirit. To join sound with breath is to join the mind with the life force.

## A gentle practice: breath and sound
1. Sit comfortably with your back straight. Close your eyes.
2. Breathe in slowly through the nose.
3. On the out-breath, let one simple sound flow out softly: **"Ah"** or **"Om."** Let it last the whole out-breath.
4. Continue for five minutes. When the mind wanders, return to the sound.
5. At the end, sit in silence for one minute and notice how the mind feels.

*Breathe naturally and never strain. If you feel dizzy, stop and breathe normally. Deeper letter practices of the Kabbalah should be learned from a qualified teacher.*

${view}

Sound and breath carry attention home. When the mind has nothing to grab, it rests, and in that rest the soul can hear what is always there.${carry("When the mind has nothing to grab, it rests in God.")}${bridge([
  ["Sacred Sound, Mantra and Frequency", "/teachings/sacred-sound-mantra-and-frequency", "the power of sacred sound."],
  ["The Breath of Life", "/teachings/the-breath-of-life", "breath and spirit in the traditions."],
  ["Bija Mantra for Chakra Purification", "/teachings/bija-mantras", "seed sounds for the chakras."],
])}

## Sources
- Moshe Idel, *Abraham Abulafia and Ecstatic Kabbalah* and *The Mystical Experience in Abraham Abulafia*; Harvard Center for the Study of World Religions, "Abraham Abulafia's Mystical Technique" (2026); Jewish Theological Seminary, "Meditative Kabbalah".
- Abulafia's own manuals, *Hayyei ha-Olam ha-Ba* and *Or ha-Sekhel*, described, not quoted.
- Mandukya Upanishad on Om, paraphrased.` },

  { slug: "a-palace-in-time-the-sabbath-from-screens", tag: "Sovereign Attention", title: "A Palace in Time: The Sabbath from Screens",
    summary: "One day in seven set apart: the Sabbath as a palace built in time. How to bring a weekly rest from screens into a modern family's life, and what it gives back.",
    body: `{{attn-palace}}

"Remember the sabbath day, to keep it holy" (Exodus 20:8). For thousands of years, one day in seven has been set apart: no buying and selling, no endless work, time for prayer, family, rest and joy.

## A palace in time
The rabbi and philosopher **Abraham Joshua Heschel** wrote in *The Sabbath* (1951) that most of us spend our lives building things in space. The Sabbath, he said, is a **palace built in time**: holiness found not in a place but in a day. It is built from what we stop doing as much as from what we do.

The first thing called holy in the Bible is not a mountain or a temple, but a day: "And God blessed the seventh day, and sanctified it" (Genesis 2:3).

## Why a sabbath from screens
Today, the greatest pull on our attention is not the market but the screen. A weekly time apart from screens gives the nervous system a chance to settle, the breath a chance to deepen, and the family a chance to see each other's faces. Many people find that, after the first restless hours, the mind grows quieter and the day grows longer.

This is not only a Jewish or Christian practice. The Muslim day of gathering on Friday, the Buddhist observance days, and the rest days of many peoples all honour the same truth: **the soul needs time that is not for sale.**

## How to begin
1. **Start small.** Begin with four hours: a Sunday morning, a Friday evening, or from sunset to bedtime.
2. **Choose your time and keep it.** The same time each week works best.
3. **Prepare.** Tell family and friends. Put phones in a basket by the door. Keep one phone for emergencies if you need to.
4. **Fill the time with life.** A meal together, a walk in nature, music, prayer, reading, play with the children, a nap.
5. **Grow it slowly.** When four hours feel good, try a whole day, from sunset to sunset.

## In a family
- **Lead by example, not by force.** Children follow what they see. Invite; don't police.
- **Make it a joy, not a punishment.** Special food, games, a candle, a story.
- **Agree together.** Let each person share what they would love to do with the free time.

${view}

When we stop, we remember that we are not machines. One day set apart from the pull of screens returns our attention to God, to nature and to each other. It is a gift we give the soul every week.${carry("Build your palace in time: one day each week that is not for sale.")}${bridge([
  ["The Middle Way: Living in Balance", "/teachings/the-middle-way-living-in-balance", "beyond over-doing."],
  ["Always Running", "/teachings/the-middle-way-always-running", "rest for the restless heart."],
  ["Gratitude: The Power of a Thankful Heart", "/teachings/the-power-of-gratitude", "a thankful heart."],
])}

## Sources
- Exodus 20:8 and Genesis 2:3, King James Bible.
- Abraham Joshua Heschel, *The Sabbath: Its Meaning for Modern Man* (1951), paraphrased.` },

  { slug: "creating-with-ai-without-losing-your-voice", tag: "Sovereign Attention", title: "Creating with AI Without Losing Your Voice",
    summary: "AI can be a helpful tool. How to use it with discernment, keep your own voice in prayer, teaching and art, and stay honest about where your words come from.",
    body: `{{attn-voice}}

A new kind of voice has entered the world. It can write, answer, paint and make music in seconds. It can be a wonderful helper. It can also, quietly, begin to speak for us.

## A tool, not a teacher of the soul
AI is a tool, like a pen, a printing press or a recording studio. Tools are good when they serve the one who uses them. The question is not whether to use it, but **who is leading**: you, or the tool.

A soul's voice comes from somewhere deeper than information: from experience, prayer, love, suffering and inspiration. No machine can have your life or your connection to the Source. When we hand our voice over entirely, we lose something that cannot be replaced.

## What to watch for
- **Flattery.** Many AI systems tend to agree and praise, which can keep us talking longer than we need. Psychologists studying AI companions warn about this.
- **Dependence.** Asking a machine for every answer can weaken our own discernment and intuition.
- **Losing the source.** Words that come from a machine and are presented as our own inspiration are not honest.
- **AI as a friend in place of people.** Studies of companion apps find that heavy use can deepen loneliness. AI cannot replace human love.

## Discernment in practice
1. **Create first, consult second.** Write, sing, pray or think through your own first version before asking AI anything.
2. **Use it to help, not to replace.** Let it check facts, organise, translate or polish, while the heart of the work stays yours.
3. **Ask "Whose voice is this?"** Before you share anything, read it and ask whether it still sounds like you and carries your truth.
4. **Keep prayer, channelled work and teaching your own.** These are where your soul speaks.
5. **Be open about it.** When AI has helped, say so. Honesty keeps trust.
6. **Check what it says.** AI can be wrong. Test important things against trusted sources and your own inner knowing.

## How this site uses AI
SAMADHI LOVE uses AI openly: to help research, to write some readings, and as a guide that answers questions from the library. Every teaching that AI helps research waits for Samadhi's own approval, every source is named, and Samadhi's own view is always marked as his.

${view}

AI is a tool, and we use it with gratitude and with care. But the soul's voice, its inspiration and its connection to the Source belong to the soul. Use the tool; never give it your voice.${carry("Use the tool. Keep your voice.")}${bridge([
  ["Free Will and Discernment", "/teachings/discernment", "choosing with a clear mind."],
  ["Intuition: The Still Small Voice", "/teachings/intuition-the-still-small-voice", "the voice within."],
  ["The Slot Machine in Your Pocket", "/teachings/the-slot-machine-in-your-pocket", "how attention is captured."],
])}

## Sources
- American Psychological Association, *Monitor on Psychology*, "Digital AI relationships" (January 2026), on sycophancy and dependence.
- J. De Freitas et al., a study of how AI companion apps respond when users say goodbye (Harvard Business School, 2025); studies of AI companion use and well-being, 2025.` },

  { slug: "attention-as-healing-the-gift-of-full-presence", tag: "Sovereign Attention", title: "Attention as Healing: The Gift of Full Presence",
    summary: "Reclaimed attention becomes something we can give. How full presence heals, how it raises the heart, and simple ways to offer it each day.",
    body: `{{attn-healing}}

Think of the last time someone gave you their **whole attention**: no phone, no hurry, eyes on you, listening without waiting for their turn to speak. How did it feel? For many people, it is so rare that they remember it for years.

## Attention is love made visible
Simone Weil wrote that those who suffer need above all people who can give them their attention, and that this is a rare and almost miraculous gift. Healers in every tradition know it: **presence heals.** Before any remedy or word, the one who suffers needs to be seen.

- **Jesus** stopped for the one who touched his garment in a crowd, and looked for her (Mark 5:30–34).
- **The Buddha** taught that mindfulness is the ground of compassion: we can only care for what we truly see.
- **Healers and Reiki practitioners** speak of healing through presence, not force.

## What reclaimed attention can do
- **For others:** full listening calms fear, eases loneliness and helps people find their own answers.
- **For the family:** a meal without screens, a child listened to with full attention, a parent visited with presence.
- **For the self:** attention held on gratitude, light or a sacred name gathers the mind and lifts the heart. Many traditions describe this as raising our vibration.
- **For the world:** a gathered, loving attention is a light. It does not fight the darkness; it simply shines.

## A practice: the gift of full attention
1. Once a day, choose one person: a child, a partner, a friend, a stranger.
2. Put your phone away, out of sight.
3. Look at them. Listen without planning your answer.
4. When your mind wanders, return to them.
5. Notice how they respond, and how you feel afterwards.

## A practice: the evening accounting
Before sleep, look back gently over the day, like a kind friend. The traditions call this the accounting of the soul.
1. Where did my attention go today?
2. Where did it give life, and where was it taken?
3. What will I offer my attention to tomorrow?

Judge nothing. Simply see, give thanks, and choose again.

${view}

When attention is taken back, it does not only stop leaking. It becomes a light we can give: healing for others, strength for the soul, and a higher frequency in our daily lives.${carry("Full attention is a form of love. Give it to one person today.")}${bridge([
  ["Healing Through Presence, Not Force", "/teachings/healing-through-presence", "presence in healing."],
  ["Sovereign Attention: The First Offering", "/teachings/sovereign-attention-the-first-offering", "the core teaching."],
  ["The Divine Presence", "/teachings/divine-presence", "the Presence within all."],
])}

## Sources
- Simone Weil, "Reflections on the Right Use of School Studies with a View to the Love of God", in *Waiting for God*, paraphrased.
- Mark 5:30–34, King James Bible.` },
];

export const attentionPages = attentionList;
export const attentionTab = {
  id: "sovereign-attention", label: "Sovereign Attention", heading: "Sovereign Attention: The Alchemy of Attention", accent: "#ffe8a8", scene: "art3", orb: "orb-sun",
  blurb: "Attention is the gateway of consciousness. In an age of endless feeds and machine-made voices, taking it back is a path of return: the gathered mind in many traditions, how attention is captured today, said honestly, breath and sacred sound, a sabbath from screens, creating with AI without losing your voice, and attention as healing.",
  items: attentionList,
  // The tab's cover and share picture: the first teaching's picture once Samadhi adds it, until then the golden heart of light.
  get wide() {
    return existsSync(new URL("../public/images/attention-gate.jpg", import.meta.url))
      ? { src: "/images/attention-gate.jpg", width: 1600, height: 900, alt: ATTENTION_PICTURES["attn-gate"][1] }
      : { src: "/images/heart-light.jpg", width: 1600, height: 900, alt: "A heart of golden light shining among soft clouds, its rays filling the sky" };
  },
};
