# Vibe Monorepo

- `backend/`: FastAPI + SQLAlchemy + Alembic + Firebase ID token verification + Jamendo integration.
- `frontend/`: Next.js + TypeScript + Tailwind + Firebase auth + API-connected pages.

## Quick Start

1. Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

2. Frontend

```bash
cd frontend
npm install
copy .env.local.example .env.local
npm run dev
```
