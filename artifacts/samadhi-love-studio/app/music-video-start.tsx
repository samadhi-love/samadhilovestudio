"use client";
/**
 * Music Video's first screen (Samadhi, Dec 14 2026): "make a video is an option, not an add-on",
 * "also the backgrounds", and "describe it or let ai do it based on subject lyrics or choose
 * characters and theme or add your own figures or video cast". Every way and every realistic scene
 * shows right away, before a song is chosen; the choices are carried into the maker once a song is picked.
 */

export { newLookIds, orderedLooks, musicVideoWays, castChoices, emptyStartChoice, startStory } from "./music-video-choices";
export type { MusicVideoWay, MusicVideoStartChoice } from "./music-video-choices";
import { orderedLooks, newLookIds, musicVideoWays, castChoices, type MusicVideoStartChoice } from "./music-video-choices";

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
      {(() => {
        const tile = (look: (typeof looks)[number]) => <button key={look.id} type="button" role="listitem" className={choice.look === look.id ? "mvs-look selected" : "mvs-look"}
          aria-pressed={choice.look === look.id} disabled={disabled} data-testid={`button-mv-look-${look.id}`} onClick={() => set({ look: choice.look === look.id ? "" : look.id })}>
          {newLookIds.has(look.id) && <span className="mvs-new">New</span>}
          <strong>{look.name}</strong>
          <small>{look.vibe}</small>
        </button>;
        // Redesign (Dec 2026): the newest scenes show first; the rest wait one tap away, so the page stays short.
        const first = looks.slice(0, 10), rest = looks.slice(10);
        return <>
          <div className="mvs-grid" role="list">{first.map(tile)}</div>
          {!!rest.length && <details className="mvs-more-scenes" data-testid="details-more-scenes" open={rest.some(l => l.id === choice.look) || undefined}>
            <summary>Show all {looks.length} scenes</summary>
            <div className="mvs-grid" role="list">{rest.map(tile)}</div>
          </details>}
        </>;
      })()}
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
