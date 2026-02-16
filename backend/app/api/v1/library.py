from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_or_create_current_user
from app.db.session import get_db
from app.models.music import Favorite, Song
from app.models.user import UserProfile

router = APIRouter(prefix="/library", tags=["library"])


@router.get("/favorites")
def favorites(
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> dict:
    rows = (
        db.query(Favorite, Song)
        .join(Song, Song.id == Favorite.song_id)
        .filter(Favorite.user_id == user.id)
        .order_by(Favorite.created_at.desc())
        .all()
    )
    items = []
    for _, song in rows:
        items.append({"id": song.id, "title": song.title, "artist": song.artist, "cover_url": song.cover_url})
    return {"items": items}


@router.post("/favorites/{song_id}")
def add_favorite(
    song_id: int,
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> dict:
    song = db.query(Song).filter(Song.id == song_id).first()
    if song is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Song not found")

    existing = db.query(Favorite).filter(Favorite.user_id == user.id, Favorite.song_id == song_id).first()
    if existing:
        return {"added": True, "song_id": song_id}

    row = Favorite(user_id=user.id, song_id=song_id)
    db.add(row)
    db.commit()
    return {"added": True, "song_id": song_id}


@router.delete("/favorites/{song_id}")
def remove_favorite(
    song_id: int,
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = db.query(Favorite).filter(Favorite.user_id == user.id, Favorite.song_id == song_id).first()
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Favorite not found")

    db.delete(row)
    db.commit()
    return {"removed": True, "song_id": song_id}
