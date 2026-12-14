"use client";
import { useState } from "react";
import type { Song } from "./studio-data";
import { assetUrl } from "./lyric-pro-data";
import { VideoLinkActions } from "./video-publishing";

const shapeLabel = { wide: "YouTube · wide", vertical: "Phone · Shorts", square: "Square" } as const;

/** "Today", "Yesterday", or a plain date like "Dec 12, 2026", in the viewer's own time zone. */
function dayLabel(at: string, now = new Date()) {
  const day = new Date(at), key = (d: Date) => d.toDateString();
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  if (key(day) === key(now)) return "Today";
  if (key(day) === key(yesterday)) return "Yesterday";
  return day.toLocaleDateString(undefined, { dateStyle: "medium" });
}

/** Every finished video from every song, newest first and grouped by day: watch, download or share. */
export function MyVideos({ songs, makeVideo }: { songs: Song[]; makeVideo?: () => void }) {
  const [playing, setPlaying] = useState<string | null>(null);
  const items = songs.filter(song => !song.deletedAt)
    .flatMap(song => (song.lyricVideo?.pro?.exports ?? []).filter(video => video.asset).map(video => ({ song, video })))
    .sort((a, b) => b.video.at.localeCompare(a.video.at));
  const days: { label: string; items: typeof items }[] = [];
  for (const item of items) {
    const label = dayLabel(item.video.at);
    if (days.at(-1)?.label === label) days.at(-1)!.items.push(item); else days.push({ label, items: [item] });
  }
  return <section className="panel form-panel my-videos" data-testid="my-videos">
    <h2>🎬 My Videos</h2>
    {!items.length ? <>
      <p className="muted">Every video you finish is saved here automatically, privately in your account.</p>
      {makeVideo && <button type="button" className="primary" onClick={makeVideo}>Make a video</button>}
    </> : <>
      <p className="muted">{items.length} saved privately · newest first · press ⬇ Download video to save one to this device</p>
      {days.map(day => <div key={day.label} className="my-videos-day" data-testid={`videos-day-${day.label}`}>
        <h3 className="my-videos-day-title">{day.label} <small className="muted">· {day.items.length} {day.items.length === 1 ? "video" : "videos"}</small></h3>
        <div className="my-videos-grid">{day.items.map(({ song, video }) => {
          const url = assetUrl(song.id, video.asset!);
          return <article key={video.id} className={`my-video my-video-${video.format}`} data-testid={`my-video-${video.id}`}>
            <div className="my-video-frame">{playing === video.id
              ? <video src={url} controls autoPlay playsInline preload="metadata" aria-label={`${song.name} video`}/>
              : <button type="button" className="my-video-play" data-testid={`button-watch-${video.id}`} aria-label={`Watch ${song.name}`} onClick={() => setPlaying(video.id)}>▶</button>}</div>
            <strong>{song.name}</strong>
            <small className="muted">{shapeLabel[video.format] ?? video.format} · {video.extension.toUpperCase()} · {new Date(video.at).toLocaleTimeString(undefined, { timeStyle: "short" })}</small>
            <div className="actions">
              <a className="primary small" href={url} download={`${song.name}-${video.format}.${video.extension}`} data-testid={`button-download-${video.id}`}>⬇ Download video</a>
              <VideoLinkActions url={url} title={song.name}/>
            </div>
          </article>;
        })}</div>
      </div>)}
    </>}
  </section>;
}
