from sqlalchemy.orm import Session

from app.models.music import Song


def _seed_songs(db: Session) -> list[int]:
    songs = [
        Song(jamendo_id="j1", title="S1", artist="A1", album=None, cover_url=None, stream_url="u1", duration=180),
        Song(jamendo_id="j2", title="S2", artist="A2", album=None, cover_url=None, stream_url="u2", duration=190),
        Song(jamendo_id="j3", title="S3", artist="A3", album=None, cover_url=None, stream_url="u3", duration=200),
    ]
    db.add_all(songs)
    db.commit()
    for song in songs:
        db.refresh(song)
    return [s.id for s in songs]


def test_playlist_crud(client):
    create_res = client.post(
        "/api/v1/playlists/",
        json={"name": "Roadtrip", "description": "test", "is_public": False},
    )
    assert create_res.status_code == 200
    playlist_id = create_res.json()["id"]

    list_res = client.get("/api/v1/playlists/")
    assert list_res.status_code == 200
    items = list_res.json()["items"]
    assert any(item["id"] == playlist_id for item in items)

    patch_res = client.patch(
        f"/api/v1/playlists/{playlist_id}",
        json={"name": "Roadtrip 2", "description": "updated", "is_public": True},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["name"] == "Roadtrip 2"
    assert patch_res.json()["is_public"] is True

    delete_res = client.delete(f"/api/v1/playlists/{playlist_id}")
    assert delete_res.status_code == 200
    assert delete_res.json()["deleted"] is True


def test_playlist_reorder(client, db_session):
    song_ids = _seed_songs(db_session)

    create_res = client.post(
        "/api/v1/playlists/",
        json={"name": "Queue test", "description": "", "is_public": False},
    )
    assert create_res.status_code == 200
    playlist_id = create_res.json()["id"]

    for song_id in song_ids:
        add_res = client.post(f"/api/v1/playlists/{playlist_id}/songs", json={"song_id": song_id})
        assert add_res.status_code == 200

    reorder_res = client.patch(
        f"/api/v1/playlists/{playlist_id}/songs/reorder",
        json={"song_ids": list(reversed(song_ids))},
    )
    assert reorder_res.status_code == 200
    assert reorder_res.json()["reordered"] is True

    get_res = client.get(f"/api/v1/playlists/{playlist_id}")
    assert get_res.status_code == 200
    ordered_ids = [item["song_id"] for item in get_res.json()["songs"]]
    assert ordered_ids == list(reversed(song_ids))
