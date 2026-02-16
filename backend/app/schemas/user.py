from pydantic import BaseModel


class UserProfileOut(BaseModel):
    firebase_uid: str
    name: str | None = None
    avatar_url: str | None = None
    is_premium: bool = False


class UserProfileUpdate(BaseModel):
    name: str | None = None
    avatar_url: str | None = None
