"""Farmer dashboard analytics API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.api.dependencies import get_current_user, get_dashboard_controller
from app.controllers.dashboard_controller import DashboardController
from app.models.user import User
from app.schemas.dashboard import DashboardStatsResponse

router = APIRouter(prefix="/dashboard", tags=["Farmer Dashboard"])


@router.get("/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    current_user: User = Depends(get_current_user),
    controller: DashboardController = Depends(get_dashboard_controller),
) -> DashboardStatsResponse:
    return controller.get_stats(user=current_user)
