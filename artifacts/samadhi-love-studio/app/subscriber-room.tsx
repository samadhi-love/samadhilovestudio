"use client";

import {brand} from "./brand";
import { useEffect, useRef, useState } from "react";
import { PartySpotlight } from "./party/spotlight";
import { nextTrackAfterFailure } from "./radio-skip";
import { readReply, withTimeLimit } from "./read-reply";
import { Headphones, Radio } from "lucide-react";

export type ListenerTrack = { id: string; name: string };
export const listenerApi = "/api/studio/listener";

export function SubscriberRoom({ signOut, ownerPreview }: { signOut: string; ownerPreview: boolean }) {
  const [tracks, setTracks] = useState<ListenerTrack[] | null>(null);
  const [current, setCurrent] = useState("");
  const [error, setError] = useState("");
  const player = useRef<HTMLAudioElement>(null);
  const failedTracks = useRef(new Set<string>());

  useEffect(() => {
    fetch(listenerApi, { signal: withTimeLimit(15_000) }).then(async response => {
      const result = await readReply<{ tracks?: ListenerTrack[] }>(response, "The station is unavailable.");
      setTracks(Array.isArray(result.tracks) ? result.tracks : []);
    }).catch(() => setError("The station is unavailable. Refresh to try again."));
  }, []);

  function play(id: string) {
    if (!player.current || !id) return;
    setCurrent(id);
    setError("");
    player.current.src = listenerApi + "?song=" + encodeURIComponent(id);
    void player.current.play().catch((error: DOMException) => {
      // A file that cannot load is handled by onError, which skips ahead.
      if (error.name !== "AbortError" && error.name !== "NotSupportedError") setError("This track could not play. Choose another track or refresh.");
    });
  }

  function skipBrokenTrack() {
    if (!current || !tracks?.length) return;
    failedTracks.current.add(current);
    const next = nextTrackAfterFailure(tracks.map(track => track.id), current, failedTracks.current);
    if (!next) {
      failedTracks.current.clear();
      setError("None of the tracks could load right now. Check your connection and refresh.");
      return;
    }
    const title = tracks.find(track => track.id === current)?.name ?? "This track";
    play(next);
    setError(`“${title}” could not load, so the station skipped to the next track.`);
  }

  return <main className="listener-shell">
    <header className="listener-nav">
      <div className="brand"><img src="/favicon.svg" alt=""/><div><strong>{brand.name}</strong><small>THE LISTENING ROOM</small></div></div>
      <div className="actions"><a className="secondary" href="/party">Party Mix</a><a className="secondary" href="/radio">Shared radio</a><a className="secondary" href="/community">Discover music</a>{ownerPreview && <a className="secondary" href="/owner">Owner studio</a>}<a className="secondary" href={signOut} target="_top">Sign out</a></div>
    </header>
    <div className="listener-hero">
      <span className="eyebrow"><Headphones size={16}/> INVITED SUBSCRIBER PREVIEW</span>
      <h1>Find your frequency.</h1>
      <p>A listening room for the sounds of SAMADHI LOVE. From the silence comes the light.</p>
    </div>
    <PartySpotlight/><section className="radio-deck radio-cosmic listener-station">
      <div className="radio-brand"><Radio size={17}/> SAMADHI LOVE RADIO</div>
      <div className="radio-screen"><div><div className="radio-kicker">SUBSCRIBER ROTATION</div>
        <strong>{tracks?.find(track => track.id === current)?.name ?? "The Listening Room"}</strong>
        <small>{tracks === null ? "Opening the station…" : tracks.length ? "Choose a track to tune in." : "The artist is preparing the first rotation."}</small>
      </div></div>
      <audio ref={player} hidden={!current} controls onError={skipBrokenTrack} onPlaying={() => failedTracks.current.clear()} onEnded={() => {
        if (tracks?.length) play(tracks[(tracks.findIndex(track => track.id === current) + 1) % tracks.length].id);
      }}/>
      {error && <p className="radio-error" role="alert">{error}</p>}
      {!!tracks?.length && <ol className="listener-tracks">{tracks.map(track =>
        <li key={track.id}><button className="text-button" aria-current={track.id === current ? "true" : undefined} onClick={() => play(track.id)}>{track.name}</button></li>)}</ol>}
    </section>
  </main>;
}
