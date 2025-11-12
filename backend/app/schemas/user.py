from __future__ import annotations
from typing import Optional, Dict
from datetime import datetime

from pydantic import BaseModel, EmailStr, Field, validator


class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50, pattern=r"^[a-zA-Z0-9_-]+$")
    email: Optional[EmailStr] = None
    password: str = Field(..., min_length=8, max_length=100)
    confirm_password: str

    @validator('confirm_password')
    def passwords_match(cls, v, values):
        pw = values.get('password')
        if pw != v:
            raise ValueError('Passwords do not match')
        return v

    @validator('username')
    def username_not_guest_prefix(cls, v):
        if v.lower().startswith('guest_'):
            raise ValueError('username cannot start with "guest_"')
        return v


class UserLogin(BaseModel):
    username: str
    password: str


class GuestLogin(BaseModel):
    device_id: Optional[str] = None


class UserResponse(BaseModel):
    id: int
    username: str
    email: Optional[EmailStr]
    is_guest: bool
    stats: Dict
    created_at: datetime
    last_login: Optional[datetime]

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse


class TokenData(BaseModel):
    user_id: int
    username: str
    is_guest: bool = False
    exp: int
