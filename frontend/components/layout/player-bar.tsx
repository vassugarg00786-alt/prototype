"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";

import { NextIcon, PauseIcon, PlayIcon, PrevIcon, QueueIcon, RepeatIcon, ShuffleIcon } from "@/components/ui/icons";
import type { RepeatMode } from "@/store/player";
import { usePlayerStore } from "@/store/player";

function formatTime(seconds: number) {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const min = Math.floor(safe / 60);
  const sec = safe % 60;
  return `${min}:${sec.toString().padStart(2, "0")}`;
}

function repeatText(mode: RepeatMode) {
  if (mode === "one") return "1";
  if (mode === "all") return "All";
  return "Off";
}

function PlayerBarBase() {
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const shuffleEnabled = usePlayerStore((s) => s.shuffleEnabled);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const error = usePlayerStore((s) => s.error);
  const setPlaying = usePlayerStore((s) => s.setPlaying);
  const setError = usePlayerStore((s) => s.setError);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeatMode = usePlayerStore((s) => s.cycleRepeatMode);
  const toggleQueuePanel = usePlayerStore((s) => s.toggleQueuePanel);
  const refreshQueue = usePlayerStore((s) => s.refreshQueue);
  const handleTrackEnded = usePlayerStore((s) => s.handleTrackEnded);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [duration, setDuration] = useState(0);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);

  const hasTrack = useMemo(() => Boolean(currentSong?.stream_url), [currentSong?.stream_url]);

  useEffect(() => {
    void refreshQueue();
  }, [refreshQueue]);

  useEffect(() => {
    if (!currentSong?.cover_url) {
      setCoverUrl(null);
      return;
    }

    const next = currentSong.cover_url;
    const img = new Image();
    img.src = next;
    img.decoding = "async";
    img.onload = () => setCoverUrl(next);
    img.onerror = () => setCoverUrl(next);
  }, [currentSong?.cover_url]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!hasTrack) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      setProgress(0);
      setDuration(0);
      return;
    }

    if (audio.src !== currentSong!.stream_url) {
      audio.src = currentSong!.stream_url || "";
      audio.load();
    }

    if (isPlaying) {
      void audio.play().catch(() => {
        setPlaying(false);
        setError("Playback blocked. Press Play again.");
      });
    } else {
      audio.pause();
    }
  }, [currentSong, hasTrack, isPlaying, setError, setPlaying]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onLoaded = () => {
      setDuration(audio.duration || 0);
    };

    const onEnded = () => void handleTrackEnded();

    const tick = () => {
      setProgress(audio.currentTime || 0);
      rafRef.current = requestAnimationFrame(tick);
    };

    const onPlay = () => {
      if (rafRef.current == null) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    const onPause = () => {
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setProgress(audio.currentTime || 0);
    };

    audio.addEventListener("loadedmetadata", onLoaded);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);

    return () => {
      audio.removeEventListener("loadedmetadata", onLoaded);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [handleTrackEnded]);

  async function onTogglePlay() {
    const audio = audioRef.current;
    if (!audio || !hasTrack) {
      setError("Select a playable song.");
      return;
    }

    if (isPlaying) {
      audio.pause();
      setPlaying(false);
      return;
    }

    try {
      await audio.play();
      setPlaying(true);
      setError(null);
    } catch {
      setPlaying(false);
      setError("Browser blocked playback. Tap Play again.");
    }
  }

  function onSeek(value: number) {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = value;
    setProgress(value);
  }

  function onVolumeChange(value: number) {
    const audio = audioRef.current;
    if (!audio) return;
    const next = Math.max(0, Math.min(1, value));
    audio.volume = next;
    setVolume(next);
  }

  return (
    <footer>
      <audio ref={audioRef} preload="metadata" />
      <div className="grid gap-3 md:grid-cols-[1fr_1.2fr_1fr] md:items-center">
        <div className="flex min-w-0 items-center gap-3">
          <div className="ym-cover-frame">
            {coverUrl ? <img key={coverUrl} className="ym-cover-image" src={coverUrl} alt={currentSong?.title ?? "Album cover"} loading="lazy" decoding="async" /> : <div className="h-full w-full bg-gradient-to-br from-[#2f2f2f] to-[#202020]" />}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{currentSong?.title ?? "Nothing playing"}</p>
            <p className="truncate text-xs text-[var(--ym-muted)]">{currentSong?.artist ?? "-"}</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-center gap-2">
            <button className={`ym-icon-btn ${shuffleEnabled ? "ym-toggle-active" : ""}`} onClick={toggleShuffle} type="button"><ShuffleIcon width={16} height={16} /></button>
            <button className="ym-icon-btn" onClick={() => void prevTrack()} type="button"><PrevIcon width={16} height={16} /></button>
            <button className="ym-icon-btn bg-[var(--ym-accent)] text-white" onClick={() => void onTogglePlay()} type="button">
              {isPlaying ? <PauseIcon width={16} height={16} /> : <PlayIcon width={16} height={16} />}
            </button>
            <button className="ym-icon-btn" onClick={() => void nextTrack(false)} type="button"><NextIcon width={16} height={16} /></button>
            <button className={`ym-icon-btn ${repeatMode !== "none" ? "ym-toggle-active" : ""}`} onClick={cycleRepeatMode} type="button"><RepeatIcon width={16} height={16} /></button>
            <span className={`text-[10px] ${repeatMode === "none" ? "text-[var(--ym-muted)]" : "text-[var(--ym-text)]"}`}>{repeatText(repeatMode)}</span>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[var(--ym-muted)]">
            <span className="w-8 text-right">{formatTime(progress)}</span>
            <input className="w-full" type="range" min={0} max={duration || 0} step={0.1} value={Math.min(progress, duration || 0)} onChange={(e) => onSeek(Number(e.target.value))} disabled={!hasTrack} />
            <span className="w-8">{formatTime(duration)}</span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button className="ym-icon-btn" type="button" onClick={toggleQueuePanel} aria-label="Toggle queue">
            <QueueIcon width={16} height={16} />
          </button>
          <input className="w-28" type="range" min={0} max={1} step={0.01} value={volume} onChange={(e) => onVolumeChange(Number(e.target.value))} />
        </div>
      </div>
      {error && <p className="mt-1 text-xs text-[#ff8e8e]">{error}</p>}
    </footer>
  );
}

export const PlayerBar = memo(PlayerBarBase);
