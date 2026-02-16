from app.models.music import Song


def _seed_song(db_session):
    song = Song(jamendo_id="jq1", title="Queue Song", artist="Artist", album=None, cover_url=None, stream_url="u", duration=120)
    db_session.add(song)
    db_session.commit()
    db_session.refresh(song)
    return song.id


def test_playback_adds_history(client, db_session):
    song_id = _seed_song(db_session)

    res = client.post(f"/api/v1/songs/{song_id}/play")
    assert res.status_code == 200
    body = res.json()
    assert body["played"] is True
    assert body["song"]["id"] == song_id

    history = client.get("/api/v1/history/")
    assert history.status_code == 200
    items = history.json()["items"]
    assert len(items) == 1
    assert items[0]["song_id"] == song_id


def test_queue_add_list_remove_clear(client, db_session):
    song_id = _seed_song(db_session)

    add = client.post("/api/v1/queue/", json={"song_id": song_id, "session_id": "s1"})
    assert add.status_code == 200
    item_id = add.json()["id"]

    listed = client.get("/api/v1/queue/")
    assert listed.status_code == 200
    items = listed.json()["items"]
    assert len(items) == 1
    assert items[0]["id"] == item_id

    remove = client.delete(f"/api/v1/queue/{item_id}")
    assert remove.status_code == 200

    add_again = client.post("/api/v1/queue/", json={"song_id": song_id})
    assert add_again.status_code == 200

    clear = client.delete("/api/v1/queue/")
    assert clear.status_code == 200

    listed_after = client.get("/api/v1/queue/")
    assert listed_after.status_code == 200
    assert listed_after.json()["items"] == []
