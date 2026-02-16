from fastapi import APIRouter

from app.api.v1 import auth, history, library, playlists, queue, songs, users

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(songs.router)
api_router.include_router(playlists.router)
api_router.include_router(library.router)
api_router.include_router(history.router)
api_router.include_router(queue.router)
