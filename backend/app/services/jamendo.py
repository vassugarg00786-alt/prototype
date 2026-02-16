import httpx

from app.core.config import settings


class JamendoService:
    def __init__(self) -> None:
        self.base_url = settings.jamendo_api_base
        self.client_id = settings.jamendo_client_id

    async def search_tracks(self, query: str, limit: int = 20) -> dict:
        params = {
            "client_id": self.client_id,
            "format": "json",
            "limit": limit,
            "search": query,
            "include": "musicinfo",
            "audioformat": "mp31",
        }
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.get(f"{self.base_url}/tracks/", params=params)
            response.raise_for_status()
            return response.json()
