from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.deps import get_or_create_current_user, get_owned_playlist_or_404
from app.db.session import get_db
from app.models.playlist import Playlist, PlaylistSong
from app.models.user import UserProfile
from app.schemas.playlist import PlaylistCreate, PlaylistSongAdd, PlaylistSongsReorder, PlaylistUpdate

router = APIRouter(prefix="/playlists", tags=["playlists"])


@router.get("/")
def list_playlists(
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> dict:
    items = db.query(Playlist).filter(Playlist.user_id == user.id).all()
    return {"items": [{"id": p.id, "name": p.name, "description": p.description, "is_public": p.is_public} for p in items]}


@router.post("/")
def create_playlist(
    payload: PlaylistCreate,
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> dict:
    playlist = Playlist(
        user_id=user.id,
        name=payload.name,
        description=payload.description,
        is_public=payload.is_public,
    )
    db.add(playlist)
    db.commit()
    db.refresh(playlist)
    return {"id": playlist.id, "name": playlist.name, "description": playlist.description, "is_public": playlist.is_public}


@router.get("/{playlist_id}")
def get_playlist(
    playlist_id: int,
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> dict:
    playlist = get_owned_playlist_or_404(playlist_id, user, db)
    songs = (
        db.query(PlaylistSong)
        .filter(PlaylistSong.playlist_id == playlist.id)
        .order_by(PlaylistSong.position.asc(), PlaylistSong.id.asc())
        .all()
    )
    return {
        "id": playlist.id,
        "name": playlist.name,
        "description": playlist.description,
        "is_public": playlist.is_public,
        "songs": [{"song_id": s.song_id, "position": s.position} for s in songs],
    }


@router.patch("/{playlist_id}")
def update_playlist(
    playlist_id: int,
    payload: PlaylistUpdate,
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> dict:
    playlist = get_owned_playlist_or_404(playlist_id, user, db)
    if payload.name is not None:
        playlist.name = payload.name
    if payload.description is not None:
        playlist.description = payload.description
    if payload.is_public is not None:
        playlist.is_public = payload.is_public
    db.commit()
    db.refresh(playlist)
    return {"id": playlist.id, "name": playlist.name, "description": playlist.description, "is_public": playlist.is_public}


@router.delete("/{playlist_id}")
def delete_playlist(
    playlist_id: int,
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> dict:
    playlist = get_owned_playlist_or_404(playlist_id, user, db)
    db.delete(playlist)
    db.commit()
    return {"deleted": True, "id": playlist_id}


@router.post("/{playlist_id}/songs")
def add_song(
    playlist_id: int,
    payload: PlaylistSongAdd,
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> dict:
    playlist = get_owned_playlist_or_404(playlist_id, user, db)
    existing = (
        db.query(PlaylistSong)
        .filter(PlaylistSong.playlist_id == playlist.id, PlaylistSong.song_id == payload.song_id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Song already in playlist")

    max_position = db.query(func.max(PlaylistSong.position)).filter(PlaylistSong.playlist_id == playlist.id).scalar()
    position = (max_position or 0) + 1

    row = PlaylistSong(playlist_id=playlist.id, song_id=payload.song_id, position=position)
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"added": True, "playlist_id": playlist.id, "song_id": row.song_id, "position": row.position}


@router.delete("/{playlist_id}/songs/{song_id}")
def remove_song(
    playlist_id: int,
    song_id: int,
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> dict:
    playlist = get_owned_playlist_or_404(playlist_id, user, db)
    row = (
        db.query(PlaylistSong)
        .filter(PlaylistSong.playlist_id == playlist.id, PlaylistSong.song_id == song_id)
        .first()
    )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Song not found in playlist")

    db.delete(row)
    db.commit()
    return {"removed": True, "playlist_id": playlist.id, "song_id": song_id}


@router.patch("/{playlist_id}/songs/reorder")
def reorder(
    playlist_id: int,
    payload: PlaylistSongsReorder,
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> dict:
    playlist = get_owned_playlist_or_404(playlist_id, user, db)
    rows = db.query(PlaylistSong).filter(PlaylistSong.playlist_id == playlist.id).all()
    by_song = {row.song_id: row for row in rows}

    if set(payload.song_ids) != set(by_song.keys()):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="song_ids must match playlist songs")

    for index, song_id in enumerate(payload.song_ids, start=1):
        by_song[song_id].position = index

    db.commit()
    return {"reordered": True, "playlist_id": playlist.id}
