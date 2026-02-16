from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import verify_firebase_token
from app.db.session import get_db
from app.models.user import UserProfile


def get_or_create_current_user(
    decoded: dict = Depends(verify_firebase_token),
    db: Session = Depends(get_db),
) -> UserProfile:
    user = db.query(UserProfile).filter(UserProfile.firebase_uid == decoded["uid"]).first()
    if user is None:
        user = UserProfile(
            firebase_uid=decoded["uid"],
            name=decoded.get("name"),
            avatar_url=decoded.get("picture"),
            is_premium=False,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    else:
        changed = False
        if decoded.get("name") and user.name != decoded.get("name"):
            user.name = decoded.get("name")
            changed = True
        if decoded.get("picture") and user.avatar_url != decoded.get("picture"):
            user.avatar_url = decoded.get("picture")
            changed = True
        if changed:
            db.commit()
            db.refresh(user)
    return user


def get_owned_playlist_or_404(playlist_id: int, user: UserProfile, db: Session):
    from app.models.playlist import Playlist

    playlist = (
        db.query(Playlist)
        .filter(Playlist.id == playlist_id, Playlist.user_id == user.id)
        .first()
    )
    if playlist is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Playlist not found")
    return playlist
