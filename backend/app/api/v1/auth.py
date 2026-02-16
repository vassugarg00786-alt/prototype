from fastapi import APIRouter, Depends

from app.core.security import verify_firebase_token
from app.schemas.auth import VerifyResponse

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/verify", response_model=VerifyResponse)
def verify(decoded: dict = Depends(verify_firebase_token)) -> VerifyResponse:
    return VerifyResponse(uid=decoded["uid"], ok=True)
