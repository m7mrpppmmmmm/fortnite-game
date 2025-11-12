from typing import Optional
import logging

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.user import User
from app.utils.jwt import decode_access_token
from app.schemas.user import TokenData

logger = logging.getLogger(__name__)

security = HTTPBearer()


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security), db: AsyncSession = Depends(get_db)) -> User:
    token = credentials.credentials
    token_data: TokenData = decode_access_token(token)
    q = await db.execute(select(User).where(User.id == token_data.user_id))
    user = q.scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is disabled")
    return user


async def get_current_active_user(current_user: User = Depends(get_current_user)) -> User:
    if not current_user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Inactive user")
    return current_user


async def get_current_registered_user(current_user: User = Depends(get_current_user)) -> User:
    if current_user.is_guest:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Guests cannot access this resource")
    return current_user


async def optional_auth(credentials: Optional[HTTPAuthorizationCredentials] = Depends(HTTPBearer(auto_error=False)), db: AsyncSession = Depends(get_db)) -> Optional[User]:
    if credentials is None:
        return None
    try:
        token = credentials.credentials
        token_data: TokenData = decode_access_token(token)
        q = await db.execute(select(User).where(User.id == token_data.user_id))
        user = q.scalar_one_or_none()
        return user
    except Exception as e:
        logger.debug("optional_auth failed: %s", e)
        return None
