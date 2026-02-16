from pydantic import BaseModel


class HistoryAdd(BaseModel):
    song_id: int
