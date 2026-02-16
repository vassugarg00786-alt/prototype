import { memo, useMemo } from "react";

import { MediaCard } from "@/components/home/media-card";
import type { Song } from "@/types/api";

type Props = {
  title: string;
  songs: Song[];
  onPlay: (song: Song) => void;
  loading?: boolean;
};

function SectionRowBase({ title, songs, onPlay, loading = false }: Props) {
  const skeletonIds = useMemo(() => [0, 1, 2, 3, 4, 5], []);

  return (
    <section className="space-y-3">
      <h2 className="ym-section-title">{title}</h2>
      <div className="ym-row" role="list">
        {loading && skeletonIds.map((id) => <div key={id} className="ym-skeleton-card" />)}
        {!loading && songs.map((song) => <MediaCard key={song.id} song={song} onPlay={onPlay} />)}
        {!loading && songs.length === 0 && <p className="ym-muted-text">No tracks available.</p>}
      </div>
    </section>
  );
}

export const SectionRow = memo(SectionRowBase);
