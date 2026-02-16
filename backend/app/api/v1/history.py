from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_or_create_current_user
from app.db.session import get_db
from app.models.music import RecentlyPlayed, Song
from app.models.user import UserProfile
from app.schemas.history import HistoryAdd

router = APIRouter(prefix="/history", tags=["history"])


@router.post("/")
def add_history(
    payload: HistoryAdd,
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> dict:
    song = db.query(Song).filter(Song.id == payload.song_id).first()
    if song is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Song not found")

    row = RecentlyPlayed(user_id=user.id, song_id=payload.song_id)
    db.add(row)
    db.commit()
    return {"added": True, "song_id": payload.song_id}


@router.get("/")
def get_history(
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> dict:
    rows = (
        db.query(RecentlyPlayed, Song)
        .join(Song, Song.id == RecentlyPlayed.song_id)
        .filter(RecentlyPlayed.user_id == user.id)
        .order_by(RecentlyPlayed.played_at.desc())
        .limit(100)
        .all()
    )
    items = []
    for history_row, song in rows:
        items.append(
            {
                "song_id": song.id,
                "title": song.title,
                "artist": song.artist,
                "played_at": history_row.played_at,
            }
        )
    return {"items": items}
