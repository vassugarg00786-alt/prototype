from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.deps import get_or_create_current_user
from app.db.session import get_db
from app.models.music import QueueItem, Song
from app.models.user import UserProfile
from app.schemas.queue import QueueAdd

router = APIRouter(prefix="/queue", tags=["queue"])


@router.get("/")
def list_queue(
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> dict:
    rows = (
        db.query(QueueItem, Song)
        .join(Song, Song.id == QueueItem.song_id)
        .filter(QueueItem.user_id == user.id)
        .order_by(QueueItem.position.asc(), QueueItem.id.asc())
        .all()
    )
    items = []
    for row, song in rows:
        items.append(
            {
                "id": row.id,
                "song_id": song.id,
                "position": row.position,
                "session_id": row.session_id,
                "song": {
                    "id": song.id,
                    "title": song.title,
                    "artist": song.artist,
                    "album": song.album,
                    "cover_url": song.cover_url,
                    "stream_url": song.stream_url,
                    "duration": song.duration,
                },
            }
        )
    return {"items": items}


@router.post("/")
def add_queue_item(
    payload: QueueAdd,
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> dict:
    song = db.query(Song).filter(Song.id == payload.song_id).first()
    if song is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Song not found")

    max_position = db.query(func.max(QueueItem.position)).filter(QueueItem.user_id == user.id).scalar()
    position = (max_position or 0) + 1

    row = QueueItem(
        user_id=user.id,
        song_id=payload.song_id,
        position=position,
        session_id=payload.session_id,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"added": True, "id": row.id, "song_id": row.song_id, "position": row.position}


@router.delete("/{item_id}")
def remove_queue_item(
    item_id: int,
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = db.query(QueueItem).filter(QueueItem.id == item_id, QueueItem.user_id == user.id).first()
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Queue item not found")

    db.delete(row)
    db.commit()
    return {"removed": True, "item_id": item_id}


@router.delete("/")
def clear_queue(
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> dict:
    db.query(QueueItem).filter(QueueItem.user_id == user.id).delete()
    db.commit()
    return {"cleared": True}
