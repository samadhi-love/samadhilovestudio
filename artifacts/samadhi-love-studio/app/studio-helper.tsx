"use client";
/**
 * Studio Helper chat (Samadhi, Dec 14 2026). A "✨ Helper" button on every Studio page opens a
 * small chat. Helper can fill in Create or Music Video; the member reviews and presses the button.
 * The chat lives only in this browser tab; nothing is saved.
 */
import { useEffect, useRef, useState } from "react";
import type { HelperAction, HelperMessage, HelperReply } from "./helper/helper-core";
import { talkGreeting, talkScreen } from "./helper/helper-core";

type Status = { available: boolean; remaining: number; limit: number };
const starters = ["Write me a happy love song", "Make a music video for my song", "How do I make a lyric video?"];
const talkStarters = ["A love song for someone special", "A party anthem for TikTok", "A devotional dance song", "A Lebanese Dabke for a wedding"];

export function StudioHelper({ workspace, screen, apply }: { workspace: string; screen: string; apply: (action: HelperAction) => void }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<HelperMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState("");
  const [lastAction, setLastAction] = useState<HelperAction | null>(null);
  // "Talk to the Studio" on Create opens this same Helper as a guided creative conversation.
  const [talk, setTalk] = useState(false);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!workspace) return;
    let live = true;
    fetch("/api/studio/helper", { cache: "no-store" }).then(r => r.ok ? r.json() as Promise<Status> : null).then(v => { if (live && v) setStatus(v); }).catch(() => {});
    return () => { live = false; };
  }, [workspace]);
  useEffect(() => { list.current?.scrollTo?.({ top: list.current.scrollHeight }); }, [messages, waiting]);

  const available = !!status?.available;
  useEffect(() => {
    if (!available) return;
    const onTalk = (event: Event) => { event.preventDefault(); setTalk(true); setOpen(true); };
    window.addEventListener("studio:talk", onTalk);
    return () => window.removeEventListener("studio:talk", onTalk);
  }, [available]);
  if (!status?.available) return null;

  async function send(text: string) {
    const content = text.trim().slice(0, 1500);
    if (!content || waiting) return;
    const next: HelperMessage[] = [...messages, { role: "user", content }];
    setMessages(next); setDraft(""); setError(""); setWaiting(true); setLastAction(null);
    try {
      const response = await fetch("/api/studio/helper", {
        method: "POST", headers: { "Content-Type": "application/json", "X-Studio-Workspace": workspace },
        body: JSON.stringify({ messages: next.slice(-32), screen: talk ? talkScreen : screen }),
      });
      const body = await response.json().catch(() => ({})) as Partial<HelperReply> & { error?: string };
      if (typeof body.remaining === "number") setStatus(s => s ? { ...s, remaining: body.remaining! } : s);
      if (!response.ok || !body.reply) { setError(body.error ?? "Helper couldn't answer just now. Try again in a moment."); return; }
      setMessages([...next, { role: "assistant", content: body.reply }]);
      if (body.action) { setLastAction(body.action); apply(body.action); }
    } catch { setError("Helper couldn't answer just now. Check your connection and try again."); }
    finally { setWaiting(false); }
  }

  return <div className="studio-helper" data-open={open}>
    {open && <section className="studio-helper-panel" role="dialog" aria-label="Helper" data-testid="panel-helper">
      <header><strong>{talk ? "🎙 Talk to the Studio" : "✨ Helper"}</strong><span className="muted">{status.remaining} of {status.limit} messages left today</span>
        <button type="button" className="text-button" aria-label="Close Helper" data-testid="button-helper-close" onClick={() => setOpen(false)}>✕</button></header>
      <div className="studio-helper-messages" ref={list} aria-live="polite">
        {!messages.length && talk && <div className="studio-helper-hello" data-testid="talk-hello">
          <p><strong>🎙 {talkGreeting}</strong></p>
          <div className="studio-helper-starters">{talkStarters.map(s => <button key={s} type="button" onClick={() => void send(s)} disabled={waiting}>{s}</button>)}</div>
        </div>}
        {!messages.length && !talk && <div className="studio-helper-hello">
          <p>Hi! Tell me what you&apos;d like to make. I can write your song, fill in Create or Music Video for you, or show you how things work. I never spend your credits. You always press the button yourself.</p>
          <div className="studio-helper-starters">{starters.map(s => <button key={s} type="button" onClick={() => void send(s)} disabled={waiting}>{s}</button>)}</div>
        </div>}
        {messages.map((m, i) => <p key={i} className={`studio-helper-msg ${m.role}`}>{m.content}</p>)}
        {waiting && <p className="studio-helper-msg assistant muted">Helper is thinking…</p>}
        {lastAction && !waiting && <p className="studio-helper-done">{lastAction.kind === "create" ? "✓ Filled in on Create" : "✓ Filled in on Music Video"}</p>}
        {error && <p className="studio-helper-error" role="alert">{error}</p>}
      </div>
      <form onSubmit={e => { e.preventDefault(); void send(draft); }}>
        <textarea rows={2} maxLength={1500} value={draft} placeholder="Ask Helper anything…" aria-label="Message Helper" data-testid="input-helper"
          disabled={waiting || status.remaining <= 0} onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(draft); } }}/>
        <button type="submit" disabled={waiting || !draft.trim() || status.remaining <= 0} data-testid="button-helper-send">Send</button>
      </form>
    </section>}
    {!open && <button type="button" className="studio-helper-toggle" data-testid="button-helper-open" onClick={() => setOpen(true)}>✨ Helper</button>}
  </div>;
}
