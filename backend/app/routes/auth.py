from typing import Optional
import uuid
import logging
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.user import User
from app.dependencies.auth import get_current_user
from app.schemas.user import (
    UserRegister,
    UserLogin,
    GuestLogin,
    TokenResponse,
    UserResponse,
)
from app.utils.password import hash_password, verify_password, generate_random_password
from app.utils.jwt import create_access_token

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


async def get_user_by_username(db: AsyncSession, username: str) -> Optional[User]:
    q = await db.execute(select(User).where(User.username == username))
    return q.scalar_one_or_none()


async def get_user_by_id(db: AsyncSession, user_id: int) -> Optional[User]:
    q = await db.execute(select(User).where(User.id == user_id))
    return q.scalar_one_or_none()


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(user_data: UserRegister, db: AsyncSession = Depends(get_db)):
    # check username
    existing = await get_user_by_username(db, user_data.username)
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Username already exists")

    # check email
    if user_data.email:
        q = await db.execute(select(User).where(User.email == user_data.email))
        if q.scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already exists")

    password_hash = hash_password(user_data.password)
    new_user = User(
        username=user_data.username,
        email=user_data.email,
        password_hash=password_hash,
        is_guest=False,
    )
    try:
        db.add(new_user)
        await db.commit()
        await db.refresh(new_user)
    except Exception as e:
        logger.exception("Error creating user: %s", e)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to create user")

    token_data = {"user_id": new_user.id, "username": new_user.username, "is_guest": False}
    access_token = create_access_token(token_data)
    user_resp = UserResponse(**new_user.to_dict())
    return TokenResponse(access_token=access_token, expires_in=60 * 60 * 24, user=user_resp)


@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin, db: AsyncSession = Depends(get_db)):
    q = await db.execute(select(User).where(User.username == credentials.username))
    user = q.scalar_one_or_none()
    if user is None or not verify_password(credentials.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid username or password")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is disabled")

    user.update_last_login()
    try:
        await db.commit()
    except Exception:
        await db.rollback()

    token_data = {"user_id": user.id, "username": user.username, "is_guest": bool(user.is_guest)}
    access_token = create_access_token(token_data)
    user_resp = UserResponse(**user.to_dict())
    return TokenResponse(access_token=access_token, expires_in=60 * 60 * 24, user=user_resp)


@router.post("/guest-login", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def guest_login(guest: GuestLogin, db: AsyncSession = Depends(get_db)):
    # generate unique guest username
    for _ in range(5):
        guest_username = f"guest_{uuid.uuid4().hex[:8]}"
        if not await get_user_by_username(db, guest_username):
            break

    random_password = generate_random_password()
    password_hash = hash_password(random_password)

    guest_user = User(username=guest_username, password_hash=password_hash, is_guest=True)
    try:
        db.add(guest_user)
        await db.commit()
        await db.refresh(guest_user)
    except Exception as e:
        logger.exception("Error creating guest user: %s", e)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to create guest user")

    token_data = {"user_id": guest_user.id, "username": guest_user.username, "is_guest": True}
    access_token = create_access_token(token_data)
    user_resp = UserResponse(**guest_user.to_dict())
    return TokenResponse(access_token=access_token, expires_in=60 * 60 * 24, user=user_resp)


@router.get("/me", response_model=UserResponse)
async def me(current_user: User = Depends(get_current_user)):
    return UserResponse(**current_user.to_dict())


@router.post("/logout")
async def logout():
    # Stateless JWT logout: client removes token
    return {"message": "Logged out successfully"}


# expose router under name expected by main
auth_router = router
