from pydantic import BaseModel


class SongOut(BaseModel):
    id: int
    title: str
    artist: str
    album: str | None = None
    cover_url: str | None = None
    stream_url: str | None = None
    duration: int | None = None
