# Frontend (Next.js)

## Setup

```bash
npm install
copy .env.local.example .env.local
npm run dev
```

## UI Direction

- YouTube Music-inspired shell with sidebar, top search header, queue panel, and persistent bottom player.
- Glassmorphism cards, animated hover transitions, and gradient ambiance.
- Dark/light mode toggle persisted in local storage.

## Player Features

- Shuffle mode with persistent shuffled order.
- Repeat modes: `none`, `one`, `all`.
- Auto-advance on `audio.onended`.
- Seek bar, volume control, previous/next, queue sync.

## Pages

- `/`: dynamic recently played home
- `/search`: live search + play/queue/like/playlist actions
- `/playlists`: create + play playlist (auto-enqueue context)
- `/library`: liked songs + history

## Notes

- Legacy `vibe-*` design tokens and story preview components were removed.
