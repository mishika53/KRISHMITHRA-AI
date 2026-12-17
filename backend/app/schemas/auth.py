"""Authentication and user profile schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, EmailStr, Field, model_validator

LanguageCode = Literal["pa", "hi", "en"]


class UserRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    phone: Optional[str] = Field(default=None, min_length=10, max_length=20)
    email: Optional[EmailStr] = None
    password: str = Field(..., min_length=6, max_length=128)
    district: Optional[str] = Field(default=None, max_length=100)
    village: Optional[str] = Field(default=None, max_length=120)
    preferred_language: LanguageCode = "pa"

    @model_validator(mode="after")
    def require_phone_or_email(self) -> "UserRegisterRequest":
        if not self.phone and not self.email:
            raise ValueError("Either a phone number or an email address is required.")
        return self


class UserLoginRequest(BaseModel):
    identifier: str = Field(..., min_length=3, max_length=255, description="Phone number or email address")
    password: str = Field(..., min_length=1, max_length=128)


class UserUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    district: Optional[str] = Field(default=None, max_length=100)
    village: Optional[str] = Field(default=None, max_length=120)
    preferred_language: Optional[LanguageCode] = None


class UserResponse(BaseModel):
    id: int
    full_name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    district: Optional[str] = None
    village: Optional[str] = None
    preferred_language: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in_minutes: int
    user: UserResponse
