"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { MediaCard } from "@/components/home/media-card";
import { apiFetch } from "@/services/api";
import { usePlayerStore } from "@/store/player";
import type { Playlist, Song } from "@/types/api";

type SearchResponse = { results: Song[] };
type PlaylistResponse = { items: Playlist[] };

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Song[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [selectedPlaylist, setSelectedPlaylist] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const debouncedQuery = useDebouncedValue(query, 300);
  const setContextTracks = usePlayerStore((s) => s.setContextTracks);
  const playSong = usePlayerStore((s) => s.playSong);
  const enqueueSong = usePlayerStore((s) => s.enqueueSong);

  useEffect(() => {
    async function loadPlaylists() {
      try {
        const data = await apiFetch<PlaylistResponse>("/playlists/");
        setPlaylists(data.items);
        if (data.items.length > 0 && selectedPlaylist == null) {
          setSelectedPlaylist(data.items[0].id);
        }
      } catch {
        setPlaylists([]);
      }
    }
    void loadPlaylists();
  }, [selectedPlaylist]);

  useEffect(() => {
    async function runSearch() {
      if (!debouncedQuery.trim()) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const data = await apiFetch<SearchResponse>(`/songs/search?q=${encodeURIComponent(debouncedQuery.trim())}`);
        setResults(data.results);
      } catch (err) {
        setMessage(err instanceof Error ? err.message : "Search failed");
      } finally {
        setLoading(false);
      }
    }

    void runSearch();
  }, [debouncedQuery]);

  const handlePlay = useCallback(async (song: Song) => {
    await setContextTracks(results, song.id);
    const ok = await playSong(song.id);
    setMessage(ok ? "Playing" : "Play failed");
  }, [results, setContextTracks, playSong]);

  const canAddToPlaylist = useMemo(() => selectedPlaylist != null, [selectedPlaylist]);

  async function onAddToPlaylist(songId: number) {
    if (!canAddToPlaylist || !selectedPlaylist) {
      setMessage("Select a playlist first");
      return;
    }
    try {
      await apiFetch(`/playlists/${selectedPlaylist}/songs`, { method: "POST", body: JSON.stringify({ song_id: songId }) });
      setMessage("Added to playlist");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed to add");
    }
  }

  return (
    <div className="space-y-4">
      <div className="ym-topbar">
        <input className="ym-search-input" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className="ym-chip" value={selectedPlaylist ?? ""} onChange={(e) => setSelectedPlaylist(Number(e.target.value))}>
          {playlists.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      {message && <p className="ym-muted-text">{message}</p>}
      {loading && <div className="ym-skeleton-card" />}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {results.map((song) => (
          <div key={song.id} className="space-y-2">
            <MediaCard song={song} onPlay={handlePlay} />
            <div className="flex gap-2">
              <button className="ym-chip" onClick={() => void enqueueSong(song.id, "manual")}>Queue</button>
              <button className="ym-chip" onClick={() => void onAddToPlaylist(song.id)}>Add</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
