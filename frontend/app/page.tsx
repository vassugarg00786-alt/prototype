"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { SectionRow } from "@/components/home/section-row";
import { apiFetch } from "@/services/api";
import { usePlayerStore } from "@/store/player";
import type { Playlist, Song } from "@/types/api";

type SearchResponse = { results: Song[] };
type HistoryResponse = { items: Array<{ song_id: number }> };
type PlaylistResponse = { items: Playlist[] };

const RECOMMENDED_QUERY = "popular";
const TRENDING_QUERY = "trending";

export default function HomePage() {
  const [recommended, setRecommended] = useState<Song[]>([]);
  const [trending, setTrending] = useState<Song[]>([]);
  const [recent, setRecent] = useState<Song[]>([]);
  const [playlistTracks, setPlaylistTracks] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);

  const setContextTracks = usePlayerStore((s) => s.setContextTracks);
  const playSong = usePlayerStore((s) => s.playSong);

  const allKnownTracks = useMemo(
    () => Array.from(new Map([...recommended, ...trending, ...recent, ...playlistTracks].map((s) => [s.id, s])).values()),
    [recommended, trending, recent, playlistTracks],
  );

  useEffect(() => {
    let alive = true;

    async function load() {
      setLoading(true);
      try {
        const [recRes, trendRes, histRes, plsRes] = await Promise.all([
          apiFetch<SearchResponse>(`/songs/search?q=${encodeURIComponent(RECOMMENDED_QUERY)}`),
          apiFetch<SearchResponse>(`/songs/search?q=${encodeURIComponent(TRENDING_QUERY)}`),
          apiFetch<HistoryResponse>("/history/"),
          apiFetch<PlaylistResponse>("/playlists/"),
        ]);

        const histIds = Array.from(new Set(histRes.items.map((it) => it.song_id))).slice(0, 12);
        const histSongs = await Promise.all(histIds.map((id) => apiFetch<Song>(`/songs/${id}`)));

        let tracksFromPlaylist: Song[] = [];
        if (plsRes.items.length > 0) {
          const detail = await apiFetch<{ songs: Array<{ song_id: number }> }>(`/playlists/${plsRes.items[0].id}`);
          const ids = detail.songs.map((s) => s.song_id).slice(0, 12);
          tracksFromPlaylist = await Promise.all(ids.map((id) => apiFetch<Song>(`/songs/${id}`)));
        }

        if (!alive) return;
        setRecommended(recRes.results.slice(0, 12));
        setTrending(trendRes.results.slice(0, 12));
        setRecent(histSongs);
        setPlaylistTracks(tracksFromPlaylist);
      } finally {
        if (alive) setLoading(false);
      }
    }

    void load();
    return () => {
      alive = false;
    };
  }, []);

  const handlePlay = useCallback(async (song: Song) => {
    await setContextTracks(allKnownTracks, song.id);
    await playSong(song.id);
  }, [allKnownTracks, setContextTracks, playSong]);

  return (
    <div className="space-y-7">
      <SectionRow title="Recommended for You" songs={recommended} onPlay={handlePlay} loading={loading} />
      <SectionRow title="Trending Now" songs={trending} onPlay={handlePlay} loading={loading} />
      <SectionRow title="Recently Played" songs={recent} onPlay={handlePlay} loading={loading} />
      <SectionRow title="Your Playlists" songs={playlistTracks} onPlay={handlePlay} loading={loading} />
    </div>
  );
}
