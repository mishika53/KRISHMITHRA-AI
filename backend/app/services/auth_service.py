"""Authentication and farmer profile business logic."""

from __future__ import annotations

from fastapi import HTTPException, status

from app.core.config import get_settings
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.repositories.user_repo import UserRepository
from app.schemas.auth import (
    TokenResponse,
    UserLoginRequest,
    UserRegisterRequest,
    UserResponse,
    UserUpdateRequest,
)


class AuthService:
    def __init__(self, user_repo: UserRepository) -> None:
        self.user_repo = user_repo
        self.settings = get_settings()

    def register(self, payload: UserRegisterRequest) -> TokenResponse:
        if payload.phone and self.user_repo.get_by_phone(payload.phone.strip()):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this phone number already exists.",
            )
        if payload.email and self.user_repo.get_by_email(payload.email.strip().lower()):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email address already exists.",
            )

        user = User(
            full_name=payload.full_name.strip(),
            phone=payload.phone.strip() if payload.phone else None,
            email=payload.email.strip().lower() if payload.email else None,
            password_hash=hash_password(payload.password),
            district=payload.district.strip() if payload.district else None,
            village=payload.village.strip() if payload.village else None,
            preferred_language=payload.preferred_language,
        )
        created = self.user_repo.create(user)
        return self._issue_token(created)

    def login(self, payload: UserLoginRequest) -> TokenResponse:
        identifier = payload.identifier.strip()
        if "@" in identifier:
            identifier = identifier.lower()
        user = self.user_repo.get_by_identifier(identifier)

        if user is None or not verify_password(payload.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid phone/email or password.",
            )
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is inactive. Please contact support.",
            )
        return self._issue_token(user)

    def update_profile(self, user: User, payload: UserUpdateRequest) -> UserResponse:
        if payload.full_name is not None:
            user.full_name = payload.full_name.strip()
        if payload.district is not None:
            user.district = payload.district.strip() or None
        if payload.village is not None:
            user.village = payload.village.strip() or None
        if payload.preferred_language is not None:
            user.preferred_language = payload.preferred_language

        updated = self.user_repo.update(user)
        return UserResponse.model_validate(updated)

    def _issue_token(self, user: User) -> TokenResponse:
        token = create_access_token(
            subject=str(user.id),
            extra_claims={"lang": user.preferred_language},
        )
        return TokenResponse(
            access_token=token,
            expires_in_minutes=self.settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES,
            user=UserResponse.model_validate(user),
        )
