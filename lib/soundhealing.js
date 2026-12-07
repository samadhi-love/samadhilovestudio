// Sound Healing: Frequencies and Tools (Samadhi, Dec 3 2026). Peaceful, practical, non-dogmatic: the
// frequencies are given with their traditional associations and an honest note on where the numbers come
// from (Puleo and Horowitz, 1970s-1990s; ISO 16 sets A at 440 Hz). Research checked Dec 3 2026: Goldsby
// et al. (2017); the 2020 singing-bowl systematic review; Puhan et al. (2006); Weitzberg and Lundberg (2002).

// Samadhi's pictures (made with Grok, Dec 3 2026).
const PHOTOS = {
  gong: ["sound-gong.jpg", "A large bronze gong hanging in a wooden pavilion open to misty mountains at sunrise", "The gong at dawn: waves of sound filling the space."],
  bowls: ["sound-bowls.jpg", "Two engraved metal Tibetan singing bowls with a wooden mallet on a linen cloth, prayer flags in the misty background", "Metal singing bowls, rich in overtones."],
  crystal: ["sound-crystal.jpg", "Five frosted crystal singing bowls in blue, violet, green, pink and clear, with two mallets, on a sunlit wooden floor", "Crystal bowls, each tuned to a pure tone."],
  forks: ["sound-forks.jpg", "Five tuning forks of different sizes resting on a smooth stone in warm light", "Tuning forks, each sounding one exact frequency."],
};
export function soundArt(key) {
  const p = PHOTOS[key.replace(/^sound-photo-/, "")];
  if (!p) return "";
  return `<figure class="cross-hero sl-photo"><div class="sl-photo-frame"><img src="/images/${p[0]}" width="1600" height="900" alt="${p[1]}" loading="lazy" decoding="async"></div><figcaption class="fine">${p[2]} Picture shared by Samadhi.</figcaption></figure>`;
}

export const soundHealingPage = { slug: "sound-healing-frequencies-and-tools", tag: "Practice", title: "Sound Healing: Frequencies and Tools",
  summary: "How sound and vibration can support meditation, emotional balance and higher awareness: the popular healing frequencies and their traditional meanings (with an honest word on where they come from), singing bowls, tuning forks, gongs, drums and the voice, how people use them, and simple guidance for beginning.",
  body: `From the drum of the shaman to the chanting of monks, the Om of the yogis and the bells of temples and churches, people in every culture have used sound to quiet the mind, clear a space and open the heart. Sound is vibration, and we are vibrating beings: when we listen deeply, the body softens, the breath slows and attention gathers into the present.

Today, interest in sound healing has grown in two directions: **specific frequencies**, often heard in meditation music, and **traditional instruments** such as singing bowls, gongs and tuning forks. Both can be beautiful doorways into stillness. This page presents them as they are traditionally understood and experienced, not as medical treatment.

{{sound-photo-gong}}

## Common sound healing frequencies
| Frequency | Traditional association |
| --- | --- |
| 174 Hz | Foundation, grounding; said to ease pain and tension |
| 285 Hz | Healing and regeneration |
| 396 Hz | Liberation from fear and guilt |
| 417 Hz | Facilitating change; clearing the past |
| 432 Hz | Natural or "Earth" tuning, an alternative to the standard 440 Hz |
| 528 Hz | Transformation; often called the "love" or "miracle" frequency |
| 639 Hz | Connection and relationships |
| 741 Hz | Awakening intuition and expression |
| 852 Hz | Returning to spiritual order |
| 963 Hz | Divine consciousness and unity |

**432 Hz and 528 Hz** are today the most popular in spiritual music and meditation.

**An honest word.** Since 1975 the international standard tuning has set the note A at 440 Hz (ISO 16); some musicians prefer A at 432 Hz and find it warmer. The other numbers, often called the "Solfeggio frequencies", are modern: they were popularised from the 1970s onward by Joseph Puleo and the writer Leonard Horowitz, who linked them to an old hymn; they are not found in ancient sources, and claims that they repair DNA or cure illness are not scientifically proven. Many people still find them peaceful and helpful in meditation, and that experience is real. See [Sacred Sound, Mantra and Frequency](/teachings/sacred-sound-mantra-and-frequency).

## Sound healing tools

{{sound-photo-bowls}}

{{sound-photo-crystal}}

- **Singing bowls.** *Metal (Tibetan or Himalayan) bowls* are struck or circled with a wooden mallet, producing a deep tone rich in overtones that shimmer and slowly fade. *Crystal bowls*, made of quartz glass, give a pure, sustained tone and are often tuned to a specific note or frequency.
- **Tuning forks.** Precisely tuned metal forks, struck and held near the ears or placed (the weighted kind) gently on the body. Because they sound one exact frequency, they are often used for 432 Hz, 528 Hz and the other tones above.
- **Gongs.** Large bronze discs whose sound builds into waves of overtones that seem to fill the whole room and body. Gongs are central to many "sound baths".
- **Drums.** The oldest healing instrument: the steady heartbeat of the frame drum in shamanic journeying, the drum circles of many peoples. Rhythm grounds the body and steadies the mind.
- **The voice.** The most personal instrument of all: toning (sustaining a vowel), chanting, mantra, humming and sacred song. The voice is free, always with you, and vibrates inside your own body. See [OM: The First Sound](/teachings/om-the-first-sound) and the [Bija mantras](/teachings/bija-mantras).
- **Bells, chimes and the didgeridoo.** Bells and chimes mark sacred time and clear the air; the didgeridoo of Aboriginal Australia, played with circular breathing, produces a deep continuous drone.

{{sound-photo-forks}}

In general, **crystal bowls and tuning forks** are precisely tuned to particular frequencies, while **metal bowls and gongs** create rich, complex overtones that many people experience as enveloping and deeply relaxing.

## What research has found so far
Research is still young, but some findings are encouraging:
- In a study of 62 adults, a one-hour sound meditation with singing bowls, gongs and bells was followed by significantly less **tension, anger, fatigue and low mood**, and a greater sense of spiritual well-being (Goldsby and colleagues, 2017). It was an observational study, without a comparison group.
- A 2020 systematic review found only a handful of studies on singing bowls, with promising but early results.
- In a small randomised trial, people with moderate sleep apnoea who learned to play the **didgeridoo** daily for four months had less daytime sleepiness, and their partners reported less disturbed sleep (Puhan and colleagues, *BMJ* 2006), likely because playing trains the muscles of the upper airway.
- **Humming** raises nitric oxide in the nose fifteen-fold (see [What Proper Breathing Does](/teachings/what-proper-breathing-does)).

## How people use these tools
- **Personal meditation.** A single bowl or a recorded tone can be a focus for the mind: listen to the sound until it fades into silence, and rest in the silence.
- **Clearing a space.** Ringing a bowl or bell, or clapping and chanting, in each corner of a room is a traditional way to freshen the atmosphere of a home.
- **Group sound baths.** People lie down comfortably while a facilitator plays bowls, gongs and chimes. There is nothing to do but listen and let go.
- **Supporting emotional release.** Sound can help feelings move: tears, sighs or deep breaths often come during a sound session. Let them come and go gently.
- **Deepening presence.** Toning or chanting before prayer or [meditation](/teachings/breath-meditation-and-consciousness) gathers the scattered mind into the body and the moment.

## Practical guidance
- **Start with what you have.** Your own voice, a single bowl, or a good recording is enough. Expensive equipment is not required.
- **Intention matters more than the tool.** Begin with a simple intention: *"May this sound bring peace and light."*
- **Listen to the body.** Notice where you feel the sound: chest, belly, head. Stay with what feels calming and expansive, and stop what feels harsh.
- **There is no single "correct" frequency.** Different tones suit different people and moments. Trust your experience.
- **Keep the volume gentle,** especially with gongs and headphones, to protect your hearing.
- **Sound supports, it does not replace, care.** If you live with a medical or mental-health condition, sound can be a beautiful companion to treatment, never a substitute for it.

## Samadhi's view
*This is Samadhi's own understanding.*

Everything in creation is vibration, and music is the language of the soul. When we listen with an open heart, sound carries us beyond thought into the stillness where we meet ourselves and God. My own music comes from that place. Use any instrument, any tone, even just your voice: let it be pure, let it be loving, and let it lead you home to the silence.

## Explore the connection
- [Sacred Sound, Mantra and Frequency](/teachings/sacred-sound-mantra-and-frequency).
- [Sound for Stillness](/teachings/sound-for-stillness): a soft sound to sit with, on this site.
- [Bija Mantra for Chakra Purification](/teachings/bija-mantras).

## Sources

- ISO 16:1975, ["Acoustics: Standard tuning frequency"](https://www.iso.org/standard/3601.html); ["A440 (pitch standard)"](https://en.wikipedia.org/wiki/A440_%28pitch_standard%29), Wikipedia.
- On the modern origin of the Solfeggio numbers: Leonard G. Horowitz, *Healing Codes for the Biological Apocalypse* (1999), describing Joseph Puleo's work from the 1970s.
- Goldsby T. L. et al., ["Effects of Singing Bowl Sound Meditation on Mood, Tension, and Well-being: An Observational Study"](https://pubmed.ncbi.nlm.nih.gov/27694559/), *Journal of Evidence-Based Complementary & Alternative Medicine* 22 (2017): 401–406.
- ["The human health effects of singing bowls: A systematic review"](https://pubmed.ncbi.nlm.nih.gov/32507429/), *Complementary Therapies in Medicine* 51 (2020): 102412.
- Puhan M. A. et al., ["Didgeridoo playing as alternative treatment for obstructive sleep apnoea syndrome: randomised controlled trial"](https://pubmed.ncbi.nlm.nih.gov/16377643/), *BMJ* 332 (2006): 266–270.
- Weitzberg E. and Lundberg J. O., ["Humming greatly increases nasal nitric oxide"](https://pubmed.ncbi.nlm.nih.gov/12119224/) (2002).` };
