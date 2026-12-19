"use client";
/**
 * Creative Director on Home (Dec 19 2026): "Tell me your idea…" → one plan for the song and its video.
 * Start the song fills Create (the member presses Begin); Plan the video fills the Video page (the member
 * picks the song and approves the cost). One request per press; nothing is retried, made or charged here.
 */
import { ArrowRight, Clapperboard, Loader2, Music2, RotateCcw, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import type { HelperAction, HelperVideoFill } from "./helper/helper-core";
import { directorMaxIdea, directorNextKey, type DirectorPlan, type DirectorReply } from "./helper/director-core";
import { realisticLookById } from "./music-video-plan";
import { musicVideoWays } from "./music-video-choices";

type Next = { title: string; video: HelperVideoFill };
const readNext = (workspace: string): Next | null => {
  try { const v = JSON.parse(localStorage.getItem(directorNextKey(workspace)) ?? "null"); return v?.video?.kind === "music-video" && typeof v.title === "string" ? v : null; } catch { return null; }
};
const saveNext = (workspace: string, next: Next | null) => {
  try { if (next) localStorage.setItem(directorNextKey(workspace), JSON.stringify(next)); else localStorage.removeItem(directorNextKey(workspace)); } catch { /* this visit only */ }
};

export function ProDirector({ workspace, apply }: { workspace: string; apply: (action: HelperAction) => void }) {
  const [idea, setIdea] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [plan, setPlan] = useState<DirectorPlan | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [next, setNext] = useState<Next | null>(null);
  useEffect(() => { setNext(readNext(workspace)); }, [workspace]);

  async function planIt() {
    const text = idea.trim().slice(0, directorMaxIdea);
    if (text.length < 3 || busy) return;
    setBusy(true); setError(""); setPlan(null);
    try {
      const response = await fetch("/api/studio/director", {
        method: "POST", headers: { "Content-Type": "application/json", "X-Studio-Workspace": workspace }, body: JSON.stringify({ idea: text }),
      });
      const body = await response.json().catch(() => ({})) as Partial<DirectorReply> & { error?: string; remaining?: number };
      if (typeof body.remaining === "number") setRemaining(body.remaining);
      if (!response.ok || !body.plan) { setError(body.error ?? "The Creative Director couldn't plan just now. Try again in a moment."); return; }
      setPlan(body.plan);
    } catch { setError("The Creative Director couldn't plan just now. Check your connection and try again."); }
    finally { setBusy(false); }
  }
  function startSong() {
    if (!plan) return;
    const waiting = { title: plan.song.title ?? "your song", video: plan.video };
    saveNext(workspace, waiting); setNext(waiting);
    apply(plan.song);
  }
  function planVideo(video: HelperVideoFill) { saveNext(workspace, null); setNext(null); apply(video); }

  const look = plan ? realisticLookById(plan.video.choice.look) : undefined;
  const way = plan ? musicVideoWays.find(w => w.id === plan.video.choice.way) : undefined;
  return <section className="pro-director" data-testid="pro-director" aria-label="Creative Director">
    {!plan && <form className="pro-director-box" onSubmit={e => { e.preventDefault(); void planIt(); }}>
      <Sparkles size={20} className="pro-director-spark" aria-hidden="true"/>
      <textarea value={idea} onChange={e => setIdea(e.target.value)} maxLength={directorMaxIdea} rows={2} disabled={busy}
        placeholder="Tell me your idea… a feeling, a story, who it's for" aria-label="Your idea" data-testid="input-director-idea"
        onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void planIt(); } }}/>
      <button type="submit" className="primary" disabled={busy || idea.trim().length < 3} data-testid="button-director-plan">
        {busy ? <><Loader2 size={16} className="spin"/> Planning…</> : <>Plan it <ArrowRight size={16}/></>}
      </button>
    </form>}
    {!plan && <p className="pro-director-note" data-testid="text-director-note">The Creative Director plans your song and its video. No credits are used{remaining !== null ? ` · ${remaining} plans left today` : ""}.</p>}
    {error && <p className="pro-director-error" role="alert" data-testid="text-director-error">{error}</p>}
    {plan && <div className="pro-director-plan" data-testid="director-plan">
      <p className="pro-director-summary">{plan.summary}</p>
      <div className="pro-director-parts">
        <div className="pro-director-part">
          <span className="pro-director-tag"><Music2 size={14}/> Song</span>
          <strong data-testid="text-plan-title">{plan.song.title}</strong>
          <small>{[plan.song.genres?.join(" · "), plan.song.instrumental ? "Instrumental" : plan.song.vocal].filter(Boolean).join(" — ")}</small>
          <p>{plan.song.idea}</p>
        </div>
        <div className="pro-director-part">
          <span className="pro-director-tag"><Clapperboard size={14}/> Video</span>
          <strong data-testid="text-plan-scene">{look?.name ?? way?.title ?? "Music video"}</strong>
          <small>{way?.title}{plan.video.choice.cast ? ` — ${plan.video.choice.cast}` : ""}</small>
          <p>{plan.video.choice.story}</p>
        </div>
      </div>
      <div className="pro-director-actions">
        <button type="button" className="primary" data-testid="button-plan-start-song" onClick={startSong}>Start the song <ArrowRight size={16}/></button>
        <button type="button" className="secondary" data-testid="button-plan-video" onClick={() => planVideo(plan.video)}>Plan the video</button>
        <button type="button" className="ghost" data-testid="button-plan-change" onClick={() => setPlan(null)}><RotateCcw size={14}/> Change idea</button>
      </div>
      <p className="pro-director-note">Start the song fills in Create — you press Begin. Nothing is made or charged until you do.</p>
    </div>}
    {!plan && next && <button type="button" className="pro-director-next" data-testid="button-director-next" onClick={() => planVideo(next.video)}>
      <Clapperboard size={16}/> Next: the video for <strong>{next.title}</strong> <ArrowRight size={15}/>
    </button>}
  </section>;
}
