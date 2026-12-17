"""AI Farming Assistant controller."""

from __future__ import annotations

from typing import List

from app.models.user import User
from app.schemas.assistant import (
    AssistantChatRequest,
    AssistantChatResponse,
    ChatSessionSummary,
)
from app.services.assistant_service import AssistantService


class AssistantController:
    def __init__(self, service: AssistantService) -> None:
        self.service = service

    async def chat(self, user: User, payload: AssistantChatRequest) -> AssistantChatResponse:
        return await self.service.chat(user=user, payload=payload)

    def list_sessions(self, user: User) -> List[ChatSessionSummary]:
        return self.service.list_sessions(user=user)
