import { create } from "zustand";

import { apiFetch } from "@/services/api";
import type { QueueItem, Song } from "@/types/api";

type QueueResponse = {
  items: QueueItem[];
};

type PlayResponse = {
  played: boolean;
  song: Song;
};

type SearchResponse = {
  results: Song[];
};

type RepeatMode = "none" | "one" | "all";

type PlayerState = {
  isPlaying: boolean;
  currentSong: Song | null;
  queue: QueueItem[];
  queuePanelOpen: boolean;
  contextTracks: Song[];
  currentIndex: number;
  playedStack: Song[];
  shuffleEnabled: boolean;
  repeatMode: RepeatMode;
  shuffledOrder: number[];
  shuffledPointer: number;
  recommendationPool: Song[];
  lastAutoQueuedSongId: number | null;
  transitionLock: boolean;
  loading: boolean;
  error: string | null;
  setPlaying: (playing: boolean) => void;
  setError: (error: string | null) => void;
  togglePlayback: () => void;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
  toggleQueuePanel: () => void;
  closeQueuePanel: () => void;
  setContextTracks: (tracks: Song[], startSongId?: number) => Promise<void>;
  playSong: (songId: number, pushHistory?: boolean) => Promise<boolean>;
  enqueueSong: (songId: number, sessionId?: string, refreshAfter?: boolean) => Promise<boolean>;
  refreshQueue: () => Promise<void>;
  removeQueueItem: (itemId: number) => Promise<void>;
  clearQueue: () => Promise<void>;
  ensureQueueFilled: () => Promise<void>;
  resolveNextSong: (fromEnded: boolean) => Promise<Song | null>;
  handleTrackEnded: () => Promise<void>;
  nextTrack: (fromEnded?: boolean) => Promise<void>;
  prevTrack: () => Promise<void>;
};

function buildShuffledOrder(length: number, currentIndex: number): { order: number[]; pointer: number } {
  const order = Array.from({ length }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }

  const currentPos = order.indexOf(currentIndex);
  if (currentPos > 0) {
    [order[0], order[currentPos]] = [order[currentPos], order[0]];
  }

  return { order, pointer: 0 };
}

function uniqueSongs(songs: Song[]): Song[] {
  return Array.from(new Map(songs.map((song) => [song.id, song])).values());
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  isPlaying: false,
  currentSong: null,
  queue: [],
  queuePanelOpen: false,
  contextTracks: [],
  currentIndex: -1,
  playedStack: [],
  shuffleEnabled: false,
  repeatMode: "none",
  shuffledOrder: [],
  shuffledPointer: 0,
  recommendationPool: [],
  lastAutoQueuedSongId: null,
  transitionLock: false,
  loading: false,
  error: null,

  setPlaying: (playing: boolean) => set({ isPlaying: playing }),
  setError: (error: string | null) => set({ error }),
  togglePlayback: () => set((state) => ({ isPlaying: !state.isPlaying })),
  toggleQueuePanel: () => set((state) => ({ queuePanelOpen: !state.queuePanelOpen })),
  closeQueuePanel: () => set({ queuePanelOpen: false }),

  toggleShuffle: () => {
    const state = get();
    if (!state.contextTracks.length || state.currentIndex < 0) {
      set((prev) => ({ shuffleEnabled: !prev.shuffleEnabled }));
      return;
    }

    if (state.shuffleEnabled) {
      set({ shuffleEnabled: false, shuffledOrder: [], shuffledPointer: 0 });
      return;
    }

    const shuffled = buildShuffledOrder(state.contextTracks.length, state.currentIndex);
    set({ shuffleEnabled: true, shuffledOrder: shuffled.order, shuffledPointer: shuffled.pointer });
  },

  cycleRepeatMode: () => {
    const mode = get().repeatMode;
    const next: RepeatMode = mode === "none" ? "one" : mode === "one" ? "all" : "none";
    set({ repeatMode: next });
  },

  setContextTracks: async (tracks: Song[], startSongId?: number) => {
    if (!tracks.length) {
      set({ contextTracks: [], currentIndex: -1, shuffledOrder: [], shuffledPointer: 0, queue: [] });
      return;
    }

    const defaultIndex = startSongId ? tracks.findIndex((song) => song.id === startSongId) : 0;
    const currentIndex = defaultIndex >= 0 ? defaultIndex : 0;

    set({ contextTracks: tracks, currentIndex, playedStack: [], lastAutoQueuedSongId: null });

    if (get().shuffleEnabled) {
      const shuffled = buildShuffledOrder(tracks.length, currentIndex);
      set({ shuffledOrder: shuffled.order, shuffledPointer: shuffled.pointer });
    } else {
      set({ shuffledOrder: [], shuffledPointer: 0 });
    }

    await get().clearQueue();
    let upcoming: Song[] = [];
    if (get().shuffleEnabled && get().shuffledOrder.length) {
      const order = get().shuffledOrder;
      const startPointer = Math.max(0, order.indexOf(currentIndex));
      for (let pos = startPointer + 1; pos < order.length; pos += 1) {
        upcoming.push(tracks[order[pos]]);
      }
      if (get().repeatMode === "all") {
        for (let pos = 0; pos < startPointer; pos += 1) {
          upcoming.push(tracks[order[pos]]);
        }
      }
    } else {
      for (let idx = currentIndex + 1; idx < tracks.length; idx += 1) {
        upcoming.push(tracks[idx]);
      }
      if (get().repeatMode === "all") {
        for (let idx = 0; idx < currentIndex; idx += 1) {
          upcoming.push(tracks[idx]);
        }
      }
    }

    for (const song of upcoming) {
      await get().enqueueSong(song.id, "context", false);
    }
    await get().refreshQueue();
  },

  playSong: async (songId: number, pushHistory = true) => {
    set({ loading: true, error: null });
    const prevSong = get().currentSong;

    try {
      const data = await apiFetch<PlayResponse>(`/songs/${songId}/play`, { method: "POST" });
      const idx = get().contextTracks.findIndex((track) => track.id === data.song.id);

      set((state) => {
        let nextPointer = state.shuffledPointer;
        if (idx >= 0 && state.shuffledOrder.length) {
          const pointer = state.shuffledOrder.indexOf(idx);
          if (pointer >= 0) {
            nextPointer = pointer;
          }
        }

        return {
          currentSong: data.song,
          isPlaying: true,
          loading: false,
          currentIndex: idx >= 0 ? idx : state.currentIndex,
          shuffledPointer: nextPointer,
          playedStack: pushHistory && prevSong ? [...state.playedStack, prevSong] : state.playedStack,
        };
      });
      return true;
    } catch (err) {
      set({ loading: false, error: err instanceof Error ? err.message : "Failed to play song" });
      return false;
    }
  },

  enqueueSong: async (songId: number, sessionId?: string, refreshAfter = true) => {
    try {
      await apiFetch("/queue/", {
        method: "POST",
        body: JSON.stringify({ song_id: songId, session_id: sessionId ?? null }),
      });
      if (refreshAfter) {
        await get().refreshQueue();
      }
      return true;
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to queue song" });
      return false;
    }
  },

  refreshQueue: async () => {
    try {
      const data = await apiFetch<QueueResponse>("/queue/");
      set({ queue: data.items, error: null });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to load queue" });
    }
  },

  removeQueueItem: async (itemId: number) => {
    try {
      await apiFetch(`/queue/${itemId}`, { method: "DELETE" });
      set((state) => ({ queue: state.queue.filter((item) => item.id !== itemId) }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to remove queue item" });
    }
  },

  clearQueue: async () => {
    try {
      await apiFetch("/queue/", { method: "DELETE" });
      set({ queue: [] });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to clear queue" });
    }
  },

  ensureQueueFilled: async () => {
    const state = get();
    if (state.queue.length > 0) {
      return;
    }

    const currentId = state.currentSong?.id ?? null;
    const blockedId = state.lastAutoQueuedSongId;
    const candidates: Song[] = [];

    if (state.contextTracks.length > 1 && state.currentIndex >= 0) {
      if (state.shuffleEnabled) {
        const order = state.shuffledOrder.length
          ? state.shuffledOrder
          : buildShuffledOrder(state.contextTracks.length, state.currentIndex).order;
        const startPos = Math.max(0, order.indexOf(state.currentIndex));

        for (let offset = 1; offset < order.length; offset += 1) {
          const nextPos = startPos + offset;
          if (nextPos >= order.length && state.repeatMode !== "all") {
            break;
          }
          const position = nextPos % order.length;
          const idx = order[position];
          candidates.push(state.contextTracks[idx]);
        }
      } else {
        for (let idx = state.currentIndex + 1; idx < state.contextTracks.length; idx += 1) {
          candidates.push(state.contextTracks[idx]);
        }
        if (state.repeatMode === "all") {
          for (let idx = 0; idx < state.currentIndex; idx += 1) {
            candidates.push(state.contextTracks[idx]);
          }
        }
      }
    }

    let refill = uniqueSongs(candidates).filter((song) => song.id !== currentId && song.id !== blockedId);

    if (!refill.length) {
      let pool = state.recommendationPool;
      if (!pool.length) {
        try {
          const popular = await apiFetch<SearchResponse>("/songs/search?q=popular");
          pool = popular.results;
          if (!pool.length) {
            const trending = await apiFetch<SearchResponse>("/songs/search?q=trending");
            pool = trending.results;
          }
          set({ recommendationPool: pool });
        } catch {
          pool = [];
        }
      }

      refill = uniqueSongs(pool).filter((song) => song.id !== currentId && song.id !== blockedId);
    }

    if (!refill.length) {
      return;
    }

    const batch = refill.slice(0, 10);
    for (const song of batch) {
      await get().enqueueSong(song.id, "auto-refill", false);
    }
    set({ lastAutoQueuedSongId: batch[0].id });
    await get().refreshQueue();
  },

  resolveNextSong: async (fromEnded: boolean) => {
    const state = get();

    if (fromEnded && state.repeatMode === "one" && state.currentSong) {
      return state.currentSong;
    }

    const queueCandidate = state.queue.find((item) => item.song.id !== state.currentSong?.id) ?? state.queue[0];
    if (queueCandidate) {
      if (queueCandidate.song.id === state.currentSong?.id && state.repeatMode !== "one") {
        await get().removeQueueItem(queueCandidate.id);
      } else {
        await get().removeQueueItem(queueCandidate.id);
        const idx = state.contextTracks.findIndex((song) => song.id === queueCandidate.song.id);
        if (idx >= 0) {
          set((prev) => {
            let pointer = prev.shuffledPointer;
            if (prev.shuffledOrder.length) {
              const found = prev.shuffledOrder.indexOf(idx);
              if (found >= 0) {
                pointer = found;
              }
            }
            return { currentIndex: idx, shuffledPointer: pointer };
          });
        }
        return queueCandidate.song;
      }
    }

    const refreshedQueueCandidate = get().queue.find((item) => item.song.id !== state.currentSong?.id);
    if (refreshedQueueCandidate) {
      await get().removeQueueItem(refreshedQueueCandidate.id);
      const idx = state.contextTracks.findIndex((song) => song.id === refreshedQueueCandidate.song.id);
      if (idx >= 0) {
        set((prev) => {
          let pointer = prev.shuffledPointer;
          if (prev.shuffledOrder.length) {
            const found = prev.shuffledOrder.indexOf(idx);
            if (found >= 0) {
              pointer = found;
            }
          }
          return { currentIndex: idx, shuffledPointer: pointer };
        });
      }
      return refreshedQueueCandidate.song;
    }

    if (!state.contextTracks.length) {
      return null;
    }

    if (state.currentIndex < 0) {
      return state.contextTracks[0];
    }

    if (state.shuffleEnabled) {
      const existingOrder = state.shuffledOrder.length
        ? state.shuffledOrder
        : buildShuffledOrder(state.contextTracks.length, state.currentIndex).order;
      const currentPointer = Math.max(0, existingOrder.indexOf(state.currentIndex));
      let nextPointer = currentPointer + 1;

      if (nextPointer >= existingOrder.length) {
        if (state.repeatMode === "all") {
          nextPointer = 0;
        } else {
          return null;
        }
      }

      const nextIndex = existingOrder[nextPointer];
      set({ shuffledOrder: existingOrder, shuffledPointer: nextPointer, currentIndex: nextIndex });
      return state.contextTracks[nextIndex] ?? null;
    }

    let nextIndex = state.currentIndex + 1;
    if (nextIndex >= state.contextTracks.length) {
      if (state.repeatMode === "all") {
        nextIndex = 0;
      } else {
        return null;
      }
    }

    set({ currentIndex: nextIndex });
    return state.contextTracks[nextIndex] ?? null;
  },

  handleTrackEnded: async () => {
    if (get().transitionLock) {
      return;
    }

    set({ transitionLock: true });
    try {
      let next = await get().resolveNextSong(true);
      if (!next) {
        await get().ensureQueueFilled();
        next = await get().resolveNextSong(true);
      }

      if (!next) {
        set({ isPlaying: false, error: "No next track available." });
        return;
      }

      await get().playSong(next.id, get().repeatMode !== "one");
    } finally {
      set({ transitionLock: false });
    }
  },

  nextTrack: async (fromEnded = false) => {
    if (get().transitionLock) {
      return;
    }

    set({ transitionLock: true });
    try {
      let next = await get().resolveNextSong(fromEnded);
      if (!next) {
        await get().ensureQueueFilled();
        next = await get().resolveNextSong(fromEnded);
      }

      if (!next) {
        set({ isPlaying: false, error: "No next track" });
        return;
      }

      await get().playSong(next.id, true);
    } finally {
      set({ transitionLock: false });
    }
  },

  prevTrack: async () => {
    const state = get();
    if (state.playedStack.length > 0) {
      const previousSong = state.playedStack[state.playedStack.length - 1];
      set({ playedStack: state.playedStack.slice(0, -1) });
      await get().playSong(previousSong.id, false);
      return;
    }

    if (!state.contextTracks.length || state.currentIndex <= 0) {
      set({ error: "No previous track" });
      return;
    }

    const prevIndex = state.currentIndex - 1;
    set({ currentIndex: prevIndex });
    await get().playSong(state.contextTracks[prevIndex].id, false);
  },
}));

export type { RepeatMode };
