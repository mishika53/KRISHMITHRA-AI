"""Authentication API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status

from app.api.dependencies import get_auth_controller, get_current_user
from app.controllers.auth_controller import AuthController
from app.models.user import User
from app.schemas.auth import (
    TokenResponse,
    UserLoginRequest,
    UserRegisterRequest,
    UserResponse,
    UserUpdateRequest,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: UserRegisterRequest,
    controller: AuthController = Depends(get_auth_controller),
) -> TokenResponse:
    return controller.register(payload)


@router.post("/login", response_model=TokenResponse)
def login(
    payload: UserLoginRequest,
    controller: AuthController = Depends(get_auth_controller),
) -> TokenResponse:
    return controller.login(payload)


@router.get("/me", response_model=UserResponse)
def get_me(
    current_user: User = Depends(get_current_user),
    controller: AuthController = Depends(get_auth_controller),
) -> UserResponse:
    return controller.get_me(current_user)


@router.put("/me", response_model=UserResponse)
def update_me(
    payload: UserUpdateRequest,
    current_user: User = Depends(get_current_user),
    controller: AuthController = Depends(get_auth_controller),
) -> UserResponse:
    return controller.update_me(current_user, payload)
