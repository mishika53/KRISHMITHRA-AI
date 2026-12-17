"""Authentication controller."""

from __future__ import annotations

from app.models.user import User
from app.schemas.auth import (
    TokenResponse,
    UserLoginRequest,
    UserRegisterRequest,
    UserResponse,
    UserUpdateRequest,
)
from app.services.auth_service import AuthService


class AuthController:
    def __init__(self, service: AuthService) -> None:
        self.service = service

    def register(self, payload: UserRegisterRequest) -> TokenResponse:
        return self.service.register(payload)

    def login(self, payload: UserLoginRequest) -> TokenResponse:
        return self.service.login(payload)

    def get_me(self, user: User) -> UserResponse:
        return UserResponse.model_validate(user)

    def update_me(self, user: User, payload: UserUpdateRequest) -> UserResponse:
        return self.service.update_profile(user, payload)
