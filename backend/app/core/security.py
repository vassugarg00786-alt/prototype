from pathlib import Path

import firebase_admin
from fastapi import HTTPException, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from firebase_admin import auth, credentials

from app.core.config import settings

bearer_scheme = HTTPBearer(auto_error=False)
_firebase_initialized = False


def _initialize_firebase() -> None:
    global _firebase_initialized
    if _firebase_initialized:
        return

    creds_path = Path(settings.firebase_credentials_path)
    if creds_path.exists():
        cred = credentials.Certificate(str(creds_path))
        firebase_admin.initialize_app(cred)
    else:
        firebase_admin.initialize_app()
    _firebase_initialized = True


def _dev_user_payload() -> dict:
    return {"uid": "dev-user", "name": "Dev User", "picture": None}


def verify_firebase_token(credentials_obj: HTTPAuthorizationCredentials | None = Security(bearer_scheme)) -> dict:
    # Dev fallback allows local testing without Firebase client setup.
    if settings.env.lower() == "dev" and credentials_obj is None:
        return _dev_user_payload()

    if credentials_obj is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing auth token")

    token = credentials_obj.credentials
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid auth token")

    try:
        _initialize_firebase()
        decoded = auth.verify_id_token(token)
    except Exception as exc:
        if settings.env.lower() == "dev":
            return _dev_user_payload()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token verification failed") from exc

    return decoded
