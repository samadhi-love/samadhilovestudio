"use client";
/**
 * Home (redesign, Dec 2026): six primary actions, recent projects and Continue Editing.
 * Every button opens a real, working part of the Studio; nothing here generates or charges.
 */
import { Clapperboard, Feather, Mic, Music2, Play, Sparkles, Subtitles } from "lucide-react";
import type { ReactNode } from "react";
import type { Song } from "./studio-data";

export type HomeAction = "write" | "music" | "lyric-video" | "cinematic" | "record" | "ai";
const actions: { id: HomeAction; title: string; line: string; icon: ReactNode }[] = [
  { id: "write", title: "Write a Song", line: "Write lyrics yourself, together with AI, or let AI write them.", icon: <Feather size={22}/> },
  { id: "music", title: "Generate Music", line: "Describe a song and hear it in minutes.", icon: <Music2 size={22}/> },
  { id: "lyric-video", title: "Make a Lyric Video", line: "Your words on screen, timed to your voice.", icon: <Subtitles size={22}/> },
  { id: "cinematic", title: "Create a Cinematic Video", line: "Real scenes that tell your song's story.", icon: <Clapperboard size={22}/> },
  { id: "record", title: "Record My Voice", line: "Sing, speak or film yourself, privately.", icon: <Mic size={22}/> },
  { id: "ai", title: "Create with AI", line: "Tell the Studio your idea; it shapes it with you.", icon: <Sparkles size={22}/> },
];

const when = (iso?: string) => {
  if (!iso) return "";
  const days = Math.floor((Date.now() - Date.parse(iso)) / 86400000);
  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : days < 7 ? `${days} days ago` : new Date(iso).toLocaleDateString();
};

export function ProHome({ songs, name, act, openSong }: {
  songs: Song[]; name?: string; act: (action: HomeAction) => void; openSong: (id: string) => void;
}) {
  const recent = songs.filter(s => !s.deletedAt).slice().sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "")).slice(0, 6);
  const latest = recent[0];
  return <section className="pro-home" data-testid="pro-home" aria-labelledby="pro-home-title">
    <header className="pro-home-head">
      <div>
        <p className="pro-home-kicker">Versual Studio</p>
        <h1 id="pro-home-title">{name ? `Welcome back, ${name}` : "What will you create today?"}</h1>
        <p className="muted">From one idea to a finished song and video, all in one place.</p>
      </div>
      {latest && <button type="button" className="primary pro-continue" data-testid="button-continue-editing" onClick={() => openSong(latest.id)}>
        <Play size={16}/> Continue editing <span>{latest.name || "your latest song"}</span>
      </button>}
    </header>
    <div className="pro-home-actions">
      {actions.map(a => <button key={a.id} type="button" className="pro-action" data-testid={`home-${a.id}`} onClick={() => act(a.id)}>
        <span className="pro-action-icon" aria-hidden="true">{a.icon}</span>
        <strong>{a.title}</strong><small>{a.line}</small>
      </button>)}
    </div>
    <div className="pro-home-recent">
      <h2>Recent projects</h2>
      {recent.length ? <ul>{recent.map(s => <li key={s.id}>
        <button type="button" data-testid={`home-recent-${s.id}`} onClick={() => openSong(s.id)}>
          <span className={`pro-recent-art art-${s.art % 4}`} aria-hidden="true">{s.coverAsset ? <img src={`/api/studio/lyric-assets?song=${encodeURIComponent(s.id)}&asset=${encodeURIComponent(s.coverAsset)}`} alt=""/> : <Music2 size={18}/>}</span>
          <span className="pro-recent-text"><strong>{s.name || "Untitled song"}</strong><small>{[s.tags.slice(0, 2).join(" · "), when(s.updatedAt)].filter(Boolean).join(" · ")}</small></span>
        </button>
      </li>)}</ul> : <p className="muted">Your songs and videos will appear here.</p>}
    </div>
  </section>;
}
