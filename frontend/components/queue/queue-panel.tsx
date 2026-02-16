"use client";

import { useMemo } from "react";

import { usePlayerStore } from "@/store/player";

type Props = {
  floating?: boolean;
};

export function QueuePanel({ floating = false }: Props) {
  const queue = usePlayerStore((s) => s.queue);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const removeQueueItem = usePlayerStore((s) => s.removeQueueItem);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const closeQueuePanel = usePlayerStore((s) => s.closeQueuePanel);

  const cls = useMemo(() => (floating ? "ym-queue-panel ym-queue-floating" : "ym-queue-panel"), [floating]);

  return (
    <aside className={cls}>
      <div className="ym-queue-header">
        <h3>Queue</h3>
        <div className="flex gap-2">
          <button className="ym-chip" onClick={() => void nextTrack(false)} type="button">Play Next</button>
          {floating && <button className="ym-chip" onClick={closeQueuePanel} type="button">Close</button>}
        </div>
      </div>
      <div className="ym-queue-list">
        {queue.map((item) => (
          <div key={item.id} className={`ym-queue-item ${item.song.id === currentSong?.id ? "ym-queue-item-active" : ""}`}>
            <div className="min-w-0">
              <p className="truncate text-sm text-white">{item.song.title}</p>
              <p className="truncate text-xs text-[#b0b0b0]">{item.song.artist}</p>
            </div>
            <button className="ym-chip" onClick={() => void removeQueueItem(item.id)} type="button">Remove</button>
          </div>
        ))}
        {queue.length === 0 && <p className="ym-muted-text">No upcoming tracks.</p>}
      </div>
    </aside>
  );
}
