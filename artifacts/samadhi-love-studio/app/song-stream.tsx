"use client";
/**
 * Create page, right column: your songs as they are born.
 * Newest first, each with its cover, name, sound line and length, a play button and a one-tap video.
 * While a song is being made, a glowing "taking shape" card sits on top, so you never wonder where it went.
 */
import { useEffect, useRef, useState } from "react";
import { Film, Music2, Pause, Play } from "lucide-react";
import { AudioPlayer } from "./audio-player";
import { songAudioUrl, type Song } from "./studio-data";
import { formatTrackTime } from "./track-duration";
import "./song-stream.css";

/** Feelings a creator can give a song before it is made: one tap, sent as a direction, never sung. */
export const songFeelings = [
  { id: "joyful", label: "Joyful", icon: "☀️" },
  { id: "love", label: "In love", icon: "💛" },
  { id: "hopeful", label: "Hopeful", icon: "🌅" },
  { id: "calm", label: "Calm", icon: "🌊" },
  { id: "powerful", label: "Powerful", icon: "🔥" },
  { id: "heartbreak", label: "Heartbreak", icon: "💔" },
  { id: "nostalgic", label: "Nostalgic", icon: "📼" },
  { id: "party", label: "Party", icon: "🎉" },
] as const;
export type SongFeeling = typeof songFeelings[number]["id"];
export const feelingLine = (id: SongFeeling | "") => {
  const f = songFeelings.find(x => x.id === id);
  return f ? `Feeling: ${f.label.toLowerCase()}.` : "";
};

export function FeelingChips({ value, change, disabled }: { value: SongFeeling | ""; change: (next: SongFeeling | "") => void; disabled?: boolean }) {
  return <div className="feeling-row" role="radiogroup" aria-label="How should it feel?" data-testid="feeling-chips">
    <span className="feeling-label">How should it feel?</span>
    <div className="feeling-chips">
      {songFeelings.map(f => <button type="button" role="radio" key={f.id} aria-checked={value === f.id} disabled={disabled}
        className={value === f.id ? "active" : ""} data-testid={`button-feeling-${f.id}`}
        onClick={() => change(value === f.id ? "" : f.id)}><span aria-hidden="true">{f.icon}</span> {f.label}</button>)}
    </div>
  </div>;
}

const songSeconds = (song: Song) => song.creationSeconds;
const soundLine = (song: Song) => (song.tags.length ? song.tags.slice(0, 3).join(" · ") : song.summary || "").slice(0, 90);

export function SongStream({ songs, pending, pendingTitle, open, makeVideo }: {
  songs: Song[]; pending?: boolean; pendingTitle?: string; open: () => void; makeVideo?: (song: Song) => void | Promise<void>;
}) {
  const [playing, setPlaying] = useState<string | null>(null);
  const born = useRef<HTMLDivElement>(null);
  // On a phone the list sits below the form: bring the "taking shape" card into view when Begin is pressed.
  useEffect(() => {
    const card = born.current;
    if (!pending || !card || typeof card.scrollIntoView !== "function") return;
    const r = card.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) card.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [pending]);
  const list = songs.filter(song => song.audioFormat && !song.deletedAt).slice(0, 8);
  const current = list.find(song => song.id === playing);
  return <section className="side-card recent-songs song-stream" data-testid="side-recent-songs" aria-label="Your songs">
    <header className="song-stream-head"><h3>🎶 Your songs</h3><small className="muted">newest first</small></header>
    {pending && <div ref={born} className="song-stream-born" role="status" data-testid="song-stream-pending">
      <span className="born-orbit" aria-hidden="true"><i/><i/><i/></span>
      <div><strong>{pendingTitle?.trim() || "Your new song"}</strong><small>is taking shape… it lands here when it&apos;s ready.</small></div>
    </div>}
    {!list.length && !pending && <p className="muted song-stream-empty">Your first song will appear here the moment it&apos;s born.</p>}
    <ul>{list.map(song => {
      const on = playing === song.id, secs = songSeconds(song);
      return <li key={song.id} className={on ? "playing" : ""}>
        <button type="button" className={`song-stream-art art-${song.art % 4}`} aria-label={on ? `Pause ${song.name}` : `Play ${song.name}`} aria-pressed={on}
          data-testid={`button-recent-song-${song.id}`} onClick={() => setPlaying(on ? null : song.id)}>
          {song.coverAsset ? <img src={`/api/studio/lyric-assets?song=${encodeURIComponent(song.id)}&asset=${encodeURIComponent(song.coverAsset)}`} alt=""/> : <Music2 size={18}/>}
          <span className="song-stream-play" aria-hidden="true">{on ? <Pause size={16}/> : <Play size={16}/>}</span>
        </button>
        <div className="song-stream-text">
          <strong>{song.name || "Untitled song"}</strong>
          <small>{soundLine(song)}{secs ? `${soundLine(song) ? " · " : ""}${formatTrackTime(Math.round(secs))}` : ""}</small>
        </div>
        {makeVideo && <button type="button" className="song-stream-video" aria-label={`Make a video for ${song.name}`} title="Make a video"
          data-testid={`button-recent-video-${song.id}`} onClick={() => void makeVideo(song)}><Film size={16}/></button>}
      </li>;
    })}</ul>
    {current && <AudioPlayer key={current.id} autoStart src={songAudioUrl(current.id, current.audioId)} label={`Listen to ${current.name}`}/>}
    <button type="button" className="text-button" data-testid="button-all-songs" onClick={open}>All your songs →</button>
  </section>;
}
