"use client";
import { useEffect, useState } from "react";
import { clockLook, lookStorageKey, looks, readChoice, type LookChoice } from "./living-colors";

function apply(choice: LookChoice) {
  const root = document.documentElement;
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  root.setAttribute("data-vs-choice", choice);
  root.setAttribute("data-vs-look", choice !== "auto" ? choice : still ? "a" : clockLook(Date.now()).id);
}

/** Keeps the look moving with the clock while "Changing colors" is chosen. */
export function LivingColors() {
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      let choice: LookChoice = "auto";
      try { choice = readChoice(localStorage.getItem(lookStorageKey)); } catch { /* storage unavailable */ }
      apply(choice);
      timer = window.setTimeout(tick, Math.max(1000, clockLook(Date.now()).nextAt - Date.now() + 50));
    };
    tick();
    const changed = () => { window.clearTimeout(timer); tick(); };
    window.addEventListener("versual-look-change", changed);
    window.addEventListener("storage", changed);
    return () => { window.clearTimeout(timer); window.removeEventListener("versual-look-change", changed); window.removeEventListener("storage", changed); };
  }, []);
  return null;
}

/** Settings: "Changing colors" or keep one look. */
export function LookSetting() {
  const [choice, setChoice] = useState<LookChoice>("auto");
  useEffect(() => { try { setChoice(readChoice(localStorage.getItem(lookStorageKey))); } catch { /* storage unavailable */ } }, []);
  function pick(next: LookChoice) {
    setChoice(next);
    try { if (next === "auto") localStorage.removeItem(lookStorageKey); else localStorage.setItem(lookStorageKey, next); } catch { /* storage unavailable */ }
    window.dispatchEvent(new Event("versual-look-change"));
  }
  const options: { id: LookChoice; name: string }[] = [{ id: "auto", name: "Changing colors" }, ...looks.map(l => ({ id: l.id as LookChoice, name: l.name }))];
  return <section className="look-setting" aria-labelledby="look-setting-title" data-testid="section-look-setting">
    <h3 id="look-setting-title">Studio colors</h3>
    <p className="muted">Changing colors drifts through all three looks every 2 minutes. Or keep one look.</p>
    <div className="look-setting-options" role="radiogroup" aria-label="Studio colors">
      {options.map(o => <button key={o.id} type="button" role="radio" aria-checked={choice === o.id} data-look={o.id}
        className={choice === o.id ? "look-option selected" : "look-option"} data-testid={`button-look-${o.id}`} onClick={() => pick(o.id)}>
        <span className="look-dot" aria-hidden="true"/>{o.name}</button>)}
    </div>
  </section>;
}
