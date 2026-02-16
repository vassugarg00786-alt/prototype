# Vibe Backend

## Setup

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

## Database Migrations (Alembic)

```bash
alembic upgrade head
```

Create a new migration after model changes:

```bash
alembic revision --autogenerate -m "describe_change"
alembic upgrade head
```

## Firebase

1. Create a Firebase service account key JSON.
2. Place it at `backend/firebase-service-account.json` or set `FIREBASE_CREDENTIALS_PATH` in `.env`.

## Run

```bash
uvicorn app.main:app --reload --port 8000
```

## Key Routes

- `POST /api/v1/auth/verify`
- `GET/PATCH /api/v1/users/me`
- `GET /api/v1/users/me/premium`
- `GET /api/v1/songs/search?q=test`
- `GET /api/v1/songs/{id}`
- `CRUD /api/v1/playlists`
- `GET/POST/DELETE /api/v1/library/favorites/{song_id}`
- `GET/POST /api/v1/history/`

## Notes

- Firebase ID tokens are verified server-side via Firebase Admin SDK.
- Jamendo tracks are fetched and cached into the local `songs` table during search.
- SQLite is configured for dev by default.
