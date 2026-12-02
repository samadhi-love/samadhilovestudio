"use client";
// The six-step guide above Create (Samadhi, Dec 2026): 1 Your idea, 2 Genre, 3 Who sings, 4 Begin, 5 Listen, 6 Make a video.
// Each step shows a small bubble when the pointer moves over it, when it gets keyboard focus, or when it is tapped on a
// phone. Tapping a step also brings that part of the page into view. The current step glows; finished steps get a tick.
import { useEffect, useId, useRef, useState } from "react";

export type GuideStep = 1 | 2 | 3 | 4 | 5 | 6;

export const guideSteps: { n: GuideStep; title: string; tip: string; target?: string }[] = [
  { n: 1, title: "Your idea", target: "input-song-description",
    tip: "Type what your song is about and how it should feel. One sentence is enough, like \"a hopeful song about a new beginning\"." },
  { n: 2, title: "Genre", target: "genre-toggles",
    tip: "Tap a style, or tap two to blend them. Skip it and the Studio chooses one that fits your idea." },
  { n: 3, title: "Who sings", target: "team-choice",
    tip: "Pick a voice: a woman, a man, a duet or a choir. Want music only? Tick No Vocals." },
  { n: 4, title: "Begin", target: "button-create-song",
    tip: "Press Begin. Your song arrives in about a minute and is saved in Your Songs by itself." },
  { n: 5, title: "Listen", tip: "Listen to your takes and keep your favourite. Not quite right? Try a new take: the first one stays saved." },
  { n: 6, title: "Make a video",
    tip: "Press Make a video to turn your song into a lyric video or a Song Video, wide for YouTube or tall for TikTok and Reels." },
];

export function StepGuide({ current }: { current: GuideStep }) {
  const [open, setOpen] = useState<GuideStep | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const id = useId();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (open === null) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(null); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);
  const show = (n: GuideStep) => { window.clearTimeout(timer.current); setOpen(n); };
  const hideSoon = () => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setOpen(null), 160); };
  function go(step: (typeof guideSteps)[number]) {
    show(step.n);
    if (!step.target) return;
    const el = document.querySelector<HTMLElement>(`[data-testid="${step.target}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    if (el.matches("textarea,input")) el.focus({ preventScroll: true });
  }
  return <nav className="step-guide" aria-label="Your song in six steps" data-testid="step-guide">
    <ol>
      {guideSteps.map(step => {
        const state = step.n < current ? "done" : step.n === current ? "now" : "next";
        return <li key={step.n} className={`sg-step sg-${state}`} onMouseEnter={() => show(step.n)} onMouseLeave={hideSoon}>
          <button type="button" data-testid={`guide-step-${step.n}`} aria-current={state === "now" ? "step" : undefined}
            aria-describedby={open === step.n ? `${id}-${step.n}` : undefined}
            onFocus={() => show(step.n)} onBlur={hideSoon} onClick={() => go(step)}>
            <span className="sg-num" aria-hidden="true">{state === "done" ? "✓" : step.n}</span>
            <span className="sg-title">{step.title}</span>
          </button>
          {open === step.n && <div className="sg-bubble" role="tooltip" id={`${id}-${step.n}`} data-testid={`guide-tip-${step.n}`}
            onMouseEnter={() => show(step.n)} onMouseLeave={hideSoon}>
            <strong>Step {step.n} · {step.title}</strong>
            <span>{step.tip}</span>
          </div>}
        </li>;
      })}
    </ol>
  </nav>;
}

/** A short burst of stars and "Yay!" when a new song is ready. Calm and still for people who prefer reduced motion. */
export function SongCelebration({ name, done }: { name: string; done: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(done, 4200);
    return () => window.clearTimeout(t);
  }, [done]);
  const stars = Array.from({ length: 28 }, (_, i) => {
    const angle = (i / 28) * Math.PI * 2;
    const reach = 90 + (i % 4) * 38;
    return { x: Math.round(Math.cos(angle) * reach), y: Math.round(Math.sin(angle) * reach * 0.75), d: (i % 5) * 60, c: ["#ffd76a", "#c9a7ff", "#7fe9ff", "#ff9ecb"][i % 4] };
  });
  return <div className="song-yay" role="status" aria-live="polite" data-testid="song-celebration" onClick={done}>
    <div className="yay-burst" aria-hidden="true">
      {stars.map((s, i) => <span key={i} style={{ ["--x" as string]: `${s.x}px`, ["--y" as string]: `${s.y}px`, ["--d" as string]: `${s.d}ms`, ["--c" as string]: s.c }}>✦</span>)}
    </div>
    <p className="yay-word">Yay! 🎉</p>
    <p className="yay-line">“{name}” is ready and saved in Your Songs.</p>
  </div>;
}
