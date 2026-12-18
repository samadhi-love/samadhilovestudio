/**
 * 🎲 Surprise me (Just Begin, 18 Dec 2026): one tap fills "Your Vision" with a ready-to-make song idea,
 * so a beginner never stares at an empty box. Ideas are clean, general (not spiritual-branded) and
 * name a style and a subject, like a good description should. Kids Corner gets kid-friendly ideas.
 */
export const surpriseIdeas: readonly string[] = [
  "An upbeat summer pop song about a road trip with best friends, windows down",
  "A soulful R&B slow jam about falling in love on a rainy night in the city",
  "A confident hip-hop track about chasing your dreams when nobody believes in you",
  "A dreamy lo-fi song about late-night thoughts and city lights",
  "A powerful rock anthem about getting back up after losing everything",
  "A warm acoustic folk song about growing up in a small town",
  "A feel-good Afrobeats dance song about celebrating with family",
  "A heartfelt piano ballad about missing someone far away",
  "A funky disco song about dancing until the sun comes up",
  "A chill reggae song about a lazy Sunday by the ocean",
  "A dramatic cinematic song about a hero's long journey home",
  "An energetic Latin pop song about a summer festival night",
  "A country song about an old pickup truck and first love",
  "A smooth jazz song about a quiet café on a Sunday morning",
  "A hopeful gospel-style song about a brand new beginning",
  "A dark synthwave song about driving through a neon city at midnight",
  "A bouncy K-pop song about a secret crush at school",
  "An emotional Arabic pop song about the moon over the desert",
  "A calm ambient song about floating among the stars",
  "A happy birthday party song for a best friend, full of energy",
];

export const kidsSurpriseIdeas: readonly string[] = [
  "A happy song about brushing my teeth with my puppy",
  "A silly dance song about a dinosaur who loves pancakes",
  "A gentle lullaby about the moon saying goodnight to the stars",
  "A bouncy song about jumping in rain puddles",
  "A fun song about animals on the farm waking up",
  "A cheerful song about sharing toys with friends",
  "A counting song about ten little ducks at the pond",
  "A brave song about my first day at a new school",
];

/** A different idea from the one already in the box (so a second tap always changes it). */
export function pickSurprise(current: string, kids = false, random: () => number = Math.random): string {
  const list = kids ? kidsSurpriseIdeas : surpriseIdeas;
  const choices = list.filter(idea => idea !== current.trim());
  return choices[Math.floor(random() * choices.length) % choices.length] ?? list[0];
}

/** Lyric idea chips inside the Words box (18 Dec 2026): one tap writes a full song with the Studio Songwriter. */
export const lyricIdeaChips: readonly { label: string; idea: string }[] = [
  { label: "💛 Love song", idea: "A warm, soulful love song about finding home in someone, male and female duet" },
  { label: "🎉 Party anthem", idea: "An energetic party anthem about dancing all night with friends" },
  { label: "🌅 Hope", idea: "An uplifting song about rising again after hard times" },
  { label: "🪘 Lebanese Dabke", idea: "A joyful Lebanese dabke for a village wedding, sung in Lebanese Arabic" },
  { label: "🌙 Arabic–Turkish fusion", idea: "An Arabian and Turkish melodic house fusion song about two hearts meeting between east and west" },
  { label: "🎤 Clean rap story", idea: "A clean hip-hop story about chasing a dream from the bottom to the stage, with a melodic R&B hook" },
  { label: "🙏 Devotional dance", idea: "A joyful devotional dance song where every breath and movement becomes gratitude" },
  { label: "🌊 Calm & healing", idea: "A gentle healing song about breathing, letting go and coming home to yourself" },
];
