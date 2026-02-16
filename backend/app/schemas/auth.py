from pydantic import BaseModel


class VerifyResponse(BaseModel):
    uid: str
    ok: bool = True
