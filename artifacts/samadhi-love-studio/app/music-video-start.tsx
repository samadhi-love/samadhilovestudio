"use client";
/**
 * Music Video's first screen (Samadhi, Dec 14 2026): "make a video is an option, not an add-on",
 * "also the backgrounds", and "describe it or let ai do it based on subject lyrics or choose
 * characters and theme or add your own figures or video cast". Every way and every realistic scene
 * shows right away, before a song is chosen; the choices are carried into the maker once a song is picked.
 */
import { realisticLooks } from "./music-video-plan";

/** The ten scenes added on Dec 14 2026, marked "New" so they are easy to find. */
export const newLookIds = new Set([
  "cedars-lebanon", "pyramids-sunset", "temple-ruins", "milky-way-desert", "northern-lights",
  "waterfall-valley", "lavender-fields", "mediterranean-coast", "cherry-blossom", "misty-lake",
]);

/** New scenes first, then the rest in their usual order. */
export function orderedLooks() {
  return [...realisticLooks.filter(l => newLookIds.has(l.id)), ...realisticLooks.filter(l => !newLookIds.has(l.id))];
}

export type MusicVideoWay = "ai" | "describe" | "scene" | "cast";
export const musicVideoWays: { id: MusicVideoWay; icon: string; title: string; text: string }[] = [
  { id: "ai", icon: "✨", title: "Let AI make it from my lyrics", text: "Each part of the song gets a scene that follows its words." },
  { id: "describe", icon: "✍️", title: "Describe it", text: "Tell the story or the idea in your own words." },
  { id: "scene", icon: "🎭", title: "Choose a scene and characters", text: "Pick one of the real-world scenes and who is in it." },
  { id: "cast", icon: "🧑‍🎤", title: "Use my own people", text: "Your photos or your cast in the video. You add them in the next step." },
];
export const castChoices = ["A singer", "A couple", "A family", "Friends", "A dancer", "A traveler", "Just the scenery"] as const;

export type MusicVideoStartChoice = { way: MusicVideoWay; look: string; story: string; cast: string };
export const emptyStartChoice: MusicVideoStartChoice = { way: "ai", look: "", story: "", cast: "" };

/** The story the maker starts with: the user's own words, plus who is in it when they chose characters. */
export function startStory(choice: MusicVideoStartChoice) {
  const own = choice.way === "describe" || choice.way === "scene" ? choice.story.trim() : "";
  const cast = choice.way !== "scene" || !choice.cast ? "" : choice.cast === "Just the scenery" ? "No people, just the places." : `Featuring ${choice.cast.toLowerCase()}.`;
  return [own, cast].filter(Boolean).join(" ").slice(0, 800);
}

export function MusicVideoStart({ choice, change, disabled }: { choice: MusicVideoStartChoice; change: (next: MusicVideoStartChoice) => void; disabled: boolean }) {
  const looks = orderedLooks();
  const set = (patch: Partial<MusicVideoStartChoice>) => change({ ...choice, ...patch });
  const showScenes = choice.way === "ai" || choice.way === "scene";
  return <section className="mvs" aria-labelledby="mvs-title" data-testid="section-music-video-start">
    <h2 id="mvs-title">1 · How do you want to make it?</h2>
    <div className="mvs-ways" role="radiogroup" aria-label="How to make the video">
      {musicVideoWays.map(way => <button key={way.id} type="button" role="radio" aria-checked={choice.way === way.id} disabled={disabled}
        className={choice.way === way.id ? "mvs-way selected" : "mvs-way"} data-testid={`button-mv-way-${way.id}`} onClick={() => set({ way: way.id })}>
        <span aria-hidden="true">{way.icon}</span><strong>{way.title}</strong><small>{way.text}</small>
      </button>)}
    </div>
    {choice.way === "describe" && <label className="mvs-describe">Your idea or story
      <textarea rows={3} maxLength={700} value={choice.story} disabled={disabled} data-testid="input-mv-story"
        placeholder="A man walks home through the old village at sunset, remembering his family…" onChange={e => set({ story: e.target.value })}/></label>}
    {choice.way === "cast" && <p className="mvs-note">In the next step choose <strong>From my pictures</strong> to add your photos or your cast. Only add people who have given you permission.</p>}
    {showScenes && <>
      <h2 className="mvs-step">{choice.way === "scene" ? "2 · Choose your scene" : "Scenes you can use"}</h2>
      <p className="muted">{looks.length} realistic backgrounds. {choice.way === "ai" ? "Optional: pick one, or let the lyrics decide." : "Pick one."} Nothing is made or charged until you approve the cost.</p>
      <div className="mvs-grid" role="list">
        {looks.map(look => <button key={look.id} type="button" role="listitem" className={choice.look === look.id ? "mvs-look selected" : "mvs-look"}
          aria-pressed={choice.look === look.id} disabled={disabled} data-testid={`button-mv-look-${look.id}`} onClick={() => set({ look: choice.look === look.id ? "" : look.id })}>
          {newLookIds.has(look.id) && <span className="mvs-new">New</span>}
          <strong>{look.name}</strong>
          <small>{look.vibe}</small>
        </button>)}
      </div>
    </>}
    {choice.way === "scene" && <>
      <h2 className="mvs-step">3 · Who is in it?</h2>
      <div className="mvs-cast" role="radiogroup" aria-label="Who is in the video">
        {castChoices.map(c => <button key={c} type="button" role="radio" aria-checked={choice.cast === c} disabled={disabled}
          className={choice.cast === c ? "mvs-chip selected" : "mvs-chip"} data-testid={`button-mv-cast-${c.toLowerCase().replace(/\s+/g, "-")}`} onClick={() => set({ cast: choice.cast === c ? "" : c })}>{c}</button>)}
      </div>
      <label className="mvs-describe">Anything else? <span className="muted">· optional</span>
        <textarea rows={2} maxLength={500} value={choice.story} disabled={disabled} placeholder="Wearing white, dancing at golden hour…" onChange={e => set({ story: e.target.value })}/></label>
    </>}
    <h2 className="mvs-step">{choice.way === "scene" ? "4" : "2"} · Choose your song</h2>
    <p className="muted">Pick a song below. The music video maker opens with your choices filled in, and shows the cost before anything is made.</p>
  </section>;
}
