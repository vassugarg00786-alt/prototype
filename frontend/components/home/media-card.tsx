import { memo, useCallback } from "react";

import type { Song } from "@/types/api";

type Props = {
  song: Song;
  onPlay: (song: Song) => void;
  actionLabel?: string;
};

function MediaCardBase({ song, onPlay, actionLabel = "Play" }: Props) {
  const handlePlay = useCallback(() => onPlay(song), [onPlay, song]);

  return (
    <article className="ym-card">
      <button className="ym-artwork" onClick={handlePlay} type="button" aria-label={`Play ${song.title}`}>
        {song.cover_url ? <img src={song.cover_url} alt={song.title} loading="lazy" decoding="async" /> : <div className="ym-artwork-fallback" />}
      </button>
      <div className="ym-card-meta">
        <h3 className="truncate">{song.title}</h3>
        <p className="truncate">{song.artist}</p>
      </div>
      <button className="ym-chip" onClick={handlePlay} type="button">
        {actionLabel}
      </button>
    </article>
  );
}

export const MediaCard = memo(MediaCardBase);
