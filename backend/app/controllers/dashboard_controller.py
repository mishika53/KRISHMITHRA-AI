"""Farmer dashboard controller."""

from __future__ import annotations

from app.models.user import User
from app.schemas.dashboard import DashboardStatsResponse
from app.services.dashboard_service import DashboardService


class DashboardController:
    def __init__(self, service: DashboardService) -> None:
        self.service = service

    def get_stats(self, user: User) -> DashboardStatsResponse:
        return self.service.get_stats(user=user)
