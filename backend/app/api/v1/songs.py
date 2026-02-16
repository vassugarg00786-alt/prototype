from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.deps import get_or_create_current_user
from app.db.session import get_db
from app.models.music import RecentlyPlayed, Song
from app.models.user import UserProfile
from app.services.jamendo import JamendoService

router = APIRouter(prefix="/songs", tags=["songs"])
service = JamendoService()

DEMO_TRACKS = [
    {
        "jamendo_id": "demo-1",
        "title": "Test Drive",
        "artist": "Vibe Demo",
        "album": "Vibe Starter",
        "cover_url": None,
        "stream_url": "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
        "duration": 360,
    },
    {
        "jamendo_id": "demo-2",
        "title": "City Lights",
        "artist": "Vibe Demo",
        "album": "Vibe Starter",
        "cover_url": None,
        "stream_url": "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
        "duration": 360,
    },
    {
        "jamendo_id": "demo-3",
        "title": "Night Motion",
        "artist": "Vibe Demo",
        "album": "Vibe Starter",
        "cover_url": None,
        "stream_url": "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
        "duration": 360,
    },
]


def _map_track(track: dict) -> dict:
    return {
        "jamendo_id": str(track.get("id", "")),
        "title": track.get("name") or "",
        "artist": track.get("artist_name") or "",
        "album": track.get("album_name"),
        "cover_url": track.get("image") or track.get("album_image"),
        "stream_url": track.get("audio") or track.get("audiodownload"),
        "duration": track.get("duration"),
    }


def _song_response(song: Song) -> dict:
    return {
        "id": song.id,
        "title": song.title,
        "artist": song.artist,
        "album": song.album,
        "cover_url": song.cover_url,
        "stream_url": song.stream_url,
        "duration": song.duration,
    }


def _upsert_song(db: Session, item: dict) -> Song | None:
    if not item.get("jamendo_id"):
        return None

    song = db.query(Song).filter(Song.jamendo_id == item["jamendo_id"]).first()
    if song is None:
        song = Song(**item)
        db.add(song)
        db.flush()
    else:
        song.title = item["title"]
        song.artist = item["artist"]
        song.album = item["album"]
        song.cover_url = item["cover_url"]
        song.stream_url = item["stream_url"]
        song.duration = item["duration"]
    return song


def _ensure_demo_tracks(db: Session) -> None:
    for item in DEMO_TRACKS:
        _upsert_song(db, item)
    db.commit()


@router.get("/search")
async def search_songs(
    q: str = Query(..., min_length=1),
    limit: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db),
) -> dict:
    tracks: list[dict] = []

    try:
        data = await service.search_tracks(query=q, limit=limit)
        tracks = data.get("results", [])
    except Exception:
        tracks = []

    mapped: list[dict] = []
    for track in tracks:
        song = _upsert_song(db, _map_track(track))
        if song is not None and song.stream_url:
            mapped.append(_song_response(song))

    if not mapped:
        _ensure_demo_tracks(db)
        like_query = f"%{q}%"
        fallback_rows = (
            db.query(Song)
            .filter(or_(Song.title.ilike(like_query), Song.artist.ilike(like_query)))
            .order_by(Song.id.asc())
            .limit(limit)
            .all()
        )
        if not fallback_rows:
            fallback_rows = db.query(Song).order_by(Song.id.asc()).limit(limit).all()
        mapped = [_song_response(song) for song in fallback_rows if song.stream_url]
    else:
        db.commit()

    return {"query": q, "results": mapped}


@router.get("/{song_id}")
def song_detail(song_id: int, db: Session = Depends(get_db)) -> dict:
    song = db.query(Song).filter(Song.id == song_id).first()
    if song is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Song not found")

    return _song_response(song)


@router.post("/{song_id}/play")
def play_song(
    song_id: int,
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> dict:
    song = db.query(Song).filter(Song.id == song_id).first()
    if song is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Song not found")
    if not song.stream_url:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Song has no playable stream")

    db.add(RecentlyPlayed(user_id=user.id, song_id=song.id))
    db.commit()
    return {"played": True, "song": _song_response(song)}
