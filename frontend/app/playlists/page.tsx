"use client";

import { useCallback, useEffect, useState } from "react";

import { apiFetch } from "@/services/api";
import { usePlayerStore } from "@/store/player";
import type { Playlist, Song } from "@/types/api";

type PlaylistResponse = { items: Playlist[] };
type PlaylistDetail = { id: number; name: string; songs: Array<{ song_id: number }> };

export default function PlaylistsPage() {
  const [items, setItems] = useState<Playlist[]>([]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  const setContextTracks = usePlayerStore((s) => s.setContextTracks);
  const playSong = usePlayerStore((s) => s.playSong);

  const load = useCallback(async () => {
    const data = await apiFetch<PlaylistResponse>("/playlists/");
    setItems(data.items);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await apiFetch("/playlists/", { method: "POST", body: JSON.stringify({ name: name.trim(), is_public: false }) });
    setName("");
    setMessage("Created");
    await load();
  }

  async function onPlayPlaylist(playlistId: number) {
    try {
      const detail = await apiFetch<PlaylistDetail>(`/playlists/${playlistId}`);
      if (!detail.songs.length) {
        setMessage("Playlist empty");
        return;
      }
      const songs = await Promise.all(detail.songs.map((row) => apiFetch<Song>(`/songs/${row.song_id}`)));
      await setContextTracks(songs, songs[0].id);
      await playSong(songs[0].id);
      setMessage(`Playing ${detail.name}`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed");
    }
  }

  return (
    <div className="space-y-4">
      <form className="ym-topbar" onSubmit={onCreate}>
        <input className="ym-search-input" placeholder="Create playlist" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="ym-chip" type="submit">Create</button>
      </form>
      {message && <p className="ym-muted-text">{message}</p>}
      <div className="space-y-2">
        {items.map((playlist) => (
          <article key={playlist.id} className="ym-queue-item">
            <div>
              <p className="text-sm font-semibold">{playlist.name}</p>
              <p className="text-xs text-[var(--ym-muted)]">{playlist.description || "No description"}</p>
            </div>
            <button className="ym-chip" onClick={() => void onPlayPlaylist(playlist.id)}>Play</button>
          </article>
        ))}
      </div>
    </div>
  );
}
