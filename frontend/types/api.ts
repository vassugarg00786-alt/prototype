export type Song = {
  id: number;
  title: string;
  artist: string;
  album?: string | null;
  cover_url?: string | null;
  stream_url?: string | null;
  duration?: number | null;
};

export type Playlist = {
  id: number;
  name: string;
  description?: string | null;
  is_public: boolean;
};

export type QueueItem = {
  id: number;
  song_id: number;
  position: number;
  session_id?: string | null;
  song: Song;
};
