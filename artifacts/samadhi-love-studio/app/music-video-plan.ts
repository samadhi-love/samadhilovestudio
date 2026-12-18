import type { CaptionTemplateId } from "./lyric-caption-templates";
import type { VideoTheme } from "./lyric-video-data";
import type { PartScene } from "./part-scenes";
import type { VisualJob } from "./visual-generation-data";
import { visualRunning } from "./visual-generation-data";

/**
 * Music videos and realistic looks (Samadhi, Dec 2026).
 * A "look" describes how the pictures should look; the song parts and their words decide what they show.
 */
export type RealisticLook = { id: string; name: string; category: string; vibe: string; style: string; caption: CaptionTemplateId; theme: VideoTheme };

const real = (id: string, name: string, vibe: string, style: string, caption: CaptionTemplateId, theme: VideoTheme): RealisticLook =>
  ({ id, name, category: "Realistic", vibe, style, caption, theme });

export const realisticLooks: RealisticLook[] = [
  real("beach-sunset", "Beach Sunset", "Golden sea light · soft waves", "a quiet beach at sunset, golden light on gentle waves, warm sand, soft sea breeze", "silver-cinema", "sunset"),
  real("city-night", "City Night", "Wet streets · neon reflections", "a city at night after rain, glowing street lights and shop signs reflected on wet streets", "neon-pulse", "midnight"),
  real("candlelit-room", "Candlelit Room", "Warm candles · intimate", "a calm room lit only by many candles, warm flickering light, wooden textures, peaceful", "ink-echo", "amber"),
  real("desert-road", "Desert Road", "Open road · warm dust", "an empty road through a wide desert, warm late-afternoon light, distant mountains, a sense of journey", "world-glyphs", "desert"),
  real("mountain-dawn", "Mountain Dawn", "Mist · first light", "mountains at dawn with low mist in the valleys, first pink and gold light on the peaks", "quiet-space", "dawn"),
  real("live-stage", "Live Stage", "Concert lights · crowd", "a live concert stage with warm spotlights, haze and a happy crowd with raised hands", "impact-cut", "midnight"),
  real("recording-studio", "Recording Studio", "Microphone · warm glow", "a warm recording studio with a vintage microphone, headphones, soft lamps and wooden walls", "clear-voice", "amber"),
  real("rain-window", "Rain on the Window", "Raindrops · thoughtful", "rain running down a window, soft city lights blurred behind it, a cozy room inside", "ink-echo", "silver"),
  real("lebanon-village", "Old Lebanon Village", "Stone houses · cedar hills", "an old Lebanese mountain village with stone houses, red-tile roofs, olive and cedar trees, warm evening light", "world-glyphs", "terra"),
  real("family-home", "Family at Home", "Warm kitchen · togetherness", "a warm family home, people laughing together around a kitchen table, soft afternoon light", "clear-voice", "dawn"),
  real("forest-light", "Forest Light", "Sunbeams · green calm", "a quiet green forest with sunbeams through tall trees, moss, ferns and floating light", "vertical-garden", "nature"),
  real("ocean-waves", "Ocean Waves", "Deep blue · rolling surf", "the open ocean with big slow waves, deep blue water, white spray and a wide sky", "silver-cinema", "ocean"),
  real("rooftop-golden", "Golden Rooftop", "City skyline · golden hour", "a rooftop above the city at golden hour, warm light, skyline and a soft breeze", "pop-burst", "sunset"),
  real("night-drive", "Night Drive", "Car lights · highway", "driving on a highway at night, glowing dashboard, passing street lights and red tail lights", "neon-pulse", "midnight"),
  real("wheat-field", "Wheat Field", "Golden fields · wind", "a golden wheat field moving in the wind at sunset, wide open countryside", "ink-echo", "amber"),
  real("snow-cabin", "Snow Cabin", "Snowfall · warm windows", "a wooden cabin in falling snow, warm light glowing from its windows, quiet pine forest", "quiet-space", "arctic"),
  real("morning-garden", "Morning Garden", "Flowers · fresh light", "a flower garden in fresh morning light, dew on petals, butterflies, birds", "bubble-daydream", "flower"),
  real("harbor-boats", "Harbor Boats", "Fishing boats · sea town", "a small seaside harbor with colorful fishing boats, calm water and evening light", "silver-cinema", "ocean"),
  real("cafe-evening", "Evening Café", "Coffee · street life", "a cozy street café in the evening, warm lamps, coffee cups, people talking softly", "clear-voice", "amber"),
  real("dance-party", "Dance Party", "Lights · joy", "a joyful dance party with colorful lights, people dancing and smiling, confetti in the air", "prism-flow", "portal"),
  // 10 more looks (Samadhi, Dec 14 2026)
  real("cedars-lebanon", "Cedars of Lebanon", "Ancient cedars · mountain mist", "an ancient cedar forest high in the Lebanese mountains, huge old cedar trees, soft mist and gentle morning light", "world-glyphs", "emerald"),
  real("pyramids-sunset", "Pyramids at Sunset", "Giza · golden sky", "the great pyramids of Giza at sunset, golden sky, warm desert sand and long soft shadows", "world-glyphs", "desert"),
  real("temple-ruins", "Ancient Temple Ruins", "Stone columns · morning sun", "ancient stone temple ruins with giant columns like Baalbek, warm morning sun and a clear blue sky", "silver-cinema", "temple"),
  real("milky-way-desert", "Milky Way Desert Night", "Starry sky · quiet glow", "a clear desert night with the Milky Way stretching across the sky, countless stars and a soft glow on the horizon", "quiet-space", "celestial"),
  real("northern-lights", "Northern Lights", "Aurora · snowy lake", "green and violet northern lights dancing over a calm snowy lake, stars above and quiet pine trees", "prism-flow", "lake"),
  real("waterfall-valley", "Waterfall Valley", "Rainbow mist · green cliffs", "a tall waterfall in a lush green valley, rainbow in the mist, mossy cliffs and bright daylight", "vertical-garden", "nature"),
  real("lavender-fields", "Lavender Fields", "Purple rows · evening light", "endless rows of purple lavender fields under warm evening light, soft breeze and a distant farmhouse", "ink-echo", "lavender"),
  real("mediterranean-coast", "Mediterranean Coast", "Stone harbor · turquoise sea", "an old stone harbor town on the Mediterranean like Byblos, turquoise sea, small boats and warm sunshine", "silver-cinema", "ocean"),
  real("cherry-blossom", "Cherry Blossom Path", "Pink petals · peaceful walk", "a quiet path under blooming cherry trees, pink petals gently falling, soft spring light", "bubble-daydream", "rose"),
  real("misty-lake", "Misty Lake at Dawn", "Still water · soft fog", "a still lake at dawn with a wooden dock, soft fog over the water and pale gold light", "quiet-space", "dawn"),
];

export const realisticLookById = (id: string) => realisticLooks.find(look => look.id === id);

/** Turn your own description ("golden wheat field, warm film look, handwritten words") into a look. */
export function describedLook(description: string): RealisticLook {
  const text = description.replace(/\s+/g, " ").trim().slice(0, 400);
  if (!text) throw new Error("Describe the look you want first.");
  const has = (pattern: RegExp) => pattern.test(text);
  const caption: CaptionTemplateId =
    has(/hand ?writ|script|letter|poem|ink/i) ? "ink-echo" :
    has(/neon|club|electr|night ?life/i) ? "neon-pulse" :
    has(/bold|big|strong|anthem|rock/i) ? "outline-anthem" :
    has(/minimal|simple|clean|plain/i) ? "clear-voice" :
    has(/fun|kids|play|cartoon|bubbl/i) ? "bubble-daydream" :
    has(/arabic|world|culture|village|folk/i) ? "world-glyphs" : "silver-cinema";
  const theme: VideoTheme =
    has(/ocean|sea|beach|wave|lake|river/i) ? "ocean" :
    has(/desert|sand|dune/i) ? "desert" :
    has(/night|city|neon|street/i) ? "midnight" :
    has(/sunset|golden|evening/i) ? "sunset" :
    has(/forest|garden|tree|green|field/i) ? "nature" :
    has(/snow|winter|ice|cold/i) ? "arctic" :
    has(/candle|warm|home|fire/i) ? "amber" : "dawn";
  const words = text.split(" ").slice(0, 4).join(" ").replace(/[,.;:!?]+$/, "");
  const name = (words.charAt(0).toUpperCase() + words.slice(1)).slice(0, 40) || "My look";
  return { id: "custom", name, category: "My looks", vibe: text.slice(0, 60), style: text, caption, theme };
}

export type MusicVideoKind = "lyric" | "music";

/** A short, stable name for a look, so changing the look makes new pictures instead of reusing old ones. */
export function lookKey(lookId: string, style: string) {
  if (lookId && lookId !== "custom") return lookId;
  let hash = 5381;
  for (const char of style.trim().toLowerCase()) hash = ((hash * 33) ^ char.charCodeAt(0)) >>> 0;
  return "custom-" + hash.toString(36);
}

/** Every music video picture starts with this tag (look + scene), so the Studio can find it again after a reload. */
export const sceneTag = (look: string, scene: string) => `Music video scene (${look}): ${scene}.`;
export const clipTag = (look: string, scene: string) => `Music video clip (${look}): ${scene}.`;

export type ScenePlanInput = {
  title: string;
  style: string;
  story?: string;
  kind: MusicVideoKind;
  /** Reference photos of the artist are attached, so keep the same person in every scene. */
  withPerson?: boolean;
  /** From lookKey(). */
  look: string;
  /** Your own extra description for this one scene. */
  note?: string;
  /** Video Director: the same people in every scene (not used when reference photos are attached). */
  cast?: string;
};

const clip = (text: string, max: number) => text.replace(/\s+/g, " ").trim().slice(0, max);

/** The picture description for one song part. Starts with the part tag, so the Studio can find it again. */
export function musicScenePrompt(part: PartScene, input: ScenePlanInput) {
  const what = input.kind === "music" ? "A single frame from a real, cinematic music video" : "A realistic background scene for a lyric video";
  const title = clip(input.title, 80);
  const story = input.story?.trim() ? ` The video's story: ${clip(input.story, 400)}.` : "";
  const words = part.lyrics ? ` The words sung here: "${clip(part.lyrics, 260)}".` : "";
  const note = input.note?.trim() ? ` In this scene: ${clip(input.note, 300)}.` : "";
  const person = input.withPerson ? " The main person is the same person shown in the reference photos: same face, hair, skin tone and build."
    : input.cast?.trim() ? ` The same people appear in every scene of this video: ${clip(input.cast, 300)}.` : "";
  const space = input.kind === "lyric" ? " Leave calm open space where lyrics can be read." : "";
  const prompt = `${sceneTag(input.look, part.name)} ${what} for the ${part.name.toLowerCase()}${title ? ` of the song "${title}"` : ""}.${story}${note}${words} Look: ${clip(input.style, 300)}.${person} Photorealistic, natural light, real places and real people, cinematic composition, tasteful and modest, no text, no lettering, no logos.${space}`;
  return prompt.slice(0, 1500);
}

export function sceneMotion(partName: string) {
  const name = partName.toLowerCase();
  if (/chorus|hook|drop/.test(name)) return "a slow push-in with lively natural movement in the scene";
  if (/bridge/.test(name)) return "a slow, gentle orbit around the main subject";
  if (/intro|outro/.test(name)) return "a very slow, calm drift";
  return "a slow sideways drift with gentle natural movement";
}

export function musicClipPrompt(part: Pick<PartScene, "name">, style: string, look: string, motion?: string) {
  return `${clipTag(look, part.name)} Bring this exact picture to life with ${motion?.trim() ? clip(motion, 160) : sceneMotion(part.name)}. Keep the people, faces, clothes and place exactly the same as the picture. ${clip(style, 200)}. Realistic, smooth and steady, no text.`.slice(0, 1500);
}

/**
 * A plain estimate shown before anything is generated. ElevenLabs bills at its app prices and shows
 * the exact cost in your account; these are typical rates, not a quote.
 */
export const costRates = { picture: 0.04, clipLow: 0.4, clipHigh: 0.6, singLowPerSecond: 0.07, singHighPerSecond: 0.14 };
export function musicVideoCost(pictures: number, clips: number, singSeconds = 0) {
  const sing = Math.ceil(Math.max(0, singSeconds));
  const low = pictures * costRates.picture + clips * costRates.clipLow + sing * costRates.singLowPerSecond;
  const high = pictures * costRates.picture + clips * costRates.clipHigh + sing * costRates.singHighPerSecond;
  const money = (value: number) => "$" + (Math.round(value * 100) / 100).toFixed(2);
  return { low, high, text: low === high ? `about ${money(low)}` : `about ${money(low)}–${money(high)}` };
}

/** One generation the music video needs. `tag` is the start of its description. */
export type PlannedVisual = { key: string; tag: string; mode: "image" | "animate" | "sing"; prompt: string; reference?: string; references?: string[]; audioRange?: { start: number; end: number } };

/** Singing shots (lip-sync): a photo sings one song part, up to about a minute. */
export const maxSingSeconds = 59;
export const singTag = (look: string, part: string) => `Music video singing (${look}): ${part}.`;
export function singPrompt(part: string, look: string) {
  return `${singTag(look, part)} The singer sings the ${part.toLowerCase()} of this song, lips matching the words.`;
}

/** The first time a part is sung (e.g. the first Chorus), up to a minute long. */
export function singRange(sections: readonly { name: string; time: number; end: number }[], partName: string, fallbackStart = 0, songEnd = Infinity) {
  const key = (name: string) => name.trim().toLowerCase().replace(/\s*\d+$/, "") || "part";
  const first = sections.filter(s => key(s.name) === key(partName) && s.end > s.time).sort((a, b) => a.time - b.time)[0];
  const start = first ? first.time : fallbackStart;
  const end = Math.min(first ? first.end : songEnd, start + maxSingSeconds, songEnd);
  return end - start >= 1 ? { start, end } : null;
}

/** One mono piece of the song for a singing shot. 44.1 kHz audio is halved to keep the upload small. */
export function monoClip(channels: readonly Float32Array[], rate: number, start: number, end: number) {
  if (!channels.length || !(rate > 0) || !(end > start)) throw new Error("This part of the song could not be prepared.");
  const from = Math.max(0, Math.floor(start * rate)), to = Math.min(channels[0].length, Math.ceil(end * rate));
  if (to - from < rate) throw new Error("This part of the song is shorter than a second.");
  const halve = rate >= 32000 ? 2 : 1, length = Math.floor((to - from) / halve), samples = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    let sum = 0;
    for (let h = 0; h < halve; h++) for (const channel of channels) sum += channel[from + i * halve + h] ?? 0;
    samples[i] = sum / (halve * channels.length);
  }
  return { samples, rate: rate / halve };
}
export type PlanState = "ready" | "active" | "failed" | "missing";

/** Where each planned generation stands, from the song's saved generations (singing shots: this recording only). */
export function planStates(plan: PlannedVisual[], jobs: VisualJob[], source: string) {
  return plan.map(item => {
    // Pictures and moving clips don't depend on the recording, so a new take keeps them; singing shots follow the exact recording.
    const mine = jobs.filter(job => (item.mode !== "sing" || job.source === source) && job.prompt.startsWith(item.tag) && (item.mode === "image" ? job.mode === "image" : item.mode === "sing" ? job.mode === "sing" : job.mode !== "image" && job.mode !== "sing"))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const ready = mine.find(job => job.status === "ready" && !!job.asset);
    if (ready) return { state: "ready" as PlanState, job: ready };
    const active = mine.find(job => visualRunning(job));
    if (active) return { state: "active" as PlanState, job: active };
    if (mine.length) return { state: "failed" as PlanState, job: mine[0] };
    return { state: "missing" as PlanState, job: undefined };
  });
}

/** The provider allows three running generations per song; start only what fits, in order. Never retries failures by itself. */
export function nextToStart(plan: PlannedVisual[], jobs: VisualJob[], source: string, maxActive = 3) {
  const running = jobs.filter(job => visualRunning(job)).length;
  const free = Math.max(0, maxActive - running);
  const states = planStates(plan, jobs, source);
  return plan.filter((_, i) => states[i].state === "missing").slice(0, free);
}

/**
 * Faces of real people are only used for adults. A story or look that is about children turns off
 * same-person photos and singing shots. Quoted text (song lyrics and titles, e.g. "child of light") is not counted.
 */
export function mentionsChildren(text: string) {
  const outsideQuotes = text.replace(/"[^"]*"/g, " ");
  return /\b(child|children|kids?|toddlers?|infants?|bab(y|ies)|teen(ager)?s?|schoolboys?|schoolgirls?|underage|little (boy|girl)s?|my (son|daughter)|grandchild(ren)?)\b/i.test(outsideQuotes);
}
export type FaceConsent = { kind: "me" | "permission"; at: string };
