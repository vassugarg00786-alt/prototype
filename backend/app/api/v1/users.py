from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.deps import get_or_create_current_user
from app.db.session import get_db
from app.models.user import UserProfile
from app.schemas.user import UserProfileOut, UserProfileUpdate

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=UserProfileOut)
def me(user: UserProfile = Depends(get_or_create_current_user)) -> UserProfileOut:
    return UserProfileOut(
        firebase_uid=user.firebase_uid,
        name=user.name,
        avatar_url=user.avatar_url,
        is_premium=user.is_premium,
    )


@router.patch("/me", response_model=UserProfileOut)
def update_me(
    payload: UserProfileUpdate,
    user: UserProfile = Depends(get_or_create_current_user),
    db: Session = Depends(get_db),
) -> UserProfileOut:
    if payload.name is not None:
        user.name = payload.name
    if payload.avatar_url is not None:
        user.avatar_url = payload.avatar_url
    db.commit()
    db.refresh(user)
    return UserProfileOut(
        firebase_uid=user.firebase_uid,
        name=user.name,
        avatar_url=user.avatar_url,
        is_premium=user.is_premium,
    )


@router.get("/me/premium")
def premium(user: UserProfile = Depends(get_or_create_current_user)) -> dict:
    return {"firebase_uid": user.firebase_uid, "is_premium": user.is_premium}
