from pydantic import BaseModel


class QueueAdd(BaseModel):
    song_id: int
    session_id: str | None = None


class QueueRemove(BaseModel):
    item_id: int
