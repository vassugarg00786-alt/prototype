"use client";

import { useCallback, useEffect, useState } from "react";

import { MediaCard } from "@/components/home/media-card";
import { apiFetch } from "@/services/api";
import { usePlayerStore } from "@/store/player";
import type { Song } from "@/types/api";

type FavoritesResponse = { items: Song[] };

type HistoryResponse = {
  items: Array<{ song_id: number }>;
};

export default function LibraryPage() {
  const [favorites, setFavorites] = useState<Song[]>([]);
  const [recent, setRecent] = useState<Song[]>([]);

  const setContextTracks = usePlayerStore((s) => s.setContextTracks);
  const playSong = usePlayerStore((s) => s.playSong);

  useEffect(() => {
    async function load() {
      const [favRes, histRes] = await Promise.all([
        apiFetch<FavoritesResponse>("/library/favorites"),
        apiFetch<HistoryResponse>("/history/"),
      ]);

      const ids = Array.from(new Set(histRes.items.map((h) => h.song_id))).slice(0, 12);
      const songs = await Promise.all(ids.map((id) => apiFetch<Song>(`/songs/${id}`)));
      setFavorites(favRes.items);
      setRecent(songs);
    }

    void load();
  }, []);

  const onPlayFavorite = useCallback(async (song: Song) => {
    await setContextTracks(favorites, song.id);
    await playSong(song.id);
  }, [favorites, setContextTracks, playSong]);

  const onPlayRecent = useCallback(async (song: Song) => {
    await setContextTracks(recent, song.id);
    await playSong(song.id);
  }, [recent, setContextTracks, playSong]);

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="ym-section-title">Liked Songs</h2>
        <div className="ym-row">
          {favorites.map((song) => <MediaCard key={song.id} song={song} onPlay={onPlayFavorite} />)}
          {favorites.length === 0 && <p className="ym-muted-text">No liked songs yet.</p>}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="ym-section-title">Recently Played</h2>
        <div className="ym-row">
          {recent.map((song) => <MediaCard key={song.id} song={song} onPlay={onPlayRecent} />)}
          {recent.length === 0 && <p className="ym-muted-text">No recent songs yet.</p>}
        </div>
      </section>
    </div>
  );
}
